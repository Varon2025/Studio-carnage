import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  BookMarked,
  BookOpen,
  Check,
  Cloud,
  CloudUpload,
  Dices,
  Eye,
  EyeOff,
  Flame,
  ImagePlus,
  Loader2,
  Lock,
  Palette,
  Play,
  Plus,
  RefreshCw,
  Repeat,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Unlock,
  Users,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import {
  AcceptedMission,
  ActiveDraw,
  Artist,
  ArtistColorKey,
  CarnageMode,
  ChallengeCard,
  CustomWordBank,
  DrawingPrompt,
  GameModeType,
  GeneratorSettings,
  MissionGeminiTips,
  ReferenceImageItem,
  SuggestedWordItem,
  WordBankCategory,
  WordCategory,
  WordEntryWithCategory,
} from '../types';
import {
  ARTIST_COLOR_STYLES,
  CATEGORY_COUNT,
  createMultiWordPrompt,
  DUO_CATEGORY_PRESETS,
  findWordMatchesAcrossBank,
  generateWordMashupChoices,
  getAllChallenges,
  getMergedTotalWordCount,
  getSelectedChallengesForAssignment,
  INTENSITY_LABELS,
  isPromptTitleInBase,
  MODE_LABELS,
  normalizeWordKey,
  pickWordWithCategory,
  resolveWordCategory,
  STUDIO_ASSETS,
  WORD_CATEGORY_LABELS,
} from '../data/carnageData';
import {
  COMIC_3_PANEL_PROMPTS,
  GAME_MODE_CARDS,
  pickComicPromptsForAges,
} from '../data/gameModesData';
import { SquiggleStarter } from './SquiggleStarter';
import { GameModeMenu } from './GameModeMenu';
import { RoundSettingsDrawer } from './RoundSettingsDrawer';
import { VersusChallengesGrid } from './VersusChallengesGrid';
import { WordBankExplorerModal } from './WordBankExplorerModal';
import { ChallengeBankExplorerModal } from './ChallengeBankExplorerModal';
import { PWAInstallButton } from './PWAInstallButton';
import { GeminiDrawingCoach } from './GeminiDrawingCoach';
import { ReferenceImagesPanel } from './ReferenceImagesPanel';
import { PlayerSetupCard } from './PlayerSetupCard';

interface GeneratorViewProps {
  artists: Artist[];
  settings: GeneratorSettings;
  draw: ActiveDraw;
  customWords: CustomWordBank;
  customPrompts: DrawingPrompt[];
  customChallenges: ChallengeCard[];
  acceptedMissions: AcceptedMission[];
  activeChildId?: string | null;
  activeChildName?: string | null;
  firestoreConnected?: boolean;
  catalogRevision?: number;
  fullCatalogSynced?: boolean;
  pendingNewChallengesCount?: number;
  catalogMigrating?: boolean;
  catalogFeedback?: { type: 'success' | 'error'; message: string } | null;
  onDismissCatalogFeedback?: () => void;
  isReconnectingCloud?: boolean;
  cloudSyncError?: string | null;
  onReconnectCloud?: () => void;
  onSeedFullCatalog?: () => void;
  draftReferenceImages: ReferenceImageItem[];
  onChangeDraftReferenceImages: (refs: ReferenceImageItem[]) => void;
  driveToken?: string | null;
  refOwnerArtistName?: string;
  onAcceptMission: (payload: {
    artistId: string | 'all';
    artistName: string;
    gameType: GameModeType;
    prompt: DrawingPrompt;
    challenges: ChallengeCard[];
    drawSnapshot: ActiveDraw;
    referenceImages?: ReferenceImageItem[];
    geminiTips?: MissionGeminiTips | null;
    openBrief?: boolean;
  }) => AcceptedMission | void;
  onOpenMissionBrief: (mission: AcceptedMission) => void;
  onResumeMission: (mission: AcceptedMission) => void;
  onUploadDrawingForMission: (mission: AcceptedMission) => void;
  onToggleMissionCompleted: (missionId: string) => void;
  onDeleteMission: (missionId: string) => void;
  onAddCustomWord: (category: WordBankCategory, word: string) => void;
  onAddMultipleCustomWords: (items: SuggestedWordItem[]) => void;
  onRemoveCustomWord: (category: WordBankCategory, word: string) => void;
  onSaveCustomPrompt: (prompt: DrawingPrompt) => void;
  onRemoveCustomPrompt: (promptId: string) => void;
  onAddCustomChallenge: (challenge: ChallengeCard) => void;
  onAddMultipleCustomChallenges: (challenges: ChallengeCard[]) => void;
  onRemoveCustomChallenge: (challengeId: string) => void;
  onUpdateSettings: (patch: Partial<GeneratorSettings>) => void;
  onToggleArtistActive: (artistId: string) => void;
  onSelectSoloArtist: (artistId: string) => void;
  onSelectArtistsGroup: (artistIds: string[]) => void;
  onCreateArtistForSlot: (
    name: string,
    age: number,
    color: ArtistColorKey,
    slotIndex: number,
    currentSlotIds: (string | null)[]
  ) => Artist;
  onUpdateArtist: (id: string, patch: Partial<Artist>) => void;
  onNewDraw: () => void;
  onSelectSharedPrompt: (prompt: DrawingPrompt) => void;
  onApplyWordMashupChoices: (choices: DrawingPrompt[]) => void;
  onToggleLockSharedPrompt: () => void;
  onRerollSharedPrompt: () => void;
  onToggleSelectSharedChallenge: (challengeId: string) => void;
  onToggleLockSharedChallenge: (challengeId: string) => void;
  onRerollSharedChallenge: (challengeIndex: number) => void;
  onToggleLockArtistPrompt: (artistId: string) => void;
  onRerollArtistPrompt: (artistId: string) => void;
  onToggleSelectArtistChallenge: (artistId: string, challengeId: string) => void;
  onToggleLockArtistChallenge: (artistId: string, challengeId: string) => void;
  onRerollArtistChallenge: (artistId: string, challengeIndex: number) => void;
  onRerollAllChallenges: () => void;
  onRegenerateSquiggle: () => void;
  onRollGraphicStyle: () => void;
  onClearGraphicStyle: () => void;
  onQuickExpressPlay: () => void;
  onStartContest: () => void;
  onGoToArtists: () => void;
  onSelectModeAndDraw: (mode: CarnageMode) => void;
  onQuickSaveDrawing: () => void;
  onOpenFamilyGames: () => void;
  onOpenMissionsView?: () => void;
  onOpenSketchbook?: () => void;
  totalDrawingsCount?: number;
}

type WizardStep = 'home' | 'game' | 'ideas' | 'challenges';
type IdeaTab = 'draw' | 'duo' | 'words' | 'ai';

const AMBIANCE_TILES: {
  mode: CarnageMode;
  short: string;
  caption: string;
  img: string;
  alt: string;
}[] = [
  {
    mode: 'all',
    short: 'Tout mélangé',
    caption: 'Surprises',
    img: STUDIO_ASSETS.heroDesk,
    alt: 'Table de dessin remplie de carnets et de feutres',
  },
  {
    mode: 'delire',
    short: 'Délire',
    caption: 'Absurde',
    img: STUDIO_ASSETS.modeDelire,
    alt: 'Canard paniqué en baskets sortant d’une tache d’encre bleue',
  },
  {
    mode: 'gribouillis',
    short: 'Gribouillis',
    caption: 'Taches & traits',
    img: STUDIO_ASSETS.modeGribouillis,
    alt: 'Gribouillis noir sauvage transformé en petits monstres rigolos',
  },
  {
    mode: 'detournement',
    short: 'Mashup',
    caption: 'Inventions',
    img: STUDIO_ASSETS.modeBonus,
    alt: 'Crayon volant jonglant avec des étoiles et une gomme à pattes',
  },
  {
    mode: 'bd',
    short: 'BD Express',
    caption: 'Bulles & affiches',
    img: STUDIO_ASSETS.gameComicStrip,
    alt: 'Mini bande dessinée en 3 cases dans un carnet ouvert',
  },
];

const QUICK_GAME_IMAGES: Record<GameModeType, string> = {
  classic: STUDIO_ASSETS.heroDesk,
  rotating_sheet: STUDIO_ASSETS.gameRotatingSheet,
  word_clash: STUDIO_ASSETS.gameWordClash,
  comic_3_panels: STUDIO_ASSETS.gameComicStrip,
};

export const GeneratorView: React.FC<GeneratorViewProps> = ({
  artists,
  settings,
  draw,
  customWords,
  customPrompts,
  customChallenges,
  acceptedMissions,
  activeChildId = null,
  activeChildName = null,
  firestoreConnected = false,
  catalogRevision = 0,
  fullCatalogSynced = false,
  pendingNewChallengesCount = 0,
  catalogMigrating = false,
  catalogFeedback = null,
  onDismissCatalogFeedback,
  isReconnectingCloud = false,
  cloudSyncError = null,
  onReconnectCloud,
  onSeedFullCatalog,
  draftReferenceImages,
  onChangeDraftReferenceImages,
  driveToken = null,
  refOwnerArtistName = 'Famille',
  onAcceptMission,
  onOpenMissionBrief: _onOpenMissionBrief,
  onResumeMission: _onResumeMission,
  onUploadDrawingForMission: _onUploadDrawingForMission,
  onToggleMissionCompleted: _onToggleMissionCompleted,
  onDeleteMission: _onDeleteMission,
  onAddCustomWord,
  onAddMultipleCustomWords,
  onRemoveCustomWord,
  onSaveCustomPrompt,
  onRemoveCustomPrompt,
  onAddCustomChallenge,
  onAddMultipleCustomChallenges,
  onRemoveCustomChallenge,
  onUpdateSettings,
  onToggleArtistActive,
  onSelectSoloArtist: _onSelectSoloArtist,
  onSelectArtistsGroup,
  onCreateArtistForSlot,
  onUpdateArtist,
  onNewDraw,
  onSelectSharedPrompt,
  onApplyWordMashupChoices,
  onToggleLockSharedPrompt,
  onRerollSharedPrompt,
  onToggleSelectSharedChallenge,
  onToggleLockSharedChallenge,
  onRerollSharedChallenge,
  onToggleLockArtistPrompt,
  onRerollArtistPrompt,
  onToggleSelectArtistChallenge,
  onToggleLockArtistChallenge,
  onRerollArtistChallenge,
  onRerollAllChallenges,
  onRegenerateSquiggle,
  onRollGraphicStyle,
  onClearGraphicStyle,
  onQuickExpressPlay,
  onStartContest,
  onGoToArtists,
  onSelectModeAndDraw,
  onQuickSaveDrawing,
  onOpenFamilyGames,
  onOpenMissionsView,
  onOpenSketchbook,
  totalDrawingsCount = 0,
}) => {
  const [step, setStep] = useState<WizardStep>('home');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [wordBankOpen, setWordBankOpen] = useState(false);
  const [wordBankCategory, setWordBankCategory] = useState<WordCategory>('tendances');
  const [wordBankPickerTarget, setWordBankPickerTarget] = useState<
    | { type: 'duo'; index: number; label: string }
    | { type: 'mashup'; slotId: string; label: string }
    | null
  >(null);
  const [challengeBankOpen, setChallengeBankOpen] = useState(false);
  const [challengeBankTab, setChallengeBankTab] = useState<'browse' | 'gemini'>('browse');
  const [loadedTipsByPromptId, setLoadedTipsByPromptId] = useState<
    Record<string, MissionGeminiTips>
  >({});

  const liveTotalWordCount = getMergedTotalWordCount(customWords);
  const liveTotalChallengeCount = getAllChallenges(customChallenges).length;
  const comicTitles = COMIC_3_PANEL_PROMPTS.map((p) => p.title);

  const openChallengeBank = (tab: 'browse' | 'gemini' = 'browse') => {
    setChallengeBankTab(tab);
    setChallengeBankOpen(true);
  };

  // Collect all unique suggested words from current Gemini-generated prompts and check which are missing from the base
  const aiSuggestedItems = (() => {
    const raw: SuggestedWordItem[] = [];
    const seen = new Set<string>();
    const sources = [
      ...(draw.sharedPrompt?.suggestedWords ?? []),
      ...draw.sharedPromptChoices.flatMap((c) => c.suggestedWords ?? []),
    ];
    for (const item of sources) {
      const key = `${item.category}::${normalizeWordKey(item.word)}`;
      if (!seen.has(key) && item.word.trim().length >= 2) {
        seen.add(key);
        raw.push(item);
      }
    }
    return raw.map((item) => {
      const { exactMatches } = findWordMatchesAcrossBank(item.word, customWords);
      const alreadyInSameCategory = exactMatches.some((m) => m.category === item.category);
      const alreadyAnywhere = exactMatches.length > 0;
      return { ...item, alreadyInSameCategory, alreadyAnywhere };
    });
  })();

  const novelAiWords = aiSuggestedItems.filter((item) => !item.alreadyAnywhere);

  const openWordBank = (
    category: WordCategory = 'tendances',
    pickerTarget:
      | { type: 'duo'; index: number; label: string }
      | { type: 'mashup'; slotId: string; label: string }
      | null = null
  ) => {
    setWordBankCategory(category);
    setWordBankPickerTarget(pickerTarget);
    setWordBankOpen(true);
  };

  // Idea mode tab inside Step 2
  const [ideaTab, setIdeaTab] = useState<IdeaTab>('draw');
  const [showSquiggle, setShowSquiggle] = useState(false);

  // 2–4 Express Words state
  const [expressWordCount, setExpressWordCount] = useState<2 | 3 | 4>(2);
  const [duoCategories, setDuoCategories] = useState<WordCategory[]>([
    'personnage',
    'nourriture',
    'lieu',
    'style',
  ]);
  const [duoResolvedCategories, setDuoResolvedCategories] = useState<
    (WordBankCategory | undefined)[]
  >(['personnage', 'nourriture', 'lieu', 'style']);
  const [duoWords, setDuoWords] = useState<string[]>(() => [
    'Ange',
    'Pizza',
    'Volcan',
    'Style Manga',
  ]);
  const [duoLocks, setDuoLocks] = useState<boolean[]>([false, false, false, false]);

  // 1 Word Each secret mashup state
  const [mashupWordCount, setMashupWordCount] = useState<2 | 3 | 4>(2);
  const [artistWords, setArtistWords] = useState<Record<string, string>>({});
  const [artistWordCategories, setArtistWordCategories] = useState<Record<string, WordCategory>>({});
  const [artistWordResolvedCategories, setArtistWordResolvedCategories] = useState<
    Record<string, WordBankCategory | undefined>
  >({});
  const [hiddenWords, setHiddenWords] = useState<Record<string, boolean>>({});
  const [wordMashupError, setWordMashupError] = useState('');
  const [isGeneratingMashup, setIsGeneratingMashup] = useState(false);
  const [mashupStatusNote, setMashupStatusNote] = useState('');
  const [mashupImproveHint, setMashupImproveHint] = useState('');

  // Gemini AI custom idea generator
  const [aiThemeHint, setAiThemeHint] = useState('');
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiSuccessNote, setAiSuccessNote] = useState('');

  const activeArtists = artists.filter((a) => a.active);
  const effectiveArtists = activeArtists.length > 0 ? activeArtists : artists.slice(0, 1);
  const isSoloMode = effectiveArtists.length === 1;
  const soloArtist = isSoloMode ? effectiveArtists[0] : null;
  const activeGame: GameModeType =
    isSoloMode && settings.gameType === 'rotating_sheet'
      ? 'classic'
      : settings.gameType ?? 'classic';
  const activeGameMeta =
    GAME_MODE_CARDS.find((g) => g.id === activeGame) ?? GAME_MODE_CARDS[0];
  const rotatingIntervalSec = settings.rotatingIntervalSec ?? 90;
  const rotatingPasses = settings.rotatingPasses ?? 4;

  const playersHeadline =
    isSoloMode && soloArtist
      ? soloArtist.name
      : effectiveArtists.length === 2
        ? `${effectiveArtists[0].name} VS ${effectiveArtists[1].name}`
        : effectiveArtists.map((a) => a.name).join(' · ');

  const agesSummary = (() => {
    const sorted = [...effectiveArtists].map((a) => a.age).sort((a, b) => a - b);
    if (sorted.length === 0) return '10–13 ans';
    if (sorted.length === 1 || sorted[0] === sorted[sorted.length - 1]) {
      return `${sorted[0]} ans`;
    }
    return `${sorted[0]}–${sorted[sorted.length - 1]} ans`;
  })();

  const compactSettingsLabel = `${
    settings.challengeCount === 0 ? 'Libre' : `+${settings.challengeCount} défi${settings.challengeCount > 1 ? 's' : ''}`
  } · ${INTENSITY_LABELS[settings.intensity].label} · ${
    activeGame === 'rotating_sheet'
      ? `${rotatingPasses} tours`
      : `${settings.defaultDurationMinutes} min`
  }`;

  const goToStep = (next: WizardStep) => {
    setStep(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // --- Helpers to build category-aware word entries for Gemini ---
  const buildDuoWordEntries = (
    wordsAll: string[] = duoWords,
    catsAll: WordCategory[] = duoCategories,
    resolvedAll: (WordBankCategory | undefined)[] = duoResolvedCategories,
    count: 2 | 3 | 4 = expressWordCount
  ): WordEntryWithCategory[] => {
    const entries: WordEntryWithCategory[] = [];
    for (let i = 0; i < count; i++) {
      const w = (wordsAll[i] ?? '').trim();
      if (!w) continue;
      const cat =
        resolvedAll[i] ?? resolveWordCategory(w, catsAll[i] ?? 'all', customWords);
      entries.push({
        word: w,
        category: cat,
        categoryLabel: cat ? WORD_CATEGORY_LABELS[cat] : undefined,
      });
    }
    return entries;
  };

  // --- Shared Gemini credible mashup generator / improver (with offline local fallback) ---
  const generateCredibleMashupsWithGemini = async (
    entries: WordEntryWithCategory[],
    options?: { existingTitle?: string; existingSpark?: string; improveHint?: string }
  ) => {
    if ((entries.length === 0 && !options?.existingTitle) || isGeneratingMashup) return;
    setIsGeneratingMashup(true);
    setWordMashupError('');
    setMashupStatusNote('');

    const ages = effectiveArtists.map((a) => a.age);
    const plainWords = entries.map((e) => e.word);

    try {
      const response = await fetch('/api/gemini/mashup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          words: plainWords.length > 0 ? plainWords : undefined,
          wordEntries:
            entries.length > 0
              ? entries.map((e) => ({
                  word: e.word,
                  categoryLabel: e.categoryLabel,
                }))
              : undefined,
          existingTitle: options?.existingTitle || undefined,
          existingSpark: options?.existingSpark || undefined,
          improveHint: options?.improveHint?.trim() || undefined,
          ages,
          count: 3,
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('offline');
      }

      const payload = (await response.json().catch(() => ({}))) as {
        scenarios?: DrawingPrompt[];
        error?: string;
      };

      if (!response.ok || !Array.isArray(payload.scenarios) || payload.scenarios.length === 0) {
        throw new Error(payload.error || 'fallback');
      }

      const enriched: DrawingPrompt[] = payload.scenarios.map((scenario) => ({
        ...scenario,
        isAiGenerated: true,
        isMashup: true,
        twoWords: plainWords.length > 0 ? plainWords : undefined,
        wordEntries: entries.length > 0 ? entries : undefined,
      }));
      const tipsBatch: Record<string, MissionGeminiTips> = {};
      enriched.forEach((sc) => {
        if (sc.geminiTips) {
          tipsBatch[sc.id] = sc.geminiTips;
        }
      });
      if (Object.keys(tipsBatch).length > 0) {
        setLoadedTipsByPromptId((prev) => ({ ...prev, ...tipsBatch }));
      }
      onApplyWordMashupChoices(enriched);
      setMashupStatusNote(
        options?.existingTitle
          ? '3 versions améliorées par Gemini avec conseils de dessin inclus — choisissez votre préférée !'
          : '3 scénarios imaginés par Gemini avec conseils de dessin inclus — choisissez votre histoire ci-dessous !'
      );
    } catch (err) {
      const seedWords =
        plainWords.length > 0
          ? plainWords
          : options?.existingTitle
            ? [options.existingTitle]
            : ['Héros', 'Surprise'];
      const fallbackChoices = generateWordMashupChoices(seedWords, ages).map((choice) => ({
        ...choice,
        twoWords: plainWords.length > 0 ? plainWords : undefined,
        wordEntries: entries.length > 0 ? entries : undefined,
      }));
      onApplyWordMashupChoices(fallbackChoices);
      const reason =
        err instanceof Error && err.message && err.message !== 'offline' && err.message !== 'fallback'
          ? ` (${err.message})`
          : '';
      setMashupStatusNote(
        `3 scénarios créés en mode rapide — Gemini indisponible sur cet appel${reason}. Tu peux quand même cliquer sur « Plus de conseils Gemini » ci-dessous.`
      );
    } finally {
      setIsGeneratingMashup(false);
    }
  };

  const handleImproveSelectedPromptWithGemini = () => {
    const current = draw.sharedPrompt;
    if (!current) return;
    const entries: WordEntryWithCategory[] =
      current.wordEntries && current.wordEntries.length > 0
        ? current.wordEntries
        : (current.twoWords ?? []).map((w) => {
            const resolved = resolveWordCategory(w, 'all', customWords);
            return {
              word: w,
              category: resolved,
              categoryLabel: resolved ? WORD_CATEGORY_LABELS[resolved] : undefined,
            };
          });
    void generateCredibleMashupsWithGemini(entries, {
      existingTitle: current.title,
      existingSpark: current.spark,
      improveHint: mashupImproveHint,
    });
  };

  // --- Express 2-4 Words handlers ---
  const applyExpressWords = (
    wordsAll: string[],
    resolvedAll: (WordBankCategory | undefined)[] = duoResolvedCategories,
    count: 2 | 3 | 4 = expressWordCount,
    catsAll: WordCategory[] = duoCategories
  ) => {
    setDuoWords(wordsAll);
    setDuoResolvedCategories(resolvedAll);
    setMashupStatusNote('');
    const activeSlice = wordsAll.slice(0, count);
    const entries = buildDuoWordEntries(wordsAll, catsAll, resolvedAll, count);
    const ages = effectiveArtists.map((a) => a.age);
    const multiPrompt = createMultiWordPrompt(activeSlice, ages, entries);
    onApplyWordMashupChoices([multiPrompt]);
  };

  const handleDrawExpressWords = (
    cats: WordCategory[] = duoCategories,
    count: 2 | 3 | 4 = expressWordCount,
    locks: boolean[] = duoLocks
  ) => {
    const allActiveLocked = Array.from({ length: count }, (_, i) => Boolean(locks[i])).every(Boolean);
    const effectiveLocks = allActiveLocked ? [false, false, false, false] : locks;
    if (allActiveLocked) {
      setDuoLocks(effectiveLocks);
    }

    const nextWords = [...duoWords];
    const nextResolved = [...duoResolvedCategories];
    const used: string[] = [];
    for (let i = 0; i < count; i++) {
      if (effectiveLocks[i] && nextWords[i]) used.push(nextWords[i]);
    }
    for (let i = 0; i < count; i++) {
      if (!effectiveLocks[i]) {
        const picked = pickWordWithCategory(
          cats[i] ?? 'all',
          [...used, nextWords[i] ?? ''],
          customWords
        );
        nextWords[i] = picked.word;
        nextResolved[i] = picked.category;
        used.push(picked.word);
      }
    }
    applyExpressWords(nextWords, nextResolved, count, cats);
  };

  const handleResetExpressWords = () => {
    const resetLocks = [false, false, false, false];
    setDuoLocks(resetLocks);
    setMashupStatusNote('');
    setMashupImproveHint('');
    handleDrawExpressWords(duoCategories, expressWordCount, resetLocks);
  };

  const handleChangeExpressCount = (nextCount: 2 | 3 | 4) => {
    setExpressWordCount(nextCount);
    const nextWords = [...duoWords];
    const nextResolved = [...duoResolvedCategories];
    const used = nextWords.slice(0, expressWordCount);
    for (let i = expressWordCount; i < nextCount; i++) {
      const picked = pickWordWithCategory(duoCategories[i] ?? 'all', used, customWords);
      nextWords[i] = picked.word;
      nextResolved[i] = picked.category;
      used.push(picked.word);
    }
    applyExpressWords(nextWords, nextResolved, nextCount, duoCategories);
  };

  const handleSelectDuoPreset = (cat1: WordCategory, cat2: WordCategory) => {
    const nextCats: WordCategory[] = [
      cat1,
      cat2,
      duoCategories[2] ?? 'lieu',
      duoCategories[3] ?? 'style',
    ];
    const resetLocks = [false, false, false, false];
    setDuoCategories(nextCats);
    setDuoLocks(resetLocks);
    handleDrawExpressWords(nextCats, expressWordCount, resetLocks);
  };

  const handleChangeDuoCategory = (index: number, cat: WordCategory) => {
    const nextCats = [...duoCategories];
    nextCats[index] = cat;
    setDuoCategories(nextCats);
    const others = duoWords.slice(0, expressWordCount).filter((_, i) => i !== index);
    const replacement = pickWordWithCategory(cat, others, customWords);
    const nextWords = [...duoWords];
    const nextResolved = [...duoResolvedCategories];
    nextWords[index] = replacement.word;
    nextResolved[index] = replacement.category;
    applyExpressWords(nextWords, nextResolved, expressWordCount, nextCats);
  };

  const handleRerollSingleDuoWord = (index: number) => {
    const current = duoWords[index];
    const others = duoWords.slice(0, expressWordCount).filter((_, i) => i !== index);
    const replacement = pickWordWithCategory(
      duoCategories[index] ?? 'all',
      [current, ...others],
      customWords
    );
    const nextWords = [...duoWords];
    const nextResolved = [...duoResolvedCategories];
    nextWords[index] = replacement.word;
    nextResolved[index] = replacement.category;
    applyExpressWords(nextWords, nextResolved, expressWordCount, duoCategories);
  };

  const handleMashupFromExpressWords = () => {
    const entries = buildDuoWordEntries();
    if (entries.length === 0) return;
    void generateCredibleMashupsWithGemini(entries);
  };

  // --- 1 Word Each Mashup handlers ---
  const mashupSlots: { id: string; label: string; subLabel?: string; swatch?: string }[] = (() => {
    const artistSlots = effectiveArtists.map((a) => ({
      id: a.id,
      label: `Mot de ${a.name}`,
      subLabel: `${a.age} ans`,
      swatch: ARTIST_COLOR_STYLES[a.color].swatch,
    }));
    const targetCount = Math.max(mashupWordCount, artistSlots.length);
    const extras: { id: string; label: string; subLabel?: string; swatch?: string }[] = [];
    for (let i = artistSlots.length; i < Math.min(4, targetCount); i++) {
      extras.push({
        id: `bonus-word-${i + 1}`,
        label: `Mot bonus ${i + 1}`,
        subLabel: 'Libre',
      });
    }
    return [...artistSlots, ...extras];
  })();

  const buildMashupWordEntries = (): WordEntryWithCategory[] => {
    const entries: WordEntryWithCategory[] = [];
    for (const slot of mashupSlots) {
      const w = (artistWords[slot.id] ?? '').trim();
      if (!w) continue;
      const selectedCat = artistWordCategories[slot.id] ?? 'all';
      const resolvedCat =
        artistWordResolvedCategories[slot.id] ??
        resolveWordCategory(w, selectedCat, customWords);
      entries.push({
        word: w,
        category: resolvedCat,
        categoryLabel: resolvedCat ? WORD_CATEGORY_LABELS[resolvedCat] : undefined,
      });
    }
    return entries;
  };

  const handleGenerateFromWords = () => {
    const entries = buildMashupWordEntries();
    if (entries.length === 0) {
      setWordMashupError('Écrivez au moins un mot, piochez-en un ou choisissez dans la liste !');
      return;
    }
    setWordMashupError('');
    setHiddenWords({});
    void generateCredibleMashupsWithGemini(entries);
  };

  const handleFillRandomWord = (slotId: string, overrideCategory?: WordCategory) => {
    const cat = overrideCategory ?? artistWordCategories[slotId] ?? 'all';
    const existing = Object.values(artistWords).filter(Boolean);
    const picked = pickWordWithCategory(cat, existing, customWords);
    setArtistWords((prev) => ({ ...prev, [slotId]: picked.word }));
    setArtistWordResolvedCategories((prev) => ({ ...prev, [slotId]: picked.category }));
    setWordMashupError('');
    setMashupStatusNote('');
  };

  const handleChangeMashupSlotCategory = (slotId: string, cat: WordCategory) => {
    setArtistWordCategories((prev) => ({ ...prev, [slotId]: cat }));
    // If a word is already present or empty, shuffle one from the chosen category when specific category chosen
    if (cat !== 'all') {
      handleFillRandomWord(slotId, cat);
    } else {
      setArtistWordResolvedCategories((prev) => ({ ...prev, [slotId]: undefined }));
    }
  };

  const handleFillAllRandomWords = () => {
    const nextWords: Record<string, string> = { ...artistWords };
    const nextResolved: Record<string, WordBankCategory | undefined> = {
      ...artistWordResolvedCategories,
    };
    const used: string[] = [];
    mashupSlots.forEach((slot) => {
      const cat = artistWordCategories[slot.id] ?? 'all';
      const picked = pickWordWithCategory(cat, used, customWords);
      nextWords[slot.id] = picked.word;
      nextResolved[slot.id] = picked.category;
      used.push(picked.word);
    });
    setArtistWords(nextWords);
    setArtistWordResolvedCategories(nextResolved);
    setWordMashupError('');
    setMashupStatusNote('');
  };

  const handleResetWordMashup = () => {
    setArtistWords({});
    setArtistWordCategories({});
    setArtistWordResolvedCategories({});
    setHiddenWords({});
    setWordMashupError('');
    setMashupStatusNote('');
    setMashupImproveHint('');
  };

  const handleSelectWordFromExplorer = (word: string, category: WordBankCategory) => {
    if (!wordBankPickerTarget) return;
    if (wordBankPickerTarget.type === 'duo') {
      const idx = wordBankPickerTarget.index;
      const nextWords = [...duoWords];
      const nextResolved = [...duoResolvedCategories];
      const nextCats = [...duoCategories];
      nextWords[idx] = word;
      nextResolved[idx] = category;
      if (nextCats[idx] !== 'all') {
        nextCats[idx] = category;
        setDuoCategories(nextCats);
      }
      applyExpressWords(nextWords, nextResolved, expressWordCount, nextCats);
    } else {
      const slotId = wordBankPickerTarget.slotId;
      setArtistWords((prev) => ({ ...prev, [slotId]: word }));
      setArtistWordCategories((prev) => ({ ...prev, [slotId]: category }));
      setArtistWordResolvedCategories((prev) => ({ ...prev, [slotId]: category }));
      setWordMashupError('');
      setMashupStatusNote('');
    }
  };

  // --- 3-Panel Comic & Game selection ---
  const handleDrawComic3Choices = () => {
    const ages = effectiveArtists.map((a) => a.age);
    const excludeIds = draw.sharedPromptChoices.map((p) => p.id);
    const comicChoices = pickComicPromptsForAges(ages, 3, excludeIds);
    if (comicChoices.length > 0) {
      onApplyWordMashupChoices(comicChoices);
    }
  };

  const handleChooseGameAndContinue = (game: GameModeType) => {
    setAiError('');
    setAiSuccessNote('');
    onUpdateSettings({ gameType: game });

    if (game === 'word_clash') {
      setIdeaTab('duo');
      if (!draw.sharedPrompt?.twoWords) {
        handleDrawExpressWords(duoCategories, expressWordCount, [false, false, false, false]);
      }
    } else if (game === 'comic_3_panels') {
      setIdeaTab('draw');
      if (!draw.sharedPrompt?.comicPanels) {
        handleDrawComic3Choices();
      }
    } else if (game === 'rotating_sheet') {
      setIdeaTab('draw');
      if (draw.sharedPrompt?.comicPanels) {
        onRerollSharedPrompt();
      }
    } else {
      setIdeaTab('draw');
      if (draw.sharedPrompt?.comicPanels || draw.sharedPrompt?.twoWords) {
        onRerollSharedPrompt();
      }
    }

    goToStep('ideas');
  };

  // --- Gemini AI handler ---
  const handleGenerateAiIdeas = async () => {
    if (isGeneratingAi) return;
    setIsGeneratingAi(true);
    setAiError('');
    setAiSuccessNote('');

    try {
      const ages = effectiveArtists.map((a) => a.age);
      const isComic = activeGame === 'comic_3_panels';
      const response = await fetch('/api/gemini/ideas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ages,
          mode: isComic ? 'bd' : settings.mode,
          kind: isComic ? 'comic3' : 'ideas',
          themeHint: aiThemeHint.trim(),
          count: 3,
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          `L’API Gemini nécessite un hébergement avec serveur (Vercel avec GEMINI_API_KEY). Les ${liveTotalWordCount.toLocaleString('fr-FR')} mots et 180+ sujets locaux restent 100 % actifs !`
        );
      }

      const payload = (await response.json()) as {
        ideas?: DrawingPrompt[];
        error?: string;
      };

      if (!response.ok || !Array.isArray(payload.ideas) || payload.ideas.length === 0) {
        throw new Error(
          payload.error || 'Impossible de générer des idées avec Gemini pour le moment.'
        );
      }

      onApplyWordMashupChoices(payload.ideas);
      setAiSuccessNote(
        isComic
          ? `${payload.ideas.length} mini-BD créées avec Gemini — choisissez votre histoire ci-dessous !`
          : `${payload.ideas.length} idées sur-mesure créées avec Gemini — choisissez votre préférée ci-dessous !`
      );
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Impossible de joindre le serveur Gemini pour le moment.'
      );
    } finally {
      setIsGeneratingAi(false);
    }
  };

  // --- Direct reroll & full reset actions for Step 2 (Idées) ---
  const handleBottomRerollIdeas = () => {
    setAiError('');
    setAiSuccessNote('');
    setMashupStatusNote('');
    if (ideaTab === 'duo') {
      handleDrawExpressWords();
      return;
    }
    if (ideaTab === 'words') {
      const hasTyped = mashupSlots.some((s) => (artistWords[s.id] ?? '').trim().length > 0);
      if (hasTyped) {
        handleGenerateFromWords();
      } else {
        handleFillAllRandomWords();
      }
      return;
    }
    if (ideaTab === 'ai') {
      void handleGenerateAiIdeas();
      return;
    }
    if (activeGame === 'comic_3_panels') {
      handleDrawComic3Choices();
      return;
    }
    if (draw.distributionMode === 'custom_per_artist') {
      onNewDraw();
      return;
    }
    onRerollSharedPrompt();
  };

  const handleResetCurrentDraw = () => {
    setAiError('');
    setAiSuccessNote('');
    setWordMashupError('');
    setMashupStatusNote('');
    setMashupImproveHint('');
    onClearGraphicStyle();
    if (ideaTab === 'duo') {
      handleResetExpressWords();
      return;
    }
    if (ideaTab === 'words') {
      handleResetWordMashup();
      onNewDraw();
      return;
    }
    if (ideaTab === 'ai') {
      setAiThemeHint('');
      onNewDraw();
      return;
    }
    if (activeGame === 'comic_3_panels') {
      handleDrawComic3Choices();
      return;
    }
    onNewDraw();
  };

  const handleOpenDrawTab = () => {
    setIdeaTab('draw');
    setMashupStatusNote('');
    if (activeGame === 'comic_3_panels') {
      if (!draw.sharedPrompt?.comicPanels || draw.sharedPromptChoices.length < 2) {
        handleDrawComic3Choices();
      }
    } else if (
      draw.sharedPrompt?.twoWords ||
      draw.sharedPrompt?.comicPanels ||
      (draw.distributionMode !== 'custom_per_artist' && draw.sharedPromptChoices.length < 2)
    ) {
      onRerollSharedPrompt();
    }
  };

  const handleOpenDuoTab = () => {
    setIdeaTab('duo');
    if (!draw.sharedPrompt?.twoWords) {
      handleDrawExpressWords(duoCategories, expressWordCount, [false, false, false, false]);
    }
  };

  // Reusable Guided Top Bar for Steps 1, 2, 3
  const renderGuidedHeader = () => {
    const step3Label =
      isSoloMode && soloArtist
        ? `Défis (${soloArtist.name})`
        : effectiveArtists.length === 2
          ? 'Défis VS'
          : `Défis (${effectiveArtists.length} joueurs)`;
    const stepsList: { id: Exclude<WizardStep, 'home'>; num: string; label: string }[] = [
      { id: 'game', num: '1', label: 'Jeu' },
      { id: 'ideas', num: '2', label: 'Thème & Idée' },
      { id: 'challenges', num: '3', label: step3Label },
    ];
    const currentIndex = stepsList.findIndex((s) => s.id === step);

    return (
      <div className="space-y-2.5">
        <div className="bg-white border border-zinc-200 rounded-2xl p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
          {/* Back button */}
          <button
            type="button"
            onClick={() => {
              if (step === 'game') goToStep('home');
              else if (step === 'ideas') goToStep('game');
              else if (step === 'challenges') goToStep('ideas');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[42px] text-xs font-semibold text-zinc-700 hover:text-zinc-950 bg-zinc-100 hover:bg-zinc-200 rounded-xl transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{step === 'game' ? 'Accueil' : 'Retour'}</span>
          </button>

          {/* Stepper */}
          <nav aria-label="Étapes de préparation" className="flex items-center gap-1 sm:gap-2 overflow-x-auto">
            {stepsList.map((item, idx) => {
              const isActive = item.id === step;
              const isDone = idx < currentIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => goToStep(item.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 min-h-[40px] rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-zinc-950 text-white'
                      : isDone
                        ? 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                        : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-md text-[11px] font-mono font-bold flex items-center justify-center shrink-0 ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : isDone
                          ? 'bg-blue-700 text-white'
                          : 'bg-zinc-200 text-zinc-600'
                    }`}
                  >
                    {isDone ? <Check className="w-3 h-3" /> : item.num}
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Dedicated Settings Button */}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[42px] text-xs font-semibold text-zinc-900 bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-blue-700 shrink-0" />
            <span>Réglages</span>
            <span className="hidden lg:inline text-zinc-500 font-normal">
              · {compactSettingsLabel}
            </span>
          </button>
        </div>

        <PlayerSetupCard
          artists={artists}
          compact
          onApplySelectedArtists={onSelectArtistsGroup}
          onCreateArtistForSlot={onCreateArtistForSlot}
        />
      </div>
    );
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* ===================================================================== */}
      {/* STEP 0: VISUAL WELCOME HUB — JOUER vs CHARGER UN DESSIN               */}
      {/* ===================================================================== */}
      {step === 'home' && (
        <div className="space-y-7">
          {/* Clean Studio Greeting Bar */}
          <section className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-blue-700">
                {playersHeadline} · Adapté {agesSummary}
              </p>
              <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-zinc-950 tracking-tight leading-[1.1]">
                {activeChildName
                  ? `Salut ${activeChildName}, on fait quoi aujourd’hui ?`
                  : 'Que voulez-vous faire dans l’atelier ?'}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onQuickExpressPlay}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-extrabold text-white bg-amber-600 hover:bg-amber-700 active:scale-[0.98] rounded-xl transition-all cursor-pointer shadow-xs"
              >
                <Zap className="w-4 h-4" />
                <span>Partie Express (1 clic)</span>
              </button>
              <PWAInstallButton />
              <button
                type="button"
                onClick={() => openWordBank('all')}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[44px] text-xs font-semibold text-zinc-800 bg-white hover:bg-zinc-100 border border-zinc-200 rounded-xl transition-colors cursor-pointer"
              >
                <BookMarked className="w-4 h-4 text-blue-700" />
                <span>Base de mots</span>
                <span className="hidden sm:inline text-zinc-500 font-normal tabular-nums">
                  · {liveTotalWordCount.toLocaleString('fr-FR')}
                </span>
              </button>
              <button
                type="button"
                onClick={() => openChallengeBank('browse')}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[44px] text-xs font-semibold text-zinc-800 bg-white hover:bg-zinc-100 border border-zinc-200 rounded-xl transition-colors cursor-pointer"
              >
                <Flame className="w-4 h-4 text-amber-600" />
                <span>Défis & Gemini</span>
                <span className="hidden sm:inline text-zinc-500 font-normal tabular-nums">
                  · {liveTotalChallengeCount}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-zinc-800 bg-white hover:bg-zinc-100 border border-zinc-200 rounded-xl transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4 text-blue-700" />
                <span>Réglages</span>
                <span className="hidden sm:inline text-zinc-500 font-normal">
                  · {compactSettingsLabel}
                </span>
              </button>
            </div>
          </section>

          {/* Step 0A: Ask player count (1, 2, 3...) and pick or create Joueur 1, 2, 3... right at the start */}
          <PlayerSetupCard
            artists={artists}
            onApplySelectedArtists={onSelectArtistsGroup}
            onCreateArtistForSlot={onCreateArtistForSlot}
          />

          {/* Clear Firebase Sync / Migration Feedback Banner */}
          {catalogFeedback && (
            <section
              className={`rounded-2xl border px-4 py-3 flex items-center justify-between gap-3 ${
                catalogFeedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                  : 'bg-red-50 border-red-300 text-red-950'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {catalogFeedback.type === 'success' ? (
                  <Check className="w-4 h-4 text-emerald-700 shrink-0" />
                ) : (
                  <Cloud className="w-4 h-4 text-red-600 shrink-0" />
                )}
                <p className="text-xs font-bold leading-relaxed">{catalogFeedback.message}</p>
              </div>
              {onDismissCatalogFeedback && (
                <button
                  type="button"
                  onClick={onDismissCatalogFeedback}
                  aria-label="Fermer le message"
                  className="p-1.5 rounded-lg hover:bg-black/5 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </section>
          )}

          {/* Cloud Reconnect Banner if Firebase Auth isn't active yet on this device */}
          {!firestoreConnected && onReconnectCloud && (
            <section className="bg-amber-50 border border-amber-300 rounded-2xl px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <span className="w-9 h-9 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0">
                  <Cloud className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-amber-950">
                    Synchro Firebase non active sur cet appareil
                  </p>
                  <p className="text-xs text-amber-900/80 leading-relaxed">
                    {cloudSyncError ||
                      'Active la connexion Firebase pour partager tes fiches missions, tes mots et tes défis entre PC et téléphone.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isReconnectingCloud}
                onClick={onReconnectCloud}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-xs font-extrabold transition-colors cursor-pointer shrink-0"
              >
                {isReconnectingCloud ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Cloud className="w-4 h-4" />
                )}
                <span>
                  {isReconnectingCloud ? 'Connexion Firebase…' : 'Activer la synchro Firebase'}
                </span>
              </button>
            </section>
          )}

          {/* Optional 1-click Full Catalog Migration or Update Banner to Firebase */}
          {firestoreConnected &&
            (!fullCatalogSynced || pendingNewChallengesCount > 0) &&
            onSeedFullCatalog && (
              <section className="bg-blue-50/80 border border-blue-200 rounded-2xl px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0">
                    <CloudUpload className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-zinc-950">
                      {fullCatalogSynced && pendingNewChallengesCount > 0
                        ? `Nouveaux défis prêts (+${pendingNewChallengesCount} défis simples à envoyer sur Firebase)`
                        : 'Basculer tout le catalogue sur Firebase (mots, défis & sujets)'}
                    </p>
                    <p className="text-xs text-zinc-600">
                      {fullCatalogSynced && pendingNewChallengesCount > 0
                        ? `1 clic pour ajouter les ${pendingNewChallengesCount} nouveaux défis simples dans ta base Firebase sans effacer tes ajouts.`
                        : `1 clic pour copier les ${liveTotalWordCount.toLocaleString('fr-FR')} mots, ${liveTotalChallengeCount} défis et tous les sujets dans ta base Firestore.`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={catalogMigrating}
                  onClick={onSeedFullCatalog}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-extrabold transition-colors cursor-pointer shrink-0"
                >
                  {catalogMigrating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Cloud className="w-4 h-4" />
                  )}
                  <span>
                    {catalogMigrating
                      ? 'Envoi sur Firebase…'
                      : fullCatalogSynced && pendingNewChallengesCount > 0
                        ? `Mettre à jour Firebase (+${pendingNewChallengesCount})`
                        : 'Tout basculer sur Firebase'}
                  </span>
                </button>
              </section>
            )}

          {/* Main Action Cards: JOUER · BASE FAMILIALE · MON BOOK · CHARGER UN DESSIN (+ JEUX EN FAMILLE when 2+ players) */}
          <section
            aria-label="Actions principales"
            className={`grid grid-cols-1 gap-5 sm:gap-6 ${
              isSoloMode ? 'md:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {/* Card 1: JOUER & DESSINER */}
            <button
              type="button"
              onClick={() => goToStep('game')}
              className="group text-left bg-white border-2 border-zinc-200 hover:border-blue-700 rounded-3xl overflow-hidden transition-all flex flex-col cursor-pointer"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-zinc-100 border-b border-zinc-100">
                <img
                  src={STUDIO_ASSETS.hubPlayBattle}
                  alt="Deux carnets de dessin côte à côte sur une table avec des feutres bleus et rouges et un chronomètre"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>

              <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
                <div className="space-y-2">
                  <p className="text-xs font-bold text-blue-700 uppercase tracking-wider">
                    {isSoloMode && soloArtist
                      ? `Mode Solo · ${soloArtist.name} (${soloArtist.age} ans)`
                      : effectiveArtists.length === 2
                        ? `Duel à 2 · ${playersHeadline}`
                        : `Session à ${effectiveArtists.length} joueurs`}
                  </p>
                  <h2 className="font-display font-extrabold text-2xl text-zinc-950 leading-tight">
                    {isSoloMode && soloArtist
                      ? `Choisir un dessin pour ${soloArtist.name}`
                      : effectiveArtists.length === 2
                        ? 'Jouer & lancer un duel'
                        : `Jouer à ${effectiveArtists.length} joueurs`}
                  </h2>
                  <p className="text-sm text-zinc-600 leading-relaxed">
                    {isSoloMode && soloArtist
                      ? `Choisis un dessin, un thème et un défi rien que pour ${soloArtist.name}, avec fiche mission, conseils Gemini et images de référence !`
                      : `Choisissez un jeu, piochez une idée ou un mashup Gemini, puis découvrez les défis pour ${playersHeadline}.`}
                  </p>
                </div>

                <div className="inline-flex items-center justify-center gap-2 w-full py-3.5 px-5 min-h-[50px] rounded-2xl bg-blue-700 group-hover:bg-blue-800 text-white text-sm font-bold transition-colors">
                  <Dices className="w-4 h-4" />
                  <span>
                    {isSoloMode && soloArtist
                      ? `Préparer le dessin de ${soloArtist.name}`
                      : `Commencer à ${effectiveArtists.length} joueurs`}
                  </span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            </button>

            {/* Card 2: BASE FAMILIALE · FICHES MISSIONS, CONSEILS GEMINI & RÉFÉRENCES */}
            {onOpenMissionsView && (() => {
              const activeMissionsCount = acceptedMissions.filter(
                (m) => m.status === 'active'
              ).length;
              return (
                <button
                  type="button"
                  onClick={onOpenMissionsView}
                  className="group text-left bg-white border-2 border-zinc-200 hover:border-indigo-600 rounded-3xl overflow-hidden transition-all flex flex-col cursor-pointer"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-zinc-100 border-b border-zinc-100 relative">
                    <img
                      src={STUDIO_ASSETS.hubFamilyMissions}
                      alt="Carnet familial de fiches missions, conseils créatifs et photos de référence"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                    {activeMissionsCount > 0 && (
                      <span className="absolute top-3 right-3 px-2.5 py-1 rounded-xl bg-indigo-700 text-white text-xs font-extrabold shadow-sm tabular-nums">
                        {activeMissionsCount} en cours
                      </span>
                    )}
                  </div>

                  <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
                    <div className="space-y-2">
                      <p className="text-xs font-bold text-indigo-700 uppercase tracking-wider flex items-center gap-1.5">
                        {firestoreConnected ? (
                          <>
                            <Cloud className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>Base familiale · Cloud synchronisé</span>
                          </>
                        ) : (
                          <>
                            <BookmarkCheck className="w-3.5 h-3.5 shrink-0" />
                            <span>Base familiale · Carnet</span>
                          </>
                        )}
                      </p>
                      <h2 className="font-display font-extrabold text-2xl text-zinc-950 leading-tight">
                        Fiches missions, conseils Gemini & références
                      </h2>
                      <p className="text-sm text-zinc-600 leading-relaxed">
                        Retrouve tous les dessins choisis, les conseils Gemini et tes modèles en <strong>Mode Pupitre plein écran</strong> — synchronisés automatiquement entre PC et téléphone.
                      </p>
                    </div>

                    <div className="inline-flex items-center justify-center gap-2 w-full py-3.5 px-5 min-h-[50px] rounded-2xl bg-indigo-700 group-hover:bg-indigo-800 text-white text-sm font-bold transition-colors">
                      <BookmarkCheck className="w-4 h-4" />
                      <span>
                        {activeMissionsCount > 0
                          ? `Reprendre une mission (${activeMissionsCount})`
                          : 'Ouvrir la base familiale'}
                      </span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </button>
              );
            })()}

            {/* Card 3: MON BOOK · CAHIER DE DESSIN FEUILLETABLE */}
            {onOpenSketchbook && (
              <button
                type="button"
                onClick={onOpenSketchbook}
                className="group text-left bg-white border-2 border-zinc-200 hover:border-amber-600 rounded-3xl overflow-hidden transition-all flex flex-col cursor-pointer"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-zinc-100 border-b border-zinc-100">
                  <img
                    src={STUDIO_ASSETS.hubMonBook}
                    alt="Cahier de dessin ouvert sur un bureau en bois avec des dessins colorés entourés de leurs photos de référence"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>

                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-amber-700 uppercase tracking-wider">
                      Cahier feuilletable · Atelier Carnage & Libre
                    </p>
                    <h2 className="font-display font-extrabold text-2xl text-zinc-950 leading-tight">
                      {activeChildName ? `Le Book de ${activeChildName}` : 'Mon Book'}
                    </h2>
                    <p className="text-sm text-zinc-600 leading-relaxed">
                      Feuilletez vos dessins comme un vrai cahier : pages qui tournent, modèles de référence disposés autour du dessin et filtre <strong>Atelier Carnage</strong> ou <strong>Libre</strong>.
                    </p>
                  </div>

                  <div className="inline-flex items-center justify-center gap-2 w-full py-3.5 px-5 min-h-[50px] rounded-2xl bg-amber-600 group-hover:bg-amber-700 text-white text-sm font-bold transition-colors">
                    <BookOpen className="w-4 h-4" />
                    <span>
                      {totalDrawingsCount > 0
                        ? `Feuilleter Mon Book (${totalDrawingsCount})`
                        : 'Ouvrir Mon Book'}
                    </span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              </button>
            )}

            {/* Card 4: CHARGER / RANGER UN DESSIN */}
            <button
              type="button"
              onClick={onQuickSaveDrawing}
              className="group text-left bg-white border-2 border-zinc-200 hover:border-emerald-700 rounded-3xl overflow-hidden transition-all flex flex-col cursor-pointer"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-zinc-100 border-b border-zinc-100">
                <img
                  src={STUDIO_ASSETS.hubSaveDrawing}
                  alt="Carnet de dessins d’enfants colorés avec dragon et fusée prêts à être photographiés et rangés"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>

              <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
                <div className="space-y-2">
                  <p className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
                    Même hors jeu ou hors concours
                  </p>
                  <h2 className="font-display font-extrabold text-2xl text-zinc-950 leading-tight">
                    {activeChildName
                      ? `Ranger un dessin de ${activeChildName}`
                      : 'Charger & ranger un dessin'}
                  </h2>
                  <p className="text-sm text-zinc-600 leading-relaxed">
                    Prenez en photo ou importez un dessin papier : il est classé automatiquement par enfant avec la date devant le nom.
                  </p>
                </div>

                <div className="inline-flex items-center justify-center gap-2 w-full py-3.5 px-5 min-h-[50px] rounded-2xl bg-emerald-700 group-hover:bg-emerald-800 text-white text-sm font-bold transition-colors">
                  <ImagePlus className="w-4 h-4" />
                  <span>Charger un dessin maintenant</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            </button>

            {/* Card 4: JEUX EN FAMILLE (uniquement à partir de 2 joueurs) */}
            {!isSoloMode && (
              <button
                type="button"
                onClick={onOpenFamilyGames}
                className="group text-left bg-white border-2 border-zinc-200 hover:border-amber-500 rounded-3xl overflow-hidden transition-all flex flex-col cursor-pointer"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-zinc-100 border-b border-zinc-100">
                  <img
                    src={STUDIO_ASSETS.hubFamilyGames}
                    alt="Quatre ardoises blanches avec feutres noirs, dessins rapides et jetons colorés autour d’une table familiale"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>

                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-amber-700 uppercase tracking-wider">
                      5 jeux d’ambiance · Papier & écrans
                    </p>
                    <h2 className="font-display font-extrabold text-2xl text-zinc-950 leading-tight">
                      Jeux en famille
                    </h2>
                    <p className="text-sm text-zinc-600 leading-relaxed">
                      <strong>Imposteur du Dessin</strong>, <strong>Cadavre Exquis plié</strong>, <strong>Dessin Dicté</strong>, <strong>Chrono Escalade</strong> et <strong>Trait Rapide</strong> !
                    </p>
                  </div>

                  <div className="inline-flex items-center justify-center gap-2 w-full py-3.5 px-5 min-h-[50px] rounded-2xl bg-amber-500 group-hover:bg-amber-600 text-zinc-950 text-sm font-extrabold transition-colors">
                    <Users className="w-4 h-4" />
                    <span>Explorer les 5 jeux famille</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              </button>
            )}
          </section>

          {/* Direct 1-Tap Shortcut to Compatible Games (1-player games only when solo) */}
          <section aria-label="Accès rapide aux jeux" className="space-y-3 pt-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display font-bold text-lg text-zinc-900">
                {isSoloMode
                  ? 'Ou sautez directement dans un mode solo'
                  : 'Ou sautez directement dans un jeu'}
              </h3>
              <span className="text-xs text-zinc-500">1 clic pour passer direct aux idées</span>
            </div>

            {(() => {
              const quickGames = GAME_MODE_CARDS.filter(
                (card) => (card.minPlayers ?? 1) <= effectiveArtists.length
              );
              return (
                <div
                  className={`grid gap-3 ${
                    quickGames.length === 3
                      ? 'grid-cols-1 sm:grid-cols-3'
                      : 'grid-cols-2 lg:grid-cols-4'
                  }`}
                >
                  {quickGames.map((card) => (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => handleChooseGameAndContinue(card.id)}
                      className="group text-left bg-white border border-zinc-200 hover:border-blue-700 rounded-2xl overflow-hidden transition-all flex flex-col cursor-pointer"
                    >
                      <div className="aspect-[16/10] w-full overflow-hidden bg-zinc-100">
                        <img
                          src={QUICK_GAME_IMAGES[card.id]}
                          alt={card.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                        />
                      </div>
                      <div className="p-3 space-y-0.5">
                        <p className={`text-[11px] font-semibold truncate ${card.accentClass}`}>
                          {card.kicker}
                        </p>
                        <p className="font-display font-bold text-sm text-zinc-950 truncate">
                          {card.title}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              );
            })()}
          </section>
        </div>
      )}

      {/* ===================================================================== */}
      {/* STEP 1: CHOISIR UN JEU                                                */}
      {/* ===================================================================== */}
      {step === 'game' && (
        <div className="space-y-6 animate-card-pop">
          {renderGuidedHeader()}

          <GameModeMenu
            activeGame={activeGame}
            onSelectGame={handleChooseGameAndContinue}
            playerCount={effectiveArtists.length}
            title={
              isSoloMode && soloArtist
                ? `Étape 1 · Choisis ton mode solo, ${soloArtist.name}`
                : 'Étape 1 · Choisissez votre jeu'
            }
            subtitle="Touchez une carte pour passer directement aux idées"
          />
        </div>
      )}

      {/* ===================================================================== */}
      {/* STEP 2: AMBIANCE + IDÉES (2-4 MOTS, 1 MOT CHACUN, IA) + TIRAGE BAS    */}
      {/* ===================================================================== */}
      {step === 'ideas' && (
        <div className="space-y-6 animate-card-pop">
          {renderGuidedHeader()}

          {/* Compact Active Game Banner + Rotating Sheet quick rhythm if needed */}
          <section className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <img
                src={QUICK_GAME_IMAGES[activeGame]}
                alt={activeGameMeta.title}
                referrerPolicy="no-referrer"
                className="w-16 h-12 rounded-xl object-cover border border-zinc-200 shrink-0"
              />
              <div className="min-w-0">
                <p className={`text-xs font-semibold ${activeGameMeta.accentClass}`}>
                  Étape 2 · {activeGameMeta.title}
                </p>
                <h1 className="font-display font-extrabold text-xl sm:text-2xl text-zinc-950 leading-tight">
                  Choisissez l’ambiance et votre idée
                </h1>
              </div>
            </div>

            {activeGame === 'rotating_sheet' && (
              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-600">
                <span className="inline-flex items-center gap-1 font-semibold text-red-600">
                  <Repeat className="w-3.5 h-3.5" />
                  Échange toutes les {rotatingIntervalSec}s · {rotatingPasses} tours
                </span>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="text-blue-700 font-semibold hover:underline cursor-pointer"
                >
                  Modifier
                </button>
              </div>
            )}
          </section>

          {/* Visual Ambiance Selector Strip */}
          {activeGame !== 'comic_3_panels' && (
            <section aria-label="Choisir l'ambiance" className="space-y-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  Ambiance du tirage
                </h2>
                <span className="text-xs text-zinc-500 hidden sm:inline">
                  {MODE_LABELS[settings.mode].description}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {AMBIANCE_TILES.map((tile) => {
                  const isActive = settings.mode === tile.mode;
                  return (
                    <button
                      key={tile.mode}
                      type="button"
                      onClick={() => {
                        setIdeaTab('draw');
                        onSelectModeAndDraw(tile.mode);
                      }}
                      className={`group text-left rounded-2xl overflow-hidden border transition-all bg-white cursor-pointer ${
                        isActive
                          ? 'border-blue-700 ring-2 ring-blue-700/15'
                          : 'border-zinc-200 hover:border-zinc-400'
                      }`}
                    >
                      <div className="aspect-[16/9] w-full overflow-hidden bg-zinc-100">
                        <img
                          src={tile.img}
                          alt={tile.alt}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.04]"
                        />
                      </div>
                      <div className="px-2.5 py-2">
                        <p
                          className={`text-xs font-bold truncate ${
                            isActive ? 'text-blue-700' : 'text-zinc-900'
                          }`}
                        >
                          {tile.short}
                        </p>
                        <p className="text-[11px] text-zinc-500 truncate">{tile.caption}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Idea Generator Mode Tabs */}
          <section aria-label="Source des idées" className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1.5 bg-zinc-200/75 rounded-2xl">
              <button
                type="button"
                onClick={handleOpenDrawTab}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[44px] text-xs font-bold rounded-xl transition-colors cursor-pointer ${
                  ideaTab === 'draw'
                    ? 'bg-white text-zinc-950 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                <Dices className="w-4 h-4 shrink-0" />
                <span>{activeGame === 'comic_3_panels' ? '3 Mini-BD' : 'Idées proposées'}</span>
              </button>

              <button
                type="button"
                onClick={handleOpenDuoTab}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[44px] text-xs font-bold rounded-xl transition-colors cursor-pointer ${
                  ideaTab === 'duo'
                    ? 'bg-white text-zinc-950 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>2 à 4 mots</span>
              </button>

              <button
                type="button"
                onClick={() => setIdeaTab('words')}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[44px] text-xs font-bold rounded-xl transition-colors cursor-pointer ${
                  ideaTab === 'words'
                    ? 'bg-white text-zinc-950 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                <Shuffle className="w-4 h-4 shrink-0" />
                <span>1 mot chacun</span>
              </button>

              <button
                type="button"
                onClick={() => setIdeaTab('ai')}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[44px] text-xs font-bold rounded-xl transition-colors cursor-pointer ${
                  ideaTab === 'ai'
                    ? 'bg-white text-zinc-950 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>Idées IA</span>
              </button>
            </div>

            {/* TAB: 2 TO 4 EXPRESS WORDS */}
            {ideaTab === 'duo' && (
              <div className="animate-card-pop bg-white border border-zinc-200 rounded-2xl p-4 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display font-bold text-lg text-zinc-950">
                      {expressWordCount} mots express par catégories
                    </h3>
                    <p className="text-xs text-zinc-500 tabular-nums">
                      {liveTotalWordCount.toLocaleString('fr-FR')} mots · {CATEGORY_COUNT} catégories
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleDrawExpressWords()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-extrabold text-white bg-blue-700 hover:bg-blue-800 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Nouveau tirage ({expressWordCount} mots)</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleResetExpressWords}
                      title="Tout déverrouiller et retirer de nouveaux mots"
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-bold text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Réinitialiser</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openWordBank(duoCategories[0] ?? 'all')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <BookMarked className="w-3.5 h-3.5" />
                      <span>Voir / ajouter</span>
                    </button>

                    <div
                      role="group"
                      aria-label="Nombre de mots"
                      className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-xl"
                    >
                      {([2, 3, 4] as const).map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => handleChangeExpressCount(cnt)}
                          className={`px-3 py-2 min-h-[38px] text-xs font-bold rounded-lg transition-colors cursor-pointer tabular-nums ${
                            expressWordCount === cnt
                              ? 'bg-white text-zinc-950 shadow-xs'
                              : 'text-zinc-600 hover:text-zinc-900'
                          }`}
                        >
                          {cnt} mots
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Quick presets */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {DUO_CATEGORY_PRESETS.map((preset) => {
                    const isActive =
                      duoCategories[0] === preset.cat1 && duoCategories[1] === preset.cat2;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleSelectDuoPreset(preset.cat1, preset.cat2)}
                        className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-zinc-950 text-white'
                            : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                {/* Word cards */}
                <div
                  className={`grid grid-cols-1 gap-3.5 ${
                    expressWordCount === 3
                      ? 'md:grid-cols-3'
                      : expressWordCount === 4
                        ? 'sm:grid-cols-2 lg:grid-cols-4'
                        : 'sm:grid-cols-2'
                  }`}
                >
                  {Array.from({ length: expressWordCount }, (_, idx) => (
                    <div
                      key={idx}
                      className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <label htmlFor={`duo-cat-${idx}`} className="sr-only">
                          Catégorie du mot {idx + 1}
                        </label>
                        <select
                          id={`duo-cat-${idx}`}
                          value={duoCategories[idx] ?? 'all'}
                          onChange={(e) =>
                            handleChangeDuoCategory(idx, e.target.value as WordCategory)
                          }
                          className="min-w-0 flex-1 text-base sm:text-xs font-semibold text-zinc-700 bg-white border border-zinc-300 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-700 cursor-pointer"
                        >
                          {(Object.keys(WORD_CATEGORY_LABELS) as WordCategory[]).map((catKey) => (
                            <option key={catKey} value={catKey}>
                              {WORD_CATEGORY_LABELS[catKey]}
                            </option>
                          ))}
                        </select>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setDuoLocks((prev) =>
                                prev.map((val, i) => (i === idx ? !val : val))
                              )
                            }
                            aria-label={duoLocks[idx] ? 'Déverrouiller ce mot' : 'Garder ce mot'}
                            className={`w-9 h-9 flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                              duoLocks[idx]
                                ? 'bg-blue-700 text-white'
                                : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200/70'
                            }`}
                          >
                            {duoLocks[idx] ? (
                              <Lock className="w-3.5 h-3.5" />
                            ) : (
                              <Unlock className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRerollSingleDuoWord(idx)}
                            aria-label={`Changer le mot ${idx + 1}`}
                            className="w-9 h-9 flex items-center justify-center rounded-lg text-zinc-600 hover:text-zinc-950 hover:bg-zinc-200/70 transition-colors cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-end justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[11px] font-mono text-zinc-400 block truncate">
                            Mot {idx + 1}
                            {duoCategories[idx] === 'all' && duoResolvedCategories[idx]
                              ? ` · ${WORD_CATEGORY_LABELS[duoResolvedCategories[idx]!]}`
                              : ''}
                          </span>
                          <p className="font-display font-extrabold text-2xl sm:text-3xl text-zinc-950 tracking-tight break-words">
                            {duoWords[idx]}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            openWordBank(duoCategories[idx] ?? 'all', {
                              type: 'duo',
                              index: idx,
                              label: `Mot ${idx + 1}`,
                            })
                          }
                          title={`Choisir ou ajouter un mot dans ${WORD_CATEGORY_LABELS[duoCategories[idx] ?? 'all']}`}
                          className="inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-zinc-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors shrink-0 cursor-pointer"
                        >
                          <BookMarked className="w-3.5 h-3.5" />
                          <span>Choisir</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <GeminiDrawingCoach
                    words={duoWords.slice(0, expressWordCount).filter(Boolean)}
                    wordEntries={buildDuoWordEntries()}
                    subjectTitle={
                      draw.sharedPrompt?.isMashup ? draw.sharedPrompt.title : undefined
                    }
                    ages={effectiveArtists.map((a) => a.age)}
                    artistName={isSoloMode && soloArtist ? soloArtist.name : undefined}
                    themeLabel={MODE_LABELS[settings.mode].label}
                    graphicStyleTitle={draw.graphicStyle?.title}
                    initialTips={
                      draw.sharedPrompt?.isMashup
                        ? loadedTipsByPromptId[draw.sharedPrompt.id] ??
                          draw.sharedPrompt.geminiTips ??
                          null
                        : null
                    }
                    onTipsLoaded={
                      draw.sharedPrompt
                        ? (tips) =>
                            setLoadedTipsByPromptId((prev) => ({
                              ...prev,
                              [draw.sharedPrompt!.id]: tips,
                            }))
                        : undefined
                    }
                    buttonLabel="Besoin d’un coup de pouce ? (Conseils Gemini)"
                  />

                  <button
                    type="button"
                    disabled={isGeneratingMashup}
                    onClick={handleMashupFromExpressWords}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
                  >
                    {isGeneratingMashup ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Gemini imagine 3 scénarios…</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Transformer ces mots en 3 scénarios mashup (Gemini)</span>
                      </>
                    )}
                  </button>
                </div>

                {mashupStatusNote && (
                  <p className="text-xs font-semibold text-blue-700">{mashupStatusNote}</p>
                )}
              </div>
            )}

            {/* TAB: 1 WORD EACH (SECRET MASHUP) */}
            {ideaTab === 'words' && (
              <div className="animate-card-pop bg-white border border-zinc-200 rounded-2xl p-4 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display font-bold text-lg text-zinc-950">
                      Un mot chacun ({mashupSlots.length} mots) → 3 scénarios Gemini
                    </h3>
                    <p className="text-xs text-zinc-500">
                      Écrivez un mot libre, choisissez une catégorie + shuffle, ou piochez/ajoutez dans la liste !
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {effectiveArtists.length < 4 && (
                      <div className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-xl">
                        {([2, 3, 4] as const).map((cnt) => (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() => setMashupWordCount(cnt)}
                            className={`px-2.5 py-1.5 min-h-[36px] text-xs font-bold rounded-lg transition-colors cursor-pointer tabular-nums ${
                              Math.max(mashupWordCount, effectiveArtists.length) === cnt
                                ? 'bg-white text-zinc-950 shadow-xs'
                                : 'text-zinc-600 hover:text-zinc-900'
                            }`}
                          >
                            {cnt} mots
                          </button>
                        ))}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={handleFillAllRandomWords}
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-semibold text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-xl transition-colors cursor-pointer"
                    >
                      <Dices className="w-3.5 h-3.5" />
                      Tout piocher
                    </button>

                    <button
                      type="button"
                      onClick={handleResetWordMashup}
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-semibold text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-100 rounded-xl transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Réinitialiser
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {mashupSlots.map((slot) => {
                    const isHidden = Boolean(hiddenWords[slot.id]);
                    const rawVal = artistWords[slot.id] ?? '';
                    const trimmedVal = rawVal.trim();
                    const slotCat: WordCategory = artistWordCategories[slot.id] ?? 'all';
                    const resolvedCat =
                      artistWordResolvedCategories[slot.id] ??
                      resolveWordCategory(trimmedVal, slotCat, customWords);
                    const saveTargetCat: WordBankCategory =
                      slotCat !== 'all' ? slotCat : 'objet';
                    const isNovelTypedWord =
                      !isHidden &&
                      trimmedVal.length >= 2 &&
                      findWordMatchesAcrossBank(trimmedVal, customWords).exactMatches.length === 0;

                    return (
                      <div
                        key={slot.id}
                        className="bg-zinc-50 border border-zinc-200 rounded-2xl p-3.5 space-y-2.5 flex flex-col justify-between"
                      >
                        <div className="space-y-2">
                          {/* Player Label + Hide Eye + Shuffle Button */}
                          <div className="flex items-center justify-between gap-1">
                            <label
                              htmlFor={`word-${slot.id}`}
                              className="flex items-center gap-1.5 text-xs font-bold text-zinc-900 min-w-0"
                            >
                              <span
                                className={`w-2.5 h-2.5 rounded-sm shrink-0 ${slot.swatch ?? 'bg-zinc-400'}`}
                                aria-hidden="true"
                              />
                              <span className="truncate">{slot.label}</span>
                            </label>

                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  setHiddenWords((prev) => ({
                                    ...prev,
                                    [slot.id]: !prev[slot.id],
                                  }))
                                }
                                title={isHidden ? 'Afficher le mot' : 'Cacher le mot secret'}
                                aria-label={isHidden ? 'Afficher le mot' : 'Cacher le mot'}
                                className={`w-8 h-8 flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                                  isHidden
                                    ? 'bg-zinc-900 text-white'
                                    : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200/70'
                                }`}
                              >
                                {isHidden ? (
                                  <EyeOff className="w-3.5 h-3.5" />
                                ) : (
                                  <Eye className="w-3.5 h-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleFillRandomWord(slot.id)}
                                title="Shuffle un autre mot dans cette catégorie"
                                aria-label={`Piocher un autre mot pour ${slot.label}`}
                                className="w-8 h-8 flex items-center justify-center rounded-lg text-blue-700 bg-blue-50 hover:bg-blue-100 transition-colors cursor-pointer"
                              >
                                <RefreshCw className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Category selector + Direct Pick/Add from existing list */}
                          <div className="flex items-center gap-1.5">
                            <select
                              aria-label={`Catégorie pour ${slot.label}`}
                              value={slotCat}
                              onChange={(e) =>
                                handleChangeMashupSlotCategory(
                                  slot.id,
                                  e.target.value as WordCategory
                                )
                              }
                              className="min-w-0 flex-1 text-base sm:text-[11px] font-semibold text-zinc-700 bg-white border border-zinc-300 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-700 cursor-pointer"
                            >
                              {(Object.keys(WORD_CATEGORY_LABELS) as WordCategory[]).map(
                                (catKey) => (
                                  <option key={catKey} value={catKey}>
                                    {WORD_CATEGORY_LABELS[catKey]}
                                  </option>
                                )
                              )}
                            </select>

                            <button
                              type="button"
                              onClick={() =>
                                openWordBank(slotCat, {
                                  type: 'mashup',
                                  slotId: slot.id,
                                  label: slot.label,
                                })
                              }
                              title="Choisir dans la liste existante ou ajouter un nouveau mot"
                              className="inline-flex items-center gap-1 px-2 py-1.5 min-h-[32px] text-[11px] font-bold text-zinc-700 hover:text-blue-700 bg-white hover:bg-blue-50 border border-zinc-300 rounded-lg transition-colors shrink-0 cursor-pointer"
                            >
                              <BookMarked className="w-3.5 h-3.5" />
                              <span>Liste</span>
                            </button>
                          </div>

                          {/* Free text input */}
                          <input
                            id={`word-${slot.id}`}
                            type={isHidden ? 'password' : 'text'}
                            value={rawVal}
                            onChange={(e) => {
                              setArtistWords((prev) => ({ ...prev, [slot.id]: e.target.value }));
                              setArtistWordResolvedCategories((prev) => ({
                                ...prev,
                                [slot.id]: slotCat !== 'all' ? slotCat : undefined,
                              }));
                              setWordMashupError('');
                              setMashupStatusNote('');
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleGenerateFromWords();
                            }}
                            placeholder="Tape ton mot ou clique Shuffle…"
                            className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-zinc-300 rounded-lg text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-700"
                          />
                        </div>

                        {/* Contextual footer: inline "Ajouter à la base" for new typed word OR resolved category hint */}
                        {isNovelTypedWord ? (
                          <button
                            type="button"
                            onClick={() => {
                              const formatted =
                                trimmedVal.charAt(0).toUpperCase() + trimmedVal.slice(1);
                              onAddCustomWord(saveTargetCat, formatted);
                              setArtistWords((prev) => ({ ...prev, [slot.id]: formatted }));
                              setArtistWordCategories((prev) => ({
                                ...prev,
                                [slot.id]: saveTargetCat,
                              }));
                              setArtistWordResolvedCategories((prev) => ({
                                ...prev,
                                [slot.id]: saveTargetCat,
                              }));
                            }}
                            className="inline-flex items-center justify-center gap-1 w-full px-2.5 py-1.5 text-[11px] font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors cursor-pointer"
                          >
                            <Plus className="w-3 h-3 shrink-0" />
                            <span className="truncate">
                              Ajouter dans {WORD_CATEGORY_LABELS[saveTargetCat]}
                            </span>
                          </button>
                        ) : !isHidden && trimmedVal && resolvedCat ? (
                          <p className="text-[11px] text-zinc-500 truncate">
                            Sens : <span className="font-semibold text-zinc-700">{WORD_CATEGORY_LABELS[resolvedCat]}</span>
                          </p>
                        ) : (
                          <p className="text-[11px] text-zinc-400 truncate">
                            Libre, Shuffle ou Liste
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                {wordMashupError && (
                  <p className="text-xs font-semibold text-red-600">{wordMashupError}</p>
                )}

                {mashupStatusNote && !wordMashupError && (
                  <p className="text-xs font-semibold text-blue-700">{mashupStatusNote}</p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  {(() => {
                    const mashupEntries = buildMashupWordEntries();
                    const anyHidden = Object.values(hiddenWords).some(Boolean);
                    if (mashupEntries.length === 0 || anyHidden) return <div />;
                    return (
                      <GeminiDrawingCoach
                        words={mashupEntries.map((e) => e.word)}
                        wordEntries={mashupEntries}
                        ages={effectiveArtists.map((a) => a.age)}
                        buttonLabel="Conseils dessin pour ces mots (Gemini)"
                      />
                    );
                  })()}

                  <button
                    type="button"
                    disabled={isGeneratingMashup}
                    onClick={handleGenerateFromWords}
                    className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-bold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
                  >
                    {isGeneratingMashup ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Gemini invente 3 histoires…</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>Créer 3 scénarios mashup (Gemini)</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* TAB: GEMINI AI IDEAS */}
            {ideaTab === 'ai' && (
              <div className="animate-card-pop bg-white border border-zinc-200 rounded-2xl p-4 sm:p-6 space-y-3.5">
                <div>
                  <h3 className="font-display font-bold text-lg text-zinc-950">
                    Inventer 3 idées sur-mesure avec Gemini
                  </h3>
                  <p className="text-xs text-zinc-500">
                    Écrivez un thème, un héros ou un délire du moment (optionnel) pour créer 3 idées inédites.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={aiThemeHint}
                    onChange={(e) => {
                      setAiThemeHint(e.target.value);
                      if (aiError) setAiError('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void handleGenerateAiIdeas();
                    }}
                    placeholder="Ex. : Naruto, battle d’auras, dinosaures en skate, MrBeast…"
                    maxLength={120}
                    className="flex-1 px-4 py-3 min-h-[46px] text-base sm:text-sm bg-zinc-50 border border-zinc-200 rounded-xl text-zinc-900 placeholder:text-zinc-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                  <button
                    type="button"
                    onClick={() => void handleGenerateAiIdeas()}
                    disabled={isGeneratingAi}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] text-sm font-bold text-white bg-zinc-950 hover:bg-zinc-800 disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isGeneratingAi ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Création…</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>Générer 3 idées</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAiThemeHint('');
                      setAiError('');
                      setAiSuccessNote('');
                      onNewDraw();
                    }}
                    disabled={isGeneratingAi}
                    title="Effacer le thème et réinitialiser le tirage"
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-3 min-h-[46px] text-xs font-bold text-zinc-700 bg-zinc-100 hover:bg-zinc-200 disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Réinitialiser</span>
                  </button>
                </div>

                {aiError && <p className="text-xs font-medium text-red-600">{aiError}</p>}
                {aiSuccessNote && !aiError && (
                  <p className="text-xs font-semibold text-blue-700">{aiSuccessNote}</p>
                )}

                {/* Novel elements suggested by Gemini that are NOT yet in the 16-category word bank */}
                {aiSuggestedItems.length > 0 && (
                  <div className="pt-3 border-t border-zinc-100 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold text-zinc-800">
                        {novelAiWords.length > 0
                          ? `Nouveaux éléments proposés par Gemini (${novelAiWords.length} absent${novelAiWords.length > 1 ? 's' : ''} de votre base)`
                          : 'Tous les éléments proposés par Gemini sont déjà dans votre base !'}
                      </p>

                      {novelAiWords.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            onAddMultipleCustomWords(
                              novelAiWords.map(({ word, category }) => ({ word, category }))
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Tout ajouter ({novelAiWords.length})
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {aiSuggestedItems.map((item) => (
                        <button
                          key={`${item.category}-${item.word}`}
                          type="button"
                          disabled={item.alreadyInSameCategory}
                          onClick={() => onAddCustomWord(item.category, item.word)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs rounded-xl border transition-colors ${
                            item.alreadyAnywhere
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 cursor-default'
                              : 'bg-zinc-50 border-zinc-300 text-zinc-900 hover:border-blue-700 hover:bg-blue-50 cursor-pointer'
                          }`}
                        >
                          {item.alreadyAnywhere ? (
                            <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                          ) : (
                            <Plus className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                          )}
                          <span className="font-bold">{item.word}</span>
                          <span className="text-[11px] text-zinc-500">
                            · {WORD_CATEGORY_LABELS[item.category]}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* DIRECT PROPOSAL HEADER WITH REROLL & RESET STRICTLY ABOVE THE PROPOSED IDEAS */}
            {(ideaTab === 'draw' ||
              ideaTab === 'ai' ||
              draw.sharedPromptChoices.length > 1) && (
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-base sm:text-lg text-zinc-950">
                    {draw.distributionMode === 'custom_per_artist' && !draw.sharedPrompt
                      ? 'Idées proposées par joueur'
                      : activeGame === 'comic_3_panels'
                        ? '3 Mini-BD proposées'
                        : ideaTab === 'duo' || ideaTab === 'words'
                          ? '3 scénarios issus de vos mots'
                          : 'Idées proposées'}
                  </h3>
                  <p className="text-xs text-zinc-500">
                    {ideaTab === 'duo' || ideaTab === 'words'
                      ? 'Cliquez sur une carte pour choisir votre scénario préféré.'
                      : 'Cliquez sur une carte pour la choisir, ou relancez un nouveau tirage.'}
                  </p>
                </div>

                {(ideaTab === 'draw' || ideaTab === 'ai') && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleBottomRerollIdeas}
                      disabled={isGeneratingAi || isGeneratingMashup}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-extrabold text-white bg-blue-700 hover:bg-blue-800 active:scale-[0.98] disabled:opacity-60 rounded-xl transition-all cursor-pointer whitespace-nowrap shadow-xs"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>
                        {ideaTab === 'ai'
                          ? '3 nouvelles idées IA'
                          : activeGame === 'comic_3_panels'
                            ? '3 nouvelles Mini-BD'
                            : 'Nouvelles propositions'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleResetCurrentDraw}
                      disabled={isGeneratingAi || isGeneratingMashup}
                      title="Réinitialiser tout le tirage (déverrouille et retire de nouvelles propositions)"
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-bold text-zinc-700 bg-white hover:bg-zinc-100 border border-zinc-300 disabled:opacity-60 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Réinitialiser le tirage</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* DISPLAYED IDEAS — 3 Choice Cards + Spotlight OR Per-Artist Custom Subjects */}
            {draw.distributionMode === 'custom_per_artist' && !draw.sharedPrompt ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {draw.assignments.map((assignment) => {
                  const artist = artists.find((a) => a.id === assignment.artistId);
                  if (!artist) return null;
                  const style = ARTIST_COLOR_STYLES[artist.color];
                  return (
                    <div
                      key={`${artist.id}-${assignment.prompt.id}`}
                      className={`animate-card-pop rounded-2xl border ${style.border} bg-white p-5 space-y-2.5`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-xs font-bold ${style.text}`}>
                          Sujet de {artist.name} ({artist.age} ans)
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onToggleLockArtistPrompt(artist.id)}
                            aria-label="Verrouiller"
                            className={`w-8 h-8 flex items-center justify-center rounded-lg cursor-pointer ${
                              assignment.lockedPrompt
                                ? 'bg-blue-700 text-white'
                                : 'text-zinc-500 hover:bg-zinc-100'
                            }`}
                          >
                            {assignment.lockedPrompt ? (
                              <Lock className="w-3.5 h-3.5" />
                            ) : (
                              <Unlock className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onRerollArtistPrompt(artist.id)}
                            aria-label="Changer l'idée"
                            className="w-8 h-8 flex items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <h3 className="font-display font-extrabold text-xl text-zinc-950 leading-snug">
                        {assignment.prompt.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-zinc-600">{assignment.prompt.spark}</p>
                    </div>
                  );
                })}
              </div>
            ) : (
              draw.sharedPrompt && (
                <div className="space-y-4">
                  {/* 3 Pickable Idea Cards */}
                  {draw.sharedPromptChoices.length > 1 && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                      {draw.sharedPromptChoices.map((choice, idx) => {
                        const isSelected = draw.sharedPrompt?.id === choice.id;
                        return (
                          <button
                            key={choice.id}
                            type="button"
                            onClick={() => onSelectSharedPrompt(choice)}
                            className={`animate-card-pop text-left rounded-2xl p-4 sm:p-5 border-2 transition-all flex flex-col justify-between gap-2.5 cursor-pointer ${
                              isSelected
                                ? 'bg-white border-blue-700 shadow-xs'
                                : 'bg-white/85 border-zinc-200 hover:border-zinc-400 hover:bg-white'
                            }`}
                          >
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span
                                  className={
                                    isSelected ? 'font-bold text-blue-700' : 'text-zinc-500'
                                  }
                                >
                                  Idée {idx + 1} · {MODE_LABELS[choice.mode].short}
                                </span>
                                {isSelected && (
                                  <span className="inline-flex items-center gap-1 font-bold text-blue-700">
                                    <Check className="w-3.5 h-3.5" />
                                    Choisie
                                  </span>
                                )}
                              </div>
                              <h3 className="font-display font-bold text-base sm:text-lg text-zinc-950 leading-snug">
                                {choice.title}
                              </h3>
                            </div>
                            <p className="text-xs text-zinc-600 leading-relaxed line-clamp-2">
                              {choice.spark}
                            </p>
                            {(choice.geminiTips || loadedTipsByPromptId[choice.id]) && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700">
                                <Sparkles className="w-3 h-3" />
                                Conseils Gemini inclus
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Selected Subject Detail Card */}
                  <div
                    key={draw.sharedPrompt.id}
                    className="animate-card-pop bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs text-zinc-500 flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-blue-700">Sujet sélectionné</span>
                        <span aria-hidden="true">·</span>
                        <span>{MODE_LABELS[draw.sharedPrompt.mode].label}</span>
                        <span aria-hidden="true">·</span>
                        <span>{agesSummary}</span>
                      </p>

                      <div className="flex flex-wrap items-center gap-2">
                        {draw.sharedPrompt.isAiGenerated && (() => {
                          const alreadySaved = isPromptTitleInBase(
                            draw.sharedPrompt.title,
                            customPrompts,
                            comicTitles
                          );
                          return (
                            <button
                              type="button"
                              disabled={alreadySaved}
                              onClick={() => onSaveCustomPrompt(draw.sharedPrompt!)}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-bold rounded-lg border transition-colors ${
                                alreadySaved
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200 cursor-default'
                                  : 'bg-emerald-700 hover:bg-emerald-800 text-white border-emerald-700 cursor-pointer'
                              }`}
                            >
                              {alreadySaved ? (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Idée en base</span>
                                </>
                              ) : (
                                <>
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>Ajouter l’idée à la base</span>
                                </>
                              )}
                            </button>
                          );
                        })()}

                        <button
                          type="button"
                          onClick={handleBottomRerollIdeas}
                          disabled={isGeneratingAi || isGeneratingMashup}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Autre proposition</span>
                        </button>

                        <button
                          type="button"
                          onClick={onToggleLockSharedPrompt}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                            draw.lockedSharedPrompt
                              ? 'bg-blue-700 text-white border-blue-700'
                              : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
                          }`}
                        >
                          {draw.lockedSharedPrompt ? (
                            <Lock className="w-3.5 h-3.5" />
                          ) : (
                            <Unlock className="w-3.5 h-3.5" />
                          )}
                          {draw.lockedSharedPrompt ? 'Gardée' : 'Garder'}
                        </button>

                        <button
                          type="button"
                          onClick={onRollGraphicStyle}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                            draw.graphicStyle
                              ? 'bg-violet-50 text-violet-800 border-violet-300 hover:bg-violet-100'
                              : 'bg-zinc-100 text-zinc-700 border-transparent hover:bg-zinc-200'
                          }`}
                        >
                          <Palette className="w-3.5 h-3.5 text-violet-700" />
                          <span>
                            {draw.graphicStyle ? 'Changer de style' : 'Style graphique (1 clic)'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowSquiggle((v) => !v)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-semibold text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors cursor-pointer"
                        >
                          <Wand2 className="w-3.5 h-3.5 text-blue-700" />
                          <span>{showSquiggle ? 'Masquer gribouillis' : 'Forme de départ'}</span>
                        </button>
                      </div>
                    </div>

                    <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-zinc-950 leading-tight">
                      {draw.sharedPrompt.title}
                    </h2>

                    {draw.sharedPrompt.comicPanels && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {draw.sharedPrompt.comicPanels.map((panelText, pIdx) => (
                          <div
                            key={pIdx}
                            className="rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 space-y-1"
                          >
                            <p className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                              <BookOpen className="w-3.5 h-3.5" />
                              <span>Case {pIdx + 1}</span>
                            </p>
                            <p className="text-sm text-zinc-800 leading-relaxed">
                              {panelText.replace(/^Case\s*\d+\s*:\s*/i, '')}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-zinc-100 text-sm">
                      <div>
                        <span className="text-xs font-semibold text-zinc-500 block mb-0.5">
                          Piste pour démarrer
                        </span>
                        <p className="text-zinc-700 leading-relaxed">{draw.sharedPrompt.spark}</p>
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-red-600 block mb-0.5">
                          Esprit Carnage
                        </span>
                        <p className="text-zinc-700 leading-relaxed">
                          {draw.sharedPrompt.carnageTip}
                        </p>
                      </div>
                    </div>

                    {draw.graphicStyle && (
                      <div className="animate-card-pop rounded-xl border border-violet-200 bg-violet-50/70 p-3.5 flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-0.5 min-w-0 flex-1">
                          <p className="text-xs font-bold text-violet-800 flex items-center gap-1.5">
                            <Palette className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              Style graphique · {draw.graphicStyle.badge} :{' '}
                              <strong className="text-zinc-950">{draw.graphicStyle.title}</strong>
                            </span>
                          </p>
                          <p className="text-xs text-zinc-700 leading-relaxed">
                            {draw.graphicStyle.instruction}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={onRollGraphicStyle}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold text-violet-800 bg-white border border-violet-200 hover:bg-violet-50 rounded-lg cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3" />
                            Autre
                          </button>
                          <button
                            type="button"
                            onClick={onClearGraphicStyle}
                            aria-label="Retirer le style graphique"
                            className="p-1.5 text-zinc-400 hover:text-zinc-800 bg-white border border-zinc-200 rounded-lg cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Gemini Mashup Improver Bar on every mashup / multi-word / détournement subject */}
                    {(draw.sharedPrompt.isMashup ||
                      draw.sharedPrompt.mode === 'detournement' ||
                      (draw.sharedPrompt.twoWords && draw.sharedPrompt.twoWords.length > 0)) && (
                      <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                            <span>Améliorer ce mashup avec Gemini ?</span>
                          </p>
                          <span className="text-[11px] text-blue-700">
                            Transforme en 3 histoires encore plus drôles & cohérentes
                          </span>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={mashupImproveHint}
                            onChange={(e) => setMashupImproveHint(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleImproveSelectedPromptWithGemini();
                            }}
                            placeholder="Idée en plus ? (optionnel : plus épique, façon manga, avec un chat…)"
                            maxLength={120}
                            className="flex-1 px-3 py-2 min-h-[40px] text-base sm:text-xs bg-white border border-blue-200 rounded-xl text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-700"
                          />
                          <button
                            type="button"
                            disabled={isGeneratingMashup}
                            onClick={handleImproveSelectedPromptWithGemini}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {isGeneratingMashup ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>Gemini améliore…</span>
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>Améliorer ce mashup (Gemini)</span>
                              </>
                            )}
                          </button>
                        </div>

                        {mashupStatusNote && (
                          <p className="text-xs font-semibold text-blue-800">{mashupStatusNote}</p>
                        )}
                      </div>
                    )}

                    <div className="pt-1">
                      <GeminiDrawingCoach
                        key={`coach-${draw.sharedPrompt.id}`}
                        words={draw.sharedPrompt.twoWords}
                        wordEntries={draw.sharedPrompt.wordEntries}
                        subjectTitle={draw.sharedPrompt.title}
                        ages={effectiveArtists.map((a) => a.age)}
                        artistName={isSoloMode && soloArtist ? soloArtist.name : undefined}
                        themeLabel={MODE_LABELS[settings.mode].label}
                        graphicStyleTitle={draw.graphicStyle?.title}
                        challengeTitles={getSelectedChallengesForAssignment(
                          draw,
                          isSoloMode && soloArtist
                            ? draw.assignments.find((a) => a.artistId === soloArtist.id)
                            : draw.assignments[0]
                        ).map((c) => c.title)}
                        initialTips={
                          loadedTipsByPromptId[draw.sharedPrompt.id] ??
                          draw.sharedPrompt.geminiTips ??
                          null
                        }
                        onTipsLoaded={(tips) =>
                          setLoadedTipsByPromptId((prev) => ({
                            ...prev,
                            [draw.sharedPrompt!.id]: tips,
                          }))
                        }
                        buttonLabel="Plus de conseils Gemini (étapes, poses & détails)"
                        compact
                      />
                    </div>

                    {showSquiggle && (
                      <div className="pt-2">
                        <SquiggleStarter
                          seed={draw.squiggleSeed}
                          onRegenerate={onRegenerateSquiggle}
                        />
                      </div>
                    )}
                  </div>

                  {/* Reference Images Board (Pinterest / Google / URL / Uploaded Image + Switcher) */}
                  <ReferenceImagesPanel
                    references={draftReferenceImages}
                    onChange={onChangeDraftReferenceImages}
                    suggestedTerms={
                      draw.sharedPrompt.twoWords && draw.sharedPrompt.twoWords.length > 0
                        ? draw.sharedPrompt.twoWords
                        : [draw.sharedPrompt.title]
                    }
                    subjectTitle={draw.sharedPrompt.title}
                    driveToken={driveToken}
                    refOwnerArtistName={
                      isSoloMode && soloArtist ? soloArtist.name : refOwnerArtistName
                    }
                    compact
                  />
                </div>
              )
            )}

            {/* ACTION BAR BELOW THE IDEAS: "VALIDER" + "VOIR LES DÉFIS" */}
            <div className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                {(() => {
                  const targetArtistId =
                    isSoloMode && soloArtist ? soloArtist.id : activeChildId ?? 'all';
                  const targetArtistName =
                    isSoloMode && soloArtist
                      ? soloArtist.name
                      : activeChildName ?? playersHeadline;
                  const targetAssignment =
                    targetArtistId !== 'all'
                      ? draw.assignments.find((a) => a.artistId === targetArtistId)
                      : draw.assignments[0];
                  const targetPrompt = draw.sharedPrompt ?? targetAssignment?.prompt ?? null;
                  const targetChallenges = getSelectedChallengesForAssignment(
                    draw,
                    targetAssignment
                  );
                  const alreadyAccepted = Boolean(
                    targetPrompt &&
                      acceptedMissions.some(
                        (m) =>
                          m.status === 'active' &&
                          m.artistId === targetArtistId &&
                          normalizeWordKey(m.prompt.title) === normalizeWordKey(targetPrompt.title)
                      )
                  );
                  if (!targetPrompt) return null;
                  return (
                    <button
                      type="button"
                      onClick={() =>
                        onAcceptMission({
                          artistId: targetArtistId,
                          artistName: targetArtistName,
                          gameType: activeGame,
                          prompt: targetPrompt,
                          challenges: targetChallenges,
                          drawSnapshot: draw,
                          referenceImages: draftReferenceImages,
                          geminiTips:
                            loadedTipsByPromptId[targetPrompt.id] ??
                            targetPrompt.geminiTips ??
                            null,
                          openBrief: true,
                        })
                      }
                      className={`inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[50px] text-sm font-bold rounded-xl transition-all cursor-pointer ${
                        alreadyAccepted
                          ? 'bg-emerald-600 text-white'
                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300'
                      }`}
                    >
                      {alreadyAccepted ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>Ouvrir la fiche mission</span>
                        </>
                      ) : (
                        <>
                          <BookmarkCheck className="w-4 h-4" />
                          <span>
                            {isSoloMode && soloArtist
                              ? `Valider pour ${soloArtist.name}`
                              : 'Valider & voir le résumé'}
                          </span>
                        </>
                      )}
                    </button>
                  );
                })()}

                <button
                  type="button"
                  onClick={() => goToStep('challenges')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[50px] text-sm font-bold text-white bg-blue-700 hover:bg-blue-800 active:scale-[0.99] rounded-xl transition-all cursor-pointer"
                >
                  <span>
                    {isSoloMode && soloArtist
                      ? `Choisir le défi de ${soloArtist.name}`
                      : `Voir les défis (${playersHeadline})`}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ===================================================================== */}
      {/* STEP 3: DÉFIS CÔTE À CÔTE (OWEN VS LÉONIE / 2 PAR 2) + LANCER         */}
      {/* ===================================================================== */}
      {step === 'challenges' && (
        <div className="space-y-6 animate-card-pop">
          {renderGuidedHeader()}

          {/* Chosen Subject Compact Recap */}
          <section className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-zinc-500 flex flex-wrap items-center gap-1.5">
                <span className={activeGameMeta.accentClass}>{activeGameMeta.title}</span>
                <span aria-hidden="true">·</span>
                <span>{compactSettingsLabel}</span>
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onNewDraw}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] text-xs font-bold text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Réinitialiser le tirage</span>
                </button>
                <button
                  type="button"
                  onClick={() => goToStep('ideas')}
                  className="px-2.5 py-1.5 text-xs font-bold text-blue-700 hover:text-blue-800 cursor-pointer"
                >
                  Changer l’idée
                </button>
              </div>
            </div>

            {draw.sharedPrompt ? (
              <div className="space-y-2">
                <h1 className="font-display font-extrabold text-xl sm:text-2xl text-zinc-950 leading-snug">
                  {draw.sharedPrompt.title}
                </h1>
                {draw.sharedPrompt.comicPanels && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                    {draw.sharedPrompt.comicPanels.map((panelText, idx) => (
                      <p
                        key={idx}
                        className="text-xs text-zinc-700 bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2"
                      >
                        <span className="font-bold text-emerald-700">Case {idx + 1} · </span>
                        {panelText.replace(/^Case\s*\d+\s*:\s*/i, '')}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <h1 className="font-display font-extrabold text-xl sm:text-2xl text-zinc-950">
                Tirage individuel : chacun son sujet & ses défis !
              </h1>
            )}

            {/* 1-Click Graphic Style Card inside Step 3 Recap */}
            <div className="pt-2 border-t border-zinc-100">
              {draw.graphicStyle ? (
                <div className="rounded-xl border border-violet-200 bg-violet-50/70 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="space-y-0.5 min-w-0 flex-1">
                    <p className="text-xs font-bold text-violet-800 flex items-center gap-1.5">
                      <Palette className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Style graphique : <strong className="text-zinc-950">{draw.graphicStyle.title}</strong>
                      </span>
                    </p>
                    <p className="text-xs text-zinc-700">{draw.graphicStyle.instruction}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={onRollGraphicStyle}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-violet-800 bg-white border border-violet-200 hover:bg-violet-50 rounded-lg cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Autre style
                    </button>
                    <button
                      type="button"
                      onClick={onClearGraphicStyle}
                      aria-label="Retirer le style graphique"
                      className="p-1.5 text-zinc-400 hover:text-zinc-800 bg-white border border-zinc-200 rounded-lg cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onRollGraphicStyle}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold text-violet-800 bg-violet-50 hover:bg-violet-100 border border-violet-200 rounded-xl transition-colors cursor-pointer"
                >
                  <Palette className="w-3.5 h-3.5" />
                  <span>Ajouter un style graphique en 1 clic (Carte Pokémon, Manga, Pixel Art…)</span>
                </button>
              )}
            </div>
          </section>

          {/* SOLO OR MULTI CHALLENGES SECTION */}
          <section
            aria-label={isSoloMode ? 'Défis du joueur' : 'Défis en duel côte à côte'}
            className="space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-extrabold text-xl sm:text-2xl text-zinc-950">
                  {isSoloMode && soloArtist
                    ? `Défi(s) de ${soloArtist.name} (${soloArtist.age} ans)`
                    : `Les défis : ${playersHeadline}`}
                </h2>
                <p className="text-xs text-zinc-500">
                  3 défis proposés (Cool · Pimenté · Carnage) — clique sur 1 ou 2 défis à garder avant de valider ou lancer le chrono !
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onRerollAllChallenges}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-extrabold text-white bg-blue-700 hover:bg-blue-800 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Nouveau tirage défis</span>
                </button>
                <button
                  type="button"
                  onClick={() => openChallengeBank('browse')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-bold text-zinc-800 bg-white hover:bg-zinc-100 border border-zinc-200 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Flame className="w-3.5 h-3.5 text-amber-600" />
                  <span>Voir / ajouter ({liveTotalChallengeCount})</span>
                </button>
                <button
                  type="button"
                  onClick={() => openChallengeBank('gemini')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Proposer avec Gemini</span>
                </button>
              </div>
            </div>

            <VersusChallengesGrid
              artists={artists}
              draw={draw}
              onToggleSelectSharedChallenge={onToggleSelectSharedChallenge}
              onToggleLockSharedChallenge={onToggleLockSharedChallenge}
              onRerollSharedChallenge={onRerollSharedChallenge}
              onToggleLockArtistPrompt={onToggleLockArtistPrompt}
              onRerollArtistPrompt={onRerollArtistPrompt}
              onToggleSelectArtistChallenge={onToggleSelectArtistChallenge}
              onToggleLockArtistChallenge={onToggleLockArtistChallenge}
              onRerollArtistChallenge={onRerollArtistChallenge}
              onRerollAllChallenges={onRerollAllChallenges}
              onAcceptArtistMission={(artist, prompt, challenges) =>
                onAcceptMission({
                  artistId: artist.id,
                  artistName: artist.name,
                  gameType: activeGame,
                  prompt,
                  challenges,
                  drawSnapshot: draw,
                  referenceImages: draftReferenceImages,
                  geminiTips:
                    loadedTipsByPromptId[prompt.id] ?? prompt.geminiTips ?? null,
                  openBrief: true,
                })
              }
              isArtistMissionAccepted={(artistId, promptTitle) =>
                acceptedMissions.some(
                  (m) =>
                    m.status === 'active' &&
                    m.artistId === artistId &&
                    normalizeWordKey(m.prompt.title) === normalizeWordKey(promptTitle)
                )
              }
            />
          </section>

          {/* Reference Images Panel in Step 3 */}
          <ReferenceImagesPanel
            references={draftReferenceImages}
            onChange={onChangeDraftReferenceImages}
            suggestedTerms={
              draw.sharedPrompt?.twoWords && draw.sharedPrompt.twoWords.length > 0
                ? draw.sharedPrompt.twoWords
                : draw.sharedPrompt?.title
                  ? [draw.sharedPrompt.title]
                  : []
            }
            subjectTitle={draw.sharedPrompt?.title ?? ''}
            driveToken={driveToken}
            refOwnerArtistName={isSoloMode && soloArtist ? soloArtist.name : refOwnerArtistName}
            compact
          />

          {/* Final Validate (Save to Firestore + Open Expected Brief + Gemini Advice) & Launch Action Bar */}
          <section className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-3.5 min-h-[50px] text-sm font-semibold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded-xl transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4 text-blue-700" />
              <span>Réglages ({compactSettingsLabel})</span>
            </button>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              {(() => {
                const saveArtistId = isSoloMode && soloArtist ? soloArtist.id : 'all';
                const saveArtistName =
                  isSoloMode && soloArtist ? soloArtist.name : playersHeadline;
                const soloAssign = soloArtist
                  ? draw.assignments.find((a) => a.artistId === soloArtist.id)
                  : null;
                const missionPrompt =
                  draw.sharedPrompt ?? soloAssign?.prompt ?? draw.assignments[0]?.prompt ?? null;
                const missionChallenges =
                  isSoloMode && soloAssign
                    ? getSelectedChallengesForAssignment(draw, soloAssign)
                    : draw.distributionMode === 'shared_identical'
                      ? getSelectedChallengesForAssignment(draw, draw.assignments[0])
                      : draw.assignments
                          .flatMap((a) => getSelectedChallengesForAssignment(draw, a))
                          .slice(0, 6);

                if (!missionPrompt) return null;
                return (
                  <button
                    type="button"
                    onClick={() =>
                      onAcceptMission({
                        artistId: saveArtistId,
                        artistName: saveArtistName,
                        gameType: activeGame,
                        prompt: missionPrompt,
                        challenges: missionChallenges,
                        drawSnapshot: draw,
                        referenceImages: draftReferenceImages,
                        geminiTips:
                          loadedTipsByPromptId[missionPrompt.id] ??
                          missionPrompt.geminiTips ??
                          null,
                        openBrief: true,
                      })
                    }
                    className="inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[52px] text-sm font-extrabold rounded-xl transition-all cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                  >
                    <BookmarkCheck className="w-4 h-4 shrink-0" />
                    <span>
                      {isSoloMode && soloArtist
                        ? `Valider la mission de ${soloArtist.name} (${firestoreConnected ? 'Base' : 'Carnet'} + Conseils Gemini)`
                        : `Valider & enregistrer (${firestoreConnected ? 'Base' : 'Carnet'} + Conseils Gemini)`}
                    </span>
                  </button>
                );
              })()}

              <button
                type="button"
                onClick={() => {
                  const saveArtistId = isSoloMode && soloArtist ? soloArtist.id : 'all';
                  const saveArtistName =
                    isSoloMode && soloArtist ? soloArtist.name : playersHeadline;
                  const soloAssign = soloArtist
                    ? draw.assignments.find((a) => a.artistId === soloArtist.id)
                    : null;
                  const missionPrompt =
                    draw.sharedPrompt ?? soloAssign?.prompt ?? draw.assignments[0]?.prompt ?? null;
                  const missionChallenges =
                    isSoloMode && soloAssign
                      ? getSelectedChallengesForAssignment(draw, soloAssign)
                      : draw.distributionMode === 'shared_identical'
                        ? getSelectedChallengesForAssignment(draw, draw.assignments[0])
                        : draw.assignments
                            .flatMap((a) => getSelectedChallengesForAssignment(draw, a))
                            .slice(0, 6);

                  if (missionPrompt) {
                    onAcceptMission({
                      artistId: saveArtistId,
                      artistName: saveArtistName,
                      gameType: activeGame,
                      prompt: missionPrompt,
                      challenges: missionChallenges,
                      drawSnapshot: draw,
                      referenceImages: draftReferenceImages,
                      geminiTips:
                        loadedTipsByPromptId[missionPrompt.id] ??
                        missionPrompt.geminiTips ??
                        null,
                      openBrief: false,
                    });
                  }
                  onStartContest();
                }}
                className={`inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[52px] text-sm sm:text-base font-extrabold text-white active:scale-[0.99] rounded-xl transition-all cursor-pointer ${
                  activeGame === 'rotating_sheet'
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-blue-700 hover:bg-blue-800'
                }`}
              >
                <Play className="w-5 h-5" />
                <span>
                  {activeGame === 'rotating_sheet'
                    ? `Lancer la Feuille Tournante (${Math.max(1, Math.round((rotatingIntervalSec * rotatingPasses) / 60))} min)`
                    : `Lancer le chrono (${settings.defaultDurationMinutes} min)`}
                </span>
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Slide-over Settings Drawer */}
      <RoundSettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        artists={artists}
        settings={settings}
        onUpdateSettings={onUpdateSettings}
        onToggleArtistActive={onToggleArtistActive}
        onUpdateArtist={onUpdateArtist}
        onGoToArtists={onGoToArtists}
      />

      {/* Word Bank Explorer & Custom Word Adder / Picker */}
      <WordBankExplorerModal
        open={wordBankOpen}
        onClose={() => {
          setWordBankOpen(false);
          setWordBankPickerTarget(null);
        }}
        initialCategory={wordBankCategory}
        customWords={customWords}
        customPrompts={customPrompts}
        catalogRevision={catalogRevision}
        firestoreConnected={firestoreConnected}
        fullCatalogSynced={fullCatalogSynced}
        catalogMigrating={catalogMigrating}
        onSeedFullCatalog={onSeedFullCatalog}
        onAddCustomWord={onAddCustomWord}
        onRemoveCustomWord={onRemoveCustomWord}
        onRemoveCustomPrompt={onRemoveCustomPrompt}
        selectionLabel={wordBankPickerTarget?.label}
        onSelectWord={wordBankPickerTarget ? handleSelectWordFromExplorer : undefined}
      />

      {/* Challenge Bank Explorer, Custom Challenge Adder & Gemini Proposer */}
      <ChallengeBankExplorerModal
        open={challengeBankOpen}
        onClose={() => setChallengeBankOpen(false)}
        initialTab={challengeBankTab}
        ages={artists.filter((a) => a.active).map((a) => a.age)}
        customChallenges={customChallenges}
        catalogRevision={catalogRevision}
        firestoreConnected={firestoreConnected}
        fullCatalogSynced={fullCatalogSynced}
        catalogMigrating={catalogMigrating}
        onSeedFullCatalog={onSeedFullCatalog}
        onAddCustomChallenge={onAddCustomChallenge}
        onAddMultipleCustomChallenges={onAddMultipleCustomChallenges}
        onRemoveCustomChallenge={onRemoveCustomChallenge}
      />
    </div>
  );
};
