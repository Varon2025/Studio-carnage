import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutGrid,
  Minus,
  Move,
  Palette,
  Plus,
  RotateCcw,
  RotateCw,
  Sparkles,
  Sticker,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import {
  BookFontStyle,
  BookInkColor,
  BookPageSticker,
  BookPageTextNote,
  BookPaperTheme,
  BookSpreadCustomization,
  BookSpreadLayout,
  BookStickerId,
  BookTextBoxStyle,
} from '../types';
import {
  BOOK_STICKERS,
  BookStickerGraphic,
  FONT_OPTIONS,
  getFontClass,
  getInkColorClass,
  INK_COLOR_OPTIONS,
  PAPER_THEME_OPTIONS,
  SPREAD_LAYOUT_OPTIONS,
  TEXT_BOX_STYLE_OPTIONS,
} from './SketchbookStickers';

type StudioTab = 'layout' | 'heading' | 'text' | 'stickers';

interface SketchbookPageStudioProps {
  spreadLabel: string;
  customization: BookSpreadCustomization;
  isMultiDrawingSpread: boolean;
  onChange: (next: BookSpreadCustomization) => void;
  onClose: () => void;
}

export const SketchbookPageStudio: React.FC<SketchbookPageStudioProps> = ({
  spreadLabel,
  customization,
  isMultiDrawingSpread,
  onChange,
  onClose,
}) => {
  const [tab, setTab] = useState<StudioTab>('layout');
  const [noteText, setNoteText] = useState('');
  const [noteFont, setNoteFont] = useState<BookFontStyle>('handwritten');
  const [noteColor, setNoteColor] = useState<BookInkColor>('ink');
  const [noteStyle, setNoteStyle] = useState<BookTextBoxStyle>('ribbon');
  const [noteSize, setNoteSize] = useState<'sm' | 'md' | 'lg'>('md');

  const currentPaper: BookPaperTheme = customization.paper ?? 'cream';
  const currentLayout: BookSpreadLayout = customization.layout ?? 'auto';
  const notes = customization.notes ?? [];
  const stickers = customization.stickers ?? [];

  const updateField = (patch: Partial<BookSpreadCustomization>) => {
    onChange({
      ...customization,
      ...patch,
    });
  };

  const handleAddNote = (overrideText?: string) => {
    const text = (overrideText ?? noteText).trim();
    if (!text) return;
    const count = notes.length;
    const newNote: BookPageTextNote = {
      id: `note_${Date.now().toString(36)}_${count}`,
      text: text.slice(0, 120),
      font: noteFont,
      color: currentPaper === 'charcoal' && noteColor === 'ink' && noteStyle === 'plain' ? 'white' : noteColor,
      style: noteStyle,
      size: noteSize,
      x: 24 + ((count * 17) % 52),
      y: 16 + ((count * 13) % 56),
      rotate: count % 2 === 0 ? -3 : 3,
    };
    updateField({ notes: [...notes, newNote].slice(0, 12) });
    if (!overrideText) setNoteText('');
  };

  const handleAddSticker = (stickerId: BookStickerId) => {
    const count = stickers.length;
    const newSticker: BookPageSticker = {
      id: `st_${Date.now().toString(36)}_${count}`,
      stickerId,
      x: 18 + ((count * 19) % 66),
      y: 18 + ((count * 15) % 60),
      scale: 1,
      rotate: count % 2 === 0 ? -8 : 8,
    };
    updateField({ stickers: [...stickers, newSticker].slice(0, 16) });
  };

  const handleClearDecor = () => {
    onChange({
      paper: customization.paper,
      layout: customization.layout,
      heading: undefined,
      subtitle: undefined,
      headingFont: undefined,
      headingColor: undefined,
      notes: [],
      stickers: [],
    });
  };

  const hasDecorItems =
    Boolean(customization.heading) ||
    Boolean(customization.subtitle) ||
    notes.length > 0 ||
    stickers.length > 0;

  return (
    <div className="rounded-2xl border border-stone-300 bg-white/95 backdrop-blur-sm shadow-[0_14px_34px_rgba(24,24,27,0.12)] p-3 sm:p-4 space-y-3">
      {/* Top Header + Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-amber-100 text-amber-800 border border-amber-300 shrink-0">
            <Sparkles className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-display font-bold text-stone-900 truncate">
              Atelier de page · {spreadLabel}
            </p>
            <p className="text-[11px] text-stone-500">
              Glisse directement tes textes et stickers sur la double page ci-dessous
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {hasDecorItems && (
            <button
              type="button"
              onClick={handleClearDecor}
              className="px-2.5 py-1.5 rounded-lg border border-stone-200 text-stone-600 hover:text-rose-700 hover:border-rose-200 hover:bg-rose-50 text-[11px] font-semibold transition-colors"
            >
              Effacer décors
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-stone-900 text-white hover:bg-stone-800 text-xs font-semibold transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            Terminer
          </button>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setTab('layout')}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors border ${
            tab === 'layout'
              ? 'bg-stone-900 text-white border-stone-900'
              : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
          }`}
        >
          <LayoutGrid className="w-3.5 h-3.5" />
          Papier &amp; Mise en page
        </button>
        <button
          type="button"
          onClick={() => setTab('heading')}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors border ${
            tab === 'heading'
              ? 'bg-stone-900 text-white border-stone-900'
              : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
          }`}
        >
          <Palette className="w-3.5 h-3.5" />
          Titre de page
        </button>
        <button
          type="button"
          onClick={() => setTab('text')}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors border ${
            tab === 'text'
              ? 'bg-stone-900 text-white border-stone-900'
              : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
          }`}
        >
          <Type className="w-3.5 h-3.5" />
          Textes &amp; Bulles
          {notes.length > 0 && (
            <span className="ml-0.5 text-[10px] font-mono opacity-80">({notes.length})</span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setTab('stickers')}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors border ${
            tab === 'stickers'
              ? 'bg-stone-900 text-white border-stone-900'
              : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
          }`}
        >
          <Sticker className="w-3.5 h-3.5" />
          Stickers
          {stickers.length > 0 && (
            <span className="ml-0.5 text-[10px] font-mono opacity-80">({stickers.length})</span>
          )}
        </button>
      </div>

      {/* TAB 1: Paper texture + Multi-drawing spread layout */}
      {tab === 'layout' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
              Texture du papier
            </p>
            <div className="grid grid-cols-5 gap-2">
              {PAPER_THEME_OPTIONS.map((paper) => {
                const active = currentPaper === paper.id;
                return (
                  <button
                    key={paper.id}
                    type="button"
                    onClick={() => updateField({ paper: paper.id })}
                    className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border text-center transition-all ${
                      active
                        ? 'border-stone-900 ring-2 ring-stone-900/15 bg-stone-50'
                        : 'border-stone-200 hover:border-stone-400 bg-white'
                    }`}
                  >
                    <span
                      className={`w-full h-8 rounded-md border border-stone-300/80 ${paper.swatchClass}`}
                    />
                    <span className="text-[11px] font-semibold text-stone-800 leading-tight">
                      {paper.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                Disposition des dessins
              </p>
              {!isMultiDrawingSpread && (
                <span className="text-[11px] text-stone-400">
                  Idéal avec 2+ dessins sur la double page
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {SPREAD_LAYOUT_OPTIONS.map((opt) => {
                const active = currentLayout === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => updateField({ layout: opt.id })}
                    className={`flex flex-col items-start p-2.5 rounded-xl border text-left transition-all ${
                      active
                        ? 'border-stone-900 bg-stone-900 text-white'
                        : 'border-stone-200 bg-white text-stone-800 hover:border-stone-400'
                    }`}
                  >
                    <span className="text-xs font-bold leading-tight">{opt.label}</span>
                    <span
                      className={`text-[10px] mt-0.5 leading-tight ${
                        active ? 'text-stone-300' : 'text-stone-500'
                      }`}
                    >
                      {opt.hint}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Spread Heading & Subtitle */}
      {tab === 'heading' && (
        <div className="space-y-3 pt-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-500 mb-1">
                Titre en haut de la double page
              </label>
              <input
                type="text"
                maxLength={85}
                value={customization.heading ?? ''}
                onChange={(e) => updateField({ heading: e.target.value })}
                placeholder="Ex. Mes héros Manga, Carnage du dimanche..."
                className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 focus:bg-white focus:border-stone-900 outline-none text-sm text-stone-900"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-500 mb-1">
                Sous-titre ou date libre (optionnel)
              </label>
              <input
                type="text"
                maxLength={130}
                value={customization.subtitle ?? ''}
                onChange={(e) => updateField({ subtitle: e.target.value })}
                placeholder="Ex. Fait aux feutres alcool sans gomme"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 focus:bg-white focus:border-stone-900 outline-none text-sm text-stone-900"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                Police stylisée
              </p>
              <div className="flex flex-wrap gap-1.5">
                {FONT_OPTIONS.map((f) => {
                  const active = (customization.headingFont ?? 'display') === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => updateField({ headingFont: f.id })}
                      className={`px-3 py-1.5 rounded-lg border text-sm transition-colors ${f.className} ${
                        active
                          ? 'bg-stone-900 text-white border-stone-900'
                          : 'bg-white text-stone-800 border-stone-200 hover:border-stone-400'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                Couleur d&apos;encre
              </p>
              <div className="flex items-center gap-2">
                {INK_COLOR_OPTIONS.map((c) => {
                  const active = (customization.headingColor ?? 'ink') === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      title={c.label}
                      onClick={() => updateField({ headingColor: c.id })}
                      className={`w-7 h-7 rounded-full transition-transform ${c.swatchClass} ${
                        active ? 'ring-2 ring-offset-2 ring-stone-900 scale-110' : 'hover:scale-105'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Free-placed Text Notes, Character Tags & Speech Bubbles */}
      {tab === 'text' && (
        <div className="space-y-3 pt-1">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              maxLength={115}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddNote();
                }
              }}
              placeholder="Nom de personnage, réplique BD, note perso..."
              className="flex-1 px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 focus:bg-white focus:border-stone-900 outline-none text-sm text-stone-900"
            />
            <button
              type="button"
              disabled={!noteText.trim() || notes.length >= 12}
              onClick={() => handleAddNote()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-stone-900 text-white hover:bg-stone-800 disabled:opacity-40 text-xs font-bold whitespace-nowrap transition-colors"
            >
              <Plus className="w-4 h-4" />
              Poser sur la page
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Box style */}
            <div className="flex flex-wrap items-center gap-1">
              {TEXT_BOX_STYLE_OPTIONS.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setNoteStyle(st.id)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                    noteStyle === st.id
                      ? 'bg-amber-100 border-amber-500 text-amber-950'
                      : 'bg-white border-stone-200 text-stone-700 hover:border-stone-400'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {/* Font */}
            <div className="flex flex-wrap items-center gap-1">
              {FONT_OPTIONS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setNoteFont(f.id)}
                  className={`px-2.5 py-1 rounded-lg border text-xs transition-colors ${f.className} ${
                    noteFont === f.id
                      ? 'bg-stone-900 text-white border-stone-900'
                      : 'bg-white text-stone-800 border-stone-200 hover:border-stone-400'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Size */}
            <div className="flex items-center gap-1 border border-stone-200 rounded-lg p-0.5 bg-stone-50">
              {(['sm', 'md', 'lg'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setNoteSize(sz)}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-bold uppercase ${
                    noteSize === sz ? 'bg-stone-900 text-white' : 'text-stone-600'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>

            {/* Ink colors */}
            <div className="flex items-center gap-1.5">
              {INK_COLOR_OPTIONS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  title={c.label}
                  onClick={() => setNoteColor(c.id)}
                  className={`w-6 h-6 rounded-full transition-transform ${c.swatchClass} ${
                    noteColor === c.id ? 'ring-2 ring-offset-1 ring-stone-900 scale-110' : ''
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <span className="text-[11px] text-stone-500 mr-1">Idées rapides :</span>
            {['Mon personnage préféré', 'Coup de cœur !', 'Zéro gomme !', 'À suivre...'].map(
              (preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={notes.length >= 12}
                  onClick={() => handleAddNote(preset)}
                  className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-[11px] font-medium transition-colors"
                >
                  + {preset}
                </button>
              )
            )}
          </div>
        </div>
      )}

      {/* TAB 4: Illustrated SVG Stickers */}
      {tab === 'stickers' && (
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between">
            <p className="text-[11px] text-stone-500">
              Clique sur un sticker pour le coller sur la page, puis glisse-le où tu veux ({stickers.length}/16)
            </p>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
            {BOOK_STICKERS.map((st) => (
              <button
                key={st.id}
                type="button"
                disabled={stickers.length >= 16}
                onClick={() => handleAddSticker(st.id)}
                className="group flex flex-col items-center justify-center gap-1 p-2 rounded-xl border border-stone-200 bg-stone-50/70 hover:bg-amber-50 hover:border-amber-400 disabled:opacity-40 transition-all"
              >
                <BookStickerGraphic
                  stickerId={st.id}
                  size={44}
                  className="group-hover:scale-110 transition-transform"
                />
                <span className="text-[10px] font-semibold text-stone-700 leading-tight truncate max-w-full">
                  {st.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// =============================================================================
// INTERACTIVE DRAGGABLE OVERLAY LAYER FOR OPEN DOUBLE-PAGE SPREAD
// =============================================================================

interface BookSpreadOverlayLayerProps {
  customization: BookSpreadCustomization;
  isEditing: boolean;
  darkPaper?: boolean;
  onChange: (next: BookSpreadCustomization) => void;
}

type DragTarget =
  | { kind: 'note'; id: string }
  | { kind: 'sticker'; id: string };

export const BookSpreadOverlayLayer: React.FC<BookSpreadOverlayLayerProps> = ({
  customization,
  isEditing,
  darkPaper = false,
  onChange,
}) => {
  const layerRef = useRef<HTMLDivElement | null>(null);
  const [selected, setSelected] = useState<DragTarget | null>(null);
  const [draftNotes, setDraftNotes] = useState<BookPageTextNote[]>(customization.notes ?? []);
  const [draftStickers, setDraftStickers] = useState<BookPageSticker[]>(
    customization.stickers ?? []
  );

  const draggingRef = useRef<{
    target: DragTarget;
    pointerId: number;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);

  const latestNotesRef = useRef(draftNotes);
  const latestStickersRef = useRef(draftStickers);
  latestNotesRef.current = draftNotes;
  latestStickersRef.current = draftStickers;

  useEffect(() => {
    if (!draggingRef.current) {
      setDraftNotes(customization.notes ?? []);
      setDraftStickers(customization.stickers ?? []);
    }
  }, [customization.notes, customization.stickers]);

  useEffect(() => {
    if (!isEditing) {
      setSelected(null);
    }
  }, [isEditing]);

  if (draftNotes.length === 0 && draftStickers.length === 0) {
    return null;
  }

  const commit = (nextNotes: BookPageTextNote[], nextStickers: BookPageSticker[]) => {
    onChange({
      ...customization,
      notes: nextNotes,
      stickers: nextStickers,
    });
  };

  const handlePointerDownItem = (
    e: React.PointerEvent<HTMLDivElement>,
    target: DragTarget,
    origX: number,
    origY: number
  ) => {
    if (!isEditing) return;
    // Don't start drag when clicking a micro-toolbar control button
    if ((e.target as HTMLElement).closest('button')) return;
    e.stopPropagation();
    setSelected(target);
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = {
      target,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX,
      origY,
      moved: false,
    };
  };

  const handlePointerMoveItem = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = draggingRef.current;
    const container = layerRef.current;
    if (!drag || !container || drag.pointerId !== e.pointerId) return;
    e.stopPropagation();
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dxPct = ((e.clientX - drag.startClientX) / rect.width) * 100;
    const dyPct = ((e.clientY - drag.startClientY) / rect.height) * 100;
    const nextX = Math.max(4, Math.min(96, Math.round((drag.origX + dxPct) * 10) / 10));
    const nextY = Math.max(4, Math.min(96, Math.round((drag.origY + dyPct) * 10) / 10));
    drag.moved = true;

    if (drag.target.kind === 'note') {
      setDraftNotes((prev) =>
        prev.map((n) => (n.id === drag.target.id ? { ...n, x: nextX, y: nextY } : n))
      );
    } else {
      setDraftStickers((prev) =>
        prev.map((st) => (st.id === drag.target.id ? { ...st, x: nextX, y: nextY } : st))
      );
    }
  };

  const handlePointerUpItem = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = draggingRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    e.stopPropagation();
    draggingRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (drag.moved) {
      commit(latestNotesRef.current, latestStickersRef.current);
    }
  };

  const updateNote = (id: string, patch: Partial<BookPageTextNote>) => {
    const nextNotes = draftNotes.map((n) => (n.id === id ? { ...n, ...patch } : n));
    setDraftNotes(nextNotes);
    commit(nextNotes, draftStickers);
  };

  const deleteNote = (id: string) => {
    const nextNotes = draftNotes.filter((n) => n.id !== id);
    setDraftNotes(nextNotes);
    setSelected(null);
    commit(nextNotes, draftStickers);
  };

  const updateSticker = (id: string, patch: Partial<BookPageSticker>) => {
    const nextStickers = draftStickers.map((st) => (st.id === id ? { ...st, ...patch } : st));
    setDraftStickers(nextStickers);
    commit(draftNotes, nextStickers);
  };

  const deleteSticker = (id: string) => {
    const nextStickers = draftStickers.filter((st) => st.id !== id);
    setDraftStickers(nextStickers);
    setSelected(null);
    commit(draftNotes, nextStickers);
  };

  const getNoteBoxClasses = (note: BookPageTextNote): string => {
    const fontClass = getFontClass(note.font);
    const sizeClass =
      note.size === 'lg'
        ? 'text-lg sm:text-2xl'
        : note.size === 'sm'
          ? 'text-xs sm:text-sm'
          : 'text-sm sm:text-lg';

    switch (note.style) {
      case 'ribbon':
        return `${fontClass} ${sizeClass} ${getInkColorClass(note.color, false)} bg-[#fffdf7] border-2 border-stone-800/85 px-3.5 py-1.5 shadow-[3px_3px_0_rgba(24,24,27,0.85)]`;
      case 'postit':
        return `${fontClass} ${sizeClass} ${getInkColorClass(note.color, false)} bg-[#fef08a] border border-amber-300 px-3.5 py-2.5 shadow-[0_6px_14px_rgba(24,24,27,0.18)] max-w-[230px]`;
      case 'speech_bubble':
        return `${fontClass} ${sizeClass} ${getInkColorClass(note.color, false)} bg-white border-[2.5px] border-stone-900 rounded-2xl px-4 py-2 shadow-[0_6px_14px_rgba(24,24,27,0.16)] relative`;
      case 'comic_burst':
        return `${fontClass} ${sizeClass} ${getInkColorClass(note.color, false)} bg-amber-300 border-[2.5px] border-stone-900 px-4 py-1.5 shadow-[4px_4px_0_#18181b] uppercase tracking-wide`;
      default:
        return `${fontClass} ${sizeClass} ${getInkColorClass(note.color, darkPaper)} px-2 py-1 drop-shadow-[0_1px_1px_rgba(255,255,255,0.35)]`;
    }
  };

  return (
    <div
      ref={layerRef}
      className="absolute inset-0 z-30 pointer-events-none overflow-hidden"
    >
      {/* Free-placed Text Notes & Speech Bubbles */}
      {draftNotes.map((note) => {
        const isSel = isEditing && selected?.kind === 'note' && selected.id === note.id;
        return (
          <div
            key={note.id}
            style={{
              left: `${note.x}%`,
              top: `${note.y}%`,
              transform: `translate(-50%, -50%) rotate(${note.rotate}deg)`,
            }}
            onPointerDown={(e) => handlePointerDownItem(e, { kind: 'note', id: note.id }, note.x, note.y)}
            onPointerMove={handlePointerMoveItem}
            onPointerUp={handlePointerUpItem}
            className={`absolute select-none ${
              isEditing ? 'pointer-events-auto cursor-grab active:cursor-grabbing touch-none' : 'pointer-events-none'
            }`}
          >
            {isSel && (
              <div
                style={{ transform: `rotate(${-note.rotate}deg)` }}
                className="absolute -top-11 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-stone-900 text-white px-2 py-1 rounded-xl shadow-lg whitespace-nowrap z-40"
              >
                <Move className="w-3 h-3 text-amber-300 mr-0.5" />
                <button
                  type="button"
                  title="Pivoter à gauche"
                  onClick={() => updateNote(note.id, { rotate: Math.max(-25, note.rotate - 6) })}
                  className="p-1 hover:bg-white/15 rounded-md"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Pivoter à droite"
                  onClick={() => updateNote(note.id, { rotate: Math.min(25, note.rotate + 6) })}
                  className="p-1 hover:bg-white/15 rounded-md"
                >
                  <RotateCw className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Supprimer"
                  onClick={() => deleteNote(note.id)}
                  className="p-1 text-rose-300 hover:bg-rose-500/20 rounded-md"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            )}

            <div
              className={`${getNoteBoxClasses(note)} leading-snug text-center ${
                isEditing
                  ? isSel
                    ? 'ring-2 ring-blue-500 ring-offset-2'
                    : 'hover:ring-2 hover:ring-amber-400/80'
                  : ''
              }`}
            >
              {note.text}
              {note.style === 'speech_bubble' && (
                <span
                  aria-hidden="true"
                  className="absolute -bottom-2.5 left-5 w-4 h-4 bg-white border-r-[2.5px] border-b-[2.5px] border-stone-900 rotate-45"
                />
              )}
            </div>
          </div>
        );
      })}

      {/* Free-placed Illustrated Stickers */}
      {draftStickers.map((st) => {
        const isSel = isEditing && selected?.kind === 'sticker' && selected.id === st.id;
        const pxSize = Math.round(64 * st.scale);
        return (
          <div
            key={st.id}
            style={{
              left: `${st.x}%`,
              top: `${st.y}%`,
              transform: `translate(-50%, -50%) rotate(${st.rotate}deg)`,
            }}
            onPointerDown={(e) => handlePointerDownItem(e, { kind: 'sticker', id: st.id }, st.x, st.y)}
            onPointerMove={handlePointerMoveItem}
            onPointerUp={handlePointerUpItem}
            className={`absolute select-none ${
              isEditing ? 'pointer-events-auto cursor-grab active:cursor-grabbing touch-none' : 'pointer-events-none'
            }`}
          >
            {isSel && (
              <div
                style={{ transform: `rotate(${-st.rotate}deg)` }}
                className="absolute -top-11 left-1/2 -translate-x-1/2 flex items-center gap-1 bg-stone-900 text-white px-2 py-1 rounded-xl shadow-lg whitespace-nowrap z-40"
              >
                <button
                  type="button"
                  title="Réduire"
                  onClick={() =>
                    updateSticker(st.id, { scale: Math.max(0.55, Math.round((st.scale - 0.15) * 100) / 100) })
                  }
                  className="p-1 hover:bg-white/15 rounded-md"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Agrandir"
                  onClick={() =>
                    updateSticker(st.id, { scale: Math.min(1.85, Math.round((st.scale + 0.15) * 100) / 100) })
                  }
                  className="p-1 hover:bg-white/15 rounded-md"
                >
                  <Plus className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Pivoter à gauche"
                  onClick={() => updateSticker(st.id, { rotate: Math.max(-35, st.rotate - 10) })}
                  className="p-1 hover:bg-white/15 rounded-md"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Pivoter à droite"
                  onClick={() => updateSticker(st.id, { rotate: Math.min(35, st.rotate + 10) })}
                  className="p-1 hover:bg-white/15 rounded-md"
                >
                  <RotateCw className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Supprimer"
                  onClick={() => deleteSticker(st.id)}
                  className="p-1 text-rose-300 hover:bg-rose-500/20 rounded-md"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            )}

            <div
              className={`rounded-xl p-0.5 ${
                isEditing
                  ? isSel
                    ? 'ring-2 ring-blue-500 bg-white/20'
                    : 'hover:ring-2 hover:ring-amber-400/80'
                  : ''
              }`}
            >
              <BookStickerGraphic stickerId={st.stickerId} size={pxSize} />
            </div>
          </div>
        );
      })}
    </div>
  );
};
