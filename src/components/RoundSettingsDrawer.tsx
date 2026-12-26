import React, { useEffect } from 'react';
import {
  Check,
  Minus,
  Plus,
  SlidersHorizontal,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  Artist,
  DistributionMode,
  GameModeType,
  GeneratorSettings,
  IntensityLevel,
} from '../types';
import { ARTIST_COLOR_STYLES, INTENSITY_LABELS } from '../data/carnageData';

interface RoundSettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  artists: Artist[];
  settings: GeneratorSettings;
  onUpdateSettings: (patch: Partial<GeneratorSettings>) => void;
  onToggleArtistActive: (artistId: string) => void;
  onUpdateArtist: (id: string, patch: Partial<Artist>) => void;
  onGoToArtists: () => void;
}

const DISTRIBUTION_OPTIONS: { value: DistributionMode; label: string; hint: string }[] = [
  {
    value: 'shared_adapted',
    label: 'Sujet commun + Défis par âge',
    hint: 'Même idée pour tous, défis adaptés à chaque âge.',
  },
  {
    value: 'shared_identical',
    label: 'Même carnage pour tous',
    hint: 'Exactement le même sujet et les mêmes défis.',
  },
  {
    value: 'custom_per_artist',
    label: 'Chacun son tirage',
    hint: 'Un sujet et des défis différents par joueur.',
  },
];

const DURATION_PRESETS = [3, 5, 8, 10, 15];

export const RoundSettingsDrawer: React.FC<RoundSettingsDrawerProps> = ({
  open,
  onClose,
  artists,
  settings,
  onUpdateSettings,
  onToggleArtistActive,
  onUpdateArtist,
  onGoToArtists,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const activeGame: GameModeType = settings.gameType ?? 'classic';
  const rotatingIntervalSec = settings.rotatingIntervalSec ?? 90;
  const rotatingPasses = settings.rotatingPasses ?? 4;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-zinc-950/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Réglages de la manche"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-t-none sm:rounded-l-3xl shadow-2xl border-t sm:border-t-0 sm:border-l border-zinc-200 max-h-[90vh] sm:max-h-screen flex flex-col overflow-hidden animate-card-pop">
        {/* Mobile grab handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <span className="w-10 h-1.5 rounded-full bg-zinc-300" aria-hidden="true" />
        </div>

        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-zinc-100 text-zinc-800 flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-4 h-4" />
            </span>
            <div>
              <h2 className="font-display font-extrabold text-lg text-zinc-950 leading-tight">
                Réglages de la manche
              </h2>
              <p className="text-xs text-zinc-500">
                Joueurs, durée, défis et niveau de carnage
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer les réglages"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {/* 1. Active players + inline age */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                Participants actifs
              </h3>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToArtists();
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
              >
                <Users className="w-3.5 h-3.5" />
                Gérer / ajouter
              </button>
            </div>

            <div className="space-y-2">
              {artists.map((artist) => {
                const colorStyle = ARTIST_COLOR_STYLES[artist.color];
                return (
                  <div
                    key={artist.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 transition-colors ${
                      artist.active
                        ? 'bg-white border-zinc-300'
                        : 'bg-zinc-50 border-zinc-200 opacity-65'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleArtistActive(artist.id)}
                      className="flex items-center gap-2.5 min-w-0 flex-1 text-left min-h-[38px] cursor-pointer"
                    >
                      <span
                        className={`w-6 h-6 rounded-md flex items-center justify-center text-white text-xs font-bold shrink-0 ${
                          artist.active ? colorStyle.swatch : 'bg-zinc-300'
                        }`}
                      >
                        {artist.active ? <Check className="w-3.5 h-3.5" /> : artist.name.slice(0, 1)}
                      </span>
                      <span className="font-semibold text-sm text-zinc-900 truncate">
                        {artist.name}
                      </span>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateArtist(artist.id, { age: Math.max(4, artist.age - 1) })
                        }
                        aria-label={`Diminuer l'âge de ${artist.name}`}
                        className="w-8 h-8 rounded-lg bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center text-zinc-700 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="number"
                        min={4}
                        max={99}
                        value={artist.age}
                        aria-label={`Âge de ${artist.name}`}
                        onChange={(e) => {
                          const raw = parseInt(e.target.value, 10);
                          if (Number.isFinite(raw)) {
                            onUpdateArtist(artist.id, { age: Math.min(99, Math.max(4, raw)) });
                          }
                        }}
                        className="w-11 py-1 font-mono text-xs font-bold text-zinc-900 text-center tabular-nums bg-zinc-50 border border-zinc-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateArtist(artist.id, { age: Math.min(99, artist.age + 1) })
                        }
                        aria-label={`Augmenter l'âge de ${artist.name}`}
                        className="w-8 h-8 rounded-lg bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center text-zinc-700 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 2. Challenges count & Intensity */}
          <section className="space-y-4 pt-4 border-t border-zinc-100">
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 block">
                Nombre de défis par joueur
              </span>
              <div className="grid grid-cols-4 gap-1.5 p-1 bg-zinc-100 rounded-xl">
                {([0, 1, 2, 3] as const).map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => onUpdateSettings({ challengeCount: count })}
                    className={`py-2.5 min-h-[42px] text-xs font-mono font-bold tabular-nums rounded-lg transition-colors cursor-pointer ${
                      settings.challengeCount === count
                        ? 'bg-white text-zinc-950 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    {count === 0 ? '0' : `+${count}`}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 block">
                Niveau de carnage
              </span>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-zinc-100 rounded-xl">
                {(['cool', 'pimente', 'carnage'] as IntensityLevel[]).map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => onUpdateSettings({ intensity: level })}
                    className={`py-2.5 px-2 min-h-[42px] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      settings.intensity === level
                        ? level === 'carnage'
                          ? 'bg-red-600 text-white'
                          : 'bg-white text-zinc-950 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    {INTENSITY_LABELS[level].label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-zinc-500">
                {INTENSITY_LABELS[settings.intensity].description}
              </p>
            </div>
          </section>

          {/* 3. Timer / Rotating Sheet Rhythm */}
          <section className="space-y-3 pt-4 border-t border-zinc-100">
            {activeGame === 'rotating_sheet' ? (
              <>
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 block">
                  Rythme Feuille Tournante
                </span>
                <div className="grid grid-cols-4 gap-1 p-1 bg-zinc-100 rounded-xl">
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
                      className={`py-2.5 text-xs font-mono font-bold rounded-lg transition-colors cursor-pointer ${
                        rotatingIntervalSec === opt.sec
                          ? 'bg-white text-zinc-950 shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-4 gap-1 p-1 bg-zinc-100 rounded-xl">
                  {[3, 4, 5, 6].map((passes) => (
                    <button
                      key={passes}
                      type="button"
                      onClick={() => onUpdateSettings({ rotatingPasses: passes })}
                      className={`py-2.5 text-xs font-mono font-bold rounded-lg transition-colors cursor-pointer ${
                        rotatingPasses === passes
                          ? 'bg-white text-zinc-950 shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      {passes} tours
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 block">
                  Durée du chrono concours
                </span>
                <div className="grid grid-cols-5 gap-1 p-1 bg-zinc-100 rounded-xl">
                  {DURATION_PRESETS.map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          defaultDurationMinutes: mins,
                          defaultDurationSeconds: mins * 60,
                        })
                      }
                      className={`py-2.5 min-h-[42px] text-xs font-mono font-bold tabular-nums rounded-lg transition-colors cursor-pointer ${
                        settings.defaultDurationMinutes === mins
                          ? 'bg-white text-zinc-950 shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      {mins}m
                    </button>
                  ))}
                </div>
              </>
            )}
          </section>

          {/* 4. Age Distribution Mode */}
          <section className="space-y-2.5 pt-4 border-t border-zinc-100">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 block">
              Équilibre des âges
            </span>
            <div className="space-y-2">
              {DISTRIBUTION_OPTIONS.map((opt) => {
                const active = settings.distributionMode === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onUpdateSettings({ distributionMode: opt.value })}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'bg-zinc-950 text-white border-zinc-950'
                        : 'bg-zinc-50 text-zinc-800 border-zinc-200 hover:bg-zinc-100'
                    }`}
                  >
                    <p className="text-xs font-bold">{opt.label}</p>
                    <p
                      className={`text-[11px] mt-0.5 ${
                        active ? 'text-zinc-300' : 'text-zinc-500'
                      }`}
                    >
                      {opt.hint}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 5. Extra Toggles */}
          <section className="space-y-3 pt-4 border-t border-zinc-100">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-500 block">
              Options du tirage & ambiance
            </span>

            <div className="grid grid-cols-2 gap-1.5 p-1 bg-zinc-100 rounded-xl">
              <button
                type="button"
                onClick={() => onUpdateSettings({ choiceCount: 3 })}
                className={`py-2 min-h-[40px] text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  settings.choiceCount === 3
                    ? 'bg-white text-zinc-950 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                3 idées au choix
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ choiceCount: 1 })}
                className={`py-2 min-h-[40px] text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  settings.choiceCount === 1
                    ? 'bg-white text-zinc-950 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                1 idée surprise
              </button>
            </div>

            <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-zinc-50 border border-zinc-200 cursor-pointer select-none">
              <span className="text-xs font-medium text-zinc-800">
                Inclure des mashups aléatoires
              </span>
              <input
                type="checkbox"
                checked={settings.allowMashups}
                onChange={(e) => onUpdateSettings({ allowMashups: e.target.checked })}
                className="w-4 h-4 rounded border-zinc-300 accent-blue-700 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-zinc-50 border border-zinc-200 cursor-pointer select-none">
              <span className="text-xs font-medium text-zinc-800">
                Imprévus rigolos pendant le chrono
              </span>
              <input
                type="checkbox"
                checked={settings.midRoundAlertsEnabled}
                onChange={(e) => onUpdateSettings({ midRoundAlertsEnabled: e.target.checked })}
                className="w-4 h-4 rounded border-zinc-300 accent-blue-700 cursor-pointer"
              />
            </label>

            <button
              type="button"
              onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
              className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 min-h-[44px] rounded-xl bg-zinc-50 border border-zinc-200 hover:bg-zinc-100 transition-colors cursor-pointer"
            >
              <span className="text-xs font-medium text-zinc-800 flex items-center gap-2">
                {settings.soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-blue-700" />
                ) : (
                  <VolumeX className="w-4 h-4 text-zinc-400" />
                )}
                <span>Effets sonores & bips du chrono</span>
              </span>
              <span className="text-xs font-bold text-zinc-700">
                {settings.soundEnabled ? 'Activés' : 'Coupés'}
              </span>
            </button>
          </section>
        </div>

        {/* Sticky Footer CTA */}
        <div className="px-5 py-4 border-t border-zinc-200 bg-white shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[48px] rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Valider les réglages
          </button>
        </div>
      </div>
    </div>
  );
};
