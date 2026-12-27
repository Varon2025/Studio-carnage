import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Lightbulb, Loader2, RefreshCw, Sparkles, X } from 'lucide-react';

import { WordEntryWithCategory } from '../types';

export interface DrawingTipsData {
  sceneIdea: string;
  steps: [string, string, string];
  funnyDetails: string[];
  carnageBoost: string;
}

interface GeminiDrawingCoachProps {
  words?: string[];
  wordEntries?: WordEntryWithCategory[];
  subjectTitle?: string;
  ages: number[];
  artistName?: string;
  themeLabel?: string;
  graphicStyleTitle?: string;
  challengeTitles?: string[];
  buttonLabel?: string;
  compact?: boolean;
  initialTips?: DrawingTipsData | null;
  autoFetch?: boolean;
  alwaysExpanded?: boolean;
  onTipsLoaded?: (tips: DrawingTipsData) => void;
}

export const GeminiDrawingCoach: React.FC<GeminiDrawingCoachProps> = ({
  words,
  wordEntries,
  subjectTitle,
  ages,
  artistName,
  themeLabel,
  graphicStyleTitle,
  challengeTitles,
  buttonLabel = 'Besoin d’un coup de pouce ? (Conseils Gemini)',
  compact = false,
  initialTips = null,
  autoFetch = false,
  alwaysExpanded = false,
  onTipsLoaded,
}) => {
  const [tips, setTips] = useState<DrawingTipsData | null>(initialTips);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const autoFetchedKeyRef = useRef<string>('');

  const normalizedEntries = (wordEntries ?? []).filter((e) => e.word.trim().length > 0);

  const contextKey = `${normalizedEntries
    .map((e) => `${e.word}:${e.categoryLabel ?? ''}`)
    .join('|')}::${(words ?? []).join('|')}::${subjectTitle ?? ''}::${themeLabel ?? ''}::${graphicStyleTitle ?? ''}::${(challengeTitles ?? []).join('|')}`;

  useEffect(() => {
    setTips(initialTips ?? null);
    setError('');
  }, [contextKey, initialTips]);

  const fetchTips = useCallback(async () => {
    if (loading) return;
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/gemini/tips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          words: words && words.length > 0 ? words : undefined,
          wordEntries:
            normalizedEntries.length > 0
              ? normalizedEntries.map((e) => ({
                  word: e.word,
                  categoryLabel: e.categoryLabel,
                }))
              : undefined,
          subjectTitle: subjectTitle || undefined,
          ages,
          artistName: artistName || undefined,
          themeLabel: themeLabel || undefined,
          graphicStyleTitle: graphicStyleTitle || undefined,
          challengeTitles:
            challengeTitles && challengeTitles.length > 0 ? challengeTitles : undefined,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        tips?: DrawingTipsData;
        error?: string;
      };

      if (!response.ok || !payload.tips) {
        throw new Error(
          payload.error || 'Impossible de charger les conseils Gemini pour le moment.'
        );
      }

      setTips(payload.tips);
      onTipsLoaded?.(payload.tips);
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'Erreur de connexion avec Gemini. Réessayez dans un instant.'
      );
    } finally {
      setLoading(false);
    }
  }, [
    loading,
    words,
    normalizedEntries,
    subjectTitle,
    ages,
    artistName,
    themeLabel,
    graphicStyleTitle,
    challengeTitles,
    onTipsLoaded,
  ]);

  useEffect(() => {
    if (!autoFetch || initialTips || tips || loading) return;
    if (autoFetchedKeyRef.current === contextKey) return;
    if (!subjectTitle && (!words || words.length === 0) && normalizedEntries.length === 0) return;
    autoFetchedKeyRef.current = contextKey;
    void fetchTips();
  }, [autoFetch, initialTips, tips, loading, contextKey, subjectTitle, words, normalizedEntries.length, fetchTips]);

  const subtitleLabel =
    normalizedEntries.length > 0
      ? normalizedEntries
          .map((e) => (e.categoryLabel ? `${e.word} (${e.categoryLabel})` : e.word))
          .join(' + ')
      : words && words.length > 0
        ? words.join(' + ')
        : subjectTitle;

  if (!tips && !loading && !error && !alwaysExpanded) {
    return (
      <button
        type="button"
        onClick={() => void fetchTips()}
        className={`inline-flex items-center justify-center gap-1.5 font-semibold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl transition-colors cursor-pointer ${
          compact ? 'px-3 py-1.5 min-h-[36px] text-xs' : 'px-3.5 py-2 min-h-[40px] text-xs'
        }`}
      >
        <Lightbulb className="w-3.5 h-3.5 text-amber-600 shrink-0" />
        <span>{buttonLabel}</span>
      </button>
    );
  }

  return (
    <div className="w-full rounded-2xl border border-amber-200 bg-amber-50/70 p-4 sm:p-5 space-y-3.5 animate-card-pop">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <Lightbulb className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="font-display font-bold text-sm text-zinc-950">
              Coup de pouce dessin · Gemini
            </p>
            <p className="text-[11px] text-zinc-600 truncate">{subtitleLabel}</p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {!loading && (
            <button
              type="button"
              onClick={() => void fetchTips()}
              title={tips ? 'Demander une autre piste' : 'Demander des conseils à Gemini'}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-semibold text-amber-900 bg-white border border-amber-200 hover:bg-amber-100/70 rounded-lg transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{tips ? 'Autre piste' : 'Conseils Gemini'}</span>
            </button>
          )}
          {!alwaysExpanded && (
            <button
              type="button"
              onClick={() => {
                setTips(null);
                setError('');
              }}
              aria-label="Fermer les conseils"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-500 hover:text-zinc-900 hover:bg-amber-100/80 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {!tips && !loading && !error && alwaysExpanded && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 bg-white/80 border border-amber-200/80 rounded-xl px-3.5 py-3">
          <span>Besoin d’astuces personnalisées pour démarrer ce dessin ?</span>
          <button
            type="button"
            onClick={() => void fetchTips()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Demander à Gemini</span>
          </button>
        </div>
      )}

      {loading && (
        <div className="flex items-center gap-2.5 text-xs font-semibold text-amber-900 py-2">
          <Loader2 className="w-4 h-4 animate-spin text-amber-700 shrink-0" />
          <span>Gemini prépare des astuces visuelles sur-mesure pour ce dessin…</span>
        </div>
      )}

      {error && !loading && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void fetchTips()}
            className="font-bold underline hover:text-red-900 cursor-pointer"
          >
            Réessayer
          </button>
        </div>
      )}

      {tips && !loading && (
        <div className="space-y-3">
          <div className="bg-white rounded-xl border border-amber-200/80 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-amber-700 mb-1">
              Idée pour tout relier sur ta feuille
            </p>
            <p className="text-sm font-medium text-zinc-900 leading-relaxed">{tips.sceneIdea}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {tips.steps.map((stepText, idx) => (
              <div
                key={idx}
                className="bg-white rounded-xl border border-zinc-200/80 p-3 space-y-1"
              >
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-zinc-950 text-white font-mono text-xs font-bold">
                  {idx + 1}
                </span>
                <p className="text-xs text-zinc-700 leading-relaxed">{stepText}</p>
              </div>
            ))}
          </div>

          <div className="bg-white/90 rounded-xl border border-zinc-200/80 p-3.5 space-y-1.5">
            <p className="text-xs font-bold text-zinc-900 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-blue-700" />
              <span>Petits détails rigolos à glisser (au choix)</span>
            </p>
            <ul className="space-y-1 text-xs text-zinc-700">
              {tips.funnyDetails.map((detail, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-amber-600 font-bold leading-relaxed">•</span>
                  <span className="leading-relaxed">{detail}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="text-xs text-amber-950 font-medium px-1">
            <strong className="text-red-600">Astuce Zéro Gomme : </strong>
            {tips.carnageBoost}
          </p>
        </div>
      )}
    </div>
  );
};
