import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Flame,
  FoldVertical,
  Gamepad2,
  Megaphone,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Artist } from '../types';
import { TraitRapideGame } from './TraitRapideGame';
import {
  CadavreExquisGame,
  ChronoEscaladeGame,
  DessinDicteGame,
  ImposteurDessinGame,
} from './PaperFamilyGames';

type FamilyGameId =
  | 'hub'
  | 'trait_rapide'
  | 'imposteur'
  | 'cadavre_exquis'
  | 'dessin_dicte'
  | 'chrono_escalade';

interface FamilyGamesViewProps {
  defaultPlayerName: string;
  familyArtists: Artist[];
  soundEnabled: boolean;
  isLoggingIn?: boolean;
  onGoogleLogin?: () => Promise<boolean>;
  onToggleSound: () => void;
  onBackHome: () => void;
  onQuickSaveDrawing: () => void;
}

const PAPER_GAME_CARDS: {
  id: Exclude<FamilyGameId, 'hub' | 'trait_rapide'>;
  title: string;
  players: string;
  minPlayers: number;
  duration: string;
  tagline: string;
  icon: typeof ShieldAlert;
  accentBg: string;
  accentText: string;
  accentBorder: string;
  buttonBg: string;
}[] = [
  {
    id: 'imposteur',
    title: 'L’Imposteur du Dessin',
    players: '3 à 8 joueurs',
    minPlayers: 3,
    duration: '5 min',
    tagline:
      'Tout le monde connaît le mot secret sauf 1 Imposteur ! Chacun trace 1 trait sur la même feuille, puis votez pour démasquer le bluffeur.',
    icon: ShieldAlert,
    accentBg: 'bg-rose-50',
    accentText: 'text-rose-700',
    accentBorder: 'hover:border-rose-500',
    buttonBg: 'bg-rose-600 group-hover:bg-rose-700 text-white',
  },
  {
    id: 'cadavre_exquis',
    title: 'Cadavre Exquis plié',
    players: '2 à 6 joueurs',
    minPlayers: 2,
    duration: '5 min',
    tagline:
      'Feuille A4 pliée en 3 : on dessine la tête, on plie et on passe au voisin pour le corps, puis les pieds… avant de tout déplier ensemble !',
    icon: FoldVertical,
    accentBg: 'bg-indigo-50',
    accentText: 'text-indigo-700',
    accentBorder: 'hover:border-indigo-500',
    buttonBg: 'bg-indigo-600 group-hover:bg-indigo-700 text-white',
  },
  {
    id: 'dessin_dicte',
    title: 'Le Dessin Dicté (À l’aveugle)',
    players: '2 à 8 joueurs',
    minPlayers: 2,
    duration: '3 min',
    tagline:
      'Un Chef d’orchestre voit le sujet secret et le dicte uniquement avec des formes géométriques (ronds, triangles, traits) !',
    icon: Megaphone,
    accentBg: 'bg-teal-50',
    accentText: 'text-teal-700',
    accentBorder: 'hover:border-teal-500',
    buttonBg: 'bg-teal-700 group-hover:bg-teal-800 text-white',
  },
  {
    id: 'chrono_escalade',
    title: 'Chrono Escalade (10 s → 30 s → 2 min)',
    players: '1 à 8 joueurs',
    minPlayers: 1,
    duration: '3 min',
    tagline:
      'Le même sujet dessiné 3 fois de suite : 10 secondes de panique, 30 secondes de survie, puis 2 minutes pour le chef-d’œuvre !',
    icon: Flame,
    accentBg: 'bg-amber-50',
    accentText: 'text-amber-700',
    accentBorder: 'hover:border-amber-500',
    buttonBg: 'bg-amber-600 group-hover:bg-amber-700 text-white',
  },
];

export const FamilyGamesView: React.FC<FamilyGamesViewProps> = ({
  defaultPlayerName,
  familyArtists,
  soundEnabled,
  isLoggingIn,
  onGoogleLogin,
  onToggleSound,
  onBackHome,
  onQuickSaveDrawing,
}) => {
  const [activeGame, setActiveGame] = useState<FamilyGameId>('hub');
  const activePlayerCount = Math.max(1, familyArtists.filter((a) => a.active).length);
  const isSolo = activePlayerCount === 1;
  const visiblePaperGames = isSolo
    ? PAPER_GAME_CARDS.filter((c) => c.minPlayers <= 1)
    : PAPER_GAME_CARDS;

  if (activeGame === 'trait_rapide') {
    return (
      <TraitRapideGame
        defaultPlayerName={defaultPlayerName}
        familyArtists={familyArtists}
        soundEnabled={soundEnabled}
        isLoggingIn={isLoggingIn}
        onGoogleLogin={onGoogleLogin}
        onToggleSound={onToggleSound}
        onBackToFamilyHub={() => setActiveGame('hub')}
      />
    );
  }

  if (activeGame === 'imposteur') {
    return (
      <ImposteurDessinGame
        familyArtists={familyArtists}
        soundEnabled={soundEnabled}
        onBackToHub={() => setActiveGame('hub')}
        onQuickSaveDrawing={onQuickSaveDrawing}
      />
    );
  }

  if (activeGame === 'cadavre_exquis') {
    return (
      <CadavreExquisGame
        familyArtists={familyArtists}
        soundEnabled={soundEnabled}
        onBackToHub={() => setActiveGame('hub')}
        onQuickSaveDrawing={onQuickSaveDrawing}
      />
    );
  }

  if (activeGame === 'dessin_dicte') {
    return (
      <DessinDicteGame
        familyArtists={familyArtists}
        soundEnabled={soundEnabled}
        onBackToHub={() => setActiveGame('hub')}
        onQuickSaveDrawing={onQuickSaveDrawing}
      />
    );
  }

  if (activeGame === 'chrono_escalade') {
    return (
      <ChronoEscaladeGame
        familyArtists={familyArtists}
        soundEnabled={soundEnabled}
        onBackToHub={() => setActiveGame('hub')}
        onQuickSaveDrawing={onQuickSaveDrawing}
      />
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header */}
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-700 uppercase tracking-wider">
            <Gamepad2 className="w-4 h-4" />
            <span>
              {isSolo ? 'Mode 1 joueur · Jeu solo rapide' : '5 jeux d’ambiance en famille'}
            </span>
          </div>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-zinc-950 tracking-tight leading-tight">
            {isSolo ? 'Défi rapide en solo' : 'Jeux famille'}
          </h1>
          <p className="text-sm text-zinc-600 max-w-2xl">
            {isSolo
              ? 'Un seul joueur sélectionné : voici le jeu chrono jouable en solo ! Choisis 2 joueurs ou plus sur l’Accueil pour débloquer les jeux de groupe.'
              : 'Un jeu sur smartphones (Trait Rapide) et 4 jeux rapides sur papier inspirés des meilleurs jeux de société — prêts en 1 clic autour de la table !'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleSound}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-50 cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-blue-700" />
            ) : (
              <VolumeX className="w-4 h-4 text-zinc-400" />
            )}
            <span>{soundEnabled ? 'Sons actifs' : 'Sons coupés'}</span>
          </button>

          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold text-zinc-700 bg-zinc-100 hover:bg-zinc-200 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Accueil Atelier
          </button>
        </div>
      </section>

      {/* Section 1: Paper Party Games (filtered to solo-only when 1 player) */}
      <section aria-label="Jeux sur papier autour de la table" className="space-y-3.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display font-extrabold text-xl text-zinc-950 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-blue-700" />
            <span>{isSolo ? 'Jeu rapide sur papier (1 joueur)' : 'Jeux sur papier autour de la table'}</span>
          </h2>
          <span className="text-xs text-zinc-500">1 seul écran + feuilles & feutres</span>
        </div>

        <div className={`grid grid-cols-1 gap-4 sm:gap-5 ${isSolo ? '' : 'md:grid-cols-2'}`}>
          {visiblePaperGames.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => {
                  setActiveGame(card.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`group text-left bg-white border-2 border-zinc-200 ${card.accentBorder} rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-5 transition-all cursor-pointer`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`w-11 h-11 rounded-2xl ${card.accentBg} ${card.accentText} flex items-center justify-center shrink-0`}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="text-xs font-bold text-zinc-500">
                      {card.players} · {card.duration}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="font-display font-extrabold text-xl sm:text-2xl text-zinc-950 leading-snug">
                      {card.title}
                    </h3>
                    <p className="text-sm text-zinc-600 leading-relaxed">{card.tagline}</p>
                  </div>
                </div>

                <div
                  className={`inline-flex items-center justify-center gap-2 w-full py-3 px-4 min-h-[46px] rounded-2xl text-sm font-bold transition-colors ${card.buttonBg}`}
                >
                  <span>Jouer maintenant</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section 2: Trait Rapide (uniquement à partir de 2 joueurs) */}
      {!isSolo && (
        <section aria-label="Jeu sur écrans et smartphones" className="space-y-3.5 pt-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display font-extrabold text-xl text-zinc-950 flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-amber-600" />
              <span>Jeu sur ardoises tactiles (Multi-téléphones)</span>
            </h2>
            <span className="text-xs text-zinc-500">Chacun sur son smartphone avec un code à 4 lettres</span>
          </div>

          <button
            type="button"
            onClick={() => {
              setActiveGame('trait_rapide');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="group w-full text-left bg-white border-2 border-zinc-200 hover:border-amber-500 rounded-3xl p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5 transition-all cursor-pointer"
          >
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-700 uppercase tracking-wider">
                <Users className="w-4 h-4" />
                <span>3 à 6 joueurs · 300 mots · Signal STOP !</span>
              </div>
              <h3 className="font-display font-extrabold text-2xl sm:text-3xl text-zinc-950">
                Trait Rapide
              </h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Tout le monde dessine le même mot en direct sur son écran. Le premier qui fait deviner le mot crie <strong>STOP !</strong> — les autres doivent lâcher le doigt immédiatement !
              </p>
            </div>

            <div className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[50px] rounded-2xl bg-amber-500 group-hover:bg-amber-600 text-zinc-950 text-sm font-extrabold transition-colors whitespace-nowrap shrink-0">
              <span>Lancer Trait Rapide</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>
        </section>
      )}
    </div>
  );
};
