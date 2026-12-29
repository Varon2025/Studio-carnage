import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronsDown,
  ChevronsUp,
  Cloud,
  CloudOff,
  LayoutGrid,
  Loader2,
  Minus,
  Move,
  Palette,
  Pencil,
  Plus,
  RotateCcw,
  RotateCw,
  Save,
  Sparkles,
  Sticker,
  Trash2,
  Type,
  X,
  Zap,
} from 'lucide-react';
import {
  BookFontStyle,
  BookInkColor,
  BookPageSticker,
  BookPageTextNote,
  BookPaperTheme,
  BookSaveStatus,
  BookSpreadCustomization,
  BookSpreadEffect,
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
  SPREAD_EFFECT_OPTIONS,
  SPREAD_LAYOUT_OPTIONS,
  TEXT_BOX_STYLE_OPTIONS,
} from './SketchbookStickers';

type StudioTab = 'layout' | 'fx' | 'text' | 'stickers' | 'heading';

interface SketchbookPageStudioProps {
  spreadLabel: string;
  customization: BookSpreadCustomization;
  isMultiDrawingSpread: boolean;
  bookSaveStatus?: BookSaveStatus;
  bookSaveError?: string | null;
  firestoreConnected?: boolean;
  onForceSave?: () => void;
  onResetFreeFrames?: () => void;
  onChange: (next: BookSpreadCustomization) => void;
  onClose: () => void;
}

export const SketchbookPageStudio: React.FC<SketchbookPageStudioProps> = ({
  spreadLabel,
  customization,
  isMultiDrawingSpread,
  bookSaveStatus = 'idle',
  bookSaveError = null,
  firestoreConnected = false,
  onForceSave,
  onResetFreeFrames,
  onChange,
  onClose,
}) => {
  const [tab, setTab] = useState<StudioTab>('layout');
  const [noteText, setNoteText] = useState('');
  const [noteFont, setNoteFont] = useState<BookFontStyle>('comic');
  const [noteColor, setNoteColor] = useState<BookInkColor>('ink');
  const [noteStyle, setNoteStyle] = useState<BookTextBoxStyle>('speech_bubble');
  const [noteSize, setNoteSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [stickerCat, setStickerCat] = useState<'all' | 'bd' | 'atelier' | 'tampon'>('all');

  const currentPaper: BookPaperTheme = customization.paper ?? 'cream';
  const currentLayout: BookSpreadLayout = customization.layout ?? 'auto';
  const currentFx: BookSpreadEffect = customization.fx ?? 'none';
  const notes = customization.notes ?? [];
  const stickers = customization.stickers ?? [];
  const hasFreeFrames =
    customization.drawingFrames && Object.keys(customization.drawingFrames).length > 0;

  const updateField = (patch: Partial<BookSpreadCustomization>) => {
    onChange({
      ...customization,
      ...patch,
    });
  };

  const handleAddNote = (
    overrideText?: string,
    overrideStyle?: BookTextBoxStyle,
    overrideFont?: BookFontStyle
  ) => {
    const text = (overrideText ?? noteText).trim();
    if (!text) return;
    const count = notes.length;
    const chosenStyle = overrideStyle ?? noteStyle;
    const chosenFont = overrideFont ?? noteFont;
    const newNote: BookPageTextNote = {
      id: `note_${Date.now().toString(36)}_${count}`,
      text: text.slice(0, 140),
      font: chosenFont,
      color:
        currentPaper === 'charcoal' && noteColor === 'ink' && (chosenStyle === 'plain' || chosenStyle === 'sfx_manga')
          ? 'white'
          : noteColor,
      style: chosenStyle,
      size: noteSize,
      x: 24 + ((count * 17) % 52),
      y: 16 + ((count * 13) % 56),
      rotate: chosenStyle === 'sfx_manga' ? -9 : count % 2 === 0 ? -3 : 3,
      z: 32 + count,
    };
    updateField({ notes: [...notes, newNote].slice(0, 16) });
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
      z: 35 + count,
    };
    updateField({ stickers: [...stickers, newSticker].slice(0, 24) });
  };

  const handleClearDecor = () => {
    onChange({
      paper: customization.paper,
      layout: customization.layout,
      fx: 'none',
      drawingFrames: customization.drawingFrames,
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
    currentFx !== 'none' ||
    notes.length > 0 ||
    stickers.length > 0;

  return (
    <div className="rounded-2xl border border-stone-300 bg-white/95 backdrop-blur-sm shadow-[0_14px_34px_rgba(24,24,27,0.12)] p-3 sm:p-4 space-y-3">
      {/* Top Header + Save Status + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-amber-100 text-amber-800 border border-amber-300 shrink-0">
            <Sparkles className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-display font-bold text-stone-900 truncate">
              Atelier Collage A4 · {spreadLabel}
            </p>
            <p className="text-[11px] text-stone-500">
              {currentLayout === 'free_collage'
                ? 'Glisse tes dessins, textes et stickers partout sur la double feuille A4'
                : 'Personnalise le papier A4, les effets BD/Manga, textes et stickers'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Honest Save Status Cue */}
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
              bookSaveStatus === 'saving'
                ? 'bg-blue-50 text-blue-700'
                : bookSaveStatus === 'saved'
                  ? 'bg-emerald-50 text-emerald-700'
                  : bookSaveStatus === 'error'
                    ? 'bg-rose-50 text-rose-700'
                    : bookSaveStatus === 'local_only'
                      ? 'bg-amber-50 text-amber-800'
                      : 'bg-stone-100 text-stone-600'
            }`}
          >
            {bookSaveStatus === 'saving' && <Loader2 className="w-3 h-3 animate-spin" />}
            {bookSaveStatus === 'saved' && <Check className="w-3 h-3" />}
            {bookSaveStatus === 'error' && <AlertCircle className="w-3 h-3" />}
            {bookSaveStatus === 'local_only' && <CloudOff className="w-3 h-3" />}
            {bookSaveStatus === 'idle' && <Cloud className="w-3 h-3" />}
            <span>
              {bookSaveStatus === 'saving'
                ? 'Enregistrement…'
                : bookSaveStatus === 'saved'
                  ? 'Enregistré ✓'
                  : bookSaveStatus === 'error'
                    ? 'Erreur cloud'
                    : bookSaveStatus === 'local_only'
                      ? 'Local (clique Enregistrer)'
                      : firestoreConnected
                        ? 'Synchro auto'
                        : 'Sauvegarde locale'}
            </span>
          </span>

          {onForceSave && (
            <button
              type="button"
              onClick={onForceSave}
              disabled={bookSaveStatus === 'saving'}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Enregistrer
            </button>
          )}

          {hasDecorItems && (
            <button
              type="button"
              onClick={handleClearDecor}
              className="px-2.5 py-1.5 rounded-lg border border-stone-200 text-stone-600 hover:text-rose-700 hover:border-rose-200 hover:bg-rose-50 text-[11px] font-semibold transition-colors cursor-pointer"
            >
              Effacer décors
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-stone-900 text-white hover:bg-stone-800 text-xs font-semibold transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            Terminer
          </button>
        </div>
      </div>

      {bookSaveError && (
        <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
          {bookSaveError}
        </p>
      )}

      {/* Mode Tabs (5 Tabs) */}
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => setTab('layout')}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors border cursor-pointer ${
            tab === 'layout'
              ? 'bg-stone-900 text-white border-stone-900'
              : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
          }`}
        >
          <LayoutGrid className="w-3.5 h-3.5" />
          Feuille A4 &amp; Collage
        </button>
        <button
          type="button"
          onClick={() => setTab('fx')}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors border cursor-pointer ${
            tab === 'fx'
              ? 'bg-stone-900 text-white border-stone-900'
              : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
          }`}
        >
          <Zap className="w-3.5 h-3.5" />
          Effets BD / Manga
          {currentFx !== 'none' && (
            <span className="w-2 h-2 rounded-full bg-amber-400" />
          )}
        </button>
        <button
          type="button"
          onClick={() => setTab('text')}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors border cursor-pointer ${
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
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors border cursor-pointer ${
            tab === 'stickers'
              ? 'bg-stone-900 text-white border-stone-900'
              : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
          }`}
        >
          <Sticker className="w-3.5 h-3.5" />
          Stickers ({BOOK_STICKERS.length})
          {stickers.length > 0 && (
            <span className="ml-0.5 text-[10px] font-mono opacity-80">({stickers.length})</span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setTab('heading')}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors border cursor-pointer ${
            tab === 'heading'
              ? 'bg-stone-900 text-white border-stone-900'
              : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
          }`}
        >
          <Palette className="w-3.5 h-3.5" />
          Titre de page
        </button>
      </div>

      {/* TAB 1: A4 Paper texture + Free Collage & Spread Layouts */}
      {tab === 'layout' && (
        <div className="space-y-4 pt-1">
          {/* Prominent 1-Click Free Collage Toggle Banner */}
          <div
            className={`flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border-2 transition-colors ${
              currentLayout === 'free_collage'
                ? 'border-blue-600 bg-blue-50/70'
                : 'border-stone-200 bg-stone-50/80'
            }`}
          >
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-stone-900 flex items-center gap-1.5">
                <Move className="w-3.5 h-3.5 text-blue-700" />
                <span>Collage libre sur feuille A4</span>
              </p>
              <p className="text-[11px] text-stone-600 mt-0.5">
                {currentLayout === 'free_collage'
                  ? 'Actif ! Glisse chaque dessin où tu veux sur la double page, redimensionne par les coins et gère les plans.'
                  : 'Active ce mode pour placer, redimensionner et superposer librement tes dessins sur la feuille A4.'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {currentLayout === 'free_collage' && hasFreeFrames && onResetFreeFrames && (
                <button
                  type="button"
                  onClick={onResetFreeFrames}
                  className="px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-100 text-[11px] font-semibold text-stone-700 cursor-pointer"
                >
                  Réinitialiser positions
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  updateField({
                    layout: currentLayout === 'free_collage' ? 'auto' : 'free_collage',
                  })
                }
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  currentLayout === 'free_collage'
                    ? 'bg-stone-900 text-white hover:bg-stone-800'
                    : 'bg-blue-700 text-white hover:bg-blue-800'
                }`}
              >
                {currentLayout === 'free_collage' ? 'Collage libre actif ✓' : 'Activer Collage libre A4'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-500">
                Papier de la feuille A4
              </p>
              <div className="grid grid-cols-4 sm:grid-cols-7 lg:grid-cols-4 gap-2">
                {PAPER_THEME_OPTIONS.map((paper) => {
                  const active = currentPaper === paper.id;
                  return (
                    <button
                      key={paper.id}
                      type="button"
                      onClick={() => updateField({ paper: paper.id })}
                      className={`flex flex-col items-center gap-1 p-1.5 rounded-xl border text-center transition-all cursor-pointer ${
                        active
                          ? 'border-stone-900 ring-2 ring-stone-900/15 bg-stone-50'
                          : 'border-stone-200 hover:border-stone-400 bg-white'
                      }`}
                    >
                      <span
                        className={`w-full h-7 rounded-md border border-stone-300/80 ${paper.swatchClass}`}
                      />
                      <span className="text-[10px] font-semibold text-stone-800 leading-tight">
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
                  Mise en page
                </p>
                {!isMultiDrawingSpread && currentLayout !== 'free_collage' && (
                  <span className="text-[10px] text-stone-400">
                    Libre A4 fonctionne même avec 1 dessin
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {SPREAD_LAYOUT_OPTIONS.map((opt) => {
                  const active = currentLayout === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateField({ layout: opt.id })}
                      className={`flex flex-col items-start p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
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
        </div>
      )}

      {/* TAB 2: BD / MANGA FULL-SPREAD GRAPHIC EFFECTS */}
      {tab === 'fx' && (
        <div className="space-y-2.5 pt-1">
          <p className="text-[11px] text-stone-600">
            Ajoute un effet graphique BD ou Manga sur toute la double page A4 (lignes de vitesse, impact radial, trame Ben-Day…)
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {SPREAD_EFFECT_OPTIONS.map((opt) => {
              const active = currentFx === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateField({ fx: opt.id })}
                  className={`flex flex-col items-start p-2.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                    active
                      ? 'border-stone-950 bg-stone-950 text-white'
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
      )}

      {/* TAB 3: Free-placed Text Notes, Character Tags, Manga SFX & Comic Bubbles */}
      {tab === 'text' && (
        <div className="space-y-3 pt-1">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              maxLength={135}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddNote();
                }
              }}
              placeholder="Réplique BD, pensée, onomatopée (WHOOSH!), nom de personnage..."
              className="flex-1 px-3 py-2 rounded-xl border border-stone-300 bg-stone-50 focus:bg-white focus:border-stone-900 outline-none text-sm text-stone-900"
            />
            <button
              type="button"
              disabled={!noteText.trim() || notes.length >= 16}
              onClick={() => handleAddNote()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-stone-900 text-white hover:bg-stone-800 disabled:opacity-40 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Poser sur la page
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Box style (9 styles including BD/Manga bubbles & SFX) */}
            <div className="flex flex-wrap items-center gap-1">
              {TEXT_BOX_STYLE_OPTIONS.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setNoteStyle(st.id)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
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
                  className={`px-2.5 py-1 rounded-lg border text-xs transition-colors cursor-pointer ${f.className} ${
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
                  className={`px-2 py-0.5 rounded-md text-[11px] font-bold uppercase cursor-pointer ${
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
                  className={`w-6 h-6 rounded-full transition-transform cursor-pointer ${c.swatchClass} ${
                    noteColor === c.id ? 'ring-2 ring-offset-1 ring-stone-900 scale-110' : ''
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <span className="text-[11px] text-stone-500 mr-1">Idées BD / Manga :</span>
            {[
              { label: 'WHOOSH !', style: 'sfx_manga' as BookTextBoxStyle, font: 'comic' as BookFontStyle },
              { label: 'PENDANT CE TEMPS...', style: 'narration_box' as BookTextBoxStyle, font: 'display' as BookFontStyle },
              { label: 'NANI ?!', style: 'shout_bubble' as BookTextBoxStyle, font: 'comic' as BookFontStyle },
              { label: 'Hmm... intéressant', style: 'thought_bubble' as BookTextBoxStyle, font: 'handwritten' as BookFontStyle },
              { label: 'Coup de cœur !', style: 'ribbon' as BookTextBoxStyle, font: 'marker' as BookFontStyle },
              { label: 'À suivre...', style: 'narration_box' as BookTextBoxStyle, font: 'comic' as BookFontStyle },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                disabled={notes.length >= 16}
                onClick={() => handleAddNote(preset.label, preset.style, preset.font)}
                className="px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-[11px] font-medium transition-colors cursor-pointer"
              >
                + {preset.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: 28 Illustrated SVG Stickers with Category Filter */}
      {tab === 'stickers' && (
        <div className="space-y-2.5 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-stone-500">
              Clique sur un sticker pour le poser sur la feuille A4, puis glisse-le où tu veux ({stickers.length}/24)
            </p>
            <div className="flex items-center gap-1">
              {([
                { id: 'all', label: 'Tous (28)' },
                { id: 'bd', label: 'BD & Manga' },
                { id: 'atelier', label: 'Atelier' },
                { id: 'tampon', label: 'Tampons' },
              ] as const).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setStickerCat(cat.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                    stickerCat === cat.id
                      ? 'bg-stone-900 text-white'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-7 lg:grid-cols-10 gap-1.5 max-h-[210px] overflow-y-auto pr-1">
            {BOOK_STICKERS.filter(
              (st) => stickerCat === 'all' || st.category === stickerCat
            ).map((st) => (
              <button
                key={st.id}
                type="button"
                disabled={stickers.length >= 24}
                onClick={() => handleAddSticker(st.id)}
                className="group flex flex-col items-center justify-center gap-1 p-1.5 rounded-xl border border-stone-200 bg-stone-50/70 hover:bg-amber-50 hover:border-amber-400 disabled:opacity-40 transition-all cursor-pointer"
              >
                <BookStickerGraphic
                  stickerId={st.id}
                  size={40}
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

      {/* TAB 5: Spread Heading & Subtitle */}
      {tab === 'heading' && (
        <div className="space-y-3 pt-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-stone-500 mb-1">
                Titre en haut de la double page A4
              </label>
              <input
                type="text"
                maxLength={85}
                value={customization.heading ?? ''}
                onChange={(e) => updateField({ heading: e.target.value })}
                placeholder="Ex. Chapitre 1 — Mes héros Manga"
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
                      className={`px-3 py-1.5 rounded-lg border text-sm transition-colors cursor-pointer ${f.className} ${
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
                      className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${c.swatchClass} ${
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
    </div>
  );
};

// =============================================================================
// INTERACTIVE DRAGGABLE OVERLAY LAYER FOR OPEN A4 DOUBLE-PAGE SPREAD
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
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteValue, setEditingNoteValue] = useState<string>('');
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
      setEditingNoteId(null);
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
    if ((e.target as HTMLElement).closest('button, input')) return;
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
    const nextX = Math.max(3, Math.min(97, Math.round((drag.origX + dxPct) * 10) / 10));
    const nextY = Math.max(3, Math.min(97, Math.round((drag.origY + dyPct) * 10) / 10));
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
    setEditingNoteId(null);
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

  const getAllSpreadZValues = (): number[] => {
    const frameZs = Object.values(customization.drawingFrames ?? {}).map((f) => f.z ?? 10);
    const noteZs = draftNotes.map((n) => n.z ?? 32);
    const stickerZs = draftStickers.map((s) => s.z ?? 35);
    return [...frameZs, ...noteZs, ...stickerZs];
  };

  const adjustOverlayLayer = (
    kind: 'note' | 'sticker',
    id: string,
    action: 'front' | 'up' | 'down' | 'back'
  ) => {
    const curZ =
      kind === 'note'
        ? draftNotes.find((n) => n.id === id)?.z ?? 32
        : draftStickers.find((s) => s.id === id)?.z ?? 35;

    const allZs = getAllSpreadZValues();
    const maxZ = allZs.length > 0 ? Math.max(...allZs) : 35;
    const minZ = allZs.length > 0 ? Math.min(...allZs) : 6;

    let nextZ = curZ;
    if (action === 'front') {
      nextZ = Math.min(48, Math.max(curZ + 1, maxZ + 1));
    } else if (action === 'back') {
      nextZ = Math.max(4, Math.min(curZ - 1, minZ - 1));
    } else if (action === 'up') {
      const above = allZs.filter((z) => z > curZ).sort((a, b) => a - b);
      nextZ = above.length > 0 ? Math.min(48, above[0] + 1) : Math.min(48, curZ + 2);
    } else {
      const below = allZs.filter((z) => z < curZ).sort((a, b) => b - a);
      nextZ = below.length > 0 ? Math.max(4, below[0] - 1) : Math.max(4, curZ - 2);
    }

    if (kind === 'note') {
      updateNote(id, { z: nextZ });
    } else {
      updateSticker(id, { z: nextZ });
    }
  };

  const cycleNoteSize = (note: BookPageTextNote) => {
    const nextSize = note.size === 'sm' ? 'md' : note.size === 'md' ? 'lg' : 'sm';
    updateNote(note.id, { size: nextSize });
  };

  const saveInlineEdit = (id: string) => {
    const cleaned = editingNoteValue.trim().slice(0, 140);
    if (cleaned) {
      updateNote(id, { text: cleaned });
    }
    setEditingNoteId(null);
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
        return `${fontClass} ${sizeClass} ${getInkColorClass(note.color, false)} bg-white border-[2.5px] border-stone-900 rounded-2xl px-4 py-2 shadow-[0_6px_14px_rgba(24,24,27,0.16)] relative max-w-[260px]`;
      case 'thought_bubble':
        return `${fontClass} ${sizeClass} ${getInkColorClass(note.color, false)} bg-white border-[2.5px] border-stone-900 rounded-[28px] px-4 py-2.5 shadow-[0_6px_14px_rgba(24,24,27,0.14)] relative max-w-[250px]`;
      case 'shout_bubble':
        return `${fontClass} ${sizeClass} ${getInkColorClass(note.color, false)} bg-white border-[3px] border-stone-950 px-4 py-2 shadow-[4px_4px_0_#18181b] uppercase tracking-wider relative`;
      case 'narration_box':
        return `${fontClass} ${sizeClass} ${getInkColorClass(note.color, false)} bg-[#fef9c3] border-2 border-stone-950 px-3.5 py-1.5 shadow-[3px_3px_0_#18181b] max-w-[280px]`;
      case 'comic_burst':
        return `${fontClass} ${sizeClass} ${getInkColorClass(note.color, false)} bg-amber-300 border-[2.5px] border-stone-900 px-4 py-1.5 shadow-[4px_4px_0_#18181b] uppercase tracking-wide`;
      case 'sfx_manga':
        return `${fontClass} ${
          note.size === 'lg'
            ? 'text-2xl sm:text-4xl'
            : note.size === 'sm'
              ? 'text-base sm:text-xl'
              : 'text-xl sm:text-3xl'
        } ${getInkColorClass(note.color, darkPaper)} uppercase tracking-wider px-2 py-0.5 font-extrabold`;
      default:
        return `${fontClass} ${sizeClass} ${getInkColorClass(note.color, darkPaper)} px-2 py-1 drop-shadow-[0_1px_1px_rgba(255,255,255,0.35)]`;
    }
  };

  return (
    <div
      ref={layerRef}
      className="absolute inset-0 pointer-events-none overflow-hidden"
    >
      {/* Free-placed Text Notes, Manga SFX & Comic Bubbles */}
      {draftNotes.map((note) => {
        const isSel = isEditing && selected?.kind === 'note' && selected.id === note.id;
        const isInlineEditing = isEditing && editingNoteId === note.id;
        const flipBarBelow = note.y < 20;
        return (
          <div
            key={note.id}
            style={{
              left: `${note.x}%`,
              top: `${note.y}%`,
              zIndex: note.z ?? 32,
              transform: `translate(-50%, -50%) rotate(${note.rotate}deg)`,
            }}
            onPointerDown={(e) =>
              handlePointerDownItem(e, { kind: 'note', id: note.id }, note.x, note.y)
            }
            onPointerMove={handlePointerMoveItem}
            onPointerUp={handlePointerUpItem}
            onDoubleClick={(e) => {
              if (!isEditing) return;
              e.stopPropagation();
              setEditingNoteId(note.id);
              setEditingNoteValue(note.text);
            }}
            className={`absolute select-none ${
              isEditing
                ? 'pointer-events-auto cursor-grab active:cursor-grabbing touch-none'
                : 'pointer-events-none'
            }`}
          >
            {isSel && !isInlineEditing && (
              <div
                style={{ transform: `rotate(${-note.rotate}deg)` }}
                className={`absolute ${
                  flipBarBelow ? '-bottom-11' : '-top-11'
                } left-1/2 -translate-x-1/2 flex items-center gap-0.5 bg-stone-950 text-white px-2 py-1 rounded-xl shadow-lg border border-white/15 whitespace-nowrap z-50`}
              >
                <Move className="w-3 h-3 text-amber-300 mr-0.5" />
                <button
                  type="button"
                  title="Modifier le texte"
                  onClick={() => {
                    setEditingNoteId(note.id);
                    setEditingNoteValue(note.text);
                  }}
                  className="p-1 hover:bg-white/15 rounded-md cursor-pointer"
                >
                  <Pencil className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Taille S / M / L"
                  onClick={() => cycleNoteSize(note)}
                  className="px-1.5 py-0.5 hover:bg-white/15 rounded-md text-[10px] font-mono font-bold uppercase cursor-pointer"
                >
                  {note.size}
                </button>
                <button
                  type="button"
                  title="Pivoter à gauche"
                  onClick={() => updateNote(note.id, { rotate: Math.max(-45, note.rotate - 6) })}
                  className="p-1 hover:bg-white/15 rounded-md cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Pivoter à droite"
                  onClick={() => updateNote(note.id, { rotate: Math.min(45, note.rotate + 6) })}
                  className="p-1 hover:bg-white/15 rounded-md cursor-pointer"
                >
                  <RotateCw className="w-3 h-3" />
                </button>
                <span className="w-px h-3.5 bg-white/20 mx-0.5" />
                <button
                  type="button"
                  title="Tout devant (au-dessus de tout)"
                  onClick={() => adjustOverlayLayer('note', note.id, 'front')}
                  className="p-1 hover:bg-white/15 rounded-md cursor-pointer"
                >
                  <ChevronsUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Monter d'un plan"
                  onClick={() => adjustOverlayLayer('note', note.id, 'up')}
                  className="p-1 hover:bg-white/15 rounded-md cursor-pointer"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Descendre d'un plan"
                  onClick={() => adjustOverlayLayer('note', note.id, 'down')}
                  className="p-1 hover:bg-white/15 rounded-md cursor-pointer"
                >
                  <ArrowDown className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Tout derrière (sous les dessins)"
                  onClick={() => adjustOverlayLayer('note', note.id, 'back')}
                  className="p-1 hover:bg-white/15 rounded-md cursor-pointer"
                >
                  <ChevronsDown className="w-3 h-3" />
                </button>
                <span className="w-px h-3.5 bg-white/20 mx-0.5" />
                <button
                  type="button"
                  title="Supprimer"
                  onClick={() => deleteNote(note.id)}
                  className="p-1 text-rose-300 hover:bg-rose-500/20 rounded-md cursor-pointer"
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
              style={
                note.style === 'sfx_manga'
                  ? {
                      textShadow: darkPaper
                        ? '2px 2px 0 #09090b, -2px -2px 0 #09090b, 2px -2px 0 #09090b, -2px 2px 0 #09090b'
                        : '2px 2px 0 #ffffff, -2px -2px 0 #ffffff, 2px -2px 0 #ffffff, -2px 2px 0 #ffffff, 4px 4px 0 rgba(24,24,27,0.35)',
                    }
                  : note.style === 'shout_bubble'
                    ? {
                        clipPath:
                          'polygon(4% 12%, 18% 0%, 34% 10%, 52% 0%, 68% 10%, 85% 0%, 96% 14%, 100% 42%, 95% 68%, 100% 90%, 82% 100%, 64% 91%, 48% 100%, 32% 91%, 14% 100%, 2% 86%, 6% 58%, 0% 34%)',
                        padding: '14px 22px',
                      }
                    : undefined
              }
            >
              {isInlineEditing ? (
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    autoFocus
                    maxLength={140}
                    value={editingNoteValue}
                    onChange={(e) => setEditingNoteValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') saveInlineEdit(note.id);
                      if (e.key === 'Escape') setEditingNoteId(null);
                    }}
                    onBlur={() => saveInlineEdit(note.id)}
                    className="bg-white/95 text-stone-950 px-2 py-0.5 rounded border border-blue-600 text-sm outline-none min-w-[120px]"
                  />
                </div>
              ) : (
                note.text
              )}

              {note.style === 'speech_bubble' && (
                <span
                  aria-hidden="true"
                  className="absolute -bottom-2.5 left-5 w-4 h-4 bg-white border-r-[2.5px] border-b-[2.5px] border-stone-900 rotate-45"
                />
              )}
              {note.style === 'thought_bubble' && (
                <>
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-3 left-6 w-3 h-3 rounded-full bg-white border-2 border-stone-900"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-5 left-3.5 w-2 h-2 rounded-full bg-white border-2 border-stone-900"
                  />
                </>
              )}
            </div>
          </div>
        );
      })}

      {/* Free-placed Illustrated Stickers */}
      {draftStickers.map((st) => {
        const isSel = isEditing && selected?.kind === 'sticker' && selected.id === st.id;
        const pxSize = Math.round(64 * st.scale);
        const flipBarBelow = st.y < 20;
        return (
          <div
            key={st.id}
            style={{
              left: `${st.x}%`,
              top: `${st.y}%`,
              zIndex: st.z ?? 35,
              transform: `translate(-50%, -50%) rotate(${st.rotate}deg)`,
            }}
            onPointerDown={(e) =>
              handlePointerDownItem(e, { kind: 'sticker', id: st.id }, st.x, st.y)
            }
            onPointerMove={handlePointerMoveItem}
            onPointerUp={handlePointerUpItem}
            className={`absolute select-none ${
              isEditing
                ? 'pointer-events-auto cursor-grab active:cursor-grabbing touch-none'
                : 'pointer-events-none'
            }`}
          >
            {isSel && (
              <div
                style={{ transform: `rotate(${-st.rotate}deg)` }}
                className={`absolute ${
                  flipBarBelow ? '-bottom-11' : '-top-11'
                } left-1/2 -translate-x-1/2 flex items-center gap-0.5 bg-stone-950 text-white px-2 py-1 rounded-xl shadow-lg border border-white/15 whitespace-nowrap z-50`}
              >
                <button
                  type="button"
                  title="Réduire"
                  onClick={() =>
                    updateSticker(st.id, {
                      scale: Math.max(0.55, Math.round((st.scale - 0.15) * 100) / 100),
                    })
                  }
                  className="p-1 hover:bg-white/15 rounded-md cursor-pointer"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Agrandir"
                  onClick={() =>
                    updateSticker(st.id, {
                      scale: Math.min(2.2, Math.round((st.scale + 0.15) * 100) / 100),
                    })
                  }
                  className="p-1 hover:bg-white/15 rounded-md cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Pivoter à gauche"
                  onClick={() => updateSticker(st.id, { rotate: Math.max(-45, st.rotate - 10) })}
                  className="p-1 hover:bg-white/15 rounded-md cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Pivoter à droite"
                  onClick={() => updateSticker(st.id, { rotate: Math.min(45, st.rotate + 10) })}
                  className="p-1 hover:bg-white/15 rounded-md cursor-pointer"
                >
                  <RotateCw className="w-3 h-3" />
                </button>
                <span className="w-px h-3.5 bg-white/20 mx-0.5" />
                <button
                  type="button"
                  title="Tout devant (au-dessus de tout)"
                  onClick={() => adjustOverlayLayer('sticker', st.id, 'front')}
                  className="p-1 hover:bg-white/15 rounded-md cursor-pointer"
                >
                  <ChevronsUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Monter d'un plan"
                  onClick={() => adjustOverlayLayer('sticker', st.id, 'up')}
                  className="p-1 hover:bg-white/15 rounded-md cursor-pointer"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Descendre d'un plan"
                  onClick={() => adjustOverlayLayer('sticker', st.id, 'down')}
                  className="p-1 hover:bg-white/15 rounded-md cursor-pointer"
                >
                  <ArrowDown className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Tout derrière (sous les dessins)"
                  onClick={() => adjustOverlayLayer('sticker', st.id, 'back')}
                  className="p-1 hover:bg-white/15 rounded-md cursor-pointer"
                >
                  <ChevronsDown className="w-3 h-3" />
                </button>
                <span className="w-px h-3.5 bg-white/20 mx-0.5" />
                <button
                  type="button"
                  title="Supprimer"
                  onClick={() => deleteSticker(st.id)}
                  className="p-1 text-rose-300 hover:bg-rose-500/20 rounded-md cursor-pointer"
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
