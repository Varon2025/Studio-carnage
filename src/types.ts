export type AgeTier = '6-9' | '10-12' | '13-15' | '16+';

export type GameModeType = 'classic' | 'rotating_sheet' | 'word_clash' | 'comic_3_panels';

export type CarnageMode = 'all' | 'delire' | 'gribouillis' | 'detournement' | 'bd';

export type IntensityLevel = 'cool' | 'pimente' | 'carnage';

export type DistributionMode = 'shared_adapted' | 'shared_identical' | 'custom_per_artist';

export type ChallengeCategory = 'geste' | 'matiere' | 'secret' | 'style';

export type AppView = 'generator' | 'family_games' | 'contest' | 'artists' | 'archives';

export type ArtistColorKey = 'cobalt' | 'crimson' | 'amber' | 'emerald' | 'violet' | 'slate';

export type WordCategory =
  | 'all'
  | 'animal'
  | 'adjectif'
  | 'objet'
  | 'personnage'
  | 'celebrites'
  | 'tendances'
  | 'manga'
  | 'bd'
  | 'jeux_video'
  | 'action'
  | 'nourriture'
  | 'lieu'
  | 'vehicule'
  | 'costume'
  | 'nature'
  | 'style';

export type WordBankCategory = Exclude<WordCategory, 'all'>;

export type CustomWordBank = Partial<Record<WordBankCategory, string[]>>;

export interface SuggestedWordItem {
  word: string;
  category: WordBankCategory;
}

export interface Artist {
  id: string;
  name: string;
  age: number;
  color: ArtistColorKey;
  active: boolean;
  pin?: string;
  totalPoints: number;
  roundsPlayed: number;
  trophies: {
    creativity: number;
    laughter: number;
    challenge: number;
  };
}

export type FamilyProfileSession =
  | { role: 'parent' }
  | { role: 'child'; artistId: string };

export interface FamilySecurityConfig {
  parentPin: string;
  parentPinCustomized: boolean;
  requireLoginOnStart: boolean;
}

export interface DrawingPrompt {
  id: string;
  title: string;
  spark: string;
  carnageTip: string;
  mode: Exclude<CarnageMode, 'all'>;
  minAge: number;
  maxAge: number;
  tiers: AgeTier[];
  hasSquiggleStarter?: boolean;
  isMashup?: boolean;
  isAiGenerated?: boolean;
  twoWords?: string[];
  comicPanels?: [string, string, string];
  suggestedWords?: SuggestedWordItem[];
}

export interface ChallengeCard {
  id: string;
  title: string;
  detail: string;
  category: ChallengeCategory;
  intensity: IntensityLevel;
  minAge: number;
  maxAge: number;
  tiers: AgeTier[];
}

export interface MidRoundEvent {
  id: string;
  title: string;
  instruction: string;
  durationLabel: string;
  minAge: number;
}

export interface ArtistAssignment {
  artistId: string;
  prompt: DrawingPrompt;
  challenges: ChallengeCard[];
  lockedPrompt: boolean;
  lockedChallengeIds: string[];
}

export interface ActiveDraw {
  id: string;
  distributionMode: DistributionMode;
  sharedPrompt: DrawingPrompt | null;
  sharedPromptChoices: DrawingPrompt[];
  lockedSharedPrompt: boolean;
  sharedChallenges: ChallengeCard[];
  lockedSharedChallengeIds: string[];
  assignments: ArtistAssignment[];
  squiggleSeed: number;
  createdAt: number;
}

export interface RoundAward {
  type: 'creativity' | 'laughter' | 'challenge';
  artistId: string;
}

export interface FunAward {
  label: string;
  artistId: string;
}

export type DrawingOriginKey = GameModeType | 'free_drawing';

export interface SavedDrawingPhoto {
  id: string;
  artistId?: string;
  caption: string;
  originalFileName?: string;
  dataUrl: string;
  driveFileId?: string;
  driveFileName?: string;
  driveFolderName?: string;
}

export interface ContestRound {
  id: string;
  entryType?: 'contest' | 'free_drawing';
  gameType?: GameModeType;
  dateIso: string;
  durationMinutes: number;
  durationSeconds?: number;
  distributionMode: DistributionMode;
  promptSummary: string;
  participantSummaries: {
    artistId: string;
    artistName: string;
    artistAge: number;
    promptTitle: string;
    challengeTitles: string[];
  }[];
  eventsTriggered: string[];
  awards: RoundAward[];
  funAwards?: FunAward[];
  photos: SavedDrawingPhoto[];
  note: string;
}

export interface GeneratorSettings {
  gameType?: GameModeType;
  mode: CarnageMode;
  intensity: IntensityLevel;
  challengeCount: 0 | 1 | 2 | 3;
  choiceCount: 1 | 3;
  distributionMode: DistributionMode;
  allowMashups: boolean;
  soundEnabled: boolean;
  midRoundAlertsEnabled: boolean;
  defaultDurationMinutes: number;
  defaultDurationSeconds?: number;
  rotatingIntervalSec?: number;
  rotatingPasses?: number;
}
