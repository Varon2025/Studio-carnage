import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenterHorizontal,
  ArrowDown,
  ArrowUp,
  ChevronsDown,
  ChevronsUp,
  Crop,
  Layers,
  Link2,
  Maximize2,
  Minus,
  Move,
  Palette,
  Plus,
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
      result[entry.key] = { x: 26, y: 50, w: 41, rotate: -1, z: 10 };
    } else if (count === 2) {
      result[entry.key] =
        idx === 0
          ? { x: 25, y: 50, w: 40, rotate: -2, z: 10 }
          : { x: 75, y: 50, w: 40, rotate: 2, z: 12 };
    } else if (count === 3) {
      const presets: BookFreeFrame[] = [
        { x: 26, y: 50, w: 41, rotate: -2, z: 10 },
        { x: 74, y: 29, w: 34, rotate: 3, z: 12 },
        { x: 74, y: 73, w: 34, rotate: -3, z: 14 },
      ];
      result[entry.key] = presets[idx] ?? { x: 50, y: 50, w: 34, rotate: 0, z: 10 + idx * 2 };
    } else {
      const presets: BookFreeFrame[] = [
        { x: 24, y: 29, w: 34, rotate: -2, z: 10 },
        { x: 26, y: 73, w: 34, rotate: 2, z: 12 },
        { x: 74, y: 29, w: 34, rotate: 2, z: 14 },
        { x: 76, y: 73, w: 34, rotate: -2, z: 16 },
      ];
      result[entry.key] = presets[idx % presets.length] ?? {
        x: 24 + ((idx * 17) % 52),
        y: 28 + ((idx * 19) % 46),
        w: 32,
        rotate: idx % 2 === 0 ? -2 : 2,
        z: 10 + idx * 2,
      };
    }
  });

  return result;
}

interface SketchbookFreeCollageCanvasProps {
  entries: FreeCollageEntryItem[];
  savedFrames?: Record<string, BookFreeFrame>;
  overlayZValues?: number[];
  bookLinks: BookLinksMap;
  bookStyle: BookPresentationStyle;
  isEditing: boolean;
  readOnly?: boolean;
  initialSelectedKey?: string | null;
  darkPaper?: boolean;
  onSelectionChange?: (hasSelection: boolean) => void;
  onCommitFrames: (nextFrames: Record<string, BookFreeFrame>) => void;
  onOpenCrop: (entryKey: string) => void;
  onOpenStyle: (entryKey: string) => void;
  onOpenLinks?: (entryKey: string) => void;
  onOpenZoom: (entryKey: string) => void;
}

type DragMode =
  | 'move'
  | 'resize-se'
  | 'resize-sw'
  | 'resize-ne'
  | 'resize-nw'
  | 'rotate';

interface SnapGuideState {
  vLine: number | null;
  hLine: number | null;
}

const SNAP_THRESHOLD = 1.25;
const ROTATION_SNAP_ANGLES = [-45, -30, -15, 0, 15, 30, 45];

export const SketchbookFreeCollageCanvas: React.FC<SketchbookFreeCollageCanvasProps> = ({
  entries,
  savedFrames,
  overlayZValues = [],
  bookLinks,
  bookStyle,
  isEditing,
  readOnly = false,
  initialSelectedKey = null,
  darkPaper = false,
  onSelectionChange,
  onCommitFrames,
  onOpenCrop,
  onOpenStyle,
  onOpenLinks,
  onOpenZoom,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canInteract = !readOnly;
  const [selectedKey, setSelectedKey] = useState<string | null>(initialSelectedKey);
  const [frames, setFrames] = useState<Record<string, BookFreeFrame>>(() =>
    computeDefaultA4Frames(entries, savedFrames)
  );
  const [snapGuides, setSnapGuides] = useState<SnapGuideState>({ vLine: null, hLine: null });
  const [liveDragBadge, setLiveDragBadge] = useState<string | null>(null);

  const framesRef = useRef(frames);
  framesRef.current = frames;

  const dragRef = useRef<{
    key: string;
    mode: DragMode;
    pointerId: number;
    startClientX: number;
    startClientY: number;
    centerClientX: number;
    centerClientY: number;
    startAngleDeg: number;
    origFrame: BookFreeFrame;
    moved: boolean;
  } | null>(null);

  useEffect(() => {
    if (!dragRef.current) {
      setFrames(computeDefaultA4Frames(entries, savedFrames));
    }
  }, [entries, savedFrames]);

  useEffect(() => {
    if (initialSelectedKey && entries.some((e) => e.key === initialSelectedKey)) {
      setSelectedKey(initialSelectedKey);
    }
  }, [initialSelectedKey, entries]);

  useEffect(() => {
    if (readOnly) {
      setSelectedKey(null);
    }
  }, [readOnly]);

  useEffect(() => {
    if (selectedKey && !entries.some((e) => e.key === selectedKey)) {
      setSelectedKey(null);
    }
  }, [entries, selectedKey]);

  useEffect(() => {
    onSelectionChange?.(canInteract && selectedKey !== null);
  }, [canInteract, selectedKey, onSelectionChange]);

  // Sorted layers list (highest z = frontmost = #1)
  const orderedLayers = useMemo(() => {
    return entries
      .map((entry, idx) => ({
        entry,
        frame: frames[entry.key] ?? { x: 50, y: 50, w: 38, rotate: 0, z: 10 + idx * 2 },
        idx,
      }))
      .sort((a, b) => {
        if (b.frame.z !== a.frame.z) return b.frame.z - a.frame.z;
        return b.idx - a.idx;
      });
  }, [entries, frames]);

  const updateFrame = useCallback(
    (key: string, patch: Partial<BookFreeFrame>) => {
      const current = framesRef.current[key];
      if (!current) return;
      const next: Record<string, BookFreeFrame> = {
        ...framesRef.current,
        [key]: { ...current, ...patch },
      };
      setFrames(next);
      onCommitFrames(next);
    },
    [onCommitFrames]
  );

  // Deterministic, 1-click guaranteed z-order adjustment across all drawings & overlays
  const reorderLayer = useCallback(
    (key: string, action: 'front' | 'up' | 'down' | 'back') => {
      const currentFrames = framesRef.current;
      if (!currentFrames[key]) return;

      // Sort drawings ascending by z (index 0 = bottom-most, last = top-most)
      const asc = entries
        .map((e, idx) => ({
          key: e.key,
          z: currentFrames[e.key]?.z ?? 10 + idx * 2,
          idx,
        }))
        .sort((a, b) => (a.z !== b.z ? a.z - b.z : a.idx - b.idx));

      const pos = asc.findIndex((item) => item.key === key);
      if (pos < 0) return;

      const next: Record<string, BookFreeFrame> = {};
      for (const k of Object.keys(currentFrames)) {
        next[k] = { ...currentFrames[k] };
      }

      const maxOverlayZ = overlayZValues.length > 0 ? Math.max(...overlayZValues) : 0;
      const minOverlayZ = overlayZValues.length > 0 ? Math.min(...overlayZValues) : 99;

      if (action === 'front') {
        // Move to very end of ascending order and ensure strictly above all drawings & overlays
        const reordered = asc.filter((item) => item.key !== key);
        const targetItem = asc[pos];
        const maxOtherDrawingZ = reordered.reduce((m, it) => Math.max(m, it.z), 8);
        let desiredTopZ = Math.max(maxOtherDrawingZ, maxOverlayZ) + 2;

        if (desiredTopZ > 47) {
          // Re-compact drawings cleanly starting at z=8 so there's always headroom
          reordered.forEach((it, i) => {
            next[it.key] = { ...next[it.key], z: 8 + i * 2 };
          });
          desiredTopZ = Math.min(47, Math.max(8 + reordered.length * 2, maxOverlayZ + 1));
        }
        next[targetItem.key] = { ...next[targetItem.key], z: desiredTopZ };
      } else if (action === 'back') {
        // Move to very start of ascending order and ensure strictly behind all other drawings
        const reordered = asc.filter((item) => item.key !== key);
        const minOtherDrawingZ = reordered.reduce((m, it) => Math.min(m, it.z), 12);
        const targetBase = Math.min(minOtherDrawingZ, minOverlayZ);
        if (targetBase <= 5) {
          // Shift other drawings up cleanly so selected item takes z=4 strictly behind them
          reordered.forEach((it, i) => {
            next[it.key] = { ...next[it.key], z: Math.min(45, 7 + i * 2) };
          });
          next[key] = { ...next[key], z: 4 };
        } else {
          next[key] = { ...next[key], z: Math.max(4, minOtherDrawingZ - 2) };
        }
      } else if (action === 'up') {
        if (pos < asc.length - 1) {
          // Swap strictly with the drawing directly above it
          const above = asc[pos + 1];
          const curZ = asc[pos].z;
          const aboveZ = above.z;
          if (aboveZ > curZ) {
            next[key] = { ...next[key], z: aboveZ };
            next[above.key] = { ...next[above.key], z: curZ };
          } else {
            // Equal z tie-break: separate cleanly
            next[above.key] = { ...next[above.key], z: Math.max(4, curZ) };
            next[key] = { ...next[key], z: Math.min(47, curZ + 2) };
          }
        } else {
          // Already top drawing: allow stepping above overlays (stickers/texts) if any are higher
          const curZ = asc[pos].z;
          const higherOverlays = overlayZValues.filter((z) => z > curZ).sort((a, b) => a - b);
          if (higherOverlays.length > 0) {
            next[key] = { ...next[key], z: Math.min(47, higherOverlays[0] + 1) };
          } else {
            next[key] = { ...next[key], z: Math.min(47, curZ + 2) };
          }
        }
      } else if (action === 'down') {
        if (pos > 0) {
          // Swap strictly with the drawing directly beneath it
          const below = asc[pos - 1];
          const curZ = asc[pos].z;
          const belowZ = below.z;
          if (curZ > belowZ) {
            next[key] = { ...next[key], z: belowZ };
            next[below.key] = { ...next[below.key], z: curZ };
          } else {
            next[key] = { ...next[key], z: Math.max(4, curZ - 2) };
            next[below.key] = { ...next[below.key], z: Math.min(47, curZ) };
          }
        } else {
          // Already bottom drawing: allow stepping below overlays if any are lower
          const curZ = asc[pos].z;
          const lowerOverlays = overlayZValues.filter((z) => z < curZ).sort((a, b) => b - a);
          if (lowerOverlays.length > 0) {
            next[key] = { ...next[key], z: Math.max(4, lowerOverlays[0] - 1) };
          } else {
            next[key] = { ...next[key], z: Math.max(4, curZ - 2) };
          }
        }
      }

      setFrames(next);
      onCommitFrames(next);
    },
    [entries, overlayZValues, onCommitFrames]
  );

  // Keyboard precision nudging & layer shortcuts when a drawing is selected in Edit Mode
  useEffect(() => {
    if (!canInteract || !selectedKey) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const cur = framesRef.current[selectedKey];
      if (!cur) return;

      const step = e.shiftKey ? 4 : 1;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        updateFrame(selectedKey, { x: Math.max(2, Math.round((cur.x - step) * 10) / 10) });
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        updateFrame(selectedKey, { x: Math.min(98, Math.round((cur.x + step) * 10) / 10) });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopPropagation();
        updateFrame(selectedKey, { y: Math.max(4, Math.round((cur.y - step) * 10) / 10) });
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        e.stopPropagation();
        updateFrame(selectedKey, { y: Math.min(96, Math.round((cur.y + step) * 10) / 10) });
      } else if (e.key === ']' || e.key === 'PageUp') {
        e.preventDefault();
        e.stopPropagation();
        reorderLayer(selectedKey, 'up');
      } else if (e.key === '[' || e.key === 'PageDown') {
        e.preventDefault();
        e.stopPropagation();
        reorderLayer(selectedKey, 'down');
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        updateFrame(selectedKey, { w: Math.min(94, Math.round(cur.w + 3)) });
      } else if (e.key === '-') {
        e.preventDefault();
        updateFrame(selectedKey, { w: Math.max(10, Math.round(cur.w - 3)) });
      } else if (e.key === 'Escape') {
        setSelectedKey(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [canInteract, selectedKey, updateFrame, reorderLayer]);

  const startDrag = (
    e: React.PointerEvent,
    key: string,
    mode: DragMode
  ) => {
    if (!canInteract) return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.stopPropagation();
    e.preventDefault();
    const cur = framesRef.current[key];
    const stage = stageRef.current;
    if (!cur || !stage) return;

    setSelectedKey(key);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);

    const stageRect = stage.getBoundingClientRect();
    const centerClientX = stageRect.left + (cur.x / 100) * stageRect.width;
    const centerClientY = stageRect.top + (cur.y / 100) * stageRect.height;
    const startAngleDeg =
      (Math.atan2(e.clientY - centerClientY, e.clientX - centerClientX) * 180) / Math.PI;

    dragRef.current = {
      key,
      mode,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      centerClientX,
      centerClientY,
      startAngleDeg,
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
    if (
      Math.abs(e.clientX - drag.startClientX) > 2 ||
      Math.abs(e.clientY - drag.startClientY) > 2
    ) {
      drag.moved = true;
    }
    const round1 = (v: number) => Math.round(v * 10) / 10;

    if (drag.mode === 'move') {
      let nextX = Math.max(2, Math.min(98, round1(drag.origFrame.x + dxPct)));
      let nextY = Math.max(4, Math.min(96, round1(drag.origFrame.y + dyPct)));

      // Magnetic snap to A4 page centers & other drawings' centers
      const vTargets = [25, 50, 75];
      const hTargets = [50];
      Object.entries(framesRef.current).forEach(([otherKey, otherFrame]) => {
        if (otherKey !== drag.key) {
          vTargets.push(otherFrame.x);
          hTargets.push(otherFrame.y);
        }
      });

      let snappedV: number | null = null;
      for (const target of vTargets) {
        if (Math.abs(nextX - target) <= SNAP_THRESHOLD) {
          nextX = target;
          snappedV = target;
          break;
        }
      }
      let snappedH: number | null = null;
      for (const target of hTargets) {
        if (Math.abs(nextY - target) <= SNAP_THRESHOLD) {
          nextY = target;
          snappedH = target;
          break;
        }
      }

      setSnapGuides({ vLine: snappedV, hLine: snappedH });
      setLiveDragBadge(null);

      setFrames((prev) => ({
        ...prev,
        [drag.key]: {
          ...prev[drag.key],
          x: nextX,
          y: nextY,
        },
      }));
    } else if (drag.mode === 'rotate') {
      const curAngleDeg =
        (Math.atan2(e.clientY - drag.centerClientY, e.clientX - drag.centerClientX) * 180) /
        Math.PI;
      let delta = curAngleDeg - drag.startAngleDeg;
      while (delta > 180) delta -= 360;
      while (delta < -180) delta += 360;

      let nextRotate = Math.max(-45, Math.min(45, Math.round(drag.origFrame.rotate + delta)));
      for (const snapAng of ROTATION_SNAP_ANGLES) {
        if (Math.abs(nextRotate - snapAng) <= 2.5) {
          nextRotate = snapAng;
          break;
        }
      }
      setSnapGuides({ vLine: null, hLine: null });
      setLiveDragBadge(`${nextRotate > 0 ? '+' : ''}${nextRotate}°`);

      setFrames((prev) => ({
        ...prev,
        [drag.key]: {
          ...prev[drag.key],
          rotate: nextRotate,
        },
      }));
    } else {
      const isRight = drag.mode === 'resize-se' || drag.mode === 'resize-ne';
      const deltaW = isRight ? dxPct * 1.45 : -dxPct * 1.45;
      const nextW = Math.max(10, Math.min(94, round1(drag.origFrame.w + deltaW)));
      setSnapGuides({ vLine: null, hLine: null });
      setLiveDragBadge(`${Math.round(nextW)}%`);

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
    setSnapGuides({ vLine: null, hLine: null });
    setLiveDragBadge(null);
    if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    }
    if (drag.moved) {
      onCommitFrames(framesRef.current);
    }
  };

  const selectedEntry = selectedKey
    ? entries.find((e) => e.key === selectedKey) ?? null
    : null;
  const selectedFrame = selectedKey ? frames[selectedKey] ?? null : null;
  const selectedLayerRank = selectedKey
    ? orderedLayers.findIndex((item) => item.entry.key === selectedKey) + 1
    : 0;

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* DOCKED CONTEXTUAL EDIT BAR (Never clipped at edges, never buried behind overlapping images!) */}
      {canInteract && isEditing && (
        <div
          className={`relative z-[48] mb-2 rounded-xl border px-2.5 py-2 flex flex-wrap items-center justify-between gap-2 shadow-sm ${
            darkPaper
              ? 'bg-stone-950/92 border-stone-700 text-stone-100'
              : 'bg-stone-950/95 border-stone-800 text-white'
          }`}
        >
          {/* Left: Layer Quick-Picker (so buried drawings are ALWAYS 1 click away!) */}
          <div className="flex flex-wrap items-center gap-1 min-w-0">
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-300 mr-1 shrink-0">
              <Layers className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Calques</span>
            </span>
            {orderedLayers.map(({ entry }, rankIdx) => {
              const active = selectedKey === entry.key;
              const style = resolveEffectiveCollageStyle(
                entry.key,
                entry.index,
                bookLinks[entry.key],
                bookStyle
              );
              const shortLabel = (style.customTitle.trim() || entry.title).slice(0, 18);
              return (
                <button
                  key={entry.key}
                  type="button"
                  onClick={() => setSelectedKey(active ? null : entry.key)}
                  title={`Sélectionner « ${style.customTitle.trim() || entry.title} » (Plan ${rankIdx + 1}/${orderedLayers.length})`}
                  className={`inline-flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer max-w-[140px] ${
                    active
                      ? 'bg-amber-400 text-stone-950 shadow-xs'
                      : 'bg-white/10 hover:bg-white/20 text-stone-200'
                  }`}
                >
                  {entry.src ? (
                    <img
                      src={entry.src}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-4 h-4 rounded-[3px] object-cover shrink-0 bg-stone-800"
                    />
                  ) : (
                    <span className="w-4 h-4 rounded-[3px] bg-stone-700 shrink-0" />
                  )}
                  <span className="font-mono text-[10px] opacity-75 shrink-0">
                    #{rankIdx + 1}
                  </span>
                  <span className="truncate">{shortLabel}</span>
                </button>
              );
            })}
          </div>

          {/* Right: Active Drawing Controls (Layers, Size, Rotation, Quick Align, Studio) */}
          {selectedEntry && selectedFrame ? (
            <div className="flex flex-wrap items-center gap-1 text-[11px]">
              {/* Layering: Bring to Front / Step Up / Step Down / Send to Back */}
              <div
                className="inline-flex items-center gap-0.5 bg-white/10 rounded-lg p-0.5"
                role="group"
                aria-label="Ordre des plans"
              >
                <button
                  type="button"
                  title="Tout devant (au-dessus de tout)"
                  onClick={() => reorderLayer(selectedEntry.key, 'front')}
                  className="p-1.5 hover:bg-white/20 rounded-md transition-colors cursor-pointer"
                >
                  <ChevronsUp className="w-3.5 h-3.5 text-amber-300" />
                </button>
                <button
                  type="button"
                  title="Passer au-dessus (+1 plan)"
                  onClick={() => reorderLayer(selectedEntry.key, 'up')}
                  className="inline-flex items-center gap-0.5 px-1.5 py-1 hover:bg-white/20 rounded-md text-[10px] font-bold transition-colors cursor-pointer"
                >
                  <ArrowUp className="w-3 h-3" />
                  <span className="hidden md:inline">Dessus</span>
                </button>
                <span className="font-mono text-[10px] text-stone-300 tabular-nums px-1">
                  {selectedLayerRank}/{orderedLayers.length}
                </span>
                <button
                  type="button"
                  title="Passer en dessous (−1 plan)"
                  onClick={() => reorderLayer(selectedEntry.key, 'down')}
                  className="inline-flex items-center gap-0.5 px-1.5 py-1 hover:bg-white/20 rounded-md text-[10px] font-bold transition-colors cursor-pointer"
                >
                  <ArrowDown className="w-3 h-3" />
                  <span className="hidden md:inline">Dessous</span>
                </button>
                <button
                  type="button"
                  title="Tout derrière (en arrière-plan)"
                  onClick={() => reorderLayer(selectedEntry.key, 'back')}
                  className="p-1.5 hover:bg-white/20 rounded-md transition-colors cursor-pointer"
                >
                  <ChevronsDown className="w-3.5 h-3.5 text-stone-300" />
                </button>
              </div>

              {/* Size − / % / + */}
              <div className="inline-flex items-center gap-0.5 bg-white/10 rounded-lg p-0.5">
                <button
                  type="button"
                  title="Réduire la taille"
                  onClick={() =>
                    updateFrame(selectedEntry.key, {
                      w: Math.max(10, Math.round(selectedFrame.w - 5)),
                    })
                  }
                  className="p-1.5 hover:bg-white/20 rounded-md cursor-pointer"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="font-mono text-[10px] text-stone-200 tabular-nums px-1 min-w-[32px] text-center">
                  {Math.round(selectedFrame.w)}%
                </span>
                <button
                  type="button"
                  title="Agrandir sur la page"
                  onClick={() =>
                    updateFrame(selectedEntry.key, {
                      w: Math.min(94, Math.round(selectedFrame.w + 5)),
                    })
                  }
                  className="p-1.5 hover:bg-white/20 rounded-md cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>

              {/* Rotation −5° / 0° / +5° */}
              <div className="inline-flex items-center gap-0.5 bg-white/10 rounded-lg p-0.5">
                <button
                  type="button"
                  title="Incliner à gauche (−5°)"
                  onClick={() =>
                    updateFrame(selectedEntry.key, {
                      rotate: Math.max(-45, selectedFrame.rotate - 5),
                    })
                  }
                  className="p-1.5 hover:bg-white/20 rounded-md cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Remettre droit (0°)"
                  onClick={() => updateFrame(selectedEntry.key, { rotate: 0 })}
                  className="font-mono text-[10px] text-stone-200 hover:text-amber-300 tabular-nums px-1 min-w-[28px] text-center cursor-pointer"
                >
                  {selectedFrame.rotate}°
                </button>
                <button
                  type="button"
                  title="Incliner à droite (+5°)"
                  onClick={() =>
                    updateFrame(selectedEntry.key, {
                      rotate: Math.min(45, selectedFrame.rotate + 5),
                    })
                  }
                  className="p-1.5 hover:bg-white/20 rounded-md cursor-pointer"
                >
                  <RotateCw className="w-3 h-3" />
                </button>
              </div>

              {/* Quick A4 Page Snap (Left A4 / Center Spread / Right A4) */}
              <div className="hidden xl:inline-flex items-center gap-0.5 bg-white/10 rounded-lg p-0.5">
                <button
                  type="button"
                  title="Centrer sur la feuille A4 gauche"
                  onClick={() => updateFrame(selectedEntry.key, { x: 25, y: 50 })}
                  className="px-1.5 py-1 hover:bg-white/20 rounded-md text-[10px] font-bold text-stone-200 cursor-pointer"
                >
                  G
                </button>
                <button
                  type="button"
                  title="Centrer au milieu de la double page"
                  onClick={() => updateFrame(selectedEntry.key, { x: 50, y: 50 })}
                  className="p-1 hover:bg-white/20 rounded-md text-stone-200 cursor-pointer"
                >
                  <AlignCenterHorizontal className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  title="Centrer sur la feuille A4 droite"
                  onClick={() => updateFrame(selectedEntry.key, { x: 75, y: 50 })}
                  className="px-1.5 py-1 hover:bg-white/20 rounded-md text-[10px] font-bold text-stone-200 cursor-pointer"
                >
                  D
                </button>
              </div>

              {/* Direct Studio Shortcuts */}
              <button
                type="button"
                title="Recadrer Haut / Droite / Bas / Gauche"
                onClick={() => onOpenCrop(selectedEntry.key)}
                className="inline-flex items-center gap-1 px-2 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300 rounded-lg text-[11px] font-bold cursor-pointer"
              >
                <Crop className="w-3.5 h-3.5" />
                <span>Recadrer</span>
              </button>
              <button
                type="button"
                title="Cadre, scotch, police, sticker"
                onClick={() => onOpenStyle(selectedEntry.key)}
                className="inline-flex items-center gap-1 px-2 py-1.5 bg-amber-500/20 hover:bg-amber-500/35 text-amber-300 rounded-lg text-[11px] font-bold cursor-pointer"
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Style</span>
              </button>
              {onOpenLinks && (
                <button
                  type="button"
                  title="Artiste, mission & modèles liés"
                  onClick={() => onOpenLinks(selectedEntry.key)}
                  className="p-1.5 bg-sky-500/20 hover:bg-sky-500/35 text-sky-300 rounded-lg cursor-pointer"
                >
                  <Link2 className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                title="Voir en grand"
                onClick={() => onOpenZoom(selectedEntry.key)}
                className="p-1.5 hover:bg-white/20 text-stone-200 rounded-lg cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <p className="text-[11px] text-stone-300">
              Clique sur un dessin pour le déplacer, changer sa taille, l&apos;incliner ou le passer dessus / dessous
            </p>
          )}
        </div>
      )}

      {/* A4 DOUBLE-PAGE INTERACTIVE COLLAGE STAGE */}
      <div
        ref={stageRef}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            setSelectedKey(null);
          }
        }}
        className="relative w-full flex-1 min-h-[450px] sm:min-h-[520px] lg:min-h-0"
      >
        {/* Smart Magnetic Alignment Guides (visible only while snapping during drag) */}
        {snapGuides.vLine !== null && (
          <div
            aria-hidden="true"
            style={{ left: `${snapGuides.vLine}%` }}
            className="pointer-events-none absolute inset-y-0 z-[47] w-0 border-l-2 border-dashed border-blue-500/80"
          />
        )}
        {snapGuides.hLine !== null && (
          <div
            aria-hidden="true"
            style={{ top: `${snapGuides.hLine}%` }}
            className="pointer-events-none absolute inset-x-0 z-[47] h-0 border-t-2 border-dashed border-blue-500/80"
          />
        )}

        {entries.map((entry) => {
          const frame = frames[entry.key] ?? { x: 50, y: 50, w: 38, rotate: 0, z: 10 };
          const link = bookLinks[entry.key];
          const style = resolveEffectiveCollageStyle(entry.key, entry.index, link, bookStyle);
          const isSel = canInteract && selectedKey === entry.key;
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
                // Always render at the TRUE z-index so Passer dessus / dessous is immediately visible!
                zIndex: frame.z,
                transform: `translate(-50%, -50%) rotate(${frame.rotate}deg)`,
              }}
              onPointerDown={(e) => startDrag(e, entry.key, 'move')}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onDoubleClick={(e) => {
                e.stopPropagation();
                onOpenZoom(entry.key);
              }}
              className={`absolute select-none ${
                canInteract
                  ? 'cursor-grab active:cursor-grabbing touch-none'
                  : 'cursor-pointer'
              }`}
            >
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

              {/* Live size/angle readout pill while actively resizing or rotating */}
              {isSel && liveDragBadge && (
                <span
                  style={{ transform: `rotate(${-frame.rotate}deg)` }}
                  className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 z-40 px-2 py-0.5 rounded-md bg-blue-600 text-white font-mono text-[11px] font-bold tabular-nums shadow-md whitespace-nowrap"
                >
                  {liveDragBadge}
                </span>
              )}

              {/* Framed Drawing Card */}
              <div
                onClick={() => {
                  if (!canInteract) {
                    onOpenZoom(entry.key);
                  } else {
                    setSelectedKey(entry.key);
                  }
                }}
                className={`relative group transition-shadow ${getFrameWrapperClasses(
                  style.frameStyle,
                  frame.w < 34
                )} ${
                  canInteract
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

                  {!isSel && (
                    <span className="pointer-events-none absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity px-2 py-1 rounded-lg bg-stone-950/80 text-white text-[10px] font-semibold inline-flex items-center gap-1 shadow">
                      {canInteract ? (
                        <>
                          <Move className="w-3 h-3 text-amber-300" />
                          <span>Déplacer</span>
                        </>
                      ) : (
                        <Maximize2 className="w-3.5 h-3.5" />
                      )}
                    </span>
                  )}
                </div>

                {isPolaroid ? (
                  <div className="pt-2 px-0.5 flex items-baseline justify-between gap-2">
                    <p
                      className={`text-xs text-stone-900 truncate ${getFontClass(style.titleFont)}`}
                    >
                      {displayTitle}
                    </p>
                    <span className="text-[10px] font-mono text-stone-500 shrink-0">
                      {entry.artistName}
                    </span>
                  </div>
                ) : (
                  style.captionText.trim() && (
                    <p
                      className={`mt-1.5 text-[11px] truncate text-stone-700 ${getFontClass(
                        style.titleFont
                      )}`}
                    >
                      {style.captionText.trim()}
                    </p>
                  )
                )}

                {/* 4 Corner Resize Handles + Direct Bottom Rotation Knob when selected */}
                {isSel && (
                  <>
                    <span
                      title="Redimensionner"
                      onPointerDown={(e) => startDrag(e, entry.key, 'resize-nw')}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerUp}
                      className="absolute -top-2.5 -left-2.5 z-40 w-6 h-6 rounded-full bg-blue-600 border-2 border-white shadow-md cursor-nwse-resize flex items-center justify-center touch-none"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-white" />
                    </span>
                    <span
                      title="Redimensionner"
                      onPointerDown={(e) => startDrag(e, entry.key, 'resize-ne')}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerUp}
                      className="absolute -top-2.5 -right-2.5 z-40 w-6 h-6 rounded-full bg-blue-600 border-2 border-white shadow-md cursor-nesw-resize flex items-center justify-center touch-none"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-white" />
                    </span>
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

                    {/* Direct Visual Rotation Handle below bottom center */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-5 left-1/2 -translate-x-1/2 w-0.5 h-5 bg-blue-600/85 z-30"
                    />
                    <span
                      title="Glisser pour pivoter librement"
                      onPointerDown={(e) => startDrag(e, entry.key, 'rotate')}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerUp}
                      className="absolute -bottom-10 left-1/2 -translate-x-1/2 z-40 w-7 h-7 rounded-full bg-white text-blue-700 border-2 border-blue-600 shadow-md hover:bg-blue-50 cursor-grab active:cursor-grabbing flex items-center justify-center touch-none"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                    </span>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
