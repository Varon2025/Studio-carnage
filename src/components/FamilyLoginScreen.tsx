import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Cloud,
  CloudOff,
  Delete,
  Eye,
  EyeOff,
  FolderOpen,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  Plus,
  ShieldCheck,
  Sparkles,
  Unlock,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  Artist,
  ArtistColorKey,
  FamilyProfileSession,
  FamilySecurityConfig,
} from '../types';
import { ARTIST_COLOR_STYLES } from '../data/carnageData';
import { GoogleSignInButton } from './GoogleSignInButton';

interface FamilyLoginScreenProps {
  artists: Artist[];
  security: FamilySecurityConfig;
  canCancel?: boolean;
  onCancel?: () => void;
  onSelectSession: (session: FamilyProfileSession) => void;
  onAddPlayer?: (
    name: string,
    age: number,
    color: ArtistColorKey,
    role: 'child' | 'parent'
  ) => Artist | void;
  driveConnected?: boolean;
  driveUserEmail?: string | null;
  isCheckingAuth?: boolean;
  isLoggingInGoogle?: boolean;
  offlineMode?: boolean;
  onContinueOffline?: () => void;
  authNotice?: string | null;
  onGoogleLogin?: () => Promise<boolean>;
  onGoogleLogout?: () => void;
}

type PendingProfile =
  | {
      role: 'parent';
      mode: 'pin' | 'password';
      artist?: Artist;
      label: string;
      expectedSecret: string;
    }
  | {
      role: 'child';
      mode: 'pin' | 'password';
      artist: Artist;
      expectedSecret: string;
    };

const KEYPAD_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
const PLAYER_COLORS: ArtistColorKey[] = ['cobalt', 'crimson', 'amber', 'emerald', 'violet', 'slate'];

export const FamilyLoginScreen: React.FC<FamilyLoginScreenProps> = ({
  artists,
  security,
  canCancel = false,
  onCancel,
  onSelectSession,
  onAddPlayer,
  driveConnected = false,
  driveUserEmail = null,
  isCheckingAuth = false,
  isLoggingInGoogle = false,
  offlineMode = false,
  onContinueOffline,
  authNotice = null,
  onGoogleLogin,
  onGoogleLogout,
}) => {
  const [pending, setPending] = useState<PendingProfile | null>(null);
  const [enteredPin, setEnteredPin] = useState('');
  const [enteredPassword, setEnteredPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Quick "Add player" inline drawer on Step 2
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAge, setNewAge] = useState(10);
  const [newRole, setNewRole] = useState<'child' | 'parent'>('child');
  const [newColor, setNewColor] = useState<ArtistColorKey>('amber');

  const isParentArtist = (artist: Artist) =>
    artist.role === 'parent' ||
    artist.name.trim().toLowerCase() === 'papa' ||
    artist.name.trim().toLowerCase() === 'maman';

  const handleChoosePlayer = (artist: Artist) => {
    const parentFlag = isParentArtist(artist);
    const password = artist.password?.trim() || '';
    const pin = artist.pin?.trim() || '';

    if (parentFlag) {
      if (password) {
        setPending({
          role: 'parent',
          mode: 'password',
          artist,
          label: artist.name,
          expectedSecret: password,
        });
        setEnteredPassword('');
        setShowPassword(false);
        setErrorMsg('');
        return;
      }

      const expectedPin = pin.length === 4 ? pin : security.parentPinCustomized ? security.parentPin : '';
      if (expectedPin) {
        setPending({
          role: 'parent',
          mode: 'pin',
          artist,
          label: artist.name,
          expectedSecret: expectedPin,
        });
        setEnteredPin('');
        setErrorMsg('');
        return;
      }

      onSelectSession({ role: 'parent', artistId: artist.id, displayName: artist.name });
      return;
    }

    if (password) {
      setPending({ role: 'child', mode: 'password', artist, expectedSecret: password });
      setEnteredPassword('');
      setShowPassword(false);
      setErrorMsg('');
      return;
    }

    if (pin && pin.length === 4) {
      setPending({ role: 'child', mode: 'pin', artist, expectedSecret: pin });
      setEnteredPin('');
      setErrorMsg('');
      return;
    }

    onSelectSession({ role: 'child', artistId: artist.id });
  };

  const handlePrimaryGoogleLogin = async () => {
    if (!onGoogleLogin) return;
    await onGoogleLogin();
    // Stay on Step 2 so the user immediately picks Owen, Léonie, Papa, Maman or another player!
  };

  const handleDigit = (digit: string) => {
    if (!pending || pending.mode !== 'pin' || enteredPin.length >= 4) return;
    const next = enteredPin + digit;
    setEnteredPin(next);
    setErrorMsg('');

    if (next.length === 4) {
      if (next === pending.expectedSecret) {
        if (pending.role === 'parent') {
          onSelectSession({
            role: 'parent',
            artistId: pending.artist?.id,
            displayName: pending.artist?.name ?? 'Parent',
          });
        } else {
          onSelectSession({ role: 'child', artistId: pending.artist.id });
        }
      } else {
        setErrorMsg('Code incorrect, essaie encore !');
        setTimeout(() => {
          setEnteredPin('');
        }, 380);
      }
    }
  };

  const handleBackspace = () => {
    setEnteredPin((prev) => prev.slice(0, -1));
    setErrorMsg('');
  };

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pending || pending.mode !== 'password') return;
    if (enteredPassword.trim() === pending.expectedSecret) {
      if (pending.role === 'parent') {
        onSelectSession({
          role: 'parent',
          artistId: pending.artist?.id,
          displayName: pending.artist?.name ?? 'Parent',
        });
      } else {
        onSelectSession({ role: 'child', artistId: pending.artist.id });
      }
    } else {
      setErrorMsg('Mot de passe incorrect, essaie encore !');
    }
  };

  const handleQuickAddPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newName.trim();
    if (!cleaned || !onAddPlayer) return;
    const safeAge = Math.min(99, Math.max(4, Math.round(Number(newAge) || (newRole === 'parent' ? 38 : 10))));
    const created = onAddPlayer(cleaned, safeAge, newColor, newRole);
    setNewName('');
    setShowAddForm(false);
    if (created) {
      if (newRole === 'parent') {
        onSelectSession({ role: 'parent', artistId: created.id, displayName: created.name });
      } else {
        onSelectSession({ role: 'child', artistId: created.id });
      }
    }
  };

  // Support physical keyboard digits on desktop / tablet keyboard for PIN mode
  useEffect(() => {
    if (!pending || pending.mode !== 'pin') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        setPending(null);
        setEnteredPin('');
        setErrorMsg('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // STEP 0: Silent Google auto-reconnect check on startup
  if (isCheckingAuth && !driveConnected && !offlineMode && !canCancel) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10 bg-zinc-50">
        <div className="w-full max-w-md bg-white border border-zinc-200 rounded-3xl p-8 text-center space-y-4 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center mx-auto">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
          <div className="space-y-1">
            <h1 className="font-display font-extrabold text-xl text-zinc-950">
              Atelier Carnage
            </h1>
            <p className="text-sm text-zinc-600">
              Reconnexion automatique à votre espace Google Drive…
            </p>
          </div>
        </div>
      </div>
    );
  }

  // STEP 1: Primary Google & Google Drive Login Gate (before picking who plays)
  const needsPrimaryGoogleLogin = !driveConnected && !offlineMode && !canCancel;

  if (needsPrimaryGoogleLogin) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10 bg-zinc-50">
        <div className="w-full max-w-lg space-y-6">
          <div className="text-center space-y-2">
            <p className="text-xs font-semibold tracking-wide text-blue-700">
              Atelier Carnage · Espace familial privé
            </p>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-zinc-950 tracking-tight">
              Connexion principale Google
            </h1>
            <p className="text-sm text-zinc-600 max-w-md mx-auto">
              Connectez le compte familial une seule fois pour activer Google Drive et tous les
              outils, puis choisissez qui joue (Owen, Léonie, Papa, Maman…).
            </p>
          </div>

          <div className="bg-white border border-zinc-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <span className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                  <FolderOpen className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-zinc-950">
                    Envoi direct dans Google Drive
                  </p>
                  <p className="text-xs text-zinc-600 leading-relaxed">
                    Chaque dessin photo est automatiquement rangé dans{' '}
                    <span className="font-mono font-semibold text-zinc-800">
                      dessins / Prénom
                    </span>{' '}
                    avec la date devant, sans jamais devoir se reconnecter.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-zinc-950">
                    Un seul login pour toute la famille
                  </p>
                  <p className="text-xs text-zinc-600 leading-relaxed">
                    Après cette connexion, choisissez instantanément Owen, Léonie, Papa, Maman ou
                    un invité et changez de joueur en un clic.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-sm font-bold text-zinc-950">
                    Toutes les APIs prêtes dès le départ
                  </p>
                  <p className="text-xs text-zinc-600 leading-relaxed">
                    Galerie Drive en direct, synchronisation automatique des dessins locaux et
                    conseils créatifs Gemini.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2 flex flex-col items-center gap-3">
              {onGoogleLogin && (
                <GoogleSignInButton
                  onClick={handlePrimaryGoogleLogin}
                  disabled={isLoggingInGoogle}
                  label={
                    isLoggingInGoogle
                      ? 'Connexion à Google Drive…'
                      : 'Se connecter avec Google'
                  }
                />
              )}

              {authNotice && (
                <div className="w-full bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-950 leading-relaxed whitespace-pre-line">
                  {authNotice}
                </div>
              )}
            </div>

            {onContinueOffline && (
              <div className="pt-3 border-t border-zinc-100 text-center">
                <button
                  type="button"
                  onClick={onContinueOffline}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium text-zinc-500 hover:text-zinc-900 transition-colors cursor-pointer"
                >
                  <CloudOff className="w-3.5 h-3.5" />
                  <span>Continuer sans Google Drive (mode local uniquement)</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // STEP 2: Player Picker (Owen, Léonie, Papa, Maman + Add player)
  const childPlayers = artists.filter((a) => !isParentArtist(a));
  const parentPlayers = artists.filter((a) => isParentArtist(a));

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10 bg-zinc-50">
      <div className="w-full max-w-2xl space-y-6">
        {/* Top Wordmark & Connected Account Strip */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-zinc-200 text-xs font-semibold shadow-2xs">
            {driveConnected ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="text-zinc-800">
                  Google Drive connecté
                  {driveUserEmail ? ` · ${driveUserEmail}` : ''}
                </span>
                {onGoogleLogout && (
                  <button
                    type="button"
                    onClick={onGoogleLogout}
                    title="Déconnecter le compte Google"
                    className="ml-1 pl-2 border-l border-zinc-200 text-zinc-400 hover:text-red-600 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <LogOut className="w-3 h-3" />
                    <span>Quitter</span>
                  </button>
                )}
              </>
            ) : (
              <>
                <CloudOff className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span className="text-zinc-700">Mode local (Drive non connecté)</span>
                {onGoogleLogin && (
                  <button
                    type="button"
                    onClick={handlePrimaryGoogleLogin}
                    disabled={isLoggingInGoogle}
                    className="ml-1 pl-2 border-l border-zinc-200 text-blue-700 hover:text-blue-900 font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Cloud className="w-3 h-3" />
                    <span>{isLoggingInGoogle ? 'Connexion…' : 'Connecter Google'}</span>
                  </button>
                )}
              </>
            )}
          </div>

          <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-zinc-950 tracking-tight pt-1">
            {pending
              ? pending.mode === 'password'
                ? `Mot de passe de ${pending.role === 'parent' ? pending.label : pending.artist.name}`
                : `Code secret de ${pending.role === 'parent' ? pending.label : pending.artist.name}`
              : 'Qui joue aujourd’hui ?'}
          </h1>
          <p className="text-sm text-zinc-600 max-w-md mx-auto">
            {pending
              ? pending.mode === 'password'
                ? 'Saisis ton mot de passe secret pour ouvrir ton atelier.'
                : 'Entre le code à 4 chiffres pour ouvrir cet espace.'
              : driveConnected
                ? 'Tous les dessins seront automatiquement classés sur Google Drive dans le dossier du joueur.'
                : 'Choisissez votre profil pour démarrer.'}
          </p>
        </div>

        {authNotice && !pending && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-950 leading-relaxed whitespace-pre-line">
            {authNotice}
          </div>
        )}

        {/* Profile Picker OR PIN Keypad OR Password Prompt */}
        {!pending ? (
          <div className="space-y-6">
            {/* Kids / Players Grid */}
            <div className="space-y-2.5">
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-500 px-1">
                Enfants & joueurs
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {childPlayers.map((artist) => {
                  const colorStyle = ARTIST_COLOR_STYLES[artist.color];
                  const hasPassword = Boolean(artist.password && artist.password.trim().length > 0);
                  const hasPin = !hasPassword && Boolean(artist.pin && artist.pin.length === 4);

                  return (
                    <button
                      key={artist.id}
                      type="button"
                      onClick={() => handleChoosePlayer(artist)}
                      className="group bg-white border border-zinc-200 hover:border-blue-700 hover:shadow-md rounded-2xl p-4 sm:p-5 text-left flex items-center gap-4 transition-all active:scale-[0.99] cursor-pointer min-h-[84px]"
                    >
                      <div
                        className={`w-14 h-14 rounded-2xl ${colorStyle.swatch} text-white font-display font-extrabold text-2xl flex items-center justify-center shrink-0`}
                      >
                        {artist.name.slice(0, 1).toUpperCase() || '?'}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="font-display font-bold text-xl text-zinc-950 truncate group-hover:text-blue-700 transition-colors">
                          {artist.name}
                        </p>
                        <div className="flex items-center gap-2 text-xs text-zinc-500">
                          <span className="font-mono tabular-nums">{artist.age} ans</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            {hasPassword ? (
                              <>
                                <KeyRound className="w-3.5 h-3.5 text-blue-600" />
                                Mot de passe
                              </>
                            ) : hasPin ? (
                              <>
                                <Lock className="w-3.5 h-3.5 text-blue-600" />
                                Code 4 chiffres
                              </>
                            ) : (
                              <>
                                <Unlock className="w-3.5 h-3.5 text-emerald-600" />
                                Accès direct
                              </>
                            )}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Parents Grid (Papa, Maman & any parent profile) */}
            {parentPlayers.length > 0 && (
              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-zinc-500 px-1">
                  Parents (jouer + réglages & codes)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {parentPlayers.map((artist) => {
                    const colorStyle = ARTIST_COLOR_STYLES[artist.color];
                    const hasCustomProtection =
                      Boolean(artist.password?.trim()) ||
                      (artist.pin?.length === 4) ||
                      security.parentPinCustomized;

                    return (
                      <button
                        key={artist.id}
                        type="button"
                        onClick={() => handleChoosePlayer(artist)}
                        className="group bg-white border border-zinc-200 hover:border-zinc-900 hover:shadow-md rounded-2xl p-4 sm:p-5 text-left flex items-center gap-4 transition-all active:scale-[0.99] cursor-pointer min-h-[84px]"
                      >
                        <div
                          className={`w-14 h-14 rounded-2xl ${colorStyle.swatch} text-white font-display font-extrabold text-2xl flex items-center justify-center shrink-0`}
                        >
                          {artist.name.slice(0, 1).toUpperCase() || 'P'}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="font-display font-bold text-xl text-zinc-950 truncate group-hover:text-blue-700 transition-colors">
                            {artist.name}
                          </p>
                          <div className="flex items-center gap-2 text-xs text-zinc-500">
                            <span className="inline-flex items-center gap-1 font-semibold text-zinc-700">
                              <ShieldCheck className="w-3.5 h-3.5 text-blue-700" />
                              Parent
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              {hasCustomProtection ? (
                                <>
                                  <Lock className="w-3.5 h-3.5 text-zinc-600" />
                                  Code requis
                                </>
                              ) : (
                                <>
                                  <Unlock className="w-3.5 h-3.5 text-emerald-600" />
                                  Accès direct
                                </>
                              )}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quick Add Another Player (Mamie, Papy, Ami, etc.) */}
            {onAddPlayer && (
              <div className="pt-1">
                {!showAddForm ? (
                  <button
                    type="button"
                    onClick={() => setShowAddForm(true)}
                    className="w-full py-3.5 px-4 min-h-[48px] rounded-2xl border border-dashed border-zinc-300 bg-white/70 hover:bg-white hover:border-blue-700 text-xs sm:text-sm font-semibold text-zinc-700 hover:text-blue-700 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Ajouter un autre joueur (invité, famille…)</span>
                  </button>
                ) : (
                  <form
                    onSubmit={handleQuickAddPlayer}
                    className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xs animate-card-pop"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-display font-bold text-base text-zinc-950 flex items-center gap-2">
                        <UserPlus className="w-4 h-4 text-blue-700" />
                        Nouveau joueur
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowAddForm(false)}
                        className="text-xs font-semibold text-zinc-500 hover:text-zinc-900 cursor-pointer"
                      >
                        Annuler
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2 space-y-1">
                        <label htmlFor="quick-player-name" className="text-xs font-semibold text-zinc-700 block">
                          Prénom
                        </label>
                        <input
                          id="quick-player-name"
                          type="text"
                          required
                          autoFocus
                          maxLength={24}
                          value={newName}
                          onChange={(e) => setNewName(e.target.value)}
                          placeholder="Ex. : Mamie, Lucas, Léo…"
                          className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm bg-zinc-50 border border-zinc-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
                        />
                      </div>

                      <div className="space-y-1">
                        <label htmlFor="quick-player-age" className="text-xs font-semibold text-zinc-700 block">
                          Âge
                        </label>
                        <input
                          id="quick-player-age"
                          type="number"
                          min={4}
                          max={99}
                          value={newAge}
                          onChange={(e) => setNewAge(Number(e.target.value))}
                          className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm bg-zinc-50 border border-zinc-300 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700 tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-xl">
                        <button
                          type="button"
                          onClick={() => {
                            setNewRole('child');
                            if (newAge >= 18) setNewAge(10);
                          }}
                          className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                            newRole === 'child'
                              ? 'bg-white text-zinc-950 shadow-2xs'
                              : 'text-zinc-600'
                          }`}
                        >
                          Enfant / Invité
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setNewRole('parent');
                            if (newAge < 18) setNewAge(38);
                          }}
                          className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                            newRole === 'parent'
                              ? 'bg-white text-zinc-950 shadow-2xs'
                              : 'text-zinc-600'
                          }`}
                        >
                          Parent
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {PLAYER_COLORS.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setNewColor(c)}
                            aria-label={`Couleur ${c}`}
                            className={`w-7 h-7 rounded-lg ${ARTIST_COLOR_STYLES[c].swatch} transition-transform cursor-pointer ${
                              newColor === c
                                ? 'ring-2 ring-offset-2 ring-zinc-900 scale-105'
                                : 'opacity-70 hover:opacity-100'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={!newName.trim()}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-40 rounded-xl transition-colors cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Ajouter & jouer</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {canCancel && onCancel && (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={onCancel}
                  className="px-4 py-2 min-h-[40px] text-xs font-semibold text-blue-700 hover:text-blue-900 cursor-pointer"
                >
                  Revenir à la session en cours
                </button>
              </div>
            )}
          </div>
        ) : pending.mode === 'password' ? (
          <form
            onSubmit={handlePasswordSubmit}
            className="max-w-sm mx-auto bg-white border border-zinc-200 rounded-2xl p-6 space-y-5 shadow-xs"
          >
            <button
              type="button"
              onClick={() => {
                setPending(null);
                setEnteredPassword('');
                setErrorMsg('');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-900 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Choisir un autre joueur
            </button>

            <div className="space-y-2">
              <label htmlFor="child-password-login" className="text-xs font-bold text-zinc-700 block">
                Mot de passe de {pending.role === 'parent' ? pending.label : pending.artist.name}
              </label>
              <div className="relative">
                <input
                  id="child-password-login"
                  type={showPassword ? 'text' : 'password'}
                  autoFocus
                  value={enteredPassword}
                  onChange={(e) => {
                    setEnteredPassword(e.target.value);
                    setErrorMsg('');
                  }}
                  placeholder="Ton mot de passe secret"
                  className="w-full pl-4 pr-11 py-3 min-h-[48px] text-base rounded-xl border border-zinc-300 bg-zinc-50 focus:bg-white focus:border-blue-700 focus:outline-none font-medium text-zinc-950"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-zinc-500 hover:text-zinc-900 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errorMsg && <p className="text-xs font-semibold text-red-600">{errorMsg}</p>}
            </div>

            <button
              type="submit"
              disabled={!enteredPassword.trim()}
              className="w-full py-3.5 px-4 min-h-[48px] rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-40 text-white font-bold text-sm transition-colors cursor-pointer"
            >
              Ouvrir mon atelier
            </button>
          </form>
        ) : (
          <div className="max-w-xs mx-auto bg-white border border-zinc-200 rounded-2xl p-6 space-y-6 shadow-xs">
            <button
              type="button"
              onClick={() => {
                setPending(null);
                setEnteredPin('');
                setErrorMsg('');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-900 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Choisir un autre joueur
            </button>

            {/* 4 PIN dots */}
            <div className="flex items-center justify-center gap-4 py-2">
              {[0, 1, 2, 3].map((idx) => {
                const filled = idx < enteredPin.length;
                return (
                  <div
                    key={idx}
                    className={`w-4 h-4 rounded-full border-2 transition-all ${
                      errorMsg
                        ? 'border-red-500 bg-red-500'
                        : filled
                          ? 'border-blue-700 bg-blue-700 scale-110'
                          : 'border-zinc-300 bg-white'
                    }`}
                  />
                );
              })}
            </div>

            {errorMsg ? (
              <p className="text-center text-xs font-semibold text-red-600">{errorMsg}</p>
            ) : (
              <p className="text-center text-xs text-zinc-400">4 chiffres</p>
            )}

            {/* Tactile Numeric Keypad */}
            <div className="grid grid-cols-3 gap-3">
              {KEYPAD_DIGITS.map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => handleDigit(digit)}
                  className="h-14 rounded-xl bg-zinc-100 hover:bg-zinc-200 active:bg-blue-700 active:text-white font-mono font-bold text-xl text-zinc-950 transition-colors cursor-pointer"
                >
                  {digit}
                </button>
              ))}
              <div />
              <button
                type="button"
                onClick={() => handleDigit('0')}
                className="h-14 rounded-xl bg-zinc-100 hover:bg-zinc-200 active:bg-blue-700 active:text-white font-mono font-bold text-xl text-zinc-950 transition-colors cursor-pointer"
              >
                0
              </button>
              <button
                type="button"
                onClick={handleBackspace}
                aria-label="Effacer le dernier chiffre"
                className="h-14 rounded-xl bg-zinc-50 hover:bg-zinc-200 text-zinc-700 flex items-center justify-center transition-colors cursor-pointer"
              >
                <Delete className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
