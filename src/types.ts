export type AgeTier = '6-9' | '10-12' | '13-15' | '16+';

export type GameModeType = 'classic' | 'rotating_sheet' | 'word_clash' | 'comic_3_panels';

export type CarnageMode = 'all' | 'delire' | 'gribouillis' | 'detournement' | 'bd';

export type IntensityLevel = 'cool' | 'pimente' | 'carnage';

export type DistributionMode = 'shared_adapted' | 'shared_identical' | 'custom_per_artist';

export type ChallengeCategory = 'geste' | 'matiere' | 'secret' | 'style';

export type AppView =
  | 'generator'
  | 'book'
  | 'missions'
  | 'family_games'
  | 'contest'
  | 'artists'
  | 'archives';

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
  | 'cinema_series'
  | 'mythologie'
  | 'sport'
  | 'musique'
  | 'espace_scifi'
  | 'magie_fantasy'
  | 'maison_ecole'
  | 'emotions_expressions'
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

export interface WordEntryWithCategory {
  word: string;
  category?: WordBankCategory;
  categoryLabel?: string;
}

export interface Artist {
  id: string;
  name: string;
  age: number;
  role?: 'child' | 'parent';
  color: ArtistColorKey;
  active: boolean;
  pin?: string;
  password?: string;
  totalPoints: number;
  roundsPlayed: number;
  trophies: {
    creativity: number;
    laughter: number;
    challenge: number;
  };
}

export type FamilyProfileSession =
  | { role: 'parent'; artistId?: string; displayName?: string }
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
  wordEntries?: WordEntryWithCategory[];
  comicPanels?: [string, string, string];
  suggestedWords?: SuggestedWordItem[];
  geminiTips?: MissionGeminiTips | null;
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

export interface GraphicStyleCard {
  id: string;
  title: string;
  badge: string;
  instruction: string;
}

export interface ArtistAssignment {
  artistId: string;
  prompt: DrawingPrompt;
  challenges: ChallengeCard[];
  selectedChallengeIds?: string[];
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
  selectedSharedChallengeIds?: string[];
  lockedSharedChallengeIds: string[];
  graphicStyle?: GraphicStyleCard | null;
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

export interface AiPhotoAward {
  photoId: string;
  artistName: string;
  trophyTitle: string;
  compliment: string;
  spottedDetail: string;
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
  aiPhotoAwards?: AiPhotoAward[];
  photos: SavedDrawingPhoto[];
  missionId?: string;
  referenceImages?: ReferenceImageItem[];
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

export interface ReferenceImageItem {
  id: string;
  label: string;
  kind: 'url' | 'image' | 'pinterest';
  url: string;
  dataUrl: string;
}

export interface MissionGeminiTips {
  sceneIdea: string;
  steps: [string, string, string];
  funnyDetails: string[];
  carnageBoost: string;
}

export interface AcceptedMission {
  id: string;
  acceptedAtIso: string;
  artistId: string | 'all';
  artistName: string;
  participantArtistIds?: string[];
  gameType: GameModeType;
  themeMode?: CarnageMode;
  durationMinutes?: number;
  intensity?: IntensityLevel;
  graphicStyle?: GraphicStyleCard | null;
  prompt: DrawingPrompt;
  challenges: ChallengeCard[];
  expectedSummary?: string;
  geminiTips?: MissionGeminiTips | null;
  referenceImages?: ReferenceImageItem[];
  status: 'active' | 'completed';
  completedAtIso?: string;
  driveRefFolderUrl?: string;
  driveDrawingUrl?: string;
  drawSnapshot?: ActiveDraw;
  syncedToFirestore?: boolean;
}

export interface MissionUploadPrefill {
  missionId: string;
  artistId?: string;
  title: string;
  gameType: GameModeType;
  referenceImages?: ReferenceImageItem[];
  expectedSummary?: string;
}

export type BookTapeStyle =
  | 'none'
  | 'top'
  | 'corners'
  | 'cross'
  | 'washi_kraft'
  | 'washi_blue'
  | 'washi_rose'
  | 'washi_sage'
  | 'washi_mustard'
  | 'washi_check'
  | 'pushpin_red'
  | 'pushpin_gold'
  | 'paperclip';

export type BookFrameStyle =
  | 'photo_corners'
  | 'polaroid'
  | 'torn_paper'
  | 'minimal'
  | 'vintage_stamp'
  | 'kraft_mat'
  | 'comic_ink'
  | 'sketch_double'
  | 'manga_action'
  | 'comic_halftone';

export type BookImageFit = 'contain' | 'cover';

export type BookAspectRatio = 'free' | 'a4' | '4/3' | '1/1' | '3/4' | '16/9';

export type BookImageFilter =
  | 'none'
  | 'crisp_ink'
  | 'warm_paper'
  | 'vintage'
  | 'bw_ink'
  | 'manga_ink'
  | 'manga_screentone'
  | 'comic_pop';

export type BookFontStyle = 'display' | 'handwritten' | 'comic' | 'marker' | 'serif' | 'mono';

export type BookPaperTheme =
  | 'cream'
  | 'dot_grid'
  | 'graph'
  | 'kraft'
  | 'charcoal'
  | 'manga_sheet'
  | 'comic_grid';

export type BookSpreadLayout =
  | 'auto'
  | 'free_collage'
  | 'scrapbook'
  | 'hero_left'
  | 'magazine'
  | 'grid';

export type BookSpreadEffect =
  | 'none'
  | 'manga_speedlines'
  | 'manga_focus_burst'
  | 'comic_halftone'
  | 'manga_diagonal_slash'
  | 'sparkle_shoujo';

export type BookTextBoxStyle =
  | 'plain'
  | 'ribbon'
  | 'postit'
  | 'speech_bubble'
  | 'thought_bubble'
  | 'shout_bubble'
  | 'narration_box'
  | 'comic_burst'
  | 'sfx_manga';

export type BookInkColor = 'ink' | 'cobalt' | 'crimson' | 'emerald' | 'amber' | 'violet' | 'white';

export type BookStickerId =
  | 'star_burst'
  | 'crown'
  | 'heart_doodle'
  | 'lightning'
  | 'pow_burst'
  | 'boom_burst'
  | 'top_badge'
  | 'woah_bubble'
  | 'pencil_tip'
  | 'paintbrush'
  | 'trophy'
  | 'flame'
  | 'paw_print'
  | 'stamp_carnage'
  | 'stamp_no_eraser'
  | 'sparkle_trio'
  | 'manga_sweat'
  | 'manga_anger'
  | 'manga_spark'
  | 'manga_shock'
  | 'sfx_bam'
  | 'sfx_whoosh'
  | 'sfx_zap'
  | 'sfx_crack'
  | 'speech_exclamation'
  | 'ribbon_banner'
  | 'tape_corner_deco'
  | 'star_manga';

export type BookSortMode = 'newest' | 'oldest' | 'custom';

export type BookPresentationStyle = 'classic' | 'collage';

export type BookSaveStatus = 'idle' | 'saving' | 'saved' | 'local_only' | 'error';

export interface BookFreeFrame {
  x: number;
  y: number;
  w: number;
  h?: number;
  rotate: number;
  z: number;
}

export interface BookPageTextNote {
  id: string;
  text: string;
  font: BookFontStyle;
  color: BookInkColor;
  style: BookTextBoxStyle;
  size: 'sm' | 'md' | 'lg';
  x: number;
  y: number;
  rotate: number;
  z?: number;
}

export interface BookPageSticker {
  id: string;
  stickerId: BookStickerId;
  x: number;
  y: number;
  scale: number;
  rotate: number;
  z?: number;
}

export interface BookSpreadCustomization {
  paper?: BookPaperTheme;
  layout?: BookSpreadLayout;
  fx?: BookSpreadEffect;
  heading?: string;
  subtitle?: string;
  headingFont?: BookFontStyle;
  headingColor?: BookInkColor;
  drawingFrames?: Record<string, BookFreeFrame>;
  notes?: BookPageTextNote[];
  stickers?: BookPageSticker[];
}

export interface BookDrawingLink {
  artistName?: string;
  refDriveFileIds?: string[];
  refsManualOverride?: boolean;
  hiddenRefIds?: string[];
  missionId?: string;
  tiltDeg?: number;
  tapeStyle?: BookTapeStyle;
  frameStyle?: BookFrameStyle;
  collageScale?: 'md' | 'lg';
  pinnedSticker?: string;
  stickerId?: BookStickerId;
  forceOwnSpread?: boolean;
  imageFit?: BookImageFit;
  imageZoom?: number;
  imagePosX?: number;
  imagePosY?: number;
  cropLeft?: number;
  cropTop?: number;
  cropRight?: number;
  cropBottom?: number;
  imageRotate?: 0 | 90 | 180 | 270;
  aspectRatio?: BookAspectRatio;
  imageFilter?: BookImageFilter;
  customTitle?: string;
  characterName?: string;
  captionText?: string;
  titleFont?: BookFontStyle;
  updatedAtIso?: string;
}

export type BookLinksMap = Record<string, BookDrawingLink>;

export interface BookLayoutConfig {
  sortMode: BookSortMode;
  bookStyle: BookPresentationStyle;
  customOrder: string[];
  pageBreakBeforeKeys: string[];
  spreadStyles?: Record<string, BookSpreadCustomization>;
}




