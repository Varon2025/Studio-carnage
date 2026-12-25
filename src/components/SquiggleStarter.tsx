import React, { useEffect, useRef, useState } from 'react';
import { Eraser, RefreshCw } from 'lucide-react';

type StarterStyle = 'trait' | 'forme' | 'duo';
type ComplexityLevel = 'simple' | 'fou';

interface SquiggleStarterProps {
  seed: number;
  onRegenerate: () => void;
}

function createPrng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export const SquiggleStarter: React.FC<SquiggleStarterProps> = ({ seed, onRegenerate }) => {
  const baseCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [style, setStyle] = useState<StarterStyle>('trait');
  const [complexity, setComplexity] = useState<ComplexityLevel>('simple');
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasUserStrokes, setHasUserStrokes] = useState(false);

  useEffect(() => {
    const canvas = baseCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const styleOffset = style === 'trait' ? 17 : style === 'forme' ? 43 : 89;
    const compOffset = complexity === 'simple' ? 5 : 101;
    const rand = createPrng(seed + styleOffset + compOffset);

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);

    // Light dot grid for easy visual reference
    ctx.fillStyle = 'rgba(24, 24, 27, 0.08)';
    for (let x = 24; x < width; x += 24) {
      for (let y = 24; y < height; y += 24) {
        ctx.fillRect(x, y, 1.5, 1.5);
      }
    }

    if (style === 'trait') {
      // Clean, bold single curve — super easy to recopy on paper in 2 seconds!
      ctx.strokeStyle = '#18181B';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const segments = complexity === 'simple' ? 2 : 4;
      const startX = width * (0.18 + rand() * 0.14);
      const startY = height * (0.28 + rand() * 0.44);

      ctx.beginPath();
      ctx.moveTo(startX, startY);

      let prevX = startX;
      for (let i = 0; i < segments; i++) {
        const progress = (i + 1) / segments;
        const targetX =
          width * (0.2 + progress * 0.62) + (rand() - 0.5) * (complexity === 'simple' ? 40 : 90);
        const targetY = height * (0.22 + rand() * 0.56);
        const cpX = (prevX + targetX) / 2 + (rand() - 0.5) * (complexity === 'simple' ? 65 : 130);
        const cpY = height * (0.12 + rand() * 0.76);
        ctx.quadraticCurveTo(cpX, cpY, targetX, targetY);
        prevX = targetX;
      }
      ctx.stroke();

      // Optional single accent dot or tiny hook so kids immediately spot a possible "eye" or "nose"
      ctx.fillStyle = '#1D4ED8';
      ctx.beginPath();
      ctx.arc(
        width * (0.35 + rand() * 0.3),
        height * (0.3 + rand() * 0.4),
        6,
        0,
        Math.PI * 2
      );
      ctx.fill();
    } else if (style === 'forme') {
      // Simple smooth organic potato / cloud silhouette (easy to trace or copy)
      const colors = ['#1D4ED8', '#DC2626', '#D97706'];
      const accent = colors[Math.floor(rand() * colors.length)];
      const cx = width * 0.5;
      const cy = height * 0.5;
      const points = complexity === 'simple' ? 6 : 9;
      const coords: { x: number; y: number }[] = [];

      for (let i = 0; i < points; i++) {
        const angle = (i / points) * Math.PI * 2;
        const baseR = complexity === 'simple' ? 72 : 62;
        const variance = complexity === 'simple' ? 28 : 52;
        const radius = baseR + rand() * variance;
        coords.push({
          x: cx + Math.cos(angle) * radius * 1.15,
          y: cy + Math.sin(angle) * radius * 0.85,
        });
      }

      ctx.beginPath();
      for (let i = 0; i < coords.length; i++) {
        const curr = coords[i];
        const next = coords[(i + 1) % coords.length];
        const midX = (curr.x + next.x) / 2;
        const midY = (curr.y + next.y) / 2;
        if (i === 0) ctx.moveTo(midX, midY);
        ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
      }
      ctx.closePath();

      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.14;
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.strokeStyle = '#18181B';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Just 2 tiny companion blobs in "fou" mode
      if (complexity === 'fou') {
        ctx.fillStyle = accent;
        ctx.globalAlpha = 0.25;
        for (let i = 0; i < 3; i++) {
          const ang = rand() * Math.PI * 2;
          const dist = 115 + rand() * 45;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist * 0.7, 8 + rand() * 8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    } else {
      // 2 (Simple) or 3 (Fou) clean, well-spaced basic shapes
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      const shapeCount = complexity === 'simple' ? 2 : 3;
      const centers =
        shapeCount === 2
          ? [
              { x: width * 0.34, y: height * (0.42 + rand() * 0.16) },
              { x: width * 0.66, y: height * (0.42 + rand() * 0.16) },
            ]
          : [
              { x: width * 0.25, y: height * (0.38 + rand() * 0.24) },
              { x: width * 0.5, y: height * (0.38 + rand() * 0.24) },
              { x: width * 0.75, y: height * (0.38 + rand() * 0.24) },
            ];

      const palette = ['#18181B', '#1D4ED8', '#DC2626'];
      const types = ['circle', 'triangle', 'rect', 'arc', 'zigzag'];

      centers.forEach((pos, idx) => {
        const picked = types[Math.floor(rand() * types.length)];
        ctx.strokeStyle = palette[idx % palette.length];
        ctx.save();
        ctx.translate(pos.x, pos.y);
        ctx.rotate((rand() - 0.5) * 0.7);

        if (picked === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, 32 + rand() * 14, 0, Math.PI * 2);
          ctx.stroke();
        } else if (picked === 'triangle') {
          const s = 36 + rand() * 14;
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.lineTo(s * 0.9, s * 0.75);
          ctx.lineTo(-s * 0.9, s * 0.75);
          ctx.closePath();
          ctx.stroke();
        } else if (picked === 'rect') {
          const w = 54 + rand() * 22;
          const h = 34 + rand() * 18;
          ctx.strokeRect(-w / 2, -h / 2, w, h);
        } else if (picked === 'arc') {
          ctx.beginPath();
          ctx.arc(0, 10, 38 + rand() * 12, Math.PI, 0);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(-40, 15);
          ctx.lineTo(-15, -20);
          ctx.lineTo(15, 20);
          ctx.lineTo(40, -15);
          ctx.stroke();
        }
        ctx.restore();
      });
    }
  }, [seed, style, complexity]);

  const clearOverlay = () => {
    const drawCanvas = drawCanvasRef.current;
    if (!drawCanvas) return;
    const ctx = drawCanvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
    setHasUserStrokes(false);
  };

  useEffect(() => {
    clearOverlay();
  }, [seed, style, complexity]);

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = drawCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCoords(e);
    ctx.strokeStyle = '#1D4ED8';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
    setHasUserStrokes(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    setIsDrawing(false);
  };

  return (
    <div className="bg-white border border-zinc-200 rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-bold text-zinc-900">Amorce facile à recopier</h3>
          <p className="text-sm text-zinc-600">
            Recopiez ce trait simple sur papier — ou gribouillez dessus au doigt / stylet pour tester une idée.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-lg">
            {(
              [
                ['trait', 'Trait simple'],
                ['forme', 'Forme patate'],
                ['duo', '2–3 Formes'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStyle(key)}
                className={`px-3 py-2 min-h-[40px] sm:min-h-[34px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  style === key
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-lg">
            {(
              [
                ['simple', 'Simple'],
                ['fou', 'Plus fou'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setComplexity(key)}
                className={`px-3 py-2 min-h-[40px] sm:min-h-[34px] text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  complexity === key
                    ? 'bg-white text-zinc-900 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {hasUserStrokes && (
            <button
              type="button"
              onClick={clearOverlay}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] sm:min-h-[36px] text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Eraser className="w-4 h-4" />
              Effacer
            </button>
          )}

          <button
            type="button"
            onClick={onRegenerate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] sm:min-h-[36px] text-xs font-medium text-zinc-900 bg-white border border-zinc-300 hover:bg-zinc-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Autre forme
          </button>
        </div>
      </div>

      <div className="relative w-full overflow-hidden rounded-xl border border-zinc-200 bg-white aspect-[16/9] sm:aspect-[2.4/1] max-h-[260px]">
        <canvas
          ref={baseCanvasRef}
          width={680}
          height={280}
          className="w-full h-full block select-none pointer-events-none"
        />
        <canvas
          ref={drawCanvasRef}
          width={680}
          height={280}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="absolute inset-0 w-full h-full touch-none cursor-crosshair"
        />
      </div>
    </div>
  );
};
