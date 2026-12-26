import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  TRAIT_RAPIDE_EASY_WORDS,
  TRAIT_RAPIDE_HARD_WORDS,
  pickRandomTraitWord,
} from '../data/traitRapideWords';
import type {
  TraitRapideDifficulty,
  TraitRapidePhase,
  TraitRapidePlayerView,
  TraitRapideRoomState,
  TraitRapideRoundOutcome,
  TraitRapideSubmissionView,
  TraitStroke,
} from '../types/traitRapide';
import { auth, db, handleFirestoreError, OperationType } from './firebaseClient';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const TARGET_SCORE = 20;
const MAX_GUESSER_TURNS = 3;
const STOP_THRESHOLD = 2;
const MAX_PLAYERS = 6;
const MAX_STROKES = 160;
const MAX_POINTS_PER_STROKE = 600;

interface FirestoreRoomDoc {
  code: string;
  hostUid: string;
  hostPlayerId: string;
  phase: TraitRapidePhase;
  roundNumber: number;
  guesserCursor: number;
  guesserId: string;
  difficulty: '' | TraitRapideDifficulty;
  secretWord: string;
  manualFinisherIds: string[];
  stopTriggeredAt: number;
  stopTriggeredByName: string;
  revealIndex: number;
  attemptsUsed: number;
  lastOutcome?: TraitRapideRoundOutcome | null;
  gameOverReason: '' | 'score_20' | 'three_guesser_turns';
  playerCount: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

interface FirestorePlayerDoc {
  id: string;
  uid: string;
  name: string;
  score: number;
  guesserCount: number;
  isHost: boolean;
  colorIndex: number;
  joinedAt: Timestamp;
  updatedAt: Timestamp;
}

interface FirestoreSubmissionDoc {
  roundNumber: number;
  playerId: string;
  uid: string;
  playerName: string;
  tokenNumber: number;
  finishedManually: boolean;
  strokes: TraitStroke[];
  submittedAt: Timestamp;
}

function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return code;
}

function sanitizeName(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ').slice(0, 24);
  return cleaned || 'Joueur';
}

function sanitizePlayerId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return cleaned || `p_${Date.now()}`;
}

export function sanitizeStrokesForFirestore(raw: TraitStroke[]): TraitStroke[] {
  const safe: TraitStroke[] = [];
  for (let i = 0; i < Math.min(raw.length, MAX_STROKES); i++) {
    const s = raw[i];
    if (!s || !Array.isArray(s.points) || s.points.length < 2) continue;
    const boundedPoints: number[] = [];
    const maxCoords = Math.min(s.points.length, MAX_POINTS_PER_STROKE);
    // Keep interleaved [x, y] pairs intact
    const evenMax = maxCoords % 2 === 0 ? maxCoords : maxCoords - 1;
    for (let j = 0; j < evenMax; j++) {
      const v = Number(s.points[j]);
      if (!Number.isFinite(v)) continue;
      boundedPoints.push(Math.round(Math.min(1, Math.max(0, v)) * 10000) / 10000);
    }
    if (boundedPoints.length < 2) continue;
    const rawSize = Number(s.size);
    const size = Number.isFinite(rawSize)
      ? Math.min(1, Math.max(0.002, Math.round(rawSize * 10000) / 10000))
      : 0.012;
    safe.push({
      points: boundedPoints,
      size,
      eraser: Boolean(s.eraser),
    });
  }
  return safe;
}

function requireVerifiedUid(): string {
  const user = auth.currentUser;
  if (!user || !user.uid) {
    throw new Error(
      'Connectez votre compte Google (depuis l’écran d’accueil) pour activer le mode multi-téléphones Firebase.'
    );
  }
  if (!user.emailVerified) {
    throw new Error('Votre compte Google doit avoir une adresse e-mail vérifiée.');
  }
  return user.uid;
}

export function getPointsForToken(token: number): number {
  if (token === 1) return 3;
  if (token === 2) return 2;
  return 1;
}

function orderSubmissions(
  subs: FirestoreSubmissionDoc[],
  manualFinisherIds: string[]
): TraitRapideSubmissionView[] {
  const manualRank = new Map<string, number>();
  manualFinisherIds.forEach((id, idx) => manualRank.set(id, idx + 1));

  const sorted = [...subs].sort((a, b) => {
    const aManual = manualRank.get(a.playerId);
    const bManual = manualRank.get(b.playerId);
    if (aManual !== undefined && bManual !== undefined) return aManual - bManual;
    if (aManual !== undefined) return -1;
    if (bManual !== undefined) return 1;
    const aMs = a.submittedAt?.toMillis?.() ?? 0;
    const bMs = b.submittedAt?.toMillis?.() ?? 0;
    return aMs - bMs;
  });

  return sorted.map((s, idx) => ({
    playerId: s.playerId,
    playerName: s.playerName,
    token: idx + 1,
    finishedManually: s.finishedManually,
    strokes: Array.isArray(s.strokes) ? s.strokes : [],
  }));
}

function buildRoomStateView(
  roomDoc: FirestoreRoomDoc,
  playerDocs: FirestorePlayerDoc[],
  submissionDocs: FirestoreSubmissionDoc[],
  myPlayerId: string
): TraitRapideRoomState {
  const players: TraitRapidePlayerView[] = playerDocs.map((p) => ({
    id: p.id,
    name: p.name,
    score: p.score,
    guesserCount: p.guesserCount,
    isHost: p.isHost,
    connected: true,
    colorIndex: p.colorIndex,
  }));

  const drawersCount = Math.max(1, players.length - 1);
  const stopThreshold = Math.min(STOP_THRESHOLD, drawersCount);
  const maxAttemptsPerDrawing = players.length <= 3 ? 2 : 1;

  // Mask secretWord for the Devineur while they are guessing
  const isMeGuesser = Boolean(roomDoc.guesserId) && roomDoc.guesserId === myPlayerId;
  const hideWord =
    isMeGuesser &&
    (roomDoc.phase === 'drawing' || roomDoc.phase === 'stop_freeze' || roomDoc.phase === 'reveal');

  const orderedSubs =
    roomDoc.phase === 'reveal' || roomDoc.phase === 'round_result' || roomDoc.phase === 'game_over'
      ? orderSubmissions(submissionDocs, roomDoc.manualFinisherIds || [])
      : [];

  return {
    code: roomDoc.code,
    phase: roomDoc.phase,
    roundNumber: roomDoc.roundNumber,
    targetScore: TARGET_SCORE,
    maxGuesserTurns: MAX_GUESSER_TURNS,
    players,
    guesserId: roomDoc.guesserId || null,
    difficulty: roomDoc.difficulty || null,
    secretWord: hideWord ? null : roomDoc.secretWord || null,
    manualFinisherIds: roomDoc.manualFinisherIds || [],
    stopThreshold,
    stopTriggeredAt: roomDoc.stopTriggeredAt > 0 ? roomDoc.stopTriggeredAt : null,
    submissions: orderedSubs,
    revealIndex: roomDoc.revealIndex,
    attemptsUsed: roomDoc.attemptsUsed,
    maxAttemptsPerDrawing,
    lastOutcome: roomDoc.lastOutcome ?? null,
    gameOverReason: roomDoc.gameOverReason || null,
    wordsRemaining: {
      easy: TRAIT_RAPIDE_EASY_WORDS.length,
      hard: TRAIT_RAPIDE_HARD_WORDS.length,
    },
  };
}

export async function createTraitRoom(
  rawName: string,
  rawSessionId: string
): Promise<{ code: string; playerId: string }> {
  const uid = requireVerifiedUid();
  const name = sanitizeName(rawName);
  const playerId = sanitizePlayerId(rawSessionId);

  let code = generateRoomCode();
  for (let attempt = 0; attempt < 6; attempt++) {
    const candidateRef = doc(db, 'traitRapideRooms', code);
    try {
      const snap = await getDoc(candidateRef);
      if (!snap.exists()) break;
      code = generateRoomCode();
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `traitRapideRooms/${code}`);
    }
  }

  const roomPath = `traitRapideRooms/${code}`;
  const playerPath = `traitRapideRooms/${code}/players/${playerId}`;

  try {
    await setDoc(doc(db, 'traitRapideRooms', code), {
      code,
      hostUid: uid,
      hostPlayerId: playerId,
      phase: 'lobby',
      roundNumber: 0,
      guesserCursor: 0,
      guesserId: '',
      difficulty: '',
      secretWord: '',
      manualFinisherIds: [],
      stopTriggeredAt: 0,
      stopTriggeredByName: '',
      revealIndex: 0,
      attemptsUsed: 0,
      lastOutcome: null,
      gameOverReason: '',
      playerCount: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, roomPath);
  }

  try {
    await setDoc(doc(db, 'traitRapideRooms', code, 'players', playerId), {
      id: playerId,
      uid,
      name,
      score: 0,
      guesserCount: 0,
      isHost: true,
      colorIndex: 0,
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, playerPath);
  }

  return { code, playerId };
}

export async function joinTraitRoom(
  rawCode: string,
  rawName: string,
  rawSessionId: string
): Promise<{ code: string; playerId: string }> {
  const uid = requireVerifiedUid();
  const code = rawCode.trim().toUpperCase();
  if (!/^[A-Z2-9]{4}$/.test(code)) {
    throw new Error('Code de salon invalide (4 caractères majuscules attendus).');
  }
  const name = sanitizeName(rawName);
  const playerId = sanitizePlayerId(rawSessionId);

  const roomRef = doc(db, 'traitRapideRooms', code);
  const playerRef = doc(db, 'traitRapideRooms', code, 'players', playerId);

  let roomSnap;
  try {
    roomSnap = await getDoc(roomRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `traitRapideRooms/${code}`);
  }

  if (!roomSnap.exists()) {
    throw new Error(`Aucun salon trouvé avec le code « ${code} ».`);
  }

  const roomData = roomSnap.data() as FirestoreRoomDoc;

  // Check if this device/player is already in the room (smooth reconnect!)
  let existingPlayerSnap;
  try {
    existingPlayerSnap = await getDoc(playerRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `traitRapideRooms/${code}/players/${playerId}`);
  }

  if (existingPlayerSnap.exists()) {
    try {
      await updateDoc(playerRef, {
        name,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Non-blocking name refresh
    }
    return { code, playerId };
  }

  if (roomData.phase !== 'lobby') {
    throw new Error('Cette partie a déjà commencé ! Attendez la fin pour rejoindre.');
  }

  if (roomData.playerCount >= MAX_PLAYERS) {
    throw new Error('Ce salon est complet (6 joueurs maximum).');
  }

  try {
    await setDoc(playerRef, {
      id: playerId,
      uid,
      name,
      score: 0,
      guesserCount: 0,
      isHost: false,
      colorIndex: Math.min(5, Math.max(0, roomData.playerCount)),
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `traitRapideRooms/${code}/players/${playerId}`);
  }

  try {
    await updateDoc(roomRef, {
      playerCount: Math.min(MAX_PLAYERS, roomData.playerCount + 1),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `traitRapideRooms/${code}`);
  }

  return { code, playerId };
}

export async function leaveTraitRoom(code: string, playerId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const roomRef = doc(db, 'traitRapideRooms', code);
  const playerRef = doc(db, 'traitRapideRooms', code, 'players', playerId);

  try {
    await deleteDoc(playerRef);
  } catch {
    // Ignore if already removed
  }

  try {
    const roomSnap = await getDoc(roomRef);
    if (!roomSnap.exists()) return;
    const data = roomSnap.data() as FirestoreRoomDoc;
    if (data.phase === 'lobby' && data.playerCount > 1) {
      await updateDoc(roomRef, {
        playerCount: Math.max(1, data.playerCount - 1),
        updatedAt: serverTimestamp(),
      });
    } else if (data.hostUid === uid && data.playerCount <= 1) {
      await deleteDoc(roomRef);
    }
  } catch {
    // Best-effort cleanup
  }
}

export async function startTraitGame(
  code: string,
  players: TraitRapidePlayerView[]
): Promise<void> {
  requireVerifiedUid();
  if (players.length < 3) {
    throw new Error('Il faut au moins 3 joueurs pour lancer une partie de Trait Rapide.');
  }

  const firstGuesser = players[0];
  const batch = writeBatch(db);

  players.forEach((p, idx) => {
    batch.update(doc(db, 'traitRapideRooms', code, 'players', p.id), {
      score: 0,
      guesserCount: idx === 0 ? 1 : 0,
      updatedAt: serverTimestamp(),
    });
  });

  batch.update(doc(db, 'traitRapideRooms', code), {
    phase: 'word_select',
    roundNumber: 1,
    guesserCursor: 1 % players.length,
    guesserId: firstGuesser.id,
    difficulty: '',
    secretWord: '',
    manualFinisherIds: [],
    stopTriggeredAt: 0,
    stopTriggeredByName: '',
    revealIndex: 0,
    attemptsUsed: 0,
    lastOutcome: null,
    gameOverReason: '',
    playerCount: players.length,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `traitRapideRooms/${code}`);
  }
}

export async function pickTraitDifficulty(
  code: string,
  difficulty: TraitRapideDifficulty,
  usedWords: Set<string>
): Promise<string> {
  requireVerifiedUid();
  const word = pickRandomTraitWord(difficulty, usedWords);
  usedWords.add(word);

  try {
    await updateDoc(doc(db, 'traitRapideRooms', code), {
      phase: 'drawing',
      difficulty,
      secretWord: word.slice(0, 80),
      manualFinisherIds: [],
      stopTriggeredAt: 0,
      stopTriggeredByName: '',
      revealIndex: 0,
      attemptsUsed: 0,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `traitRapideRooms/${code}`);
  }

  return word;
}

export async function finishTraitDrawing(
  code: string,
  roundNumber: number,
  playerId: string,
  playerName: string,
  strokes: TraitStroke[],
  totalDrawersCount: number
): Promise<void> {
  const uid = requireVerifiedUid();
  const safeStrokes = sanitizeStrokesForFirestore(strokes);
  const safeName = sanitizeName(playerName);
  const submissionId = `${roundNumber}_${playerId}`;
  const roomRef = doc(db, 'traitRapideRooms', code);
  const subRef = doc(db, 'traitRapideRooms', code, 'submissions', submissionId);

  const stopThreshold = Math.min(STOP_THRESHOLD, Math.max(1, totalDrawersCount));

  // First record the drawer's submission
  let assignedToken = 1;
  try {
    await runTransaction(db, async (tx) => {
      const roomSnap = await tx.get(roomRef);
      if (!roomSnap.exists()) return;
      const roomData = roomSnap.data() as FirestoreRoomDoc;
      if (roomData.phase !== 'drawing' && roomData.phase !== 'stop_freeze') return;

      const currentFinishers = Array.isArray(roomData.manualFinisherIds)
        ? [...roomData.manualFinisherIds]
        : [];
      if (currentFinishers.includes(playerId)) return;

      currentFinishers.push(playerId);
      assignedToken = currentFinishers.length;

      const shouldStop = currentFinishers.length >= stopThreshold;
      tx.update(roomRef, {
        manualFinisherIds: currentFinishers.slice(0, 6),
        phase: shouldStop ? 'stop_freeze' : roomData.phase,
        stopTriggeredAt: shouldStop && roomData.stopTriggeredAt === 0 ? Date.now() : roomData.stopTriggeredAt,
        stopTriggeredByName:
          shouldStop && !roomData.stopTriggeredByName ? safeName : roomData.stopTriggeredByName,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `traitRapideRooms/${code}`);
  }

  try {
    await setDoc(subRef, {
      roundNumber,
      playerId,
      uid,
      playerName: safeName,
      tokenNumber: Math.min(6, Math.max(1, assignedToken)),
      finishedManually: true,
      strokes: safeStrokes,
      submittedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `traitRapideRooms/${code}/submissions/${submissionId}`
    );
  }
}

export async function autoSubmitTraitDrawing(
  code: string,
  roundNumber: number,
  playerId: string,
  playerName: string,
  strokes: TraitStroke[]
): Promise<void> {
  const uid = requireVerifiedUid();
  const submissionId = `${roundNumber}_${playerId}`;
  const subRef = doc(db, 'traitRapideRooms', code, 'submissions', submissionId);

  try {
    const existingSnap = await getDoc(subRef);
    if (existingSnap.exists()) return;
  } catch {
    // Proceed to write
  }

  try {
    await setDoc(subRef, {
      roundNumber,
      playerId,
      uid,
      playerName: sanitizeName(playerName),
      tokenNumber: 0,
      finishedManually: false,
      strokes: sanitizeStrokesForFirestore(strokes),
      submittedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `traitRapideRooms/${code}/submissions/${submissionId}`
    );
  }
}

export async function advanceStopFreezeToReveal(code: string): Promise<void> {
  requireVerifiedUid();
  const roomRef = doc(db, 'traitRapideRooms', code);
  try {
    const snap = await getDoc(roomRef);
    if (!snap.exists()) return;
    const data = snap.data() as FirestoreRoomDoc;
    if (data.phase !== 'stop_freeze') return;
    await updateDoc(roomRef, {
      phase: 'reveal',
      revealIndex: 0,
      attemptsUsed: 0,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `traitRapideRooms/${code}`);
  }
}

export async function submitTraitGuessVerdict(
  code: string,
  found: boolean,
  room: TraitRapideRoomState
): Promise<void> {
  requireVerifiedUid();
  if (room.phase !== 'reveal') return;
  const currentSubmission = room.submissions[room.revealIndex];
  if (!currentSubmission || !room.guesserId) return;

  const guesser = room.players.find((p) => p.id === room.guesserId);
  const drawer = room.players.find((p) => p.id === currentSubmission.playerId);
  if (!guesser) return;

  // Read secretWord directly from Firestore room doc because guesser's UI state masks secretWord!
  let realWord = room.secretWord || '';
  try {
    const snap = await getDoc(doc(db, 'traitRapideRooms', code));
    if (snap.exists()) {
      realWord = String((snap.data() as FirestoreRoomDoc).secretWord || realWord);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `traitRapideRooms/${code}`);
  }

  const roomRef = doc(db, 'traitRapideRooms', code);

  if (found) {
    const pts = getPointsForToken(currentSubmission.token);
    const updatedPlayers = room.players.map((p) => {
      if (p.id === guesser.id || p.id === currentSubmission.playerId) {
        return { ...p, score: p.score + pts };
      }
      return p;
    });

    const reachedTarget = updatedPlayers.some((p) => p.score >= TARGET_SCORE);
    const allDoneTurns = updatedPlayers.every((p) => p.guesserCount >= MAX_GUESSER_TURNS);
    const gameOverReason: '' | 'score_20' | 'three_guesser_turns' = reachedTarget
      ? 'score_20'
      : allDoneTurns
        ? 'three_guesser_turns'
        : '';

    const outcome: TraitRapideRoundOutcome = {
      found: true,
      word: realWord.slice(0, 80),
      difficulty: room.difficulty || 'easy',
      guesserId: guesser.id,
      guesserName: guesser.name.slice(0, 24),
      winningDrawerId: currentSubmission.playerId,
      winningDrawerName: currentSubmission.playerName.slice(0, 24),
      winningToken: currentSubmission.token,
      pointsAwarded: pts,
    };

    const batch = writeBatch(db);
    if (drawer) {
      batch.update(doc(db, 'traitRapideRooms', code, 'players', drawer.id), {
        score: drawer.score + pts,
        updatedAt: serverTimestamp(),
      });
    }
    batch.update(doc(db, 'traitRapideRooms', code, 'players', guesser.id), {
      score: guesser.score + pts,
      updatedAt: serverTimestamp(),
    });
    batch.update(roomRef, {
      phase: gameOverReason ? 'game_over' : 'round_result',
      lastOutcome: outcome,
      gameOverReason,
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `traitRapideRooms/${code}`);
    }
    return;
  }

  // Wrong guess: check 2nd attempt on 3-player mode or advance to next drawing
  const nextAttempts = room.attemptsUsed + 1;
  if (nextAttempts < room.maxAttemptsPerDrawing) {
    try {
      await updateDoc(roomRef, {
        attemptsUsed: nextAttempts,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `traitRapideRooms/${code}`);
    }
    return;
  }

  const nextRevealIdx = room.revealIndex + 1;
  if (nextRevealIdx < room.submissions.length) {
    try {
      await updateDoc(roomRef, {
        revealIndex: nextRevealIdx,
        attemptsUsed: 0,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `traitRapideRooms/${code}`);
    }
    return;
  }

  // Nobody guessed the word on any drawing
  const allDoneTurns = room.players.every((p) => p.guesserCount >= MAX_GUESSER_TURNS);
  const gameOverReason: '' | 'three_guesser_turns' = allDoneTurns ? 'three_guesser_turns' : '';
  const outcome: TraitRapideRoundOutcome = {
    found: false,
    word: realWord.slice(0, 80),
    difficulty: room.difficulty || 'easy',
    guesserId: guesser.id,
    guesserName: guesser.name.slice(0, 24),
    winningDrawerId: null,
    winningDrawerName: null,
    winningToken: null,
    pointsAwarded: 0,
  };

  try {
    await updateDoc(roomRef, {
      phase: gameOverReason ? 'game_over' : 'round_result',
      lastOutcome: outcome,
      gameOverReason,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `traitRapideRooms/${code}`);
  }
}

export async function startNextTraitRound(
  code: string,
  room: TraitRapideRoomState
): Promise<void> {
  requireVerifiedUid();
  if (room.players.length < 3) return;

  const roomSnap = await getDoc(doc(db, 'traitRapideRooms', code));
  if (!roomSnap.exists()) return;
  const rawRoom = roomSnap.data() as FirestoreRoomDoc;

  const count = room.players.length;
  const minTurns = Math.min(...room.players.map((p) => p.guesserCount));
  let chosenIdx = rawRoom.guesserCursor % count;
  for (let offset = 0; offset < count; offset++) {
    const idx = (rawRoom.guesserCursor + offset) % count;
    if (room.players[idx].guesserCount === minTurns) {
      chosenIdx = idx;
      break;
    }
  }
  const nextGuesser = room.players[chosenIdx];

  const batch = writeBatch(db);
  batch.update(doc(db, 'traitRapideRooms', code, 'players', nextGuesser.id), {
    guesserCount: nextGuesser.guesserCount + 1,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'traitRapideRooms', code), {
    phase: 'word_select',
    roundNumber: room.roundNumber + 1,
    guesserCursor: (chosenIdx + 1) % count,
    guesserId: nextGuesser.id,
    difficulty: '',
    secretWord: '',
    manualFinisherIds: [],
    stopTriggeredAt: 0,
    stopTriggeredByName: '',
    revealIndex: 0,
    attemptsUsed: 0,
    lastOutcome: null,
    gameOverReason: '',
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `traitRapideRooms/${code}`);
  }
}

export async function restartTraitGame(
  code: string,
  players: TraitRapidePlayerView[]
): Promise<void> {
  requireVerifiedUid();
  const batch = writeBatch(db);

  players.forEach((p) => {
    batch.update(doc(db, 'traitRapideRooms', code, 'players', p.id), {
      score: 0,
      guesserCount: 0,
      updatedAt: serverTimestamp(),
    });
  });

  batch.update(doc(db, 'traitRapideRooms', code), {
    phase: 'lobby',
    roundNumber: 0,
    guesserCursor: 0,
    guesserId: '',
    difficulty: '',
    secretWord: '',
    manualFinisherIds: [],
    stopTriggeredAt: 0,
    stopTriggeredByName: '',
    revealIndex: 0,
    attemptsUsed: 0,
    lastOutcome: null,
    gameOverReason: '',
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `traitRapideRooms/${code}`);
  }

  // Best-effort cleanup of previous round submissions
  try {
    const subsSnap = await getDocs(
      query(collection(db, 'traitRapideRooms', code, 'submissions'), limit(50))
    );
    if (!subsSnap.empty) {
      const cleanupBatch = writeBatch(db);
      subsSnap.docs.forEach((d) => cleanupBatch.delete(d.ref));
      await cleanupBatch.commit();
    }
  } catch {
    // Non-blocking
  }
}

export function subscribeTraitRapideRoom(
  code: string,
  myPlayerId: string,
  callbacks: {
    onState: (room: TraitRapideRoomState, rawHostUid: string) => void;
    onStopSignal: (triggeredByName: string, roundNumber: number) => void;
    onDeleted: () => void;
    onError: (message: string) => void;
  }
): () => void {
  let latestRoom: FirestoreRoomDoc | null = null;
  let latestPlayers: FirestorePlayerDoc[] = [];
  let latestSubmissions: FirestoreSubmissionDoc[] = [];
  let subscribedRoundNumber = 0;
  let unsubSubmissions: (() => void) | null = null;
  let lastStopNotifiedRound = -1;

  const emitIfReady = () => {
    if (!latestRoom) return;
    const view = buildRoomStateView(latestRoom, latestPlayers, latestSubmissions, myPlayerId);
    callbacks.onState(view, latestRoom.hostUid);

    if (
      latestRoom.phase === 'stop_freeze' &&
      latestRoom.roundNumber > 0 &&
      lastStopNotifiedRound !== latestRoom.roundNumber
    ) {
      lastStopNotifiedRound = latestRoom.roundNumber;
      callbacks.onStopSignal(latestRoom.stopTriggeredByName || 'Un joueur', latestRoom.roundNumber);
    }
  };

  const ensureSubmissionsSubscription = (roundNum: number) => {
    if (roundNum === subscribedRoundNumber) return;
    if (unsubSubmissions) {
      unsubSubmissions();
      unsubSubmissions = null;
    }
    subscribedRoundNumber = roundNum;
    latestSubmissions = [];

    if (roundNum <= 0) return;

    const subsPath = `traitRapideRooms/${code}/submissions`;
    const subsQuery = query(
      collection(db, 'traitRapideRooms', code, 'submissions'),
      where('roundNumber', '==', roundNum),
      limit(10)
    );

    unsubSubmissions = onSnapshot(
      subsQuery,
      (snap) => {
        latestSubmissions = snap.docs.map((d) => d.data() as FirestoreSubmissionDoc);
        emitIfReady();
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, subsPath);
        } catch {
          callbacks.onError('Impossible de synchroniser les dessins de la manche.');
        }
      }
    );
  };

  const roomPath = `traitRapideRooms/${code}`;
  const unsubRoom = onSnapshot(
    doc(db, 'traitRapideRooms', code),
    (snap) => {
      if (!snap.exists()) {
        callbacks.onDeleted();
        return;
      }
      latestRoom = snap.data() as FirestoreRoomDoc;
      ensureSubmissionsSubscription(latestRoom.roundNumber);
      emitIfReady();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, roomPath);
      } catch {
        callbacks.onError('Connexion au salon Firebase interrompue.');
      }
    }
  );

  const playersPath = `traitRapideRooms/${code}/players`;
  const playersQuery = query(
    collection(db, 'traitRapideRooms', code, 'players'),
    orderBy('joinedAt', 'asc'),
    limit(10)
  );
  const unsubPlayers = onSnapshot(
    playersQuery,
    (snap) => {
      latestPlayers = snap.docs.map((d) => d.data() as FirestorePlayerDoc);
      emitIfReady();
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, playersPath);
      } catch {
        callbacks.onError('Impossible de synchroniser la liste des joueurs.');
      }
    }
  );

  return () => {
    unsubRoom();
    unsubPlayers();
    if (unsubSubmissions) unsubSubmissions();
  };
}
