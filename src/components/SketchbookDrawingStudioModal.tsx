import React, { useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Crop,
  Link2,
  Loader2,
  Move,
  Pin,
  RotateCcw,
  RotateCw,
  Scissors,
  Sparkles,
  Sticker,
  Type,
  Upload,
  User,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  AcceptedMission,
  Artist,
  BookAspectRatio,
  BookDrawingLink,
  BookFontStyle,
  BookFrameStyle,
  BookImageFilter,
  BookImageFit,
  BookStickerId,
  BookTapeStyle,
} from '../types';
import { ARTIST_COLOR_STYLES, normalizeWordKey } from '../data/carnageData';
import { DriveDrawingFile } from '../services/googleDrive';
import {
  BookStickerTag,
  BookTapeOverlay,
  CroppedDrawingImage,
  EffectiveCollageStyle,
  FRAME_OPTIONS,
  getFrameWrapperClasses,
  STICKER_PRESETS,
  TAPE_OPTIONS,
} from './SketchbookCollageDecor';
import {
  ASPECT_RATIO_OPTIONS,
  BOOK_STICKERS,
  BookStickerGraphic,
  FONT_OPTIONS,
  getAspectRatioClass,
  getFontClass,
  getImageFilterCss,
  IMAGE_FILTER_OPTIONS,
} from './SketchbookStickers';

export type DrawingStudioTab = 'crop' | 'collage' | 'links';

export interface DrawingStudioEntryInfo {
  drawingKey: string;
  title: string;
  artistName: string;
  src: string;
  driveFileId?: string;
  missionId?: string;
  referenceCount: number;
}

export interface DrawingStudioSavePayload {
  artistName: string;
  missionId: string;
  refDriveFileIds: string[];
  linkPatch: BookDrawingLink;
  enableFreePlacement?: boolean;
}

interface SketchbookDrawingStudioModalProps {
  entry: DrawingStudioEntryInfo;
  initialTab: DrawingStudioTab;
  initialStyle: EffectiveCollageStyle;
  initialArtistName: string;
  initialMissionId: string;
  initialRefDriveIds: string[];
  artists: Artist[];
  acceptedMissions: AcceptedMission[];
  driveRefFiles: DriveDrawingFile[];
  driveBlobUrls: Record<string, string>;
  driveToken: string | null;
  firestoreConnected: boolean;
  isSaving: boolean;
  isUploadingRef: boolean;
  feedback: string | null;
  onUploadRefFile: (
    file: File,
    artistName: string,
    missionId: string,
    onAddedId: (fileId: string) => void
  ) => Promise<void>;
  onSave: (payload: DrawingStudioSavePayload) => Promise<void>;
  onClose: () => void;
}

function cleanRefFileTitle(raw: string): string {
  return raw
    .replace(/^\d{4}-\d{2}-\d{2}\s*[-_]\s*/, '')
    .replace(/\.[^/.]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export const SketchbookDrawingStudioModal: React.FC<SketchbookDrawingStudioModalProps> = ({
  entry,
  initialTab,
  initialStyle,
  initialArtistName,
  initialMissionId,
  initialRefDriveIds,
  artists,
  acceptedMissions,
  driveRefFiles,
  driveBlobUrls,
  driveToken,
  firestoreConnected,
  isSaving,
  isUploadingRef,
  feedback,
  onUploadRefFile,
  onSave,
  onClose,
}) => {
  const [tab, setTab] = useState<DrawingStudioTab>(initialTab);

  // Framing, Free Crop & Zoom state
  const [imageFit, setImageFit] = useState<BookImageFit>(initialStyle.imageFit);
  const [imageZoom, setImageZoom] = useState<number>(initialStyle.imageZoom);
  const [imagePosX, setImagePosX] = useState<number>(initialStyle.imagePosX);
  const [imagePosY, setImagePosY] = useState<number>(initialStyle.imagePosY);
  const [cropLeft, setCropLeft] = useState<number>(initialStyle.cropLeft);
  const [cropTop, setCropTop] = useState<number>(initialStyle.cropTop);
  const [cropRight, setCropRight] = useState<number>(initialStyle.cropRight);
  const [cropBottom, setCropBottom] = useState<number>(initialStyle.cropBottom);
  const [imageRotate, setImageRotate] = useState<0 | 90 | 180 | 270>(initialStyle.imageRotate);
  const [aspectRatio, setAspectRatio] = useState<BookAspectRatio>(initialStyle.aspectRatio);
  const [imageFilter, setImageFilter] = useState<BookImageFilter>(initialStyle.imageFilter);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number } | null>(null);

  // Collage, Typography & Stickers state
  const [tiltDeg, setTiltDeg] = useState<number>(initialStyle.tiltDeg);
  const [tapeStyle, setTapeStyle] = useState<BookTapeStyle>(initialStyle.tapeStyle);
  const [frameStyle, setFrameStyle] = useState<BookFrameStyle>(initialStyle.frameStyle);
  const [customTitle, setCustomTitle] = useState<string>(initialStyle.customTitle);
  const [characterName, setCharacterName] = useState<string>(initialStyle.characterName);
  const [captionText, setCaptionText] = useState<string>(initialStyle.captionText);
  const [titleFont, setTitleFont] = useState<BookFontStyle>(initialStyle.titleFont);
  const [stickerId, setStickerId] = useState<BookStickerId | undefined>(initialStyle.stickerId);
  const [stickerCategory, setStickerCategory] = useState<'all' | 'bd' | 'atelier' | 'tampon'>('all');
  const [pinnedSticker, setPinnedSticker] = useState<string>(initialStyle.pinnedSticker);
  const [forceOwnSpread, setForceOwnSpread] = useState<boolean>(initialStyle.forceOwnSpread);

  // Links & Artist state
  const [artistName, setArtistName] = useState<string>(initialArtistName);
  const [missionId, setMissionId] = useState<string>(initialMissionId);
  const [refDriveIds, setRefDriveIds] = useState<string[]>(initialRefDriveIds);
  const [showAllDriveRefs, setShowAllDriveRefs] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cropBoxStageRef = useRef<HTMLDivElement | null>(null);
  const cropDragRef = useRef<{
    pointerId: number;
    handle: 'move' | 'n' | 's' | 'w' | 'e' | 'nw' | 'ne' | 'sw' | 'se';
    startX: number;
    startY: number;
    origL: number;
    origT: number;
    origR: number;
    origB: number;
  } | null>(null);

  const displayTitle = customTitle.trim() || entry.title;
  const isPolaroid = frameStyle === 'polaroid';
  const showPhotoCorners = frameStyle === 'photo_corners';
  const hasActiveCrop = cropLeft > 0.2 || cropRight > 0.2 || cropTop > 0.2 || cropBottom > 0.2;

  const startCropDrag = (
    handle: 'move' | 'n' | 's' | 'w' | 'e' | 'nw' | 'ne' | 'sw' | 'se',
    e: React.PointerEvent
  ) => {
    e.stopPropagation();
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    cropDragRef.current = {
      pointerId: e.pointerId,
      handle,
      startX: e.clientX,
      startY: e.clientY,
      origL: cropLeft,
      origT: cropTop,
      origR: cropRight,
      origB: cropBottom,
    };
  };

  const handleCropPointerMove = (e: React.PointerEvent) => {
    const drag = cropDragRef.current;
    const stage = cropBoxStageRef.current;
    if (!drag || !stage || drag.pointerId !== e.pointerId) return;
    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dxPct = ((e.clientX - drag.startX) / rect.width) * 100;
    const dyPct = ((e.clientY - drag.startY) / rect.height) * 100;
    const MIN_KEEP = 14;
    const round1 = (v: number) => Math.round(v * 10) / 10;

    if (drag.handle === 'move') {
      const boxW = 100 - drag.origL - drag.origR;
      const boxH = 100 - drag.origT - drag.origB;
      const nextL = Math.max(0, Math.min(100 - boxW, drag.origL + dxPct));
      const nextT = Math.max(0, Math.min(100 - boxH, drag.origT + dyPct));
      setCropLeft(round1(nextL));
      setCropRight(round1(100 - boxW - nextL));
      setCropTop(round1(nextT));
      setCropBottom(round1(100 - boxH - nextT));
      return;
    }

    let nextL = drag.origL;
    let nextR = drag.origR;
    let nextT = drag.origT;
    let nextB = drag.origB;

    if (drag.handle.includes('w')) {
      nextL = Math.max(0, Math.min(100 - nextR - MIN_KEEP, drag.origL + dxPct));
    }
    if (drag.handle.includes('e')) {
      nextR = Math.max(0, Math.min(100 - nextL - MIN_KEEP, drag.origR - dxPct));
    }
    if (drag.handle.includes('n')) {
      nextT = Math.max(0, Math.min(100 - nextB - MIN_KEEP, drag.origT + dyPct));
    }
    if (drag.handle.includes('s')) {
      nextB = Math.max(0, Math.min(100 - nextT - MIN_KEEP, drag.origB - dyPct));
    }

    setCropLeft(round1(nextL));
    setCropRight(round1(nextR));
    setCropTop(round1(nextT));
    setCropBottom(round1(nextB));
    // Free-crop automatically switches ratio to 'free' so the book respects the exact cut
    if (aspectRatio !== 'free') {
      setAspectRatio('free');
    }
  };

  const handleCropPointerUp = (e: React.PointerEvent) => {
    if (cropDragRef.current?.pointerId === e.pointerId) {
      cropDragRef.current = null;
      if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      }
    }
  };

  const applyAspectRatioPreset = (ratioId: BookAspectRatio) => {
    setAspectRatio(ratioId);
    if (ratioId === 'free') return;

    const targetMap: Record<Exclude<BookAspectRatio, 'free'>, number> = {
      a4: 210 / 297,
      '4/3': 4 / 3,
      '1/1': 1,
      '3/4': 3 / 4,
      '16/9': 16 / 9,
    };
    const target = targetMap[ratioId];
    const imgRatio = naturalSize ? naturalSize.w / naturalSize.h : 4 / 3;
    const round1 = (v: number) => Math.round(v * 10) / 10;

    if (imgRatio > target) {
      // Image is wider than target -> trim left & right
      const keepW = Math.max(20, Math.min(100, (target / imgRatio) * 100));
      const padX = (100 - keepW) / 2;
      setCropLeft(round1(padX));
      setCropRight(round1(padX));
      setCropTop(0);
      setCropBottom(0);
    } else {
      // Image is taller than target -> trim top & bottom
      const keepH = Math.max(20, Math.min(100, (imgRatio / target) * 100));
      const padY = (100 - keepH) / 2;
      setCropLeft(0);
      setCropRight(0);
      setCropTop(round1(padY));
      setCropBottom(round1(padY));
    }
  };

  const MIN_CROP_KEEP = 10;

  const setCustomCropSide = (side: 'top' | 'right' | 'bottom' | 'left', rawValue: number) => {
    const clamped = Math.max(0, Math.min(85, Math.round(rawValue * 10) / 10));
    if (side === 'top') {
      setCropTop(Math.min(clamped, Math.max(0, 100 - cropBottom - MIN_CROP_KEEP)));
    } else if (side === 'bottom') {
      setCropBottom(Math.min(clamped, Math.max(0, 100 - cropTop - MIN_CROP_KEEP)));
    } else if (side === 'left') {
      setCropLeft(Math.min(clamped, Math.max(0, 100 - cropRight - MIN_CROP_KEEP)));
    } else {
      setCropRight(Math.min(clamped, Math.max(0, 100 - cropLeft - MIN_CROP_KEEP)));
    }
    if (aspectRatio !== 'free') {
      setAspectRatio('free');
    }
  };

  const handleRecenter = () => {
    setCropLeft(0);
    setCropTop(0);
    setCropRight(0);
    setCropBottom(0);
    setImageRotate(0);
    setImageZoom(1);
    setImagePosX(50);
    setImagePosY(50);
    setAspectRatio('free');
  };

  const toggleRefDriveId = (fileId: string) => {
    setRefDriveIds((prev) =>
      prev.includes(fileId) ? prev.filter((id) => id !== fileId) : [...prev, fileId]
    );
  };

  const handleSubmit = async (enableFreePlacement = false) => {
    await onSave({
      artistName: artistName.trim() || entry.artistName,
      missionId,
      refDriveFileIds: refDriveIds,
      enableFreePlacement,
      linkPatch: {
        artistName: artistName.trim() || entry.artistName,
        missionId: missionId || undefined,
        refDriveFileIds: refDriveIds,
        refsManualOverride: true,
        tiltDeg,
        tapeStyle,
        frameStyle,
        pinnedSticker: pinnedSticker.trim() || undefined,
        stickerId,
        forceOwnSpread,
        imageFit,
        imageZoom,
        imagePosX,
        imagePosY,
        cropLeft,
        cropTop,
        cropRight,
        cropBottom,
        imageRotate,
        aspectRatio,
        imageFilter,
        customTitle: customTitle.trim() || undefined,
        characterName: characterName.trim() || undefined,
        captionText: captionText.trim() || undefined,
        titleFont,
      },
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Personnaliser le dessin dans Mon Book"
      className="fixed inset-0 z-50 bg-zinc-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSaving) {
          onClose();
        }
      }}
    >
      <div className="bg-white rounded-3xl border border-zinc-200 shadow-2xl w-full max-w-3xl max-h-[93vh] flex flex-col overflow-hidden">
        {/* Header + 3 Tabs */}
        <div className="px-5 sm:px-6 pt-4 pb-3 border-b border-zinc-200 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-blue-700">
                Studio du Book · {firestoreConnected ? 'Synchronisé cloud' : 'Local'}
              </p>
              <h2 className="font-display font-extrabold text-lg text-zinc-950 truncate">
                {displayTitle}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="w-9 h-9 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-zinc-100 rounded-xl w-fit">
            <button
              type="button"
              onClick={() => setTab('crop')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                tab === 'crop'
                  ? 'bg-white text-zinc-950 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              <Crop className="w-3.5 h-3.5 text-emerald-700" />
              <span>Cadrage &amp; Zoom</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('collage')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                tab === 'collage'
                  ? 'bg-white text-zinc-950 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>Collage, Texte &amp; Stickers</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('links')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                tab === 'links'
                  ? 'bg-white text-zinc-950 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              <Link2 className="w-3.5 h-3.5 text-blue-700" />
              <span>Réfs &amp; Artiste ({refDriveIds.length})</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
          {/* TAB 1: TRUE INTERACTIVE CUSTOM CROP (HAUT / DROITE / BAS / GAUCHE), ROTATE, ZOOM & BD/MANGA FILTERS */}
          {tab === 'crop' && (
            <div className="space-y-5">
              {/* Interactive Visual Crop Stage + Live Cut Result Preview */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
                {/* Left: Interactive Unclipped 8-Handle Crop Stage */}
                <div className="md:col-span-8 rounded-2xl bg-zinc-950 border border-zinc-800 p-6 sm:p-7 flex flex-col items-center justify-center gap-4">
                  {entry.src ? (
                    <div
                      ref={cropBoxStageRef}
                      className="relative inline-block max-w-full select-none touch-none"
                    >
                      {/* Inner image + dark outer crop mask (clipped cleanly to image bounds) */}
                      <div className="relative overflow-hidden rounded-md">
                        <img
                          src={entry.src}
                          alt={displayTitle}
                          draggable={false}
                          referrerPolicy="no-referrer"
                          onLoad={(e) => {
                            const img = e.currentTarget;
                            if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                              setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
                            }
                          }}
                          className="block max-h-[280px] sm:max-h-[320px] max-w-full w-auto h-auto object-contain"
                          style={{
                            filter: getImageFilterCss(imageFilter),
                            transform: imageRotate !== 0 ? `rotate(${imageRotate}deg)` : undefined,
                          }}
                        />

                        {/* Shaded cut-away mask outside the crop rectangle */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute"
                          style={{
                            left: `${cropLeft}%`,
                            top: `${cropTop}%`,
                            right: `${cropRight}%`,
                            bottom: `${cropBottom}%`,
                            boxShadow: '0 0 0 9999px rgba(9, 9, 11, 0.68)',
                          }}
                        />
                      </div>

                      {/* Unclipped Interactive Crop Rectangle with Chunky Grab Handles on All 4 Sides & Corners */}
                      <div
                        onPointerDown={(e) => startCropDrag('move', e)}
                        onPointerMove={handleCropPointerMove}
                        onPointerUp={handleCropPointerUp}
                        className="absolute border-2 border-amber-400 cursor-move touch-none shadow-[0_0_0_1px_rgba(0,0,0,0.65)]"
                        style={{
                          left: `${cropLeft}%`,
                          top: `${cropTop}%`,
                          right: `${cropRight}%`,
                          bottom: `${cropBottom}%`,
                        }}
                      >
                        {/* Rule-of-thirds visual grid */}
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 left-1/3 w-px bg-white/40"
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 left-2/3 w-px bg-white/40"
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 top-1/3 h-px bg-white/40"
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 top-2/3 h-px bg-white/40"
                        />

                        {/* 4 Corner Drag Handles (large touch targets, never clipped) */}
                        {(['nw', 'ne', 'sw', 'se'] as const).map((corner) => {
                          const posCls =
                            corner === 'nw'
                              ? '-top-3.5 -left-3.5 cursor-nwse-resize'
                              : corner === 'ne'
                                ? '-top-3.5 -right-3.5 cursor-nesw-resize'
                                : corner === 'sw'
                                  ? '-bottom-3.5 -left-3.5 cursor-nesw-resize'
                                  : '-bottom-3.5 -right-3.5 cursor-nwse-resize';
                          return (
                            <span
                              key={corner}
                              title="Tirer ce coin pour recadrer"
                              onPointerDown={(e) => startCropDrag(corner, e)}
                              onPointerMove={handleCropPointerMove}
                              onPointerUp={handleCropPointerUp}
                              className={`absolute ${posCls} z-20 w-7 h-7 flex items-center justify-center touch-none`}
                            >
                              <span className="w-4 h-4 rounded-full bg-white border-2 border-blue-600 shadow-md" />
                            </span>
                          );
                        })}

                        {/* 4 Labeled Edge Drag Bars: HAUT / BAS / GAUCHE / DROITE */}
                        <span
                          title="Tirer le bord HAUT"
                          onPointerDown={(e) => startCropDrag('n', e)}
                          onPointerMove={handleCropPointerMove}
                          onPointerUp={handleCropPointerUp}
                          className="absolute -top-4 left-1/2 -translate-x-1/2 z-20 h-8 w-16 flex items-center justify-center cursor-ns-resize touch-none"
                        >
                          <span className="w-11 h-2.5 rounded-full bg-amber-400 border border-zinc-950 shadow-md" />
                        </span>
                        <span
                          title="Tirer le bord BAS"
                          onPointerDown={(e) => startCropDrag('s', e)}
                          onPointerMove={handleCropPointerMove}
                          onPointerUp={handleCropPointerUp}
                          className="absolute -bottom-4 left-1/2 -translate-x-1/2 z-20 h-8 w-16 flex items-center justify-center cursor-ns-resize touch-none"
                        >
                          <span className="w-11 h-2.5 rounded-full bg-amber-400 border border-zinc-950 shadow-md" />
                        </span>
                        <span
                          title="Tirer le bord GAUCHE"
                          onPointerDown={(e) => startCropDrag('w', e)}
                          onPointerMove={handleCropPointerMove}
                          onPointerUp={handleCropPointerUp}
                          className="absolute -left-4 top-1/2 -translate-y-1/2 z-20 w-8 h-16 flex items-center justify-center cursor-ew-resize touch-none"
                        >
                          <span className="w-2.5 h-11 rounded-full bg-amber-400 border border-zinc-950 shadow-md" />
                        </span>
                        <span
                          title="Tirer le bord DROIT"
                          onPointerDown={(e) => startCropDrag('e', e)}
                          onPointerMove={handleCropPointerMove}
                          onPointerUp={handleCropPointerUp}
                          className="absolute -right-4 top-1/2 -translate-y-1/2 z-20 w-8 h-16 flex items-center justify-center cursor-ew-resize touch-none"
                        >
                          <span className="w-2.5 h-11 rounded-full bg-amber-400 border border-zinc-950 shadow-md" />
                        </span>
                      </div>
                    </div>
                  ) : (
                    <BookOpen className="w-8 h-8 text-zinc-500 my-10" />
                  )}

                  <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-zinc-300">
                    <span className="inline-flex items-center gap-1.5">
                      <Scissors className="w-3.5 h-3.5 text-amber-400" />
                      Tire les barres jaunes (Haut, Droite, Bas, Gauche) ou les coins
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setImageRotate((prev) => (((prev + 90) % 360) as 0 | 90 | 180 | 270))
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white font-semibold cursor-pointer"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      Tourner 90° {imageRotate > 0 ? `(${imageRotate}°)` : ''}
                    </button>
                    {(hasActiveCrop || imageRotate !== 0 || imageZoom !== 1) && (
                      <button
                        type="button"
                        onClick={handleRecenter}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white text-zinc-900 hover:bg-zinc-200 font-semibold cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Réinitialiser
                      </button>
                    )}
                  </div>
                </div>

                {/* Right: Live Result Preview on Paper */}
                <div className="md:col-span-4 rounded-2xl sketchbook-paper border border-stone-300 p-4 flex flex-col items-center justify-between gap-3">
                  <div className="w-full flex items-center justify-between text-[11px] font-bold text-stone-700">
                    <span>Résultat découpé</span>
                    <span className="font-mono text-[10px] text-stone-500 tabular-nums">
                      {Math.round(100 - cropLeft - cropRight)}% × {Math.round(100 - cropTop - cropBottom)}%
                    </span>
                  </div>
                  <div className="w-full flex-1 flex items-center justify-center min-h-[160px] max-h-[260px]">
                    {entry.src ? (
                      <div className="w-full max-w-[200px] bg-white p-1.5 border border-stone-300 shadow-md">
                        <CroppedDrawingImage
                          src={entry.src}
                          alt={displayTitle}
                          styleConfig={{
                            cropLeft,
                            cropTop,
                            cropRight,
                            cropBottom,
                            imageRotate,
                            imageFit,
                            imageZoom,
                            imagePosX,
                            imagePosY,
                            imageFilter,
                            aspectRatio,
                          }}
                          fillHeight={false}
                        />
                      </div>
                    ) : (
                      <BookOpen className="w-6 h-6 text-stone-400" />
                    )}
                  </div>
                  <p className="text-[11px] text-stone-500 text-center leading-snug">
                    Ensuite, place ce dessin où tu veux sur la feuille A4 !
                  </p>
                </div>
              </div>

              {/* Explicit 4-Side Precision Controls: HAUT / DROITE / BAS / GAUCHE */}
              <div className="rounded-2xl bg-stone-50 border border-stone-200 p-3.5 sm:p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-zinc-900 flex items-center gap-1.5">
                    <Crop className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Cadrage personnalisé · Haut, Droite, Bas, Gauche</span>
                  </p>
                  {hasActiveCrop && (
                    <button
                      type="button"
                      onClick={() => {
                        setCropTop(0);
                        setCropRight(0);
                        setCropBottom(0);
                        setCropLeft(0);
                      }}
                      className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                    >
                      Remettre les 4 bords à 0%
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(
                    [
                      {
                        side: 'top' as const,
                        label: 'Haut',
                        value: cropTop,
                        max: Math.max(0, 100 - cropBottom - MIN_CROP_KEEP),
                      },
                      {
                        side: 'right' as const,
                        label: 'Droite',
                        value: cropRight,
                        max: Math.max(0, 100 - cropLeft - MIN_CROP_KEEP),
                      },
                      {
                        side: 'bottom' as const,
                        label: 'Bas',
                        value: cropBottom,
                        max: Math.max(0, 100 - cropTop - MIN_CROP_KEEP),
                      },
                      {
                        side: 'left' as const,
                        label: 'Gauche',
                        value: cropLeft,
                        max: Math.max(0, 100 - cropRight - MIN_CROP_KEEP),
                      },
                    ]
                  ).map((ctrl) => (
                    <div
                      key={ctrl.side}
                      className="bg-white rounded-xl border border-stone-200 px-3 py-2 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor={`crop-side-${ctrl.side}`}
                          className="text-xs font-bold text-zinc-800"
                        >
                          Rogner {ctrl.label}
                        </label>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setCustomCropSide(ctrl.side, ctrl.value - 2)}
                            aria-label={`Diminuer ${ctrl.label}`}
                            className="w-6 h-6 rounded-md bg-stone-100 hover:bg-stone-200 text-zinc-800 text-xs font-bold flex items-center justify-center cursor-pointer"
                          >
                            −
                          </button>
                          <span className="font-mono text-xs font-bold text-zinc-900 tabular-nums w-10 text-center">
                            {Math.round(ctrl.value)}%
                          </span>
                          <button
                            type="button"
                            onClick={() => setCustomCropSide(ctrl.side, ctrl.value + 2)}
                            aria-label={`Augmenter ${ctrl.label}`}
                            className="w-6 h-6 rounded-md bg-stone-100 hover:bg-stone-200 text-zinc-800 text-xs font-bold flex items-center justify-center cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <input
                        id={`crop-side-${ctrl.side}`}
                        type="range"
                        min={0}
                        max={Math.min(85, Math.floor(ctrl.max))}
                        step={0.5}
                        value={ctrl.value}
                        onChange={(e) => setCustomCropSide(ctrl.side, Number(e.target.value))}
                        className="w-full accent-blue-700 cursor-pointer"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Aspect Ratio Presets */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-zinc-800">Format &amp; découpe rapide</p>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                  {ASPECT_RATIO_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => applyAspectRatioPreset(opt.id)}
                      className={`px-2.5 py-2 rounded-xl border-2 text-[11px] font-bold transition-all cursor-pointer ${
                        aspectRatio === opt.id
                          ? 'border-blue-700 bg-blue-50/80 text-zinc-950'
                          : 'border-zinc-200 hover:border-zinc-300 bg-white text-zinc-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Fit Mode & Fine Zoom */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <p className="text-xs font-bold text-zinc-800">Remplissage du cadre</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setImageFit('contain')}
                      className={`p-2.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                        imageFit === 'contain'
                          ? 'border-blue-700 bg-blue-50/70'
                          : 'border-zinc-200 hover:border-zinc-300 bg-white'
                      }`}
                    >
                      <span className="block text-xs font-bold text-zinc-900">Adapter entier</span>
                      <span className="block text-[10px] text-zinc-500 mt-0.5">
                        Rien n&apos;est coupé
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setImageFit('cover')}
                      className={`p-2.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                        imageFit === 'cover'
                          ? 'border-blue-700 bg-blue-50/70'
                          : 'border-zinc-200 hover:border-zinc-300 bg-white'
                      }`}
                    >
                      <span className="block text-xs font-bold text-zinc-900">Plein cadre</span>
                      <span className="block text-[10px] text-zinc-500 mt-0.5">
                        Remplit toute la case
                      </span>
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="book-zoom-slider"
                      className="text-xs font-bold text-zinc-800 flex items-center gap-1.5"
                    >
                      <ZoomIn className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Zoom fin</span>
                    </label>
                    <span className="font-mono text-xs font-bold text-zinc-900 tabular-nums">
                      {Math.round(imageZoom * 100)}%
                    </span>
                  </div>
                  <input
                    id="book-zoom-slider"
                    type="range"
                    min={1}
                    max={2.6}
                    step={0.05}
                    value={imageZoom}
                    onChange={(e) => setImageZoom(Number(e.target.value))}
                    className="w-full accent-zinc-900 cursor-pointer"
                  />
                  <div className="flex flex-wrap items-center gap-1">
                    {[1, 1.25, 1.5, 2].map((z) => (
                      <button
                        key={z}
                        type="button"
                        onClick={() => setImageZoom(z)}
                        className={`px-2 py-0.5 rounded-lg border text-[11px] font-mono font-semibold tabular-nums cursor-pointer ${
                          Math.abs(imageZoom - z) < 0.03
                            ? 'bg-zinc-950 text-white border-zinc-950'
                            : 'bg-zinc-50 hover:bg-zinc-100 text-zinc-700 border-zinc-200'
                        }`}
                      >
                        {Math.round(z * 100)}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Ink, Manga & BD Image Filter */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-zinc-800">Effets BD / Manga &amp; Ambiance encre</p>
                <div className="flex flex-wrap gap-1.5">
                  {IMAGE_FILTER_OPTIONS.map((flt) => (
                    <button
                      key={flt.id}
                      type="button"
                      onClick={() => setImageFilter(flt.id)}
                      className={`px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                        imageFilter === flt.id
                          ? 'bg-zinc-950 text-white border-zinc-950'
                          : 'bg-zinc-50 hover:bg-zinc-100 text-zinc-700 border-zinc-200'
                      }`}
                    >
                      {flt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Live Scrapbook Card Preview (shown on Collage tab) */}
          {tab === 'collage' && (
            <div className="sketchbook-paper rounded-2xl border border-stone-300/90 p-5 sm:p-6 flex flex-col items-center justify-center gap-2 overflow-hidden">
              <div
                className="relative w-56 sm:w-64 transition-transform duration-200"
                style={{
                  transform: tiltDeg !== 0 ? `rotate(${tiltDeg}deg)` : undefined,
                }}
              >
                <BookTapeOverlay tapeStyle={tapeStyle} compact />
                <BookStickerTag label={pinnedSticker} />
                {stickerId && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-5 -right-5 z-30 rotate-12"
                  >
                    <BookStickerGraphic stickerId={stickerId} size={52} />
                  </span>
                )}

                <div className={`relative ${getFrameWrapperClasses(frameStyle, true)}`}>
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
                    className={`relative w-full ${getAspectRatioClass(aspectRatio)} overflow-hidden bg-stone-100 flex items-center justify-center`}
                  >
                    {entry.src ? (
                      <CroppedDrawingImage
                        src={entry.src}
                        alt={displayTitle}
                        styleConfig={{
                          cropLeft,
                          cropTop,
                          cropRight,
                          cropBottom,
                          imageRotate,
                          imageFit,
                          imageZoom,
                          imagePosX,
                          imagePosY,
                          imageFilter,
                          aspectRatio,
                        }}
                        fillHeight={aspectRatio !== 'free'}
                      />
                    ) : (
                      <BookOpen className="w-6 h-6 text-stone-400" />
                    )}

                    {characterName.trim() && (
                      <span
                        className={`pointer-events-none absolute bottom-2 left-2 max-w-[85%] truncate px-2.5 py-0.5 bg-stone-950/90 text-amber-300 border border-amber-300/40 rounded-xs text-xs shadow-md ${getFontClass(titleFont)}`}
                      >
                        {characterName.trim()}
                      </span>
                    )}
                  </div>

                  {isPolaroid && (
                    <div className="pt-2 px-0.5 flex items-baseline justify-between gap-2">
                      <p className={`text-xs text-stone-800 truncate ${getFontClass(titleFont)}`}>
                        {displayTitle}
                      </p>
                      <span className="text-[10px] font-mono text-stone-400 shrink-0">
                        {artistName}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: COLLAGE, TYPOGRAPHY, CHARACTER NAME & STICKERS */}
          {tab === 'collage' && (
            <div className="space-y-5">
              {/* Character Nameplate + Custom Title + Caption */}
              <div className="space-y-3 p-3.5 rounded-2xl bg-stone-50 border border-stone-200">
                <p className="text-xs font-bold text-zinc-900 flex items-center gap-1.5">
                  <Type className="w-3.5 h-3.5 text-blue-700" />
                  <span>Textes, nom de personnage &amp; police stylisée</span>
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="book-character-input"
                      className="block text-[11px] font-semibold text-zinc-600 mb-1"
                    >
                      Nom du personnage (badge sur le cadre)
                    </label>
                    <input
                      id="book-character-input"
                      type="text"
                      maxLength={46}
                      value={characterName}
                      onChange={(e) => setCharacterName(e.target.value)}
                      placeholder="Ex. Capitaine Moustache, Goku, Dragon Bleu..."
                      className="w-full px-3 py-2 min-h-[40px] rounded-xl bg-white border border-zinc-300 text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="book-custom-title-input"
                      className="block text-[11px] font-semibold text-zinc-600 mb-1"
                    >
                      Titre affiché dans le book
                    </label>
                    <input
                      id="book-custom-title-input"
                      type="text"
                      maxLength={78}
                      value={customTitle}
                      onChange={(e) => setCustomTitle(e.target.value)}
                      placeholder={entry.title}
                      className="w-full px-3 py-2 min-h-[40px] rounded-xl bg-white border border-zinc-300 text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="book-caption-input"
                    className="block text-[11px] font-semibold text-zinc-600 mb-1"
                  >
                    Petite légende ou histoire du dessin (optionnel)
                  </label>
                  <input
                    id="book-caption-input"
                    type="text"
                    maxLength={150}
                    value={captionText}
                    onChange={(e) => setCaptionText(e.target.value)}
                    placeholder="Ex. Dessiné en 5 min avec des feutres posca !"
                    className="w-full px-3 py-2 min-h-[40px] rounded-xl bg-white border border-zinc-300 text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-zinc-600">Police stylisée</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {FONT_OPTIONS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setTitleFont(f.id)}
                        className={`px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                          titleFont === f.id
                            ? 'bg-zinc-950 text-white border-zinc-950'
                            : 'bg-white text-zinc-800 border-zinc-200 hover:border-zinc-400'
                        }`}
                      >
                        <span className={`block text-sm leading-tight ${f.className}`}>
                          {f.sample}
                        </span>
                        <span
                          className={`block text-[10px] mt-0.5 ${
                            titleFont === f.id ? 'text-zinc-300' : 'text-zinc-500'
                          }`}
                        >
                          {f.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Tilt Angle */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="book-tilt-slider"
                    className="text-xs font-bold text-zinc-800 flex items-center gap-1.5"
                  >
                    <RotateCw className="w-3.5 h-3.5 text-amber-700" />
                    <span>Mettre en biais (angle)</span>
                  </label>
                  <span className="font-mono text-xs font-bold text-zinc-900 tabular-nums">
                    {tiltDeg > 0 ? `+${tiltDeg}°` : `${tiltDeg}°`}
                  </span>
                </div>
                <input
                  id="book-tilt-slider"
                  type="range"
                  min={-30}
                  max={30}
                  step={1}
                  value={tiltDeg}
                  onChange={(e) => setTiltDeg(Number(e.target.value))}
                  className="w-full accent-zinc-900 cursor-pointer"
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  {[-18, -10, -4, 0, 4, 10, 18].map((deg) => (
                    <button
                      key={deg}
                      type="button"
                      onClick={() => setTiltDeg(deg)}
                      className={`px-2.5 py-1 min-h-[32px] rounded-lg border text-xs font-mono font-semibold transition-colors tabular-nums cursor-pointer ${
                        tiltDeg === deg
                          ? 'bg-zinc-950 text-white border-zinc-950'
                          : 'bg-zinc-50 hover:bg-zinc-100 text-zinc-700 border-zinc-200'
                      }`}
                    >
                      {deg === 0 ? 'Droit (0°)' : deg > 0 ? `+${deg}°` : `${deg}°`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tape, Washi, Pushpins & Paperclip */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-zinc-800 flex items-center gap-1.5">
                  <Scissors className="w-3.5 h-3.5 text-blue-700" />
                  <span>Scotch, Washi tape, Punaises &amp; Trombone</span>
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {TAPE_OPTIONS.map((opt) => {
                    const selected = tapeStyle === opt.id;
                    const isRoundPin = opt.id === 'pushpin_red' || opt.id === 'pushpin_gold';
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setTapeStyle(opt.id)}
                        className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border-2 text-[11px] font-semibold transition-all cursor-pointer ${
                          selected
                            ? 'border-blue-700 bg-blue-50/70 text-zinc-950'
                            : 'border-zinc-200 hover:border-zinc-300 bg-white text-zinc-700'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`block ${
                            isRoundPin ? 'w-4 h-4 rounded-full' : 'w-12 h-3.5 rounded-[2px]'
                          } ${
                            opt.id !== 'none' && !isRoundPin && opt.id !== 'paperclip'
                              ? 'book-tape-strip'
                              : ''
                          } ${opt.swatchClass}`}
                        />
                        <span className="truncate max-w-full">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 8 Paper Frame Styles */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-zinc-800">Style de cadre papier</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {FRAME_OPTIONS.map((opt) => {
                    const selected = frameStyle === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setFrameStyle(opt.id)}
                        className={`p-2.5 rounded-xl border-2 text-left transition-all cursor-pointer ${
                          selected
                            ? 'border-blue-700 bg-blue-50/70'
                            : 'border-zinc-200 hover:border-zinc-300 bg-white'
                        }`}
                      >
                        <span className="block text-xs font-bold text-zinc-900">{opt.label}</span>
                        <span className="block text-[10px] text-zinc-500 mt-0.5">{opt.hint}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Illustrated SVG Sticker Badge on the Frame */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-zinc-800 flex items-center gap-1.5">
                    <Sticker className="w-3.5 h-3.5 text-amber-700" />
                    <span>Sticker illustré sur le cadre ({BOOK_STICKERS.length})</span>
                  </p>
                  <div className="flex items-center gap-1">
                    {([
                      { id: 'all', label: 'Tous' },
                      { id: 'bd', label: 'BD & Manga' },
                      { id: 'atelier', label: 'Atelier' },
                      { id: 'tampon', label: 'Tampons' },
                    ] as const).map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setStickerCategory(cat.id)}
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                          stickerCategory === cat.id
                            ? 'bg-zinc-900 text-white'
                            : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                    {stickerId && (
                      <button
                        type="button"
                        onClick={() => setStickerId(undefined)}
                        className="ml-1 text-[11px] font-semibold text-rose-700 hover:underline cursor-pointer"
                      >
                        Retirer
                      </button>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 max-h-[190px] overflow-y-auto pr-1">
                  {BOOK_STICKERS.filter(
                    (st) => stickerCategory === 'all' || st.category === stickerCategory
                  ).map((st) => {
                    const active = stickerId === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setStickerId(active ? undefined : st.id)}
                        className={`flex flex-col items-center gap-0.5 p-1.5 rounded-xl border transition-all cursor-pointer ${
                          active
                            ? 'border-blue-700 bg-blue-50 ring-2 ring-blue-700/20'
                            : 'border-zinc-200 bg-zinc-50 hover:bg-amber-50 hover:border-amber-300'
                        }`}
                      >
                        <BookStickerGraphic stickerId={st.id} size={36} />
                        <span className="text-[9px] font-semibold text-zinc-700 truncate max-w-full">
                          {st.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Handwritten Label Tag */}
              <div className="space-y-2">
                <label
                  htmlFor="book-sticker-input"
                  className="text-xs font-bold text-zinc-800 block"
                >
                  Étiquette papier collée (optionnel)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPinnedSticker('')}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                      !pinnedSticker
                        ? 'bg-zinc-950 text-white border-zinc-950'
                        : 'bg-zinc-50 hover:bg-zinc-100 text-zinc-700 border-zinc-200'
                    }`}
                  >
                    Aucune
                  </button>
                  {STICKER_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setPinnedSticker(preset)}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                        pinnedSticker === preset
                          ? 'bg-amber-200 text-stone-950 border-amber-400'
                          : 'bg-amber-50/60 hover:bg-amber-100/80 text-stone-800 border-amber-200'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <input
                  id="book-sticker-input"
                  type="text"
                  maxLength={28}
                  value={pinnedSticker}
                  onChange={(e) => setPinnedSticker(e.target.value)}
                  placeholder="Ou écrivez un petit mot (ex. Vacances 2026)…"
                  className="w-full px-3 py-2 min-h-[40px] rounded-xl bg-zinc-50 border border-zinc-200 text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>

              {entry.referenceCount === 0 && (
                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-zinc-50 border border-zinc-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={forceOwnSpread}
                    onChange={(e) => setForceOwnSpread(e.target.checked)}
                    className="w-4 h-4 rounded accent-blue-700"
                  />
                  <span className="text-xs font-semibold text-zinc-800">
                    Mettre ce dessin seul en vedette sur sa propre grande page
                  </span>
                </label>
              )}
            </div>
          )}

          {/* TAB 3: REFS & ARTIST */}
          {tab === 'links' && (
            <div className="space-y-5">
              {/* 1. Artist Picker */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-zinc-800 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-blue-700" />
                  <span>Artiste qui a réalisé ce dessin</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {artists.map((artist) => {
                    const selected =
                      normalizeWordKey(artistName) === normalizeWordKey(artist.name);
                    const style = ARTIST_COLOR_STYLES[artist.color];
                    return (
                      <button
                        key={artist.id}
                        type="button"
                        onClick={() => setArtistName(artist.name)}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                          selected
                            ? 'bg-zinc-950 text-white border-zinc-950'
                            : 'bg-zinc-50 hover:bg-zinc-100 text-zinc-800 border-zinc-200'
                        }`}
                      >
                        <span className={`w-2.5 h-2.5 rounded-full ${style.swatch}`} />
                        <span>{artist.name}</span>
                        {selected && <Check className="w-3.5 h-3.5" />}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setArtistName('Famille')}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                      normalizeWordKey(artistName) === 'famille'
                        ? 'bg-zinc-950 text-white border-zinc-950'
                        : 'bg-zinc-50 hover:bg-zinc-100 text-zinc-700 border-zinc-200'
                    }`}
                  >
                    <span>Famille / Collectif</span>
                  </button>
                </div>
              </div>

              {/* 2. Mission Linker */}
              {acceptedMissions.length > 0 && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="book-mission-link-select"
                    className="text-xs font-bold text-zinc-800 block"
                  >
                    Relier à une fiche mission (récupère automatiquement ses références &amp; défis)
                  </label>
                  <select
                    id="book-mission-link-select"
                    value={missionId}
                    onChange={(e) => setMissionId(e.target.value)}
                    className="w-full px-3 py-2.5 min-h-[42px] rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-semibold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
                  >
                    <option value="">Aucune mission liée</option>
                    {acceptedMissions.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.artistName} — {m.prompt.title}
                        {m.referenceImages && m.referenceImages.length > 0
                          ? ` (${m.referenceImages.length} réf${m.referenceImages.length > 1 ? 's' : ''})`
                          : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* 3. Google Drive /réf Image Picker + Direct Upload */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold text-zinc-800 flex items-center gap-1.5">
                    <Pin className="w-3.5 h-3.5 text-rose-600" />
                    <span>
                      Images de référence à épingler autour ({refDriveIds.length} sélectionnée
                      {refDriveIds.length > 1 ? 's' : ''})
                    </span>
                  </p>

                  <div className="flex flex-wrap items-center gap-2">
                    {refDriveIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setRefDriveIds([])}
                        className="text-[11px] font-semibold text-rose-700 hover:underline cursor-pointer"
                      >
                        Tout détacher
                      </button>
                    )}
                    {driveRefFiles.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowAllDriveRefs((v) => !v)}
                        className="text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer"
                      >
                        {showAllDriveRefs
                          ? `Filtrer sur ${artistName || 'cet artiste'}`
                          : `Voir toutes les réfs Drive (${driveRefFiles.length})`}
                      </button>
                    )}

                    {driveToken && (
                      <>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (!file) return;
                            void onUploadRefFile(
                              file,
                              artistName || entry.artistName || 'Famille',
                              missionId,
                              (newId) =>
                                setRefDriveIds((prev) =>
                                  prev.includes(newId) ? prev : [newId, ...prev]
                                )
                            );
                          }}
                          className="hidden"
                        />
                        <button
                          type="button"
                          disabled={isUploadingRef}
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-800 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {isUploadingRef ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Upload className="w-3.5 h-3.5" />
                          )}
                          <span>Ajouter une réf dans Drive</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {(() => {
                  const targetNorm = normalizeWordKey(artistName);
                  const visibleRefFiles =
                    showAllDriveRefs || !targetNorm || targetNorm === 'famille'
                      ? driveRefFiles
                      : driveRefFiles.filter((rf) => {
                          const rfNorm = normalizeWordKey(
                            rf.childFolderName || rf.appProperties?.artistName || ''
                          );
                          return (
                            !rfNorm || rfNorm === targetNorm || refDriveIds.includes(rf.id)
                          );
                        });

                  if (visibleRefFiles.length === 0) {
                    return (
                      <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 p-4 text-center space-y-1.5">
                        <p className="text-xs font-semibold text-zinc-700">
                          {driveRefFiles.length > 0
                            ? `Aucune image de référence trouvée dans le dossier « ${artistName} / réf ».`
                            : 'Aucune image trouvée dans les dossiers « /réf » de Google Drive.'}
                        </p>
                        {driveRefFiles.length > 0 && !showAllDriveRefs && (
                          <button
                            type="button"
                            onClick={() => setShowAllDriveRefs(true)}
                            className="text-xs font-bold text-blue-700 hover:underline cursor-pointer"
                          >
                            Afficher les {driveRefFiles.length} références des autres dossiers
                          </button>
                        )}
                      </div>
                    );
                  }

                  return (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[260px] overflow-y-auto pr-1">
                      {visibleRefFiles.map((rf) => {
                        const checked = refDriveIds.includes(rf.id);
                        const thumb = driveBlobUrls[rf.id] || '';
                        const refOwner =
                          rf.childFolderName || rf.appProperties?.artistName || 'Drive';
                        return (
                          <button
                            key={rf.id}
                            type="button"
                            onClick={() => toggleRefDriveId(rf.id)}
                            className={`relative rounded-xl border-2 p-1.5 text-left transition-all cursor-pointer ${
                              checked
                                ? 'border-blue-700 bg-blue-50/70'
                                : 'border-zinc-200 hover:border-zinc-300 bg-white'
                            }`}
                          >
                            <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-zinc-100 flex items-center justify-center">
                              {thumb ? (
                                <img
                                  src={thumb}
                                  alt={rf.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <Loader2 className="w-4 h-4 text-zinc-400 animate-spin" />
                              )}
                              {checked && (
                                <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-blue-700 text-white flex items-center justify-center shadow">
                                  <Check className="w-3.5 h-3.5" />
                                </span>
                              )}
                            </div>
                            <p className="mt-1.5 text-[11px] font-bold text-zinc-900 truncate">
                              {cleanRefFileTitle(rf.name)}
                            </p>
                            <p className="text-[10px] text-zinc-500 truncate">{refOwner} / réf</p>
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>

              {feedback && (
                <p className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                  {feedback}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-4 border-t border-zinc-200 bg-zinc-50 flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="px-4 py-2.5 min-h-[42px] rounded-xl bg-white hover:bg-zinc-100 border border-zinc-200 text-xs font-bold text-zinc-700 cursor-pointer"
          >
            Annuler
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleSubmit(false)}
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl bg-white hover:bg-zinc-100 border border-zinc-300 disabled:opacity-60 text-zinc-900 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              {isSaving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5 text-emerald-700" />
              )}
              <span>Enregistrer</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSubmit(true)}
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 min-h-[42px] rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-extrabold cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
            >
              {isSaving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Move className="w-3.5 h-3.5" />
              )}
              <span>Enregistrer &amp; placer sur la page A4</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
