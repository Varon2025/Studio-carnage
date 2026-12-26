import type http from 'http';
import crypto from 'crypto';
import { WebSocketServer, WebSocket } from 'ws';
import {
  TRAIT_RAPIDE_EASY_WORDS,
  TRAIT_RAPIDE_HARD_WORDS,
  pickRandomTraitWord,
} from '../src/data/traitRapideWords.ts';
import type {
  TraitClientMessage,
  TraitRapideDifficulty,
  TraitRapidePhase,
  TraitRapideRoomState,
  TraitRapideRoundOutcome,
  TraitRapideSubmissionView,
  TraitServerMessage,
  TraitStroke,
} from '../src/types/traitRapide.ts';

interface InternalPlayer {
  id: string;
  sessionId: string;
  name: string;
  score: number;
  guesserCount: number;
  isHost: boolean;
  connected: boolean;
  colorIndex: number;
  ws: WebSocket | null;
}

interface InternalRoom {
  code: string;
  phase: TraitRapidePhase;
  roundNumber: number;
  players: InternalPlayer[];
  guesserCursor: number; // Next player index to become Devineur
  guesserId: string | null;
  difficulty: TraitRapideDifficulty | null;
  secretWord: string | null;
  usedWords: Set<string>;
  manualFinisherIds: string[];
  submissions: Map<string, TraitRapideSubmissionView>;
  stopTriggeredAt: number | null;
  stopTimer: ReturnType<typeof setTimeout> | null;
  revealIndex: number;
  attemptsUsed: number;
  lastOutcome: TraitRapideRoundOutcome | null;
  gameOverReason: 'score_20' | 'three_guesser_turns' | null;
  lastActivityAt: number;
}

const TARGET_SCORE = 20;
const MAX_GUESSER_TURNS = 3;
const MIN_PLAYERS = 3;
const MAX_PLAYERS = 6;
const STOP_THRESHOLD = 2;
const STOP_GRACE_MS = 2200;
const ROOM_IDLE_TTL_MS = 1000 * 60 * 90; // 90 minutes

// Unambiguous uppercase letters (exclude I and O)
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

function generateRoomCode(existing: Map<string, InternalRoom>): string {
  for (let attempt = 0; attempt < 100; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
    }
    if (!existing.has(code)) return code;
  }
  return `T${Math.floor(100 + Math.random() * 899)}`;
}

function sanitizeName(raw: unknown): string {
  if (typeof raw !== 'string') return 'Joueur';
  const cleaned = raw.trim().replace(/\s+/g, ' ').slice(0, 20);
  return cleaned || 'Joueur';
}

function sanitizeStrokes(raw: unknown): TraitStroke[] {
  if (!Array.isArray(raw)) return [];
  const safe: TraitStroke[] = [];
  const maxStrokes = 260;
  for (let i = 0; i < Math.min(raw.length, maxStrokes); i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const candidate = item as { points?: unknown; size?: unknown; eraser?: unknown };
    if (!Array.isArray(candidate.points) || candidate.points.length < 2) continue;

    const maxCoords = 1200; // up to 600 points per stroke
    const pts: number[] = [];
    for (let j = 0; j < Math.min(candidate.points.length, maxCoords); j++) {
      const val = Number(candidate.points[j]);
      if (Number.isFinite(val)) {
        // Round to 4 decimals to keep wire payloads compact and crisp
        pts.push(Math.round(Math.max(0, Math.min(1, val)) * 10000) / 10000);
      }
    }
    if (pts.length >= 2) {
      const size = Number(candidate.size);
      safe.push({
        points: pts,
        size: Number.isFinite(size) ? Math.max(0.002, Math.min(0.08, size)) : 0.01,
        eraser: Boolean(candidate.eraser),
      });
    }
  }
  return safe;
}

function getOrderedSubmissions(room: InternalRoom): TraitRapideSubmissionView[] {
  return Array.from(room.submissions.values()).sort((a, b) => a.token - b.token);
}

function getPointsForToken(token: number): number {
  if (token === 1) return 3;
  if (token === 2) return 2;
  return 1;
}

function serializeRoomForPlayer(room: InternalRoom, playerId: string): TraitRapideRoomState {
  const isGuesser = room.guesserId === playerId;
  const wordVisible =
    room.phase === 'round_result' ||
    room.phase === 'game_over' ||
    ((room.phase === 'drawing' || room.phase === 'stop_freeze') && !isGuesser);

  const showSubmissions = room.phase === 'reveal' || room.phase === 'round_result';

  const usedEasy = TRAIT_RAPIDE_EASY_WORDS.filter((w) => room.usedWords.has(w)).length;
  const usedHard = TRAIT_RAPIDE_HARD_WORDS.filter((w) => room.usedWords.has(w)).length;

  return {
    code: room.code,
    phase: room.phase,
    roundNumber: room.roundNumber,
    targetScore: TARGET_SCORE,
    maxGuesserTurns: MAX_GUESSER_TURNS,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      score: p.score,
      guesserCount: p.guesserCount,
      isHost: p.isHost,
      connected: p.connected,
      colorIndex: p.colorIndex,
    })),
    guesserId: room.guesserId,
    difficulty: room.difficulty,
    secretWord: wordVisible ? room.secretWord : null,
    manualFinisherIds: [...room.manualFinisherIds],
    stopThreshold: Math.min(STOP_THRESHOLD, Math.max(1, room.players.length - 1)),
    stopTriggeredAt: room.stopTriggeredAt,
    submissions: showSubmissions ? getOrderedSubmissions(room) : [],
    revealIndex: room.revealIndex,
    attemptsUsed: room.attemptsUsed,
    maxAttemptsPerDrawing: room.players.length === 3 ? 2 : 1,
    lastOutcome: room.lastOutcome,
    gameOverReason: room.gameOverReason,
    wordsRemaining: {
      easy: Math.max(0, TRAIT_RAPIDE_EASY_WORDS.length - usedEasy),
      hard: Math.max(0, TRAIT_RAPIDE_HARD_WORDS.length - usedHard),
    },
  };
}

function sendJson(ws: WebSocket | null, payload: TraitServerMessage): void {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  try {
    ws.send(JSON.stringify(payload));
  } catch {
    // Socket closed mid-send; disconnect handler will mark offline
  }
}

export function attachTraitRapideServer(httpServer: http.Server): void {
  const wss = new WebSocketServer({ noServer: true });
  const rooms = new Map<string, InternalRoom>();
  const socketToMembership = new Map<WebSocket, { roomCode: string; playerId: string }>();

  // Periodic garbage collection for abandoned rooms
  const cleanupInterval = setInterval(() => {
    const now = Date.now();
    for (const [code, room] of rooms.entries()) {
      const anyConnected = room.players.some((p) => p.connected);
      if (!anyConnected && now - room.lastActivityAt > ROOM_IDLE_TTL_MS) {
        if (room.stopTimer) clearTimeout(room.stopTimer);
        rooms.delete(code);
      }
    }
  }, 1000 * 60 * 5);
  cleanupInterval.unref?.();

  function broadcastRoomState(room: InternalRoom): void {
    room.lastActivityAt = Date.now();
    for (const player of room.players) {
      if (player.ws && player.connected) {
        sendJson(player.ws, {
          type: 'room_state',
          room: serializeRoomForPlayer(room, player.id),
        });
      }
    }
  }

  function broadcastStopSignal(room: InternalRoom, triggeredByName: string): void {
    for (const player of room.players) {
      if (player.ws && player.connected) {
        sendJson(player.ws, {
          type: 'stop_signal',
          triggeredByName,
        });
      }
    }
  }

  function clearRoomStopTimer(room: InternalRoom): void {
    if (room.stopTimer) {
      clearTimeout(room.stopTimer);
      room.stopTimer = null;
    }
  }

  function getDrawers(room: InternalRoom): InternalPlayer[] {
    return room.players.filter((p) => p.id !== room.guesserId);
  }

  function finalizeDrawingPhaseToReveal(room: InternalRoom): void {
    clearRoomStopTimer(room);
    if (room.phase !== 'stop_freeze' && room.phase !== 'drawing') return;

    // Assign remaining tokens to any drawers who did not submit in time (empty canvas fallback)
    const drawers = getDrawers(room);
    let nextToken = room.submissions.size + 1;
    for (const drawer of drawers) {
      if (!room.submissions.has(drawer.id)) {
        room.submissions.set(drawer.id, {
          playerId: drawer.id,
          playerName: drawer.name,
          token: nextToken++,
          finishedManually: false,
          strokes: [],
        });
      }
    }

    room.phase = 'reveal';
    room.revealIndex = 0;
    room.attemptsUsed = 0;
    broadcastRoomState(room);
  }

  function beginNewRound(room: InternalRoom): void {
    clearRoomStopTimer(room);

    // Pick next Devineur fairly (player with lowest guesserCount starting from guesserCursor)
    const count = room.players.length;
    if (count === 0) return;

    const minGuesserCount = Math.min(...room.players.map((p) => p.guesserCount));
    let chosenIdx = room.guesserCursor % count;
    for (let offset = 0; offset < count; offset++) {
      const idx = (room.guesserCursor + offset) % count;
      if (room.players[idx].guesserCount === minGuesserCount) {
        chosenIdx = idx;
        break;
      }
    }

    const guesser = room.players[chosenIdx];
    guesser.guesserCount += 1;
    room.guesserCursor = (chosenIdx + 1) % count;
    room.guesserId = guesser.id;
    room.roundNumber += 1;
    room.phase = 'word_select';
    room.difficulty = null;
    room.secretWord = null;
    room.manualFinisherIds = [];
    room.submissions.clear();
    room.stopTriggeredAt = null;
    room.revealIndex = 0;
    room.attemptsUsed = 0;
    room.lastOutcome = null;

    broadcastRoomState(room);
  }

  function checkGameOver(room: InternalRoom): 'score_20' | 'three_guesser_turns' | null {
    if (room.players.some((p) => p.score >= TARGET_SCORE)) {
      return 'score_20';
    }
    if (room.players.length > 0 && room.players.every((p) => p.guesserCount >= MAX_GUESSER_TURNS)) {
      return 'three_guesser_turns';
    }
    return null;
  }

  function removeOrDisconnectSocket(ws: WebSocket, permanentLeave: boolean): void {
    const membership = socketToMembership.get(ws);
    if (!membership) return;
    socketToMembership.delete(ws);

    const room = rooms.get(membership.roomCode);
    if (!room) return;

    const playerIdx = room.players.findIndex((p) => p.id === membership.playerId);
    if (playerIdx === -1) return;

    const player = room.players[playerIdx];
    if (player.ws !== ws) return;

    if (permanentLeave && room.phase === 'lobby') {
      const wasHost = player.isHost;
      room.players.splice(playerIdx, 1);
      if (room.players.length === 0) {
        clearRoomStopTimer(room);
        rooms.delete(room.code);
        return;
      }
      if (wasHost) {
        room.players[0].isHost = true;
      }
      broadcastRoomState(room);
    } else {
      player.connected = false;
      player.ws = null;
      if (permanentLeave && player.isHost) {
        const nextConnected = room.players.find((p) => p.connected && p.id !== player.id);
        if (nextConnected) {
          player.isHost = false;
          nextConnected.isHost = true;
        }
      }
      broadcastRoomState(room);
    }
  }

  function handleMessage(ws: WebSocket, msg: TraitClientMessage): void {
    if (msg.type === 'ping') {
      sendJson(ws, { type: 'pong' });
      return;
    }

    if (msg.type === 'create_room') {
      removeOrDisconnectSocket(ws, true);
      const code = generateRoomCode(rooms);
      const sessionId =
        typeof msg.sessionId === 'string' && msg.sessionId.trim()
          ? msg.sessionId.trim().slice(0, 64)
          : crypto.randomUUID();
      const playerId = crypto.randomUUID();

      const host: InternalPlayer = {
        id: playerId,
        sessionId,
        name: sanitizeName(msg.name),
        score: 0,
        guesserCount: 0,
        isHost: true,
        connected: true,
        colorIndex: 0,
        ws,
      };

      const room: InternalRoom = {
        code,
        phase: 'lobby',
        roundNumber: 0,
        players: [host],
        guesserCursor: 0,
        guesserId: null,
        difficulty: null,
        secretWord: null,
        usedWords: new Set<string>(),
        manualFinisherIds: [],
        submissions: new Map(),
        stopTriggeredAt: null,
        stopTimer: null,
        revealIndex: 0,
        attemptsUsed: 0,
        lastOutcome: null,
        gameOverReason: null,
        lastActivityAt: Date.now(),
      };

      rooms.set(code, room);
      socketToMembership.set(ws, { roomCode: code, playerId });
      sendJson(ws, {
        type: 'welcome',
        playerId,
        sessionId,
        room: serializeRoomForPlayer(room, playerId),
      });
      return;
    }

    if (msg.type === 'join_room' || msg.type === 'reconnect_room') {
      const code = typeof msg.code === 'string' ? msg.code.trim().toUpperCase() : '';
      const room = rooms.get(code);
      if (!room) {
        sendJson(ws, {
          type: 'error',
          message: `Salon « ${code || '????'} » introuvable. Vérifiez le code à 4 lettres.`,
        });
        return;
      }

      const sessionId =
        typeof msg.sessionId === 'string' && msg.sessionId.trim()
          ? msg.sessionId.trim().slice(0, 64)
          : crypto.randomUUID();

      // Reconnect existing player by sessionId
      const existing = room.players.find((p) => p.sessionId === sessionId);
      if (existing) {
        removeOrDisconnectSocket(ws, false);
        if (existing.ws && existing.ws !== ws) {
          socketToMembership.delete(existing.ws);
          try {
            existing.ws.close();
          } catch {
            // ignore
          }
        }
        existing.ws = ws;
        existing.connected = true;
        if (msg.type === 'join_room' && msg.name.trim()) {
          existing.name = sanitizeName(msg.name);
        }
        socketToMembership.set(ws, { roomCode: room.code, playerId: existing.id });
        sendJson(ws, {
          type: 'welcome',
          playerId: existing.id,
          sessionId: existing.sessionId,
          room: serializeRoomForPlayer(room, existing.id),
        });
        broadcastRoomState(room);
        return;
      }

      if (msg.type === 'reconnect_room') {
        sendJson(ws, {
          type: 'error',
          message: 'Session expirée pour ce salon. Rejoignez à nouveau avec votre prénom.',
        });
        return;
      }

      if (room.phase !== 'lobby') {
        sendJson(ws, {
          type: 'error',
          message: 'Cette partie a déjà commencé ! Attendez la fin ou créez un nouveau salon.',
        });
        return;
      }

      if (room.players.length >= MAX_PLAYERS) {
        sendJson(ws, {
          type: 'error',
          message: `Ce salon est complet (${MAX_PLAYERS} joueurs maximum).`,
        });
        return;
      }

      removeOrDisconnectSocket(ws, true);
      const playerId = crypto.randomUUID();
      const usedColorIndices = new Set(room.players.map((p) => p.colorIndex));
      let colorIndex = 0;
      while (usedColorIndices.has(colorIndex) && colorIndex < 6) {
        colorIndex++;
      }

      const newPlayer: InternalPlayer = {
        id: playerId,
        sessionId,
        name: sanitizeName(msg.name),
        score: 0,
        guesserCount: 0,
        isHost: false,
        connected: true,
        colorIndex,
        ws,
      };

      room.players.push(newPlayer);
      socketToMembership.set(ws, { roomCode: room.code, playerId });

      sendJson(ws, {
        type: 'welcome',
        playerId,
        sessionId,
        room: serializeRoomForPlayer(room, playerId),
      });
      broadcastRoomState(room);
      return;
    }

    if (msg.type === 'leave_room') {
      removeOrDisconnectSocket(ws, true);
      return;
    }

    // All remaining actions require active room membership
    const membership = socketToMembership.get(ws);
    if (!membership) {
      sendJson(ws, { type: 'error', message: 'Vous n’êtes connecté à aucun salon.' });
      return;
    }
    const room = rooms.get(membership.roomCode);
    if (!room) {
      sendJson(ws, { type: 'error', message: 'Ce salon n’existe plus.' });
      return;
    }
    const player = room.players.find((p) => p.id === membership.playerId);
    if (!player) return;

    if (msg.type === 'start_game') {
      if (!player.isHost) {
        sendJson(ws, { type: 'error', message: 'Seul l’hôte peut lancer la partie.' });
        return;
      }
      if (room.phase !== 'lobby') return;
      if (room.players.length < MIN_PLAYERS) {
        sendJson(ws, {
          type: 'error',
          message: `Il faut au moins ${MIN_PLAYERS} joueurs pour lancer Trait Rapide.`,
        });
        return;
      }
      room.roundNumber = 0;
      room.guesserCursor = 0;
      room.gameOverReason = null;
      for (const p of room.players) {
        p.score = 0;
        p.guesserCount = 0;
      }
      beginNewRound(room);
      return;
    }

    if (msg.type === 'pick_difficulty') {
      if (room.phase !== 'word_select') return;
      if (room.guesserId !== player.id) {
        sendJson(ws, { type: 'error', message: 'Seul le Devineur choisit Facile ou Difficile.' });
        return;
      }
      const difficulty: TraitRapideDifficulty = msg.difficulty === 'hard' ? 'hard' : 'easy';
      const word = pickRandomTraitWord(difficulty, room.usedWords);
      room.usedWords.add(word);
      room.difficulty = difficulty;
      room.secretWord = word;
      room.phase = 'drawing';
      room.manualFinisherIds = [];
      room.submissions.clear();
      room.stopTriggeredAt = null;
      broadcastRoomState(room);
      return;
    }

    if (msg.type === 'finish_drawing') {
      if (room.phase !== 'drawing') return;
      if (player.id === room.guesserId) return;
      if (room.submissions.has(player.id)) return;

      const token = room.submissions.size + 1;
      room.submissions.set(player.id, {
        playerId: player.id,
        playerName: player.name,
        token,
        finishedManually: true,
        strokes: sanitizeStrokes(msg.strokes),
      });
      room.manualFinisherIds.push(player.id);

      const drawers = getDrawers(room);
      const stopThreshold = Math.min(STOP_THRESHOLD, drawers.length);

      if (room.manualFinisherIds.length >= stopThreshold) {
        room.phase = 'stop_freeze';
        room.stopTriggeredAt = Date.now();
        broadcastStopSignal(room, player.name);
        broadcastRoomState(room);

        // If every drawer has already finished (e.g., 3-player game where 2 drawers = all drawers),
        // let the dramatic STOP! flash play for 1.4s then jump straight into reveal.
        const allDrawersSubmitted = drawers.every((d) => room.submissions.has(d.id));
        const waitMs = allDrawersSubmitted ? 1400 : STOP_GRACE_MS;

        clearRoomStopTimer(room);
        room.stopTimer = setTimeout(() => {
          finalizeDrawingPhaseToReveal(room);
        }, waitMs);
      } else {
        broadcastRoomState(room);
      }
      return;
    }

    if (msg.type === 'auto_submit_drawing') {
      if (room.phase !== 'stop_freeze') return;
      if (player.id === room.guesserId) return;
      if (room.submissions.has(player.id)) return;

      const token = room.submissions.size + 1;
      room.submissions.set(player.id, {
        playerId: player.id,
        playerName: player.name,
        token,
        finishedManually: false,
        strokes: sanitizeStrokes(msg.strokes),
      });

      const drawers = getDrawers(room);
      const allConnectedSubmitted = drawers
        .filter((d) => d.connected)
        .every((d) => room.submissions.has(d.id));

      if (allConnectedSubmitted && room.stopTriggeredAt) {
        const elapsed = Date.now() - room.stopTriggeredAt;
        const remainingFlash = Math.max(250, 1200 - elapsed);
        clearRoomStopTimer(room);
        room.stopTimer = setTimeout(() => {
          finalizeDrawingPhaseToReveal(room);
        }, remainingFlash);
      }
      return;
    }

    if (msg.type === 'guess_verdict') {
      if (room.phase !== 'reveal') return;
      if (player.id !== room.guesserId) {
        sendJson(ws, { type: 'error', message: 'Seul le Devineur valide ou passe au dessin suivant.' });
        return;
      }

      const ordered = getOrderedSubmissions(room);
      const currentSubmission = ordered[room.revealIndex];
      if (!currentSubmission) return;

      const guesser = room.players.find((p) => p.id === room.guesserId);
      if (!guesser) return;

      if (msg.found) {
        const pts = getPointsForToken(currentSubmission.token);
        const drawer = room.players.find((p) => p.id === currentSubmission.playerId);
        if (drawer) drawer.score += pts;
        guesser.score += pts;

        room.lastOutcome = {
          found: true,
          word: room.secretWord ?? '',
          difficulty: room.difficulty ?? 'easy',
          guesserId: guesser.id,
          guesserName: guesser.name,
          winningDrawerId: currentSubmission.playerId,
          winningDrawerName: currentSubmission.playerName,
          winningToken: currentSubmission.token,
          pointsAwarded: pts,
        };
        room.phase = 'round_result';
        broadcastRoomState(room);
        return;
      }

      // Missed! Check 3-player 2-attempt rule
      const maxAttempts = room.players.length === 3 ? 2 : 1;
      if (room.attemptsUsed + 1 < maxAttempts) {
        room.attemptsUsed += 1;
        broadcastRoomState(room);
        return;
      }

      // Move to next drawing in strict token order
      if (room.revealIndex + 1 < ordered.length) {
        room.revealIndex += 1;
        room.attemptsUsed = 0;
        broadcastRoomState(room);
        return;
      }

      // Nobody managed to make the Devineur guess it -> 0 points
      room.lastOutcome = {
        found: false,
        word: room.secretWord ?? '',
        difficulty: room.difficulty ?? 'easy',
        guesserId: guesser.id,
        guesserName: guesser.name,
        winningDrawerId: null,
        winningDrawerName: null,
        winningToken: null,
        pointsAwarded: 0,
      };
      room.phase = 'round_result';
      broadcastRoomState(room);
      return;
    }

    if (msg.type === 'next_round') {
      if (room.phase !== 'round_result') return;
      if (!player.isHost && player.id !== room.guesserId) {
        sendJson(ws, {
          type: 'error',
          message: 'Seul l’hôte ou le Devineur peut passer à la manche suivante.',
        });
        return;
      }
      const endReason = checkGameOver(room);
      if (endReason) {
        room.gameOverReason = endReason;
        room.phase = 'game_over';
        broadcastRoomState(room);
      } else {
        beginNewRound(room);
      }
      return;
    }

    if (msg.type === 'restart_game') {
      if (!player.isHost) {
        sendJson(ws, { type: 'error', message: 'Seul l’hôte peut relancer une nouvelle partie.' });
        return;
      }
      clearRoomStopTimer(room);
      room.phase = 'lobby';
      room.roundNumber = 0;
      room.guesserCursor = 0;
      room.guesserId = null;
      room.difficulty = null;
      room.secretWord = null;
      room.usedWords.clear();
      room.manualFinisherIds = [];
      room.submissions.clear();
      room.stopTriggeredAt = null;
      room.revealIndex = 0;
      room.attemptsUsed = 0;
      room.lastOutcome = null;
      room.gameOverReason = null;
      for (const p of room.players) {
        p.score = 0;
        p.guesserCount = 0;
      }
      broadcastRoomState(room);
    }
  }

  wss.on('connection', (ws) => {
    ws.on('message', (data) => {
      try {
        const text = typeof data === 'string' ? data : data.toString('utf8');
        if (text.length > 250_000) {
          sendJson(ws, { type: 'error', message: 'Dessin trop volumineux.' });
          return;
        }
        const parsed = JSON.parse(text) as TraitClientMessage;
        if (parsed && typeof parsed.type === 'string') {
          handleMessage(ws, parsed);
        }
      } catch {
        sendJson(ws, { type: 'error', message: 'Message invalide reçu par le serveur.' });
      }
    });

    ws.on('close', () => {
      removeOrDisconnectSocket(ws, false);
    });

    ws.on('error', () => {
      removeOrDisconnectSocket(ws, false);
    });
  });

  // Coexist cleanly with Vite's own WebSocket upgrade handler by matching ONLY /ws/trait-rapide
  httpServer.on('upgrade', (request, socket, head) => {
    const rawUrl = request.url || '';
    const pathname = rawUrl.split('?')[0];
    if (pathname !== '/ws/trait-rapide') {
      return;
    }
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  });
}
