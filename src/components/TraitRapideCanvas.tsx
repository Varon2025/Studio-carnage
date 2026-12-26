import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Eraser, PenTool, Trash2, Undo2 } from 'lucide-react';
import type { TraitStroke } from '../types/traitRapide';

interface TraitRapideCanvasProps {
  strokes: TraitStroke[];
  onStrokesChange?: (next: TraitStroke[]) => void;
  readOnly?: boolean;
  locked?: boolean;
  emptyHint?: string;
}

const PEN_SIZES: { id: string; label: string; size: number; dotClass: string }[] = [
  { id: 'thin', label: 'Fin', size: 0.0055, dotClass: 'w-2 h-2' },
  { id: 'medium', label: 'Moyen', size: 0.011, dotClass: 'w-3 h-3' },
  { id: 'thick', label: 'Épais', size: 0.02, dotClass: 'w-4 h-4' },
];

const ERASER_SIZE = 0.042;

function renderStrokesToCanvas(
  canvas: HTMLCanvasElement,
  strokes: TraitStroke[],
  activeStroke: TraitStroke | null
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const width = canvas.width;
  const height = canvas.height;

  // Crisp whiteboard background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  const allStrokes = activeStroke ? [...strokes, activeStroke] : strokes;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const stroke of allStrokes) {
    const pts = stroke.points;
    if (pts.length < 2) continue;

    ctx.strokeStyle = stroke.eraser ? '#FFFFFF' : '#111827';
    ctx.fillStyle = stroke.eraser ? '#FFFFFF' : '#111827';
    ctx.lineWidth = Math.max(1.5, stroke.size * width);

    if (pts.length === 2) {
      const x = pts[0] * width;
      const y = pts[1] * height;
      ctx.beginPath();
      ctx.arc(x, y, ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }

    ctx.beginPath();
    ctx.moveTo(pts[0] * width, pts[1] * height);

    for (let i = 2; i < pts.length - 2; i += 2) {
      const cx = pts[i] * width;
      const cy = pts[i + 1] * height;
      const nx = pts[i + 2] * width;
      const ny = pts[i + 3] * height;
      ctx.quadraticCurveTo(cx, cy, (cx + nx) / 2, (cy + ny) / 2);
    }

    const lastX = pts[pts.length - 2] * width;
    const lastY = pts[pts.length - 1] * height;
    ctx.lineTo(lastX, lastY);
    ctx.stroke();
  }
}

export const TraitRapideCanvas: React.FC<TraitRapideCanvasProps> = ({
  strokes,
  onStrokesChange,
  readOnly = false,
  locked = false,
  emptyHint = 'Dessinez vite ici avec le doigt ou la souris !',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeStrokeRef = useRef<TraitStroke | null>(null);
  const strokesRef = useRef<TraitStroke[]>(strokes);
  const isDrawingRef = useRef(false);

  const [penSize, setPenSize] = useState<number>(PEN_SIZES[1].size);
  const [isEraser, setIsEraser] = useState<boolean>(false);

  useEffect(() => {
    strokesRef.current = strokes;
    if (canvasRef.current) {
      renderStrokesToCanvas(canvasRef.current, strokes, activeStrokeRef.current);
    }
  }, [strokes]);

  const resizeCanvas = useCallback(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    renderStrokesToCanvas(canvas, strokesRef.current, activeStrokeRef.current);
  }, []);

  useEffect(() => {
    resizeCanvas();
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => resizeCanvas());
    observer.observe(container);
    return () => observer.disconnect();
  }, [resizeCanvas]);

  // Flush any in-progress stroke immediately if the canvas gets locked (e.g. STOP! arrives mid-stroke)
  useEffect(() => {
    if (locked && isDrawingRef.current && activeStrokeRef.current) {
      isDrawingRef.current = false;
      const finished = activeStrokeRef.current;
      activeStrokeRef.current = null;
      const next = [...strokesRef.current, finished];
      strokesRef.current = next;
      onStrokesChange?.(next);
    }
  }, [locked, onStrokesChange]);

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    return [Math.round(nx * 10000) / 10000, Math.round(ny * 10000) / 10000];
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (readOnly || locked) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const pt = getNormalizedPoint(e);
    if (!pt) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    activeStrokeRef.current = {
      points: [pt[0], pt[1]],
      size: isEraser ? ERASER_SIZE : penSize,
      eraser: isEraser,
    };

    if (canvasRef.current) {
      renderStrokesToCanvas(canvasRef.current, strokesRef.current, activeStrokeRef.current);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !activeStrokeRef.current || readOnly || locked) return;
    const pt = getNormalizedPoint(e);
    if (!pt) return;

    const pts = activeStrokeRef.current.points;
    const prevX = pts[pts.length - 2];
    const prevY = pts[pts.length - 1];
    // Skip micro-jitter points under ~0.2% of width to keep payload lean and curves buttery
    const dx = pt[0] - prevX;
    const dy = pt[1] - prevY;
    if (dx * dx + dy * dy < 0.000004) return;

    pts.push(pt[0], pt[1]);
    if (canvasRef.current) {
      renderStrokesToCanvas(canvasRef.current, strokesRef.current, activeStrokeRef.current);
    }
  };

  const commitActiveStroke = () => {
    if (!isDrawingRef.current || !activeStrokeRef.current) return;
    isDrawingRef.current = false;
    const finished = activeStrokeRef.current;
    activeStrokeRef.current = null;
    const next = [...strokesRef.current, finished];
    strokesRef.current = next;
    onStrokesChange?.(next);
    if (canvasRef.current) {
      renderStrokesToCanvas(canvasRef.current, next, null);
    }
  };

  const handleUndo = () => {
    if (readOnly || locked || strokes.length === 0) return;
    const next = strokes.slice(0, -1);
    strokesRef.current = next;
    onStrokesChange?.(next);
  };

  const handleClear = () => {
    if (readOnly || locked || strokes.length === 0) return;
    strokesRef.current = [];
    onStrokesChange?.([]);
  };

  return (
    <div className="space-y-3">
      {/* Crisp Whiteboard Slate */}
      <div
        ref={containerRef}
        className={`relative w-full aspect-[4/3] bg-white rounded-2xl border-2 overflow-hidden shadow-xs ${
          locked
            ? 'border-zinc-300 opacity-95'
            : readOnly
              ? 'border-zinc-200'
              : 'border-zinc-900'
        }`}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={commitActiveStroke}
          onPointerCancel={commitActiveStroke}
          className={`w-full h-full block touch-none select-none ${
            readOnly || locked ? 'cursor-default' : isEraser ? 'cursor-cell' : 'cursor-crosshair'
          }`}
        />

        {strokes.length === 0 && !isDrawingRef.current && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4 text-center">
            <p className="text-xs sm:text-sm font-medium text-zinc-400">
              {readOnly ? 'Ardoise vierge (aucun trait tracé)' : emptyHint}
            </p>
          </div>
        )}
      </div>

      {/* Tactile Drawing Controls (hidden in readOnly mode) */}
      {!readOnly && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-zinc-50 border border-zinc-200 rounded-2xl p-2">
          {/* Pen Thickness + Eraser */}
          <div className="flex items-center gap-1.5">
            {PEN_SIZES.map((preset) => {
              const active = !isEraser && penSize === preset.size;
              return (
                <button
                  key={preset.id}
                  type="button"
                  disabled={locked}
                  onClick={() => {
                    setIsEraser(false);
                    setPenSize(preset.size);
                  }}
                  title={`Trait ${preset.label}`}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 min-h-[44px] rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-40 ${
                    active
                      ? 'bg-zinc-950 text-white'
                      : 'bg-white text-zinc-700 border border-zinc-200 hover:border-zinc-400'
                  }`}
                >
                  <span
                    className={`rounded-full ${preset.dotClass} ${
                      active ? 'bg-white' : 'bg-zinc-900'
                    }`}
                  />
                  <span className="hidden sm:inline">{preset.label}</span>
                </button>
              );
            })}

            <button
              type="button"
              disabled={locked}
              onClick={() => setIsEraser((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-40 ${
                isEraser
                  ? 'bg-blue-700 text-white'
                  : 'bg-white text-zinc-700 border border-zinc-200 hover:border-zinc-400'
              }`}
            >
              {isEraser ? <PenTool className="w-4 h-4" /> : <Eraser className="w-4 h-4" />}
              <span>Gomme</span>
            </button>
          </div>

          {/* Undo + Clear All */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={locked || strokes.length === 0}
              onClick={handleUndo}
              title="Annuler le dernier trait"
              className="inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-xl text-xs font-semibold bg-white text-zinc-700 border border-zinc-200 hover:border-zinc-400 transition-colors cursor-pointer disabled:opacity-40"
            >
              <Undo2 className="w-4 h-4" />
              <span className="hidden sm:inline">Annuler</span>
            </button>

            <button
              type="button"
              disabled={locked || strokes.length === 0}
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-xl text-xs font-semibold bg-white text-rose-700 border border-rose-200 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-40"
            >
              <Trash2 className="w-4 h-4" />
              <span>Tout effacer</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
