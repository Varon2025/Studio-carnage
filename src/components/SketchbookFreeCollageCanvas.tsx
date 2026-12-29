import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Crop,
  Maximize2,
  Move,
  Palette,
  RotateCcw,
  RotateCw,
  ZoomIn,
} from 'lucide-react';
import {
  BookFreeFrame,
  BookLinksMap,
  BookPresentationStyle,
} from '../types';
import {
  BookStickerTag,
  BookTapeOverlay,
  CroppedDrawingImage,
  getFrameWrapperClasses,
  resolveEffectiveCollageStyle,
} from './SketchbookCollageDecor';
import {
  BookStickerGraphic,
  getAspectRatioClass,
  getFontClass,
} from './SketchbookStickers';

export interface FreeCollageEntryItem {
  key: string;
  title: string;
  artistName: string;
  dateLabel: string;
  src: string;
  index: number;
}

export function computeDefaultA4Frames(
  entries: FreeCollageEntryItem[],
  existing?: Record<string, BookFreeFrame>
): Record<string, BookFreeFrame> {
  const result: Record<string, BookFreeFrame> = {};
  const count = entries.length;

  entries.forEach((entry, idx) => {
    const saved = existing?.[entry.key];
    if (saved) {
      result[entry.key] = { ...saved };
      return;
    }

    if (count === 1) {
      result[entry.key] = { x: 26, y: 50, w: 41, rotate: -1, z: 6 };
    } else if (count === 2) {
      result[entry.key] =
        idx === 0
          ? { x: 25, y: 50, w: 40, rotate: -2, z: 6 }
          : { x: 75, y: 50, w: 40, rotate: 2, z: 7 };
    } else if (count === 3) {
      const presets: BookFreeFrame[] = [
        { x: 26, y: 50, w: 41, rotate: -2, z: 6 },
        { x: 74, y: 29, w: 34, rotate: 3, z: 7 },
        { x: 74, y: 73, w: 34, rotate: -3, z: 8 },
      ];
      result[entry.key] = presets[idx] ?? { x: 50, y: 50, w: 34, rotate: 0, z: 6 + idx };
    } else {
      const presets: BookFreeFrame[] = [
        { x: 24, y: 29, w: 34, rotate: -2, z: 6 },
        { x: 26, y: 73, w: 34, rotate: 2, z: 7 },
        { x: 74, y: 29, w: 34, rotate: 2, z: 8 },
        { x: 76, y: 73, w: 34, rotate: -2, z: 9 },
      ];
      result[entry.key] = presets[idx % presets.length] ?? {
        x: 24 + ((idx * 17) % 52),
        y: 28 + ((idx * 19) % 46),
        w: 32,
        rotate: idx % 2 === 0 ? -2 : 2,
        z: 6 + idx,
      };
    }
  });

  return result;
}

interface SketchbookFreeCollageCanvasProps {
  entries: FreeCollageEntryItem[];
  savedFrames?: Record<string, BookFreeFrame>;
  bookLinks: BookLinksMap;
  bookStyle: BookPresentationStyle;
  isEditing: boolean;
  darkPaper?: boolean;
  onCommitFrames: (nextFrames: Record<string, BookFreeFrame>) => void;
  onOpenCrop: (entryKey: string) => void;
  onOpenStyle: (entryKey: string) => void;
  onOpenZoom: (entryKey: string) => void;
}

export const SketchbookFreeCollageCanvas: React.FC<SketchbookFreeCollageCanvasProps> = ({
  entries,
  savedFrames,
  bookLinks,
  bookStyle,
  isEditing,
  darkPaper = false,
  onCommitFrames,
  onOpenCrop,
  onOpenStyle,
  onOpenZoom,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [frames, setFrames] = useState<Record<string, BookFreeFrame>>(() =>
    computeDefaultA4Frames(entries, savedFrames)
  );

  const framesRef = useRef(frames);
  framesRef.current = frames;

  const dragRef = useRef<{
    key: string;
    mode: 'move' | 'resize-se' | 'resize-sw';
    pointerId: number;
    startClientX: number;
    startClientY: number;
    origFrame: BookFreeFrame;
    moved: boolean;
  } | null>(null);

  useEffect(() => {
    if (!dragRef.current) {
      setFrames(computeDefaultA4Frames(entries, savedFrames));
    }
  }, [entries, savedFrames]);

  useEffect(() => {
    if (!isEditing) {
      setSelectedKey(null);
    }
  }, [isEditing]);

  const startDrag = (
    e: React.PointerEvent,
    key: string,
    mode: 'move' | 'resize-se' | 'resize-sw'
  ) => {
    if (!isEditing) return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.stopPropagation();
    e.preventDefault();
    const cur = framesRef.current[key];
    if (!cur) return;
    setSelectedKey(key);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      key,
      mode,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origFrame: { ...cur },
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    const stage = stageRef.current;
    if (!drag || !stage || drag.pointerId !== e.pointerId) return;
    e.stopPropagation();
    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dxPct = ((e.clientX - drag.startClientX) / rect.width) * 100;
    const dyPct = ((e.clientY - drag.startClientY) / rect.height) * 100;
    const round1 = (v: number) => Math.round(v * 10) / 10;
    drag.moved = true;

    if (drag.mode === 'move') {
      const nextX = Math.max(5, Math.min(95, round1(drag.origFrame.x + dxPct)));
      const nextY = Math.max(8, Math.min(92, round1(drag.origFrame.y + dyPct)));
      setFrames((prev) => ({
        ...prev,
        [drag.key]: {
          ...prev[drag.key],
          x: nextX,
          y: nextY,
        },
      }));
    } else {
      const deltaW = drag.mode === 'resize-se' ? dxPct * 1.45 : -dxPct * 1.45;
      const nextW = Math.max(15, Math.min(88, round1(drag.origFrame.w + deltaW)));
      setFrames((prev) => ({
        ...prev,
        [drag.key]: {
          ...prev[drag.key],
          w: nextW,
        },
      }));
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    e.stopPropagation();
    dragRef.current = null;
    if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    }
    if (drag.moved) {
      onCommitFrames(framesRef.current);
    }
  };

  const updateFrame = (key: string, patch: Partial<BookFreeFrame>) => {
    const current = framesRef.current[key];
    if (!current) return;
    const next: Record<string, BookFreeFrame> = {
      ...framesRef.current,
      [key]: { ...current, ...patch },
    };
    setFrames(next);
    onCommitFrames(next);
  };

  const bringForward = (key: string) => {
    const maxZ = Math.max(
      10,
      ...Object.values(framesRef.current).map((f) => f.z || 5)
    );
    updateFrame(key, { z: Math.min(35, maxZ + 1) });
  };

  const sendBackward = (key: string) => {
    const cur = framesRef.current[key]?.z ?? 6;
    updateFrame(key, { z: Math.max(2, cur - 2) });
  };

  return (
    <div
      ref={stageRef}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setSelectedKey(null);
        }
      }}
      className="relative w-full h-full min-h-[460px] sm:min-h-[540px] lg:min-h-0"
    >
      {/* Subtle A4 helper banner while editing free collage */}
      {isEditing && (
        <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-stone-900/85 text-white text-[11px] font-semibold shadow-sm whitespace-nowrap">
          Mode Collage libre A4 · Glisse un dessin ou tire son coin pour redimensionner
        </div>
      )}

      {entries.map((entry) => {
        const frame = frames[entry.key] ?? { x: 50, y: 50, w: 38, rotate: 0, z: 6 };
        const link = bookLinks[entry.key];
        const style = resolveEffectiveCollageStyle(entry.key, entry.index, link, bookStyle);
        const isSel = isEditing && selectedKey === entry.key;
        const displayTitle = style.customTitle.trim() || entry.title;
        const isPolaroid = style.frameStyle === 'polaroid';
        const showPhotoCorners = style.frameStyle === 'photo_corners';
        const ratioCls = getAspectRatioClass(style.aspectRatio);

        return (
          <div
            key={entry.key}
            style={{
              left: `${frame.x}%`,
              top: `${frame.y}%`,
              width: `${frame.w}%`,
              zIndex: isSel ? 28 : frame.z,
              transform: `translate(-50%, -50%) rotate(${frame.rotate}deg)`,
            }}
            onPointerDown={(e) => startDrag(e, entry.key, 'move')}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className={`absolute select-none ${
              isEditing
                ? 'cursor-grab active:cursor-grabbing touch-none'
                : 'cursor-pointer'
            }`}
          >
            {/* Floating micro-toolbar above selected drawing in free collage mode */}
            {isSel && (
              <div
                style={{ transform: `rotate(${-frame.rotate}deg)` }}
                className="absolute -top-12 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1 bg-stone-950 text-white px-2 py-1 rounded-xl shadow-xl border border-white/15 whitespace-nowrap"
              >
                <Move className="w-3 h-3 text-amber-300 mr-0.5 shrink-0" />
                <button
                  type="button"
                  title="Incliner à gauche"
                  onClick={() =>
                    updateFrame(entry.key, { rotate: Math.max(-35, frame.rotate - 5) })
                  }
                  className="p-1 hover:bg-white/15 rounded-md cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Incliner à droite"
                  onClick={() =>
                    updateFrame(entry.key, { rotate: Math.min(35, frame.rotate + 5) })
                  }
                  className="p-1 hover:bg-white/15 rounded-md cursor-pointer"
                >
                  <RotateCw className="w-3 h-3" />
                </button>
                <span className="w-px h-3.5 bg-white/20 mx-0.5" />
                <button
                  type="button"
                  title="Mettre devant"
                  onClick={() => bringForward(entry.key)}
                  className="p-1 hover:bg-white/15 rounded-md cursor-pointer"
                >
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Passer derrière"
                  onClick={() => sendBackward(entry.key)}
                  className="p-1 hover:bg-white/15 rounded-md cursor-pointer"
                >
                  <ArrowDown className="w-3 h-3" />
                </button>
                <span className="w-px h-3.5 bg-white/20 mx-0.5" />
                <button
                  type="button"
                  title="Recadrer librement"
                  onClick={() => onOpenCrop(entry.key)}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 hover:bg-emerald-500/30 text-emerald-300 rounded-md text-[10px] font-bold cursor-pointer"
                >
                  <Crop className="w-3 h-3" />
                  <span>Recadrer</span>
                </button>
                <button
                  type="button"
                  title="Cadre, scotch, sticker"
                  onClick={() => onOpenStyle(entry.key)}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 hover:bg-amber-500/30 text-amber-300 rounded-md text-[10px] font-bold cursor-pointer"
                >
                  <Palette className="w-3 h-3" />
                  <span>Style</span>
                </button>
                <button
                  type="button"
                  title="Voir en grand"
                  onClick={() => onOpenZoom(entry.key)}
                  className="p-1 hover:bg-white/15 rounded-md cursor-pointer"
                >
                  <ZoomIn className="w-3 h-3" />
                </button>
              </div>
            )}

            {/* Tape, Sticker & Label Tag */}
            <BookTapeOverlay tapeStyle={style.tapeStyle} compact={frame.w < 34} />
            <BookStickerTag label={style.pinnedSticker} />
            {style.stickerId && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-4 -right-4 z-30 rotate-12"
              >
                <BookStickerGraphic
                  stickerId={style.stickerId}
                  size={frame.w < 32 ? 42 : 54}
                />
              </span>
            )}

            {/* Framed Drawing Card */}
            <div
              onClick={() => {
                if (!isEditing) {
                  onOpenZoom(entry.key);
                } else {
                  setSelectedKey(entry.key);
                }
              }}
              className={`relative group transition-shadow ${getFrameWrapperClasses(
                style.frameStyle,
                frame.w < 34
              )} ${
                isEditing
                  ? isSel
                    ? 'ring-2 ring-blue-600 ring-offset-2'
                    : 'hover:ring-2 hover:ring-amber-400/80'
                  : ''
              }`}
            >
              {showPhotoCorners && (
                <>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1.5 left-1.5 w-3 h-3 border-t-2 border-l-2 border-stone-400/75"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1.5 right-1.5 w-3 h-3 border-t-2 border-r-2 border-stone-400/75"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-1.5 left-1.5 w-3 h-3 border-b-2 border-l-2 border-stone-400/75"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-1.5 right-1.5 w-3 h-3 border-b-2 border-r-2 border-stone-400/75"
                  />
                </>
              )}

              <div
                className={`relative w-full ${ratioCls} overflow-hidden bg-stone-100 flex items-center justify-center`}
              >
                {entry.src ? (
                  <CroppedDrawingImage
                    src={entry.src}
                    alt={displayTitle}
                    styleConfig={style}
                    fillHeight={style.aspectRatio !== 'free'}
                  />
                ) : (
                  <div className="py-10 text-xs text-stone-400">Image indisponible</div>
                )}

                {/* Character nameplate ribbon */}
                {style.characterName.trim() && (
                  <span
                    className={`pointer-events-none absolute bottom-2 left-2 max-w-[88%] truncate px-2 py-0.5 bg-stone-950/90 text-amber-300 border border-amber-300/40 rounded-xs text-[11px] sm:text-xs shadow-md ${getFontClass(style.titleFont)}`}
                  >
                    {style.characterName.trim()}
                  </span>
                )}

                {!isEditing && (
                  <span className="pointer-events-none absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity w-7 h-7 rounded-lg bg-stone-950/75 text-white flex items-center justify-center shadow">
                    <Maximize2 className="w-3.5 h-3.5" />
                  </span>
                )}
              </div>

              {isPolaroid ? (
                <div className="pt-2 px-0.5 flex items-baseline justify-between gap-2">
                  <p className={`text-xs text-stone-900 truncate ${getFontClass(style.titleFont)}`}>
                    {displayTitle}
                  </p>
                  <span className="text-[10px] font-mono text-stone-500 shrink-0">
                    {entry.artistName}
                  </span>
                </div>
              ) : (
                style.captionText.trim() && (
                  <p
                    className={`mt-1.5 text-[11px] truncate ${
                      darkPaper && style.frameStyle === 'minimal'
                        ? 'text-stone-700'
                        : 'text-stone-700'
                    } ${getFontClass(style.titleFont)}`}
                  >
                    {style.captionText.trim()}
                  </p>
                )
              )}

              {/* Corner resize handles in Edit Mode */}
              {isSel && (
                <>
                  <span
                    title="Redimensionner"
                    onPointerDown={(e) => startDrag(e, entry.key, 'resize-se')}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    className="absolute -bottom-2.5 -right-2.5 z-40 w-6 h-6 rounded-full bg-blue-600 border-2 border-white shadow-md cursor-nwse-resize flex items-center justify-center touch-none"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-white" />
                  </span>
                  <span
                    title="Redimensionner"
                    onPointerDown={(e) => startDrag(e, entry.key, 'resize-sw')}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    className="absolute -bottom-2.5 -left-2.5 z-40 w-6 h-6 rounded-full bg-blue-600 border-2 border-white shadow-md cursor-nesw-resize flex items-center justify-center touch-none"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-white" />
                  </span>
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
