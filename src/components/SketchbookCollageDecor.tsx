import React from 'react';
import {
  BookAspectRatio,
  BookDrawingLink,
  BookFontStyle,
  BookFrameStyle,
  BookImageFilter,
  BookImageFit,
  BookPresentationStyle,
  BookStickerId,
  BookTapeStyle,
} from '../types';

export interface TapeOptionMeta {
  id: BookTapeStyle;
  label: string;
  swatchClass: string;
}

export const TAPE_OPTIONS: TapeOptionMeta[] = [
  { id: 'none', label: 'Sans attache', swatchClass: 'bg-zinc-100 border border-dashed border-zinc-400' },
  { id: 'top', label: 'Scotch haut', swatchClass: 'book-tape-scotch' },
  { id: 'corners', label: 'Coins scotch', swatchClass: 'book-tape-scotch' },
  { id: 'cross', label: 'Scotch croisé', swatchClass: 'book-tape-scotch' },
  { id: 'washi_kraft', label: 'Kraft atelier', swatchClass: 'book-tape-kraft' },
  { id: 'washi_sage', label: 'Washi sauge', swatchClass: 'book-tape-sage' },
  { id: 'washi_blue', label: 'Washi bleu', swatchClass: 'book-tape-blue' },
  { id: 'washi_rose', label: 'Washi pois rose', swatchClass: 'book-tape-rose' },
  { id: 'washi_mustard', label: 'Washi moutarde', swatchClass: 'book-tape-mustard' },
  { id: 'washi_check', label: 'Washi damier', swatchClass: 'book-tape-check' },
  { id: 'pushpin_red', label: 'Punaise rouge', swatchClass: 'bg-rose-600 rounded-full' },
  { id: 'pushpin_gold', label: 'Punaise dorée', swatchClass: 'bg-amber-400 rounded-full' },
  { id: 'paperclip', label: 'Trombone métal', swatchClass: 'bg-zinc-400' },
];

export const FRAME_OPTIONS: { id: BookFrameStyle; label: string; hint: string }[] = [
  { id: 'photo_corners', label: 'Coins photo', hint: 'Classique atelier' },
  { id: 'polaroid', label: 'Polaroid', hint: 'Marge blanche en bas' },
  { id: 'torn_paper', label: 'Papier déchiré', hint: 'Bord collé découpé' },
  { id: 'vintage_stamp', label: 'Timbre poste', hint: 'Bords dentelés' },
  { id: 'kraft_mat', label: 'Passe-partout', hint: 'Cadre carton kraft' },
  { id: 'comic_ink', label: 'Case BD', hint: 'Bordure encre épaisse' },
  { id: 'sketch_double', label: 'Double trait', hint: 'Encadrement carnet' },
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
  'washi_check',
  'pushpin_red',
  'paperclip',
];
const AUTO_FRAMES: BookFrameStyle[] = [
  'polaroid',
  'photo_corners',
  'torn_paper',
  'kraft_mat',
  'comic_ink',
  'polaroid',
  'sketch_double',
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
  stickerId?: BookStickerId;
  forceOwnSpread: boolean;
  imageFit: BookImageFit;
  imageZoom: number;
  imagePosX: number;
  imagePosY: number;
  aspectRatio: BookAspectRatio;
  imageFilter: BookImageFilter;
  customTitle: string;
  characterName: string;
  captionText: string;
  titleFont: BookFontStyle;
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

  const common = {
    collageScale: link?.collageScale ?? ('md' as const),
    pinnedSticker: link?.pinnedSticker ?? '',
    stickerId: link?.stickerId,
    forceOwnSpread: Boolean(link?.forceOwnSpread),
    imageFit: link?.imageFit ?? ('contain' as BookImageFit),
    imageZoom:
      typeof link?.imageZoom === 'number' && Number.isFinite(link.imageZoom)
        ? Math.max(1, Math.min(2.5, link.imageZoom))
        : 1,
    imagePosX:
      typeof link?.imagePosX === 'number' && Number.isFinite(link.imagePosX)
        ? Math.max(0, Math.min(100, link.imagePosX))
        : 50,
    imagePosY:
      typeof link?.imagePosY === 'number' && Number.isFinite(link.imagePosY)
        ? Math.max(0, Math.min(100, link.imagePosY))
        : 50,
    aspectRatio: link?.aspectRatio ?? ('4/3' as BookAspectRatio),
    imageFilter: link?.imageFilter ?? ('none' as BookImageFilter),
    customTitle: link?.customTitle ?? '',
    characterName: link?.characterName ?? '',
    captionText: link?.captionText ?? '',
    titleFont: link?.titleFont ?? ('display' as BookFontStyle),
  };

  if (bookStyle === 'classic') {
    return {
      ...common,
      tiltDeg: link?.tiltDeg !== undefined ? link.tiltDeg : 0,
      tapeStyle: link?.tapeStyle !== undefined ? link.tapeStyle : 'none',
      frameStyle: link?.frameStyle ?? 'photo_corners',
    };
  }

  return {
    ...common,
    tiltDeg: link?.tiltDeg !== undefined ? link.tiltDeg : autoTilt,
    tapeStyle: link?.tapeStyle !== undefined ? link.tapeStyle : autoTape,
    frameStyle: link?.frameStyle ?? autoFrame,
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
    'washi_check',
    'pushpin_red',
    'pushpin_gold',
    'paperclip',
  ];
  const frames: BookFrameStyle[] = [
    'polaroid',
    'torn_paper',
    'photo_corners',
    'kraft_mat',
    'comic_ink',
    'vintage_stamp',
    'sketch_double',
  ];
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

export function getFrameWrapperClasses(frameStyle: BookFrameStyle, compact = false): string {
  switch (frameStyle) {
    case 'polaroid':
      return compact
        ? 'bg-white border border-stone-200/90 p-2 pb-6 shadow-[0_8px_20px_rgba(24,24,27,0.12)]'
        : 'bg-white border border-stone-200/90 p-3 pb-9 shadow-[0_12px_28px_rgba(24,24,27,0.13)]';
    case 'torn_paper':
      return compact
        ? 'book-frame-torn p-2.5 shadow-[0_7px_16px_rgba(24,24,27,0.11)]'
        : 'book-frame-torn p-3.5 shadow-[0_10px_22px_rgba(24,24,27,0.12)]';
    case 'vintage_stamp':
      return compact ? 'book-frame-stamp p-2.5' : 'book-frame-stamp p-3.5';
    case 'kraft_mat':
      return compact ? 'book-frame-kraft p-2.5' : 'book-frame-kraft p-4';
    case 'comic_ink':
      return compact ? 'book-frame-comic p-1.5' : 'book-frame-comic p-2.5';
    case 'sketch_double':
      return compact ? 'book-frame-sketch-double p-2' : 'book-frame-sketch-double p-3';
    case 'minimal':
      return 'bg-white border border-stone-200 p-1.5 shadow-[0_4px_12px_rgba(24,24,27,0.06)]';
    default:
      return compact
        ? 'bg-white border border-stone-300/90 p-2 shadow-[0_6px_16px_rgba(24,24,27,0.08)]'
        : 'bg-white border border-stone-300/90 p-3 shadow-[0_8px_20px_rgba(24,24,27,0.09)]';
  }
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

  if (tapeStyle === 'pushpin_red' || tapeStyle === 'pushpin_gold') {
    const isGold = tapeStyle === 'pushpin_gold';
    const pinSize = compact ? 'w-5 h-5' : 'w-6 h-6';
    return (
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-30 ${pinSize} rounded-full flex items-center justify-center shadow-[0_5px_9px_rgba(24,24,27,0.34)]`}
        style={{
          background: isGold
            ? 'radial-gradient(circle at 34% 32%, #fef08a 0%, #f59e0b 58%, #b45309 100%)'
            : 'radial-gradient(circle at 34% 32%, #fda4af 0%, #e11d48 56%, #881337 100%)',
          border: '1.5px solid rgba(255,255,255,0.45)',
        }}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-white/75 -translate-x-0.5 -translate-y-0.5" />
      </span>
    );
  }

  if (tapeStyle === 'paperclip') {
    return (
      <svg
        aria-hidden="true"
        width={compact ? 24 : 30}
        height={compact ? 38 : 46}
        viewBox="0 0 30 48"
        fill="none"
        className="pointer-events-none absolute -top-4 left-5 z-30 -rotate-12 drop-shadow-[0_3px_4px_rgba(24,24,27,0.28)]"
      >
        <path
          d="M11 36V12C11 6.5 19.5 6.5 19.5 12V37C19.5 43.5 9.5 43.5 9.5 37V15C9.5 11.5 15.5 11.5 15.5 15V33"
          stroke="#52525B"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M11 36V12C11 6.5 19.5 6.5 19.5 12V37C19.5 43.5 9.5 43.5 9.5 37V15C9.5 11.5 15.5 11.5 15.5 15V33"
          stroke="#E4E4E7"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
      </svg>
    );
  }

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
              : tapeStyle === 'washi_check'
                ? 'book-tape-check'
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

  const slightAngle =
    tapeStyle === 'washi_blue' || tapeStyle === 'washi_mustard' || tapeStyle === 'washi_check'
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
