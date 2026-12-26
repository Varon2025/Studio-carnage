import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Smartphone, Sparkles, Trophy, Users, Zap } from 'lucide-react';
import type { Artist } from '../types';
import { STUDIO_ASSETS } from '../data/carnageData';
import {
  TRAIT_RAPIDE_EASY_WORDS,
  TRAIT_RAPIDE_HARD_WORDS,
  TRAIT_RAPIDE_TOTAL_WORDS,
} from '../data/traitRapideWords';
import { TraitRapideGame } from './TraitRapideGame';

interface FamilyGamesViewProps {
  defaultPlayerName: string;
  familyArtists: Artist[];
  soundEnabled: boolean;
  onToggleSound: () => void;
  onBackHome: () => void;
}

type FamilyGameId = 'hub' | 'trait_rapide';

export const FamilyGamesView: React.FC<FamilyGamesViewProps> = ({
  defaultPlayerName,
  familyArtists,
  soundEnabled,
  onToggleSound,
  onBackHome,
}) => {
  const [selectedGame, setSelectedGame] = useState<FamilyGameId>('hub');

  if (selectedGame === 'trait_rapide') {
    return (
      <TraitRapideGame
        defaultPlayerName={defaultPlayerName}
        familyArtists={familyArtists}
        soundEnabled={soundEnabled}
        onToggleSound={onToggleSound}
        onBackToFamilyHub={() => setSelectedGame('hub')}
      />
    );
  }

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
            Option 3 · Jeux en famille
          </p>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-zinc-950 tracking-tight">
            Soirée jeux sur téléphone & tablette
          </h1>
          <p className="text-sm text-zinc-600 max-w-2xl">
            Des jeux multijoueurs rapides à lancer ensemble autour de la table, chacun sur son smartphone ou sur un seul écran partagé.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-white border border-zinc-200 hover:bg-zinc-100 text-zinc-800 text-xs font-semibold transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Retour à l’accueil</span>
        </button>
      </div>

      {/* Featured Game #1: TRAIT RAPIDE */}
      <article className="bg-white border-2 border-zinc-200 hover:border-amber-500 rounded-3xl overflow-hidden transition-colors grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5 aspect-[4/3] lg:aspect-auto bg-zinc-100 overflow-hidden">
          <img
            src={STUDIO_ASSETS.hubFamilyGames}
            alt="Quatre ardoises blanches avec feutres noirs, dessins rapides et jetons colorés sur une table en bois"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
                Jeu n°1 · Dessin & rapidité multijoueur
              </p>
              <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-zinc-950">
                Trait Rapide
              </h2>
              <p className="text-sm sm:text-base text-zinc-600 leading-relaxed">
                Un Devineur choisit <strong>Facile</strong> ou <strong>Difficile</strong> sans voir le mot. Tous les autres dessinent à toute vitesse sur leur ardoise blanche : dès que le 2e joueur appuie sur <strong>« J’AI FINI ! »</strong>, un signal <strong>STOP !</strong> fige tous les écrans !
              </p>
            </div>

            {/* Concise Specs Strip (Zero-pill clean editorial layout) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-3">
                <Users className="w-4 h-4 text-blue-700 mb-1" />
                <p className="font-display font-extrabold text-sm text-zinc-950">3 à 6 joueurs</p>
                <p className="text-[11px] text-zinc-500">Code à 4 lettres</p>
              </div>
              <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-3">
                <Sparkles className="w-4 h-4 text-emerald-700 mb-1" />
                <p className="font-display font-extrabold text-sm text-zinc-950">
                  {TRAIT_RAPIDE_TOTAL_WORDS} mots
                </p>
                <p className="text-[11px] text-zinc-500">
                  {TRAIT_RAPIDE_EASY_WORDS.length} Facile · {TRAIT_RAPIDE_HARD_WORDS.length} Difficile
                </p>
              </div>
              <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-3">
                <Zap className="w-4 h-4 text-rose-600 mb-1" />
                <p className="font-display font-extrabold text-sm text-zinc-950">Chrono humain</p>
                <p className="text-[11px] text-zinc-500">STOP ! au 2e fini</p>
              </div>
              <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-3">
                <Trophy className="w-4 h-4 text-amber-600 mb-1" />
                <p className="font-display font-extrabold text-sm text-zinc-950">20 pts / 3 tours</p>
                <p className="text-[11px] text-zinc-500">+3, +2 ou +1 pt</p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setSelectedGame('trait_rapide')}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2.5 px-7 py-4 min-h-[54px] rounded-2xl bg-amber-500 hover:bg-amber-600 active:scale-[0.98] text-zinc-950 font-display font-extrabold text-base transition-all cursor-pointer"
            >
              <Smartphone className="w-5 h-5" />
              <span>Jouer à Trait Rapide</span>
              <ArrowRight className="w-5 h-5" />
            </button>
            <p className="text-xs text-zinc-500">
              Multi-smartphones temps réel + Mode 1 écran inclus
            </p>
          </div>
        </div>
      </article>
    </div>
  );
};
