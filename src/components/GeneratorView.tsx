import React, { useState } from 'react';
import {
  Check,
  Dices,
  Eye,
  EyeOff,
  Lock,
  Minus,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Shuffle,
  SlidersHorizontal,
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
  GeneratorSettings,
  IntensityLevel,
  WordCategory,
} from '../types';
import {
  ARTIST_COLOR_STYLES,
  CATEGORY_LABELS,
  createTwoWordPrompt,
  DUO_CATEGORY_PRESETS,
  generateWordMashupChoices,
  getAgeTierMeta,
  INTENSITY_LABELS,
  MODE_LABELS,
  pickRandomSeedWord,
  pickWordByCategory,
  STUDIO_ASSETS,
  WORD_CATEGORY_LABELS,
} from '../data/carnageData';
import { SquiggleStarter } from './SquiggleStarter';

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

  // Prompt generator tabs: 3 choices | 2 simple random words (with categories) | 1 word each
  const [promptTab, setPromptTab] = useState<'draw' | 'duo' | 'words'>('draw');
  const [duoCategories, setDuoCategories] = useState<[WordCategory, WordCategory]>([
    'personnage',
    'nourriture',
  ]);
  const [duoWords, setDuoWords] = useState<[string, string]>(() => ['Ange', 'Pizza']);
  const [duoLocks, setDuoLocks] = useState<[boolean, boolean]>([false, false]);
  const [artistWords, setArtistWords] = useState<Record<string, string>>({});
  const [hiddenWords, setHiddenWords] = useState<Record<string, boolean>>({});
  const [wordMashupError, setWordMashupError] = useState('');

  const activeArtists = artists.filter((a) => a.active);
  const effectiveArtists = activeArtists.length > 0 ? activeArtists : artists.slice(0, 1);

  const agesSummary = (() => {
    const sorted = [...effectiveArtists].map((a) => a.age).sort((a, b) => a - b);
    if (sorted.length === 0) return '10–13 ans';
    if (sorted.length === 1) return `${sorted[0]} ans`;
    if (sorted[0] === sorted[sorted.length - 1]) return `${sorted[0]} ans`;
    return `${sorted[0]} à ${sorted[sorted.length - 1]} ans`;
  })();

  const shouldShowSquiggle =
    showSquiggleManual ||
    Boolean(draw.sharedPrompt?.hasSquiggleStarter) ||
    draw.assignments.some((a) => a.prompt.hasSquiggleStarter);

  const handleGenerateFromWords = () => {
    const words = effectiveArtists
      .map((a) => (artistWords[a.id] ?? '').trim())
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

  const handleFillRandomWord = (artistId: string) => {
    const existing = Object.values(artistWords);
    const word = pickRandomSeedWord(existing);
    setArtistWords((prev) => ({ ...prev, [artistId]: word }));
    setWordMashupError('');
  };

  const handleFillAllRandomWords = () => {
    const next: Record<string, string> = { ...artistWords };
    const used: string[] = [];
    effectiveArtists.forEach((a) => {
      const w = pickRandomSeedWord(used);
      next[a.id] = w;
      used.push(w);
    });
    setArtistWords(next);
    setWordMashupError('');
  };

  const applyDuoPair = (w1: string, w2: string) => {
    setDuoWords([w1, w2]);
    const ages = effectiveArtists.map((a) => a.age);
    const duoPrompt = createTwoWordPrompt(w1, w2, ages);
    onApplyWordMashupChoices([duoPrompt]);
  };

  const handleDrawTwoWords = (cats: [WordCategory, WordCategory] = duoCategories) => {
    const nextW1 = duoLocks[0] ? duoWords[0] : pickWordByCategory(cats[0], [duoWords[0], duoWords[1]]);
    const nextW2 = duoLocks[1] ? duoWords[1] : pickWordByCategory(cats[1], [nextW1, duoWords[1]]);
    applyDuoPair(nextW1, nextW2);
  };

  const handleSelectDuoPreset = (cat1: WordCategory, cat2: WordCategory) => {
    const nextCats: [WordCategory, WordCategory] = [cat1, cat2];
    setDuoCategories(nextCats);
    setDuoLocks([false, false]);
    const w1 = pickWordByCategory(cat1, [duoWords[0]]);
    const w2 = pickWordByCategory(cat2, [w1, duoWords[1]]);
    applyDuoPair(w1, w2);
  };

  const handleChangeDuoCategory = (index: 0 | 1, cat: WordCategory) => {
    const nextCats: [WordCategory, WordCategory] =
      index === 0 ? [cat, duoCategories[1]] : [duoCategories[0], cat];
    setDuoCategories(nextCats);
    const other = duoWords[index === 0 ? 1 : 0];
    const replacement = pickWordByCategory(cat, [other]);
    const nextPair: [string, string] = index === 0 ? [replacement, other] : [other, replacement];
    applyDuoPair(nextPair[0], nextPair[1]);
  };

  const handleRerollSingleDuoWord = (index: 0 | 1) => {
    const other = duoWords[index === 0 ? 1 : 0];
    const current = duoWords[index];
    const replacement = pickWordByCategory(duoCategories[index], [current, other]);
    const nextPair: [string, string] = index === 0 ? [replacement, other] : [other, replacement];
    applyDuoPair(nextPair[0], nextPair[1]);
  };

  const handleOpenDuoTab = () => {
    setPromptTab('duo');
    if (!draw.sharedPrompt?.twoWords) {
      const w1 = pickWordByCategory(duoCategories[0], []);
      const w2 = pickWordByCategory(duoCategories[1], [w1]);
      applyDuoPair(w1, w2);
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
            <div className="flex items-center justify-between gap-4">
              <p className="text-xs font-medium text-zinc-500">
                Concours de dessin en famille · Adapté de {agesSummary}
              </p>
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
              <span className="truncate">2 mots</span>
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

        {/* 2 SIMPLE RANDOM WORDS MODE WITH CATEGORIES (e.g. Animal + Adjectif, Ange + Pizza) */}
        {promptTab === 'duo' && (
          <div className="animate-card-pop bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-xl text-zinc-950">
                  2 mots au hasard par catégories
                </h2>
                <p className="text-sm text-zinc-600 mt-0.5">
                  Choisissez un duo (Animal + Adjectif, Animal + Objet, Personnage + Nourriture…) ou mélangez vos propres types !
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleDrawTwoWords()}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Dices className="w-4 h-4" />
                Tirer 2 nouveaux mots
              </button>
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

            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-4">
              {([0, 1] as const).map((idx) => (
                <React.Fragment key={idx}>
                  <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 sm:p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor={`duo-cat-${idx}`} className="sr-only">
                        Catégorie du mot {idx + 1}
                      </label>
                      <select
                        id={`duo-cat-${idx}`}
                        value={duoCategories[idx]}
                        onChange={(e) =>
                          handleChangeDuoCategory(idx, e.target.value as WordCategory)
                        }
                        className="text-base sm:text-xs font-semibold text-zinc-700 bg-white border border-zinc-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-700 cursor-pointer"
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
                              idx === 0 ? [!prev[0], prev[1]] : [prev[0], !prev[1]]
                            )
                          }
                          aria-label={duoLocks[idx] ? 'Déverrouiller ce mot' : 'Garder ce mot'}
                          title={duoLocks[idx] ? 'Mot gardé' : 'Garder ce mot'}
                          className={`min-w-[40px] min-h-[40px] sm:min-w-[36px] sm:min-h-[36px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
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
                          className="min-w-[40px] min-h-[40px] sm:min-w-[36px] sm:min-h-[36px] flex items-center justify-center rounded-lg text-zinc-600 hover:text-zinc-950 hover:bg-zinc-200/70 transition-colors cursor-pointer"
                        >
                          <RefreshCw className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <p className="font-display font-extrabold text-3xl text-zinc-950 tracking-tight">
                      {duoWords[idx]}
                    </p>
                  </div>
                  {idx === 0 && (
                    <div className="text-center font-display font-extrabold text-2xl text-blue-700 select-none">
                      +
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-zinc-500">
                Ce duo est prêt pour le chrono express de 30 s en 30 s.
              </p>
              <button
                type="button"
                onClick={onStartContest}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-zinc-900 bg-zinc-100 hover:bg-zinc-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Lancer le chrono avec ces 2 mots
              </button>
            </div>
          </div>
        )}

        {/* WORD-EACH MASHUP STUDIO */}
        {promptTab === 'words' && (
          <div className="animate-card-pop bg-white border border-zinc-200 rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-xl text-zinc-950">
                  1 mot chacun → 3 idées de mashup Carnage
                </h2>
                <p className="text-sm text-zinc-600 mt-0.5">
                  Chacun propose un mot (ou le cache avec l’œil secret), puis mélangez pour obtenir 3 sujets de dessin uniques !
                </p>
              </div>

              <button
                type="button"
                onClick={handleFillAllRandomWords}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Dices className="w-3.5 h-3.5" />
                Remplir au hasard
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {effectiveArtists.map((artist) => {
                const colorStyle = ARTIST_COLOR_STYLES[artist.color];
                const isHidden = Boolean(hiddenWords[artist.id]);
                return (
                  <div
                    key={artist.id}
                    className="bg-zinc-50 border border-zinc-200 rounded-xl p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor={`word-${artist.id}`}
                        className="flex items-center gap-2 text-xs font-bold text-zinc-900"
                      >
                        <span className={`w-2.5 h-2.5 rounded-sm ${colorStyle.swatch}`} aria-hidden="true" />
                        <span>Mot de {artist.name}</span>
                        <span className="font-mono font-normal text-zinc-500 tabular-nums">
                          {artist.age} ans
                        </span>
                      </label>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setHiddenWords((prev) => ({ ...prev, [artist.id]: !prev[artist.id] }))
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
                          onClick={() => handleFillRandomWord(artist.id)}
                          aria-label={`Piocher un mot au hasard pour ${artist.name}`}
                          title="Piocher un mot au hasard"
                          className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200/70 transition-colors cursor-pointer"
                        >
                          <Dices className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <input
                      id={`word-${artist.id}`}
                      type={isHidden ? 'password' : 'text'}
                      value={artistWords[artist.id] ?? ''}
                      onChange={(e) => {
                        setArtistWords((prev) => ({ ...prev, [artist.id]: e.target.value }));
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
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Shuffle className="w-4 h-4" />
                Créer 3 idées avec nos mots
              </button>
            </div>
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
                    onClick={onRerollSharedPrompt}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    {settings.choiceCount === 3 ? '3 autres idées' : 'Autre idée'}
                  </button>
                </div>
              </div>

              <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 leading-tight mb-4 max-w-4xl">
                {draw.sharedPrompt.title}
              </h2>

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

        {/* Interactive Simplified Squiggle / Shape Starter */}
        {shouldShowSquiggle && (
          <SquiggleStarter seed={draw.squiggleSeed} onRegenerate={onRegenerateSquiggle} />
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
