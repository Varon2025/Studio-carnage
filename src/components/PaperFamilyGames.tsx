import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  Dices,
  Eye,
  EyeOff,
  Flame,
  FoldVertical,
  Megaphone,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Timer,
  Users,
  Vote,
} from 'lucide-react';
import { Artist, WordCategory } from '../types';
import {
  ARTIST_COLOR_STYLES,
  pickWordWithCategory,
  WORD_CATEGORY_LABELS,
} from '../data/carnageData';
import {
  CADAVRE_BODY_PROMPTS,
  CADAVRE_FEET_PROMPTS,
  CADAVRE_HEAD_PROMPTS,
  DICTATED_DRAWING_SUBJECTS,
  DictatedSubject,
} from '../data/paperGamesData';
import { playDrawSound, playFinishSound, playRerollSound, playTimerTickSound } from '../utils/soundFx';

interface CommonPaperGameProps {
  familyArtists: Artist[];
  soundEnabled: boolean;
  onBackToHub: () => void;
  onQuickSaveDrawing: () => void;
}

function randomItem<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function formatSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

// ============================================================================
// 1. L'IMPOSTEUR DU DESSIN (3–8 joueurs sur une feuille commune)
// ============================================================================
const IMPOSTOR_CATEGORIES: { id: WordCategory; label: string }[] = [
  { id: 'all', label: 'Toutes catégories (surprise)' },
  { id: 'animal', label: WORD_CATEGORY_LABELS.animal },
  { id: 'objet', label: WORD_CATEGORY_LABELS.objet },
  { id: 'nourriture', label: WORD_CATEGORY_LABELS.nourriture },
  { id: 'personnage', label: WORD_CATEGORY_LABELS.personnage },
  { id: 'vehicule', label: WORD_CATEGORY_LABELS.vehicule },
  { id: 'lieu', label: WORD_CATEGORY_LABELS.lieu },
  { id: 'jeux_video', label: WORD_CATEGORY_LABELS.jeux_video },
  { id: 'manga', label: WORD_CATEGORY_LABELS.manga },
  { id: 'cinema_series', label: WORD_CATEGORY_LABELS.cinema_series },
  { id: 'sport', label: WORD_CATEGORY_LABELS.sport },
];

export const ImposteurDessinGame: React.FC<CommonPaperGameProps> = ({
  familyArtists,
  soundEnabled,
  onBackToHub,
  onQuickSaveDrawing,
}) => {
  const initialNames = useMemo(() => {
    const base = familyArtists.map((a) => a.name).filter(Boolean);
    return base.length >= 3 ? base : ['Owen', 'Léonie', 'Papa', 'Maman'];
  }, [familyArtists]);

  const [selectedPlayers, setSelectedPlayers] = useState<string[]>(initialNames);
  const [guestName, setGuestName] = useState('');
  const [category, setCategory] = useState<WordCategory>('all');
  const [stage, setStage] = useState<'setup' | 'reveal' | 'drawing' | 'vote' | 'result'>('setup');

  const [secretWord, setSecretWord] = useState('');
  const [secretCategoryLabel, setSecretCategoryLabel] = useState('');
  const [impostorIndex, setImpostorIndex] = useState(0);
  const [revealIndex, setRevealIndex] = useState(0);
  const [isCardVisible, setIsCardVisible] = useState(false);

  const [turnNumber, setTurnNumber] = useState<1 | 2>(1);
  const [activeDrawerIndex, setActiveDrawerIndex] = useState(0);
  const [votedIndex, setVotedIndex] = useState<number | null>(null);

  const togglePlayer = (name: string) => {
    setSelectedPlayers((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]
    );
  };

  const handleAddGuest = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = guestName.trim();
    if (!clean) return;
    if (!selectedPlayers.includes(clean)) {
      setSelectedPlayers((prev) => [...prev, clean]);
    }
    setGuestName('');
  };

  const startRound = () => {
    if (selectedPlayers.length < 3) return;
    const picked = pickWordWithCategory(category);
    const impIdx = Math.floor(Math.random() * selectedPlayers.length);
    setSecretWord(picked.word);
    setSecretCategoryLabel(WORD_CATEGORY_LABELS[picked.category] || 'Mot surprise');
    setImpostorIndex(impIdx);
    setRevealIndex(0);
    setIsCardVisible(false);
    setTurnNumber(1);
    setActiveDrawerIndex(0);
    setVotedIndex(null);
    setStage('reveal');
    playDrawSound(soundEnabled);
  };

  const handleNextReveal = () => {
    setIsCardVisible(false);
    if (revealIndex + 1 < selectedPlayers.length) {
      setRevealIndex((i) => i + 1);
      playRerollSound(soundEnabled);
    } else {
      setStage('drawing');
      playDrawSound(soundEnabled);
    }
  };

  const handleNextStrokeTurn = () => {
    playRerollSound(soundEnabled);
    if (activeDrawerIndex + 1 < selectedPlayers.length) {
      setActiveDrawerIndex((i) => i + 1);
    } else if (turnNumber === 1) {
      setTurnNumber(2);
      setActiveDrawerIndex(0);
    } else {
      setStage('vote');
      playFinishSound(soundEnabled);
    }
  };

  const currentPlayerName = selectedPlayers[revealIndex] || '';
  const isCurrentImpostor = revealIndex === impostorIndex;
  const impostorName = selectedPlayers[impostorIndex] || '';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToHub}
          className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[42px] text-xs font-bold text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-50 rounded-xl cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Tous les jeux famille
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {stage !== 'setup' && (
            <button
              type="button"
              onClick={startRound}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-bold text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Réinitialiser le tirage</span>
            </button>
          )}
          <span className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-lg">
            3 à 8 joueurs · 1 feuille commune + feutres
          </span>
        </div>
      </div>

      <section className="bg-white border border-zinc-200 rounded-3xl p-5 sm:p-8 space-y-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-rose-700 uppercase tracking-wider">
            <ShieldAlert className="w-4 h-4" />
            <span>L’Imposteur du Dessin</span>
          </div>
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-zinc-950">
            {stage === 'setup' && 'Qui bluffe autour de la feuille ?'}
            {stage === 'reveal' && `Distribution secrète (${revealIndex + 1}/${selectedPlayers.length})`}
            {stage === 'drawing' && `Tour ${turnNumber} sur 2 · 1 trait chacun !`}
            {stage === 'vote' && 'Débat & Vote : qui est l’Imposteur ?'}
            {stage === 'result' && 'Révélation de l’Imposteur !'}
          </h2>
        </div>

        {stage === 'setup' && (
          <div className="space-y-6">
            <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 text-sm text-zinc-700 space-y-1.5 leading-relaxed">
              <p className="font-bold text-zinc-950">Règle ultra simple sur papier :</p>
              <p>
                1. Tout le monde regarde son mot secret sur l’écran — <strong>sauf 1 Imposteur</strong> qui ne connaît que la catégorie.
              </p>
              <p>
                2. Chacun à son tour ajoute <strong>un seul trait</strong> sur la même feuille (2 tours complets).
              </p>
              <p>
                3. À la fin, votez pour démasquer l’Imposteur… mais s’il devine le mot exact, il vole la victoire !
              </p>
            </div>

            <div className="space-y-3">
              <p className="text-sm font-bold text-zinc-900">
                Joueurs de cette manche ({selectedPlayers.length} sélectionnés · min. 3)
              </p>
              <div className="flex flex-wrap gap-2">
                {Array.from(new Set([...initialNames, ...selectedPlayers])).map((name) => {
                  const active = selectedPlayers.includes(name);
                  const matchedArtist = familyArtists.find((a) => a.name === name);
                  const swatch = matchedArtist
                    ? ARTIST_COLOR_STYLES[matchedArtist.color].swatch
                    : 'bg-zinc-600';
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => togglePlayer(name)}
                      className={`inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[42px] text-sm font-bold rounded-xl border-2 transition-colors cursor-pointer ${
                        active
                          ? 'bg-zinc-950 text-white border-zinc-950'
                          : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                      }`}
                    >
                      <span className={`w-2.5 h-2.5 rounded-xs ${swatch}`} />
                      <span>{name}</span>
                      {active && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleAddGuest} className="flex gap-2 max-w-sm">
                <input
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Ajouter un invité (ex. Mamie, Lucas…)"
                  maxLength={24}
                  className="flex-1 px-3.5 py-2 min-h-[42px] text-sm bg-zinc-50 border border-zinc-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-600"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-3.5 py-2 min-h-[42px] text-xs font-bold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded-xl cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Ajouter
                </button>
              </form>
            </div>

            <div className="space-y-2 max-w-sm">
              <label htmlFor="impostor-cat" className="text-sm font-bold text-zinc-900 block">
                Catégorie du mot secret
              </label>
              <select
                id="impostor-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as WordCategory)}
                className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-medium bg-white border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-600"
              >
                {IMPOSTOR_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              disabled={selectedPlayers.length < 3}
              onClick={startRound}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[52px] text-sm font-extrabold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded-2xl transition-colors cursor-pointer"
            >
              <Dices className="w-4 h-4" />
              <span>Distribuer les rôles secrets</span>
            </button>
          </div>
        )}

        {stage === 'reveal' && (
          <div className="max-w-lg mx-auto text-center space-y-5 py-4">
            <p className="text-sm font-semibold text-zinc-600">
              Passez l’écran discrètement à :
            </p>
            <div className="font-display font-extrabold text-3xl sm:text-4xl text-zinc-950">
              {currentPlayerName}
            </div>

            {!isCardVisible ? (
              <button
                type="button"
                onClick={() => {
                  setIsCardVisible(true);
                  playRerollSound(soundEnabled);
                }}
                className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-5 min-h-[64px] text-base font-extrabold text-white bg-zinc-950 hover:bg-zinc-800 rounded-2xl transition-colors cursor-pointer"
              >
                <Eye className="w-5 h-5" />
                <span>Je suis {currentPlayerName} · Voir mon mot secret</span>
              </button>
            ) : (
              <div
                className={`animate-card-pop rounded-2xl border-2 p-6 space-y-4 ${
                  isCurrentImpostor
                    ? 'bg-rose-50 border-rose-400 text-rose-950'
                    : 'bg-blue-50 border-blue-400 text-blue-950'
                }`}
              >
                {isCurrentImpostor ? (
                  <>
                    <p className="text-xs font-extrabold uppercase tracking-widest text-rose-700">
                      Rôle secret
                    </p>
                    <p className="font-display font-extrabold text-3xl text-rose-700">
                      Tu es l’IMPOSTEUR !
                    </p>
                    <p className="text-sm font-bold text-zinc-900 bg-white/90 border border-rose-200 rounded-xl px-4 py-2.5 inline-block">
                      Indice catégorie : {secretCategoryLabel}
                    </p>
                    <p className="text-sm text-rose-900 leading-relaxed">
                      Observe bien les traits des autres et bluffe comme un pro sans te faire repérer !
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-xs font-extrabold uppercase tracking-widest text-blue-700">
                      Mot secret · {secretCategoryLabel}
                    </p>
                    <p className="font-display font-extrabold text-3xl sm:text-4xl text-zinc-950">
                      {secretWord}
                    </p>
                    <p className="text-sm text-blue-900 leading-relaxed">
                      Ajoute un trait malin pour montrer aux autres que tu connais le mot… sans trop aider l’Imposteur !
                    </p>
                  </>
                )}

                <button
                  type="button"
                  onClick={handleNextReveal}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[48px] text-sm font-extrabold text-white bg-zinc-950 hover:bg-zinc-800 rounded-xl cursor-pointer"
                >
                  <EyeOff className="w-4 h-4" />
                  <span>
                    {revealIndex + 1 < selectedPlayers.length
                      ? `Cacher et passer à ${selectedPlayers[revealIndex + 1]}`
                      : 'Cacher et commencer à dessiner !'}
                  </span>
                </button>
              </div>
            )}
          </div>
        )}

        {stage === 'drawing' && (
          <div className="space-y-6">
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
                  Catégorie visible de tous : {secretCategoryLabel}
                </p>
                <p className="font-display font-extrabold text-2xl sm:text-3xl text-zinc-950">
                  À {selectedPlayers[activeDrawerIndex]} de tracer 1 trait !
                </p>
                <p className="text-xs sm:text-sm text-zinc-700">
                  Posez une seule feuille au milieu : chacun ajoute un trait ou une petite forme sans lever son feutre.
                </p>
              </div>

              <button
                type="button"
                onClick={handleNextStrokeTurn}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[50px] text-sm font-extrabold text-white bg-blue-700 hover:bg-blue-800 rounded-xl cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>
                  {activeDrawerIndex + 1 < selectedPlayers.length
                    ? `Trait fait → au tour de ${selectedPlayers[activeDrawerIndex + 1]}`
                    : turnNumber === 1
                      ? 'Tour 1 fini → lancer le Tour 2'
                      : 'Tous les traits sont faits → Voter !'}
                </span>
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {selectedPlayers.map((name, idx) => {
                const isNow = idx === activeDrawerIndex;
                const isDoneThisTurn = idx < activeDrawerIndex;
                return (
                  <span
                    key={name}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border ${
                      isNow
                        ? 'bg-blue-700 text-white border-blue-700'
                        : isDoneThisTurn
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-zinc-50 text-zinc-600 border-zinc-200'
                    }`}
                  >
                    {idx + 1}. {name} {isNow ? '· En train de dessiner' : isDoneThisTurn ? '✓' : ''}
                  </span>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setStage('vote')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl cursor-pointer"
              >
                <Vote className="w-4 h-4" />
                Passer directement au vote
              </button>
              <button
                type="button"
                onClick={() => setStage('setup')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-zinc-600 bg-zinc-100 hover:bg-zinc-200 rounded-xl cursor-pointer"
              >
                Annuler la manche
              </button>
            </div>
          </div>
        )}

        {stage === 'vote' && (
          <div className="space-y-5">
            <p className="text-sm text-zinc-700">
              Discutez ensemble en regardant le dessin commun, puis touchez le suspect choisi par la majorité :
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {selectedPlayers.map((name, idx) => {
                const picked = votedIndex === idx;
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setVotedIndex(idx)}
                    className={`p-4 min-h-[60px] rounded-2xl border-2 text-base font-extrabold transition-all cursor-pointer ${
                      picked
                        ? 'bg-rose-600 text-white border-rose-600'
                        : 'bg-zinc-50 text-zinc-900 border-zinc-200 hover:border-rose-400'
                    }`}
                  >
                    {name}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setStage('result');
                playFinishSound(soundEnabled);
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[52px] text-sm font-extrabold text-white bg-zinc-950 hover:bg-zinc-800 rounded-2xl cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>Révéler le véritable Imposteur !</span>
            </button>
          </div>
        )}

        {stage === 'result' && (
          <div className="animate-card-pop space-y-5">
            <div
              className={`rounded-2xl border-2 p-6 space-y-2 ${
                votedIndex === impostorIndex
                  ? 'bg-emerald-50 border-emerald-300'
                  : 'bg-rose-50 border-rose-300'
              }`}
            >
              <p className="text-xs font-extrabold uppercase tracking-wider text-zinc-600">
                Verdict de la manche
              </p>
              <h3 className="font-display font-extrabold text-2xl sm:text-3xl text-zinc-950">
                L’Imposteur était : {impostorName} !
              </h3>
              <p className="text-base font-bold text-blue-800">
                Le mot secret était : « {secretWord} » ({secretCategoryLabel})
              </p>
              <p className="text-sm text-zinc-700 pt-1">
                {votedIndex === null
                  ? `Voyez si ${impostorName} réussit à deviner le mot secret à voix haute !`
                  : votedIndex === impostorIndex
                    ? `Bravo la famille, vous avez démasqué ${impostorName} ! Dernière chance pour ${impostorName} : s’il/elle avait deviné « ${secretWord} », c’est match nul !`
                    : `Bien joué ${impostorName}, tu as réussi à tromper toute la table !`}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={startRound}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[46px] text-sm font-extrabold text-white bg-rose-600 hover:bg-rose-700 rounded-xl cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                Nouvelle manche
              </button>
              <button
                type="button"
                onClick={onQuickSaveDrawing}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[46px] text-sm font-bold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                Photographier le dessin commun
              </button>
              <button
                type="button"
                onClick={() => setStage('setup')}
                className="inline-flex items-center gap-2 px-4 py-3 min-h-[46px] text-xs font-semibold text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-xl cursor-pointer"
              >
                Changer les joueurs
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

// ============================================================================
// 2. CADAVRE EXQUIS PLIÉ (feuille A4 pliée en 3)
// ============================================================================
export const CadavreExquisGame: React.FC<CommonPaperGameProps> = ({
  familyArtists,
  soundEnabled,
  onBackToHub,
  onQuickSaveDrawing,
}) => {
  const playerNames = useMemo(() => {
    const active = familyArtists.filter((a) => a.active).map((a) => a.name);
    return active.length >= 2 ? active : familyArtists.slice(0, 4).map((a) => a.name);
  }, [familyArtists]);

  const [withPrompts, setWithPrompts] = useState(true);
  const [stepIndex, setStepIndex] = useState<0 | 1 | 2 | 3>(0); // 0=Head, 1=Body, 2=Feet, 3=Unfold!
  const [headPrompt, setHeadPrompt] = useState(() => randomItem(CADAVRE_HEAD_PROMPTS));
  const [bodyPrompt, setBodyPrompt] = useState(() => randomItem(CADAVRE_BODY_PROMPTS));
  const [feetPrompt, setFeetPrompt] = useState(() => randomItem(CADAVRE_FEET_PROMPTS));
  const [timerSec, setTimerSec] = useState<number>(0);
  const [remainingSec, setRemainingSec] = useState<number>(0);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playFinishSound(soundEnabled);
          return 0;
        }
        if (prev <= 6) playTimerTickSound(soundEnabled);
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, soundEnabled]);

  const startTimerPreset = (sec: number) => {
    setTimerSec(sec);
    setRemainingSec(sec);
    setTimerRunning(sec > 0);
    if (sec > 0) playRerollSound(soundEnabled);
  };

  const resetAll = () => {
    setHeadPrompt(randomItem(CADAVRE_HEAD_PROMPTS));
    setBodyPrompt(randomItem(CADAVRE_BODY_PROMPTS));
    setFeetPrompt(randomItem(CADAVRE_FEET_PROMPTS));
    setStepIndex(0);
    setTimerRunning(false);
    setRemainingSec(timerSec);
    playDrawSound(soundEnabled);
  };

  const bands = [
    {
      badge: 'Zone 1 / 3 · Haut de la feuille',
      title: 'Dessinez la TÊTE !',
      prompt: headPrompt,
      onReroll: () => {
        setHeadPrompt(randomItem(CADAVRE_HEAD_PROMPTS.filter((p) => p !== headPrompt)));
        playRerollSound(soundEnabled);
      },
      foldTip:
        'Terminez en laissant 2 petits traits pour le cou juste sous le pli, puis pliez la bande vers l’arrière et passez votre feuille à droite !',
    },
    {
      badge: 'Zone 2 / 3 · Milieu de la feuille',
      title: 'Dessinez le CORPS et les BRAS !',
      prompt: bodyPrompt,
      onReroll: () => {
        setBodyPrompt(randomItem(CADAVRE_BODY_PROMPTS.filter((p) => p !== bodyPrompt)));
        playRerollSound(soundEnabled);
      },
      foldTip:
        'Partez des 2 traits du cou sans regarder la tête ! Laissez 2 petits traits dépasser sous le 2e pli pour la taille, pliez et passez à droite !',
    },
    {
      badge: 'Zone 3 / 3 · Bas de la feuille',
      title: 'Dessinez les PIEDS et le DÉCOR !',
      prompt: feetPrompt,
      onReroll: () => {
        setFeetPrompt(randomItem(CADAVRE_FEET_PROMPTS.filter((p) => p !== feetPrompt)));
        playRerollSound(soundEnabled);
      },
      foldTip:
        'Partez des 2 traits de la taille et inventez les jambes, les chaussures ou les tentacules… plus le décor autour !',
    },
  ];

  const currentBand = stepIndex < 3 ? bands[stepIndex] : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToHub}
          className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[42px] text-xs font-bold text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-50 rounded-xl cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Tous les jeux famille
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-bold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Réinitialiser le tirage</span>
          </button>
          <span className="text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-3 py-1.5 rounded-lg">
            2 à 6 joueurs · 1 feuille A4 pliée en 3 par joueur
          </span>
        </div>
      </div>

      <section className="bg-white border border-zinc-200 rounded-3xl p-5 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-indigo-700 uppercase tracking-wider">
              <FoldVertical className="w-4 h-4" />
              <span>Cadavre Exquis plié</span>
            </div>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-zinc-950">
              {stepIndex === 3
                ? '3, 2, 1… DÉPLIEZ VOS FEUILLES !'
                : currentBand?.title}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600">
              Joueurs autour de la table : <strong>{playerNames.join(', ')}</strong> · Pliez chaque feuille A4 en 3 bandes égales en accordéon.
            </p>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-700 bg-zinc-50 border border-zinc-200 px-3 py-2 rounded-xl cursor-pointer select-none">
            <input
              type="checkbox"
              checked={withPrompts}
              onChange={(e) => setWithPrompts(e.target.checked)}
              className="w-4 h-4 accent-indigo-600"
            />
            <span>Idées délirantes guidées</span>
          </label>
        </div>

        {/* 3-Band Folding Visual Progress */}
        <div className="grid grid-cols-3 gap-2">
          {['1. Tête', '2. Corps', '3. Pieds'].map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => {
                setStepIndex(idx as 0 | 1 | 2);
                setTimerRunning(false);
              }}
              className={`py-2.5 px-3 rounded-xl text-xs font-extrabold border-2 transition-colors cursor-pointer ${
                stepIndex === idx
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : stepIndex > idx
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-zinc-50 text-zinc-500 border-zinc-200'
              }`}
            >
              {label} {stepIndex > idx ? '✓' : ''}
            </button>
          ))}
        </div>

        {currentBand ? (
          <div className="space-y-5">
            {withPrompts && (
              <div className="animate-card-pop bg-indigo-50/70 border border-indigo-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                    {currentBand.badge} · Idée bonus (optionnelle)
                  </p>
                  <p className="font-display font-extrabold text-xl sm:text-2xl text-zinc-950">
                    {currentBand.prompt}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={currentBand.onReroll}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-bold text-indigo-800 bg-white border border-indigo-200 hover:bg-indigo-50 rounded-xl cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Autre idée
                </button>
              </div>
            )}

            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-sm text-amber-950 leading-relaxed">
              <strong>Astuce pliage :</strong> {currentBand.foldTip}
            </div>

            {/* Optional Mini Chrono */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-zinc-50 border border-zinc-200 rounded-2xl p-4">
              <div className="flex items-center gap-2.5">
                <Timer className="w-4 h-4 text-zinc-600" />
                <span className="text-xs font-bold text-zinc-700">Mini-chrono optionnel :</span>
                {[0, 60, 120].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => startTimerPreset(sec)}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg border cursor-pointer ${
                      timerSec === sec
                        ? 'bg-zinc-900 text-white border-zinc-900'
                        : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-100'
                    }`}
                  >
                    {sec === 0 ? 'Libre' : sec === 60 ? '1 min' : '2 min'}
                  </button>
                ))}
              </div>

              {timerSec > 0 && (
                <div className="flex items-center gap-2">
                  <span
                    className={`font-mono font-extrabold text-xl tabular-nums ${
                      remainingSec <= 10 ? 'text-red-600' : 'text-zinc-950'
                    }`}
                  >
                    {formatSec(remainingSec)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTimerRunning((r) => !r)}
                    className="p-2 rounded-lg bg-white border border-zinc-200 hover:bg-zinc-100 cursor-pointer"
                    aria-label={timerRunning ? 'Pause' : 'Reprendre'}
                  >
                    {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setRemainingSec(timerSec);
                setStepIndex((s) => (s + 1) as 0 | 1 | 2 | 3);
                if (stepIndex === 2) playFinishSound(soundEnabled);
                else playDrawSound(soundEnabled);
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[52px] text-sm font-extrabold text-white bg-indigo-600 hover:bg-indigo-700 rounded-2xl cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>
                {stepIndex === 0 && 'Têtes pliées & passées → Passer au CORPS'}
                {stepIndex === 1 && 'Corps pliés & passés → Passer aux PIEDS'}
                {stepIndex === 2 && 'Tout le monde a fini → DÉPLIER !'}
              </span>
            </button>
          </div>
        ) : (
          <div className="animate-card-pop space-y-5">
            <div className="bg-emerald-50 border-2 border-emerald-300 rounded-2xl p-6 text-center space-y-2">
              <p className="font-display font-extrabold text-2xl sm:text-3xl text-emerald-950">
                Admirez vos créatures improbables !
              </p>
              <p className="text-sm text-emerald-900">
                Donnez un prénom ridicule à chaque personnage et prenez-les en photo pour les Archives familiales !
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[46px] text-sm font-extrabold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                Nouveau Cadavre Exquis
              </button>
              <button
                type="button"
                onClick={onQuickSaveDrawing}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[46px] text-sm font-bold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                Archiver nos créatures en photo
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

// ============================================================================
// 3. LE DESSIN DICTÉ (À L'AVEUGLE)
// ============================================================================
export const DessinDicteGame: React.FC<CommonPaperGameProps> = ({
  familyArtists,
  soundEnabled,
  onBackToHub,
  onQuickSaveDrawing,
}) => {
  const players = useMemo(() => {
    const names = familyArtists.map((a) => a.name).filter(Boolean);
    return names.length >= 2 ? names : ['Owen', 'Léonie', 'Papa', 'Maman'];
  }, [familyArtists]);

  const [leaderIndex, setLeaderIndex] = useState(0);
  const [difficulty, setDifficulty] = useState<'Toutes' | 'Facile' | 'Moyen' | 'Malin'>('Toutes');
  const [subject, setSubject] = useState<DictatedSubject>(() =>
    randomItem(DICTATED_DRAWING_SUBJECTS)
  );
  const [isSecretShown, setIsSecretShown] = useState(false);
  const [checkedHints, setCheckedHints] = useState<Record<number, boolean>>({});
  const [revealedToAll, setRevealedToAll] = useState(false);
  const [durationSec, setDurationSec] = useState(180);
  const [remainingSec, setRemainingSec] = useState(180);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setRunning(false);
          playFinishSound(soundEnabled);
          return 0;
        }
        if (prev <= 5) playTimerTickSound(soundEnabled);
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, soundEnabled]);

  const pickFreshSubject = (nextDiff = difficulty) => {
    const pool =
      nextDiff === 'Toutes'
        ? DICTATED_DRAWING_SUBJECTS
        : DICTATED_DRAWING_SUBJECTS.filter((s) => s.difficulty === nextDiff);
    const filtered = pool.filter((s) => s.id !== subject.id);
    const chosen = randomItem(filtered.length > 0 ? filtered : pool);
    setSubject(chosen);
    setCheckedHints({});
    setRevealedToAll(false);
    setRunning(false);
    setRemainingSec(durationSec);
    playRerollSound(soundEnabled);
  };

  const handleNextLeader = () => {
    setLeaderIndex((i) => (i + 1) % players.length);
    setIsSecretShown(false);
    pickFreshSubject();
  };

  const leaderName = players[leaderIndex % players.length];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToHub}
          className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[42px] text-xs font-bold text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-50 rounded-xl cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Tous les jeux famille
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setIsSecretShown(false);
              pickFreshSubject();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-bold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-xl transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Réinitialiser le tirage</span>
          </button>
          <span className="text-xs font-bold text-teal-700 bg-teal-50 border border-teal-200 px-3 py-1.5 rounded-lg">
            2 à 8 joueurs · Feuille + crayon pour les dessinateurs
          </span>
        </div>
      </div>

      <section className="bg-white border border-zinc-200 rounded-3xl p-5 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-teal-700 uppercase tracking-wider">
              <Megaphone className="w-4 h-4" />
              <span>Le Dessin Dicté (À l’aveugle)</span>
            </div>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-zinc-950">
              Chef d’orchestre : {leaderName}
            </h2>
            <p className="text-sm text-zinc-600">
              {leaderName} décrit le sujet uniquement avec des <strong>formes géométriques</strong> (ronds, triangles, traits…), sans jamais dire ce que c’est !
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {players.map((p, idx) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  setLeaderIndex(idx);
                  setIsSecretShown(false);
                }}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg border cursor-pointer ${
                  idx === leaderIndex
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-zinc-50 text-zinc-700 border-zinc-200 hover:bg-zinc-100'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* Difficulty + Timer bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-zinc-50 border border-zinc-200 rounded-2xl p-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-zinc-600 mr-1">Niveau :</span>
            {(['Toutes', 'Facile', 'Moyen', 'Malin'] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  setDifficulty(d);
                  pickFreshSubject(d);
                }}
                className={`px-2.5 py-1.5 text-xs font-bold rounded-lg border cursor-pointer ${
                  difficulty === d
                    ? 'bg-zinc-900 text-white border-zinc-900'
                    : 'bg-white text-zinc-700 border-zinc-200'
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {[120, 180, 300].map((sec) => (
              <button
                key={sec}
                type="button"
                disabled={running}
                onClick={() => {
                  setDurationSec(sec);
                  setRemainingSec(sec);
                }}
                className={`px-2.5 py-1.5 text-xs font-mono font-bold rounded-lg border cursor-pointer disabled:opacity-40 ${
                  durationSec === sec
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-white text-zinc-700 border-zinc-200'
                }`}
              >
                {sec / 60} min
              </button>
            ))}
            <span
              className={`font-mono font-extrabold text-xl tabular-nums pl-2 ${
                remainingSec <= 15 ? 'text-red-600' : 'text-zinc-950'
              }`}
            >
              {formatSec(remainingSec)}
            </span>
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
            >
              {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {running ? 'Pause' : 'Go'}
            </button>
          </div>
        </div>

        {/* Secret Card for Leader */}
        {!revealedToAll ? (
          <div className="space-y-4">
            {!isSecretShown ? (
              <button
                type="button"
                onClick={() => {
                  setIsSecretShown(true);
                  playRerollSound(soundEnabled);
                }}
                className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-6 min-h-[72px] text-base font-extrabold text-white bg-zinc-950 hover:bg-zinc-800 rounded-2xl cursor-pointer"
              >
                <Eye className="w-5 h-5" />
                <span>Je suis {leaderName} · Voir le sujet secret à dicter</span>
              </button>
            ) : (
              <div className="animate-card-pop bg-teal-50/70 border-2 border-teal-300 rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-teal-800">
                      Secret de {leaderName} · {subject.category} · {subject.difficulty}
                    </p>
                    <h3 className="font-display font-extrabold text-2xl sm:text-3xl text-zinc-950">
                      {subject.word}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => pickFreshSubject()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-teal-900 bg-white border border-teal-200 hover:bg-teal-50 rounded-xl cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Autre sujet
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsSecretShown(false)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-100 rounded-xl cursor-pointer"
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                      Masquer
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold text-zinc-700">
                    Aide à la dictée (coche les étapes au fur et à mesure, sans prononcer le mot !) :
                  </p>
                  {subject.shapeHints.map((hint, idx) => {
                    const done = Boolean(checkedHints[idx]);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          setCheckedHints((prev) => ({ ...prev, [idx]: !prev[idx] }))
                        }
                        className={`w-full text-left flex items-start gap-3 p-3 rounded-xl border transition-colors cursor-pointer ${
                          done
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-950 line-through'
                            : 'bg-white border-teal-200/80 text-zinc-900 hover:bg-teal-50/40'
                        }`}
                      >
                        <span
                          className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center text-xs font-bold shrink-0 ${
                            done ? 'bg-emerald-600 text-white' : 'bg-teal-100 text-teal-800'
                          }`}
                        >
                          {done ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                        </span>
                        <span className="text-sm leading-relaxed">{hint}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setRevealedToAll(true);
                playFinishSound(soundEnabled);
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[50px] text-sm font-extrabold text-white bg-teal-700 hover:bg-teal-800 rounded-2xl cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Stop ! Montrez vos feuilles & révélez le mot</span>
            </button>
          </div>
        ) : (
          <div className="animate-card-pop space-y-5">
            <div className="bg-emerald-50 border-2 border-emerald-300 rounded-2xl p-6 text-center space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                Révélation générale
              </p>
              <h3 className="font-display font-extrabold text-3xl sm:text-4xl text-zinc-950">
                {subject.word}
              </h3>
              <p className="text-sm text-emerald-900">
                Comparez les feuilles ! Qui a trouvé ou fait le résultat le plus improbable ?
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleNextLeader}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[46px] text-sm font-extrabold text-white bg-teal-700 hover:bg-teal-800 rounded-xl cursor-pointer"
              >
                <Users className="w-4 h-4" />
                Manche suivante (Chef : {players[(leaderIndex + 1) % players.length]})
              </button>
              <button
                type="button"
                onClick={onQuickSaveDrawing}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[46px] text-sm font-bold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                Photographier les dessins
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

// ============================================================================
// 4. CHRONO ESCALADE (10 s -> 30 s -> 2 min)
// ============================================================================
const ESCALADE_STAGES = [
  {
    id: 0,
    label: 'Étape 1 · 10 secondes',
    tagline: 'Panique totale ! Juste l’essentiel en 10 secondes !',
    seconds: 10,
    accent: 'text-rose-700 bg-rose-50 border-rose-200',
  },
  {
    id: 1,
    label: 'Étape 2 · 30 secondes',
    tagline: 'Un peu plus de souffle ! On ajoute les détails clés !',
    seconds: 30,
    accent: 'text-amber-700 bg-amber-50 border-amber-200',
  },
  {
    id: 2,
    label: 'Étape 3 · 2 minutes',
    tagline: 'Chef-d’œuvre final ! Prenez le temps d’enrichir le décor !',
    seconds: 120,
    accent: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  },
] as const;

export const ChronoEscaladeGame: React.FC<CommonPaperGameProps> = ({
  soundEnabled,
  onBackToHub,
  onQuickSaveDrawing,
}) => {
  const [subject, setSubject] = useState(() => {
    const picked = pickWordWithCategory('all');
    return { word: picked.word, category: WORD_CATEGORY_LABELS[picked.category] || 'Surprise' };
  });
  const [stageIdx, setStageIdx] = useState<0 | 1 | 2>(0);
  const [remainingSec, setRemainingSec] = useState<number>(ESCALADE_STAGES[0].seconds);
  const [phase, setPhase] = useState<'ready' | 'running' | 'paused' | 'stage_done' | 'finished'>(
    'ready'
  );

  useEffect(() => {
    if (phase !== 'running') return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          playFinishSound(soundEnabled);
          setPhase(stageIdx === 2 ? 'finished' : 'stage_done');
          return 0;
        }
        if (prev <= 6) playTimerTickSound(soundEnabled);
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, stageIdx, soundEnabled]);

  const rollNewSubject = () => {
    const picked = pickWordWithCategory('all');
    setSubject({ word: picked.word, category: WORD_CATEGORY_LABELS[picked.category] || 'Surprise' });
    setStageIdx(0);
    setRemainingSec(ESCALADE_STAGES[0].seconds);
    setPhase('ready');
    playDrawSound(soundEnabled);
  };

  const goToStage = (idx: 0 | 1 | 2, autoStart = false) => {
    setStageIdx(idx);
    setRemainingSec(ESCALADE_STAGES[idx].seconds);
    setPhase(autoStart ? 'running' : 'ready');
    playRerollSound(soundEnabled);
  };

  const currentStage = ESCALADE_STAGES[stageIdx];
  const progressPct = Math.round(
    ((currentStage.seconds - remainingSec) / currentStage.seconds) * 100
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToHub}
          className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[42px] text-xs font-bold text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-50 rounded-xl cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Tous les jeux famille
        </button>

        <span className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg">
          1 à 8 joueurs · 1 feuille divisée en 3 cases
        </span>
      </div>

      <section className="bg-white border border-zinc-200 rounded-3xl p-5 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-700 uppercase tracking-wider">
              <Flame className="w-4 h-4" />
              <span>Chrono Escalade · 10 s → 30 s → 2 min</span>
            </div>
            <p className="text-xs font-semibold text-zinc-500">
              Sujet unique à dessiner 3 fois ({subject.category})
            </p>
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-zinc-950">
              {subject.word}
            </h2>
          </div>

          <button
            type="button"
            onClick={rollNewSubject}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-bold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded-xl cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-amber-600" />
            Réinitialiser le tirage
          </button>
        </div>

        {/* 3 Escalade Steps */}
        <div className="grid grid-cols-3 gap-2.5">
          {ESCALADE_STAGES.map((st, idx) => {
            const isCurrent = stageIdx === idx && phase !== 'finished';
            const isDone = idx < stageIdx || phase === 'finished' || (idx === stageIdx && phase === 'stage_done');
            return (
              <button
                key={st.id}
                type="button"
                disabled={phase === 'running'}
                onClick={() => goToStage(idx as 0 | 1 | 2, false)}
                className={`p-3 rounded-2xl border-2 text-left transition-all cursor-pointer disabled:cursor-default ${
                  isCurrent
                    ? 'bg-zinc-950 text-white border-zinc-950'
                    : isDone
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                      : 'bg-zinc-50 text-zinc-600 border-zinc-200'
                }`}
              >
                <p className="text-xs font-extrabold">{st.label}</p>
                <p className={`text-[11px] mt-0.5 ${isCurrent ? 'text-zinc-300' : 'text-zinc-500'}`}>
                  {isDone && !isCurrent ? 'Terminé ✓' : `${st.seconds} s`}
                </p>
              </button>
            );
          })}
        </div>

        {/* Big Countdown */}
        {phase !== 'finished' ? (
          <div className="rounded-3xl bg-zinc-50 border border-zinc-200 p-6 sm:p-8 text-center space-y-5">
            <span
              className={`inline-block px-3.5 py-1.5 rounded-xl border text-xs font-extrabold ${currentStage.accent}`}
            >
              {currentStage.tagline}
            </span>

            <div
              className={`font-mono font-extrabold text-6xl sm:text-7xl tracking-tight tabular-nums ${
                remainingSec <= 5 && phase === 'running' ? 'text-rose-600 animate-pulse' : 'text-zinc-950'
              }`}
            >
              {formatSec(remainingSec)}
            </div>

            <div className="w-full max-w-md mx-auto h-2.5 bg-zinc-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-500 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(0, progressPct))}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              {phase === 'stage_done' ? (
                <button
                  type="button"
                  onClick={() => goToStage((stageIdx + 1) as 0 | 1 | 2, true)}
                  className="inline-flex items-center gap-2 px-7 py-4 min-h-[54px] text-base font-extrabold text-white bg-emerald-600 hover:bg-emerald-700 rounded-2xl cursor-pointer"
                >
                  <Play className="w-5 h-5" />
                  <span>
                    Lancer {ESCALADE_STAGES[stageIdx + 1].label} !
                  </span>
                </button>
              ) : phase === 'running' ? (
                <button
                  type="button"
                  onClick={() => setPhase('paused')}
                  className="inline-flex items-center gap-2 px-7 py-4 min-h-[54px] text-base font-extrabold text-white bg-zinc-900 hover:bg-zinc-800 rounded-2xl cursor-pointer"
                >
                  <Pause className="w-5 h-5" />
                  <span>Pause</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setPhase('running')}
                  className="inline-flex items-center gap-2 px-7 py-4 min-h-[54px] text-base font-extrabold text-white bg-blue-700 hover:bg-blue-800 rounded-2xl cursor-pointer"
                >
                  <Play className="w-5 h-5" />
                  <span>
                    {phase === 'paused' ? 'Reprendre' : `C’est parti (${currentStage.label}) !`}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setRemainingSec(currentStage.seconds);
                  setPhase('ready');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-3 text-xs font-bold text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-100 rounded-xl cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Recommencer cette étape
              </button>
            </div>
          </div>
        ) : (
          <div className="animate-card-pop space-y-5">
            <div className="bg-emerald-50 border-2 border-emerald-300 rounded-2xl p-6 text-center space-y-2">
              <p className="font-display font-extrabold text-2xl sm:text-3xl text-emerald-950">
                Bravo ! Les 3 versions sont terminées !
              </p>
              <p className="text-sm text-emerald-900">
                Comparez vos dessins de <strong>10 s</strong>, <strong>30 s</strong> et <strong>2 min</strong> côte à côte — la version 10 secondes est souvent la plus drôle !
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={rollNewSubject}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[46px] text-sm font-extrabold text-white bg-amber-600 hover:bg-amber-700 rounded-xl cursor-pointer"
              >
                <Dices className="w-4 h-4" />
                Nouvelle escalade (nouveau sujet)
              </button>
              <button
                type="button"
                onClick={onQuickSaveDrawing}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[46px] text-sm font-bold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                Photographier la feuille des 3 versions
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
