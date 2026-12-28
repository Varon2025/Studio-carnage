import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpToLine,
  BookOpen,
  Calendar,
  Check,
  GripVertical,
  Maximize2,
  Pin,
  RotateCcw,
  Scissors,
  Shuffle,
  Sparkles,
  X,
} from 'lucide-react';
import { BookDrawingLink, BookLayoutConfig, BookLinksMap } from '../types';
import { TAPE_OPTIONS } from './SketchbookCollageDecor';

export interface OrganizerDrawingSummary {
  id: string;
  drawingKey: string;
  title: string;
  artistName: string;
  dateIso: string;
  dateLabel: string;
  src: string;
  refCount: number;
  category: 'carnage' | 'libre';
}

interface SketchbookOrganizerModalProps {
  open: boolean;
  entries: OrganizerDrawingSummary[];
  bookLayout: BookLayoutConfig;
  bookLinks: BookLinksMap;
  firestoreConnected: boolean;
  onClose: () => void;
  onSaveOrder: (nextOrder: string[], nextPageBreaks: string[]) => void;
  onToggleForceOwnSpread: (drawingKey: string) => void;
  onApplyDateSort: (mode: 'newest' | 'oldest') => void;
  onRandomizeCollage: () => void;
  onStraightenAll: () => void;
  onOpenCollageEditor: (drawingKey: string) => void;
}

export const SketchbookOrganizerModal: React.FC<SketchbookOrganizerModalProps> = ({
  open,
  entries,
  bookLayout,
  bookLinks,
  firestoreConnected,
  onClose,
  onSaveOrder,
  onToggleForceOwnSpread,
  onApplyDateSort,
  onRandomizeCollage,
  onStraightenAll,
  onOpenCollageEditor,
}) => {
  const [orderedKeys, setOrderedKeys] = useState<string[]>(() =>
    entries.map((e) => e.drawingKey)
  );
  const [pageBreakKeys, setPageBreakKeys] = useState<string[]>(
    () => bookLayout.pageBreakBeforeKeys ?? []
  );
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);

  // Synchronize local order whenever modal opens or entries list changes
  const entryByKey = useMemo(() => {
    const map = new Map<string, OrganizerDrawingSummary>();
    entries.forEach((e) => map.set(e.drawingKey, e));
    return map;
  }, [entries]);

  const effectiveKeys = useMemo(() => {
    const present = orderedKeys.filter((k) => entryByKey.has(k));
    const presentSet = new Set(present);
    const missing = entries
      .map((e) => e.drawingKey)
      .filter((k) => !presentSet.has(k));
    return [...present, ...missing];
  }, [orderedKeys, entryByKey, entries]);

  if (!open) return null;

  const commitOrder = (nextKeys: string[], nextBreaks = pageBreakKeys) => {
    setOrderedKeys(nextKeys);
    setPageBreakKeys(nextBreaks);
    onSaveOrder(nextKeys, nextBreaks);
  };

  const moveIndex = (fromIdx: number, toIdx: number) => {
    if (
      fromIdx < 0 ||
      toIdx < 0 ||
      fromIdx >= effectiveKeys.length ||
      toIdx >= effectiveKeys.length ||
      fromIdx === toIdx
    ) {
      return;
    }
    const next = [...effectiveKeys];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    commitOrder(next);
  };

  const handleTogglePageBreak = (drawingKey: string) => {
    const exists = pageBreakKeys.includes(drawingKey);
    const nextBreaks = exists
      ? pageBreakKeys.filter((k) => k !== drawingKey)
      : [...pageBreakKeys, drawingKey];
    commitOrder(effectiveKeys, nextBreaks);
  };

  const handleDropOnKey = (targetKey: string) => {
    if (!dragKey || dragKey === targetKey) {
      setDragKey(null);
      setDragOverKey(null);
      return;
    }
    const fromIdx = effectiveKeys.indexOf(dragKey);
    const toIdx = effectiveKeys.indexOf(targetKey);
    if (fromIdx >= 0 && toIdx >= 0) {
      moveIndex(fromIdx, toIdx);
    }
    setDragKey(null);
    setDragOverKey(null);
  };

  const handleSortPreset = (mode: 'newest' | 'oldest') => {
    const sorted = [...entries].sort((a, b) => {
      const ta = new Date(a.dateIso).getTime() || 0;
      const tb = new Date(b.dateIso).getTime() || 0;
      return mode === 'newest' ? tb - ta : ta - tb;
    });
    setOrderedKeys(sorted.map((e) => e.drawingKey));
    onApplyDateSort(mode);
  };

  const tapeLabelById = new Map(TAPE_OPTIONS.map((t) => [t.id, t.label]));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Réorganiser les pages et le collage du Book"
      className="fixed inset-0 z-50 bg-zinc-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-3xl border border-zinc-200 shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-zinc-200 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-blue-700">
              Ordre personnalisé & mise en pages ·{' '}
              {firestoreConnected ? 'Synchronisé cloud' : 'Sauvegardé localement'}
            </p>
            <h2 className="font-display font-extrabold text-xl text-zinc-950">
              Réorganiser les pages du Book
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer l’organiseur"
            className="w-10 h-10 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Actions Strip */}
        <div className="px-5 sm:px-6 py-3 bg-zinc-50 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleSortPreset('newest')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg bg-white hover:bg-zinc-100 border border-zinc-200 text-xs font-semibold text-zinc-800 transition-colors cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5 text-zinc-500" />
              <span>Trier : plus récents</span>
            </button>
            <button
              type="button"
              onClick={() => handleSortPreset('oldest')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg bg-white hover:bg-zinc-100 border border-zinc-200 text-xs font-semibold text-zinc-800 transition-colors cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5 text-zinc-500" />
              <span>Trier : chronologique</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onRandomizeCollage}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-xs font-semibold text-amber-950 transition-colors cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5 text-amber-700" />
              <span>Collage auto (scotch & biais)</span>
            </button>
            <button
              type="button"
              onClick={onStraightenAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg bg-white hover:bg-zinc-100 border border-zinc-200 text-xs font-semibold text-zinc-700 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-zinc-500" />
              <span>Tout remettre droit</span>
            </button>
          </div>
        </div>

        {/* Drag-and-Drop Sortable Deck */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-2 flex-1">
          <p className="text-xs text-zinc-500 pb-1">
            Glissez une carte pour la déplacer (ou utilisez les flèches ↑ / ↓). Vous pouvez aussi
            forcer un saut de page ou mettre un dessin seul sur une grande double page.
          </p>

          {effectiveKeys.map((key, idx) => {
            const item = entryByKey.get(key);
            if (!item) return null;
            const link: BookDrawingLink | undefined = bookLinks[key];
            const hasPageBreak = idx > 0 && pageBreakKeys.includes(key);
            const hasOwnSpread = Boolean(link?.forceOwnSpread) || item.refCount > 0;
            const isDragging = dragKey === key;
            const isDragTarget = dragOverKey === key && dragKey !== key;

            return (
              <div key={key} className="space-y-1.5">
                {hasPageBreak && (
                  <div className="flex items-center gap-2 py-1 text-[11px] font-semibold text-blue-700">
                    <span className="h-px flex-1 bg-blue-200" />
                    <span className="inline-flex items-center gap-1">
                      <Scissors className="w-3 h-3" />
                      Nouvelle double page ici
                    </span>
                    <span className="h-px flex-1 bg-blue-200" />
                  </div>
                )}

                <div
                  draggable
                  onDragStart={() => setDragKey(key)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverKey !== key) setDragOverKey(key);
                  }}
                  onDragLeave={() => {
                    if (dragOverKey === key) setDragOverKey(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleDropOnKey(key);
                  }}
                  onDragEnd={() => {
                    setDragKey(null);
                    setDragOverKey(null);
                  }}
                  className={`flex flex-wrap sm:flex-nowrap items-center gap-3 p-2.5 sm:p-3 rounded-2xl border transition-all ${
                    isDragging
                      ? 'opacity-50 border-blue-500 bg-blue-50/40'
                      : isDragTarget
                        ? 'border-blue-600 bg-blue-50/70 shadow-sm'
                        : 'border-zinc-200 bg-white hover:border-zinc-300'
                  }`}
                >
                  {/* Drag Handle + Rank */}
                  <div className="flex items-center gap-1.5 text-zinc-400 cursor-grab active:cursor-grabbing shrink-0">
                    <GripVertical className="w-4 h-4" />
                    <span className="w-6 text-center font-mono text-xs font-bold text-zinc-500 tabular-nums">
                      {idx + 1}
                    </span>
                  </div>

                  {/* Thumbnail */}
                  <div className="w-16 h-12 rounded-lg overflow-hidden bg-stone-100 border border-stone-200 shrink-0 flex items-center justify-center">
                    {item.src ? (
                      <img
                        src={item.src}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <BookOpen className="w-4 h-4 text-stone-400" />
                    )}
                  </div>

                  {/* Metadata */}
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="font-display font-bold text-sm text-zinc-950 truncate">
                      {item.title}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-zinc-500">
                      <span className="font-semibold text-zinc-700">{item.artistName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{item.dateLabel}</span>
                      {item.refCount > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-0.5 text-blue-700 font-semibold">
                            <Pin className="w-3 h-3" />
                            {item.refCount} réf{item.refCount > 1 ? 's' : ''}
                          </span>
                        </>
                      )}
                      {(link?.tiltDeg !== undefined || link?.tapeStyle) && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-800 font-medium tabular-nums">
                            {link?.tapeStyle ? tapeLabelById.get(link.tapeStyle) : 'Scotch auto'}
                            {link?.tiltDeg !== undefined ? ` (${link.tiltDeg > 0 ? `+${link.tiltDeg}` : link.tiltDeg}°)` : ''}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Per-item Page & Collage Controls */}
                  <div className="flex flex-wrap items-center gap-1 shrink-0 ml-auto">
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => handleTogglePageBreak(key)}
                        title="Commencer une nouvelle double page à partir de ce dessin"
                        className={`inline-flex items-center gap-1 px-2 py-1.5 min-h-[34px] rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                          hasPageBreak
                            ? 'bg-blue-50 border-blue-300 text-blue-800'
                            : 'bg-zinc-50 hover:bg-zinc-100 border-zinc-200 text-zinc-600'
                        }`}
                      >
                        <Scissors className="w-3 h-3" />
                        <span className="hidden md:inline">Saut</span>
                      </button>
                    )}

                    {item.refCount === 0 && (
                      <button
                        type="button"
                        onClick={() => onToggleForceOwnSpread(key)}
                        title="Mettre ce dessin en vedette sur sa propre grande page"
                        className={`inline-flex items-center gap-1 px-2 py-1.5 min-h-[34px] rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                          hasOwnSpread
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-zinc-50 hover:bg-zinc-100 border-zinc-200 text-zinc-600'
                        }`}
                      >
                        <Maximize2 className="w-3 h-3" />
                        <span className="hidden md:inline">Vedette</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenCollageEditor(key);
                      }}
                      title="Choisir le scotch, l’angle en biais et le cadre"
                      className="inline-flex items-center gap-1 px-2 py-1.5 min-h-[34px] rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-[11px] font-semibold text-amber-950 transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3 text-amber-700" />
                      <span className="hidden sm:inline">Scotch</span>
                    </button>

                    <div className="inline-flex items-center gap-0.5 pl-1 border-l border-zinc-200">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveIndex(idx, 0)}
                        title="Placer tout au début du Book"
                        className="w-8 h-8 rounded-lg bg-zinc-50 hover:bg-zinc-100 disabled:opacity-35 text-zinc-700 flex items-center justify-center cursor-pointer disabled:cursor-default"
                      >
                        <ArrowUpToLine className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveIndex(idx, idx - 1)}
                        title="Monter d’une place"
                        className="w-8 h-8 rounded-lg bg-zinc-50 hover:bg-zinc-100 disabled:opacity-35 text-zinc-700 flex items-center justify-center cursor-pointer disabled:cursor-default"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === effectiveKeys.length - 1}
                        onClick={() => moveIndex(idx, idx + 1)}
                        title="Descendre d’une place"
                        className="w-8 h-8 rounded-lg bg-zinc-50 hover:bg-zinc-100 disabled:opacity-35 text-zinc-700 flex items-center justify-center cursor-pointer disabled:cursor-default"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-zinc-200 bg-zinc-50 flex items-center justify-between gap-3">
          <span className="text-xs text-zinc-500">
            Toutes les modifications s’enregistrent automatiquement dans le Book.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 min-h-[42px] rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-bold cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Terminer</span>
          </button>
        </div>
      </div>
    </div>
  );
};
