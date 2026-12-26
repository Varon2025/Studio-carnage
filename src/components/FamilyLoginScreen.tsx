import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Delete, Lock, ShieldCheck, Unlock } from 'lucide-react';
import { Artist, FamilyProfileSession, FamilySecurityConfig } from '../types';
import { ARTIST_COLOR_STYLES } from '../data/carnageData';
import { GoogleSignInButton } from './GoogleSignInButton';

interface FamilyLoginScreenProps {
  artists: Artist[];
  security: FamilySecurityConfig;
  canCancel?: boolean;
  onCancel?: () => void;
  onSelectSession: (session: FamilyProfileSession) => void;
  driveConnected?: boolean;
  driveUserEmail?: string | null;
  isLoggingInGoogle?: boolean;
  authNotice?: string | null;
  onGoogleLogin?: () => Promise<boolean>;
}

type PendingProfile =
  | { role: 'parent'; label: string; expectedPin: string }
  | { role: 'child'; artist: Artist; expectedPin: string };

const KEYPAD_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export const FamilyLoginScreen: React.FC<FamilyLoginScreenProps> = ({
  artists,
  security,
  canCancel = false,
  onCancel,
  onSelectSession,
  driveConnected = false,
  driveUserEmail = null,
  isLoggingInGoogle = false,
  authNotice = null,
  onGoogleLogin,
}) => {
  const [pending, setPending] = useState<PendingProfile | null>(null);
  const [enteredPin, setEnteredPin] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleChooseChild = (artist: Artist) => {
    const pin = artist.pin?.trim() || '';
    if (!pin) {
      onSelectSession({ role: 'child', artistId: artist.id });
      return;
    }
    setPending({ role: 'child', artist, expectedPin: pin });
    setEnteredPin('');
    setErrorMsg('');
  };

  const handleChooseParent = () => {
    setPending({
      role: 'parent',
      label: 'Espace Parent',
      expectedPin: security.parentPin,
    });
    setEnteredPin('');
    setErrorMsg('');
  };

  const handleGoogleParentLogin = async () => {
    if (!onGoogleLogin) return;
    const ok = await onGoogleLogin();
    if (ok) {
      onSelectSession({ role: 'parent' });
    }
  };

  const handleDigit = (digit: string) => {
    if (!pending || enteredPin.length >= 4) return;
    const next = enteredPin + digit;
    setEnteredPin(next);
    setErrorMsg('');

    if (next.length === 4) {
      if (next === pending.expectedPin) {
        if (pending.role === 'parent') {
          onSelectSession({ role: 'parent' });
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

  // Support physical keyboard digits on desktop / tablet keyboard
  useEffect(() => {
    if (!pending) return;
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

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10 bg-zinc-50">
      <div className="w-full max-w-2xl space-y-8">
        {/* Top Wordmark & Intro */}
        <div className="text-center space-y-2">
          <p className="text-xs font-semibold tracking-wide text-blue-700">
            Atelier Carnage · Accès familial privé
          </p>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-zinc-950 tracking-tight">
            {pending
              ? pending.role === 'parent'
                ? 'Code de l’espace Parent'
                : `Code secret de ${pending.artist.name}`
              : 'Qui dessine aujourd’hui ?'}
          </h1>
          <p className="text-sm text-zinc-600 max-w-md mx-auto">
            {pending
              ? 'Entrez votre code à 4 chiffres pour ouvrir l’atelier.'
              : 'Choisissez Owen, Léonie ou connectez l’espace Parent directement avec Google.'}
          </p>
        </div>

        {/* Either Profile Picker OR Big Tactile 4-Digit PIN Keypad */}
        {!pending ? (
          <div className="space-y-6">
            {/* Child Artist Profiles (Owen, Léonie, etc.) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {artists.map((artist) => {
                const colorStyle = ARTIST_COLOR_STYLES[artist.color];
                const hasPin = Boolean(artist.pin && artist.pin.length === 4);

                return (
                  <button
                    key={artist.id}
                    type="button"
                    onClick={() => handleChooseChild(artist)}
                    className="group bg-white border border-zinc-200 hover:border-blue-700 hover:shadow-md rounded-2xl p-5 text-left flex items-center gap-4 transition-all active:scale-[0.99] cursor-pointer min-h-[88px]"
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
                          {hasPin ? (
                            <>
                              <Lock className="w-3.5 h-3.5 text-zinc-400" />
                              Code 4 chiffres
                            </>
                          ) : (
                            <>
                              <Unlock className="w-3.5 h-3.5 text-emerald-600" />
                              Connexion directe
                            </>
                          )}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Parent Login: Direct Google Sign-In */}
            <div className="pt-2 border-t border-zinc-200/80 space-y-3">
              {onGoogleLogin && (
                <div className="bg-zinc-900 text-white rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
                  <div className="flex items-start gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-white/10 text-white flex items-center justify-center shrink-0">
                      {driveConnected ? (
                        <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                      ) : (
                        <ShieldCheck className="w-6 h-6" />
                      )}
                    </div>
                    <div className="space-y-0.5">
                      <p className="font-display font-bold text-lg text-white">
                        {driveConnected
                          ? 'Parent (Google Drive connecté)'
                          : 'Parent — Connexion Google directe'}
                      </p>
                      <p className="text-xs text-zinc-300">
                        {driveConnected
                          ? `${driveUserEmail || 'Compte propriétaire'} · Dossiers dessins / Owen et Léonie prêts.`
                          : 'Un clic pour ouvrir l’espace Parent et activer la sauvegarde Google Drive par enfant.'}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {driveConnected ? (
                      <button
                        type="button"
                        onClick={() => onSelectSession({ role: 'parent' })}
                        className="px-4 py-2.5 min-h-[44px] text-xs font-semibold text-zinc-950 bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Entrer (Parent)
                      </button>
                    ) : (
                      <GoogleSignInButton
                        onClick={handleGoogleParentLogin}
                        disabled={isLoggingInGoogle}
                        label={isLoggingInGoogle ? 'Connexion...' : 'Connexion Google'}
                      />
                    )}
                  </div>
                </div>
              )}

              {authNotice && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-950 leading-relaxed whitespace-pre-line">
                  {authNotice}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={handleChooseParent}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium text-zinc-500 hover:text-zinc-900 transition-colors cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>
                    Accès Parent hors ligne par code PIN
                    {!security.parentPinCustomized ? ' (0000)' : ''}
                  </span>
                </button>

                {canCancel && onCancel && (
                  <button
                    type="button"
                    onClick={onCancel}
                    className="px-3 py-2 min-h-[40px] text-xs font-semibold text-blue-700 hover:text-blue-900 cursor-pointer"
                  >
                    Revenir à la session en cours
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="max-w-xs mx-auto bg-white border border-zinc-200 rounded-2xl p-6 space-y-6 shadow-xs">
            {/* Back button */}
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
              Choisir un autre profil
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
            ) : pending.role === 'parent' && !security.parentPinCustomized ? (
              <p className="text-center text-xs text-zinc-500">
                Code par défaut : <span className="font-mono font-bold text-zinc-800">0000</span>{' '}
                (modifiable ensuite dans Artistes)
              </p>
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
