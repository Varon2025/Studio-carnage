export type TraitRapideDifficulty = 'easy' | 'hard';

export type TraitRapidePhase =
  | 'lobby'
  | 'word_select'
  | 'drawing'
  | 'stop_freeze'
  | 'reveal'
  | 'round_result'
  | 'game_over';

/**
 * Normalized stroke format (all coordinates in [0, 1] relative to the 4:3 slate)
 * for ultra-fast WebSocket transport and crisp resolution-independent rendering.
 */
export interface TraitStroke {
  /** Flat interleaved normalized coordinates: [x0, y0, x1, y1, ...] */
  points: number[];
  /** Relative stroke width (e.g. 0.006 thin, 0.012 medium, 0.022 thick, 0.036 eraser) */
  size: number;
  eraser: boolean;
}

export interface TraitRapidePlayerView {
  id: string;
  name: string;
  score: number;
  guesserCount: number;
  isHost: boolean;
  connected: boolean;
  colorIndex: number;
}

export interface TraitRapideSubmissionView {
  playerId: string;
  playerName: string;
  token: number; // 1, 2, 3, ... strictly in arrival order
  finishedManually: boolean;
  strokes: TraitStroke[];
}

export interface TraitRapideRoundOutcome {
  found: boolean;
  word: string;
  difficulty: TraitRapideDifficulty;
  guesserId: string;
  guesserName: string;
  winningDrawerId: string | null;
  winningDrawerName: string | null;
  winningToken: number | null;
  pointsAwarded: number; // +3, +2, +1, or 0
}

export interface TraitRapideRoomState {
  code: string;
  phase: TraitRapidePhase;
  roundNumber: number;
  targetScore: number; // 20 points
  maxGuesserTurns: number; // 3 times each
  players: TraitRapidePlayerView[];
  guesserId: string | null;
  difficulty: TraitRapideDifficulty | null;
  /** ONLY populated for Dessinateurs during 'drawing'/'stop_freeze', and for everyone on 'round_result'/'game_over'. NEVER sent to the Devineur while guessing! */
  secretWord: string | null;
  /** Number of drawers who clicked "J'AI FINI !" so far in the current round */
  manualFinisherIds: string[];
  /** Threshold to trigger STOP! (always 2 per official Trait Rapide rules) */
  stopThreshold: number;
  /** Timestamp (ms) when STOP! triggered */
  stopTriggeredAt: number | null;
  /** Ordered submissions (token 1, 2, 3...) available during 'reveal' and 'round_result' */
  submissions: TraitRapideSubmissionView[];
  /** Current drawing index being guessed in 'reveal' (0 = Jeton 1, 1 = Jeton 2, ...) */
  revealIndex: number;
  /** Attempts used on current drawing (when 3 players, 2 attempts allowed -> maxAttempts = 2) */
  attemptsUsed: number;
  maxAttemptsPerDrawing: number;
  /** Round outcome shown in 'round_result' */
  lastOutcome: TraitRapideRoundOutcome | null;
  /** Reason game ended in 'game_over' */
  gameOverReason: 'score_20' | 'three_guesser_turns' | null;
  /** Remaining words count info */
  wordsRemaining: {
    easy: number;
    hard: number;
  };
}

export type TraitClientMessage =
  | { type: 'create_room'; name: string; sessionId: string }
  | { type: 'join_room'; code: string; name: string; sessionId: string }
  | { type: 'reconnect_room'; code: string; sessionId: string }
  | { type: 'leave_room' }
  | { type: 'start_game' }
  | { type: 'pick_difficulty'; difficulty: TraitRapideDifficulty }
  | { type: 'finish_drawing'; strokes: TraitStroke[] }
  | { type: 'auto_submit_drawing'; strokes: TraitStroke[] }
  | { type: 'guess_verdict'; found: boolean }
  | { type: 'next_round' }
  | { type: 'restart_game' }
  | { type: 'ping' };

export type TraitServerMessage =
  | { type: 'welcome'; playerId: string; sessionId: string; room: TraitRapideRoomState }
  | { type: 'room_state'; room: TraitRapideRoomState }
  | { type: 'stop_signal'; triggeredByName: string }
  | { type: 'error'; message: string }
  | { type: 'pong' };
