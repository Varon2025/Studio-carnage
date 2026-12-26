import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  BookMarked,
  BookOpen,
  Check,
  Dices,
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  Lock,
  Play,
  Plus,
  RefreshCw,
  Repeat,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Unlock,
  Users,
  Wand2,
} from 'lucide-react';
import {
  AcceptedMission,
  ActiveDraw,
  Artist,
  CarnageMode,
  ChallengeCard,
  CustomWordBank,
  DrawingPrompt,
  GameModeType,
  GeneratorSettings,
  SuggestedWordItem,
  WordBankCategory,
  WordCategory,
} from '../types';
import {
  ARTIST_COLOR_STYLES,
  CATEGORY_COUNT,
  createMultiWordPrompt,
  DUO_CATEGORY_PRESETS,
  findWordMatchesAcrossBank,
  generateWordMashupChoices,
  getMergedTotalWordCount,
  INTENSITY_LABELS,
  isPromptTitleInBase,
  MODE_LABELS,
  normalizeWordKey,
  pickRandomSeedWord,
  pickWordByCategory,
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
import { AcceptedMissionsBoard } from './AcceptedMissionsBoard';
import { PWAInstallButton } from './PWAInstallButton';
import { GeminiDrawingCoach } from './GeminiDrawingCoach';

interface GeneratorViewProps {
  artists: Artist[];
  settings: GeneratorSettings;
  draw: ActiveDraw;
  customWords: CustomWordBank;
  customPrompts: DrawingPrompt[];
  acceptedMissions: AcceptedMission[];
  activeChildId?: string | null;
  activeChildName?: string | null;
  onAcceptMission: (payload: {
    artistId: string | 'all';
    artistName: string;
    gameType: GameModeType;
    prompt: DrawingPrompt;
    challenges: ChallengeCard[];
    drawSnapshot: ActiveDraw;
  }) => void;
  onResumeMission: (mission: AcceptedMission) => void;
  onUploadDrawingForMission: (mission: AcceptedMission) => void;
  onToggleMissionCompleted: (missionId: string) => void;
  onDeleteMission: (missionId: string) => void;
  onAddCustomWord: (category: WordBankCategory, word: string) => void;
  onAddMultipleCustomWords: (items: SuggestedWordItem[]) => void;
  onRemoveCustomWord: (category: WordBankCategory, word: string) => void;
  onSaveCustomPrompt: (prompt: DrawingPrompt) => void;
  onRemoveCustomPrompt: (promptId: string) => void;
  onUpdateSettings: (patch: Partial<GeneratorSettings>) => void;
  onToggleArtistActive: (artistId: string) => void;
  onUpdateArtist: (id: string, patch: Partial<Artist>) => void;
  onNewDraw: () => void;
  onSelectSharedPrompt: (prompt: DrawingPrompt) => void;
  onApplyWordMashupChoices: (choices: DrawingPrompt[]) => void;
  onToggleLockSharedPrompt: () => void;
  onRerollSharedPrompt: () => void;
  onToggleLockSharedChallenge: (challengeId: string) => void;
  onRerollSharedChallenge: (challengeIndex: number) => void;
  onToggleLockArtistPrompt: (artistId: string) => void;
  onRerollArtistPrompt: (artistId: string) => void;
  onToggleLockArtistChallenge: (artistId: string, challengeId: string) => void;
  onRerollArtistChallenge: (artistId: string, challengeIndex: number) => void;
  onRerollAllChallenges: () => void;
  onRegenerateSquiggle: () => void;
  onStartContest: () => void;
  onGoToArtists: () => void;
  onSelectModeAndDraw: (mode: CarnageMode) => void;
  onQuickSaveDrawing: () => void;
  onOpenFamilyGames: () => void;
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
  acceptedMissions,
  activeChildId = null,
  activeChildName = null,
  onAcceptMission,
  onResumeMission,
  onUploadDrawingForMission,
  onToggleMissionCompleted,
  onDeleteMission,
  onAddCustomWord,
  onAddMultipleCustomWords,
  onRemoveCustomWord,
  onSaveCustomPrompt,
  onRemoveCustomPrompt,
  onUpdateSettings,
  onToggleArtistActive,
  onUpdateArtist,
  onNewDraw,
  onSelectSharedPrompt,
  onApplyWordMashupChoices,
  onToggleLockSharedPrompt,
  onRerollSharedPrompt,
  onToggleLockSharedChallenge,
  onRerollSharedChallenge,
  onToggleLockArtistPrompt,
  onRerollArtistPrompt,
  onToggleLockArtistChallenge,
  onRerollArtistChallenge,
  onRerollAllChallenges,
  onRegenerateSquiggle,
  onStartContest,
  onGoToArtists,
  onSelectModeAndDraw,
  onQuickSaveDrawing,
  onOpenFamilyGames,
}) => {
  const [step, setStep] = useState<WizardStep>('home');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [wordBankOpen, setWordBankOpen] = useState(false);
  const [wordBankCategory, setWordBankCategory] = useState<WordCategory>('tendances');

  const liveTotalWordCount = getMergedTotalWordCount(customWords);
  const comicTitles = COMIC_3_PANEL_PROMPTS.map((p) => p.title);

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

  const openWordBank = (category: WordCategory = 'tendances') => {
    setWordBankCategory(category);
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
  const [hiddenWords, setHiddenWords] = useState<Record<string, boolean>>({});
  const [wordMashupError, setWordMashupError] = useState('');

  // Gemini AI custom idea generator
  const [aiThemeHint, setAiThemeHint] = useState('');
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiSuccessNote, setAiSuccessNote] = useState('');

  const activeArtists = artists.filter((a) => a.active);
  const effectiveArtists = activeArtists.length > 0 ? activeArtists : artists.slice(0, 1);
  const activeGame: GameModeType = settings.gameType ?? 'classic';
  const activeGameMeta =
    GAME_MODE_CARDS.find((g) => g.id === activeGame) ?? GAME_MODE_CARDS[0];
  const rotatingIntervalSec = settings.rotatingIntervalSec ?? 90;
  const rotatingPasses = settings.rotatingPasses ?? 4;

  const playersHeadline =
    effectiveArtists.length === 2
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

  // --- Express 2-4 Words handlers ---
  const applyExpressWords = (wordsAll: string[], count: 2 | 3 | 4 = expressWordCount) => {
    setDuoWords(wordsAll);
    const activeSlice = wordsAll.slice(0, count);
    const ages = effectiveArtists.map((a) => a.age);
    const multiPrompt = createMultiWordPrompt(activeSlice, ages);
    onApplyWordMashupChoices([multiPrompt]);
  };

  const handleDrawExpressWords = (
    cats: WordCategory[] = duoCategories,
    count: 2 | 3 | 4 = expressWordCount,
    locks: boolean[] = duoLocks
  ) => {
    const nextWords = [...duoWords];
    const used: string[] = [];
    for (let i = 0; i < count; i++) {
      if (locks[i] && nextWords[i]) used.push(nextWords[i]);
    }
    for (let i = 0; i < count; i++) {
      if (!locks[i]) {
        const picked = pickWordByCategory(
          cats[i] ?? 'all',
          [...used, nextWords[i] ?? ''],
          customWords
        );
        nextWords[i] = picked;
        used.push(picked);
      }
    }
    applyExpressWords(nextWords, count);
  };

  const handleChangeExpressCount = (nextCount: 2 | 3 | 4) => {
    setExpressWordCount(nextCount);
    const nextWords = [...duoWords];
    const used = nextWords.slice(0, expressWordCount);
    for (let i = expressWordCount; i < nextCount; i++) {
      const picked = pickWordByCategory(duoCategories[i] ?? 'all', used, customWords);
      nextWords[i] = picked;
      used.push(picked);
    }
    applyExpressWords(nextWords, nextCount);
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
    const replacement = pickWordByCategory(cat, others, customWords);
    const nextWords = [...duoWords];
    nextWords[index] = replacement;
    applyExpressWords(nextWords, expressWordCount);
  };

  const handleRerollSingleDuoWord = (index: number) => {
    const current = duoWords[index];
    const others = duoWords.slice(0, expressWordCount).filter((_, i) => i !== index);
    const replacement = pickWordByCategory(
      duoCategories[index] ?? 'all',
      [current, ...others],
      customWords
    );
    const nextWords = [...duoWords];
    nextWords[index] = replacement;
    applyExpressWords(nextWords, expressWordCount);
  };

  const handleMashupFromExpressWords = () => {
    const activeWords = duoWords.slice(0, expressWordCount).filter(Boolean);
    if (activeWords.length === 0) return;
    const ages = effectiveArtists.map((a) => a.age);
    const choices = generateWordMashupChoices(activeWords, ages);
    onApplyWordMashupChoices(choices);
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

  const handleGenerateFromWords = () => {
    const words = mashupSlots.map((slot) => (artistWords[slot.id] ?? '').trim()).filter(Boolean);
    if (words.length === 0) {
      setWordMashupError('Écrivez au moins un mot (ou cliquez sur le dé pour en piocher un) !');
      return;
    }
    setWordMashupError('');
    setHiddenWords({});
    const ages = effectiveArtists.map((a) => a.age);
    const choices = generateWordMashupChoices(words, ages);
    onApplyWordMashupChoices(choices);
  };

  const handleFillRandomWord = (slotId: string) => {
    const existing = Object.values(artistWords);
    const word = pickRandomSeedWord(existing);
    setArtistWords((prev) => ({ ...prev, [slotId]: word }));
    setWordMashupError('');
  };

  const handleFillAllRandomWords = () => {
    const next: Record<string, string> = { ...artistWords };
    const used: string[] = [];
    mashupSlots.forEach((slot) => {
      const w = pickRandomSeedWord(used);
      next[slot.id] = w;
      used.push(w);
    });
    setArtistWords(next);
    setWordMashupError('');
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

  // --- Below-ideas single "Nouveau tirage" action ---
  const handleBottomRerollIdeas = () => {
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

  const handleOpenDuoTab = () => {
    setIdeaTab('duo');
    if (!draw.sharedPrompt?.twoWords) {
      handleDrawExpressWords(duoCategories, expressWordCount, [false, false, false, false]);
    }
  };

  // Reusable Guided Top Bar for Steps 1, 2, 3
  const renderGuidedHeader = () => {
    const stepsList: { id: Exclude<WizardStep, 'home'>; num: string; label: string }[] = [
      { id: 'game', num: '1', label: 'Jeu' },
      { id: 'ideas', num: '2', label: 'Ambiance & Idées' },
      { id: 'challenges', num: '3', label: 'Défis VS' },
    ];
    const currentIndex = stepsList.findIndex((s) => s.id === step);

    return (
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

          {/* Three Big Illustrated Main Action Cards: JOUER vs CHARGER UN DESSIN vs JEUX EN FAMILLE */}
          <section
            aria-label="Actions principales"
            className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6"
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

              <div className="p-5 sm:p-7 flex-1 flex flex-col justify-between gap-5">
                <div className="space-y-2">
                  <p className="text-xs font-bold text-blue-700 uppercase tracking-wider">
                    Parcours guidé en 3 étapes
                  </p>
                  <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-zinc-950 leading-tight">
                    Jouer & lancer un duel
                  </h2>
                  <p className="text-sm text-zinc-600 leading-relaxed">
                    Choisissez un jeu, piochez une idée délirante ou 2 à 4 mots express, puis découvrez les défis côte à côte {playersHeadline}.
                  </p>
                </div>

                <div className="inline-flex items-center justify-center gap-2 w-full py-3.5 px-5 min-h-[50px] rounded-2xl bg-blue-700 group-hover:bg-blue-800 text-white text-sm font-bold transition-colors">
                  <Dices className="w-4 h-4" />
                  <span>Commencer une partie</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            </button>

            {/* Card 2: CHARGER / RANGER UN DESSIN */}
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

              <div className="p-5 sm:p-7 flex-1 flex flex-col justify-between gap-5">
                <div className="space-y-2">
                  <p className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
                    Même hors jeu ou hors concours
                  </p>
                  <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-zinc-950 leading-tight">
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

            {/* Card 3: JEUX EN FAMILLE (TRAIT RAPIDE) */}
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

              <div className="p-5 sm:p-7 flex-1 flex flex-col justify-between gap-5">
                <div className="space-y-2">
                  <p className="text-xs font-bold text-amber-700 uppercase tracking-wider">
                    Option 3 · Multijoueur 3 à 6 joueurs
                  </p>
                  <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-zinc-950 leading-tight">
                    Jeux en famille
                  </h2>
                  <p className="text-sm text-zinc-600 leading-relaxed">
                    Lancez <strong>Trait Rapide</strong> sur smartphones (code à 4 lettres) ou sur un seul écran : 300 mots, ardoise tactile et signal STOP !
                  </p>
                </div>

                <div className="inline-flex items-center justify-center gap-2 w-full py-3.5 px-5 min-h-[50px] rounded-2xl bg-amber-500 group-hover:bg-amber-600 text-zinc-950 text-sm font-extrabold transition-colors">
                  <Users className="w-4 h-4" />
                  <span>Jouer à Trait Rapide</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            </button>
          </section>

          {/* Saved Missions & Accepted Challenges Board (persisted with date) */}
          <AcceptedMissionsBoard
            missions={acceptedMissions}
            artists={artists}
            activeChildId={activeChildId}
            activeChildName={activeChildName}
            onResumeMission={(mission) => {
              onResumeMission(mission);
              goToStep('challenges');
            }}
            onUploadDrawingForMission={onUploadDrawingForMission}
            onToggleMissionCompleted={onToggleMissionCompleted}
            onDeleteMission={onDeleteMission}
          />

          {/* Direct 1-Tap Shortcut to the 4 Games */}
          <section aria-label="Accès rapide aux jeux" className="space-y-3 pt-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display font-bold text-lg text-zinc-900">
                Ou sautez directement dans un jeu
              </h3>
              <span className="text-xs text-zinc-500">1 clic pour passer direct aux idées</span>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {GAME_MODE_CARDS.map((card) => (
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
            title="Étape 1 · Choisissez votre jeu"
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
                onClick={() => setIdeaTab('draw')}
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
                      onClick={() => openWordBank(duoCategories[0] ?? 'all')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <BookMarked className="w-3.5 h-3.5" />
                      <span>Voir / ajouter des mots</span>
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
                          <span className="text-[11px] font-mono text-zinc-400 block">
                            Mot {idx + 1}
                          </span>
                          <p className="font-display font-extrabold text-2xl sm:text-3xl text-zinc-950 tracking-tight break-words">
                            {duoWords[idx]}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => openWordBank(duoCategories[idx] ?? 'all')}
                          title={`Voir et enrichir la catégorie ${WORD_CATEGORY_LABELS[duoCategories[idx] ?? 'all']}`}
                          className="inline-flex items-center gap-1 px-2 py-1.5 text-[11px] font-semibold text-zinc-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors shrink-0 cursor-pointer"
                        >
                          <BookMarked className="w-3.5 h-3.5" />
                          <span>Liste</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <GeminiDrawingCoach
                    words={duoWords.slice(0, expressWordCount).filter(Boolean)}
                    ages={effectiveArtists.map((a) => a.age)}
                    buttonLabel="Besoin d’un coup de pouce ? (Conseils Gemini)"
                  />

                  <button
                    type="button"
                    onClick={handleMashupFromExpressWords}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-xl transition-colors cursor-pointer"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    Transformer ces mots en 3 scénarios mashup
                  </button>
                </div>
              </div>
            )}

            {/* TAB: 1 WORD EACH (SECRET MASHUP) */}
            {ideaTab === 'words' && (
              <div className="animate-card-pop bg-white border border-zinc-200 rounded-2xl p-4 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display font-bold text-lg text-zinc-950">
                      Un mot chacun ({mashupSlots.length} mots) → 3 idées Carnage
                    </h3>
                    <p className="text-xs text-zinc-500">
                      Utilisez l’œil pour cacher votre mot secret avant de mélanger !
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
                      Remplir au hasard
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {mashupSlots.map((slot) => {
                    const isHidden = Boolean(hiddenWords[slot.id]);
                    return (
                      <div
                        key={slot.id}
                        className="bg-zinc-50 border border-zinc-200 rounded-xl p-3 space-y-2"
                      >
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
                              aria-label={`Mot au hasard pour ${slot.label}`}
                              className="w-8 h-8 flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200/70 transition-colors cursor-pointer"
                            >
                              <Dices className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <input
                          id={`word-${slot.id}`}
                          type={isHidden ? 'password' : 'text'}
                          value={artistWords[slot.id] ?? ''}
                          onChange={(e) => {
                            setArtistWords((prev) => ({ ...prev, [slot.id]: e.target.value }));
                            setWordMashupError('');
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleGenerateFromWords();
                          }}
                          placeholder="pizza, ninja, canard…"
                          className="w-full px-3 py-2 text-base sm:text-sm bg-white border border-zinc-300 rounded-lg text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-700"
                        />
                      </div>
                    );
                  })}
                </div>

                {wordMashupError && (
                  <p className="text-xs font-semibold text-red-600">{wordMashupError}</p>
                )}

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleGenerateFromWords}
                    className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-bold text-white bg-blue-700 hover:bg-blue-800 rounded-xl transition-colors cursor-pointer"
                  >
                    <Shuffle className="w-4 h-4" />
                    Mélanger en 3 idées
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

                    {ideaTab !== 'duo' && (
                      <div className="pt-1">
                        <GeminiDrawingCoach
                          words={draw.sharedPrompt.twoWords}
                          subjectTitle={draw.sharedPrompt.title}
                          ages={effectiveArtists.map((a) => a.age)}
                          buttonLabel="Besoin d’un coup de pouce pour dessiner ? (Gemini)"
                          compact
                        />
                      </div>
                    )}

                    {showSquiggle && (
                      <div className="pt-2">
                        <SquiggleStarter
                          seed={draw.squiggleSeed}
                          onRegenerate={onRegenerateSquiggle}
                        />
                      </div>
                    )}
                  </div>
                </div>
              )
            )}

            {/* ACTION BAR DIRECTLY BELOW THE IDEAS: "NOUVEAU TIRAGE" + "VOIR LES DÉFIS" */}
            <div className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleBottomRerollIdeas}
                disabled={isGeneratingAi}
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[50px] text-sm font-bold text-zinc-900 bg-zinc-100 hover:bg-zinc-200 active:scale-[0.99] rounded-xl transition-all cursor-pointer"
              >
                <Dices className="w-4 h-4 text-blue-700" />
                <span>
                  {ideaTab === 'duo'
                    ? `Nouveau tirage (${expressWordCount} mots)`
                    : ideaTab === 'ai'
                      ? 'Nouveau tirage IA'
                      : activeGame === 'comic_3_panels'
                        ? 'Nouveau tirage (3 BD)'
                        : 'Nouveau tirage d’idées'}
                </span>
              </button>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                {(() => {
                  const targetArtistId = activeChildId ?? 'all';
                  const targetArtistName = activeChildName ?? playersHeadline;
                  const targetAssignment = activeChildId
                    ? draw.assignments.find((a) => a.artistId === activeChildId)
                    : draw.assignments[0];
                  const targetPrompt = draw.sharedPrompt ?? targetAssignment?.prompt ?? null;
                  const targetChallenges =
                    draw.distributionMode === 'shared_identical'
                      ? draw.sharedChallenges
                      : targetAssignment?.challenges ?? draw.sharedChallenges;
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
                          <span>Mission gardée</span>
                        </>
                      ) : (
                        <>
                          <BookmarkCheck className="w-4 h-4" />
                          <span>
                            {activeChildName
                              ? `Garder pour ${activeChildName}`
                              : 'Garder cette mission'}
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
                  <span>Voir les défis ({playersHeadline})</span>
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

              <button
                type="button"
                onClick={() => goToStep('ideas')}
                className="text-xs font-bold text-blue-700 hover:text-blue-800 cursor-pointer"
              >
                Changer l’idée
              </button>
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
          </section>

          {/* OWEN VS LÉONIE SIDE-BY-SIDE (2-by-2 pairs) */}
          <section aria-label="Défis en duel côte à côte" className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display font-extrabold text-xl sm:text-2xl text-zinc-950">
                Les défis : {playersHeadline}
              </h2>
              <p className="text-xs text-zinc-500">
                Verrouillez ou changez un défi individuellement avant de lancer le chrono
              </p>
            </div>

            <VersusChallengesGrid
              artists={artists}
              draw={draw}
              onToggleLockSharedChallenge={onToggleLockSharedChallenge}
              onRerollSharedChallenge={onRerollSharedChallenge}
              onToggleLockArtistPrompt={onToggleLockArtistPrompt}
              onRerollArtistPrompt={onRerollArtistPrompt}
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

          {/* Final Launch Action Bar */}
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
                const duelPrompt = draw.sharedPrompt ?? draw.assignments[0]?.prompt ?? null;
                const duelChallenges =
                  draw.distributionMode === 'shared_identical'
                    ? draw.sharedChallenges
                    : draw.assignments.flatMap((a) => a.challenges).slice(0, 6);
                const duelSaved = Boolean(
                  duelPrompt &&
                    acceptedMissions.some(
                      (m) =>
                        m.status === 'active' &&
                        m.artistId === 'all' &&
                        normalizeWordKey(m.prompt.title) === normalizeWordKey(duelPrompt.title)
                    )
                );
                if (!duelPrompt) return null;
                return (
                  <button
                    type="button"
                    onClick={() =>
                      onAcceptMission({
                        artistId: 'all',
                        artistName: playersHeadline,
                        gameType: activeGame,
                        prompt: duelPrompt,
                        challenges: duelChallenges,
                        drawSnapshot: draw,
                      })
                    }
                    className={`inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[52px] text-sm font-bold rounded-xl transition-all cursor-pointer ${
                      duelSaved
                        ? 'bg-emerald-600 text-white'
                        : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300'
                    }`}
                  >
                    {duelSaved ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Duel gardé en mémoire</span>
                      </>
                    ) : (
                      <>
                        <BookmarkCheck className="w-4 h-4" />
                        <span>Garder ce duel pour plus tard</span>
                      </>
                    )}
                  </button>
                );
              })()}

              <button
                type="button"
                onClick={onStartContest}
                className={`inline-flex items-center justify-center gap-2 px-7 py-3.5 min-h-[52px] text-base font-extrabold text-white active:scale-[0.99] rounded-xl transition-all cursor-pointer ${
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

      {/* Word Bank Explorer & Custom Word Adder */}
      <WordBankExplorerModal
        open={wordBankOpen}
        onClose={() => setWordBankOpen(false)}
        initialCategory={wordBankCategory}
        customWords={customWords}
        customPrompts={customPrompts}
        onAddCustomWord={onAddCustomWord}
        onRemoveCustomWord={onRemoveCustomWord}
        onRemoveCustomPrompt={onRemoveCustomPrompt}
      />
    </div>
  );
};
