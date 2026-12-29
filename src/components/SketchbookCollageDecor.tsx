import React from 'react';
import {
  BookDrawingLink,
  BookFrameStyle,
  BookPresentationStyle,
  BookTapeStyle,
} from '../types';

export interface TapeOptionMeta {
  id: BookTapeStyle;
  label: string;
  swatchClass: string;
}

export const TAPE_OPTIONS: TapeOptionMeta[] = [
  { id: 'none', label: 'Sans scotch', swatchClass: 'bg-zinc-100 border border-dashed border-zinc-400' },
  { id: 'top', label: 'Scotch haut', swatchClass: 'book-tape-scotch' },
  { id: 'corners', label: 'Coins scotch', swatchClass: 'book-tape-scotch' },
  { id: 'cross', label: 'Scotch croisé', swatchClass: 'book-tape-scotch' },
  { id: 'washi_kraft', label: 'Kraft atelier', swatchClass: 'book-tape-kraft' },
  { id: 'washi_sage', label: 'Washi sauge', swatchClass: 'book-tape-sage' },
  { id: 'washi_blue', label: 'Washi bleu', swatchClass: 'book-tape-blue' },
  { id: 'washi_rose', label: 'Washi pois rose', swatchClass: 'book-tape-rose' },
  { id: 'washi_mustard', label: 'Washi moutarde', swatchClass: 'book-tape-mustard' },
];

export const FRAME_OPTIONS: { id: BookFrameStyle; label: string; hint: string }[] = [
  { id: 'photo_corners', label: 'Coins photo', hint: 'Classique atelier' },
  { id: 'polaroid', label: 'Polaroid', hint: 'Marge blanche en bas' },
  { id: 'torn_paper', label: 'Papier déchiré', hint: 'Bord collé découpé' },
  { id: 'minimal', label: 'Bord fin', hint: 'Épuré sans coins' },
];

export const STICKER_PRESETS: string[] = [
  'Coup de cœur',
  'Chef-d’œuvre',
  '0 gomme',
  'Premier essai',
  'En famille',
  'Défi réussi',
];

const AUTO_TILTS = [-3, 2, -2, 3, -4, 2, 4, -3];
const AUTO_TAPES: BookTapeStyle[] = [
  'corners',
  'top',
  'washi_kraft',
  'washi_sage',
  'cross',
  'washi_blue',
  'washi_mustard',
  'washi_rose',
];
const AUTO_FRAMES: BookFrameStyle[] = [
  'polaroid',
  'photo_corners',
  'torn_paper',
  'polaroid',
  'photo_corners',
];

function hashDrawingKey(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export interface EffectiveCollageStyle {
  tiltDeg: number;
  tapeStyle: BookTapeStyle;
  frameStyle: BookFrameStyle;
  collageScale: 'md' | 'lg';
  pinnedSticker: string;
  forceOwnSpread: boolean;
}

export function resolveEffectiveCollageStyle(
  drawingKey: string,
  index: number,
  link: BookDrawingLink | undefined,
  bookStyle: BookPresentationStyle
): EffectiveCollageStyle {
  const hash = hashDrawingKey(drawingKey || String(index));
  const autoTilt = AUTO_TILTS[(hash + index) % AUTO_TILTS.length];
  const autoTape = AUTO_TAPES[hash % AUTO_TAPES.length];
  const autoFrame = AUTO_FRAMES[(hash >>> 3) % AUTO_FRAMES.length];

  if (bookStyle === 'classic') {
    return {
      tiltDeg: link?.tiltDeg !== undefined ? link.tiltDeg : 0,
      tapeStyle: link?.tapeStyle !== undefined ? link.tapeStyle : 'none',
      frameStyle: link?.frameStyle ?? 'photo_corners',
      collageScale: link?.collageScale ?? 'md',
      pinnedSticker: link?.pinnedSticker ?? '',
      forceOwnSpread: Boolean(link?.forceOwnSpread),
    };
  }

  return {
    tiltDeg: link?.tiltDeg !== undefined ? link.tiltDeg : autoTilt,
    tapeStyle: link?.tapeStyle !== undefined ? link.tapeStyle : autoTape,
    frameStyle: link?.frameStyle ?? autoFrame,
    collageScale: link?.collageScale ?? 'md',
    pinnedSticker: link?.pinnedSticker ?? '',
    forceOwnSpread: Boolean(link?.forceOwnSpread),
  };
}

export function generateRandomCollagePatch(
  drawingKeys: string[]
): Record<string, BookDrawingLink> {
  const patches: Record<string, BookDrawingLink> = {};
  const angles = [-6, -4, -3, -2, 2, 3, 4, 6];
  const tapes: BookTapeStyle[] = [
    'top',
    'corners',
    'cross',
    'washi_kraft',
    'washi_blue',
    'washi_rose',
    'washi_sage',
    'washi_mustard',
  ];
  const frames: BookFrameStyle[] = ['polaroid', 'torn_paper', 'photo_corners', 'polaroid'];
  const seedOffset = Math.floor(Math.random() * 17);

  drawingKeys.forEach((key, idx) => {
    const signFlip = idx % 2 === 0 ? 1 : -1;
    const rawAngle = angles[(idx * 3 + seedOffset) % angles.length];
    const tiltDeg = Math.abs(rawAngle) * signFlip;
    patches[key] = {
      tiltDeg,
      tapeStyle: tapes[(idx + seedOffset) % tapes.length],
      frameStyle: frames[(idx + seedOffset) % frames.length],
    };
  });
  return patches;
}

export function generateStraightenPatch(
  drawingKeys: string[]
): Record<string, BookDrawingLink> {
  const patches: Record<string, BookDrawingLink> = {};
  drawingKeys.forEach((key) => {
    patches[key] = {
      tiltDeg: 0,
      tapeStyle: 'none',
      frameStyle: 'photo_corners',
    };
  });
  return patches;
}

interface BookTapeOverlayProps {
  tapeStyle: BookTapeStyle;
  compact?: boolean;
}

export const BookTapeOverlay: React.FC<BookTapeOverlayProps> = ({
  tapeStyle,
  compact = false,
}) => {
  if (tapeStyle === 'none') return null;

  const stripHeight = compact ? 'h-4' : 'h-5';
  const topWidth = compact ? 'w-20' : 'w-28';
  const cornerWidth = compact ? 'w-[58px]' : 'w-[74px]';

  const colorClass =
    tapeStyle === 'washi_kraft'
      ? 'book-tape-kraft'
      : tapeStyle === 'washi_blue'
        ? 'book-tape-blue'
        : tapeStyle === 'washi_rose'
          ? 'book-tape-rose'
          : tapeStyle === 'washi_sage'
            ? 'book-tape-sage'
            : tapeStyle === 'washi_mustard'
              ? 'book-tape-mustard'
              : 'book-tape-scotch';

  if (tapeStyle === 'corners') {
    return (
      <>
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -top-1.5 -left-4 z-20 ${cornerWidth} ${stripHeight} -rotate-[35deg] book-tape-strip ${colorClass}`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -top-1.5 -right-4 z-20 ${cornerWidth} ${stripHeight} rotate-[35deg] book-tape-strip ${colorClass}`}
        />
      </>
    );
  }

  if (tapeStyle === 'cross') {
    return (
      <>
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -top-1.5 -left-4 z-20 ${cornerWidth} ${stripHeight} -rotate-[35deg] book-tape-strip ${colorClass}`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -bottom-1.5 -right-4 z-20 ${cornerWidth} ${stripHeight} -rotate-[35deg] book-tape-strip ${colorClass}`}
        />
      </>
    );
  }

  // Top center strip (classic scotch & all washi tape variants)
  const slightAngle =
    tapeStyle === 'washi_blue' || tapeStyle === 'washi_mustard'
      ? 'rotate-2'
      : tapeStyle === 'washi_rose' || tapeStyle === 'washi_kraft'
        ? '-rotate-2'
        : '-rotate-1';

  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 ${topWidth} ${stripHeight} ${slightAngle} book-tape-strip ${colorClass}`}
    />
  );
};

export const BookStickerTag: React.FC<{ label: string }> = ({ label }) => {
  if (!label.trim()) return null;
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -bottom-2.5 left-4 z-20 -rotate-2 bg-[#fef3c7] border border-amber-300/90 text-stone-900 font-display font-bold text-[11px] tracking-tight px-2.5 py-0.5 rounded-xs shadow-[0_3px_8px_rgba(24,24,27,0.16)]"
    >
      {label}
    </span>
  );
};
