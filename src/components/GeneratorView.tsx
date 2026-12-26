import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  Dices,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Minus,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Repeat,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Unlock,
  Users,
  Volume2,
  VolumeX,
  Wand2,
} from 'lucide-react';
import {
  ActiveDraw,
  Artist,
  CarnageMode,
  ChallengeCard,
  DistributionMode,
  DrawingPrompt,
  GameModeType,
  GeneratorSettings,
  IntensityLevel,
  WordCategory,
} from '../types';
import {
  ARTIST_COLOR_STYLES,
  CATEGORY_COUNT,
  CATEGORY_LABELS,
  createMultiWordPrompt,
  DUO_CATEGORY_PRESETS,
  generateWordMashupChoices,
  getAgeTierMeta,
  INTENSITY_LABELS,
  MODE_LABELS,
  pickRandomSeedWord,
  pickWordByCategory,
  STUDIO_ASSETS,
  TOTAL_WORD_COUNT,
  WORD_CATEGORY_LABELS,
} from '../data/carnageData';
import { pickComicPromptsForAges } from '../data/gameModesData';
import { SquiggleStarter } from './SquiggleStarter';
import { GameModeMenu } from './GameModeMenu';
import { PWAInstallButton } from './PWAInstallButton';

interface GeneratorViewProps {
  artists: Artist[];
  settings: GeneratorSettings;
  draw: ActiveDraw;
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
  onRegenerateSquiggle: () => void;
  onStartContest: () => void;
  onGoToArtists: () => void;
  onSelectModeAndDraw: (mode: CarnageMode) => void;
}

const DISTRIBUTION_OPTIONS: { value: DistributionMode; label: string; hint: string }[] = [
  {
    value: 'shared_adapted',
    label: 'Sujet commun + Défis par âge',
    hint: 'Tout le monde dessine le même sujet, avec des défis calibrés pour chaque âge.',
  },
  {
    value: 'shared_identical',
    label: 'Même carnage pour tous',
    hint: 'Exactement le même sujet et les mêmes défis pour toute la table.',
  },
  {
    value: 'custom_per_artist',
    label: 'Chacun son tirage',
    hint: 'Un sujet et des défis 100 % sur-mesure selon l’âge de chaque artiste.',
  },
];

export const GeneratorView: React.FC<GeneratorViewProps> = ({
  artists,
  settings,
  draw,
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
  onRegenerateSquiggle,
  onStartContest,
  onGoToArtists,
  onSelectModeAndDraw,
}) => {
  const [showSquiggleManual, setShowSquiggleManual] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [editingNames, setEditingNames] = useState(false);

  // Prompt generator tabs: 3 choices | 2 to 4 random express words (with categories) | 2 to 4 custom mashup words
  const [promptTab, setPromptTab] = useState<'draw' | 'duo' | 'words'>('draw');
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
  const [mashupWordCount, setMashupWordCount] = useState<2 | 3 | 4>(2);
  const [artistWords, setArtistWords] = useState<Record<string, string>>({});
  const [hiddenWords, setHiddenWords] = useState<Record<string, boolean>>({});
  const [wordMashupError, setWordMashupError] = useState('');

  // Optional server-side Gemini AI idea generator (uses GEMINI_API_KEY on server / Vercel)
  const [aiThemeHint, setAiThemeHint] = useState('');
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiSuccessNote, setAiSuccessNote] = useState('');

  const activeArtists = artists.filter((a) => a.active);
  const effectiveArtists = activeArtists.length > 0 ? activeArtists : artists.slice(0, 1);

  const agesSummary = (() => {
    const sorted = [...effectiveArtists].map((a) => a.age).sort((a, b) => a - b);
    if (sorted.length === 0) return '10–13 ans';
    if (sorted.length === 1) return `${sorted[0]} ans`;
    if (sorted[0] === sorted[sorted.length - 1]) return `${sorted[0]} ans`;
    return `${sorted[0]} à ${sorted[sorted.length - 1]} ans`;
  })();

  const [showOptionalSquiggle, setShowOptionalSquiggle] = useState(false);

  const shouldShowSquiggle =
    showSquiggleManual ||
    Boolean(draw.sharedPrompt?.hasSquiggleStarter) ||
    draw.assignments.some((a) => a.prompt.hasSquiggleStarter);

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
    const words = mashupSlots
      .map((slot) => (artistWords[slot.id] ?? '').trim())
      .filter(Boolean);

    if (words.length === 0) {
      setWordMashupError('Écrivez au moins un mot (ou cliquez sur le dé pour en piocher un) !');
      return;
    }

    setWordMashupError('');
    // Reveal hidden words once mashed up so everyone laughs together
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
      if (locks[i] && nextWords[i]) {
        used.push(nextWords[i]);
      }
    }
    for (let i = 0; i < count; i++) {
      if (!locks[i]) {
        const picked = pickWordByCategory(cats[i] ?? 'all', [...used, nextWords[i] ?? '']);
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
      const picked = pickWordByCategory(duoCategories[i] ?? 'all', used);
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
    const replacement = pickWordByCategory(cat, others);
    const nextWords = [...duoWords];
    nextWords[index] = replacement;
    applyExpressWords(nextWords, expressWordCount);
  };

  const handleRerollSingleDuoWord = (index: number) => {
    const current = duoWords[index];
    const others = duoWords.slice(0, expressWordCount).filter((_, i) => i !== index);
    const replacement = pickWordByCategory(duoCategories[index] ?? 'all', [current, ...others]);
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

  const handleOpenDuoTab = () => {
    setPromptTab('duo');
    if (!draw.sharedPrompt?.twoWords) {
      handleDrawExpressWords(duoCategories, expressWordCount, [false, false, false, false]);
    }
  };

  const activeGame: GameModeType = settings.gameType ?? 'classic';
  const rotatingIntervalSec = settings.rotatingIntervalSec ?? 90;
  const rotatingPasses = settings.rotatingPasses ?? 4;

  const handleDrawComic3Choices = () => {
    const ages = effectiveArtists.map((a) => a.age);
    const excludeIds = draw.sharedPromptChoices.map((p) => p.id);
    const comicChoices = pickComicPromptsForAges(ages, 3, excludeIds);
    if (comicChoices.length > 0) {
      onApplyWordMashupChoices(comicChoices);
    }
  };

  const handleSelectGameMode = (game: GameModeType) => {
    setAiError('');
    setAiSuccessNote('');
    onUpdateSettings({ gameType: game });

    if (game === 'word_clash') {
      setPromptTab('duo');
      if (!draw.sharedPrompt?.twoWords) {
        handleDrawExpressWords(duoCategories, expressWordCount, [false, false, false, false]);
      }
      return;
    }

    if (game === 'comic_3_panels') {
      setPromptTab('draw');
      if (!draw.sharedPrompt?.comicPanels) {
        handleDrawComic3Choices();
      }
      return;
    }

    if (game === 'rotating_sheet') {
      setPromptTab('draw');
      if (draw.sharedPrompt?.comicPanels) {
        onRerollSharedPrompt();
      }
      return;
    }

    // classic
    setPromptTab('draw');
    if (draw.sharedPrompt?.comicPanels || draw.sharedPrompt?.twoWords) {
      onRerollSharedPrompt();
    }
  };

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
          `L’API Gemini nécessite un hébergement avec serveur (Vercel gratuit ou votre serveur perso avec GEMINI_API_KEY). Les ${TOTAL_WORD_COUNT.toLocaleString('fr-FR')} mots et 180+ sujets locaux restent 100 % actifs !`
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
          ? `${payload.ideas.length} mini-BD en 3 cases créées avec Gemini — choisissez votre histoire ci-dessous.`
          : `${payload.ideas.length} idées sur-mesure créées avec Gemini — choisissez votre préférée ci-dessous.`
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Impossible de joindre le serveur Gemini pour le moment.';
      setAiError(msg);
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const renderChallengeItem = (
    challenge: ChallengeCard,
    isLocked: boolean,
    onToggleLock: () => void,
    onReroll: () => void
  ) => (
    <div
      key={challenge.id}
      className="animate-card-pop flex flex-col justify-between bg-white border border-zinc-200 rounded-xl p-4"
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="text-xs text-zinc-500 flex items-center gap-1.5 truncate">
            <span>{CATEGORY_LABELS[challenge.category]}</span>
            <span aria-hidden="true">·</span>
            <span
              className={
                challenge.intensity === 'carnage'
                  ? 'text-red-600 font-medium'
                  : challenge.intensity === 'pimente'
                    ? 'text-amber-700 font-medium'
                    : 'text-zinc-600 font-medium'
              }
            >
              {INTENSITY_LABELS[challenge.intensity].label}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onToggleLock}
              aria-label={isLocked ? 'Déverrouiller ce défi' : 'Verrouiller ce défi'}
              title={isLocked ? 'Verrouillé' : 'Verrouiller'}
              className={`min-w-[40px] min-h-[40px] md:min-w-[34px] md:min-h-[34px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                isLocked
                  ? 'bg-blue-700 text-white'
                  : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100'
              }`}
            >
              {isLocked ? <Lock className="w-4 h-4 md:w-3.5 md:h-3.5" /> : <Unlock className="w-4 h-4 md:w-3.5 md:h-3.5" />}
            </button>
            <button
              type="button"
              onClick={onReroll}
              aria-label="Relancer ce défi"
              title="Relancer ce défi"
              className="min-w-[40px] min-h-[40px] md:min-w-[34px] md:min-h-[34px] flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4 md:w-3.5 md:h-3.5" />
            </button>
          </div>
        </div>

        <h4 className="text-base font-bold text-zinc-900 leading-snug mb-1">{challenge.title}</h4>
        <p className="text-sm text-zinc-600 leading-relaxed">{challenge.detail}</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-8">
      {/* Studio Hero Strip — balanced 2-column split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-medium text-zinc-500">
                Concours de dessin en famille · Adapté de {agesSummary}
              </p>
              <div className="flex items-center gap-2.5">
                <PWAInstallButton />
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  aria-label={settings.soundEnabled ? 'Couper les sons' : 'Activer les sons'}
                >
                  {settings.soundEnabled ? (
                    <Volume2 className="w-4 h-4 text-blue-700" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-zinc-400" />
                  )}
                  <span>{settings.soundEnabled ? 'Sons activés' : 'Sons coupés'}</span>
                </button>
              </div>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-zinc-950 leading-[1.1]">
              Des idées qui décoiffent et des défis sur-mesure pour chaque âge
            </h1>

            <p className="text-sm sm:text-base text-zinc-600 leading-relaxed max-w-2xl">
              Choisissez parmi plusieurs idées décalées ou mixez 1 mot par ado pour créer un mashup unique, avec des défis calibrés pour l’âge de chacun.
            </p>
          </div>

          {/* Active artists quick bar + inline name/age editor */}
          <div className="space-y-4 pt-4 border-t border-zinc-100">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {artists.map((artist) => {
                  const colorStyle = ARTIST_COLOR_STYLES[artist.color];
                  return (
                    <button
                      key={artist.id}
                      type="button"
                      onClick={() => onToggleArtistActive(artist.id)}
                      className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        artist.active
                          ? 'bg-zinc-900 text-white border-zinc-900'
                          : 'bg-zinc-50 text-zinc-500 border-zinc-200 hover:border-zinc-300'
                      }`}
                    >
                      <span className={`w-2.5 h-2.5 rounded-sm ${colorStyle.swatch}`} aria-hidden="true" />
                      <span>{artist.name}</span>
                      <span className="font-mono tabular-nums opacity-80">{artist.age} ans</span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setEditingNames((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    editingNames
                      ? 'bg-blue-700 text-white'
                      : 'text-blue-700 hover:text-blue-800 hover:bg-blue-50'
                  }`}
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>{editingNames ? 'Terminer' : 'Prénoms & âges'}</span>
                </button>
              </div>
            </div>

            {/* Inline Quick Editor for Names & Ages */}
            {editingNames && (
              <div className="animate-card-pop bg-zinc-50 border border-zinc-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-zinc-700">
                    Modifier rapidement les prénoms et âges des participants
                  </p>
                  <button
                    type="button"
                    onClick={onGoToArtists}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5" />
                    Ajouter / couleurs
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {artists.map((artist) => {
                    const colorStyle = ARTIST_COLOR_STYLES[artist.color];
                    return (
                      <div
                        key={artist.id}
                        className="flex items-center gap-2 bg-white border border-zinc-200 rounded-lg p-2"
                      >
                        <span
                          className={`w-3 h-3 rounded-sm shrink-0 ml-1 ${colorStyle.swatch}`}
                          aria-hidden="true"
                        />
                        <input
                          type="text"
                          value={artist.name}
                          onChange={(e) => onUpdateArtist(artist.id, { name: e.target.value })}
                          aria-label="Prénom du participant"
                          placeholder="Prénom"
                          className="flex-1 min-w-0 text-base sm:text-sm font-semibold text-zinc-900 bg-transparent focus:outline-none px-1 py-1"
                        />
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateArtist(artist.id, { age: Math.max(5, artist.age - 1) })
                            }
                            aria-label={`Diminuer l'âge de ${artist.name}`}
                            className="w-9 h-9 sm:w-7 sm:h-7 rounded-md bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center text-zinc-700 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="font-mono text-xs font-bold text-zinc-900 w-12 text-center tabular-nums">
                            {artist.age} ans
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateArtist(artist.id, { age: Math.min(99, artist.age + 1) })
                            }
                            aria-label={`Augmenter l'âge de ${artist.name}`}
                            className="w-9 h-9 sm:w-7 sm:h-7 rounded-md bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center text-zinc-700 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={onNewDraw}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 active:scale-[0.99] rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Dices className="w-4 h-4" />
                Nouveau tirage ({settings.choiceCount === 3 ? '3 choix' : '1 surprise'})
              </button>

              <button
                type="button"
                onClick={onStartContest}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] text-sm font-semibold text-zinc-900 bg-zinc-100 hover:bg-zinc-200 active:scale-[0.99] rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                Lancer le chrono concours
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 relative overflow-hidden rounded-2xl border border-zinc-200 bg-white h-48 sm:h-64 lg:h-auto lg:min-h-[240px]">
          {!heroImgFailed ? (
            <img
              src={STUDIO_ASSETS.heroDesk}
              alt="Table de dessin familiale remplie de carnets ouverts, feutres bleus et rouges et croquis de canards et monstres rigolos"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-zinc-50">
              <Dices className="w-10 h-10 text-blue-700 mb-3" />
              <p className="font-display font-bold text-lg text-zinc-900">Atelier Carnage</p>
              <p className="text-sm text-zinc-600 mt-1">Feutres prêts, zéro gomme obligatoire.</p>
            </div>
          )}
        </div>
      </section>

      {/* Simple 4-Game Launcher Menu */}
      <GameModeMenu activeGame={activeGame} onSelectGame={handleSelectGameMode} />

      {/* Rotating Sheet Quick Setup Banner when Feuille Tournante is active */}
      {activeGame === 'rotating_sheet' && (
        <section className="animate-card-pop bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1 max-w-2xl">
              <p className="text-xs font-semibold text-red-600 flex items-center gap-1.5">
                <Repeat className="w-3.5 h-3.5" />
                <span>Mode Feuille Tournante · Dessin collectif en relais</span>
              </p>
              <h2 className="font-display font-bold text-xl text-zinc-950">
                Tout le monde démarre le sujet, puis on échange les feuilles à chaque bip !
              </h2>
              <p className="text-sm text-zinc-600 leading-relaxed">
                À chaque tour, le chrono sonne et vous donne une mini-mission rigolote à ajouter sur la feuille de votre voisin.
              </p>
            </div>

            <button
              type="button"
              onClick={onStartContest}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-4 h-4" />
              Lancer la Feuille Tournante ({Math.round((rotatingIntervalSec * rotatingPasses) / 60)} min)
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-zinc-100">
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-zinc-500 block">
                Rythme des échanges de feuilles
              </span>
              <div className="grid grid-cols-4 gap-1 p-1 bg-zinc-100 rounded-lg">
                {[
                  { sec: 45, label: '45 s' },
                  { sec: 60, label: '1 min' },
                  { sec: 90, label: '1m30' },
                  { sec: 120, label: '2 min' },
                ].map((opt) => (
                  <button
                    key={opt.sec}
                    type="button"
                    onClick={() => onUpdateSettings({ rotatingIntervalSec: opt.sec })}
                    className={`py-2 text-xs font-mono font-semibold rounded-md transition-colors cursor-pointer ${
                      rotatingIntervalSec === opt.sec
                        ? 'bg-white text-zinc-950 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-zinc-500 block">
                Nombre de tours avant la révélation finale
              </span>
              <div className="grid grid-cols-4 gap-1 p-1 bg-zinc-100 rounded-lg">
                {[3, 4, 5, 6].map((passes) => (
                  <button
                    key={passes}
                    type="button"
                    onClick={() => onUpdateSettings({ rotatingPasses: passes })}
                    className={`py-2 text-xs font-mono font-semibold rounded-md transition-colors cursor-pointer ${
                      rotatingPasses === passes
                        ? 'bg-white text-zinc-950 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    {passes} tours
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Main Focal Stage — Switch between "Tirage d'idées" and "1 mot chacun → Mashup" */}
      <section aria-label="Choix de l'idée de dessin" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 bg-zinc-200/70 rounded-xl w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setPromptTab('draw')}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2.5 sm:py-2 min-h-[44px] sm:min-h-[38px] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                promptTab === 'draw'
                  ? 'bg-white text-zinc-950 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <Dices className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Idées</span>
            </button>
            <button
              type="button"
              onClick={handleOpenDuoTab}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2.5 sm:py-2 min-h-[44px] sm:min-h-[38px] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                promptTab === 'duo'
                  ? 'bg-white text-zinc-950 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">2 à 4 mots</span>
            </button>
            <button
              type="button"
              onClick={() => setPromptTab('words')}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2.5 sm:py-2 min-h-[44px] sm:min-h-[38px] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                promptTab === 'words'
                  ? 'bg-white text-zinc-950 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <Shuffle className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">1 mot chacun</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {promptTab === 'draw' && draw.distributionMode !== 'custom_per_artist' && (
              <div className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ choiceCount: 3 })}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    settings.choiceCount === 3
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  3 idées au choix
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ choiceCount: 1 })}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    settings.choiceCount === 1
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  1 surprise
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowSquiggleManual((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>{shouldShowSquiggle ? 'Masquer l’amorce' : 'Ajouter une amorce facile'}</span>
            </button>
          </div>
        </div>

        {/* 2 TO 4 RANDOM EXPRESS WORDS MODE WITH CATEGORIES */}
        {promptTab === 'duo' && (
          <div className="animate-card-pop bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-xl text-zinc-950">
                  {expressWordCount} mots express au hasard par catégories
                </h2>
                <p className="text-sm text-zinc-600 mt-0.5 tabular-nums">
                  {TOTAL_WORD_COUNT.toLocaleString('fr-FR')} mots répartis en {CATEGORY_COUNT}{' '}
                  catégories (Animaux, Célébrités, Manga, BD, Jeux vidéo, Actions, Styles…).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* 2 / 3 / 4 words selector */}
                <div
                  role="group"
                  aria-label="Nombre de mots à piocher"
                  className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-xl"
                >
                  {([2, 3, 4] as const).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => handleChangeExpressCount(cnt)}
                      className={`px-3 py-2 min-h-[38px] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                        expressWordCount === cnt
                          ? 'bg-white text-zinc-950 shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      {cnt} mots
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => handleDrawExpressWords()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Dices className="w-4 h-4" />
                  Tirer {expressWordCount} nouveaux mots
                </button>
              </div>
            </div>

            {/* Quick Category Duo Presets */}
            <div className="flex flex-wrap items-center gap-1.5">
              {DUO_CATEGORY_PRESETS.map((preset) => {
                const isActive =
                  duoCategories[0] === preset.cat1 && duoCategories[1] === preset.cat2;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectDuoPreset(preset.cat1, preset.cat2)}
                    className={`px-3 py-2 min-h-[40px] sm:min-h-[34px] text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-zinc-900 text-white'
                        : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div
              className={`grid grid-cols-1 gap-4 ${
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
                  className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 sm:p-5 space-y-3 flex flex-col justify-between"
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
                      className="min-w-0 flex-1 text-base sm:text-xs font-semibold text-zinc-700 bg-white border border-zinc-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-700 cursor-pointer"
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
                        title={duoLocks[idx] ? 'Mot gardé' : 'Garder ce mot'}
                        className={`min-w-[40px] min-h-[40px] sm:min-w-[34px] sm:min-h-[34px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                          duoLocks[idx]
                            ? 'bg-blue-700 text-white'
                            : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200/70'
                        }`}
                      >
                        {duoLocks[idx] ? (
                          <Lock className="w-4 h-4" />
                        ) : (
                          <Unlock className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRerollSingleDuoWord(idx)}
                        aria-label={`Changer le mot ${idx + 1}`}
                        title="Changer juste ce mot"
                        className="min-w-[40px] min-h-[40px] sm:min-w-[34px] sm:min-h-[34px] flex items-center justify-center rounded-lg text-zinc-600 hover:text-zinc-950 hover:bg-zinc-200/70 transition-colors cursor-pointer"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <span className="text-[11px] font-mono text-zinc-400 block mb-0.5">
                      Mot {idx + 1}
                    </span>
                    <p
                      className={`font-display font-extrabold text-zinc-950 tracking-tight break-words ${
                        expressWordCount >= 4 ? 'text-2xl' : 'text-2xl sm:text-3xl'
                      }`}
                    >
                      {duoWords[idx]}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-zinc-500">
                Dessinez directement ces {expressWordCount} mots ou transformez-les en 3 scénarios mashup.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleMashupFromExpressWords}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  Transformer en 3 idées mashup
                </button>
                <button
                  type="button"
                  onClick={onStartContest}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-zinc-900 bg-zinc-100 hover:bg-zinc-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  Lancer le chrono ({expressWordCount} mots)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* WORD-EACH MASHUP STUDIO (2 to 4 words) */}
        {promptTab === 'words' && (
          <div className="animate-card-pop bg-white border border-zinc-200 rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-xl text-zinc-950">
                  Mashup libre ({mashupSlots.length} mots) → 3 idées Carnage
                </h2>
                <p className="text-sm text-zinc-600 mt-0.5">
                  Entrez de 2 à 4 mots (avec œil secret si vous voulez la surprise), puis mélangez-les en 3 sujets de dessin uniques !
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {effectiveArtists.length < 4 && (
                  <div
                    role="group"
                    aria-label="Nombre de mots pour le mashup"
                    className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-xl"
                  >
                    {([2, 3, 4] as const).map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setMashupWordCount(cnt)}
                        className={`px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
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
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Dices className="w-3.5 h-3.5" />
                  Remplir au hasard
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {mashupSlots.map((slot) => {
                const isHidden = Boolean(hiddenWords[slot.id]);
                return (
                  <div
                    key={slot.id}
                    className="bg-zinc-50 border border-zinc-200 rounded-xl p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor={`word-${slot.id}`}
                        className="flex items-center gap-2 text-xs font-bold text-zinc-900 min-w-0"
                      >
                        <span
                          className={`w-2.5 h-2.5 rounded-sm shrink-0 ${slot.swatch ?? 'bg-zinc-400'}`}
                          aria-hidden="true"
                        />
                        <span className="truncate">{slot.label}</span>
                        {slot.subLabel && (
                          <span className="font-mono font-normal text-zinc-500 tabular-nums shrink-0">
                            {slot.subLabel}
                          </span>
                        )}
                      </label>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setHiddenWords((prev) => ({ ...prev, [slot.id]: !prev[slot.id] }))
                          }
                          aria-label={isHidden ? 'Afficher le mot' : 'Cacher le mot (secret)'}
                          title={isHidden ? 'Mot caché' : 'Mode mot secret'}
                          className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                            isHidden
                              ? 'bg-zinc-900 text-white'
                              : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200/70'
                          }`}
                        >
                          {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFillRandomWord(slot.id)}
                          aria-label={`Piocher un mot au hasard pour ${slot.label}`}
                          title="Piocher un mot au hasard"
                          className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200/70 transition-colors cursor-pointer"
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
                      placeholder="Ex. : pizza, ninja, canard, skate..."
                      className="w-full px-3 py-2.5 text-base sm:text-sm bg-white border border-zinc-300 rounded-lg text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-700"
                    />
                  </div>
                );
              })}
            </div>

            {wordMashupError && <p className="text-xs font-medium text-red-600">{wordMashupError}</p>}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-zinc-500">
                Les 3 idées créées avec vos mots apparaissent juste en dessous : cliquez sur votre préférée pour la sélectionner.
              </p>
              <button
                type="button"
                onClick={handleGenerateFromWords}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Shuffle className="w-4 h-4" />
                Créer 3 idées avec nos {mashupSlots.length} mots
              </button>
            </div>
          </div>
        )}

        {/* GEMINI SUR-MESURE BAR (uses server-side GEMINI_API_KEY on Vercel / self-hosted server) */}
        {promptTab === 'draw' && (
          <div className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="relative flex-1 min-w-0">
                <label htmlFor="gemini-theme-hint" className="sr-only">
                  Thème libre optionnel pour Gemini
                </label>
                <input
                  id="gemini-theme-hint"
                  type="text"
                  value={aiThemeHint}
                  onChange={(e) => {
                    setAiThemeHint(e.target.value);
                    if (aiError) setAiError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleGenerateAiIdeas();
                  }}
                  placeholder={
                    activeGame === 'comic_3_panels'
                      ? 'Thème de mini-BD (optionnel) : Michael Jackson, Naruto, dinosaure, skate…'
                      : 'Envie d’un thème précis ? Ex. : Michael Jackson, dinosaures, Naruto, skate…'
                  }
                  maxLength={120}
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm bg-zinc-50 border border-zinc-200 rounded-xl text-zinc-900 placeholder:text-zinc-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <button
                type="button"
                onClick={() => void handleGenerateAiIdeas()}
                disabled={isGeneratingAi}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-zinc-900 hover:bg-zinc-800 disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isGeneratingAi ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Création en cours…</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>
                      {activeGame === 'comic_3_panels'
                        ? 'Inventer 3 BD (Gemini)'
                        : 'Inventer 3 idées (Gemini)'}
                    </span>
                  </>
                )}
              </button>
            </div>

            {aiError && (
              <p className="text-xs font-medium text-red-600 leading-relaxed">{aiError}</p>
            )}
            {aiSuccessNote && !aiError && (
              <p className="text-xs font-medium text-blue-700 leading-relaxed">{aiSuccessNote}</p>
            )}
          </div>
        )}

        {/* Shared Prompt Selector (3 choices OR single card) */}
        {draw.sharedPrompt && (
          <div className="space-y-4">
            {/* Multi-choice picker cards when > 1 choice */}
            {draw.sharedPromptChoices.length > 1 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {draw.sharedPromptChoices.map((choice, idx) => {
                  const isSelected = draw.sharedPrompt?.id === choice.id;
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      onClick={() => onSelectSharedPrompt(choice)}
                      className={`animate-card-pop text-left rounded-2xl p-5 border transition-all flex flex-col justify-between gap-3 cursor-pointer ${
                        isSelected
                          ? 'bg-white border-blue-700 ring-2 ring-blue-700/15'
                          : 'bg-white/80 border-zinc-200 hover:border-zinc-400 hover:bg-white'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className={isSelected ? 'font-semibold text-blue-700' : 'text-zinc-500'}>
                            Option {idx + 1} · {MODE_LABELS[choice.mode].short}
                          </span>
                          {isSelected && (
                            <span className="inline-flex items-center gap-1 font-semibold text-blue-700">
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

            {/* Selected Active Subject Spotlight Card */}
            <div
              key={draw.sharedPrompt.id}
              className="animate-card-pop bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="text-xs text-zinc-500 flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-blue-700">Sujet retenu pour la manche</span>
                  <span aria-hidden="true">·</span>
                  <span>{MODE_LABELS[draw.sharedPrompt.mode].label}</span>
                  <span aria-hidden="true">·</span>
                  <span>Adapté {agesSummary}</span>
                  {draw.sharedPrompt.isMashup && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-amber-700 font-medium">Mashup créatif</span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onToggleLockSharedPrompt}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      draw.lockedSharedPrompt
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
                    }`}
                  >
                    {draw.lockedSharedPrompt ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                    {draw.lockedSharedPrompt ? 'Sujet gardé' : 'Garder'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (activeGame === 'comic_3_panels') {
                        handleDrawComic3Choices();
                      } else {
                        onRerollSharedPrompt();
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    {activeGame === 'comic_3_panels'
                      ? '3 autres BD'
                      : settings.choiceCount === 3
                        ? '3 autres idées'
                        : 'Autre idée'}
                  </button>
                </div>
              </div>

              <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 leading-tight mb-4 max-w-4xl">
                {draw.sharedPrompt.title}
              </h2>

              {draw.sharedPrompt.comicPanels && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-5">
                  {draw.sharedPrompt.comicPanels.map((panelText, pIdx) => (
                    <div
                      key={pIdx}
                      className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 space-y-1.5"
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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-zinc-100 text-sm">
                <div>
                  <span className="text-xs font-semibold text-zinc-500 block mb-1">Piste pour démarrer</span>
                  <p className="text-zinc-700 leading-relaxed">{draw.sharedPrompt.spark}</p>
                </div>
                <div>
                  <span className="text-xs font-semibold text-red-600 block mb-1">Esprit Carnage</span>
                  <p className="text-zinc-700 leading-relaxed">{draw.sharedPrompt.carnageTip}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Optional Squiggle / Shape Starter — collapsed by default so shapes never get in the way */}
        {shouldShowSquiggle && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setShowOptionalSquiggle((v) => !v)}
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-50 rounded-xl transition-colors cursor-pointer"
            >
              {showOptionalSquiggle
                ? 'Masquer la forme de départ'
                : 'Afficher une forme de départ (optionnel)'}
            </button>
            {showOptionalSquiggle && (
              <SquiggleStarter seed={draw.squiggleSeed} onRegenerate={onRegenerateSquiggle} />
            )}
          </div>
        )}

        {/* Shared Identical Challenges */}
        {draw.distributionMode === 'shared_identical' && draw.sharedChallenges.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-lg font-bold text-zinc-900">Défis communs pour toute la table</h3>
              <span className="text-xs text-zinc-500 tabular-nums">
                {draw.sharedChallenges.length} défi{draw.sharedChallenges.length > 1 ? 's' : ''} actif
                {draw.sharedChallenges.length > 1 ? 's' : ''}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {draw.sharedChallenges.map((challenge, idx) =>
                renderChallengeItem(
                  challenge,
                  draw.lockedSharedChallengeIds.includes(challenge.id),
                  () => onToggleLockSharedChallenge(challenge.id),
                  () => onRerollSharedChallenge(idx)
                )
              )}
            </div>
          </div>
        )}

        {/* Per-Artist Section (for shared_adapted OR custom_per_artist) */}
        {(draw.distributionMode === 'shared_adapted' || draw.distributionMode === 'custom_per_artist') && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-bold text-zinc-900">
                {draw.distributionMode === 'shared_adapted'
                  ? 'Défis adaptés à l’âge de chaque artiste'
                  : 'Tirage individuel sur-mesure par artiste'}
              </h3>
              <span className="text-xs text-zinc-500">
                Chaque carte peut être verrouillée ou relancée séparément
              </span>
            </div>

            <div
              className={`grid grid-cols-1 ${
                draw.assignments.length >= 2 ? 'lg:grid-cols-2' : ''
              } gap-6`}
            >
              {draw.assignments.map((assignment) => {
                const artist = artists.find((a) => a.id === assignment.artistId);
                if (!artist) return null;
                const tierMeta = getAgeTierMeta(artist.age);
                const colorStyle = ARTIST_COLOR_STYLES[artist.color];

                return (
                  <div
                    key={artist.id}
                    className="bg-zinc-50/70 border border-zinc-200 rounded-2xl p-5 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-3 pb-3 border-b border-zinc-200/80">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-lg ${colorStyle.swatch} text-white font-display font-bold text-base flex items-center justify-center shrink-0`}
                        >
                          {artist.name.slice(0, 1).toUpperCase() || '?'}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-display font-bold text-lg text-zinc-950 truncate">
                              {artist.name}
                            </span>
                            <span className="font-mono text-xs font-semibold text-zinc-500 tabular-nums shrink-0">
                              {artist.age} ans
                            </span>
                          </div>
                          <p className="text-xs text-zinc-500 truncate">
                            {tierMeta.label} · {tierMeta.rangeLabel}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Individual prompt card when custom_per_artist */}
                    {draw.distributionMode === 'custom_per_artist' && (
                      <div
                        key={assignment.prompt.id}
                        className="animate-card-pop bg-white border border-zinc-200 rounded-xl p-4 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-blue-700">
                            Sujet · {MODE_LABELS[assignment.prompt.mode].short}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onToggleLockArtistPrompt(artist.id)}
                              aria-label="Verrouiller le sujet"
                              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                                assignment.lockedPrompt
                                  ? 'bg-blue-700 text-white'
                                  : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100'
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
                              aria-label="Relancer le sujet"
                              className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <h4 className="font-display font-bold text-xl text-zinc-950 leading-snug">
                          {assignment.prompt.title}
                        </h4>
                        <p className="text-sm text-zinc-600">{assignment.prompt.spark}</p>
                        <p className="text-xs text-zinc-500 pt-1">
                          Astuce : {assignment.prompt.carnageTip}
                        </p>
                      </div>
                    )}

                    {/* Challenges for this artist */}
                    {assignment.challenges.length > 0 ? (
                      <div className="space-y-3">
                        {assignment.challenges.map((challenge, idx) =>
                          renderChallengeItem(
                            challenge,
                            assignment.lockedChallengeIds.includes(challenge.id),
                            () => onToggleLockArtistChallenge(artist.id, challenge.id),
                            () => onRerollArtistChallenge(artist.id, idx)
                          )
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-zinc-500 py-2">
                        Aucun défi supplémentaire activé pour cette manche — dessin libre !
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Studio Controls Strip */}
      <section
        aria-label="Réglages du tirage"
        className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-bold text-zinc-900">
            <SlidersHorizontal className="w-4 h-4 text-zinc-500" />
            <span>Réglages de la manche</span>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-zinc-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={settings.allowMashups}
              onChange={(e) => onUpdateSettings({ allowMashups: e.target.checked })}
              className="w-4 h-4 rounded border-zinc-300 accent-blue-700 cursor-pointer"
            />
            <span>Inclure des mashups aléatoires dans le tirage</span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 pt-3 border-t border-zinc-100">
          {/* Distribution mode */}
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-zinc-500 block">Équilibre des âges</span>
            <div className="flex flex-col gap-1">
              {DISTRIBUTION_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onUpdateSettings({ distributionMode: opt.value })}
                  className={`text-left px-3 py-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    settings.distributionMode === opt.value
                      ? 'bg-zinc-900 text-white'
                      : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Mode / Ambiance */}
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-zinc-500 block">Ambiance du sujet</span>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(MODE_LABELS) as CarnageMode[]).map((modeKey) => (
                <button
                  key={modeKey}
                  type="button"
                  onClick={() => onUpdateSettings({ mode: modeKey })}
                  className={`px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    settings.mode === modeKey
                      ? 'bg-blue-700 text-white'
                      : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                  }`}
                >
                  {MODE_LABELS[modeKey].short}
                </button>
              ))}
            </div>
            <p className="text-xs text-zinc-500 leading-snug pt-1">
              {MODE_LABELS[settings.mode].description}
            </p>
          </div>

          {/* Challenge Count */}
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-zinc-500 block">Défis en plus par artiste</span>
            <div className="grid grid-cols-4 gap-1.5 p-1 bg-zinc-100 rounded-lg">
              {([0, 1, 2, 3] as const).map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => onUpdateSettings({ challengeCount: count })}
                  className={`py-2 text-xs font-mono font-semibold tabular-nums rounded-md transition-colors cursor-pointer ${
                    settings.challengeCount === count
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {count === 0 ? '0' : `+${count}`}
                </button>
              ))}
            </div>
            <p className="text-xs text-zinc-500 leading-snug pt-1">
              {settings.challengeCount === 0
                ? 'Sujet pur, sans contrainte supplémentaire.'
                : `${settings.challengeCount} contrainte${settings.challengeCount > 1 ? 's' : ''} créative${settings.challengeCount > 1 ? 's' : ''} tirée${settings.challengeCount > 1 ? 's' : ''} avec l’idée.`}
            </p>
          </div>

          {/* Intensity */}
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-zinc-500 block">Niveau de carnage</span>
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-zinc-100 rounded-lg">
              {(['cool', 'pimente', 'carnage'] as IntensityLevel[]).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => onUpdateSettings({ intensity: level })}
                  className={`py-2 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    settings.intensity === level
                      ? level === 'carnage'
                        ? 'bg-red-600 text-white'
                        : 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {INTENSITY_LABELS[level].label}
                </button>
              ))}
            </div>
            <p className="text-xs text-zinc-500 leading-snug pt-1">
              {INTENSITY_LABELS[settings.intensity].description}
            </p>
          </div>
        </div>
      </section>

      {/* 3 Quick-Launch Ambiance Cards with bespoke illustrations */}
      <section aria-label="Explorer les ambiances" className="pt-4 border-t border-zinc-200/80 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-bold text-zinc-950">Changer d’ambiance en un clic</h2>
          <p className="text-xs text-zinc-500">
            Cliquez sur une carte pour basculer sur ce style et lancer 3 nouvelles idées
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              mode: 'delire' as CarnageMode,
              img: STUDIO_ASSETS.modeDelire,
              alt: 'Canard paniqué en baskets sortant d’une tache d’encre bleue',
              kicker: 'Humour & situations folles',
              title: 'Délire & Absurde',
              desc: 'Canards stressés, réunions de pigeons et scènes de panique hilarantes.',
            },
            {
              mode: 'gribouillis' as CarnageMode,
              img: STUDIO_ASSETS.modeGribouillis,
              alt: 'Gribouillis noir sauvage se transformant en deux petits monstres rigolos',
              kicker: 'Esprit carnet sauvage',
              title: 'Tache & Gribouillis',
              desc: 'Partez d’une courbe simple, d’une forme patate ou d’une erreur assumée.',
            },
            {
              mode: 'detournement' as CarnageMode,
              img: STUDIO_ASSETS.modeBonus,
              alt: 'Crayon volant jonglant avec des étoiles et une gomme à pattes',
              kicker: 'Inventions & mashups',
              title: 'Détournement & Mashup',
              desc: 'Objets qui prennent vie, fusions improbables et super-héros complètement nuls.',
            },
          ].map((card) => (
            <button
              key={card.mode}
              type="button"
              onClick={() => onSelectModeAndDraw(card.mode)}
              className={`group text-left bg-white border rounded-2xl overflow-hidden transition-all cursor-pointer ${
                settings.mode === card.mode
                  ? 'border-blue-700 ring-1 ring-blue-700'
                  : 'border-zinc-200 hover:border-zinc-400'
              }`}
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-zinc-50 border-b border-zinc-100">
                <img
                  src={card.img}
                  alt={card.alt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-4 space-y-1">
                <p className="text-xs text-zinc-500">{card.kicker}</p>
                <h3 className="font-display font-bold text-lg text-zinc-950">{card.title}</h3>
                <p className="text-sm text-zinc-600 leading-relaxed">{card.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
