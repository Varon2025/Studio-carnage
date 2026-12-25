import React, { useState } from 'react';
import {
  Check,
  KeyRound,
  Lock,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Trophy,
  Unlock,
  UserPlus,
  Users,
} from 'lucide-react';
import { AgeTier, Artist, ArtistColorKey, FamilySecurityConfig } from '../types';
import { AGE_TIERS, ARTIST_COLOR_STYLES, getAgeTierMeta } from '../data/carnageData';
import { ALLOWED_OWNER_EMAIL } from '../services/googleAuth';

interface ArtistsViewProps {
  artists: Artist[];
  isParent: boolean;
  security: FamilySecurityConfig;
  onUpdateSecurity: (patch: Partial<FamilySecurityConfig>) => void;
  onOpenProfileSwitcher: () => void;
  onUpdateArtist: (id: string, patch: Partial<Artist>) => void;
  onAddArtist: (name: string, age: number, color: ArtistColorKey) => void;
  onRemoveArtist: (id: string) => void;
  onResetScores: () => void;
  onGoToGenerator: () => void;
}

const COLOR_KEYS: ArtistColorKey[] = ['cobalt', 'crimson', 'amber', 'emerald', 'violet', 'slate'];

export const ArtistsView: React.FC<ArtistsViewProps> = ({
  artists,
  isParent,
  security,
  onUpdateSecurity,
  onOpenProfileSwitcher,
  onUpdateArtist,
  onAddArtist,
  onRemoveArtist,
  onResetScores,
  onGoToGenerator,
}) => {
  const [newName, setNewName] = useState('');
  const [newAge, setNewAge] = useState(11);
  const [newColor, setNewColor] = useState<ArtistColorKey>('amber');
  const [confirmReset, setConfirmReset] = useState(false);

  // Parent PIN editor state
  const [parentPinDraft, setParentPinDraft] = useState(security.parentPin);
  const [parentPinSaved, setParentPinSaved] = useState(false);
  const [childPinDrafts, setChildPinDrafts] = useState<Record<string, string>>(() =>
    Object.fromEntries(artists.map((a) => [a.id, a.pin ?? '']))
  );
  const [savedChildPinId, setSavedChildPinId] = useState<string | null>(null);

  const handleSubmitNew = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newName.trim();
    if (!cleaned) return;
    onAddArtist(cleaned, Math.min(99, Math.max(5, newAge)), newColor);
    setNewName('');
    setNewAge(10);
    const nextColor = COLOR_KEYS[(artists.length + 1) % COLOR_KEYS.length];
    setNewColor(nextColor);
  };

  const handleSaveParentPin = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = parentPinDraft.replace(/\D/g, '').slice(0, 4);
    if (clean.length !== 4) return;
    onUpdateSecurity({ parentPin: clean, parentPinCustomized: true });
    setParentPinDraft(clean);
    setParentPinSaved(true);
    setTimeout(() => setParentPinSaved(false), 2500);
  };

  const handleSaveChildPin = (artistId: string) => {
    const raw = (childPinDrafts[artistId] ?? '').replace(/\D/g, '').slice(0, 4);
    if (raw.length === 0) {
      onUpdateArtist(artistId, { pin: undefined });
      setChildPinDrafts((prev) => ({ ...prev, [artistId]: '' }));
      setSavedChildPinId(artistId);
      setTimeout(() => setSavedChildPinId(null), 2000);
    } else if (raw.length === 4) {
      onUpdateArtist(artistId, { pin: raw });
      setChildPinDrafts((prev) => ({ ...prev, [artistId]: raw }));
      setSavedChildPinId(artistId);
      setTimeout(() => setSavedChildPinId(null), 2000);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-zinc-500">
            Gestion des participants & tranches d’âge
          </p>
          <h1 className="text-3xl font-extrabold text-zinc-950">Les artistes de la table</h1>
          <p className="text-sm text-zinc-600 max-w-2xl">
            {isParent
              ? 'Modifiez les prénoms, l’âge exact et les codes PIN enfants : les idées de dessins et défis s’ajustent automatiquement.'
              : 'Consulte les profils et le tableau des trophées de la famille.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isParent &&
            (!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-medium text-zinc-600 hover:text-zinc-900 bg-white border border-zinc-200 hover:bg-zinc-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Remettre les points à zéro
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetScores();
                    setConfirmReset(false);
                  }}
                  className="px-3.5 py-2 min-h-[40px] text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Confirmer la remise à zéro
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-2 min-h-[40px] text-xs font-medium text-zinc-600 hover:text-zinc-900 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Annuler
                </button>
              </div>
            ))}

          <button
            type="button"
            onClick={onGoToGenerator}
            className="px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Retour au tirage
          </button>
        </div>
      </section>

      {/* Family Private Access & PIN Settings (Parent) OR Friendly Child Mode Banner */}
      {isParent ? (
        <section className="bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-zinc-100">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
                <ShieldCheck className="w-4 h-4" />
                <span>Accès familial privé & codes PIN</span>
              </div>
              <h2 className="font-display font-bold text-xl text-zinc-950">
                Contrôle Parent & accès enfants
              </h2>
              <p className="text-xs text-zinc-600">
                Google Drive est verrouillé exclusivement sur votre compte ({ALLOWED_OWNER_EMAIL}).
                Les enfants choisissent simplement leur profil sans compte Google.
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenProfileSwitcher}
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-zinc-900 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Users className="w-3.5 h-3.5" />
              Changer de profil / Verrouiller
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
            {/* Parent PIN Form */}
            <form onSubmit={handleSaveParentPin} className="space-y-2">
              <label htmlFor="parent-pin-input" className="text-xs font-semibold text-zinc-700 block">
                Code PIN Parent (4 chiffres)
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="parent-pin-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={parentPinDraft}
                  onChange={(e) => setParentPinDraft(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="0000"
                  className="w-28 px-3 py-2 min-h-[44px] text-base sm:text-sm font-mono font-bold tracking-widest text-center bg-white border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
                <button
                  type="submit"
                  disabled={parentPinDraft.length !== 4}
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] text-xs font-semibold text-white bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 rounded-xl transition-colors cursor-pointer"
                >
                  {parentPinSaved ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      Enregistré
                    </>
                  ) : (
                    <>
                      <KeyRound className="w-4 h-4" />
                      Mettre à jour
                    </>
                  )}
                </button>
              </div>
              <p className="text-xs text-zinc-500">
                Protège la suppression des dessins, la remise à zéro et les réglages.
              </p>
            </form>

            {/* Startup lock screen toggle */}
            <div className="bg-zinc-50 border border-zinc-200/80 rounded-xl p-4">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={security.requireLoginOnStart}
                  onChange={(e) =>
                    onUpdateSecurity({ requireLoginOnStart: e.target.checked })
                  }
                  className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-blue-700 focus:ring-blue-700"
                />
                <div className="space-y-0.5">
                  <span className="text-sm font-semibold text-zinc-900 block">
                    Demander « Qui dessine ? » à l’ouverture
                  </span>
                  <span className="text-xs text-zinc-500 block">
                    Idéal sur la tablette familiale pour que chaque enfant ouvre son propre profil.
                  </span>
                </div>
              </label>
            </div>
          </div>
        </section>
      ) : (
        <section className="bg-zinc-50 border border-zinc-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-zinc-500 mt-0.5 shrink-0" />
            <div className="space-y-0.5">
              <p className="text-sm font-bold text-zinc-900">Mode enfant actif</p>
              <p className="text-xs text-zinc-600">
                La modification des profils, des codes PIN et la remise à zéro des scores sont
                réservées à l’espace Parent.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenProfileSwitcher}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-white bg-zinc-900 hover:bg-zinc-800 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            Passer en mode Parent
          </button>
        </section>
      )}

      {/* Artist Cards Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {artists.map((artist) => {
          const colorStyle = ARTIST_COLOR_STYLES[artist.color];
          const tierMeta = getAgeTierMeta(artist.age);
          const draftPin = childPinDrafts[artist.id] ?? artist.pin ?? '';
          const pinChanged = draftPin !== (artist.pin ?? '');
          const pinValid = draftPin.length === 0 || draftPin.length === 4;

          return (
            <div
              key={artist.id}
              className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-5"
            >
              {/* Top row: Name + Active toggle + Delete */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-xl ${colorStyle.swatch} text-white font-display font-bold text-lg flex items-center justify-center shrink-0`}
                  >
                    {artist.name.slice(0, 1).toUpperCase() || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    {isParent ? (
                      <>
                        <label htmlFor={`name-${artist.id}`} className="sr-only">
                          Prénom de l’artiste
                        </label>
                        <input
                          id={`name-${artist.id}`}
                          type="text"
                          value={artist.name}
                          onChange={(e) => onUpdateArtist(artist.id, { name: e.target.value })}
                          className="w-full font-display font-bold text-xl text-zinc-950 bg-transparent border-b border-transparent hover:border-zinc-300 focus:border-blue-700 focus:outline-none pb-0.5"
                          placeholder="Prénom"
                        />
                      </>
                    ) : (
                      <p className="font-display font-bold text-xl text-zinc-950 truncate">
                        {artist.name}
                      </p>
                    )}
                    <p className="text-xs text-zinc-500 mt-0.5">
                      {artist.age} ans · {tierMeta.label} ({tierMeta.rangeLabel})
                    </p>
                  </div>
                </div>

                {isParent && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onUpdateArtist(artist.id, { active: !artist.active })}
                      className={`px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        artist.active
                          ? 'bg-zinc-900 text-white'
                          : 'bg-zinc-100 text-zinc-500 hover:bg-zinc-200'
                      }`}
                    >
                      {artist.active ? 'Participe' : 'En pause'}
                    </button>

                    {artists.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onRemoveArtist(artist.id)}
                        aria-label={`Supprimer ${artist.name}`}
                        className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Exact Age Stepper + Slider (Parent only) */}
              {isParent && (
                <div className="space-y-2.5 pt-3 border-t border-zinc-100">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-zinc-700">Âge exact</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateArtist(artist.id, { age: Math.max(5, artist.age - 1) })
                        }
                        aria-label="Diminuer l'âge"
                        className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center text-zinc-800 cursor-pointer"
                      >
                        <Minus className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                      </button>
                      <span className="font-mono font-bold text-lg text-zinc-950 w-16 text-center tabular-nums">
                        {artist.age} ans
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateArtist(artist.id, { age: Math.min(99, artist.age + 1) })
                        }
                        aria-label="Augmenter l'âge"
                        className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center text-zinc-800 cursor-pointer"
                      >
                        <Plus className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                      </button>
                    </div>
                  </div>

                  <input
                    type="range"
                    min={5}
                    max={25}
                    value={Math.min(25, artist.age)}
                    onChange={(e) => onUpdateArtist(artist.id, { age: Number(e.target.value) })}
                    aria-label={`Curseur d'âge pour ${artist.name}`}
                    className="w-full accent-blue-700 cursor-pointer"
                  />

                  <p className="text-xs text-zinc-600 leading-relaxed">{tierMeta.summary}</p>
                </div>
              )}

              {/* Child PIN Setup (Parent only) */}
              {isParent && (
                <div className="space-y-2 pt-3 border-t border-zinc-100">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor={`pin-${artist.id}`}
                      className="text-xs font-semibold text-zinc-700 inline-flex items-center gap-1.5"
                    >
                      {artist.pin ? (
                        <Lock className="w-3.5 h-3.5 text-blue-700" />
                      ) : (
                        <Unlock className="w-3.5 h-3.5 text-zinc-400" />
                      )}
                      Code PIN enfant (optionnel)
                    </label>

                    <div className="flex items-center gap-2">
                      <input
                        id={`pin-${artist.id}`}
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        value={draftPin}
                        onChange={(e) =>
                          setChildPinDrafts((prev) => ({
                            ...prev,
                            [artist.id]: e.target.value.replace(/\D/g, '').slice(0, 4),
                          }))
                        }
                        placeholder="Aucun"
                        className="w-24 px-2.5 py-1.5 min-h-[38px] text-base sm:text-xs font-mono font-bold tracking-widest text-center bg-zinc-50 border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                      />
                      <button
                        type="button"
                        disabled={!pinValid || !pinChanged}
                        onClick={() => handleSaveChildPin(artist.id)}
                        className="px-3 py-1.5 min-h-[38px] text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-40 rounded-lg transition-colors cursor-pointer"
                      >
                        {savedChildPinId === artist.id ? 'OK' : 'Valider'}
                      </button>
                    </div>
                  </div>
                  <p className="text-[11px] text-zinc-500">
                    {artist.pin
                      ? 'Code actif à 4 chiffres. Vide le champ puis valide pour repasser en accès direct.'
                      : 'Laisse vide pour un accès en 1 clic, ou saisis 4 chiffres pour un code secret enfant.'}
                  </p>
                </div>
              )}

              {/* Ink Color Swatches (Parent only) */}
              {isParent && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-zinc-100">
                  <span className="text-xs font-medium text-zinc-500">Couleur d’encre</span>
                  <div className="flex items-center gap-2">
                    {COLOR_KEYS.map((colorKey) => (
                      <button
                        key={colorKey}
                        type="button"
                        onClick={() => onUpdateArtist(artist.id, { color: colorKey })}
                        aria-label={ARTIST_COLOR_STYLES[colorKey].label}
                        title={ARTIST_COLOR_STYLES[colorKey].label}
                        className={`w-6 h-6 rounded-md ${ARTIST_COLOR_STYLES[colorKey].swatch} transition-transform cursor-pointer ${
                          artist.color === colorKey
                            ? 'ring-2 ring-offset-2 ring-zinc-900 scale-110'
                            : 'opacity-70 hover:opacity-100'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Personal Score & Trophies */}
              <div className="grid grid-cols-4 gap-2 pt-3 border-t border-zinc-100 text-center">
                <div>
                  <p className="font-mono font-bold text-lg text-zinc-950 tabular-nums">
                    {artist.totalPoints}
                  </p>
                  <p className="text-[11px] text-zinc-500">Points</p>
                </div>
                <div>
                  <p className="font-mono font-bold text-lg text-zinc-950 tabular-nums">
                    {artist.trophies.creativity}
                  </p>
                  <p className="text-[11px] text-zinc-500">Créativité</p>
                </div>
                <div>
                  <p className="font-mono font-bold text-lg text-zinc-950 tabular-nums">
                    {artist.trophies.laughter}
                  </p>
                  <p className="text-[11px] text-zinc-500">Fou rire</p>
                </div>
                <div>
                  <p className="font-mono font-bold text-lg text-zinc-950 tabular-nums">
                    {artist.trophies.challenge}
                  </p>
                  <p className="text-[11px] text-zinc-500">Défis</p>
                </div>
              </div>
            </div>
          );
        })}

        {/* Add Artist Card (Parent only) */}
        {isParent && (
          <form
            onSubmit={handleSubmitNew}
            className="bg-zinc-50/80 border border-dashed border-zinc-300 rounded-2xl p-6 flex flex-col justify-between gap-5"
          >
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-zinc-900 font-display font-bold text-lg">
                <UserPlus className="w-5 h-5 text-blue-700" />
                <h2>Ajouter un participant</h2>
              </div>
              <p className="text-sm text-zinc-600">
                Un parent, un copain ou un cousin veut rejoindre le concours ? Ajoutez son profil
                avec son âge.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1">
                  <label
                    htmlFor="new-artist-name"
                    className="text-xs font-medium text-zinc-600 block"
                  >
                    Prénom
                  </label>
                  <input
                    id="new-artist-name"
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Ex. : Papa, Maman, Léo..."
                    className="w-full px-3 py-2.5 text-base sm:text-sm bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="new-artist-age"
                    className="text-xs font-medium text-zinc-600 block"
                  >
                    Âge
                  </label>
                  <input
                    id="new-artist-age"
                    type="number"
                    min={5}
                    max={99}
                    value={newAge}
                    onChange={(e) => setNewAge(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-base sm:text-sm font-mono tabular-nums bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                {COLOR_KEYS.map((colorKey) => (
                  <button
                    key={colorKey}
                    type="button"
                    onClick={() => setNewColor(colorKey)}
                    aria-label={ARTIST_COLOR_STYLES[colorKey].label}
                    className={`w-6 h-6 rounded-md ${ARTIST_COLOR_STYLES[colorKey].swatch} cursor-pointer ${
                      newColor === colorKey ? 'ring-2 ring-offset-2 ring-zinc-900' : 'opacity-65'
                    }`}
                  />
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={!newName.trim()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 rounded-xl transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Ajouter à l’atelier
            </button>
          </form>
        )}
      </section>

      {/* Transparent Age-Tier Adaptation Guide */}
      <section className="pt-4 border-t border-zinc-200/80 space-y-4">
        <div className="flex items-center gap-2">
          <Trophy className="w-4 h-4 text-blue-700" />
          <h2 className="text-xl font-bold text-zinc-950">
            Comment les idées s’adaptent à chaque âge
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {(['6-9', '10-12', '13-15', '16+'] as AgeTier[]).map((tier) => {
            const meta = AGE_TIERS[tier];
            return (
              <div
                key={tier}
                className="bg-white border border-zinc-200 rounded-xl p-5 space-y-2.5"
              >
                <p className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                  {meta.rangeLabel}
                </p>
                <h3 className="font-display font-bold text-lg text-zinc-950">{meta.label}</h3>
                <p className="text-xs text-zinc-600 leading-relaxed">{meta.drawingFocus}</p>
                <p className="text-xs text-zinc-500 leading-relaxed pt-2 border-t border-zinc-100">
                  Défis : {meta.challengeFocus}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
