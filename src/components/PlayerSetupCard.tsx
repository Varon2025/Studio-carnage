import React, { useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronUp, Plus, User, UserPlus, Users, X } from 'lucide-react';
import { Artist, ArtistColorKey } from '../types';
import { ARTIST_COLOR_STYLES } from '../data/carnageData';

const COLOR_OPTIONS: ArtistColorKey[] = [
  'cobalt',
  'crimson',
  'amber',
  'emerald',
  'violet',
  'slate',
];

const PLAYER_COUNT_PRESETS = [
  { count: 1, label: '1', sub: 'Solo' },
  { count: 2, label: '2', sub: 'Duel' },
  { count: 3, label: '3', sub: 'Trio' },
  { count: 4, label: '4', sub: 'Quatuor' },
  { count: 5, label: '5', sub: '5 joueurs' },
  { count: 6, label: '6', sub: '6 joueurs' },
];

interface PlayerSetupCardProps {
  artists: Artist[];
  compact?: boolean;
  onApplySelectedArtists: (orderedArtistIds: string[]) => void;
  onCreateArtistForSlot: (
    name: string,
    age: number,
    color: ArtistColorKey,
    slotIndex: number,
    currentSlotIds: (string | null)[]
  ) => Artist;
}

export const PlayerSetupCard: React.FC<PlayerSetupCardProps> = ({
  artists,
  compact = false,
  onApplySelectedArtists,
  onCreateArtistForSlot,
}) => {
  const activeArtists = useMemo(() => {
    const active = artists.filter((a) => a.active);
    return active.length > 0 ? active : artists.slice(0, 1);
  }, [artists]);

  const [desiredCount, setDesiredCount] = useState<number>(() =>
    Math.max(1, Math.min(8, activeArtists.length))
  );
  const [expandedInCompact, setExpandedInCompact] = useState(false);

  // Track which slot currently has its inline "Créer un nouveau joueur" form open
  const [creatingSlotIndex, setCreatingSlotIndex] = useState<number | null>(null);
  const [newName, setNewName] = useState('');
  const [newAge, setNewAge] = useState<number>(10);
  const [newColor, setNewColor] = useState<ArtistColorKey>('emerald');

  // Keep desiredCount synced when external login/profile changes active artists count
  useEffect(() => {
    setDesiredCount((prev) => {
      // Only shrink/grow automatically when there are no unfilled "create new" slots pending
      if (creatingSlotIndex !== null) return prev;
      if (prev <= artists.length && activeArtists.length !== prev) {
        return Math.max(1, Math.min(8, activeArtists.length));
      }
      return prev;
    });
  }, [activeArtists.length, artists.length, creatingSlotIndex]);

  // Build slot array of length `desiredCount`: active artists first, then null for uncreated slots
  const slotIds: (string | null)[] = useMemo(() => {
    const list: (string | null)[] = [];
    for (let i = 0; i < desiredCount; i++) {
      list.push(activeArtists[i]?.id ?? null);
    }
    return list;
  }, [activeArtists, desiredCount]);

  const handleSelectCount = (nextCount: number) => {
    const clamped = Math.max(1, Math.min(8, nextCount));
    setDesiredCount(clamped);
    setCreatingSlotIndex(null);

    const currentIds = activeArtists.map((a) => a.id);
    if (clamped <= currentIds.length) {
      onApplySelectedArtists(currentIds.slice(0, clamped));
      return;
    }

    // Fill additional slots with available inactive artists first
    const chosen = [...currentIds];
    for (const candidate of artists) {
      if (chosen.length >= clamped) break;
      if (!chosen.includes(candidate.id)) {
        chosen.push(candidate.id);
      }
    }
    if (chosen.length > 0) {
      onApplySelectedArtists(chosen);
    }

    // If user chose more players than currently exist in the family list, open inline creator on first empty slot
    if (clamped > artists.length) {
      const firstEmptyIdx = chosen.length;
      setCreatingSlotIndex(firstEmptyIdx);
      setNewName('');
      setNewAge(10);
      setNewColor(COLOR_OPTIONS[(artists.length + firstEmptyIdx) % COLOR_OPTIONS.length]);
    }
  };

  const handlePickExistingForSlot = (slotIndex: number, chosenArtistId: string) => {
    if (chosenArtistId === '__new__') {
      setCreatingSlotIndex(slotIndex);
      setNewName('');
      setNewAge(10);
      setNewColor(COLOR_OPTIONS[(artists.length + slotIndex) % COLOR_OPTIONS.length]);
      return;
    }

    const nextSlots = [...slotIds];
    const existingPos = nextSlots.findIndex((id) => id === chosenArtistId);
    const previousInSlot = nextSlots[slotIndex];

    if (existingPos !== -1 && existingPos !== slotIndex) {
      // Swap players cleanly so there are never duplicate slots
      nextSlots[existingPos] = previousInSlot;
    }
    nextSlots[slotIndex] = chosenArtistId;

    const validIds = nextSlots.filter((id): id is string => Boolean(id));
    if (validIds.length > 0) {
      onApplySelectedArtists(validIds);
    }
    if (creatingSlotIndex === slotIndex) {
      setCreatingSlotIndex(null);
    }
  };

  const handleSubmitNewArtist = (e: React.FormEvent, slotIndex: number) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const safeAge = Math.max(3, Math.min(110, Math.round(Number(newAge) || 10)));
    onCreateArtistForSlot(trimmed, safeAge, newColor, slotIndex, slotIds);
    setNewName('');

    // If another slot is still empty, move inline creation directly to the next empty slot
    const nextEmpty = slotIds.findIndex((id, idx) => idx > slotIndex && !id);
    if (nextEmpty !== -1) {
      setCreatingSlotIndex(nextEmpty);
      setNewColor(COLOR_OPTIONS[(artists.length + 1 + nextEmpty) % COLOR_OPTIONS.length]);
    } else {
      setCreatingSlotIndex(null);
    }
  };

  const modeSummary =
    activeArtists.length === 1
      ? `Solo · ${activeArtists[0].name}`
      : activeArtists.length === 2
        ? `Duel · ${activeArtists[0].name} VS ${activeArtists[1].name}`
        : `${activeArtists.length} joueurs · ${activeArtists.map((a) => a.name).join(', ')}`;

  // Compact bar for Steps 1, 2, 3 (expands smoothly on tap to change count or players anytime)
  if (compact && !expandedInCompact) {
    return (
      <div className="bg-white border border-zinc-200 rounded-2xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-900">
            {activeArtists.length === 1 ? (
              <User className="w-4 h-4 text-blue-700" />
            ) : (
              <Users className="w-4 h-4 text-blue-700" />
            )}
            <span>
              {activeArtists.length} joueur{activeArtists.length > 1 ? 's' : ''}
            </span>
          </span>

          <div className="flex flex-wrap items-center gap-1.5">
            {activeArtists.map((artist, idx) => {
              const colorStyle = ARTIST_COLOR_STYLES[artist.color];
              return (
                <span
                  key={artist.id}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold ${colorStyle.softBg} ${colorStyle.border} text-zinc-950`}
                >
                  <span className="text-[10px] font-mono opacity-65">J{idx + 1}</span>
                  <span className={`w-2 h-2 rounded-full ${colorStyle.swatch}`} />
                  <span>{artist.name}</span>
                  <span className="text-[10px] font-mono opacity-65">{artist.age}a</span>
                </span>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setExpandedInCompact(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[34px] rounded-xl bg-zinc-100 hover:bg-zinc-200 text-xs font-bold text-zinc-800 transition-colors cursor-pointer shrink-0"
        >
          <span>Modifier les joueurs</span>
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <section
      aria-label="Choix du nombre de joueurs et des participants"
      className="bg-white border-2 border-blue-200 rounded-3xl p-4 sm:p-6 space-y-5 shadow-xs"
    >
      {/* Top Row: Step Question + Live Summary */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-700 flex items-center gap-1.5">
            {desiredCount === 1 ? <User className="w-4 h-4" /> : <Users className="w-4 h-4" />}
            <span>Pour commencer · Qui dessine aujourd’hui ?</span>
          </p>
          <h2 className="font-display font-extrabold text-lg sm:text-xl text-zinc-950">
            Combien de joueurs participent ?
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-xs font-bold text-blue-800">
            {modeSummary}
          </span>
          {compact && (
            <button
              type="button"
              onClick={() => setExpandedInCompact(false)}
              className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[34px] rounded-xl bg-zinc-100 hover:bg-zinc-200 text-xs font-bold text-zinc-700 cursor-pointer"
            >
              <span>Réduire</span>
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Player Count Selector (1, 2, 3, 4, 5, 6+) */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        {PLAYER_COUNT_PRESETS.map((preset) => {
          const isSelected = desiredCount === preset.count;
          return (
            <button
              key={preset.count}
              type="button"
              onClick={() => handleSelectCount(preset.count)}
              className={`flex flex-col items-center justify-center py-2.5 px-2 min-h-[58px] rounded-2xl border-2 transition-all cursor-pointer ${
                isSelected
                  ? 'bg-zinc-950 border-zinc-950 text-white shadow-xs scale-[1.01]'
                  : 'bg-zinc-50 border-zinc-200 text-zinc-800 hover:border-blue-400 hover:bg-blue-50/40'
              }`}
            >
              <span className="font-display font-extrabold text-xl leading-none">
                {preset.label}
              </span>
              <span
                className={`text-[11px] font-semibold mt-1 ${
                  isSelected ? 'text-blue-300' : 'text-zinc-500'
                }`}
              >
                {preset.sub}
              </span>
            </button>
          );
        })}
      </div>

      {/* Dynamic Numbered Player Slots: Joueur 1, Joueur 2, Joueur 3... */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold text-zinc-600">
            {desiredCount === 1
              ? 'Choisis ton joueur dans la liste ou crée un nouveau profil :'
              : `Choisis chacun des ${desiredCount} joueurs (dans la liste ou en créant un nouveau) :`}
          </p>
          {artists.length < 10 && (
            <button
              type="button"
              onClick={() => {
                const targetSlot = slotIds.findIndex((id) => !id);
                const idx = targetSlot !== -1 ? targetSlot : desiredCount - 1;
                setCreatingSlotIndex(idx);
                setNewName('');
                setNewAge(10);
                setNewColor(COLOR_OPTIONS[(artists.length + idx) % COLOR_OPTIONS.length]);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:text-blue-900 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>+ Nouveau joueur</span>
            </button>
          )}
        </div>

        <div
          className={`grid grid-cols-1 gap-3 ${
            desiredCount === 1
              ? 'max-w-lg'
              : desiredCount === 2
                ? 'sm:grid-cols-2'
                : 'sm:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {slotIds.map((assignedId, idx) => {
            const artist = assignedId ? artists.find((a) => a.id === assignedId) ?? null : null;
            const colorStyle = artist ? ARTIST_COLOR_STYLES[artist.color] : null;
            const isCreatingHere = creatingSlotIndex === idx;

            return (
              <div
                key={`player-slot-${idx}`}
                className={`rounded-2xl border p-3.5 space-y-3 transition-colors ${
                  artist && colorStyle
                    ? `${colorStyle.softBg} ${colorStyle.border}`
                    : 'bg-zinc-50 border-dashed border-zinc-300'
                }`}
              >
                {/* Slot Header */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-lg text-xs font-display font-extrabold flex items-center justify-center shrink-0 ${
                        artist && colorStyle
                          ? `${colorStyle.swatch} text-white`
                          : 'bg-zinc-900 text-white'
                      }`}
                    >
                      J{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                        Joueur {idx + 1}
                      </p>
                      <p className="font-display font-extrabold text-sm text-zinc-950 truncate">
                        {artist ? `${artist.name} (${artist.age} ans)` : 'À choisir ou créer'}
                      </p>
                    </div>
                  </div>

                  {!isCreatingHere && artists.length < 10 && (
                    <button
                      type="button"
                      onClick={() => {
                        setCreatingSlotIndex(idx);
                        setNewName('');
                        setNewAge(10);
                        setNewColor(COLOR_OPTIONS[(artists.length + idx) % COLOR_OPTIONS.length]);
                      }}
                      title={`Créer un nouveau profil pour Joueur ${idx + 1}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[32px] rounded-lg bg-white hover:bg-zinc-950 text-zinc-700 hover:text-white border border-zinc-200 text-[11px] font-bold transition-colors cursor-pointer shrink-0"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Nouveau</span>
                    </button>
                  )}
                </div>

                {/* Picker from existing artists */}
                {!isCreatingHere && (
                  <div className="space-y-2">
                    <select
                      aria-label={`Choisir Joueur ${idx + 1}`}
                      value={artist?.id ?? ''}
                      onChange={(e) => handlePickExistingForSlot(idx, e.target.value)}
                      className="w-full px-3 py-2 min-h-[40px] rounded-xl bg-white border border-zinc-300 text-xs font-bold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-600 cursor-pointer"
                    >
                      {!artist && (
                        <option value="" disabled>
                          — Choisir dans la liste —
                        </option>
                      )}
                      {artists.map((option) => {
                        const usedInOtherSlot = slotIds.findIndex(
                          (sid, sIdx) => sIdx !== idx && sid === option.id
                        );
                        return (
                          <option key={option.id} value={option.id}>
                            {option.name} ({option.age} ans)
                            {usedInOtherSlot !== -1 ? ` · actuellement J${usedInOtherSlot + 1}` : ''}
                          </option>
                        );
                      })}
                      {artists.length < 10 && (
                        <option value="__new__">+ Créer un nouveau joueur…</option>
                      )}
                    </select>
                  </div>
                )}

                {/* Inline New Player Creator */}
                {isCreatingHere && (
                  <form
                    onSubmit={(e) => handleSubmitNewArtist(e, idx)}
                    className="bg-white border border-blue-200 rounded-xl p-3 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-bold text-blue-700 uppercase tracking-wider">
                        Nouveau Joueur {idx + 1}
                      </p>
                      <button
                        type="button"
                        onClick={() => setCreatingSlotIndex(null)}
                        aria-label="Annuler"
                        className="p-1 text-zinc-400 hover:text-zinc-900 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-[1fr_76px] gap-2">
                      <input
                        type="text"
                        required
                        maxLength={24}
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        placeholder="Prénom (ex: Léo)"
                        className="px-2.5 py-2 min-h-[38px] rounded-lg border border-zinc-300 text-xs font-semibold text-zinc-950 focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                      <input
                        type="number"
                        min={3}
                        max={110}
                        value={newAge}
                        onChange={(e) => setNewAge(Number(e.target.value))}
                        aria-label="Âge"
                        placeholder="Âge"
                        className="px-2.5 py-2 min-h-[38px] rounded-lg border border-zinc-300 text-xs font-mono font-bold text-zinc-950 text-center focus:outline-none focus:ring-2 focus:ring-blue-600"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {COLOR_OPTIONS.map((c) => {
                          const style = ARTIST_COLOR_STYLES[c];
                          const picked = newColor === c;
                          return (
                            <button
                              key={c}
                              type="button"
                              onClick={() => setNewColor(c)}
                              aria-label={`Couleur ${c}`}
                              className={`w-6 h-6 rounded-full ${style.swatch} flex items-center justify-center transition-transform cursor-pointer ${
                                picked ? 'ring-2 ring-offset-1 ring-zinc-950 scale-110' : 'opacity-70 hover:opacity-100'
                              }`}
                            >
                              {picked && <Check className="w-3 h-3 text-white" />}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="submit"
                        disabled={!newName.trim()}
                        className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[34px] rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-40 text-white text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Créer</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
