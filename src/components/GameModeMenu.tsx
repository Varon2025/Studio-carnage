import React from 'react';
import { BookOpen, Check, Dices, Repeat, Shuffle } from 'lucide-react';
import { GameModeType } from '../types';
import { GAME_MODE_CARDS } from '../data/gameModesData';

interface GameModeMenuProps {
  activeGame: GameModeType;
  onSelectGame: (game: GameModeType) => void;
}

const GAME_ICONS: Record<GameModeType, typeof Dices> = {
  classic: Dices,
  rotating_sheet: Repeat,
  word_clash: Shuffle,
  comic_3_panels: BookOpen,
};

export const GameModeMenu: React.FC<GameModeMenuProps> = ({ activeGame, onSelectGame }) => {
  return (
    <section aria-label="Choisir le type de jeu" className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display font-extrabold text-xl sm:text-2xl text-zinc-950 tracking-tight">
          Choisir un jeu
        </h2>
        <p className="text-xs text-zinc-500">
          4 façons de jouer en famille · changez de mode en un clic
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {GAME_MODE_CARDS.map((card) => {
          const Icon = GAME_ICONS[card.id];
          const isSelected = activeGame === card.id;

          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onSelectGame(card.id)}
              aria-pressed={isSelected}
              className={`text-left rounded-2xl p-4 sm:p-5 border transition-all flex flex-col justify-between gap-3 min-h-[144px] cursor-pointer ${
                isSelected
                  ? 'bg-white border-blue-700 ring-2 ring-blue-700/15'
                  : 'bg-white/85 border-zinc-200 hover:border-zinc-400 hover:bg-white'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                        isSelected ? 'bg-blue-700 text-white' : 'bg-zinc-100 text-zinc-700'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className={`text-xs font-semibold truncate ${card.accentClass}`}>
                      {card.kicker}
                    </span>
                  </div>

                  {isSelected && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 shrink-0">
                      <Check className="w-3.5 h-3.5" />
                      Actif
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="font-display font-bold text-base sm:text-lg text-zinc-950 leading-snug">
                    {card.title}
                  </h3>
                  <p className="text-xs text-zinc-600 leading-relaxed mt-1 line-clamp-3">
                    {card.description}
                  </p>
                </div>
              </div>

              <p className="text-[11px] font-medium text-zinc-500 pt-2 border-t border-zinc-100 tabular-nums">
                {card.meta}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
};
