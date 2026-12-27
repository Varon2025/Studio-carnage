import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Eye,
  Flag,
  Loader2,
  LogIn,
  LogOut,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Smartphone,
  Sparkles,
  Tablet,
  Trash2,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import type { Artist } from '../types';
import type {
  TraitRapideDifficulty,
  TraitRapidePlayerView,
  TraitRapideRoomState,
  TraitRapideRoundOutcome,
  TraitRapideSubmissionView,
  TraitStroke,
} from '../types/traitRapide';
import {
  TRAIT_RAPIDE_EASY_WORDS,
  TRAIT_RAPIDE_HARD_WORDS,
  TRAIT_RAPIDE_TOTAL_WORDS,
  pickRandomTraitWord,
} from '../data/traitRapideWords';
import {
  playCorrectGuessSound,
  playDrawSound,
  playFinishSound,
  playMissedGuessSound,
  playRerollSound,
  playStopBuzzer,
  playTokenLockSound,
  triggerHapticStop,
  triggerHapticTap,
} from '../utils/soundFx';
import { auth } from '../services/firebaseClient';
import {
  advanceStopFreezeToReveal,
  autoSubmitTraitDrawing,
  createTraitRoom,
  finishTraitDrawing,
  joinTraitRoom,
  leaveTraitRoom,
  pickTraitDifficulty,
  restartTraitGame,
  startNextTraitRound,
  startTraitGame,
  submitTraitGuessVerdict,
  subscribeTraitRapideRoom,
} from '../services/traitRapideFirestore';
import { TraitRapideCanvas } from './TraitRapideCanvas';

interface TraitRapideGameProps {
  defaultPlayerName: string;
  familyArtists: Artist[];
  soundEnabled: boolean;
  isLoggingIn?: boolean;
  onGoogleLogin?: () => Promise<boolean>;
  onToggleSound: () => void;
  onBackToFamilyHub: () => void;
}

type PlayMode = 'multi' | 'local';

const TOKEN_STYLES: Record<
  number,
  { bg: string; text: string; ring: string; label: string; ptsLabel: string }
> = {
  1: {
    bg: 'bg-amber-400',
    text: 'text-amber-950',
    ring: 'border-amber-500',
    label: 'Jeton 1',
    ptsLabel: '+3 pts chacun',
  },
  2: {
    bg: 'bg-blue-600',
    text: 'text-white',
    ring: 'border-blue-700',
    label: 'Jeton 2',
    ptsLabel: '+2 pts chacun',
  },
  3: {
    bg: 'bg-emerald-600',
    text: 'text-white',
    ring: 'border-emerald-700',
    label: 'Jeton 3',
    ptsLabel: '+1 pt chacun',
  },
  4: {
    bg: 'bg-violet-600',
    text: 'text-white',
    ring: 'border-violet-700',
    label: 'Jeton 4',
    ptsLabel: '+1 pt chacun',
  },
  5: {
    bg: 'bg-rose-600',
    text: 'text-white',
    ring: 'border-rose-700',
    label: 'Jeton 5',
    ptsLabel: '+1 pt chacun',
  },
};

const PLAYER_SWATCHES = [
  'bg-blue-600',
  'bg-rose-600',
  'bg-emerald-600',
  'bg-amber-500',
  'bg-violet-600',
  'bg-cyan-600',
];

function getTokenStyle(token: number) {
  return (
    TOKEN_STYLES[token] ?? {
      bg: 'bg-zinc-700',
      text: 'text-white',
      ring: 'border-zinc-800',
      label: `Jeton ${token}`,
      ptsLabel: '+1 pt chacun',
    }
  );
}

function getPointsForToken(token: number): number {
  if (token === 1) return 3;
  if (token === 2) return 2;
  return 1;
}

function getOrCreateSessionId(): string {
  const key = 'atelier_trait_rapide_session_id';
  try {
    const existing = sessionStorage.getItem(key);
    if (existing) return existing;
    const created =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `tr-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
    sessionStorage.setItem(key, created);
    return created;
  } catch {
    return `tr-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
  }
}

// ============================================================================
// LOCAL 1-SCREEN PASS-AND-PLAY STATE (for single-tablet family play or offline)
// ============================================================================
interface LocalGameState {
  phase:
    | 'setup'
    | 'word_select'
    | 'pass_to_drawer'
    | 'drawing'
    | 'stop_freeze'
    | 'reveal'
    | 'round_result'
    | 'game_over';
  players: TraitRapidePlayerView[];
  roundNumber: number;
  guesserCursor: number;
  guesserId: string | null;
  difficulty: TraitRapideDifficulty | null;
  secretWord: string | null;
  usedWords: string[];
  drawerQueueIds: string[];
  currentDrawerIdx: number;
  drawerStartMs: number;
  rawDrawings: {
    playerId: string;
    playerName: string;
    elapsedMs: number;
    strokes: TraitStroke[];
  }[];
  submissions: TraitRapideSubmissionView[];
  revealIndex: number;
  attemptsUsed: number;
  lastOutcome: TraitRapideRoundOutcome | null;
  gameOverReason: 'score_20' | 'three_guesser_turns' | null;
}

function buildInitialLocalPlayers(familyArtists: Artist[]): TraitRapidePlayerView[] {
  const baseNames = familyArtists.map((a) => a.name).filter(Boolean);
  const seedNames = [...baseNames];
  if (!seedNames.some((n) => n.toLowerCase() === 'parent') && seedNames.length < 3) {
    seedNames.push('Parent');
  }
  while (seedNames.length < 3) {
    seedNames.push(`Joueur ${seedNames.length + 1}`);
  }
  return seedNames.slice(0, 6).map((name, idx) => ({
    id: `local-p-${idx + 1}`,
    name,
    score: 0,
    guesserCount: 0,
    isHost: idx === 0,
    connected: true,
    colorIndex: idx % PLAYER_SWATCHES.length,
  }));
}

export const TraitRapideGame: React.FC<TraitRapideGameProps> = ({
  defaultPlayerName,
  familyArtists,
  soundEnabled,
  isLoggingIn,
  onGoogleLogin,
  onToggleSound,
  onBackToFamilyHub,
}) => {
  const [playMode, setPlayMode] = useState<PlayMode>('multi');

  // --- Multiplayer Firebase Firestore State ---
  const sessionIdRef = useRef<string>(getOrCreateSessionId());
  const usedWordsMultiRef = useRef<Set<string>>(new Set());

  const [authReady, setAuthReady] = useState<boolean>(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [activeRoomCode, setActiveRoomCode] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<boolean>(false);
  const [playerName, setPlayerName] = useState<string>(defaultPlayerName || 'Joueur');
  const [joinCode, setJoinCode] = useState<string>('');
  const [myPlayerId, setMyPlayerId] = useState<string | null>(null);
  const [room, setRoom] = useState<TraitRapideRoomState | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [stopFlashBy, setStopFlashBy] = useState<string | null>(null);

  // Drawing canvas state (shared across active drawing turn)
  const [myStrokes, setMyStrokes] = useState<TraitStroke[]>([]);
  const myStrokesRef = useRef<TraitStroke[]>([]);
  const roomRef = useRef<TraitRapideRoomState | null>(null);
  const soundEnabledRef = useRef<boolean>(soundEnabled);
  const prevPhaseRef = useRef<string | null>(null);
  const prevRoundRef = useRef<number>(0);

  useEffect(() => {
    myStrokesRef.current = myStrokes;
  }, [myStrokes]);

  useEffect(() => {
    roomRef.current = room;
  }, [room]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  // --- Local 1-Screen State ---
  const [localState, setLocalState] = useState<LocalGameState>(() => ({
    phase: 'setup',
    players: buildInitialLocalPlayers(familyArtists),
    roundNumber: 0,
    guesserCursor: 0,
    guesserId: null,
    difficulty: null,
    secretWord: null,
    usedWords: [],
    drawerQueueIds: [],
    currentDrawerIdx: 0,
    drawerStartMs: 0,
    rawDrawings: [],
    submissions: [],
    revealIndex: 0,
    attemptsUsed: 0,
    lastOutcome: null,
    gameOverReason: null,
  }));
  const [newLocalPlayerName, setNewLocalPlayerName] = useState('');
  const [localTimerSec, setLocalTimerSec] = useState(0);

  // Track Firebase Auth readiness so Firestore listeners only attach when verified
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const multiReady = authReady && Boolean(firebaseUser && firebaseUser.emailVerified);

  // Subscribe to the active Firestore Trait Rapide room in real time
  useEffect(() => {
    if (playMode !== 'multi' || !multiReady || !activeRoomCode || !myPlayerId) return;

    const unsubscribe = subscribeTraitRapideRoom(activeRoomCode, myPlayerId, {
      onState: (nextRoom) => {
        setRoom(nextRoom);
      },
      onStopSignal: (triggeredByName, roundNumber) => {
        setStopFlashBy(triggeredByName);
        playStopBuzzer(soundEnabledRef.current);
        triggerHapticStop();

        const currentRoom = roomRef.current;
        const amGuesser = Boolean(currentRoom && currentRoom.guesserId === myPlayerId);
        const alreadyManual = Boolean(
          currentRoom && currentRoom.manualFinisherIds.includes(myPlayerId)
        );
        if (!amGuesser && !alreadyManual) {
          const myCurrentName =
            currentRoom?.players.find((p) => p.id === myPlayerId)?.name ||
            playerName.trim() ||
            'Joueur';
          void autoSubmitTraitDrawing(
            activeRoomCode,
            roundNumber,
            myPlayerId,
            myCurrentName,
            myStrokesRef.current
          ).catch(() => {
            // Non-blocking fallback
          });
        }
      },
      onDeleted: () => {
        setActiveRoomCode(null);
        setRoom(null);
        setMyPlayerId(null);
        setMyStrokes([]);
        setStopFlashBy(null);
        setErrorMsg('Le salon a été fermé par l’hôte.');
      },
      onError: (msg) => {
        setErrorMsg(msg);
      },
    });

    return () => unsubscribe();
  }, [playMode, multiReady, activeRoomCode, myPlayerId, playerName]);

  // Host automatically transitions STOP! freeze -> Reveal after brief pause for all auto-submissions
  useEffect(() => {
    if (playMode !== 'multi' || !room || room.phase !== 'stop_freeze' || !myPlayerId) return;
    const myPlayer = room.players.find((p) => p.id === myPlayerId);
    if (!myPlayer?.isHost) return;

    const timerId = window.setTimeout(() => {
      void advanceStopFreezeToReveal(room.code).catch(() => {
        // Ignore transient errors
      });
    }, 2200);

    return () => window.clearTimeout(timerId);
  }, [playMode, room, myPlayerId]);

  // Reset local canvas whenever a new multiplayer round or drawing phase starts, and play phase cues
  useEffect(() => {
    if (!room) return;
    const phaseChanged = prevPhaseRef.current !== room.phase;
    const roundChanged = prevRoundRef.current !== room.roundNumber;

    if (roundChanged || (phaseChanged && room.phase === 'drawing')) {
      setMyStrokes([]);
      myStrokesRef.current = [];
      setStopFlashBy(null);
      if (room.phase === 'drawing') {
        playDrawSound(soundEnabled);
      }
    }

    if (phaseChanged && room.phase === 'round_result' && room.lastOutcome) {
      if (room.lastOutcome.found) {
        playCorrectGuessSound(soundEnabled);
      } else {
        playMissedGuessSound(soundEnabled);
      }
    }

    if (phaseChanged && room.phase === 'game_over') {
      playFinishSound(soundEnabled);
    }

    prevPhaseRef.current = room.phase;
    prevRoundRef.current = room.roundNumber;
  }, [room, soundEnabled]);

  // Local 1-screen live elapsed seconds ticker during drawing
  useEffect(() => {
    if (playMode !== 'local' || localState.phase !== 'drawing') return;
    setLocalTimerSec(0);
    const id = setInterval(() => {
      setLocalTimerSec(Math.floor((Date.now() - localState.drawerStartMs) / 1000));
    }, 250);
    return () => clearInterval(id);
  }, [playMode, localState.phase, localState.drawerStartMs]);

  // ============================================================================
  // MULTIPLAYER FIREBASE ACTIONS
  // ============================================================================
  const runMultiAction = async (action: () => Promise<void>) => {
    if (busyAction) return;
    setBusyAction(true);
    setErrorMsg('');
    try {
      await action();
    } catch (err) {
      const msg =
        err instanceof Error && err.message && !err.message.startsWith('{')
          ? err.message
          : 'Action impossible pour le moment. Vérifiez votre connexion et réessayez.';
      setErrorMsg(msg);
    } finally {
      setBusyAction(false);
    }
  };

  const handleCreateRoom = () => {
    void runMultiAction(async () => {
      const { code, playerId } = await createTraitRoom(
        playerName.trim() || 'Joueur',
        sessionIdRef.current
      );
      usedWordsMultiRef.current.clear();
      setMyPlayerId(playerId);
      setActiveRoomCode(code);
    });
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (cleaned.length !== 4) {
      setErrorMsg('Entrez un code de salon à 4 lettres.');
      return;
    }
    void runMultiAction(async () => {
      const { code, playerId } = await joinTraitRoom(
        cleaned,
        playerName.trim() || 'Joueur',
        sessionIdRef.current
      );
      setMyPlayerId(playerId);
      setActiveRoomCode(code);
    });
  };

  const handleLeaveRoom = () => {
    const codeToLeave = activeRoomCode || room?.code;
    const idToLeave = myPlayerId;
    setActiveRoomCode(null);
    setRoom(null);
    setMyPlayerId(null);
    setMyStrokes([]);
    setStopFlashBy(null);
    setErrorMsg('');
    if (codeToLeave && idToLeave) {
      void leaveTraitRoom(codeToLeave, idToLeave);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // fallback ignored
    }
  };

  const handleStartGameMulti = () => {
    if (!room) return;
    void runMultiAction(async () => {
      usedWordsMultiRef.current.clear();
      await startTraitGame(room.code, room.players);
    });
  };

  const handlePickDifficultyMulti = (difficulty: TraitRapideDifficulty) => {
    if (!room) return;
    void runMultiAction(async () => {
      await pickTraitDifficulty(room.code, difficulty, usedWordsMultiRef.current);
    });
  };

  const handleFinishDrawingMulti = () => {
    if (!room || !myPlayerId) return;
    if (room.manualFinisherIds.includes(myPlayerId)) return;
    const expectedToken = room.manualFinisherIds.length + 1;
    playTokenLockSound(soundEnabled, expectedToken);
    triggerHapticTap();
    const myCurrentName =
      room.players.find((p) => p.id === myPlayerId)?.name || playerName.trim() || 'Joueur';
    const totalDrawersCount = Math.max(1, room.players.length - 1);
    void runMultiAction(async () => {
      await finishTraitDrawing(
        room.code,
        room.roundNumber,
        myPlayerId,
        myCurrentName,
        myStrokesRef.current,
        totalDrawersCount
      );
    });
  };

  const handleGuessVerdictMulti = (found: boolean) => {
    if (!room) return;
    void runMultiAction(async () => {
      await submitTraitGuessVerdict(room.code, found, room);
    });
  };

  const handleNextRoundMulti = () => {
    if (!room) return;
    void runMultiAction(async () => {
      await startNextTraitRound(room.code, room);
    });
  };

  const handleRestartGameMulti = () => {
    if (!room) return;
    void runMultiAction(async () => {
      usedWordsMultiRef.current.clear();
      await restartTraitGame(room.code, room.players);
    });
  };

  // ============================================================================
  // LOCAL 1-SCREEN ACTIONS (Exact same official rules!)
  // ============================================================================
  const beginLocalRound = (prev: LocalGameState): LocalGameState => {
    const count = prev.players.length;
    const minCount = Math.min(...prev.players.map((p) => p.guesserCount));
    let chosenIdx = prev.guesserCursor % count;
    for (let offset = 0; offset < count; offset++) {
      const idx = (prev.guesserCursor + offset) % count;
      if (prev.players[idx].guesserCount === minCount) {
        chosenIdx = idx;
        break;
      }
    }
    const nextPlayers = prev.players.map((p, idx) =>
      idx === chosenIdx ? { ...p, guesserCount: p.guesserCount + 1 } : p
    );
    const guesser = nextPlayers[chosenIdx];
    const drawerQueueIds = nextPlayers.filter((p) => p.id !== guesser.id).map((p) => p.id);

    return {
      ...prev,
      phase: 'word_select',
      players: nextPlayers,
      roundNumber: prev.roundNumber + 1,
      guesserCursor: (chosenIdx + 1) % count,
      guesserId: guesser.id,
      difficulty: null,
      secretWord: null,
      drawerQueueIds,
      currentDrawerIdx: 0,
      rawDrawings: [],
      submissions: [],
      revealIndex: 0,
      attemptsUsed: 0,
      lastOutcome: null,
    };
  };

  const handleLocalStartGame = () => {
    if (localState.players.length < 3) return;
    const reset: LocalGameState = {
      ...localState,
      roundNumber: 0,
      guesserCursor: 0,
      usedWords: [],
      gameOverReason: null,
      players: localState.players.map((p) => ({ ...p, score: 0, guesserCount: 0 })),
    };
    setLocalState(beginLocalRound(reset));
    playDrawSound(soundEnabled);
  };

  const handleLocalPickDifficulty = (difficulty: TraitRapideDifficulty) => {
    const usedSet = new Set(localState.usedWords);
    const word = pickRandomTraitWord(difficulty, usedSet);
    setMyStrokes([]);
    setLocalState((prev) => ({
      ...prev,
      difficulty,
      secretWord: word,
      usedWords: [...prev.usedWords, word],
      phase: 'pass_to_drawer',
      currentDrawerIdx: 0,
      rawDrawings: [],
    }));
    playDrawSound(soundEnabled);
  };

  const handleLocalRerollWord = () => {
    const diff: TraitRapideDifficulty = localState.difficulty ?? 'easy';
    const usedSet = new Set(localState.usedWords);
    const word = pickRandomTraitWord(diff, usedSet);
    setMyStrokes([]);
    setLocalState((prev) => ({
      ...prev,
      secretWord: word,
      usedWords: [...prev.usedWords, word],
      phase: 'pass_to_drawer',
      currentDrawerIdx: 0,
      rawDrawings: [],
      submissions: [],
    }));
    playRerollSound(soundEnabled);
  };

  const handleLocalFinishDrawer = () => {
    const drawerId = localState.drawerQueueIds[localState.currentDrawerIdx];
    const drawer = localState.players.find((p) => p.id === drawerId);
    if (!drawer) return;

    const elapsedMs = Math.max(500, Date.now() - localState.drawerStartMs);
    const nextRaw = [
      ...localState.rawDrawings,
      {
        playerId: drawer.id,
        playerName: drawer.name,
        elapsedMs,
        strokes: [...myStrokesRef.current],
      },
    ];

    playTokenLockSound(soundEnabled, nextRaw.length);
    triggerHapticTap();
    setMyStrokes([]);

    if (localState.currentDrawerIdx + 1 < localState.drawerQueueIds.length) {
      setLocalState((prev) => ({
        ...prev,
        rawDrawings: nextRaw,
        currentDrawerIdx: prev.currentDrawerIdx + 1,
        phase: 'pass_to_drawer',
      }));
    } else {
      // Sort strictly by fastest drawing time -> Jeton 1, Jeton 2, Jeton 3...
      const ordered = [...nextRaw]
        .sort((a, b) => a.elapsedMs - b.elapsedMs)
        .map((item, idx) => ({
          playerId: item.playerId,
          playerName: item.playerName,
          token: idx + 1,
          finishedManually: true,
          strokes: item.strokes,
        }));

      playStopBuzzer(soundEnabled);
      triggerHapticStop();
      setLocalState((prev) => ({
        ...prev,
        rawDrawings: nextRaw,
        submissions: ordered,
        revealIndex: 0,
        attemptsUsed: 0,
        phase: 'stop_freeze',
      }));

      setTimeout(() => {
        setLocalState((prev) => (prev.phase === 'stop_freeze' ? { ...prev, phase: 'reveal' } : prev));
      }, 1300);
    }
  };

  const handleLocalVerdict = (found: boolean) => {
    const currentSub = localState.submissions[localState.revealIndex];
    const guesser = localState.players.find((p) => p.id === localState.guesserId);
    if (!currentSub || !guesser) return;

    if (found) {
      const pts = getPointsForToken(currentSub.token);
      playCorrectGuessSound(soundEnabled);
      setLocalState((prev) => ({
        ...prev,
        players: prev.players.map((p) =>
          p.id === guesser.id || p.id === currentSub.playerId ? { ...p, score: p.score + pts } : p
        ),
        lastOutcome: {
          found: true,
          word: prev.secretWord ?? '',
          difficulty: prev.difficulty ?? 'easy',
          guesserId: guesser.id,
          guesserName: guesser.name,
          winningDrawerId: currentSub.playerId,
          winningDrawerName: currentSub.playerName,
          winningToken: currentSub.token,
          pointsAwarded: pts,
        },
        phase: 'round_result',
      }));
      return;
    }

    const maxAttempts = localState.players.length === 3 ? 2 : 1;
    if (localState.attemptsUsed + 1 < maxAttempts) {
      playMissedGuessSound(soundEnabled);
      setLocalState((prev) => ({ ...prev, attemptsUsed: prev.attemptsUsed + 1 }));
      return;
    }

    if (localState.revealIndex + 1 < localState.submissions.length) {
      playMissedGuessSound(soundEnabled);
      setLocalState((prev) => ({
        ...prev,
        revealIndex: prev.revealIndex + 1,
        attemptsUsed: 0,
      }));
      return;
    }

    playMissedGuessSound(soundEnabled);
    setLocalState((prev) => ({
      ...prev,
      lastOutcome: {
        found: false,
        word: prev.secretWord ?? '',
        difficulty: prev.difficulty ?? 'easy',
        guesserId: guesser.id,
        guesserName: guesser.name,
        winningDrawerId: null,
        winningDrawerName: null,
        winningToken: null,
        pointsAwarded: 0,
      },
      phase: 'round_result',
    }));
  };

  const handleLocalNextRound = () => {
    const scoreWin = localState.players.some((p) => p.score >= 20);
    const turnsEnd = localState.players.every((p) => p.guesserCount >= 3);
    if (scoreWin || turnsEnd) {
      playFinishSound(soundEnabled);
      setLocalState((prev) => ({
        ...prev,
        gameOverReason: scoreWin ? 'score_20' : 'three_guesser_turns',
        phase: 'game_over',
      }));
      return;
    }
    setLocalState((prev) => beginLocalRound(prev));
  };

  // ============================================================================
  // SHARED SUB-VIEWS (SCOREBOARD & PODIUM)
  // ============================================================================
  const renderLeaderboard = (players: TraitRapidePlayerView[], highlightGuesserId: string | null) => {
    const sorted = [...players].sort((a, b) => b.score - a.score);
    return (
      <div className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-extrabold text-base text-zinc-950 flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" />
            Classement en direct
          </h3>
          <span className="text-xs font-semibold text-zinc-500">Objectif : 20 pts ou 3× Devineur</span>
        </div>

        <div className="space-y-2">
          {sorted.map((p, idx) => {
            const swatch = PLAYER_SWATCHES[p.colorIndex % PLAYER_SWATCHES.length];
            const progress = Math.min(100, Math.round((p.score / 20) * 100));
            return (
              <div
                key={p.id}
                className="flex items-center gap-3 p-2.5 rounded-xl bg-zinc-50 border border-zinc-100"
              >
                <span className="w-6 text-center font-display font-extrabold text-sm text-zinc-500 tabular-nums">
                  #{idx + 1}
                </span>
                <span
                  className={`w-8 h-8 rounded-xl ${swatch} text-white font-display font-extrabold text-sm flex items-center justify-center shrink-0`}
                >
                  {p.name.slice(0, 1).toUpperCase()}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-sm text-zinc-950 truncate">
                      {p.name}
                      {p.id === highlightGuesserId && (
                        <span className="ml-1.5 text-[11px] font-semibold text-blue-700">
                          · Devineur
                        </span>
                      )}
                    </p>
                    <p className="font-display font-extrabold text-sm text-zinc-950 tabular-nums shrink-0">
                      {p.score} pts
                    </p>
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-zinc-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full transition-all duration-300"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <span className="text-[11px] text-zinc-500 tabular-nums shrink-0">
                      Devineur {p.guesserCount}/3
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderPodium = (
    players: TraitRapidePlayerView[],
    reason: 'score_20' | 'three_guesser_turns' | null,
    onReplay: () => void,
    canReplay: boolean
  ) => {
    const sorted = [...players].sort((a, b) => b.score - a.score);
    const first = sorted[0];
    const second = sorted[1];
    const third = sorted[2];

    return (
      <div className="space-y-6">
        <div className="bg-white border-2 border-amber-300 rounded-3xl p-6 sm:p-8 text-center space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-100 text-amber-600">
              <Crown className="w-8 h-8" />
            </div>
            <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
              {reason === 'score_20'
                ? 'Cap des 20 points atteint !'
                : 'Chaque joueur a été Devineur 3 fois !'}
            </p>
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-zinc-950">
              {first ? `${first.name} remporte Trait Rapide !` : 'Partie terminée !'}
            </h2>
          </div>

          {/* Visual 3-Step Podium */}
          <div className="grid grid-cols-3 items-end gap-2 sm:gap-4 max-w-lg mx-auto pt-4">
            {/* 2nd Place */}
            {second && (
              <div className="flex flex-col items-center gap-2">
                <p className="font-bold text-sm text-zinc-900 truncate max-w-full">{second.name}</p>
                <div className="w-full h-24 sm:h-28 bg-blue-600 text-white rounded-t-2xl flex flex-col items-center justify-center p-2">
                  <span className="font-display font-extrabold text-2xl">2e</span>
                  <span className="text-xs font-bold tabular-nums">{second.score} pts</span>
                </div>
              </div>
            )}

            {/* 1st Place */}
            {first && (
              <div className="flex flex-col items-center gap-2">
                <Award className="w-6 h-6 text-amber-500" />
                <p className="font-extrabold text-base text-zinc-950 truncate max-w-full">
                  {first.name}
                </p>
                <div className="w-full h-32 sm:h-36 bg-amber-400 text-amber-950 rounded-t-2xl flex flex-col items-center justify-center p-2 border-t-4 border-amber-500">
                  <span className="font-display font-extrabold text-3xl">1er</span>
                  <span className="text-sm font-extrabold tabular-nums">{first.score} pts</span>
                </div>
              </div>
            )}

            {/* 3rd Place */}
            {third && (
              <div className="flex flex-col items-center gap-2">
                <p className="font-bold text-sm text-zinc-900 truncate max-w-full">{third.name}</p>
                <div className="w-full h-20 sm:h-24 bg-emerald-600 text-white rounded-t-2xl flex flex-col items-center justify-center p-2">
                  <span className="font-display font-extrabold text-2xl">3e</span>
                  <span className="text-xs font-bold tabular-nums">{third.score} pts</span>
                </div>
              </div>
            )}
          </div>

          {canReplay ? (
            <button
              type="button"
              onClick={onReplay}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[52px] rounded-2xl bg-blue-700 hover:bg-blue-800 text-white font-bold text-sm transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Rejouer une partie</span>
            </button>
          ) : (
            <p className="text-xs text-zinc-500">
              En attente de l’hôte pour relancer une nouvelle partie…
            </p>
          )}
        </div>

        {renderLeaderboard(players, null)}
      </div>
    );
  };

  // Derived multiplayer role info
  const me = useMemo(
    () => (room && myPlayerId ? room.players.find((p) => p.id === myPlayerId) ?? null : null),
    [room, myPlayerId]
  );
  const guesser = useMemo(
    () => (room && room.guesserId ? room.players.find((p) => p.id === room.guesserId) ?? null : null),
    [room]
  );
  const isGuesser = Boolean(room && myPlayerId && room.guesserId === myPlayerId);
  const myFinishIndex =
    room && myPlayerId ? room.manualFinisherIds.indexOf(myPlayerId) : -1;
  const iAlreadyFinished = myFinishIndex !== -1;

  return (
    <div className="space-y-5">
      {/* Compact Game Top Bar */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (room) {
                handleLeaveRoom();
              } else {
                onBackToFamilyHub();
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-xs font-semibold transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{room ? 'Quitter le salon' : 'Jeux en famille'}</span>
          </button>

          <div>
            <h1 className="font-display font-extrabold text-lg sm:text-xl text-zinc-950 leading-tight">
              Trait Rapide
            </h1>
            <p className="text-xs text-zinc-500">
              3 à 6 joueurs · {TRAIT_RAPIDE_TOTAL_WORDS} mots ({TRAIT_RAPIDE_EASY_WORDS.length}{' '}
              Facile / {TRAIT_RAPIDE_HARD_WORDS.length} Difficile)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {room && (
            <button
              type="button"
              onClick={() => handleCopyCode(room.code)}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs font-extrabold tracking-widest cursor-pointer"
              title="Copier le code du salon"
            >
              <span>{room.code}</span>
              {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          )}

          <button
            type="button"
            onClick={onToggleSound}
            title={soundEnabled ? 'Couper les sons' : 'Activer les sons'}
            className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-800 transition-colors cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-zinc-400" />}
          </button>
        </div>
      </div>

      {/* Mode Switcher (only shown before joining a room or starting a local game) */}
      {!room && localState.phase === 'setup' && (
        <div className="grid grid-cols-2 gap-2 p-1.5 bg-zinc-100 rounded-2xl max-w-xl">
          <button
            type="button"
            onClick={() => {
              setPlayMode('multi');
              setErrorMsg('');
            }}
            className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 min-h-[44px] rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              playMode === 'multi'
                ? 'bg-white text-zinc-950 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-950'
            }`}
          >
            <Smartphone className="w-4 h-4 text-blue-700" />
            <span>Multi-téléphones (Code)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPlayMode('local');
              setErrorMsg('');
            }}
            className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 min-h-[44px] rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              playMode === 'local'
                ? 'bg-white text-zinc-950 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-950'
            }`}
          >
            <Tablet className="w-4 h-4 text-emerald-700" />
            <span>1 écran / Tablette</span>
          </button>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODE A: MULTI-TELEPHONES TEMPS REEL (FIREBASE FIRESTORE + CODE)       */}
      {/* ===================================================================== */}
      {playMode === 'multi' && (
        <>
          {errorMsg && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl px-4 py-3 text-sm font-medium flex items-center justify-between gap-3">
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={() => setErrorMsg('')}
                className="p-1 text-rose-600 hover:text-rose-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* A0. CONNECTING TO SALON */}
          {activeRoomCode && !room && (
            <div className="bg-white border-2 border-zinc-200 rounded-3xl p-8 text-center space-y-3">
              <Loader2 className="w-7 h-7 text-blue-700 animate-spin mx-auto" />
              <p className="font-display font-extrabold text-xl text-zinc-950">
                Ouverture du salon {activeRoomCode}…
              </p>
              <p className="text-xs text-zinc-500">Synchronisation en direct avec les autres écrans</p>
            </div>
          )}

          {/* A1. CREATE OR JOIN SALON */}
          {!activeRoomCode && !room && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Left Card: Identity + Create Room */}
              <div className="bg-white border-2 border-zinc-200 rounded-3xl p-5 sm:p-6 space-y-5 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="space-y-1">
                    <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                      Créer une table
                    </p>
                    <h2 className="font-display font-extrabold text-2xl text-zinc-950">
                      Lancer un nouveau salon
                    </h2>
                    <p className="text-sm text-zinc-600">
                      Générez un code à 4 lettres : chaque joueur rejoint depuis son smartphone et dessine sur sa propre ardoise blanche.
                    </p>
                  </div>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-bold text-zinc-700">Votre prénom</span>
                    <input
                      type="text"
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      maxLength={20}
                      placeholder="Ex. Owen, Léonie, Papa…"
                      className="w-full px-4 py-3 min-h-[48px] rounded-xl border border-zinc-300 bg-zinc-50 focus:bg-white focus:border-blue-700 outline-none text-base font-bold text-zinc-950"
                    />
                  </label>
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    disabled={!multiReady || busyAction}
                    onClick={handleCreateRoom}
                    className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 min-h-[52px] rounded-2xl bg-blue-700 hover:bg-blue-800 disabled:bg-zinc-300 text-white font-bold text-sm transition-colors cursor-pointer"
                  >
                    {busyAction ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                    <span>Créer un salon (3 à 6 joueurs)</span>
                  </button>

                  {authReady && !multiReady && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-950 space-y-2.5">
                      <p className="font-semibold">
                        Connectez votre compte Google pour activer les salons multi-téléphones synchronisés en direct (fonctionne sur tous vos écrans).
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        {onGoogleLogin && (
                          <button
                            type="button"
                            disabled={isLoggingIn}
                            onClick={() => void onGoogleLogin()}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold text-xs transition-colors cursor-pointer disabled:opacity-60"
                          >
                            {isLoggingIn ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <LogIn className="w-3.5 h-3.5" />
                            )}
                            <span>Se connecter avec Google</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setPlayMode('local')}
                          className="inline-flex items-center gap-1 font-bold text-amber-950 underline cursor-pointer"
                        >
                          Ou jouer sur 1 écran / Tablette →
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Card: Join by 4-letter code */}
              <form
                onSubmit={handleJoinRoom}
                className="bg-white border-2 border-zinc-200 rounded-3xl p-5 sm:p-6 space-y-5 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="space-y-1">
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                      Rejoindre vite sur mobile
                    </p>
                    <h2 className="font-display font-extrabold text-2xl text-zinc-950">
                      J’ai un code à 4 lettres
                    </h2>
                    <p className="text-sm text-zinc-600">
                      Saisissez le code affiché sur l’écran de l’hôte pour entrer dans la partie en un instant.
                    </p>
                  </div>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-bold text-zinc-700">Code du salon</span>
                    <input
                      type="text"
                      value={joinCode}
                      onChange={(e) =>
                        setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0, 4))
                      }
                      maxLength={4}
                      placeholder="ABCD"
                      className="w-full px-4 py-3 min-h-[56px] rounded-xl border-2 border-zinc-300 bg-zinc-50 focus:bg-white focus:border-emerald-700 outline-none font-display font-extrabold text-2xl text-center tracking-[0.4em] text-zinc-950 uppercase"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={!multiReady || busyAction || joinCode.length !== 4}
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 min-h-[52px] rounded-2xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-zinc-300 text-white font-bold text-sm transition-colors cursor-pointer"
                >
                  {busyAction ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ArrowRight className="w-4 h-4" />
                  )}
                  <span>Rejoindre la partie</span>
                </button>
              </form>
            </div>
          )}

          {/* A2. WAITING LOBBY */}
          {room && room.phase === 'lobby' && (
            <div className="bg-white border-2 border-zinc-200 rounded-3xl p-5 sm:p-7 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-zinc-200">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                    Code à partager aux joueurs
                  </p>
                  <div className="mt-1 flex items-center gap-3">
                    <span className="font-display font-extrabold text-4xl sm:text-5xl tracking-[0.22em] text-zinc-950">
                      {room.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(room.code)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-xs font-bold cursor-pointer"
                    >
                      {copiedCode ? (
                        <>
                          <Check className="w-4 h-4 text-emerald-700" />
                          <span>Copié</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          <span>Copier</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="text-left sm:text-right">
                  <p className="font-display font-extrabold text-xl text-zinc-950 tabular-nums">
                    {room.players.length} / 6 joueurs
                  </p>
                  <p className="text-xs text-zinc-500">Minimum 3 joueurs pour démarrer</p>
                </div>
              </div>

              {/* Players Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {room.players.map((p) => {
                  const swatch = PLAYER_SWATCHES[p.colorIndex % PLAYER_SWATCHES.length];
                  return (
                    <div
                      key={p.id}
                      className="flex items-center gap-3 p-3.5 rounded-2xl bg-zinc-50 border border-zinc-200"
                    >
                      <span
                        className={`w-10 h-10 rounded-xl ${swatch} text-white font-display font-extrabold text-base flex items-center justify-center shrink-0`}
                      >
                        {p.name.slice(0, 1).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-zinc-950 truncate">
                          {p.name}
                          {p.id === myPlayerId && ' (Vous)'}
                        </p>
                        <p className="text-xs text-zinc-500">
                          {p.isHost ? 'Hôte du salon' : 'Prêt à dessiner'}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Quick Rules Recap */}
              <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-zinc-700">
                <div>
                  <p className="font-bold text-zinc-950 mb-0.5">1. Chrono humain</p>
                  <p>
                    Dès que le 2e dessinateur clique « J’AI FINI ! », un signal « STOP ! » fige toutes les ardoises.
                  </p>
                </div>
                <div>
                  <p className="font-bold text-zinc-950 mb-0.5">2. Ordre des jetons</p>
                  <p>
                    Jeton 1 (+3 pts), Jeton 2 (+2 pts), Jeton 3+ (+1 pt) pour le dessinateur ET le devineur.
                  </p>
                </div>
                <div>
                  <p className="font-bold text-zinc-950 mb-0.5">3. Victoire</p>
                  <p>
                    Premier à 20 points ou dès que chacun a été Devineur 3 fois. À 3 joueurs : 2 essais par dessin !
                  </p>
                </div>
              </div>

              {/* Start / Waiting Action */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleLeaveRoom}
                  className="inline-flex items-center gap-1.5 px-4 py-3 min-h-[48px] rounded-2xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-bold cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Quitter</span>
                </button>

                {me?.isHost ? (
                  <button
                    type="button"
                    disabled={room.players.length < 3 || busyAction}
                    onClick={handleStartGameMulti}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-7 py-3.5 min-h-[52px] rounded-2xl bg-blue-700 hover:bg-blue-800 disabled:bg-zinc-300 text-white font-bold text-sm transition-colors cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                    <span>
                      {room.players.length < 3
                        ? `Encore ${3 - room.players.length} joueur(s) requis`
                        : 'Lancer la partie !'}
                    </span>
                  </button>
                ) : (
                  <p className="text-sm font-semibold text-zinc-600">
                    En attente que l’hôte lance la partie…
                  </p>
                )}
              </div>
            </div>
          )}

          {/* A3. WORD SELECTION PHASE (DEVINEUR PICKS FACILE / DIFFICILE FACE DOWN) */}
          {room && room.phase === 'word_select' && (
            <div className="bg-white border-2 border-zinc-200 rounded-3xl p-6 sm:p-8 text-center space-y-6">
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                  Manche {room.roundNumber} · Choix de la carte
                </p>
                <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-zinc-950">
                  {isGuesser
                    ? 'Vous êtes le Devineur !'
                    : `${guesser?.name ?? 'Le Devineur'} est le Devineur`}
                </h2>
                <p className="text-sm text-zinc-600 max-w-md mx-auto">
                  {isGuesser
                    ? 'Choisissez un niveau de difficulté sans voir le mot : les dessinateurs le recevront instantanément.'
                    : 'Préparez votre doigt sur l’ardoise ! Le mot secret va apparaître dès que le niveau est choisi.'}
                </p>
              </div>

              {/* Card Back Visual */}
              <div className="max-w-sm mx-auto bg-zinc-950 text-white rounded-3xl p-6 sm:p-8 space-y-5 border-4 border-amber-400">
                <div className="space-y-1">
                  <Sparkles className="w-7 h-7 text-amber-400 mx-auto" />
                  <p className="font-display font-extrabold text-xl tracking-wide">
                    CARTE MYSTÈRE
                  </p>
                  <p className="text-xs text-zinc-400">Dos de carte · Mot caché au Devineur</p>
                </div>

                {isGuesser ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => handlePickDifficultyMulti('easy')}
                      className="py-4 px-4 min-h-[60px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-emerald-950 font-display font-extrabold text-lg transition-transform active:scale-[0.98] cursor-pointer"
                    >
                      Facile
                      <span className="block text-[11px] font-bold opacity-80">
                        {room.wordsRemaining.easy} mots restants
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => handlePickDifficultyMulti('hard')}
                      className="py-4 px-4 min-h-[60px] rounded-2xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-amber-950 font-display font-extrabold text-lg transition-transform active:scale-[0.98] cursor-pointer"
                    >
                      Difficile
                      <span className="block text-[11px] font-bold opacity-80">
                        {room.wordsRemaining.hard} mots restants
                      </span>
                    </button>
                  </div>
                ) : (
                  <p className="text-xs font-semibold text-amber-300 py-3">
                    En attente du choix de {guesser?.name ?? 'Devineur'}…
                  </p>
                )}
              </div>
            </div>
          )}

          {/* A4. DRAWING PHASE & STOP! FREEZE */}
          {room && (room.phase === 'drawing' || room.phase === 'stop_freeze') && (
            <div className="relative space-y-4">
              {/* Dramatic Global STOP! Banner Overlay */}
              {room.phase === 'stop_freeze' && (
                <div className="fixed inset-0 z-50 bg-rose-600/95 flex items-center justify-center p-6 text-center animate-in fade-in duration-150">
                  <div className="space-y-4 max-w-md">
                    <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-white text-rose-600 shadow-lg">
                      <Zap className="w-11 h-11 fill-current" />
                    </div>
                    <h2 className="font-display font-extrabold text-6xl sm:text-7xl text-white tracking-tight">
                      STOP !
                    </h2>
                    <p className="text-lg sm:text-xl font-bold text-rose-100">
                      {stopFlashBy
                        ? `${stopFlashBy} a pris le 2e jeton !`
                        : '2 joueurs ont terminé !'}
                    </p>
                    <p className="text-sm font-medium text-white/90">
                      Crayons posés — tous les dessins sont verrouillés et envoyés au Devineur…
                    </p>
                  </div>
                </div>
              )}

              {/* Live Token Race Header */}
              <div className="bg-white border border-zinc-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                    Manche {room.roundNumber} ·{' '}
                    {room.difficulty === 'hard' ? 'Mode Difficile' : 'Mode Facile'}
                  </p>
                  {isGuesser ? (
                    <h2 className="font-display font-extrabold text-xl text-zinc-950">
                      Les dessinateurs sont en train de dessiner !
                    </h2>
                  ) : (
                    <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-zinc-950">
                      {room.secretWord}
                    </h2>
                  )}
                </div>

                {/* Live arrival tokens counter */}
                <div className="flex items-center gap-2">
                  {[1, 2].map((tok) => {
                    const taken = room.manualFinisherIds.length >= tok;
                    const style = getTokenStyle(tok);
                    return (
                      <div
                        key={tok}
                        className={`w-11 h-11 rounded-full border-2 flex items-center justify-center font-display font-extrabold text-base transition-all ${
                          taken
                            ? `${style.bg} ${style.text} ${style.ring} scale-105`
                            : 'bg-zinc-100 text-zinc-400 border-dashed border-zinc-300'
                        }`}
                        title={taken ? `Jeton ${tok} pris !` : `Jeton ${tok} libre`}
                      >
                        {tok}
                      </div>
                    );
                  })}
                  <span className="text-xs font-bold text-zinc-600 ml-1">
                    {room.manualFinisherIds.length}/{room.stopThreshold} fini
                  </span>
                </div>
              </div>

              {/* Devineur Wait View */}
              {isGuesser ? (
                <div className="bg-white border-2 border-zinc-200 rounded-3xl p-8 text-center space-y-5">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-blue-50 text-blue-700">
                    <Eye className="w-8 h-8" />
                  </div>
                  <div className="space-y-2 max-w-md mx-auto">
                    <h3 className="font-display font-extrabold text-2xl text-zinc-950">
                      Patientez, le chrono humain tourne…
                    </h3>
                    <p className="text-sm text-zinc-600">
                      Dès que le 2e dessinateur clique sur « J’AI FINI ! », le signal STOP ! retentira et vous verrez les dessins un par un dans l’ordre des jetons.
                    </p>
                  </div>
                  {room.manualFinisherIds.length > 0 && (
                    <p className="text-sm font-extrabold text-amber-700">
                      {room.players.find((p) => p.id === room.manualFinisherIds[0])?.name} a déjà saisi le Jeton 1 !
                    </p>
                  )}
                </div>
              ) : (
                /* Dessinateur Touch Whiteboard + Big "J'AI FINI !" Button */
                <div className="space-y-4">
                  <TraitRapideCanvas
                    strokes={myStrokes}
                    onStrokesChange={setMyStrokes}
                    locked={iAlreadyFinished || room.phase === 'stop_freeze'}
                  />

                  {iAlreadyFinished ? (
                    <div className="bg-emerald-50 border-2 border-emerald-400 rounded-2xl p-4 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-11 h-11 rounded-full ${
                            getTokenStyle(myFinishIndex + 1).bg
                          } ${
                            getTokenStyle(myFinishIndex + 1).text
                          } font-display font-extrabold text-lg flex items-center justify-center shrink-0`}
                        >
                          {myFinishIndex + 1}
                        </span>
                        <div>
                          <p className="font-display font-extrabold text-base text-emerald-950">
                            Dessin verrouillé · {getTokenStyle(myFinishIndex + 1).label} sécurisé !
                          </p>
                          <p className="text-xs text-emerald-800">
                            En attente du 2e joueur pour déclencher le STOP !
                          </p>
                        </div>
                      </div>
                      <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={room.phase === 'stop_freeze'}
                      onClick={handleFinishDrawingMulti}
                      className="w-full py-4 px-6 min-h-[60px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-display font-extrabold text-xl tracking-wide shadow-sm transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
                    >
                      <Flag className="w-6 h-6" />
                      <span>J’AI FINI !</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* A5. REVEAL & GUESS PHASE (STRICT TOKEN ORDER) */}
          {room && room.phase === 'reveal' && (
            <div className="space-y-4">
              {(() => {
                const currentSub = room.submissions[room.revealIndex];
                if (!currentSub) return null;
                const tokStyle = getTokenStyle(currentSub.token);
                const isThreePlayers = room.maxAttemptsPerDrawing === 2;

                return (
                  <div className="bg-white border-2 border-zinc-200 rounded-3xl p-4 sm:p-6 space-y-4">
                    {/* Header: Token + Author + Progress */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-12 h-12 rounded-full border-2 ${tokStyle.bg} ${tokStyle.text} ${tokStyle.ring} font-display font-extrabold text-xl flex items-center justify-center shrink-0`}
                        >
                          {currentSub.token}
                        </span>
                        <div>
                          <p className="font-display font-extrabold text-lg text-zinc-950">
                            {tokStyle.label} · Dessin de {currentSub.playerName}
                          </p>
                          <p className="text-xs font-bold text-blue-700">
                            {tokStyle.ptsLabel} si trouvé
                            {isThreePlayers && (
                              <span className="ml-2 text-amber-700">
                                · Essai {room.attemptsUsed + 1} / {room.maxAttemptsPerDrawing}
                              </span>
                            )}
                          </p>
                        </div>
                      </div>

                      <span className="text-xs font-bold text-zinc-500 tabular-nums">
                        Dessin {room.revealIndex + 1} / {room.submissions.length}
                      </span>
                    </div>

                    {/* Projected Drawing */}
                    <TraitRapideCanvas strokes={currentSub.strokes} readOnly />

                    {/* Devineur Controls vs Spectator Status */}
                    {isGuesser ? (
                      <div className="space-y-2.5 pt-1">
                        <p className="text-center text-sm font-semibold text-zinc-700">
                          Dites votre proposition à voix haute, puis validez avec les dessinateurs :
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <button
                            type="button"
                            disabled={busyAction}
                            onClick={() => handleGuessVerdictMulti(true)}
                            className="py-4 px-5 min-h-[58px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 active:scale-[0.98] text-white font-display font-extrabold text-lg flex items-center justify-center gap-2 transition-all cursor-pointer"
                          >
                            <CheckCircle2 className="w-5 h-5" />
                            <span>Trouvé ! ({tokStyle.ptsLabel})</span>
                          </button>

                          <button
                            type="button"
                            disabled={busyAction}
                            onClick={() => handleGuessVerdictMulti(false)}
                            className="py-4 px-5 min-h-[58px] rounded-2xl bg-amber-100 hover:bg-amber-200 disabled:opacity-60 border-2 border-amber-300 text-amber-950 font-display font-extrabold text-base flex items-center justify-center gap-2 transition-all cursor-pointer"
                          >
                            <XCircle className="w-5 h-5" />
                            <span>
                              {isThreePlayers && room.attemptsUsed === 0
                                ? 'Raté (2e essai sur ce dessin)'
                                : room.revealIndex + 1 < room.submissions.length
                                  ? 'Raté (Dessin suivant)'
                                  : 'Raté (Fin de manche)'}
                            </span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-zinc-700">
                          {guesser?.name ?? 'Le Devineur'} observe le {tokStyle.label}…
                        </p>
                        <p className="text-xs text-zinc-500">
                          Mot secret :{' '}
                          <strong className="text-zinc-950 font-bold">{room.secretWord}</strong>
                        </p>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {/* A6. ROUND RESULT */}
          {room && room.phase === 'round_result' && room.lastOutcome && (
            <div className="space-y-5">
              <div
                className={`rounded-3xl border-2 p-6 sm:p-7 text-center space-y-4 ${
                  room.lastOutcome.found
                    ? 'bg-emerald-50 border-emerald-300'
                    : 'bg-zinc-50 border-zinc-200'
                }`}
              >
                <p className="text-xs font-bold uppercase tracking-wider text-zinc-600">
                  Le mot secret était
                </p>
                <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-zinc-950">
                  {room.lastOutcome.word}
                </h2>

                {room.lastOutcome.found ? (
                  <p className="text-base font-bold text-emerald-900">
                    Trouvé sur le Jeton {room.lastOutcome.winningToken} !{' '}
                    <span className="underline">
                      +{room.lastOutcome.pointsAwarded} pts
                    </span>{' '}
                    pour {room.lastOutcome.winningDrawerName} et {room.lastOutcome.guesserName} !
                  </p>
                ) : (
                  <p className="text-base font-bold text-zinc-700">
                    Dommage ! Personne n’a fait deviner le mot — 0 point sur cette manche.
                  </p>
                )}

                {me?.isHost ? (
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={handleNextRoundMulti}
                    className="inline-flex items-center justify-center gap-2 px-7 py-3.5 min-h-[52px] rounded-2xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-bold text-sm transition-colors cursor-pointer"
                  >
                    <span>Manche suivante</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <p className="text-xs font-semibold text-zinc-500">
                    En attente de l’hôte pour lancer la manche suivante…
                  </p>
                )}
              </div>

              {renderLeaderboard(room.players, room.guesserId)}
            </div>
          )}

          {/* A7. GAME OVER PODIUM */}
          {room &&
            room.phase === 'game_over' &&
            renderPodium(
              room.players,
              room.gameOverReason,
              handleRestartGameMulti,
              Boolean(me?.isHost)
            )}
        </>
      )}

      {/* ===================================================================== */}
      {/* MODE B: 1 ECRAN / TABLETTE (PASSER L'APPAREIL — MEMES REGLES)         */}
      {/* ===================================================================== */}
      {playMode === 'local' && (
        <>
          {/* B1. SETUP PLAYERS (3 to 6) */}
          {localState.phase === 'setup' && (
            <div className="bg-white border-2 border-zinc-200 rounded-3xl p-5 sm:p-7 space-y-6">
              <div className="space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Mode 1 écran / Tablette · Sans connexion requise
                </p>
                <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-zinc-950">
                  Qui joue autour de la table ?
                </h2>
                <p className="text-sm text-zinc-600">
                  Ajoutez 3 à 6 joueurs. À chaque manche, les dessinateurs passent l’ardoise à tour de rôle : les plus rapides remportent les Jetons 1, 2, 3… !
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {localState.players.map((p, idx) => (
                  <div
                    key={p.id}
                    className="flex items-center gap-2 p-3 rounded-2xl bg-zinc-50 border border-zinc-200"
                  >
                    <span
                      className={`w-9 h-9 rounded-xl ${
                        PLAYER_SWATCHES[p.colorIndex % PLAYER_SWATCHES.length]
                      } text-white font-display font-extrabold text-sm flex items-center justify-center shrink-0`}
                    >
                      {p.name.slice(0, 1).toUpperCase()}
                    </span>
                    <input
                      type="text"
                      value={p.name}
                      onChange={(e) => {
                        const val = e.target.value;
                        setLocalState((prev) => ({
                          ...prev,
                          players: prev.players.map((pl) =>
                            pl.id === p.id ? { ...pl, name: val } : pl
                          ),
                        }));
                      }}
                      className="flex-1 min-w-0 bg-transparent font-bold text-sm text-zinc-950 outline-none"
                    />
                    {localState.players.length > 3 && (
                      <button
                        type="button"
                        onClick={() =>
                          setLocalState((prev) => ({
                            ...prev,
                            players: prev.players.filter((pl) => pl.id !== p.id),
                          }))
                        }
                        title={`Retirer ${p.name}`}
                        className="p-2 text-zinc-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                    {idx < 3 && localState.players.length <= 3 && (
                      <Users className="w-4 h-4 text-zinc-300 shrink-0" />
                    )}
                  </div>
                ))}
              </div>

              {localState.players.length < 6 && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const clean = newLocalPlayerName.trim();
                    if (!clean || localState.players.length >= 6) return;
                    setLocalState((prev) => ({
                      ...prev,
                      players: [
                        ...prev.players,
                        {
                          id: `local-p-${Date.now()}`,
                          name: clean,
                          score: 0,
                          guesserCount: 0,
                          isHost: false,
                          connected: true,
                          colorIndex: prev.players.length % PLAYER_SWATCHES.length,
                        },
                      ],
                    }));
                    setNewLocalPlayerName('');
                  }}
                  className="flex gap-2 max-w-md"
                >
                  <input
                    type="text"
                    value={newLocalPlayerName}
                    onChange={(e) => setNewLocalPlayerName(e.target.value)}
                    placeholder="Ajouter un joueur (ex. Mamie, Lucas…)"
                    maxLength={20}
                    className="flex-1 px-4 py-2.5 min-h-[46px] rounded-xl border border-zinc-300 text-sm font-medium outline-none focus:border-emerald-700"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 min-h-[46px] rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-bold cursor-pointer"
                  >
                    + Ajouter
                  </button>
                </form>
              )}

              <button
                type="button"
                disabled={localState.players.length < 3}
                onClick={handleLocalStartGame}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 min-h-[54px] rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>Démarrer Trait Rapide ({localState.players.length} joueurs)</span>
              </button>
            </div>
          )}

          {/* B2. LOCAL WORD SELECT */}
          {localState.phase === 'word_select' && (
            <div className="bg-white border-2 border-zinc-200 rounded-3xl p-6 sm:p-8 text-center space-y-6">
              {(() => {
                const locGuesser = localState.players.find((p) => p.id === localState.guesserId);
                return (
                  <>
                    <div className="space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                        Manche {localState.roundNumber} · Mode 1 écran
                      </p>
                      <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-zinc-950">
                        {locGuesser?.name} est le Devineur !
                      </h2>
                      <p className="text-sm text-zinc-600 max-w-md mx-auto">
                        {locGuesser?.name} choisit Facile ou Difficile sans voir le mot, puis ferme les yeux pendant que les dessinateurs croquent le mot à toute vitesse.
                      </p>
                    </div>

                    <div className="max-w-sm mx-auto bg-zinc-950 text-white rounded-3xl p-6 sm:p-8 space-y-5 border-4 border-amber-400">
                      <Sparkles className="w-7 h-7 text-amber-400 mx-auto" />
                      <p className="font-display font-extrabold text-xl">CARTE MYSTÈRE</p>
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => handleLocalPickDifficulty('easy')}
                          className="py-4 px-3 min-h-[60px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-display font-extrabold text-lg cursor-pointer"
                        >
                          Facile
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLocalPickDifficulty('hard')}
                          className="py-4 px-3 min-h-[60px] rounded-2xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-display font-extrabold text-lg cursor-pointer"
                        >
                          Difficile
                        </button>
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>
          )}

          {/* B3. LOCAL PASS SCREEN */}
          {localState.phase === 'pass_to_drawer' && (
            <div className="bg-white border-2 border-zinc-200 rounded-3xl p-7 text-center space-y-5">
              {(() => {
                const drawerId = localState.drawerQueueIds[localState.currentDrawerIdx];
                const drawer = localState.players.find((p) => p.id === drawerId);
                const locGuesser = localState.players.find((p) => p.id === localState.guesserId);
                return (
                  <>
                    <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
                      Dessinateur {localState.currentDrawerIdx + 1} /{' '}
                      {localState.drawerQueueIds.length}
                    </p>
                    <h2 className="font-display font-extrabold text-3xl text-zinc-950">
                      Passez l’écran à {drawer?.name} !
                    </h2>
                    <p className="text-sm text-zinc-600 max-w-md mx-auto">
                      Assurez-vous que {locGuesser?.name} ne regarde pas l’écran. Votre chronomètre de rapidité démarre dès que vous cliquez !
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setMyStrokes([]);
                          setLocalState((prev) => ({
                            ...prev,
                            phase: 'drawing',
                            drawerStartMs: Date.now(),
                          }));
                        }}
                        className="inline-flex items-center justify-center gap-2 px-7 py-4 min-h-[56px] rounded-2xl bg-blue-700 hover:bg-blue-800 text-white font-display font-extrabold text-base cursor-pointer"
                      >
                        <span>Je suis {drawer?.name} — Voir le mot & dessiner !</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleLocalRerollWord}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-3 min-h-[46px] rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-bold cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Réinitialiser le tirage</span>
                      </button>
                    </div>
                  </>
                );
              })()}
            </div>
          )}

          {/* B4. LOCAL DRAWING */}
          {localState.phase === 'drawing' && (
            <div className="space-y-4">
              {(() => {
                const drawerId = localState.drawerQueueIds[localState.currentDrawerIdx];
                const drawer = localState.players.find((p) => p.id === drawerId);
                return (
                  <>
                    <div className="bg-white border border-zinc-200 rounded-2xl p-4 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                          Tour de {drawer?.name} ·{' '}
                          {localState.difficulty === 'hard' ? 'Difficile' : 'Facile'}
                        </p>
                        <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-zinc-950">
                          {localState.secretWord}
                        </h2>
                      </div>
                      <div className="flex items-center gap-2">
                        {localState.currentDrawerIdx === 0 && (
                          <button
                            type="button"
                            onClick={handleLocalRerollWord}
                            title="Tirer un autre mot secret"
                            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-bold cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Autre mot</span>
                          </button>
                        )}
                        <div className="px-3.5 py-2 rounded-xl bg-zinc-950 text-white font-display font-extrabold text-lg tabular-nums">
                          {localTimerSec}s
                        </div>
                      </div>
                    </div>

                    <TraitRapideCanvas strokes={myStrokes} onStrokesChange={setMyStrokes} />

                    <button
                      type="button"
                      onClick={handleLocalFinishDrawer}
                      className="w-full py-4 px-6 min-h-[60px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-display font-extrabold text-xl tracking-wide flex items-center justify-center gap-2.5 cursor-pointer"
                    >
                      <Flag className="w-6 h-6" />
                      <span>J’AI FINI !</span>
                    </button>
                  </>
                );
              })()}
            </div>
          )}

          {/* B5. LOCAL STOP FLASH */}
          {localState.phase === 'stop_freeze' && (
            <div className="bg-rose-600 text-white rounded-3xl p-10 text-center space-y-3">
              <Zap className="w-12 h-12 mx-auto fill-current" />
              <h2 className="font-display font-extrabold text-5xl sm:text-6xl">STOP !</h2>
              <p className="text-base font-bold text-rose-100">
                Classement des jetons par rapidité terminé — place au Devineur !
              </p>
            </div>
          )}

          {/* B6. LOCAL REVEAL */}
          {localState.phase === 'reveal' && (
            <div className="bg-white border-2 border-zinc-200 rounded-3xl p-4 sm:p-6 space-y-4">
              {(() => {
                const sub = localState.submissions[localState.revealIndex];
                const locGuesser = localState.players.find((p) => p.id === localState.guesserId);
                if (!sub) return null;
                const tokStyle = getTokenStyle(sub.token);
                const isThreePlayers = localState.players.length === 3;
                return (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-12 h-12 rounded-full border-2 ${tokStyle.bg} ${tokStyle.text} ${tokStyle.ring} font-display font-extrabold text-xl flex items-center justify-center`}
                        >
                          {sub.token}
                        </span>
                        <div>
                          <p className="font-display font-extrabold text-lg text-zinc-950">
                            {tokStyle.label} · Dessin de {sub.playerName}
                          </p>
                          <p className="text-xs font-bold text-blue-700">
                            {locGuesser?.name} devine · {tokStyle.ptsLabel}
                            {isThreePlayers && (
                              <span className="ml-2 text-amber-700">
                                · Essai {localState.attemptsUsed + 1} / 2
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-zinc-500">
                        Dessin {localState.revealIndex + 1} / {localState.submissions.length}
                      </span>
                    </div>

                    <TraitRapideCanvas strokes={sub.strokes} readOnly />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => handleLocalVerdict(true)}
                        className="py-4 px-5 min-h-[58px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-display font-extrabold text-lg flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <CheckCircle2 className="w-5 h-5" />
                        <span>Trouvé ! ({tokStyle.ptsLabel})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleLocalVerdict(false)}
                        className="py-4 px-5 min-h-[58px] rounded-2xl bg-amber-100 hover:bg-amber-200 border-2 border-amber-300 text-amber-950 font-display font-extrabold text-base flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <XCircle className="w-5 h-5" />
                        <span>
                          {isThreePlayers && localState.attemptsUsed === 0
                            ? 'Raté (2e essai)'
                            : localState.revealIndex + 1 < localState.submissions.length
                              ? 'Raté (Dessin suivant)'
                              : 'Raté (Fin de manche)'}
                        </span>
                      </button>
                    </div>
                  </>
                );
              })()}
            </div>
          )}

          {/* B7. LOCAL ROUND RESULT */}
          {localState.phase === 'round_result' && localState.lastOutcome && (
            <div className="space-y-5">
              <div
                className={`rounded-3xl border-2 p-6 text-center space-y-4 ${
                  localState.lastOutcome.found
                    ? 'bg-emerald-50 border-emerald-300'
                    : 'bg-zinc-50 border-zinc-200'
                }`}
              >
                <p className="text-xs font-bold uppercase tracking-wider text-zinc-600">
                  Le mot secret était
                </p>
                <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-zinc-950">
                  {localState.lastOutcome.word}
                </h2>
                {localState.lastOutcome.found ? (
                  <p className="text-base font-bold text-emerald-900">
                    Trouvé sur le Jeton {localState.lastOutcome.winningToken} ! +
                    {localState.lastOutcome.pointsAwarded} pts pour{' '}
                    {localState.lastOutcome.winningDrawerName} et{' '}
                    {localState.lastOutcome.guesserName} !
                  </p>
                ) : (
                  <p className="text-base font-bold text-zinc-700">
                    Personne n’a fait deviner le mot — 0 point sur cette manche.
                  </p>
                )}

                <button
                  type="button"
                  onClick={handleLocalNextRound}
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 min-h-[52px] rounded-2xl bg-blue-700 hover:bg-blue-800 text-white font-bold text-sm cursor-pointer"
                >
                  <span>Manche suivante</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {renderLeaderboard(localState.players, localState.guesserId)}
            </div>
          )}

          {/* B8. LOCAL GAME OVER PODIUM */}
          {localState.phase === 'game_over' &&
            renderPodium(
              localState.players,
              localState.gameOverReason,
              () =>
                setLocalState((prev) => ({
                  ...prev,
                  phase: 'setup',
                  roundNumber: 0,
                  players: prev.players.map((p) => ({ ...p, score: 0, guesserCount: 0 })),
                })),
              true
            )}
        </>
      )}
    </div>
  );
};
