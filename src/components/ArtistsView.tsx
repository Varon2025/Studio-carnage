import React, { useState } from 'react';
import {
  Check,
  FolderOpen,
  KeyRound,
  Lock,
  Minus,
  Pencil,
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
  onAddArtist: (
    name: string,
    age: number,
    color: ArtistColorKey,
    access?: { pin?: string; password?: string },
    role?: 'child' | 'parent'
  ) => void;
  onRemoveArtist: (id: string) => void;
  onResetScores: () => void;
  onGoToGenerator: () => void;
}

type ChildAccessMode = 'free' | 'pin' | 'password';

const COLOR_KEYS: ArtistColorKey[] = ['cobalt', 'crimson', 'amber', 'emerald', 'violet', 'slate'];

function getCurrentAccessMode(artist: Artist): ChildAccessMode {
  if (artist.password?.trim()) return 'password';
  if (artist.pin && artist.pin.length === 4) return 'pin';
  return 'free';
}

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
  // New player form state
  const [newName, setNewName] = useState('');
  const [newAge, setNewAge] = useState(11);
  const [newRole, setNewRole] = useState<'child' | 'parent'>('child');
  const [newColor, setNewColor] = useState<ArtistColorKey>('amber');
  const [newAccessMode, setNewAccessMode] = useState<ChildAccessMode>('free');
  const [newAccessSecret, setNewAccessSecret] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  // Parent PIN editor state
  const [parentPinDraft, setParentPinDraft] = useState(security.parentPin);
  const [parentPinSaved, setParentPinSaved] = useState(false);

  // Per-child access editor drafts
  const [accessModeDrafts, setAccessModeDrafts] = useState<Record<string, ChildAccessMode>>({});
  const [accessSecretDrafts, setAccessSecretDrafts] = useState<Record<string, string>>({});
  const [savedAccessId, setSavedAccessId] = useState<string | null>(null);

  const getDraftMode = (artist: Artist): ChildAccessMode =>
    accessModeDrafts[artist.id] ?? getCurrentAccessMode(artist);

  const getDraftSecret = (artist: Artist): string => {
    if (accessSecretDrafts[artist.id] !== undefined) return accessSecretDrafts[artist.id];
    const mode = getDraftMode(artist);
    if (mode === 'pin') return artist.pin ?? '';
    if (mode === 'password') return artist.password ?? '';
    return '';
  };

  const handleSelectChildAccessMode = (artist: Artist, mode: ChildAccessMode) => {
    setAccessModeDrafts((prev) => ({ ...prev, [artist.id]: mode }));
    if (mode === 'free') {
      setAccessSecretDrafts((prev) => ({ ...prev, [artist.id]: '' }));
      onUpdateArtist(artist.id, { pin: undefined, password: undefined });
      setSavedAccessId(artist.id);
      setTimeout(() => setSavedAccessId(null), 1800);
    } else if (mode === 'pin') {
      setAccessSecretDrafts((prev) => ({ ...prev, [artist.id]: artist.pin ?? '' }));
    } else {
      setAccessSecretDrafts((prev) => ({ ...prev, [artist.id]: artist.password ?? '' }));
    }
  };

  const handleSaveChildAccess = (artist: Artist) => {
    const mode = getDraftMode(artist);
    const raw = getDraftSecret(artist);

    if (mode === 'free') {
      onUpdateArtist(artist.id, { pin: undefined, password: undefined });
      setSavedAccessId(artist.id);
      setTimeout(() => setSavedAccessId(null), 2000);
      return;
    }

    if (mode === 'pin') {
      const cleanPin = raw.replace(/\D/g, '').slice(0, 4);
      if (cleanPin.length !== 4) return;
      onUpdateArtist(artist.id, { pin: cleanPin, password: undefined });
      setAccessSecretDrafts((prev) => ({ ...prev, [artist.id]: cleanPin }));
      setSavedAccessId(artist.id);
      setTimeout(() => setSavedAccessId(null), 2000);
      return;
    }

    const cleanPassword = raw.trim();
    if (cleanPassword.length < 2) return;
    onUpdateArtist(artist.id, { password: cleanPassword, pin: undefined });
    setAccessSecretDrafts((prev) => ({ ...prev, [artist.id]: cleanPassword }));
    setSavedAccessId(artist.id);
    setTimeout(() => setSavedAccessId(null), 2000);
  };

  const handleSubmitNew = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newName.trim();
    if (!cleaned) return;

    let access: { pin?: string; password?: string } | undefined;
    if (newAccessMode === 'pin') {
      const cleanPin = newAccessSecret.replace(/\D/g, '').slice(0, 4);
      if (cleanPin.length !== 4) return;
      access = { pin: cleanPin };
    } else if (newAccessMode === 'password') {
      const cleanPwd = newAccessSecret.trim();
      if (cleanPwd.length < 2) return;
      access = { password: cleanPwd };
    }

    onAddArtist(cleaned, Math.min(99, Math.max(4, Math.round(newAge) || 10)), newColor, access, newRole);
    setNewName('');
    setNewAge(10);
    setNewRole('child');
    setNewAccessMode('free');
    setNewAccessSecret('');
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

  const canSubmitNewPlayer =
    Boolean(newName.trim()) &&
    (newAccessMode === 'free' ||
      (newAccessMode === 'pin' && newAccessSecret.replace(/\D/g, '').length === 4) ||
      (newAccessMode === 'password' && newAccessSecret.trim().length >= 2));

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-zinc-500">
            Gestion des participants, accès & dossiers de rangement
          </p>
          <h1 className="text-3xl font-extrabold text-zinc-950">Les artistes de la table</h1>
          <p className="text-sm text-zinc-600 max-w-2xl">
            {isParent
              ? 'Configurez les codes PIN ou mots de passe de chaque enfant, ajoutez des joueurs et gérez les âges : chaque joueur dispose automatiquement de son propre dossier de dessins.'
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

      {/* Family Private Access & Child PIN/Password Manager (Parent) OR Friendly Child Mode Banner */}
      {isParent ? (
        <section className="bg-white border-2 border-zinc-200 rounded-2xl p-5 sm:p-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-zinc-100">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
                <ShieldCheck className="w-4 h-4" />
                <span>Contrôle Parent · Codes PIN, mots de passe & dossiers</span>
              </div>
              <h2 className="font-display font-bold text-xl text-zinc-950">
                Configurer les accès enfants & parents
              </h2>
              <p className="text-xs text-zinc-600">
                Google Drive reste lié uniquement au compte Parent ({ALLOWED_OWNER_EMAIL}). Chaque
                enfant ou joueur ajouté se connecte avec son prénom (+ code PIN 4 chiffres ou mot de
                passe au choix) et possède automatiquement son sous-dossier{' '}
                <strong className="text-zinc-900">dessins / Prénom</strong>.
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenProfileSwitcher}
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-zinc-900 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Users className="w-3.5 h-3.5" />
              Tester l’écran de connexion
            </button>
          </div>

          {/* Quick Overview of All Players' Access & Drive Folders */}
          <div className="space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
              Accès rapides & dossiers de rangement ({artists.length} joueurs)
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {artists.map((artist) => {
                const colorStyle = ARTIST_COLOR_STYLES[artist.color];
                const mode = getCurrentAccessMode(artist);
                return (
                  <div
                    key={`summary-${artist.id}`}
                    className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-zinc-50 border border-zinc-200"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-9 h-9 rounded-xl ${colorStyle.swatch} text-white font-display font-extrabold text-sm flex items-center justify-center shrink-0`}
                      >
                        {artist.name.slice(0, 1).toUpperCase() || '?'}
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-sm text-zinc-950 truncate">{artist.name}</p>
                        <p className="text-[11px] text-zinc-500 flex items-center gap-1 truncate">
                          <FolderOpen className="w-3 h-3 text-blue-700 shrink-0" />
                          <span className="truncate">dessins / {artist.name || 'Famille'}</span>
                        </p>
                      </div>
                    </div>

                    <span
                      className={`text-[11px] font-bold shrink-0 inline-flex items-center gap-1 ${
                        mode === 'free' ? 'text-emerald-700' : 'text-blue-700'
                      }`}
                    >
                      {mode === 'pin' ? (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          PIN actif
                        </>
                      ) : mode === 'password' ? (
                        <>
                          <KeyRound className="w-3.5 h-3.5" />
                          Mot de passe
                        </>
                      ) : (
                        <>
                          <Unlock className="w-3.5 h-3.5" />
                          Accès direct
                        </>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start pt-2 border-t border-zinc-100">
            {/* Parent PIN Form */}
            <form onSubmit={handleSaveParentPin} className="space-y-2">
              <label
                htmlFor="parent-pin-input"
                className="text-xs font-semibold text-zinc-700 block"
              >
                Code PIN Parent hors ligne (4 chiffres)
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
                Permet d’ouvrir l’espace Parent même sans connexion Google.
              </p>
            </form>

            {/* Startup lock screen toggle */}
            <div className="bg-zinc-50 border border-zinc-200/80 rounded-xl p-4">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={security.requireLoginOnStart}
                  onChange={(e) => onUpdateSecurity({ requireLoginOnStart: e.target.checked })}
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
        <section className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-amber-700 mt-0.5 shrink-0" />
            <div className="space-y-0.5">
              <p className="text-sm font-bold text-zinc-950">Mode enfant actif — édition verrouillée</p>
              <p className="text-xs text-zinc-700">
                Passez sur le profil <strong>Papa</strong> ou <strong>Maman</strong> pour modifier les
                prénoms, âges, rôles, codes d’accès ou ajouter un joueur.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenProfileSwitcher}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-white bg-zinc-900 hover:bg-zinc-800 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            Passer sur Papa / Maman
          </button>
        </section>
      )}

      {/* Artist Cards Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {artists.map((artist) => {
          const colorStyle = ARTIST_COLOR_STYLES[artist.color];
          const tierMeta = getAgeTierMeta(artist.age);
          const draftMode = getDraftMode(artist);
          const draftSecret = getDraftSecret(artist);
          const currentMode = getCurrentAccessMode(artist);
          const currentSecret =
            currentMode === 'pin' ? artist.pin ?? '' : currentMode === 'password' ? artist.password ?? '' : '';
          const accessValid =
            draftMode === 'free' ||
            (draftMode === 'pin' && draftSecret.replace(/\D/g, '').length === 4) ||
            (draftMode === 'password' && draftSecret.trim().length >= 2);
          const accessChanged = draftMode !== currentMode || draftSecret.trim() !== currentSecret;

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
                      <div className="space-y-1">
                        <label htmlFor={`name-${artist.id}`} className="sr-only">
                          Prénom de l’artiste
                        </label>
                        <div className="relative flex items-center">
                          <input
                            id={`name-${artist.id}`}
                            type="text"
                            value={artist.name}
                            onChange={(e) => onUpdateArtist(artist.id, { name: e.target.value })}
                            className="w-full font-display font-bold text-lg sm:text-xl text-zinc-950 bg-zinc-50 border border-zinc-300 hover:border-zinc-400 focus:bg-white focus:border-blue-700 focus:ring-2 focus:ring-blue-700/20 focus:outline-none rounded-lg pl-2.5 pr-8 py-1"
                            placeholder="Prénom"
                          />
                          <Pencil
                            className="w-3.5 h-3.5 text-zinc-400 absolute right-2.5 pointer-events-none"
                            aria-hidden="true"
                          />
                        </div>
                      </div>
                    ) : (
                      <p className="font-display font-bold text-xl text-zinc-950 truncate">
                        {artist.name}
                      </p>
                    )}
                    <p className="text-xs text-zinc-500 mt-1">
                      {artist.age} ans · {artist.role === 'parent' ? 'Parent' : 'Enfant / Joueur'} ·{' '}
                      {tierMeta.label} ({tierMeta.rangeLabel})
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

              {/* Exact Age Input + Stepper + Full 4-99 Slider + Role Toggle (Parent only) */}
              {isParent && (
                <div className="space-y-3 pt-3 border-t border-zinc-100">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label htmlFor={`age-${artist.id}`} className="text-xs font-semibold text-zinc-700">
                      Âge exact
                    </label>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateArtist(artist.id, { age: Math.max(4, artist.age - 1) })
                        }
                        aria-label="Diminuer l'âge"
                        className="w-10 h-10 sm:w-8 sm:h-8 rounded-lg bg-zinc-100 hover:bg-zinc-200 flex items-center justify-center text-zinc-800 cursor-pointer"
                      >
                        <Minus className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                      </button>
                      <div className="inline-flex items-center gap-1 bg-zinc-50 border border-zinc-300 rounded-lg px-2 py-1 focus-within:ring-2 focus-within:ring-blue-700 focus-within:bg-white">
                        <input
                          id={`age-${artist.id}`}
                          type="number"
                          min={4}
                          max={99}
                          value={artist.age}
                          onChange={(e) => {
                            const raw = parseInt(e.target.value, 10);
                            if (Number.isFinite(raw)) {
                              onUpdateArtist(artist.id, {
                                age: Math.min(99, Math.max(4, raw)),
                              });
                            }
                          }}
                          className="w-11 font-mono font-bold text-base text-zinc-950 text-center tabular-nums bg-transparent focus:outline-none"
                        />
                        <span className="text-xs font-medium text-zinc-500">ans</span>
                      </div>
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
                    min={4}
                    max={99}
                    value={Math.min(99, Math.max(4, artist.age))}
                    onChange={(e) => onUpdateArtist(artist.id, { age: Number(e.target.value) })}
                    aria-label={`Curseur d'âge pour ${artist.name}`}
                    className="w-full accent-blue-700 cursor-pointer"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-xs font-semibold text-zinc-700">Rôle du profil</span>
                    <div className="inline-flex bg-zinc-100 rounded-lg p-0.5 gap-0.5">
                      <button
                        type="button"
                        onClick={() => onUpdateArtist(artist.id, { role: 'child' })}
                        className={`px-2.5 py-1.5 min-h-[34px] rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                          (artist.role ?? 'child') === 'child'
                            ? 'bg-white text-zinc-950 shadow-xs'
                            : 'text-zinc-600 hover:text-zinc-950'
                        }`}
                      >
                        Enfant / Joueur
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateArtist(artist.id, { role: 'parent' })}
                        className={`px-2.5 py-1.5 min-h-[34px] rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                          artist.role === 'parent'
                            ? 'bg-zinc-900 text-white shadow-xs'
                            : 'text-zinc-600 hover:text-zinc-950'
                        }`}
                      >
                        Parent
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-zinc-600 leading-relaxed">{tierMeta.summary}</p>
                </div>
              )}

              {/* Child Access Mode Setup: Libre | Code PIN (4 chiffres) | Mot de passe (Parent only) */}
              {isParent && (
                <div className="space-y-3 pt-3 border-t border-zinc-100">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-zinc-700 inline-flex items-center gap-1.5">
                      {currentMode === 'free' ? (
                        <Unlock className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-blue-700" />
                      )}
                      Connexion de {artist.name}
                    </span>

                    <div className="inline-flex bg-zinc-100 rounded-lg p-0.5 gap-0.5">
                      {(
                        [
                          { id: 'free', label: 'Libre' },
                          { id: 'pin', label: 'Code PIN' },
                          { id: 'password', label: 'Mot de passe' },
                        ] as { id: ChildAccessMode; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectChildAccessMode(artist, opt.id)}
                          className={`px-2.5 py-1.5 min-h-[34px] rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                            draftMode === opt.id
                              ? 'bg-white text-zinc-950 shadow-xs'
                              : 'text-zinc-600 hover:text-zinc-950'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {draftMode !== 'free' && (
                    <div className="flex items-center gap-2">
                      <input
                        id={`access-${artist.id}`}
                        type="text"
                        inputMode={draftMode === 'pin' ? 'numeric' : 'text'}
                        maxLength={draftMode === 'pin' ? 4 : 32}
                        value={draftSecret}
                        onChange={(e) => {
                          const val =
                            draftMode === 'pin'
                              ? e.target.value.replace(/\D/g, '').slice(0, 4)
                              : e.target.value;
                          setAccessSecretDrafts((prev) => ({ ...prev, [artist.id]: val }));
                        }}
                        placeholder={
                          draftMode === 'pin' ? '4 chiffres (ex. 1234)' : 'Ex. dragon2026'
                        }
                        className={`flex-1 px-3 py-2 min-h-[40px] text-sm bg-zinc-50 border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 ${
                          draftMode === 'pin' ? 'font-mono font-bold tracking-widest' : 'font-medium'
                        }`}
                      />
                      <button
                        type="button"
                        disabled={!accessValid || !accessChanged}
                        onClick={() => handleSaveChildAccess(artist)}
                        className="px-4 py-2 min-h-[40px] text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-40 rounded-lg transition-colors cursor-pointer shrink-0"
                      >
                        {savedAccessId === artist.id ? 'Enregistré ✓' : 'Valider'}
                      </button>
                    </div>
                  )}

                  <p className="text-[11px] text-zinc-500">
                    {draftMode === 'free'
                      ? `Accès en 1 clic sans mot de passe. Dossier Drive : dessins / ${artist.name || 'Famille'}.`
                      : draftMode === 'pin'
                        ? 'Code secret à 4 chiffres avec gros pavé numérique sur l’écran de connexion.'
                        : 'Mot de passe texte (au moins 2 caractères) demandé à l’ouverture du profil.'}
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
                <h2>Ajouter un joueur</h2>
              </div>
              <p className="text-sm text-zinc-600">
                Ajoutez un enfant, un parent ou un copain : son profil apparaît immédiatement à la
                connexion, dans les défis et ses dessins se rangent automatiquement dans son propre
                dossier.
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
                    min={4}
                    max={99}
                    value={newAge}
                    onChange={(e) => setNewAge(Number(e.target.value))}
                    className="w-full px-3 py-2.5 text-base sm:text-sm font-mono tabular-nums bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-zinc-600">Type de profil</span>
                <div className="inline-flex bg-white border border-zinc-200 rounded-lg p-0.5 gap-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setNewRole('child');
                      if (newAge >= 18) setNewAge(10);
                    }}
                    className={`px-2.5 py-1.5 min-h-[34px] rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                      newRole === 'child'
                        ? 'bg-zinc-900 text-white'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    Enfant / Joueur
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNewRole('parent');
                      if (newAge < 18) setNewAge(38);
                    }}
                    className={`px-2.5 py-1.5 min-h-[34px] rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                      newRole === 'parent'
                        ? 'bg-zinc-900 text-white'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    Parent
                  </button>
                </div>
              </div>

              {/* Optional Access Mode right on creation */}
              <div className="space-y-2">
                <span className="text-xs font-medium text-zinc-600 block">
                  Accès au profil (optionnel)
                </span>
                <div className="inline-flex bg-white border border-zinc-200 rounded-lg p-0.5 gap-0.5">
                  {(
                    [
                      { id: 'free', label: 'Libre' },
                      { id: 'pin', label: 'Code PIN' },
                      { id: 'password', label: 'Mot de passe' },
                    ] as { id: ChildAccessMode; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setNewAccessMode(opt.id);
                        setNewAccessSecret('');
                      }}
                      className={`px-2.5 py-1.5 min-h-[34px] rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                        newAccessMode === opt.id
                          ? 'bg-zinc-900 text-white'
                          : 'text-zinc-600 hover:text-zinc-950'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {newAccessMode !== 'free' && (
                  <input
                    type="text"
                    inputMode={newAccessMode === 'pin' ? 'numeric' : 'text'}
                    maxLength={newAccessMode === 'pin' ? 4 : 32}
                    value={newAccessSecret}
                    onChange={(e) =>
                      setNewAccessSecret(
                        newAccessMode === 'pin'
                          ? e.target.value.replace(/\D/g, '').slice(0, 4)
                          : e.target.value
                      )
                    }
                    placeholder={
                      newAccessMode === 'pin'
                        ? 'Code PIN 4 chiffres (ex. 1234)'
                        : 'Mot de passe (ex. superchat)'
                    }
                    className="w-full px-3 py-2 min-h-[40px] text-sm bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                )}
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

              {newName.trim() && (
                <p className="text-xs text-blue-800 bg-blue-50 border border-blue-200 rounded-xl px-3 py-2 flex items-center gap-2">
                  <FolderOpen className="w-4 h-4 shrink-0" />
                  <span>
                    Rangement auto Google Drive : <strong>dessins / {newName.trim()}</strong> avec
                    la date devant chaque fichier.
                  </span>
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={!canSubmitNewPlayer}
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
