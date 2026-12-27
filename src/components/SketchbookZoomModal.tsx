import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Hand,
  Pin,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

export interface BookZoomSlide {
  id: string;
  src: string;
  title: string;
  subtitle: string;
  note?: string;
  challenges?: string[];
  externalUrl?: string;
  isReference?: boolean;
}

interface SketchbookZoomModalProps {
  slides: BookZoomSlide[];
  initialIndex: number;
  onClose: () => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 4.5;

export const SketchbookZoomModal: React.FC<SketchbookZoomModalProps> = ({
  slides,
  initialIndex,
  onClose,
}) => {
  const [index, setIndex] = useState(() =>
    Math.max(0, Math.min(slides.length - 1, initialIndex))
  );
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const touchSwipeRef = useRef<{ x: number; y: number } | null>(null);
  const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);
  const lastTapRef = useRef<number>(0);

  const current = slides[index] ?? slides[0];

  const resetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const clampPan = useCallback((nextX: number, nextY: number, targetZoom: number) => {
    if (targetZoom <= 1.02) return { x: 0, y: 0 };
    const rect = stageRef.current?.getBoundingClientRect();
    const maxOffsetX = rect ? (rect.width * (targetZoom - 1)) / 2 + 60 : 500;
    const maxOffsetY = rect ? (rect.height * (targetZoom - 1)) / 2 + 60 : 400;
    return {
      x: Math.max(-maxOffsetX, Math.min(maxOffsetX, nextX)),
      y: Math.max(-maxOffsetY, Math.min(maxOffsetY, nextY)),
    };
  }, []);

  const applyZoom = useCallback(
    (nextZoomRaw: number) => {
      const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(nextZoomRaw * 100) / 100));
      setZoom(clamped);
      setPan((prev) => clampPan(prev.x, prev.y, clamped));
    },
    [clampPan]
  );

  const goToIndex = useCallback(
    (nextIdx: number) => {
      if (slides.length === 0) return;
      const clamped = Math.max(0, Math.min(slides.length - 1, nextIdx));
      setIndex(clamped);
      resetView();
    },
    [slides.length, resetView]
  );

  const handlePrev = useCallback(() => {
    if (index > 0) goToIndex(index - 1);
  }, [index, goToIndex]);

  const handleNext = useCallback(() => {
    if (index < slides.length - 1) goToIndex(index + 1);
  }, [index, slides.length, goToIndex]);

  // Keyboard shortcuts: Esc, Left/Right, +, -, 0
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        applyZoom(zoom + 0.5);
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        applyZoom(zoom - 0.5);
      } else if (e.key === '0') {
        e.preventDefault();
        resetView();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, handlePrev, handleNext, applyZoom, zoom, resetView]);

  // Wheel zoom on the image viewport
  const handleWheel = (e: React.WheelEvent) => {
    if (!current?.src) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.35 : -0.35;
    applyZoom(zoom + delta);
  };

  // Pointer drag pan when zoomed in
  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return; // Handled by dedicated touch handlers (pinch + swipe)
    if (zoom <= 1.02) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan(clampPan(dragStartRef.current.panX + dx, dragStartRef.current.panY + dy, zoom));
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  // Touch handlers: pinch-to-zoom, 1-finger pan when zoomed, swipe prev/next when at 1x, double-tap toggle
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartRef.current = { dist: Math.hypot(dx, dy) || 1, zoom };
      dragStartRef.current = null;
      touchSwipeRef.current = null;
      return;
    }

    if (e.touches.length === 1) {
      const t = e.touches[0];
      const now = Date.now();
      if (now - lastTapRef.current < 280) {
        lastTapRef.current = 0;
        if (zoom > 1.1) resetView();
        else applyZoom(2.5);
        return;
      }
      lastTapRef.current = now;

      if (zoom > 1.02) {
        setIsDragging(true);
        dragStartRef.current = { x: t.clientX, y: t.clientY, panX: pan.x, panY: pan.y };
      } else {
        touchSwipeRef.current = { x: t.clientX, y: t.clientY };
      }
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchStartRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const ratio = dist / pinchStartRef.current.dist;
      applyZoom(pinchStartRef.current.zoom * ratio);
      return;
    }

    if (e.touches.length === 1 && isDragging && dragStartRef.current) {
      const t = e.touches[0];
      const dx = t.clientX - dragStartRef.current.x;
      const dy = t.clientY - dragStartRef.current.y;
      setPan(clampPan(dragStartRef.current.panX + dx, dragStartRef.current.panY + dy, zoom));
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (e.touches.length < 2) {
      pinchStartRef.current = null;
    }
    if (isDragging) {
      setIsDragging(false);
      dragStartRef.current = null;
    }
    if (touchSwipeRef.current && zoom <= 1.02) {
      const start = touchSwipeRef.current;
      touchSwipeRef.current = null;
      const t = e.changedTouches[0];
      if (!t) return;
      const dx = t.clientX - start.x;
      const dy = t.clientY - start.y;
      if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        if (dx < 0) handleNext();
        else handlePrev();
      }
    }
  };

  const handleDoubleClick = () => {
    if (!current?.src) return;
    if (zoom > 1.1) resetView();
    else applyZoom(2.5);
  };

  if (!current) return null;

  const zoomPct = Math.round(zoom * 100);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Zoom image : ${current.title}`}
      className="fixed inset-0 z-[70] bg-zinc-950/96 backdrop-blur-sm text-stone-100 flex flex-col select-none"
    >
      {/* Top Bar: Image Counter, Title & Zoom Controls */}
      <header className="px-3 sm:px-6 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-400">
            <span className="font-mono font-semibold text-amber-300 tabular-nums">
              {index + 1} / {slides.length}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">
              {current.isReference ? 'Modèle de référence' : current.subtitle}
            </span>
          </div>
          <h3 className="font-display font-bold text-base sm:text-lg text-white truncate">
            {current.title}
          </h3>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {current.src && (
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/10 border border-white/10">
              <button
                type="button"
                onClick={() => applyZoom(zoom - 0.5)}
                disabled={zoom <= MIN_ZOOM}
                aria-label="Dézoomer"
                className="w-9 h-9 rounded-lg hover:bg-white/15 disabled:opacity-35 flex items-center justify-center transition-colors cursor-pointer disabled:cursor-default"
              >
                <ZoomOut className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => (zoom > 1.1 ? resetView() : applyZoom(2))}
                title="Cliquer pour basculer entre 100 % et 200 %"
                className="px-2.5 h-9 rounded-lg hover:bg-white/15 font-mono text-xs font-bold tabular-nums min-w-[54px] text-center transition-colors cursor-pointer"
              >
                {zoomPct}%
              </button>

              <button
                type="button"
                onClick={() => applyZoom(zoom + 0.5)}
                disabled={zoom >= MAX_ZOOM}
                aria-label="Zoomer"
                className="w-9 h-9 rounded-lg hover:bg-white/15 disabled:opacity-35 flex items-center justify-center transition-colors cursor-pointer disabled:cursor-default"
              >
                <ZoomIn className="w-4 h-4" />
              </button>

              {zoom > 1.02 && (
                <button
                  type="button"
                  onClick={resetView}
                  aria-label="Réinitialiser le zoom"
                  title="Réinitialiser (100 %)"
                  className="w-9 h-9 rounded-lg hover:bg-white/15 text-amber-300 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {current.externalUrl && (
            <a
              href={current.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 h-10 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Source</span>
            </a>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le zoom"
            className="w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Interactive Zoom & Pan Viewport */}
      <div
        ref={stageRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onDoubleClick={handleDoubleClick}
        className={`relative flex-1 overflow-hidden flex items-center justify-center p-4 sm:p-8 touch-none ${
          zoom > 1.02
            ? isDragging
              ? 'cursor-grabbing'
              : 'cursor-grab'
            : current.src
              ? 'cursor-zoom-in'
              : ''
        }`}
      >
        {current.src ? (
          <img
            src={current.src}
            alt={current.title}
            referrerPolicy="no-referrer"
            draggable={false}
            style={{
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
              transition: isDragging ? 'none' : 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
            className="max-w-full max-h-full object-contain rounded-lg shadow-2xl will-change-transform"
          />
        ) : (
          <div className="max-w-md text-center space-y-4 px-6 py-10 rounded-2xl bg-white/5 border border-white/10">
            <Pin className="w-8 h-8 text-amber-300 mx-auto" />
            <p className="text-sm text-stone-200">
              Cette référence est enregistrée sous forme de lien web externe.
            </p>
            {current.externalUrl && (
              <a
                href={current.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-bold transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Ouvrir le lien modèle</span>
              </a>
            )}
          </div>
        )}

        {/* Floating Image-by-Image Prev / Next Arrows */}
        {index > 0 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handlePrev();
            }}
            aria-label="Image précédente"
            className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-zinc-900/85 hover:bg-zinc-800 border border-white/15 text-white flex items-center justify-center shadow-xl transition-transform hover:scale-105 cursor-pointer z-20"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}
        {index < slides.length - 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleNext();
            }}
            aria-label="Image suivante"
            className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-zinc-900/85 hover:bg-zinc-800 border border-white/15 text-white flex items-center justify-center shadow-xl transition-transform hover:scale-105 cursor-pointer z-20"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        )}

        {/* Quiet Zoom Hint Pill at bottom of stage */}
        {current.src && (
          <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/60 text-[11px] text-stone-300 flex items-center gap-1.5 whitespace-nowrap">
            {zoom > 1.02 ? (
              <>
                <Hand className="w-3 h-3 text-amber-300" />
                <span>Glissez pour explorer · Double-clic pour revenir à 100 %</span>
              </>
            ) : (
              <>
                <ZoomIn className="w-3 h-3 text-amber-300" />
                <span>Double-clic, molette ou pincement pour zoomer</span>
              </>
            )}
          </div>
        )}
      </div>

      {/* Bottom Caption + Quick Filmstrip (Image-by-Image Selector) */}
      <footer className="px-3 sm:px-6 py-3 border-t border-white/10 bg-zinc-950/90 space-y-2.5 shrink-0">
        {(current.note || (current.challenges && current.challenges.length > 0)) && (
          <div className="text-center text-xs text-stone-300 space-y-0.5 max-w-3xl mx-auto">
            {current.challenges && current.challenges.length > 0 && (
              <p className="text-stone-400">Défis : {current.challenges.join(' · ')}</p>
            )}
            {current.note && <p className="italic">« {current.note} »</p>}
          </div>
        )}

        {slides.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 justify-start sm:justify-center">
            {slides.map((slide, idx) => {
              const active = idx === index;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => goToIndex(idx)}
                  title={slide.title}
                  className={`relative w-14 h-11 sm:w-16 sm:h-12 rounded-lg overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                    active
                      ? 'border-amber-400 scale-105 opacity-100'
                      : 'border-white/15 opacity-60 hover:opacity-95'
                  }`}
                >
                  {slide.src ? (
                    <img
                      src={slide.src}
                      alt={slide.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover bg-zinc-900"
                    />
                  ) : (
                    <div className="w-full h-full bg-zinc-800 flex items-center justify-center">
                      <Pin className="w-3.5 h-3.5 text-amber-300" />
                    </div>
                  )}
                  {slide.isReference && (
                    <span className="absolute bottom-0 inset-x-0 bg-black/75 text-[9px] font-bold text-amber-300 text-center leading-tight py-0.5">
                      Réf
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </footer>
    </div>
  );
};
