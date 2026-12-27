import React from 'react';
import { ArrowRight, BookOpen, Check, Dices, Repeat, Shuffle } from 'lucide-react';
import { GameModeType } from '../types';
import { GAME_MODE_CARDS } from '../data/gameModesData';
import { STUDIO_ASSETS } from '../data/carnageData';

interface GameModeMenuProps {
  activeGame: GameModeType;
  onSelectGame: (game: GameModeType) => void;
  playerCount?: number;
  title?: string;
  subtitle?: string;
}

const GAME_ICONS: Record<GameModeType, typeof Dices> = {
  classic: Dices,
  rotating_sheet: Repeat,
  word_clash: Shuffle,
  comic_3_panels: BookOpen,
};

const GAME_IMAGES: Record<GameModeType, { src: string; alt: string }> = {
  classic: {
    src: STUDIO_ASSETS.heroDesk,
    alt: 'Table de dessin familiale prête pour un concours classique avec carnets et feutres',
  },
  rotating_sheet: {
    src: STUDIO_ASSETS.gameRotatingSheet,
    alt: 'Quatre carnets de dessin disposés en cercle avec des flèches pour échanger les feuilles',
  },
  word_clash: {
    src: STUDIO_ASSETS.gameWordClash,
    alt: 'Cartes illustrées de pizza, chat karaté et skate fusée qui entrent en collision',
  },
  comic_3_panels: {
    src: STUDIO_ASSETS.gameComicStrip,
    alt: 'Carnet ouvert présentant une mini-BD rigolote en 3 cases avec un petit dinosaure',
  },
};

export const GameModeMenu: React.FC<GameModeMenuProps> = ({
  activeGame,
  onSelectGame,
  playerCount = 2,
  title = 'Choisir un jeu',
  subtitle = 'Cliquez sur une carte pour configurer vos idées',
}) => {
  const visibleCards = GAME_MODE_CARDS.filter((card) => (card.minPlayers ?? 1) <= playerCount);

  return (
    <section aria-label="Choisir le type de jeu" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-zinc-950 tracking-tight">
          {title}
        </h2>
        <p className="text-xs sm:text-sm text-zinc-500">{subtitle}</p>
      </div>

      <div
        className={`grid grid-cols-1 gap-4 sm:gap-5 ${
          visibleCards.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'
        }`}
      >
        {visibleCards.map((card) => {
          const Icon = GAME_ICONS[card.id];
          const visual = GAME_IMAGES[card.id];
          const isSelected = activeGame === card.id;

          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onSelectGame(card.id)}
              aria-pressed={isSelected}
              className={`group text-left rounded-2xl overflow-hidden border transition-all flex flex-col bg-white cursor-pointer ${
                isSelected
                  ? 'border-blue-700 ring-2 ring-blue-700/15'
                  : 'border-zinc-200 hover:border-zinc-400'
              }`}
            >
              {/* Illustrated 4:3 header */}
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-zinc-100 border-b border-zinc-100">
                <img
                  src={visual.src}
                  alt={visual.alt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                {isSelected && (
                  <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-700 text-white text-xs font-bold shadow-xs">
                    <Check className="w-3.5 h-3.5" />
                    Choisi
                  </span>
                )}
              </div>

              {/* Card Body */}
              <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <Icon className={`w-4 h-4 shrink-0 ${card.accentClass}`} />
                    <span className={card.accentClass}>{card.kicker}</span>
                  </div>

                  <h3 className="font-display font-extrabold text-lg sm:text-xl text-zinc-950 leading-snug">
                    {card.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">
                    {card.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-zinc-100 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-zinc-500 tabular-nums">
                    {card.meta}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 group-hover:translate-x-0.5 transition-transform shrink-0">
                    Choisir
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
