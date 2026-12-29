import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  BookOpen,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudOff,
  Crop,
  ExternalLink,
  Eye,
  ImagePlus,
  LayoutGrid,
  Link2,
  Loader2,
  Maximize2,
  Minimize2,
  Move,
  Palette,
  Pencil,
  Pin,
  Redo2,
  RefreshCw,
  Save,
  Shuffle,
  Sparkles,
  Square,
  Undo2,
  X,
  ZoomIn,
} from 'lucide-react';
import { BookZoomSlide, SketchbookZoomModal } from './SketchbookZoomModal';
import {
  BookStickerTag,
  BookTapeOverlay,
  CroppedDrawingImage,
  generateRandomCollagePatch,
  generateStraightenPatch,
  getFrameWrapperClasses,
  resolveEffectiveCollageStyle,
} from './SketchbookCollageDecor';
import {
  BookSpreadEffectOverlay,
  BookStickerGraphic,
  getAspectRatioClass,
  getFontClass,
  getInkColorClass,
  getPaperThemeClass,
} from './SketchbookStickers';
import {
  BookSpreadOverlayLayer,
  SketchbookPageStudio,
} from './SketchbookPageStudio';
import {
  FreeCollageEntryItem,
  SketchbookFreeCollageCanvas,
} from './SketchbookFreeCollageCanvas';
import {
  DrawingStudioSavePayload,
  DrawingStudioTab,
  SketchbookDrawingStudioModal,
} from './SketchbookDrawingStudioModal';
import {
  OrganizerDrawingSummary,
  SketchbookOrganizerModal,
} from './SketchbookOrganizerModal';
import {
  AcceptedMission,
  Artist,
  ArtistColorKey,
  BookDrawingLink,
  BookFreeFrame,
  BookLayoutConfig,
  BookLinksMap,
  BookPresentationStyle,
  BookSaveStatus,
  BookSortMode,
  BookSpreadCustomization,
  ContestRound,
  DrawingOriginKey,
  FamilyProfileSession,
  ReferenceImageItem,
} from '../types';
import { ARTIST_COLOR_STYLES, normalizeWordKey } from '../data/carnageData';
import {
  DriveAuthError,
  DriveDrawingFile,
  fetchDriveImageBlobUrl,
  GAME_ORIGIN_LABELS,
  listDriveDrawings,
  listDriveReferenceFiles,
  resolveDrawingOriginKey,
  updateDriveDrawingMetadata,
  uploadSingleReferenceImageToDrive,
} from '../services/googleDrive';
import { compressImageFile } from '../utils/storage';
import { GoogleSignInButton } from './GoogleSignInButton';

interface SketchbookViewProps {
  archives: ContestRound[];
  acceptedMissions: AcceptedMission[];
  artists: Artist[];
  activeSession: FamilyProfileSession;
  driveToken: string | null;
  firestoreConnected?: boolean;
  bookSaveStatus?: BookSaveStatus;
  bookSaveError?: string | null;
  onForceSaveBook?: () => Promise<void> | void;
  onReconnectCloud?: () => void;
  bookLinks: BookLinksMap;
  bookLayout: BookLayoutConfig;
  onUpdateBookLink: (drawingKey: string, patch: BookDrawingLink) => void;
  onBatchUpdateBookLinks: (patches: Record<string, BookDrawingLink>) => void;
  onUpdateBookLayout: (patch: Partial<BookLayoutConfig>) => void;
  isLoggingIn: boolean;
  onGoogleLogin: () => void;
  onDriveAuthExpired: () => void;
  onQuickSaveDrawing: () => void;
  onOpenArchives: () => void;
  onGoToGenerator: () => void;
}

type BookTypeFilter = 'all' | 'carnage' | 'libre';
type BookDensityMode = 'smart' | 'single';

interface BookRefItem {
  id: string;
  label: string;
  src: string;
  externalUrl?: string;
  kind: 'image' | 'url' | 'pinterest' | 'drive_ref';
  driveFileId?: string;
}

interface BookEntry {
  id: string;
  drawingKey: string;
  title: string;
  artistName: string;
  artistColor?: ArtistColorKey;
  dateIso: string;
  category: 'carnage' | 'libre';
  originKey: DrawingOriginKey;
  originLabel: string;
  src: string;
  driveFileId?: string;
  driveWebViewLink?: string;
  missionId?: string;
  note?: string;
  challenges?: string[];
  references: BookRefItem[];
  source: 'local' | 'drive' | 'both';
}

type BookSpread =
  | {
      id: string;
      kind: 'cover';
    }
  | {
      id: string;
      kind: 'feature_with_refs';
      entry: BookEntry;
      pageStart: number;
      pageEnd: number;
    }
  | {
      id: string;
      kind: 'gallery_spread';
      leftEntries: BookEntry[];
      rightEntries: BookEntry[];
      pageStart: number;
      pageEnd: number;
    };

// Realistic metallic silver twin-wire double-loop spiral along the left edge of the closed cover
const TwinWireCoverSpiral: React.FC = () => {
  const ringCount = 13;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -left-3.5 sm:-left-4 inset-y-4 w-10 sm:w-12 z-20 flex flex-col justify-between py-1"
    >
      {Array.from({ length: ringCount }).map((_, idx) => (
        <div key={idx} className="relative h-5 flex items-center">
          {/* Punched hole inside the black board */}
          <span className="absolute right-1 w-2.5 h-2.5 rounded-full bg-stone-950 shadow-[inset_0_1px_2px_rgba(0,0,0,0.95)] ring-1 ring-white/10" />
          {/* Double metallic wire loops */}
          <svg
            viewBox="0 0 46 20"
            className="w-full h-5 overflow-visible drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)]"
          >
            <defs>
              <linearGradient id={`cover-wire-${idx}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#f4f4f5" />
                <stop offset="38%" stopColor="#a1a1aa" />
                <stop offset="68%" stopColor="#52525b" />
                <stop offset="100%" stopColor="#d4d4d8" />
              </linearGradient>
            </defs>
            <path
              d="M 4 7.5 C 4 2.5, 36 2.5, 38 7.5"
              fill="none"
              stroke={`url(#cover-wire-${idx})`}
              strokeWidth="2.3"
              strokeLinecap="round"
            />
            <path
              d="M 4 13.5 C 4 8.5, 36 8.5, 38 13.5"
              fill="none"
              stroke={`url(#cover-wire-${idx})`}
              strokeWidth="2.3"
              strokeLinecap="round"
            />
          </svg>
        </div>
      ))}
    </div>
  );
};

// Realistic metallic silver twin-wire coil down the center gutter of the open double-page spread
const TwinWireCenterSpine: React.FC<{ behindCollage?: boolean }> = ({ behindCollage = false }) => {
  const ringCount = 15;
  return (
    <div
      aria-hidden="true"
      className={`hidden lg:flex pointer-events-none absolute inset-y-5 left-1/2 -translate-x-1/2 w-14 ${
        behindCollage ? 'z-[3]' : 'z-20'
      } flex-col justify-between py-1`}
    >
      {Array.from({ length: ringCount }).map((_, idx) => (
        <div key={idx} className="relative h-5 flex items-center justify-center">
          {/* Punched holes on left & right pages */}
          <span className="absolute left-1 w-2.5 h-2.5 rounded-full bg-stone-800/85 shadow-[inset_0_1px_2px_rgba(0,0,0,0.85)]" />
          <span className="absolute right-1 w-2.5 h-2.5 rounded-full bg-stone-800/85 shadow-[inset_0_1px_2px_rgba(0,0,0,0.85)]" />
          {/* Twin metallic loops bridging left and right pages */}
          <svg
            viewBox="0 0 56 20"
            className="w-full h-5 overflow-visible drop-shadow-[0_2px_2px_rgba(24,24,27,0.32)]"
          >
            <defs>
              <linearGradient id={`spine-wire-${idx}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#52525b" />
                <stop offset="28%" stopColor="#e4e4e7" />
                <stop offset="50%" stopColor="#ffffff" />
                <stop offset="76%" stopColor="#a1a1aa" />
                <stop offset="100%" stopColor="#3f3f46" />
              </linearGradient>
            </defs>
            <path
              d="M 8 7.5 C 14 2, 42 2, 48 7.5"
              fill="none"
              stroke={`url(#spine-wire-${idx})`}
              strokeWidth="2.3"
              strokeLinecap="round"
            />
            <path
              d="M 8 13.5 C 14 8, 42 8, 48 13.5"
              fill="none"
              stroke={`url(#spine-wire-${idx})`}
              strokeWidth="2.3"
              strokeLinecap="round"
            />
          </svg>
        </div>
      ))}
    </div>
  );
};

function formatShortDateFr(iso: string): string {
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

function cleanDrawingTitle(raw: string): string {
  return raw
    .replace(/^\d{4}-\d{2}-\d{2}\s*[-_]\s*/, '')
    .replace(/\.[^/.]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractCoreKey(raw: string): string {
  const cleaned = cleanDrawingTitle(raw)
    .replace(/\s*-\s*ref\s*\d*.*$/i, '')
    .replace(/\s*-\s*liens-references.*$/i, '')
    .trim();
  return normalizeWordKey(cleaned);
}

const GENERIC_REF_STOPWORDS = new Set([
  'dessin',
  'dessins',
  'libre',
  'atelier',
  'carnage',
  'photo',
  'photos',
  'image',
  'images',
  'img',
  'pxl',
  'dcim',
  'screenshot',
  'capture',
  'scan',
  'croquis',
  'esquisse',
  'modele',
  'modeles',
  'ref',
  'refs',
  'reference',
  'references',
  'sans',
  'titre',
  'famille',
  'collectif',
  'avec',
  'dans',
  'pour',
  'chez',
  'plus',
  'tout',
  'tous',
  'comme',
  'tres',
  'bien',
  'petit',
  'petite',
  'grand',
  'grande',
  'nouveau',
  'nouvelle',
  'page',
  'fiche',
  'mission',
  'defi',
  'defis',
  'copie',
  'final',
  'test',
  'pinterest',
  'whatsapp',
]);

function extractMeaningfulWords(raw: string): string[] {
  const core = extractCoreKey(raw);
  if (!core) return [];
  return core
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4 && !/^\d+$/.test(w) && !GENERIC_REF_STOPWORDS.has(w));
}

function titlesLookRelated(a: string, b: string): boolean {
  const ka = extractCoreKey(a);
  const kb = extractCoreKey(b);
  if (!ka || !kb) return false;
  if (ka === kb && ka.length >= 4 && !GENERIC_REF_STOPWORDS.has(ka)) return true;

  const wordsA = extractMeaningfulWords(a);
  const wordsB = extractMeaningfulWords(b);
  if (wordsA.length === 0 || wordsB.length === 0) return false;

  const setB = new Set(wordsB);
  const shared = wordsA.filter((w) => setB.has(w));
  if (shared.length >= 2) return true;
  if (shared.length === 1 && shared[0].length >= 5 && wordsA.length === 1 && wordsB.length === 1) {
    return true;
  }
  return false;
}

function buildReferenceSrc(ref: ReferenceImageItem): string {
  if (ref.dataUrl && ref.dataUrl.startsWith('data:image/')) return ref.dataUrl;
  if (ref.url && (ref.url.startsWith('http://') || ref.url.startsWith('https://'))) {
    // Only use image URLs directly or via server proxy if it looks like an image
    if (ref.kind === 'url' || /\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(ref.url)) {
      return `/api/reference-proxy?url=${encodeURIComponent(ref.url)}`;
    }
  }
  return '';
}

function buildBookSpreads(
  entries: BookEntry[],
  density: BookDensityMode,
  bookLinks: BookLinksMap,
  pageBreakBeforeKeys: string[]
): BookSpread[] {
  const spreads: BookSpread[] = [{ id: 'cover', kind: 'cover' }];
  const breakSet = new Set(pageBreakBeforeKeys);
  let pageCursor = 1;
  let i = 0;

  while (i < entries.length) {
    const current = entries[i];
    const currentOwnSpread = Boolean(bookLinks[current.drawingKey]?.forceOwnSpread);

    // Any drawing with reference images always gets a featured showcase spread with its refs around it
    if (current.references.length > 0) {
      spreads.push({
        id: `feature-${current.id}`,
        kind: 'feature_with_refs',
        entry: current,
        pageStart: pageCursor,
        pageEnd: pageCursor + 1,
      });
      pageCursor += 2;
      i += 1;
      continue;
    }

    // Spotlight standalone drawing forced onto its own full spread
    if (currentOwnSpread) {
      spreads.push({
        id: `spotlight-${current.id}`,
        kind: 'gallery_spread',
        leftEntries: [current],
        rightEntries: [],
        pageStart: pageCursor,
        pageEnd: pageCursor + 1,
      });
      pageCursor += 2;
      i += 1;
      continue;
    }

    // Standalone drawings (no references)
    if (density === 'single') {
      const leftEntries = [current];
      const rightEntries: BookEntry[] = [];
      const next = entries[i + 1];
      if (
        next &&
        next.references.length === 0 &&
        !bookLinks[next.drawingKey]?.forceOwnSpread &&
        !breakSet.has(next.drawingKey)
      ) {
        rightEntries.push(next);
        i += 2;
      } else {
        i += 1;
      }
      spreads.push({
        id: `single-${leftEntries[0].id}-${rightEntries[0]?.id ?? 'solo'}`,
        kind: 'gallery_spread',
        leftEntries,
        rightEntries,
        pageStart: pageCursor,
        pageEnd: pageCursor + 1,
      });
      pageCursor += 2;
      continue;
    }

    // Smart density ("si seul tu peux en mettre plusieurs"): group up to 4 consecutive solo drawings per open double-page spread
    const soloBatch: BookEntry[] = [];
    while (i < entries.length && soloBatch.length < 4) {
      const candidate = entries[i];
      if (candidate.references.length > 0) break;
      if (bookLinks[candidate.drawingKey]?.forceOwnSpread) break;
      if (soloBatch.length > 0 && breakSet.has(candidate.drawingKey)) break;
      soloBatch.push(candidate);
      i += 1;
    }

    let leftEntries: BookEntry[] = [];
    let rightEntries: BookEntry[] = [];
    if (soloBatch.length === 1) {
      leftEntries = [soloBatch[0]];
    } else if (soloBatch.length === 2) {
      leftEntries = [soloBatch[0]];
      rightEntries = [soloBatch[1]];
    } else if (soloBatch.length === 3) {
      leftEntries = [soloBatch[0], soloBatch[1]];
      rightEntries = [soloBatch[2]];
    } else {
      leftEntries = [soloBatch[0], soloBatch[1]];
      rightEntries = [soloBatch[2], soloBatch[3]];
    }

    spreads.push({
      id: `gallery-${soloBatch.map((e) => e.id).join('-')}`,
      kind: 'gallery_spread',
      leftEntries,
      rightEntries,
      pageStart: pageCursor,
      pageEnd: pageCursor + 1,
    });
    pageCursor += 2;
  }

  return spreads;
}

const TAPE_ROTATIONS = ['-rotate-2', 'rotate-2', 'rotate-1', '-rotate-3', '-rotate-1', 'rotate-2'];
const REF_TAPE_CLASSES = [
  'book-tape-scotch',
  'book-tape-kraft',
  'book-tape-sage',
  'book-tape-blue',
  'book-tape-mustard',
  'book-tape-rose',
];

export const SketchbookView: React.FC<SketchbookViewProps> = ({
  archives,
  acceptedMissions,
  artists,
  activeSession,
  driveToken,
  firestoreConnected = false,
  bookSaveStatus = 'idle',
  bookSaveError = null,
  onForceSaveBook,
  onReconnectCloud,
  bookLinks,
  bookLayout,
  onUpdateBookLink,
  onBatchUpdateBookLinks,
  onUpdateBookLayout,
  isLoggingIn,
  onGoogleLogin,
  onDriveAuthExpired,
  onQuickSaveDrawing,
  onOpenArchives,
  onGoToGenerator,
}) => {
  const defaultArtistFilter = useMemo(() => {
    if (activeSession.role === 'child') {
      const child = artists.find((a) => a.id === activeSession.artistId);
      if (child) return normalizeWordKey(child.name);
    }
    return 'all';
  }, [activeSession, artists]);

  const [typeFilter, setTypeFilter] = useState<BookTypeFilter>('all');
  const [artistFilter, setArtistFilter] = useState<string>(defaultArtistFilter);
  const [onlyWithRefs, setOnlyWithRefs] = useState(false);
  const [densityMode, setDensityMode] = useState<BookDensityMode>('smart');

  const sortMode: BookSortMode = bookLayout.sortMode;
  const bookStyle: BookPresentationStyle = bookLayout.bookStyle;

  const [spreadIndex, setSpreadIndex] = useState(0);
  const [turnDirection, setTurnDirection] = useState<'next' | 'prev' | null>(null);
  const [isFlipping, setIsFlipping] = useState<'next' | 'prev' | null>(null);
  const [turnAnimNonce, setTurnAnimNonce] = useState(0);
  const flipTimerRef = useRef<number | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoomSlideIndex, setZoomSlideIndex] = useState<number | null>(null);
  const [bookMode, setBookMode] = useState<'read' | 'edit'>('read');
  const [organizerOpen, setOrganizerOpen] = useState(false);
  const [pageStudioOpen, setPageStudioOpen] = useState(false);
  const [preselectedCollageKey, setPreselectedCollageKey] = useState<string | null>(null);
  const [hasCanvasSelection, setHasCanvasSelection] = useState(false);
  const [spreadUndoStack, setSpreadUndoStack] = useState<BookSpreadCustomization[]>([]);
  const [spreadRedoStack, setSpreadRedoStack] = useState<BookSpreadCustomization[]>([]);
  const isEditMode = bookMode === 'edit' && !isFullscreen;

  // Interactive per-drawing Studio modal state
  const [editingEntryKey, setEditingEntryKey] = useState<string | null>(null);
  const [editorInitialTab, setEditorInitialTab] = useState<DrawingStudioTab>('crop');
  const [isSavingLink, setIsSavingLink] = useState(false);
  const [isUploadingNewRef, setIsUploadingNewRef] = useState(false);
  const [linkModalFeedback, setLinkModalFeedback] = useState<string | null>(null);

  // Google Drive drawings & /réf images state
  const [driveFiles, setDriveFiles] = useState<DriveDrawingFile[]>([]);
  const [driveRefFiles, setDriveRefFiles] = useState<DriveDrawingFile[]>([]);
  const [isLoadingDrive, setIsLoadingDrive] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [driveBlobUrls, setDriveBlobUrls] = useState<Record<string, string>>({});
  const blobUrlsRef = useRef<Record<string, string>>({});

  // Touch swipe tracking for page turns on mobile/tablet
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const revokeAllBlobUrls = useCallback(() => {
    Object.values(blobUrlsRef.current).forEach((url) => URL.revokeObjectURL(url));
    blobUrlsRef.current = {};
    setDriveBlobUrls({});
  }, []);

  useEffect(() => {
    return () => {
      Object.values(blobUrlsRef.current).forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  const loadDriveBookAssets = useCallback(
    async (token: string) => {
      setIsLoadingDrive(true);
      setDriveError(null);
      try {
        const { childFolders, files } = await listDriveDrawings(token);
        const refFiles = await listDriveReferenceFiles(token, childFolders);

        setDriveFiles(files);
        setDriveRefFiles(refFiles);

        const allNeeded = [...files, ...refFiles];
        const prevMap = blobUrlsRef.current;
        const nextMap: Record<string, string> = {};
        const toFetch: DriveDrawingFile[] = [];

        for (const file of allNeeded) {
          if (prevMap[file.id]) {
            nextMap[file.id] = prevMap[file.id];
          } else {
            toFetch.push(file);
          }
        }

        for (const [id, url] of Object.entries(prevMap)) {
          if (!nextMap[id]) {
            URL.revokeObjectURL(url);
          }
        }

        blobUrlsRef.current = nextMap;
        setDriveBlobUrls({ ...nextMap });

        // Fetch blobs in controlled batches (drawings first, then refs)
        for (let idx = 0; idx < toFetch.length; idx += 4) {
          const batch = toFetch.slice(idx, idx + 4);
          await Promise.all(
            batch.map(async (file) => {
              try {
                const url = await fetchDriveImageBlobUrl(token, file.id);
                blobUrlsRef.current[file.id] = url;
              } catch (err) {
                if (err instanceof DriveAuthError) throw err;
              }
            })
          );
          setDriveBlobUrls({ ...blobUrlsRef.current });
        }
      } catch (err) {
        if (err instanceof DriveAuthError) {
          onDriveAuthExpired();
          setDriveError('Session Google Drive expirée. Reconnectez-vous pour voir vos dessins Drive.');
        } else {
          setDriveError('Impossible de charger les dessins Google Drive pour le moment.');
        }
      } finally {
        setIsLoadingDrive(false);
      }
    },
    [onDriveAuthExpired]
  );

  useEffect(() => {
    if (driveToken) {
      void loadDriveBookAssets(driveToken);
    } else {
      setDriveFiles([]);
      setDriveRefFiles([]);
      setDriveError(null);
      revokeAllBlobUrls();
    }
  }, [driveToken, loadDriveBookAssets, revokeAllBlobUrls]);

  // Build unified deduplicated book entries with automatic + manual cloud-synced reference & artist linking
  const allEntries = useMemo<BookEntry[]>(() => {
    const artistColorByName = new Map<string, ArtistColorKey>();
    const artistIdByNormName = new Map<string, string>();
    const artistNameById = new Map<string, string>();
    for (const a of artists) {
      const norm = normalizeWordKey(a.name);
      artistColorByName.set(norm, a.color);
      artistIdByNormName.set(norm, a.id);
      artistNameById.set(a.id, a.name);
    }

    const driveRefById = new Map<string, DriveDrawingFile>();
    for (const rf of driveRefFiles) {
      driveRefById.set(rf.id, rf);
    }

    const pushDriveRefFile = (
      pushRef: (item: BookRefItem) => void,
      refFile: DriveDrawingFile
    ) => {
      const cleanRefLabel = cleanDrawingTitle(refFile.name)
        .replace(/^.*-\s*ref\s*\d*\s*/i, '')
        .trim();
      pushRef({
        id: `drive-ref-${refFile.id}`,
        label: cleanRefLabel || refFile.appProperties?.title || 'Référence',
        src: driveBlobUrls[refFile.id] || '',
        externalUrl: refFile.webViewLink,
        kind: 'drive_ref',
        driveFileId: refFile.id,
      });
    };

    const collectMatchedReferences = (params: {
      drawingKey: string;
      title: string;
      artistName: string;
      dateIso: string;
      driveFileId?: string;
      missionId?: string;
      directRefs?: ReferenceImageItem[];
      driveLinkedRefIds?: string[];
    }): { refs: BookRefItem[]; matchedMission?: AcceptedMission; resolvedArtistName: string } => {
      const results: BookRefItem[] = [];
      const seenKeys = new Set<string>();
      const manualLink = bookLinks[params.drawingKey];
      const hasManualRefOverride = manualLink?.refsManualOverride === true;
      const hiddenRefSet = new Set(manualLink?.hiddenRefIds ?? []);
      const baseArtistName = manualLink?.artistName || params.artistName;
      const effectiveMissionId = manualLink?.missionId || params.missionId;

      const pushRef = (item: BookRefItem) => {
        if (hiddenRefSet.has(item.id)) return;
        if (item.driveFileId && hiddenRefSet.has(`drive:${item.driveFileId}`)) return;
        const dedupKey = item.driveFileId
          ? `drive:${item.driveFileId}`
          : item.externalUrl
            ? `url:${item.externalUrl}`
            : item.src
              ? `src:${item.src.slice(0, 80)}`
              : `lbl:${normalizeWordKey(item.label)}`;
        if (seenKeys.has(dedupKey)) return;
        seenKeys.add(dedupKey);
        results.push(item);
      };

      // 0. Explicitly linked Drive reference files (if manual override is set, trust ONLY manualLink.refDriveFileIds)
      const explicitRefIds = hasManualRefOverride
        ? Array.from(new Set(manualLink?.refDriveFileIds ?? []))
        : Array.from(
            new Set([...(manualLink?.refDriveFileIds ?? []), ...(params.driveLinkedRefIds ?? [])])
          );
      for (const refId of explicitRefIds) {
        const refFile = driveRefById.get(refId);
        if (refFile) {
          pushDriveRefFile(pushRef, refFile);
        }
      }

      // 1. Direct references stored on the round itself (unless explicitly detached/hidden)
      for (const ref of params.directRefs ?? []) {
        const src = buildReferenceSrc(ref);
        if (!src && !ref.url) continue;
        pushRef({
          id: `round-ref-${ref.id}`,
          label: ref.label || 'Référence',
          src,
          externalUrl: ref.url || undefined,
          kind: ref.kind,
        });
      }

      // 2. Match against acceptedMissions (Firestore + local)
      const normArtist = normalizeWordKey(baseArtistName);
      const drawingArtistId = artistIdByNormName.get(normArtist);
      const isGenericArtist = !normArtist || normArtist === 'famille' || normArtist === 'collectif';

      const matchedMission = acceptedMissions.find((mission) => {
        if (effectiveMissionId && mission.id === effectiveMissionId) return true;
        if (hasManualRefOverride && !manualLink?.missionId) return false;
        if (params.driveFileId && mission.driveDrawingUrl?.includes(params.driveFileId)) return true;

        const missionArtist = normalizeWordKey(mission.artistName);
        const participantMatches =
          Boolean(drawingArtistId) &&
          Array.isArray(mission.participantArtistIds) &&
          mission.participantArtistIds.includes(drawingArtistId as string);
        const artistMatches =
          isGenericArtist ||
          mission.artistId === 'all' ||
          missionArtist === normArtist ||
          missionArtist.includes(normArtist) ||
          participantMatches;
        if (!artistMatches) return false;
        return titlesLookRelated(mission.prompt.title, params.title);
      });

      // Infer real artist name when drawing was saved in root "dessins/" ("Famille") but matched a solo mission
      let resolvedArtistName = baseArtistName;
      if (isGenericArtist && matchedMission && matchedMission.artistId !== 'all') {
        resolvedArtistName =
          artistNameById.get(matchedMission.artistId) || matchedMission.artistName || baseArtistName;
      }
      const resolvedNormArtist = normalizeWordKey(resolvedArtistName);
      const resolvedIsGeneric =
        !resolvedNormArtist || resolvedNormArtist === 'famille' || resolvedNormArtist === 'collectif';

      if (matchedMission?.referenceImages && matchedMission.referenceImages.length > 0) {
        for (const ref of matchedMission.referenceImages) {
          const src = buildReferenceSrc(ref);
          if (!src && !ref.url) continue;
          pushRef({
            id: `mission-ref-${matchedMission.id}-${ref.id}`,
            label: ref.label || 'Modèle',
            src,
            externalUrl: ref.url || undefined,
            kind: ref.kind,
          });
        }
      }

      // Build set of participant normalized names for multiplayer cross-artist /réf matching
      const multiplayerArtistNames = new Set<string>();
      if (matchedMission?.participantArtistIds) {
        for (const pid of matchedMission.participantArtistIds) {
          const nm = artistNameById.get(pid);
          if (nm) multiplayerArtistNames.add(normalizeWordKey(nm));
        }
      }

      // 3. Auto-match against Google Drive dessins/<Prénom>/réf/ files ONLY when user has not manually customized refs
      if (!hasManualRefOverride) {
        for (const refFile of driveRefFiles) {
          const refArtist = normalizeWordKey(
            refFile.childFolderName || refFile.appProperties?.artistName || ''
          );
          const refMissionId = refFile.appProperties?.missionId;

          // Exact missionId match always wins (even across multiplayer folders)
          if (effectiveMissionId && refMissionId && refMissionId === effectiveMissionId) {
            pushDriveRefFile(pushRef, refFile);
            continue;
          }

          // Strict artist check: never attach a child's /réf image to a generic "Famille" drawing without missionId
          const artistCompatible =
            (!resolvedIsGeneric &&
              (refArtist === resolvedNormArtist || multiplayerArtistNames.has(refArtist))) ||
            (resolvedIsGeneric && (!refArtist || refArtist === 'famille'));
          if (!artistCompatible) continue;

          const refTitle = refFile.appProperties?.title || refFile.name;
          const titleMatch =
            titlesLookRelated(refTitle, params.title) ||
            titlesLookRelated(refFile.name, params.title) ||
            (matchedMission
              ? titlesLookRelated(refTitle, matchedMission.prompt.title) ||
                titlesLookRelated(refFile.name, matchedMission.prompt.title)
              : false);

          if (titleMatch) {
            pushDriveRefFile(pushRef, refFile);
          }
        }
      }

      return { refs: results, matchedMission, resolvedArtistName };
    };

    const entries: BookEntry[] = [];
    const localRoundByDriveId = new Map<
      string,
      { round: ContestRound; photoCaption: string; artistName: string }
    >();

    // First index local archive photos
    for (const round of archives) {
      for (const photo of round.photos) {
        const artistObj = photo.artistId
          ? artists.find((a) => a.id === photo.artistId)
          : undefined;
        const participantSnap = photo.artistId
          ? round.participantSummaries.find((p) => p.artistId === photo.artistId)
          : round.participantSummaries[0];
        const rawArtistName =
          artistObj?.name ||
          participantSnap?.artistName ||
          photo.driveFolderName ||
          'Famille';

        if (photo.driveFileId) {
          localRoundByDriveId.set(photo.driveFileId, {
            round,
            photoCaption: photo.caption,
            artistName: rawArtistName,
          });
        }

        const entryId = `local-${round.id}-${photo.id}`;
        const drawingKey = photo.driveFileId ? `drive:${photo.driveFileId}` : entryId;
        const originKey = resolveDrawingOriginKey(round.entryType, round.gameType);
        const title =
          cleanDrawingTitle(round.promptSummary || photo.caption || photo.originalFileName || '') ||
          (originKey === 'free_drawing' ? 'Dessin libre' : GAME_ORIGIN_LABELS[originKey]);

        const { refs, matchedMission, resolvedArtistName } = collectMatchedReferences({
          drawingKey,
          title,
          artistName: rawArtistName,
          dateIso: round.dateIso,
          driveFileId: photo.driveFileId,
          missionId: round.missionId,
          directRefs: round.referenceImages,
        });

        const category: 'carnage' | 'libre' =
          originKey === 'free_drawing' && !matchedMission ? 'libre' : 'carnage';

        const originLabel =
          category === 'libre'
            ? 'Dessin libre'
            : `Atelier Carnage · ${GAME_ORIGIN_LABELS[originKey === 'free_drawing' ? matchedMission?.gameType ?? 'classic' : originKey]}`;

        entries.push({
          id: entryId,
          drawingKey,
          title,
          artistName: resolvedArtistName,
          artistColor: artistColorByName.get(normalizeWordKey(resolvedArtistName)),
          dateIso: round.dateIso,
          category,
          originKey,
          originLabel,
          src: photo.dataUrl,
          driveFileId: photo.driveFileId,
          missionId: bookLinks[drawingKey]?.missionId || round.missionId || matchedMission?.id,
          note: round.note || undefined,
          challenges:
            participantSnap?.challengeTitles && participantSnap.challengeTitles.length > 0
              ? participantSnap.challengeTitles
              : matchedMission?.challenges.map((c) => c.title),
          references: refs,
          source: photo.driveFileId ? 'both' : 'local',
        });
      }
    }

    const seenDriveIds = new Set(entries.map((e) => e.driveFileId).filter(Boolean) as string[]);

    // Add Drive drawings that aren't already in local archives
    for (const file of driveFiles) {
      if (seenDriveIds.has(file.id)) {
        // Enrich local entry with webViewLink if missing
        const existing = entries.find((e) => e.driveFileId === file.id);
        if (existing && !existing.driveWebViewLink) {
          existing.driveWebViewLink = file.webViewLink;
        }
        continue;
      }

      const linkedLocal = localRoundByDriveId.get(file.id);
      const rawArtistName =
        file.appProperties?.artistName ||
        file.childFolderName ||
        linkedLocal?.artistName ||
        'Famille';
      const rawTitle = file.appProperties?.title || cleanDrawingTitle(file.name) || 'Dessin';
      const title = cleanDrawingTitle(rawTitle) || rawTitle;
      const dateIso = file.appProperties?.dateIso || file.createdTime || new Date().toISOString();
      const drawingKey = `drive:${file.id}`;
      const driveLinkedRefIds = (file.appProperties?.linkedRefIds || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const { refs, matchedMission, resolvedArtistName } = collectMatchedReferences({
        drawingKey,
        title,
        artistName: rawArtistName,
        dateIso,
        driveFileId: file.id,
        missionId: file.appProperties?.missionId,
        driveLinkedRefIds,
      });

      const hasExplicitOrigin = Boolean(
        file.appProperties?.entryType || file.appProperties?.gameMode
      );
      const originKey: DrawingOriginKey = hasExplicitOrigin
        ? resolveDrawingOriginKey(file.appProperties?.entryType, file.appProperties?.gameMode)
        : matchedMission
          ? matchedMission.gameType
          : 'free_drawing';

      const category: 'carnage' | 'libre' =
        originKey === 'free_drawing' && !matchedMission ? 'libre' : 'carnage';

      const originLabel =
        category === 'libre'
          ? 'Dessin libre'
          : `Atelier Carnage · ${
              file.appProperties?.gameModeLabel ||
              GAME_ORIGIN_LABELS[originKey === 'free_drawing' ? 'classic' : originKey]
            }`;

      entries.push({
        id: `drive-${file.id}`,
        drawingKey,
        title,
        artistName: resolvedArtistName,
        artistColor: artistColorByName.get(normalizeWordKey(resolvedArtistName)),
        dateIso,
        category,
        originKey,
        originLabel,
        src: driveBlobUrls[file.id] || '',
        driveFileId: file.id,
        driveWebViewLink: file.webViewLink,
        missionId: bookLinks[drawingKey]?.missionId || file.appProperties?.missionId || matchedMission?.id,
        note: file.appProperties?.note || undefined,
        challenges: matchedMission?.challenges.map((c) => c.title),
        references: refs,
        source: 'drive',
      });
    }

    if (sortMode === 'custom' && bookLayout.customOrder.length > 0) {
      const rankMap = new Map<string, number>();
      bookLayout.customOrder.forEach((key, idx) => rankMap.set(key, idx));
      entries.sort((a, b) => {
        const ra = rankMap.get(a.drawingKey);
        const rb = rankMap.get(b.drawingKey);
        if (ra !== undefined && rb !== undefined) return ra - rb;
        if (ra !== undefined) return 1; // New drawings not yet ordered appear first
        if (rb !== undefined) return -1;
        const ta = new Date(a.dateIso).getTime() || 0;
        const tb = new Date(b.dateIso).getTime() || 0;
        return tb - ta;
      });
    } else {
      entries.sort((a, b) => {
        const ta = new Date(a.dateIso).getTime() || 0;
        const tb = new Date(b.dateIso).getTime() || 0;
        return sortMode === 'oldest' ? ta - tb : tb - ta;
      });
    }

    return entries;
  }, [
    archives,
    acceptedMissions,
    artists,
    driveFiles,
    driveRefFiles,
    driveBlobUrls,
    bookLinks,
    sortMode,
    bookLayout.customOrder,
  ]);

  // Available artist tabs (family profiles + any extra Drive subfolder artists)
  const availableArtists = useMemo(() => {
    const map = new Map<string, { key: string; name: string; count: number; color?: ArtistColorKey }>();
    for (const a of artists) {
      const key = normalizeWordKey(a.name);
      map.set(key, { key, name: a.name, count: 0, color: a.color });
    }
    for (const entry of allEntries) {
      const key = normalizeWordKey(entry.artistName);
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, { key, name: entry.artistName, count: 1, color: entry.artistColor });
      }
    }
    return Array.from(map.values()).filter((item) => item.count > 0 || artists.some((a) => normalizeWordKey(a.name) === item.key));
  }, [artists, allEntries]);

  // Filtered entries
  const filteredEntries = useMemo(() => {
    return allEntries.filter((entry) => {
      if (typeFilter !== 'all' && entry.category !== typeFilter) return false;
      if (artistFilter !== 'all' && normalizeWordKey(entry.artistName) !== artistFilter) {
        return false;
      }
      if (onlyWithRefs && entry.references.length === 0) return false;
      return true;
    });
  }, [allEntries, typeFilter, artistFilter, onlyWithRefs]);

  const counts = useMemo(() => {
    const byArtist =
      artistFilter === 'all'
        ? allEntries
        : allEntries.filter((e) => normalizeWordKey(e.artistName) === artistFilter);
    return {
      total: byArtist.length,
      carnage: byArtist.filter((e) => e.category === 'carnage').length,
      libre: byArtist.filter((e) => e.category === 'libre').length,
      withRefs: byArtist.filter((e) => e.references.length > 0).length,
    };
  }, [allEntries, artistFilter]);

  const spreads = useMemo(
    () =>
      buildBookSpreads(
        filteredEntries,
        densityMode,
        bookLinks,
        bookLayout.pageBreakBeforeKeys
      ),
    [filteredEntries, densityMode, bookLinks, bookLayout.pageBreakBeforeKeys]
  );

  const entryOrderIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    filteredEntries.forEach((e, idx) => map.set(e.drawingKey, idx));
    return map;
  }, [filteredEntries]);

  // Clamp spread index cleanly when filters change
  useEffect(() => {
    setSpreadIndex((prev) => Math.min(prev, Math.max(0, spreads.length - 1)));
  }, [spreads.length]);

  const currentSpread = spreads[spreadIndex] ?? spreads[0];
  const canGoPrev = spreadIndex > 0;
  const canGoNext = spreadIndex < spreads.length - 1;

  // Stable key identifying the active open double-page spread for cloud-synced Page Studio customization
  const activeSpreadKey = useMemo(() => {
    if (!currentSpread || currentSpread.kind === 'cover') return '';
    if (currentSpread.kind === 'feature_with_refs') return currentSpread.entry.drawingKey;
    return (
      currentSpread.leftEntries[0]?.drawingKey ??
      currentSpread.rightEntries[0]?.drawingKey ??
      ''
    );
  }, [currentSpread]);

  const activeSpreadStyle: BookSpreadCustomization = useMemo(() => {
    if (!activeSpreadKey) return {};
    return bookLayout.spreadStyles?.[activeSpreadKey] ?? {};
  }, [activeSpreadKey, bookLayout.spreadStyles]);

  // Clear per-spread undo/redo history when switching spreads
  useEffect(() => {
    setSpreadUndoStack([]);
    setSpreadRedoStack([]);
    setHasCanvasSelection(false);
  }, [activeSpreadKey]);

  const applySpreadStyleDirect = useCallback(
    (nextStyle: BookSpreadCustomization) => {
      if (!activeSpreadKey) return;
      onUpdateBookLayout({
        spreadStyles: {
          ...(bookLayout.spreadStyles ?? {}),
          [activeSpreadKey]: nextStyle,
        },
      });
    },
    [activeSpreadKey, bookLayout.spreadStyles, onUpdateBookLayout]
  );

  const handleUpdateActiveSpreadStyle = useCallback(
    (nextStyle: BookSpreadCustomization) => {
      if (!activeSpreadKey) return;
      const snapshot: BookSpreadCustomization = JSON.parse(
        JSON.stringify(activeSpreadStyle ?? {})
      );
      setSpreadUndoStack((prev) => [...prev.slice(-24), snapshot]);
      setSpreadRedoStack([]);
      applySpreadStyleDirect(nextStyle);
    },
    [activeSpreadKey, activeSpreadStyle, applySpreadStyleDirect]
  );

  const handleUndoSpread = useCallback(() => {
    if (spreadUndoStack.length === 0) return;
    const previous = spreadUndoStack[spreadUndoStack.length - 1];
    const currentSnapshot: BookSpreadCustomization = JSON.parse(
      JSON.stringify(activeSpreadStyle ?? {})
    );
    setSpreadUndoStack((prev) => prev.slice(0, -1));
    setSpreadRedoStack((prev) => [...prev.slice(-24), currentSnapshot]);
    applySpreadStyleDirect(previous);
  }, [spreadUndoStack, activeSpreadStyle, applySpreadStyleDirect]);

  const handleRedoSpread = useCallback(() => {
    if (spreadRedoStack.length === 0) return;
    const next = spreadRedoStack[spreadRedoStack.length - 1];
    const currentSnapshot: BookSpreadCustomization = JSON.parse(
      JSON.stringify(activeSpreadStyle ?? {})
    );
    setSpreadRedoStack((prev) => prev.slice(0, -1));
    setSpreadUndoStack((prev) => [...prev.slice(-24), currentSnapshot]);
    applySpreadStyleDirect(next);
  }, [spreadRedoStack, activeSpreadStyle, applySpreadStyleDirect]);

  const handleResetActiveFreeFrames = useCallback(() => {
    if (!activeSpreadKey) return;
    const { drawingFrames: _discarded, ...rest } = activeSpreadStyle;
    void _discarded;
    handleUpdateActiveSpreadStyle(rest);
  }, [activeSpreadKey, activeSpreadStyle, handleUpdateActiveSpreadStyle]);

  const activateFreePlacementFor = useCallback(
    (drawingKey: string) => {
      if (!activeSpreadKey) return;
      setBookMode('edit');
      handleUpdateActiveSpreadStyle({
        ...activeSpreadStyle,
        layout: 'free_collage',
      });
      setPreselectedCollageKey(drawingKey);
    },
    [activeSpreadKey, activeSpreadStyle, handleUpdateActiveSpreadStyle]
  );

  const enterReadMode = useCallback(() => {
    setBookMode('read');
    setPageStudioOpen(false);
    setPreselectedCollageKey(null);
    setHasCanvasSelection(false);
  }, []);

  useEffect(() => {
    return () => {
      if (flipTimerRef.current !== null) {
        window.clearTimeout(flipTimerRef.current);
      }
    };
  }, []);

  // Close Page Studio automatically if navigating back to the cover
  useEffect(() => {
    if (currentSpread?.kind === 'cover' && pageStudioOpen) {
      setPageStudioOpen(false);
    }
  }, [currentSpread?.kind, pageStudioOpen]);

  const goToSpread = useCallback(
    (targetIndex: number) => {
      const clamped = Math.max(0, Math.min(spreads.length - 1, targetIndex));
      if (clamped === spreadIndex) return;
      const dir: 'next' | 'prev' = clamped > spreadIndex ? 'next' : 'prev';
      setTurnDirection(dir);
      setIsFlipping(dir);
      setTurnAnimNonce((n) => n + 1);
      setSpreadIndex(clamped);
      if (flipTimerRef.current !== null) {
        window.clearTimeout(flipTimerRef.current);
      }
      flipTimerRef.current = window.setTimeout(() => {
        setIsFlipping(null);
        flipTimerRef.current = null;
      }, 650);
    },
    [spreadIndex, spreads.length]
  );

  const handleNextSpread = useCallback(() => {
    if (canGoNext) goToSpread(spreadIndex + 1);
  }, [canGoNext, goToSpread, spreadIndex]);

  const handlePrevSpread = useCallback(() => {
    if (canGoPrev) goToSpread(spreadIndex - 1);
  }, [canGoPrev, goToSpread, spreadIndex]);

  const enterEditMode = useCallback(() => {
    setBookMode('edit');
    if (spreadIndex === 0 && spreads.length > 1) {
      goToSpread(1);
    }
  }, [spreadIndex, spreads.length, goToSpread]);

  // Keyboard navigation (← / → / Esc / F) + Edit Mode Undo/Redo (Ctrl+Z / Ctrl+Y)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (zoomSlideIndex !== null) return;

      if (isEditMode && (e.ctrlKey || e.metaKey)) {
        const lower = e.key.toLowerCase();
        if (lower === 'z' && !e.shiftKey) {
          e.preventDefault();
          handleUndoSpread();
          return;
        }
        if ((lower === 'z' && e.shiftKey) || lower === 'y') {
          e.preventDefault();
          handleRedoSpread();
          return;
        }
      }

      if (e.key === 'Escape') {
        if (isFullscreen) {
          setIsFullscreen(false);
        }
        return;
      }

      // Let arrow keys nudge the selected drawing instead of flipping pages
      if (isEditMode && hasCanvasSelection) {
        return;
      }

      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        handleNextSpread();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        handlePrevSpread();
      } else if (e.key === 'Home') {
        e.preventDefault();
        goToSpread(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        goToSpread(spreads.length - 1);
      } else if (e.key.toLowerCase() === 'f') {
        setIsFullscreen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleNextSpread,
    handlePrevSpread,
    goToSpread,
    spreads.length,
    isFullscreen,
    zoomSlideIndex,
    isEditMode,
    hasCanvasSelection,
    handleUndoSpread,
    handleRedoSpread,
  ]);

  // Touch swipe handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      if (dx < 0) handleNextSpread();
      else handlePrevSpread();
    }
  };

  const activeArtistDisplay =
    artistFilter === 'all'
      ? 'Toute la famille'
      : availableArtists.find((a) => a.key === artistFilter)?.name ?? 'Artiste';

  const bookHeadline =
    artistFilter === 'all' ? 'Le Book Familial' : `Mon Book · ${activeArtistDisplay}`;

  const filterSubtitle =
    typeFilter === 'carnage'
      ? 'Sélection Atelier Carnage'
      : typeFilter === 'libre'
        ? 'Sélection Dessins libres'
        : 'Atelier Carnage & Dessins libres';

  // Flat image-by-image slide list (every drawing followed by its references) for the Zoom Modal
  const zoomSlides = useMemo<BookZoomSlide[]>(() => {
    const slides: BookZoomSlide[] = [];
    for (const entry of filteredEntries) {
      if (entry.src) {
        slides.push({
          id: `slide-entry-${entry.id}`,
          src: entry.src,
          title: entry.title,
          subtitle: `${entry.artistName} · ${formatShortDateFr(entry.dateIso)} · ${entry.originLabel}`,
          note: entry.note,
          challenges: entry.challenges,
          externalUrl: entry.driveWebViewLink,
        });
      }
      for (const ref of entry.references) {
        if (!ref.src && !ref.externalUrl) continue;
        slides.push({
          id: `slide-ref-${entry.id}-${ref.id}`,
          src: ref.src,
          title: ref.label || 'Image de référence',
          subtitle: `Référence pour « ${entry.title} »`,
          externalUrl: ref.externalUrl,
          isReference: true,
        });
      }
    }
    return slides;
  }, [filteredEntries]);

  const openEntryZoom = (entry: BookEntry) => {
    const idx = zoomSlides.findIndex((s) => s.id === `slide-entry-${entry.id}`);
    if (idx >= 0) {
      setZoomSlideIndex(idx);
    } else if (zoomSlides.length > 0) {
      setZoomSlideIndex(0);
    }
  };

  const openRefZoom = (ref: BookRefItem, entryId: string) => {
    const idx = zoomSlides.findIndex((s) => s.id === `slide-ref-${entryId}-${ref.id}`);
    if (idx >= 0) {
      setZoomSlideIndex(idx);
    }
  };

  const editingEntry = useMemo(
    () => (editingEntryKey ? allEntries.find((e) => e.drawingKey === editingEntryKey) ?? null : null),
    [editingEntryKey, allEntries]
  );

  const openLinkEditor = (entry: BookEntry, initialTab: DrawingStudioTab = 'crop') => {
    setEditingEntryKey(entry.drawingKey);
    setEditorInitialTab(initialTab);
    setLinkModalFeedback(null);
  };

  const handleQuickMoveEntry = (drawingKey: string, delta: -1 | 1) => {
    const baseKeys = allEntries.map((e) => e.drawingKey);
    const visibleKeys = filteredEntries.map((e) => e.drawingKey);
    const visIdx = visibleKeys.indexOf(drawingKey);
    const targetVisIdx = visIdx + delta;
    if (visIdx < 0 || targetVisIdx < 0 || targetVisIdx >= visibleKeys.length) return;

    const swapTargetKey = visibleKeys[targetVisIdx];
    const nextOrder = [...baseKeys];
    const fromFullIdx = nextOrder.indexOf(drawingKey);
    const toFullIdx = nextOrder.indexOf(swapTargetKey);
    if (fromFullIdx < 0 || toFullIdx < 0) return;

    [nextOrder[fromFullIdx], nextOrder[toFullIdx]] = [
      nextOrder[toFullIdx],
      nextOrder[fromFullIdx],
    ];
    onUpdateBookLayout({
      sortMode: 'custom',
      customOrder: nextOrder,
    });
  };

  const handleSaveOrganizedOrder = (nextFilteredKeys: string[], nextPageBreaks: string[]) => {
    const filteredSet = new Set(nextFilteredKeys);
    const currentAllKeys = allEntries.map((e) => e.drawingKey);
    // Preserve relative placement of any entries hidden by active filters while applying exact new order for visible entries
    const mergedOrder: string[] = [];
    let visibleCursor = 0;
    for (const k of currentAllKeys) {
      if (filteredSet.has(k)) {
        if (visibleCursor < nextFilteredKeys.length) {
          mergedOrder.push(nextFilteredKeys[visibleCursor]);
          visibleCursor += 1;
        }
      } else {
        mergedOrder.push(k);
      }
    }
    while (visibleCursor < nextFilteredKeys.length) {
      mergedOrder.push(nextFilteredKeys[visibleCursor]);
      visibleCursor += 1;
    }

    onUpdateBookLayout({
      sortMode: 'custom',
      customOrder: mergedOrder,
      pageBreakBeforeKeys: nextPageBreaks,
    });
  };

  const handleRandomizeCollage = () => {
    const keys = filteredEntries.map((e) => e.drawingKey);
    if (keys.length === 0) return;
    onUpdateBookLayout({ bookStyle: 'collage' });
    onBatchUpdateBookLinks(generateRandomCollagePatch(keys));
  };

  const handleStraightenAll = () => {
    const keys = filteredEntries.map((e) => e.drawingKey);
    if (keys.length === 0) return;
    onBatchUpdateBookLinks(generateStraightenPatch(keys));
  };

  const handleToggleForceOwnSpread = (drawingKey: string) => {
    const current = Boolean(bookLinks[drawingKey]?.forceOwnSpread);
    onUpdateBookLink(drawingKey, { forceOwnSpread: !current });
  };

  const handleUploadNewRefForEntry = async (
    file: File,
    targetArtist: string,
    targetMissionId: string,
    onAddedId: (fileId: string) => void
  ) => {
    if (!file || !editingEntry || !driveToken) return;
    setIsUploadingNewRef(true);
    setLinkModalFeedback(null);
    try {
      const dataUrl = await compressImageFile(file, 900);
      const label = file.name.replace(/\.[^/.]+$/, '').slice(0, 40) || 'Modèle';
      const uploaded = await uploadSingleReferenceImageToDrive(driveToken, {
        artistName: targetArtist || editingEntry.artistName || 'Famille',
        missionTitle: editingEntry.title,
        missionId: targetMissionId || undefined,
        label,
        dataUrl,
      });

      const newRefFile: DriveDrawingFile = {
        id: uploaded.fileId,
        name: uploaded.fileName,
        mimeType: 'image/jpeg',
        createdTime: new Date().toISOString(),
        childFolderName: uploaded.artistFolderName,
        appProperties: {
          artistName: uploaded.artistFolderName,
          title: editingEntry.title,
          entryType: 'mission_reference',
          ...(targetMissionId ? { missionId: targetMissionId } : {}),
        },
      };
      setDriveRefFiles((prev) => [newRefFile, ...prev]);
      blobUrlsRef.current[uploaded.fileId] = dataUrl;
      setDriveBlobUrls({ ...blobUrlsRef.current });
      onAddedId(uploaded.fileId);
      setLinkModalFeedback(`Référence ajoutée dans « dessins/${uploaded.artistFolderName}/réf » !`);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        onDriveAuthExpired();
      }
      setLinkModalFeedback('Impossible d’importer cette image de référence sur Drive.');
    } finally {
      setIsUploadingNewRef(false);
    }
  };

  const handleDetachReference = (entry: BookEntry, ref: BookRefItem) => {
    const existing = bookLinks[entry.drawingKey];
    const remainingDriveIds = entry.references
      .filter((r) => r.id !== ref.id && r.driveFileId)
      .map((r) => r.driveFileId as string);
    const nextHidden = Array.from(
      new Set([
        ...(existing?.hiddenRefIds ?? []),
        ref.id,
        ...(ref.driveFileId ? [`drive:${ref.driveFileId}`] : []),
      ])
    );

    onUpdateBookLink(entry.drawingKey, {
      refsManualOverride: true,
      refDriveFileIds: remainingDriveIds,
      hiddenRefIds: nextHidden,
    });

    if (driveToken && entry.driveFileId) {
      void updateDriveDrawingMetadata(driveToken, entry.driveFileId, {
        linkedRefIds: remainingDriveIds,
      }).catch(() => {});
    }
  };

  const handleSaveEntryStudio = async (payload: DrawingStudioSavePayload) => {
    if (!editingEntry) return;
    setIsSavingLink(true);
    setLinkModalFeedback(null);
    try {
      const cleanArtist = payload.artistName.trim() || editingEntry.artistName;
      const existingHidden = bookLinks[editingEntry.drawingKey]?.hiddenRefIds ?? [];
      const reselectedDriveKeys = new Set(payload.refDriveFileIds.map((id) => `drive:${id}`));
      const cleanedHidden = existingHidden.filter(
        (hid) =>
          !reselectedDriveKeys.has(hid) &&
          !payload.refDriveFileIds.some((id) => hid === `drive-ref-${id}`)
      );

      onUpdateBookLink(editingEntry.drawingKey, {
        ...payload.linkPatch,
        artistName: cleanArtist,
        missionId: payload.missionId || undefined,
        refDriveFileIds: payload.refDriveFileIds,
        refsManualOverride: true,
        hiddenRefIds: cleanedHidden,
      });

      if (driveToken && editingEntry.driveFileId) {
        try {
          await updateDriveDrawingMetadata(driveToken, editingEntry.driveFileId, {
            artistName: cleanArtist,
            missionId: payload.missionId || '',
            linkedRefIds: payload.refDriveFileIds,
          });
          setDriveFiles((prev) =>
            prev.map((f) =>
              f.id === editingEntry.driveFileId
                ? {
                    ...f,
                    appProperties: {
                      ...(f.appProperties ?? {}),
                      artistName: cleanArtist,
                      missionId: payload.missionId || undefined,
                      linkedRefIds: payload.refDriveFileIds.join(',').slice(0, 100),
                    },
                  }
                : f
            )
          );
        } catch (err) {
          if (err instanceof DriveAuthError) {
            onDriveAuthExpired();
          } else {
            console.warn('[Drive] PATCH drawing metadata failed (still saved in Firestore):', err);
          }
        }
      }
      if (payload.enableFreePlacement) {
        activateFreePlacementFor(editingEntry.drawingKey);
      }
      setEditingEntryKey(null);
    } finally {
      setIsSavingLink(false);
    }
  };

  // Renders a pinned studio reference card around a drawing (with 1-click detach button)
  const renderReferencePin = (ref: BookRefItem, idx: number, entry: BookEntry) => {
    const rotation =
      bookStyle === 'collage' ? TAPE_ROTATIONS[idx % TAPE_ROTATIONS.length] : 'rotate-0';
    const tapeColorClass =
      bookStyle === 'collage'
        ? REF_TAPE_CLASSES[idx % REF_TAPE_CLASSES.length]
        : 'book-tape-scotch';
    return (
      <div
        key={ref.id}
        className={`group relative bg-white p-1.5 sm:p-2 rounded-sm border border-stone-200/95 shadow-[0_5px_14px_rgba(24,24,27,0.11)] hover:shadow-[0_12px_24px_rgba(24,24,27,0.18)] hover:scale-[1.03] hover:z-20 transition-all text-left ${rotation}`}
      >
        {/* Serrated masking/washi tape strip at top center */}
        <span
          aria-hidden="true"
          className={`absolute -top-2 left-1/2 -translate-x-1/2 w-12 h-3.5 book-tape-strip pointer-events-none ${tapeColorClass} ${
            idx % 2 === 0 ? '-rotate-2' : 'rotate-2'
          }`}
        />

        {/* Quick 1-click detach button (shown only in Edit Mode) */}
        {isEditMode && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleDetachReference(entry, ref);
            }}
            title="Retirer cette référence de ce dessin"
            aria-label={`Retirer la référence ${ref.label || idx + 1}`}
            className="absolute -top-2 -right-2 z-30 w-6 h-6 rounded-full bg-white hover:bg-rose-600 text-stone-500 hover:text-white border border-stone-300 hover:border-rose-600 shadow-sm flex items-center justify-center opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-all cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          type="button"
          onClick={() => openRefZoom(ref, entry.id)}
          className="w-full text-left cursor-pointer"
        >
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[2px] bg-stone-100 flex items-center justify-center">
            {ref.src ? (
              <>
                <img
                  src={ref.src}
                  alt={ref.label}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <span className="opacity-0 group-hover:opacity-100 transition-opacity absolute inset-0 bg-black/25 flex items-center justify-center">
                  <span className="w-8 h-8 rounded-full bg-white/95 text-stone-900 flex items-center justify-center shadow-md">
                    <ZoomIn className="w-4 h-4" />
                  </span>
                </span>
              </>
            ) : (
              <div className="p-2 text-center space-y-1">
                <Pin className="w-4 h-4 text-stone-400 mx-auto" />
                <span className="text-[10px] font-medium text-stone-500 line-clamp-2 block">
                  {ref.label || 'Lien modèle'}
                </span>
              </div>
            )}
          </div>
          <div className="pt-1.5 flex items-center justify-between gap-1">
            <span className="text-[11px] font-medium text-stone-700 truncate">
              {ref.label || `Réf #${idx + 1}`}
            </span>
            {ref.externalUrl && (
              <ExternalLink className="w-3 h-3 text-stone-400 shrink-0 group-hover:text-blue-700" />
            )}
          </div>
        </button>
      </div>
    );
  };

  // Renders a single drawing plate with zoom/crop, frames, tape/pins, character nameplate, stylized font & stickers
  const renderDrawingPlate = (
    entry: BookEntry,
    compact: boolean,
    options?: { darkPaper?: boolean; extraOffsetClass?: string; forceStraight?: boolean }
  ) => {
    const darkPaper = Boolean(options?.darkPaper);
    const swatch = entry.artistColor ? ARTIST_COLOR_STYLES[entry.artistColor].swatch : 'bg-zinc-800';
    const orderIdx = entryOrderIndexMap.get(entry.drawingKey) ?? 0;
    const canMoveEarlier = orderIdx > 0;
    const canMoveLater = orderIdx < filteredEntries.length - 1;
    const effective = resolveEffectiveCollageStyle(
      entry.drawingKey,
      orderIdx,
      bookLinks[entry.drawingKey],
      bookStyle
    );

    const isPolaroid = effective.frameStyle === 'polaroid';
    const showPhotoCorners = effective.frameStyle === 'photo_corners';
    const frameShellClass = getFrameWrapperClasses(effective.frameStyle, compact);
    const displayTitle = effective.customTitle.trim() || entry.title;
    const displayCaption = effective.captionText.trim() || entry.note;
    const titleFontClass = getFontClass(effective.titleFont);
    const appliedTilt = options?.forceStraight ? 0 : effective.tiltDeg;

    return (
      <figure
        key={entry.id}
        className={`flex flex-col ${compact ? 'gap-2.5 px-1.5 pt-2' : 'gap-3.5 h-full justify-center px-2 pt-3'} ${options?.extraOffsetClass ?? ''}`}
      >
        <div
          className="relative transition-transform duration-300 ease-out hover:z-20"
          style={{
            transform: appliedTilt !== 0 ? `rotate(${appliedTilt}deg)` : undefined,
          }}
        >
          {/* Masking / Washi Tape / Pushpin / Paperclip Overlay */}
          <BookTapeOverlay tapeStyle={effective.tapeStyle} compact={compact} />

          {/* Optional handwritten sticker tag */}
          <BookStickerTag label={effective.pinnedSticker} />

          {/* Optional illustrated SVG corner sticker */}
          {effective.stickerId && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-5 -right-4 z-30 rotate-12"
            >
              <BookStickerGraphic stickerId={effective.stickerId} size={compact ? 48 : 58} />
            </span>
          )}

          <button
            type="button"
            onClick={() => openEntryZoom(entry)}
            className={`group relative w-full ${frameShellClass} hover:shadow-[0_14px_28px_rgba(24,24,27,0.18)] transition-all overflow-hidden flex flex-col items-center justify-center cursor-pointer`}
          >
            {/* Subtle charcoal studio photo-corners */}
            {showPhotoCorners && (
              <>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1.5 left-1.5 w-3 h-3 border-t-2 border-l-2 border-stone-400/70"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1.5 right-1.5 w-3 h-3 border-t-2 border-r-2 border-stone-400/70"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-1.5 left-1.5 w-3 h-3 border-b-2 border-l-2 border-stone-400/70"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-1.5 right-1.5 w-3 h-3 border-b-2 border-r-2 border-stone-400/70"
                />
              </>
            )}

            <div
              className={`relative w-full flex items-center justify-center overflow-hidden ${getAspectRatioClass(
                effective.aspectRatio
              )} ${compact ? 'max-h-[250px]' : 'max-h-[450px]'} ${
                isPolaroid || effective.imageFit === 'cover' ? 'bg-stone-100/80' : ''
              }`}
            >
              {entry.src ? (
                <>
                  <CroppedDrawingImage
                    src={entry.src}
                    alt={displayTitle}
                    styleConfig={effective}
                    fillHeight={effective.aspectRatio !== 'free'}
                  />
                  {/* Character nameplate badge */}
                  {effective.characterName && (
                    <span
                      className={`pointer-events-none absolute bottom-2 left-2 z-20 max-w-[78%] truncate px-2.5 py-0.5 bg-stone-950/90 text-amber-300 border border-amber-300/40 rounded-xs text-xs sm:text-sm shadow-md ${titleFontClass}`}
                    >
                      {effective.characterName}
                    </span>
                  )}
                  <span className="opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-2 right-2 z-20 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-950/85 text-white text-[11px] font-semibold shadow-md">
                    <ZoomIn className="w-3.5 h-3.5" />
                    <span>Zoomer</span>
                  </span>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 text-stone-400 py-8">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span className="text-xs">Chargement du dessin…</span>
                </div>
              )}
            </div>

            {isPolaroid && (
              <div className="w-full pt-2.5 px-1 flex items-baseline justify-between gap-2 text-left">
                <span className={`${titleFontClass} text-xs sm:text-sm text-stone-800 truncate`}>
                  {displayTitle}
                </span>
                <span className="font-mono text-[10px] text-stone-400 shrink-0 tabular-nums">
                  {entry.artistName}
                </span>
              </div>
            )}
          </button>
        </div>

        <figcaption className="px-1 pt-1 space-y-0.5">
          <div className="flex items-baseline justify-between gap-2">
            <h3
              className={`${titleFontClass} truncate ${
                darkPaper ? 'text-stone-100' : 'text-stone-900'
              } ${compact ? 'text-sm sm:text-base' : 'text-lg sm:text-2xl'}`}
            >
              {displayTitle}
            </h3>
            <span
              className={`text-[11px] font-mono whitespace-nowrap shrink-0 tabular-nums ${
                darkPaper ? 'text-stone-400' : 'text-stone-500'
              }`}
            >
              {formatShortDateFr(entry.dateIso)}
            </span>
          </div>

          <div
            className={`flex flex-wrap items-center justify-between gap-1.5 text-xs ${
              darkPaper ? 'text-stone-400' : 'text-stone-500'
            }`}
          >
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span
                className={`inline-flex items-center gap-1.5 font-semibold ${
                  darkPaper ? 'text-stone-200' : 'text-stone-700'
                }`}
              >
                <span className={`w-2 h-2 rounded-xs ${swatch}`} aria-hidden="true" />
                {entry.artistName}
              </span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  entry.category === 'carnage'
                    ? darkPaper
                      ? 'text-sky-300 font-medium'
                      : 'text-blue-700 font-medium'
                    : darkPaper
                      ? 'text-emerald-300 font-medium'
                      : 'text-emerald-700 font-medium'
                }
              >
                {entry.originLabel}
              </span>
            </div>

            {isEditMode && (
              <div className="flex items-center gap-1">
                {filteredEntries.length > 1 && (
                  <div
                    className={`inline-flex items-center rounded-md border overflow-hidden mr-0.5 ${
                      darkPaper
                        ? 'border-stone-700 bg-stone-800/80'
                        : 'border-stone-200/90 bg-white/70'
                    }`}
                  >
                    <button
                      type="button"
                      disabled={!canMoveEarlier}
                      onClick={() => handleQuickMoveEntry(entry.drawingKey, -1)}
                      title="Avancer ce dessin dans le book"
                      className={`p-1 disabled:opacity-30 transition-colors cursor-pointer disabled:cursor-default ${
                        darkPaper
                          ? 'text-stone-300 hover:text-white hover:bg-stone-700'
                          : 'text-stone-500 hover:text-stone-950 hover:bg-stone-100'
                      }`}
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={!canMoveLater}
                      onClick={() => handleQuickMoveEntry(entry.drawingKey, 1)}
                      title="Reculer ce dessin dans le book"
                      className={`p-1 disabled:opacity-30 transition-colors cursor-pointer disabled:cursor-default ${
                        darkPaper
                          ? 'text-stone-300 hover:text-white hover:bg-stone-700'
                          : 'text-stone-500 hover:text-stone-950 hover:bg-stone-100'
                      }`}
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => openLinkEditor(entry, 'crop')}
                  title="Cadrage personnalisé Haut / Droite / Bas / Gauche et zoom"
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                    darkPaper
                      ? 'text-emerald-300 hover:bg-stone-800'
                      : 'text-emerald-800 hover:bg-emerald-100/80'
                  }`}
                >
                  <Crop className="w-3 h-3" />
                  <span>Recadrer</span>
                </button>

                <button
                  type="button"
                  onClick={() => activateFreePlacementFor(entry.drawingKey)}
                  title="Placer, déplacer et redimensionner librement ce dessin sur la feuille A4"
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                    darkPaper
                      ? 'text-sky-300 hover:bg-stone-800'
                      : 'text-blue-700 hover:bg-blue-100/80'
                  }`}
                >
                  <Move className="w-3 h-3" />
                  <span>Placer</span>
                </button>

                <button
                  type="button"
                  onClick={() => openLinkEditor(entry, 'collage')}
                  title="Scotch, cadre, police, personnage & stickers"
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                    darkPaper
                      ? 'text-amber-300 hover:bg-stone-800'
                      : 'text-amber-900 hover:bg-amber-100/80'
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Style</span>
                </button>

                <button
                  type="button"
                  onClick={() => openLinkEditor(entry, 'links')}
                  title="Associer un artiste, une mission ou des images de référence"
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                    darkPaper
                      ? 'text-stone-300 hover:text-sky-300 hover:bg-stone-800'
                      : 'text-stone-600 hover:text-blue-700 hover:bg-stone-200/70'
                  }`}
                >
                  <Link2 className="w-3 h-3" />
                  <span>Réfs</span>
                </button>
              </div>
            )}
          </div>

          {displayCaption && (
            <p
              className={`text-xs italic pt-0.5 line-clamp-2 ${
                darkPaper ? 'text-stone-300' : 'text-stone-600'
              }`}
            >
              « {displayCaption} »
            </p>
          )}
        </figcaption>
      </figure>
    );
  };

  // Renders the active book spread inside the physical sketchbook frame
  const renderBookCanvas = () => {
    if (filteredEntries.length === 0) {
      return (
        <div className="sketchbook-paper rounded-2xl border border-stone-300/90 shadow-lg p-8 sm:p-14 text-center space-y-5 max-w-3xl mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-stone-200/80 text-stone-700 flex items-center justify-center mx-auto">
            <BookOpen className="w-7 h-7" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="font-display font-extrabold text-2xl text-stone-900">
              {allEntries.length === 0
                ? 'Votre cahier de dessin est prêt à s’ouvrir'
                : 'Aucun dessin dans ce filtre'}
            </h2>
            <p className="text-sm text-stone-600 leading-relaxed">
              {allEntries.length === 0
                ? driveToken
                  ? 'Ajoutez un dessin ou terminez une mission pour remplir votre book illustré.'
                  : 'Connectez Google Drive pour feuilleter les dessins déjà rangés dans « dessins », ou ajoutez un dessin maintenant.'
                : `Aucun dessin trouvé pour « ${activeArtistDisplay} » (${filterSubtitle.toLowerCase()}).`}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {allEntries.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setTypeFilter('all');
                  setArtistFilter('all');
                  setOnlyWithRefs(false);
                }}
                className="px-4 py-2.5 min-h-[44px] rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Voir tous les dessins ({allEntries.length})
              </button>
            )}
            {!driveToken && (
              <GoogleSignInButton
                onClick={onGoogleLogin}
                disabled={isLoggingIn}
                label={isLoggingIn ? 'Connexion...' : 'Charger depuis Google Drive'}
              />
            )}
            <button
              type="button"
              onClick={onQuickSaveDrawing}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <ImagePlus className="w-4 h-4" />
              <span>Ajouter un dessin</span>
            </button>
          </div>
        </div>
      );
    }

    // COVER SPREAD (Page 0) — Authentic Matte Charcoal Landscape Spiral Hardcover Sketchbook
    if (currentSpread.kind === 'cover') {
      const previewArtworks = filteredEntries.slice(0, 3);
      return (
        <div
          key={`spread-cover-${turnAnimNonce}`}
          className={`relative mx-auto w-full max-w-4xl px-4 sm:px-8 py-4 sm:py-6 rounded-3xl sketchbook-desk border border-stone-300/70 ${
            turnDirection === 'prev'
              ? 'animate-book-prev'
              : turnDirection === 'next'
                ? 'animate-book-next'
                : ''
          }`}
        >
          <div className="relative pl-3 sm:pl-4">
            {/* Realistic Metallic Silver Double-Loop Twin-Wire Spiral Binding */}
            <TwinWireCoverSpiral />

            <div
              onClick={handleNextSpread}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleNextSpread();
                }
              }}
              aria-label="Ouvrir le carnet à spirale et tourner la première page"
              className="group relative sketchbook-cover-matte rounded-r-xl rounded-l-sm border border-stone-700/80 text-stone-50 shadow-[0_26px_55px_-14px_rgba(24,24,27,0.52),0_4px_12px_rgba(0,0,0,0.28)] cursor-pointer transition-transform duration-200 hover:-translate-y-0.5 overflow-hidden"
            >
              {/* Crisp stacked drawing-paper block edge peeking on the right */}
              <div
                aria-hidden="true"
                className="absolute inset-y-2.5 right-0 w-2.5 sketchbook-page-stack-right border-l border-stone-400/50 shadow-inner"
              />

              {/* Subtle embossed blind-deboss frame border on the charcoal hardcover */}
              <div className="relative pl-10 sm:pl-14 pr-7 sm:pr-10 py-8 sm:py-11 flex flex-col justify-between gap-8 min-h-[430px] sm:min-h-[490px]">
                {/* Top Left: Title & Quiet Editorial Metadata */}
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
                  <div className="space-y-2.5 max-w-md">
                    <p className="text-xs font-medium text-stone-400 tracking-wide">
                      Carnet à spirale · {filterSubtitle}
                    </p>
                    <h2 className="font-display font-extrabold text-3xl sm:text-5xl tracking-tight text-stone-50 leading-[1.06]">
                      {bookHeadline}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-stone-300/90 pt-1 tabular-nums">
                      <span>
                        {filteredEntries.length} dessin{filteredEntries.length > 1 ? 's' : ''}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {spreads.length - 1} double{spreads.length - 1 > 1 ? 's' : ''} page
                        {spreads.length - 1 > 1 ? 's' : ''}
                      </span>
                      {filteredEntries.filter((e) => e.references.length > 0).length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            {filteredEntries.filter((e) => e.references.length > 0).length} avec
                            références
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Mounted Atelier Paper Previews pinned onto the dark hardcover */}
                  <div className="grid grid-cols-3 gap-2.5 sm:gap-3 w-full md:w-auto md:min-w-[300px] lg:min-w-[340px] pt-1">
                    {previewArtworks.map((art, idx) => (
                      <div
                        key={art.id}
                        className={`relative bg-[#faf8f2] rounded-sm p-1.5 shadow-[0_6px_14px_rgba(0,0,0,0.4)] transition-transform duration-300 group-hover:scale-[1.03] ${
                          bookStyle === 'collage'
                            ? idx === 0
                              ? '-rotate-3'
                              : idx === 2
                                ? 'rotate-3'
                                : '-rotate-1'
                            : idx === 0
                              ? '-rotate-2'
                              : idx === 2
                                ? 'rotate-2'
                                : 'rotate-0'
                        }`}
                      >
                        {bookStyle === 'collage' && (
                          <span
                            aria-hidden="true"
                            className={`pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 z-10 w-10 h-3 book-tape-strip ${
                              idx === 0
                                ? 'book-tape-scotch -rotate-2'
                                : idx === 1
                                  ? 'book-tape-kraft rotate-2'
                                  : 'book-tape-sage -rotate-1'
                            }`}
                          />
                        )}
                        <div className="aspect-[4/3] w-full overflow-hidden bg-white flex items-center justify-center">
                          {art.src ? (
                            <img
                              src={art.src}
                              alt={art.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Loader2 className="w-4 h-4 text-stone-400 animate-spin" />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bottom Row: Open CTA on left + Iconic French Fine-Art Sketchbook Sticker Label on Bottom-Right */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pt-2">
                  <div className="space-y-3">
                    <span className="inline-flex items-center gap-2.5 px-5 py-3 min-h-[46px] rounded-xl bg-[#c9df63] group-hover:bg-[#d7ea7c] text-stone-950 text-sm font-extrabold shadow-lg transition-colors">
                      <BookOpen className="w-4 h-4" />
                      <span>Ouvrir le carnet</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                    <p className="text-[11px] text-stone-400">
                      Cliquez sur la couverture ou utilisez ← / → pour feuilleter · Clic sur un
                      dessin pour zoomer
                    </p>
                  </div>

                  {/* Iconic French Fine-Art Studio Sticker Label (Monali / Canson inspired) */}
                  <div className="relative w-full sm:w-[215px] rounded-lg bg-[#f9f8f3] text-stone-900 shadow-[0_10px_24px_rgba(0,0,0,0.42)] overflow-hidden border border-stone-300/80 shrink-0">
                    {/* Decorative soft olive-lime studio brushstroke ribbon */}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 220 90"
                      className="pointer-events-none absolute bottom-0 inset-x-0 w-full h-24 opacity-85"
                      preserveAspectRatio="none"
                    >
                      <path
                        d="M0 32 Q 65 8, 125 36 T 220 26 L 220 52 Q 155 68, 95 44 T 0 58 Z"
                        fill="#c6df67"
                      />
                      <path
                        d="M0 64 Q 75 44, 145 68 T 220 58 L 220 90 L 0 90 Z"
                        fill="#d8eb8f"
                        opacity="0.7"
                      />
                    </svg>

                    <div className="relative z-10 p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-block px-2 py-0.5 bg-[#232325] text-[#d7ea7c] font-display font-extrabold text-[11px] tracking-tight rounded-xs">
                          Atelier Carnage
                        </span>
                        <span className="font-mono text-[10px] font-bold text-stone-500 tabular-nums">
                          A4 · 140g
                        </span>
                      </div>

                      <div className="space-y-0.5">
                        <p className="font-display font-extrabold text-xs tracking-wide text-stone-900 uppercase">
                          Carnet à dessin A4
                        </p>
                        <p className="text-[10px] font-medium text-stone-600 leading-snug">
                          Collage · BD · Manga · 210×297 mm
                        </p>
                      </div>

                      <div className="grid grid-cols-3 gap-1.5 pt-1 text-center font-mono text-[10px] tabular-nums">
                        <div className="bg-white/90 border border-stone-300/80 rounded px-1 py-1">
                          <span className="block font-bold text-stone-900">
                            {filteredEntries.length}
                          </span>
                          <span className="text-[9px] text-stone-500">œuvres</span>
                        </div>
                        <div className="bg-white/90 border border-stone-300/80 rounded px-1 py-1">
                          <span className="block font-bold text-stone-900">
                            {(spreads.length - 1) * 2}
                          </span>
                          <span className="text-[9px] text-stone-500">pages</span>
                        </div>
                        <div className="bg-white/90 border border-stone-300/80 rounded px-1 py-1">
                          <span className="block font-bold text-stone-900">A4</span>
                          <span className="text-[9px] text-stone-500">21×29,7</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // OPEN DOUBLE-PAGE SPIRAL A4 BOOK SPREAD (2 × A4 = 420×297 mm proportions)
    const darkPaper = activeSpreadStyle.paper === 'charcoal';
    const paperTextureClass = getPaperThemeClass(activeSpreadStyle.paper);
    const spreadLayout = activeSpreadStyle.layout ?? 'auto';
    const isFreeCollage = spreadLayout === 'free_collage';
    const showFreeCollageCanvas =
      isFreeCollage ||
      (isEditMode && currentSpread.kind === 'gallery_spread' && spreadLayout === 'auto');
    const spreadEntriesFlat =
      currentSpread.kind === 'gallery_spread'
        ? [...currentSpread.leftEntries, ...currentSpread.rightEntries]
        : [currentSpread.entry];
    const freeCollageItems: FreeCollageEntryItem[] = spreadEntriesFlat.map((entry) => ({
      key: entry.drawingKey,
      title: entry.title,
      artistName: entry.artistName,
      dateLabel: formatShortDateFr(entry.dateIso),
      src: entry.src,
      index: entryOrderIndexMap.get(entry.drawingKey) ?? 0,
    }));
    const isMultiDrawingSpread =
      currentSpread.kind === 'gallery_spread' && spreadEntriesFlat.length >= 2;
    const spreadDecorCount =
      (activeSpreadStyle.notes?.length ?? 0) +
      (activeSpreadStyle.stickers?.length ?? 0) +
      (activeSpreadStyle.heading ? 1 : 0) +
      (activeSpreadStyle.fx && activeSpreadStyle.fx !== 'none' ? 1 : 0) +
      (isFreeCollage ? 1 : 0);

    return (
      <div className="book-perspective relative mx-auto w-full max-w-6xl space-y-4">
        {/* Live Collapsible Page Studio Drawer (mounted right above the open double A4 page in Edit Mode) */}
        {isEditMode && pageStudioOpen && activeSpreadKey && (
          <SketchbookPageStudio
            spreadLabel={`Pages ${String(currentSpread.pageStart).padStart(2, '0')}–${String(currentSpread.pageEnd).padStart(2, '0')} · Double A4`}
            customization={activeSpreadStyle}
            isMultiDrawingSpread={isMultiDrawingSpread}
            bookSaveStatus={bookSaveStatus}
            bookSaveError={bookSaveError}
            firestoreConnected={firestoreConnected}
            onForceSave={onForceSaveBook ? () => void onForceSaveBook() : undefined}
            onResetFreeFrames={handleResetActiveFreeFrames}
            onChange={handleUpdateActiveSpreadStyle}
            onClose={() => setPageStudioOpen(false)}
          />
        )}

        {/* Matte Charcoal Hardcover Backing Board */}
        <div
          onTouchStart={isEditMode ? undefined : handleTouchStart}
          onTouchEnd={isEditMode ? undefined : handleTouchEnd}
          className={`relative rounded-2xl sm:rounded-[22px] sketchbook-cover-matte p-2 sm:p-3.5 shadow-[0_28px_60px_-16px_rgba(24,24,27,0.48)] border transition-colors ${
            isEditMode ? 'border-amber-400/80 ring-2 ring-amber-400/25' : 'border-stone-700/80'
          }`}
        >
          {/* Stacked page-block thickness peeking on left & right sides */}
          <div className="relative flex items-stretch">
            <div
              aria-hidden="true"
              className="hidden sm:block w-2.5 my-1.5 rounded-l-sm sketchbook-page-stack-left border-y border-l border-stone-400/70 shrink-0"
            />

            {/* 3D Page-Flip Stage Wrapper */}
            <div className="relative flex-1 book-flip-stage">
              {/* Open 140g/m² Double-A4 Cold-Pressed Drawing Paper Spread */}
              <div
                key={`${currentSpread.id}-${turnAnimNonce}`}
                className={`relative w-full ${
                  paperTextureClass || 'sketchbook-paper'
                } rounded-lg sm:rounded-md border ${
                  darkPaper ? 'border-stone-700/90' : 'border-stone-300/90'
                } overflow-hidden ${
                  showFreeCollageCanvas
                    ? 'min-h-[540px] sm:aspect-[420/297] lg:aspect-[420/297]'
                    : 'min-h-[540px] lg:min-h-[680px]'
                } flex flex-col justify-between shadow-inner ${
                  turnDirection === 'next'
                    ? 'animate-book-next'
                    : turnDirection === 'prev'
                      ? 'animate-book-prev'
                      : ''
                }`}
              >
                {/* Full-Spread BD / Manga Graphic Effect Layer (speedlines, focus burst, halftone, slash, sparkles) */}
                <BookSpreadEffectOverlay fx={activeSpreadStyle.fx} darkPaper={darkPaper} />

                {/* Central realistic crease shadow + Metallic Silver Twin-Wire Spiral Spine */}
                <div
                  aria-hidden="true"
                  className="hidden lg:block pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-16 sketchbook-spine-shadow z-[2]"
                />
                <TwinWireCenterSpine behindCollage={showFreeCollageCanvas} />

                {/* Free-placed Draggable Text Notes, BD/Manga Bubbles, SFX & 28 Illustrated SVG Stickers */}
                <BookSpreadOverlayLayer
                  customization={activeSpreadStyle}
                  isEditing={isEditMode}
                  darkPaper={darkPaper}
                  onChange={handleUpdateActiveSpreadStyle}
                />

                {/* Interactive Physical Corner-Curl ("Dog-Ear") Page Turn Triggers (Reading Mode) */}
                {canGoPrev && !isEditMode && (
                  <button
                    type="button"
                    onClick={handlePrevSpread}
                    title="Tourner vers la page précédente"
                    aria-label="Tourner vers la page précédente"
                    className="hidden sm:block absolute bottom-10 left-0 z-[49] book-corner-curl-left rounded-tr-md cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                )}
                {canGoNext && !isEditMode && (
                  <button
                    type="button"
                    onClick={handleNextSpread}
                    title="Tourner vers la page suivante"
                    aria-label="Tourner vers la page suivante"
                    className="hidden sm:block absolute bottom-10 right-0 z-[49] book-corner-curl-right rounded-tl-md cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400"
                  />
                )}

                {/* SPREAD CONTENT (No z-index wrapper in Free Collage so drawings, texts & stickers share one unified stacking context!) */}
                <div
                  className={`relative flex-1 flex flex-col ${
                    showFreeCollageCanvas
                      ? 'p-3 sm:p-4 lg:p-5'
                      : 'z-10 p-5 sm:p-8 lg:px-12 lg:py-9'
                  }`}
                >
                  {/* Optional Custom Page Title & Subtitle Banner */}
                  {(activeSpreadStyle.heading || activeSpreadStyle.subtitle) && (
                    <header
                      className={`mb-4 pb-2.5 border-b text-center ${
                        darkPaper ? 'border-stone-700/70' : 'border-stone-300/60'
                      }`}
                    >
                      {activeSpreadStyle.heading && (
                        <h2
                          className={`text-2xl sm:text-4xl leading-tight ${getFontClass(
                            activeSpreadStyle.headingFont
                          )} ${getInkColorClass(activeSpreadStyle.headingColor, darkPaper)}`}
                        >
                          {activeSpreadStyle.heading}
                        </h2>
                      )}
                      {activeSpreadStyle.subtitle && (
                        <p
                          className={`text-xs sm:text-sm mt-1 ${
                            darkPaper ? 'text-stone-300' : 'text-stone-600'
                          }`}
                        >
                          {activeSpreadStyle.subtitle}
                        </p>
                      )}
                    </header>
                  )}

                  {showFreeCollageCanvas ? (
                    /* TRUE FREEFORM A4 COLLAGE CANVAS: Drag, resize, rotate & layer drawings anywhere on the double A4 sheet */
                    <div className="flex-1 flex flex-col gap-2 min-h-[450px]">
                      <SketchbookFreeCollageCanvas
                        entries={freeCollageItems}
                        savedFrames={activeSpreadStyle.drawingFrames}
                        overlayZValues={[
                          ...(activeSpreadStyle.notes ?? []).map((n) => n.z ?? 32),
                          ...(activeSpreadStyle.stickers ?? []).map((s) => s.z ?? 35),
                        ]}
                        bookLinks={bookLinks}
                        bookStyle={bookStyle}
                        isEditing={isEditMode}
                        readOnly={!isEditMode}
                        initialSelectedKey={preselectedCollageKey}
                        darkPaper={darkPaper}
                        onSelectionChange={setHasCanvasSelection}
                        onCommitFrames={(nextFrames: Record<string, BookFreeFrame>) =>
                          handleUpdateActiveSpreadStyle({
                            ...activeSpreadStyle,
                            layout: 'free_collage',
                            drawingFrames: nextFrames,
                          })
                        }
                        onOpenCrop={(key) => {
                          const found = spreadEntriesFlat.find((e) => e.drawingKey === key);
                          if (found) openLinkEditor(found, 'crop');
                        }}
                        onOpenStyle={(key) => {
                          const found = spreadEntriesFlat.find((e) => e.drawingKey === key);
                          if (found) openLinkEditor(found, 'collage');
                        }}
                        onOpenLinks={(key) => {
                          const found = spreadEntriesFlat.find((e) => e.drawingKey === key);
                          if (found) openLinkEditor(found, 'links');
                        }}
                        onOpenZoom={(key) => {
                          const found = spreadEntriesFlat.find((e) => e.drawingKey === key);
                          if (found) openEntryZoom(found);
                        }}
                      />

                      {currentSpread.kind === 'feature_with_refs' &&
                        currentSpread.entry.references.length > 0 && (
                          <div
                            className={`pt-2 border-t flex items-center gap-2.5 overflow-x-auto ${
                              darkPaper ? 'border-stone-700/70' : 'border-stone-200/80'
                            }`}
                          >
                            <span
                              className={`text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                                darkPaper ? 'text-stone-400' : 'text-stone-500'
                              }`}
                            >
                              Modèles liés ({currentSpread.entry.references.length})
                            </span>
                            {currentSpread.entry.references.map((ref) => (
                              <button
                                key={ref.id}
                                type="button"
                                onClick={() => openRefZoom(ref, currentSpread.entry.id)}
                                className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-white/90 hover:bg-white border border-stone-300 text-[11px] font-medium text-stone-800 shrink-0 cursor-pointer shadow-xs"
                              >
                                {ref.src && (
                                  <img
                                    src={ref.src}
                                    alt={ref.label}
                                    referrerPolicy="no-referrer"
                                    className="w-6 h-6 rounded-[2px] object-cover"
                                  />
                                )}
                                <span className="max-w-[110px] truncate">{ref.label}</span>
                              </button>
                            ))}
                          </div>
                        )}
                    </div>
                  ) : currentSpread.kind === 'feature_with_refs' ? (
                  /* FEATURE SPREAD: Drawing prominent with its reference images arranged AROUND it */
                  (() => {
                    const { entry } = currentSpread;
                    const refs = entry.references;
                    const leftRefs = refs.filter((_, idx) => idx % 2 === 0).slice(0, 3);
                    const rightRefs = refs.filter((_, idx) => idx % 2 === 1).slice(0, 3);
                    const overflowBottomRefs = refs.slice(6);
                    const swatch = entry.artistColor
                      ? ARTIST_COLOR_STYLES[entry.artistColor].swatch
                      : 'bg-zinc-800';
                    const heroIdx = entryOrderIndexMap.get(entry.drawingKey) ?? 0;
                    const heroStyle = resolveEffectiveCollageStyle(
                      entry.drawingKey,
                      heroIdx,
                      bookLinks[entry.drawingKey],
                      bookStyle
                    );
                    const heroDisplayTitle = heroStyle.customTitle.trim() || entry.title;
                    const heroDisplayCaption = heroStyle.captionText.trim() || entry.note;
                    const heroFontClass = getFontClass(heroStyle.titleFont);
                    const heroPolaroid = heroStyle.frameStyle === 'polaroid';
                    const heroCorners = heroStyle.frameStyle === 'photo_corners';
                    const heroFrameClass = getFrameWrapperClasses(heroStyle.frameStyle, false);

                    return (
                      <div className="space-y-6 flex-1 flex flex-col justify-center">
                        {/* Spread top editorial line */}
                        <div
                          className={`flex flex-wrap items-baseline justify-between gap-2 border-b pb-3 ${
                            darkPaper ? 'border-stone-700/80' : 'border-stone-200/80'
                          }`}
                        >
                          <div className="space-y-0.5">
                            <div
                              className={`flex flex-wrap items-center gap-2 text-xs ${
                                darkPaper ? 'text-stone-400' : 'text-stone-500'
                              }`}
                            >
                              <span
                                className={`inline-flex items-center gap-1.5 font-semibold ${
                                  darkPaper ? 'text-stone-200' : 'text-stone-800'
                                }`}
                              >
                                <span
                                  className={`w-2 h-2 rounded-xs ${swatch}`}
                                  aria-hidden="true"
                                />
                                {entry.artistName}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span
                                className={
                                  entry.category === 'carnage'
                                    ? darkPaper
                                      ? 'text-sky-300 font-semibold'
                                      : 'text-blue-700 font-semibold'
                                    : darkPaper
                                      ? 'text-emerald-300 font-semibold'
                                      : 'text-emerald-700 font-semibold'
                                }
                              >
                                {entry.originLabel}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">
                                {formatShortDateFr(entry.dateIso)}
                              </span>
                            </div>
                            <h2
                              className={`${heroFontClass} text-2xl sm:text-3xl ${
                                darkPaper ? 'text-stone-50' : 'text-stone-950'
                              }`}
                            >
                              {heroDisplayTitle}
                            </h2>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`text-xs font-medium tabular-nums mr-1 ${
                                darkPaper ? 'text-stone-400' : 'text-stone-500'
                              }`}
                            >
                              {refs.length} réf{refs.length > 1 ? 's' : ''}
                            </span>
                            {isEditMode && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openLinkEditor(entry, 'crop')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-300/90 text-[11px] font-semibold text-emerald-950 transition-colors cursor-pointer"
                                >
                                  <Crop className="w-3 h-3 text-emerald-700" />
                                  <span>Recadrer</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => activateFreePlacementFor(entry.drawingKey)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-300/90 text-[11px] font-semibold text-blue-950 transition-colors cursor-pointer"
                                >
                                  <Move className="w-3 h-3 text-blue-700" />
                                  <span>Placer sur A4</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openLinkEditor(entry, 'collage')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300/90 text-[11px] font-semibold text-amber-950 transition-colors cursor-pointer"
                                >
                                  <Sparkles className="w-3 h-3 text-amber-700" />
                                  <span>Style &amp; Stickers</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openLinkEditor(entry, 'links')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/90 hover:bg-white border border-stone-300/90 text-[11px] font-semibold text-stone-700 hover:text-blue-700 transition-colors cursor-pointer"
                                >
                                  <Link2 className="w-3 h-3" />
                                  <span>Réfs / Artiste</span>
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        {/* Surround layout: Left Refs — Hero Finished Drawing — Right Refs */}
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-center">
                          {/* Left reference column */}
                          <div
                            className={`${
                              rightRefs.length > 0 ? 'lg:col-span-3' : 'lg:col-span-4'
                            } grid grid-cols-2 lg:grid-cols-1 gap-4 order-2 lg:order-1`}
                          >
                            {leftRefs.map((ref, idx) =>
                              renderReferencePin(ref, idx * 2, entry)
                            )}
                          </div>

                          {/* Central Hero Drawing with Zoom/Crop, Collage Tape, Tilt, Frame, Nameplate & Sticker */}
                          <div
                            className={`${
                              rightRefs.length > 0 ? 'lg:col-span-6' : 'lg:col-span-8'
                            } order-1 lg:order-2 flex flex-col items-center gap-3 px-2 pt-3`}
                          >
                            <div
                              className="relative w-full transition-transform duration-300 ease-out"
                              style={{
                                transform:
                                  heroStyle.tiltDeg !== 0
                                    ? `rotate(${heroStyle.tiltDeg}deg)`
                                    : undefined,
                              }}
                            >
                              <BookTapeOverlay tapeStyle={heroStyle.tapeStyle} />
                              <BookStickerTag label={heroStyle.pinnedSticker} />
                              {heroStyle.stickerId && (
                                <span
                                  aria-hidden="true"
                                  className="pointer-events-none absolute -top-6 -right-5 z-30 rotate-12"
                                >
                                  <BookStickerGraphic stickerId={heroStyle.stickerId} size={62} />
                                </span>
                              )}

                              <button
                                type="button"
                                onClick={() => openEntryZoom(entry)}
                                className={`group relative w-full ${heroFrameClass} hover:shadow-[0_16px_36px_rgba(24,24,27,0.18)] transition-all flex flex-col items-center justify-center cursor-pointer`}
                              >
                                {heroCorners && (
                                  <>
                                    <span
                                      aria-hidden="true"
                                      className="pointer-events-none absolute top-2 left-2 w-3.5 h-3.5 border-t-2 border-l-2 border-stone-400/75"
                                    />
                                    <span
                                      aria-hidden="true"
                                      className="pointer-events-none absolute top-2 right-2 w-3.5 h-3.5 border-t-2 border-r-2 border-stone-400/75"
                                    />
                                    <span
                                      aria-hidden="true"
                                      className="pointer-events-none absolute bottom-2 left-2 w-3.5 h-3.5 border-b-2 border-l-2 border-stone-400/75"
                                    />
                                    <span
                                      aria-hidden="true"
                                      className="pointer-events-none absolute bottom-2 right-2 w-3.5 h-3.5 border-b-2 border-r-2 border-stone-400/75"
                                    />
                                  </>
                                )}

                                <div
                                  className={`relative w-full ${getAspectRatioClass(
                                    heroStyle.aspectRatio
                                  )} max-h-[440px] overflow-hidden flex items-center justify-center ${
                                    heroPolaroid || heroStyle.imageFit === 'cover'
                                      ? 'bg-stone-100/80'
                                      : ''
                                  }`}
                                >
                                  {entry.src ? (
                                    <>
                                      <CroppedDrawingImage
                                        src={entry.src}
                                        alt={heroDisplayTitle}
                                        styleConfig={heroStyle}
                                        fillHeight={heroStyle.aspectRatio !== 'free'}
                                      />
                                      {heroStyle.characterName && (
                                        <span
                                          className={`pointer-events-none absolute bottom-3 left-3 z-20 max-w-[78%] truncate px-3 py-1 bg-stone-950/90 text-amber-300 border border-amber-300/40 rounded-xs text-sm shadow-md ${heroFontClass}`}
                                        >
                                          {heroStyle.characterName}
                                        </span>
                                      )}
                                      <span className="opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-3 right-3 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-950/85 text-white text-xs font-semibold shadow-md">
                                        <ZoomIn className="w-3.5 h-3.5" />
                                        <span>Zoomer</span>
                                      </span>
                                    </>
                                  ) : (
                                    <div className="flex flex-col items-center gap-2 text-stone-400">
                                      <Loader2 className="w-6 h-6 animate-spin" />
                                      <span className="text-xs">Chargement du dessin…</span>
                                    </div>
                                  )}
                                </div>

                                {heroPolaroid && (
                                  <div className="w-full pt-3 px-1 flex items-baseline justify-between gap-2 text-left">
                                    <span
                                      className={`${heroFontClass} text-sm text-stone-800 truncate`}
                                    >
                                      {heroDisplayTitle}
                                    </span>
                                    <span className="font-mono text-[11px] text-stone-400 shrink-0">
                                      {entry.artistName}
                                    </span>
                                  </div>
                                )}
                              </button>
                            </div>

                            {(heroDisplayCaption || (entry.challenges && entry.challenges.length > 0)) && (
                              <div className="text-center space-y-1 max-w-lg pt-1">
                                {entry.challenges && entry.challenges.length > 0 && (
                                  <p
                                    className={`text-xs ${
                                      darkPaper ? 'text-stone-300' : 'text-stone-600'
                                    }`}
                                  >
                                    Défis : {entry.challenges.join(' · ')}
                                  </p>
                                )}
                                {heroDisplayCaption && (
                                  <p
                                    className={`text-xs italic ${
                                      darkPaper ? 'text-stone-400' : 'text-stone-500'
                                    }`}
                                  >
                                    « {heroDisplayCaption} »
                                  </p>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Right reference column (when >= 2 refs) */}
                          {rightRefs.length > 0 && (
                            <div className="lg:col-span-3 grid grid-cols-2 lg:grid-cols-1 gap-4 order-3">
                              {rightRefs.map((ref, idx) =>
                                renderReferencePin(ref, idx * 2 + 1, entry)
                              )}
                            </div>
                          )}
                        </div>

                        {/* Additional references neatly along the bottom edge if more than 6 */}
                        {overflowBottomRefs.length > 0 && (
                          <div
                            className={`grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t ${
                              darkPaper ? 'border-stone-700/70' : 'border-stone-200/70'
                            }`}
                          >
                            {overflowBottomRefs.map((ref, idx) =>
                              renderReferencePin(ref, idx + 6, entry)
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })()
                ) : (
                  /* GALLERY DOUBLE-PAGE SPREAD: Supports 5 customizable multi-drawing layouts */
                  (() => {
                    const emptyRightColophon = (
                      <div
                        className={`h-full min-h-[260px] flex flex-col items-center justify-center text-center px-6 py-10 space-y-4 border border-dashed rounded-xl ${
                          darkPaper
                            ? 'border-stone-600/80 bg-stone-900/35'
                            : 'border-stone-300/80 bg-stone-50/40'
                        }`}
                      >
                        <BookOpen className="w-7 h-7 text-stone-400" />
                        <div className="space-y-1 max-w-xs">
                          <p
                            className={`font-display font-bold text-lg ${
                              darkPaper ? 'text-stone-100' : 'text-stone-800'
                            }`}
                          >
                            Page prête pour le prochain dessin
                          </p>
                          <p
                            className={`text-xs leading-relaxed ${
                              darkPaper ? 'text-stone-400' : 'text-stone-500'
                            }`}
                          >
                            Ajoutez un nouveau dessin libre ou relevez un défi Atelier Carnage pour
                            remplir la suite du carnet.
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={onQuickSaveDrawing}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <ImagePlus className="w-3.5 h-3.5" />
                            <span>Ajouter un dessin</span>
                          </button>
                          <button
                            type="button"
                            onClick={onGoToGenerator}
                            className="px-3.5 py-2 min-h-[40px] rounded-xl bg-stone-200/80 hover:bg-stone-200 text-stone-800 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            Choisir un dessin
                          </button>
                        </div>
                      </div>
                    );

                    // HERO LEFT: 1 big star drawing on left page + remaining compact drawings on right page
                    if (spreadLayout === 'hero_left' && spreadEntriesFlat.length >= 2) {
                      const [hero, ...others] = spreadEntriesFlat;
                      return (
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16 flex-1 items-center">
                          <div className="lg:col-span-6 flex flex-col justify-center">
                            {renderDrawingPlate(hero, false, { darkPaper })}
                          </div>
                          <div
                            className={`lg:col-span-6 grid gap-5 border-t pt-7 lg:border-t-0 lg:pt-0 ${
                              darkPaper ? 'border-stone-700/80' : 'border-stone-200/80'
                            } ${others.length >= 3 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}
                          >
                            {others.map((entry) =>
                              renderDrawingPlate(entry, true, { darkPaper })
                            )}
                          </div>
                        </div>
                      );
                    }

                    // MAGAZINE: Editorial wide feature on left + crisp stacked feature column on right
                    if (spreadLayout === 'magazine' && spreadEntriesFlat.length >= 2) {
                      const [lead, ...rest] = spreadEntriesFlat;
                      return (
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16 flex-1 items-stretch">
                          <div className="lg:col-span-7 flex flex-col justify-center">
                            {renderDrawingPlate(lead, false, { darkPaper, forceStraight: true })}
                          </div>
                          <div
                            className={`lg:col-span-5 flex flex-col justify-center gap-5 border-t pt-7 lg:border-t-0 lg:pt-0 ${
                              darkPaper ? 'border-stone-700/80' : 'border-stone-200/80'
                            }`}
                          >
                            {rest.map((entry) =>
                              renderDrawingPlate(entry, true, { darkPaper, forceStraight: true })
                            )}
                          </div>
                        </div>
                      );
                    }

                    // SCRAPBOOK: Staggered playful vertical offsets across left & right pages
                    if (spreadLayout === 'scrapbook') {
                      const offsetsLeft = ['lg:-translate-y-2', 'lg:translate-y-3 lg:translate-x-2'];
                      const offsetsRight = ['lg:translate-y-4', 'lg:-translate-y-2 lg:-translate-x-2'];
                      return (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-20 flex-1 items-center">
                          <div
                            className={`flex flex-col justify-center ${
                              currentSpread.leftEntries.length > 1 ? 'gap-7' : ''
                            }`}
                          >
                            {currentSpread.leftEntries.map((entry, idx) =>
                              renderDrawingPlate(entry, currentSpread.leftEntries.length > 1, {
                                darkPaper,
                                extraOffsetClass: offsetsLeft[idx % offsetsLeft.length],
                              })
                            )}
                          </div>
                          <div
                            className={`flex flex-col justify-center border-t pt-7 lg:border-t-0 lg:pt-0 ${
                              darkPaper ? 'border-stone-700/80' : 'border-stone-200/80'
                            } ${currentSpread.rightEntries.length > 1 ? 'gap-7' : ''}`}
                          >
                            {currentSpread.rightEntries.length > 0
                              ? currentSpread.rightEntries.map((entry, idx) =>
                                  renderDrawingPlate(entry, currentSpread.rightEntries.length > 1, {
                                    darkPaper,
                                    extraOffsetClass: offsetsRight[idx % offsetsRight.length],
                                  })
                                )
                              : emptyRightColophon}
                          </div>
                        </div>
                      );
                    }

                    // AUTO & CRISP GRID
                    const isStraightGrid = spreadLayout === 'grid';
                    return (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-20 flex-1 items-stretch">
                        {/* Left Page */}
                        <div
                          className={`flex flex-col justify-center ${
                            currentSpread.leftEntries.length > 1 ? 'gap-6' : ''
                          }`}
                        >
                          {currentSpread.leftEntries.map((entry) =>
                            renderDrawingPlate(entry, currentSpread.leftEntries.length > 1, {
                              darkPaper,
                              forceStraight: isStraightGrid,
                            })
                          )}
                        </div>

                        {/* Right Page */}
                        <div
                          className={`flex flex-col justify-center border-t pt-7 lg:border-t-0 lg:pt-0 ${
                            darkPaper ? 'border-stone-700/80' : 'border-stone-200/80'
                          } ${currentSpread.rightEntries.length > 1 ? 'gap-6' : ''}`}
                        >
                          {currentSpread.rightEntries.length > 0
                            ? currentSpread.rightEntries.map((entry) =>
                                renderDrawingPlate(entry, currentSpread.rightEntries.length > 1, {
                                  darkPaper,
                                  forceStraight: isStraightGrid,
                                })
                              )
                            : emptyRightColophon}
                        </div>
                      </div>
                    );
                  })()
                )}
              </div>

                {/* Bottom Paper Folio Strip with Page Numbers, Undo/Redo, A4 Cue & Mode Switch */}
                <div
                  className={`relative z-[49] px-5 sm:px-10 py-3 border-t flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums ${
                    darkPaper
                      ? 'border-stone-700/75 text-stone-400 bg-stone-950/35'
                      : 'border-stone-200/75 text-stone-500 bg-[#fbf8f1]/75'
                  }`}
                >
                  <button
                    type="button"
                    onClick={handlePrevSpread}
                    disabled={!canGoPrev}
                    className={`inline-flex items-center gap-1.5 py-1 pr-2 disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-default ${
                      darkPaper ? 'hover:text-white' : 'hover:text-stone-950'
                    }`}
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>p. {String(currentSpread.pageStart).padStart(2, '0')}</span>
                  </button>

                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <span
                      className={`hidden md:inline font-mono text-[10px] tracking-wide ${
                        darkPaper ? 'text-stone-500' : 'text-stone-400'
                      }`}
                    >
                      A4 · 210 × 297 mm
                    </span>

                    {!isFullscreen && (
                      isEditMode ? (
                        <>
                          {/* Undo / Redo for this A4 Spread */}
                          <div
                            role="group"
                            aria-label="Annuler ou rétablir"
                            className="inline-flex items-center gap-0.5 font-sans"
                          >
                            <button
                              type="button"
                              onClick={handleUndoSpread}
                              disabled={spreadUndoStack.length === 0}
                              title="Annuler la dernière modification (Ctrl+Z)"
                              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                                darkPaper
                                  ? 'bg-stone-800 hover:bg-stone-700 text-stone-200'
                                  : 'bg-white hover:bg-stone-100 text-stone-800 border border-stone-300'
                              }`}
                            >
                              <Undo2 className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Annuler</span>
                            </button>
                            <button
                              type="button"
                              onClick={handleRedoSpread}
                              disabled={spreadRedoStack.length === 0}
                              title="Rétablir (Ctrl+Y)"
                              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed ${
                                darkPaper
                                  ? 'bg-stone-800 hover:bg-stone-700 text-stone-200'
                                  : 'bg-white hover:bg-stone-100 text-stone-800 border border-stone-300'
                              }`}
                            >
                              <Redo2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => setPageStudioOpen((v) => !v)}
                            className={`font-sans inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                              pageStudioOpen
                                ? 'bg-amber-400 text-stone-950 shadow-xs'
                                : darkPaper
                                  ? 'bg-stone-800 hover:bg-stone-700 text-amber-300 border border-stone-600'
                                  : 'bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300'
                            }`}
                          >
                            <Palette className="w-3.5 h-3.5" />
                            <span>
                              {pageStudioOpen
                                ? 'Masquer les outils'
                                : 'Textes, Stickers & Effets BD'}
                            </span>
                            {spreadDecorCount > 0 && !pageStudioOpen && (
                              <span className="font-mono text-[10px] opacity-80">
                                ({spreadDecorCount})
                              </span>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={enterReadMode}
                            className="font-sans inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-stone-900 hover:bg-stone-800 text-white transition-colors cursor-pointer shadow-xs"
                          >
                            <Eye className="w-3.5 h-3.5 text-emerald-300" />
                            <span>Passer en lecture</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={enterEditMode}
                          className={`font-sans inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                            darkPaper
                              ? 'text-stone-300 hover:text-white hover:bg-stone-800'
                              : 'text-stone-600 hover:text-stone-950 hover:bg-stone-200/70'
                          }`}
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Modifier cette page</span>
                        </button>
                      )
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleNextSpread}
                    disabled={!canGoNext}
                    className={`inline-flex items-center gap-1.5 py-1 pl-2 disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-default ${
                      darkPaper ? 'hover:text-white' : 'hover:text-stone-950'
                    }`}
                  >
                    <span>p. {String(currentSpread.pageEnd).padStart(2, '0')}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* REALISTIC 3D PAGE-TURN ANIMATION OVERLAY (swings around the center spiral spine) */}
              {isFlipping && (
                <div
                  key={`flip3d-${turnAnimNonce}`}
                  aria-hidden="true"
                  className="hidden lg:block pointer-events-none absolute inset-0 z-40"
                >
                  {/* Sweeping cast shadow on the open spread */}
                  <div className="book-flip-shadow-sweep absolute inset-0 rounded-md bg-gradient-to-r from-black/10 via-black/35 to-black/10" />

                  {/* Turning A4 Paper Leaf with distinct front & back faces */}
                  <div
                    className={`absolute inset-y-0 w-1/2 ${
                      isFlipping === 'next'
                        ? 'left-1/2 book-flip-leaf-next'
                        : 'left-0 book-flip-leaf-prev'
                    }`}
                  >
                    <div
                      className={`book-flip-face-front rounded-r-md border ${
                        darkPaper
                          ? 'bg-gradient-to-r from-[#27272c] via-[#2e2e34] to-[#202024] border-stone-600/80'
                          : 'bg-gradient-to-r from-[#f1ebdc] via-[#fdfbf6] to-[#efe8d8] border-stone-300/90'
                      } shadow-[0_12px_32px_rgba(0,0,0,0.28)]`}
                    >
                      <div className="absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-black/12 to-transparent" />
                    </div>
                    <div
                      className={`book-flip-face-back rounded-l-md border ${
                        darkPaper
                          ? 'bg-gradient-to-l from-[#252529] via-[#2c2c32] to-[#1e1e22] border-stone-600/80'
                          : 'bg-gradient-to-l from-[#ede5d4] via-[#fbf8f0] to-[#f4efe3] border-stone-300/90'
                      } shadow-[0_12px_32px_rgba(0,0,0,0.28)]`}
                    >
                      <div className="absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-black/14 to-transparent" />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div
              aria-hidden="true"
              className="hidden sm:block w-2.5 my-1.5 rounded-r-sm sketchbook-page-stack-right border-y border-r border-stone-400/70 shrink-0"
            />
          </div>

          {/* Subtle Side Turn Arrows on Desktop */}
          {canGoPrev && (
            <button
              type="button"
              onClick={handlePrevSpread}
              aria-label="Tourner vers la page précédente"
              className="hidden xl:flex items-center justify-center w-11 h-11 rounded-full bg-white/95 hover:bg-white text-stone-900 border border-stone-200 shadow-lg absolute top-1/2 -translate-y-1/2 -left-5 z-20 transition-transform hover:scale-105 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}
          {canGoNext && (
            <button
              type="button"
              onClick={handleNextSpread}
              aria-label="Tourner vers la page suivante"
              className="hidden xl:flex items-center justify-center w-11 h-11 rounded-full bg-white/95 hover:bg-white text-stone-900 border border-stone-200 shadow-lg absolute top-1/2 -translate-y-1/2 -right-5 z-20 transition-transform hover:scale-105 cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
    );
  };

  // Bottom Book Controls (Turn Prev/Next + Page Dots/Index)
  const renderPageControls = (dark = false) => {
    if (filteredEntries.length === 0) return null;
    return (
      <div className="flex flex-col items-center gap-3">
        <div className="flex items-center justify-center gap-3 w-full max-w-xl">
          <button
            type="button"
            onClick={handlePrevSpread}
            disabled={!canGoPrev}
            className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              dark
                ? 'bg-stone-800 hover:bg-stone-700 text-stone-100 border border-stone-700'
                : 'bg-white hover:bg-zinc-100 text-zinc-900 border border-zinc-200'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Page précédente</span>
          </button>

          <div
            className={`text-xs font-mono font-semibold tabular-nums px-3 py-1.5 ${
              dark ? 'text-stone-300' : 'text-zinc-600'
            }`}
          >
            {spreadIndex === 0
              ? 'Couverture'
              : `Double page ${spreadIndex} / ${spreads.length - 1}`}
          </div>

          <button
            type="button"
            onClick={handleNextSpread}
            disabled={!canGoNext}
            className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              dark
                ? 'bg-amber-400 hover:bg-amber-300 text-stone-950'
                : 'bg-zinc-950 hover:bg-zinc-800 text-white'
            }`}
          >
            <span>Page suivante</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive Spread Scrubber Pills */}
        {spreads.length > 2 && (
          <div
            aria-label="Navigation directe dans les pages du book"
            className="flex flex-wrap items-center justify-center gap-1.5 max-w-3xl"
          >
            {spreads.map((sp, idx) => {
              const active = idx === spreadIndex;
              const label =
                sp.kind === 'cover'
                  ? 'Couv.'
                  : sp.kind === 'feature_with_refs'
                    ? `${idx} ★`
                    : `${idx}`;
              return (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => goToSpread(idx)}
                  title={
                    sp.kind === 'cover'
                      ? 'Couverture du book'
                      : sp.kind === 'feature_with_refs'
                        ? `${sp.entry.title} (avec références autour)`
                        : `Pages ${sp.pageStart}–${sp.pageEnd}`
                  }
                  className={`px-2.5 py-1.5 min-w-[36px] min-h-[34px] rounded-lg text-[11px] font-mono font-semibold transition-colors tabular-nums cursor-pointer ${
                    active
                      ? dark
                        ? 'bg-amber-400 text-stone-950'
                        : 'bg-blue-700 text-white'
                      : dark
                        ? 'bg-stone-800/80 text-stone-300 hover:bg-stone-700'
                        : 'bg-white text-zinc-600 border border-zinc-200 hover:bg-zinc-100'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-zinc-500">
            Cahier de dessin interactif · Pages tournantes
          </p>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-zinc-950 tracking-tight">
            {bookHeadline}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 pt-0.5 tabular-nums">
            <span>
              {counts.total} dessin{counts.total > 1 ? 's' : ''}
            </span>
            <span aria-hidden="true">·</span>
            <span>{counts.carnage} Atelier Carnage</span>
            <span aria-hidden="true">·</span>
            <span>
              {counts.libre} dessin{counts.libre > 1 ? 's' : ''} libre{counts.libre > 1 ? 's' : ''}
            </span>
            {counts.withRefs > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-blue-700 font-medium">
                  {counts.withRefs} avec références autour
                </span>
              </>
            )}
            {driveRefFiles.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-zinc-600">
                  {driveRefFiles.length} réf{driveRefFiles.length > 1 ? 's' : ''} dans Drive
                </span>
              </>
            )}
            {(driveToken || firestoreConnected) && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                  <Cloud className="w-3.5 h-3.5" />
                  <span>
                    {driveToken && firestoreConnected
                      ? 'En ligne · Drive & Cloud'
                      : driveToken
                        ? 'Google Drive actif'
                        : 'Cloud actif'}
                  </span>
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Prominent Mode Lecture / Mode Édition Switcher */}
          {filteredEntries.length > 0 && (
            <div
              role="group"
              aria-label="Mode du cahier"
              className="inline-flex items-center gap-1 p-1 bg-zinc-200/80 rounded-xl border border-zinc-300/80"
            >
              <button
                type="button"
                onClick={enterReadMode}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  !isEditMode
                    ? 'bg-white text-zinc-950 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                <Eye className="w-3.5 h-3.5 text-blue-700" />
                <span>Mode Lecture</span>
              </button>
              <button
                type="button"
                onClick={enterEditMode}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  isEditMode
                    ? 'bg-amber-400 text-stone-950 shadow-sm'
                    : 'text-zinc-700 hover:text-zinc-950'
                }`}
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Mode Édition</span>
              </button>
            </div>
          )}

          {/* Reliable Cloud/Local Book Save Status + Manual Save Trigger */}
          {onForceSaveBook && (
            <button
              type="button"
              onClick={() => void onForceSaveBook()}
              disabled={bookSaveStatus === 'saving'}
              title={
                bookSaveError ||
                (firestoreConnected
                  ? 'Toutes vos modifications du book sont synchronisées dans le Cloud. Cliquez pour forcer une sauvegarde immédiate.'
                  : 'Modifications enregistrées sur cet appareil. Connectez-vous pour synchroniser dans le Cloud.')
              }
              className={`inline-flex items-center gap-1.5 px-3 py-2.5 min-h-[44px] rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                bookSaveStatus === 'error'
                  ? 'bg-rose-50 hover:bg-rose-100 border-rose-300 text-rose-800'
                  : bookSaveStatus === 'saving'
                    ? 'bg-blue-50 border-blue-200 text-blue-800'
                    : bookSaveStatus === 'saved'
                      ? 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-800'
                      : 'bg-white hover:bg-zinc-100 border-zinc-200 text-zinc-800'
              }`}
            >
              {bookSaveStatus === 'saving' ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Enregistrement…</span>
                </>
              ) : bookSaveStatus === 'error' ? (
                <>
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>Réessayer</span>
                </>
              ) : bookSaveStatus === 'saved' ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Enregistré Cloud</span>
                </>
              ) : bookSaveStatus === 'local_only' ? (
                <>
                  <CloudOff className="w-3.5 h-3.5 text-amber-600" />
                  <span>Enregistré (local)</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5 text-zinc-600" />
                  <span>Enregistrer</span>
                </>
              )}
            </button>
          )}
          {zoomSlides.length > 0 && (
            <button
              type="button"
              onClick={() => setZoomSlideIndex(0)}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[44px] rounded-xl bg-white hover:bg-zinc-100 border border-zinc-200 text-zinc-900 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ZoomIn className="w-4 h-4 text-blue-700" />
              <span>Zoom image par image</span>
            </button>
          )}
          {filteredEntries.length > 0 && (
            <button
              type="button"
              onClick={() => setIsFullscreen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" />
              <span>Présenter en plein écran</span>
            </button>
          )}
          {driveToken && (
            <button
              type="button"
              onClick={() => void loadDriveBookAssets(driveToken)}
              disabled={isLoadingDrive}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-xl bg-white hover:bg-zinc-100 border border-zinc-200 text-zinc-800 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingDrive ? 'animate-spin' : ''}`} />
              <span>Actualiser Drive</span>
            </button>
          )}
          <button
            type="button"
            onClick={onQuickSaveDrawing}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[44px] rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ImagePlus className="w-4 h-4" />
            <span>Ajouter un dessin</span>
          </button>
        </div>
      </section>

      {bookSaveError && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-rose-900">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="font-medium">{bookSaveError}</span>
          </div>
          <div className="flex items-center gap-2">
            {onForceSaveBook && (
              <button
                type="button"
                onClick={() => void onForceSaveBook()}
                className="px-3 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-semibold cursor-pointer"
              >
                Réessayer
              </button>
            )}
            {onReconnectCloud && (
              <button
                type="button"
                onClick={onReconnectCloud}
                className="px-3 py-1.5 rounded-lg bg-white hover:bg-rose-100 border border-rose-300 text-rose-900 font-semibold cursor-pointer"
              >
                Reconnecter le Cloud
              </button>
            )}
          </div>
        </div>
      )}

      {/* Interactive Filter & Presentation Toolbar */}
      <section
        aria-label="Filtres du book"
        className="bg-white border border-zinc-200 rounded-2xl p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex flex-wrap items-center gap-3">
          {/* Primary Drawing Type Filter: Tous | Atelier Carnage | Dessin libre */}
          <div
            role="group"
            aria-label="Filtrer par type de dessin"
            className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-xl"
          >
            {(
              [
                { id: 'all', label: 'Tous', count: counts.total },
                { id: 'carnage', label: 'Atelier Carnage', count: counts.carnage },
                { id: 'libre', label: 'Dessin libre', count: counts.libre },
              ] as { id: BookTypeFilter; label: string; count: number }[]
            ).map((opt) => {
              const active = typeFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setTypeFilter(opt.id);
                    setSpreadIndex(0);
                  }}
                  className={`px-3 py-2 min-h-[38px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                    active
                      ? 'bg-white text-zinc-950 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  {opt.label} ({opt.count})
                </button>
              );
            })}
          </div>

          {/* Artist Filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <select
              aria-label="Filtrer par artiste"
              value={artistFilter}
              onChange={(e) => {
                setArtistFilter(e.target.value);
                setSpreadIndex(0);
              }}
              className="px-3 py-2 min-h-[40px] rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-semibold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-blue-700 cursor-pointer"
            >
              <option value="all">Toute la famille ({allEntries.length})</option>
              {availableArtists.map((artist) => (
                <option key={artist.key} value={artist.key}>
                  {artist.name} ({artist.count})
                </option>
              ))}
            </select>
          </div>

          {/* Optional Refs-only filter button when drawings with references exist */}
          {counts.withRefs > 0 && (
            <button
              type="button"
              onClick={() => {
                setOnlyWithRefs((v) => !v);
                setSpreadIndex(0);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                onlyWithRefs
                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                  : 'bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50'
              }`}
            >
              <Pin className="w-3.5 h-3.5" />
              <span>Avec réfs ({counts.withRefs})</span>
            </button>
          )}
        </div>

        {/* Layout Density, Book Style, Sort & Reorder Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Style Toggle: Collage (Scotch & Biais) vs Classique */}
          <div
            role="group"
            aria-label="Style du cahier"
            className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-xl"
          >
            <button
              type="button"
              onClick={() => onUpdateBookLayout({ bookStyle: 'collage' })}
              title="Style carnet créatif avec scotch, washi tape et dessins en biais"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                bookStyle === 'collage'
                  ? 'bg-white text-amber-950 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>Collage</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateBookLayout({ bookStyle: 'classic' })}
              title="Présentation classique droite avec coins photo"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                bookStyle === 'classic'
                  ? 'bg-white text-zinc-950 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Classique</span>
            </button>
          </div>

          {/* Sort Mode: Par date (Récent / Ancien) ou Par choix (Mon ordre) */}
          <div
            role="group"
            aria-label="Classer les dessins"
            className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-xl"
          >
            {(
              [
                { id: 'newest', label: 'Récent' },
                { id: 'oldest', label: 'Ancien' },
                { id: 'custom', label: 'Mon ordre' },
              ] as { id: BookSortMode; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  if (opt.id === 'custom' && bookLayout.customOrder.length === 0) {
                    onUpdateBookLayout({
                      sortMode: 'custom',
                      customOrder: allEntries.map((e) => e.drawingKey),
                    });
                  } else {
                    onUpdateBookLayout({ sortMode: opt.id });
                  }
                  setSpreadIndex(0);
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  sortMode === opt.id
                    ? 'bg-white text-zinc-950 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                {opt.id === 'custom' ? (
                  <ArrowUpDown className="w-3 h-3 text-blue-700" />
                ) : (
                  <Calendar className="w-3 h-3 text-zinc-500" />
                )}
                <span>{opt.label}</span>
              </button>
            ))}
          </div>

          {/* Density Toggle */}
          <div
            role="group"
            aria-label="Mise en page du book"
            className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-xl"
          >
            <button
              type="button"
              onClick={() => {
                setDensityMode('smart');
                setSpreadIndex(0);
              }}
              title="Plusieurs dessins seuls par page, et 1 grande page entourée des réfs quand il y a des modèles"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                densityMode === 'smart'
                  ? 'bg-white text-zinc-950 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Multi</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDensityMode('single');
                setSpreadIndex(0);
              }}
              title="1 grand dessin par page"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                densityMode === 'single'
                  ? 'bg-white text-zinc-950 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              <Square className="w-3.5 h-3.5" />
              <span>1 / page</span>
            </button>
          </div>

          {/* Edit-only Page Studio, Page Organizer & Quick Auto Collage */}
          {filteredEntries.length > 0 && isEditMode && (
            <>
              {currentSpread.kind !== 'cover' && (
                <button
                  type="button"
                  onClick={() => setPageStudioOpen((v) => !v)}
                  title="Personnaliser cette double page : papier A4, effets BD/Manga, textes, bulles et stickers"
                  className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                    pageStudioOpen
                      ? 'bg-amber-400 text-stone-950 border-amber-500'
                      : 'bg-amber-50 hover:bg-amber-100 text-amber-950 border-amber-300'
                  }`}
                >
                  <Palette className="w-3.5 h-3.5 text-amber-700" />
                  <span>{pageStudioOpen ? 'Masquer outils' : 'Outils de page'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setOrganizerOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
                <span>Réorganiser les pages</span>
              </button>

              {bookStyle === 'collage' && (
                <button
                  type="button"
                  onClick={handleRandomizeCollage}
                  title="Attribuer de nouveaux angles en biais et scotchs/washi variés"
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-white hover:bg-zinc-50 border border-zinc-300 text-zinc-900 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5 text-amber-700" />
                  <span>Secouer le collage</span>
                </button>
              )}
            </>
          )}
        </div>
      </section>

      {/* Drive Sync Banner (when offline or loading or error) */}
      {!driveToken && (
        <div className="bg-blue-50/70 border border-blue-200/80 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-blue-950">
          <div className="flex items-center gap-2.5">
            <Cloud className="w-4 h-4 text-blue-700 shrink-0" />
            <span>
              Connectez Google Drive pour afficher aussi tous les dessins déjà rangés dans{' '}
              <span className="font-mono font-semibold">dessins/</span> et leurs modèles{' '}
              <span className="font-mono font-semibold">/réf</span>.
            </span>
          </div>
          <GoogleSignInButton
            onClick={onGoogleLogin}
            disabled={isLoggingIn}
            label={isLoggingIn ? 'Connexion...' : 'Connecter Google Drive'}
          />
        </div>
      )}

      {driveError && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs font-medium text-amber-900">
          {driveError}
        </div>
      )}

      {isLoadingDrive && driveFiles.length === 0 && (
        <div className="flex items-center justify-center gap-2 py-2 text-xs text-zinc-500">
          <Loader2 className="w-4 h-4 animate-spin text-blue-700" />
          <span>Chargement des dessins et références depuis Google Drive…</span>
        </div>
      )}

      {/* Main Sketchbook Stage */}
      <section aria-label="Cahier de dessin feuilletable" className="space-y-5">
        {renderBookCanvas()}
        {renderPageControls(false)}
      </section>

      {/* Quiet link to raw Archives list */}
      <div className="flex items-center justify-center pt-2">
        <button
          type="button"
          onClick={onOpenArchives}
          className="text-xs font-medium text-zinc-500 hover:text-zinc-900 underline underline-offset-4 transition-colors cursor-pointer"
        >
          Gérer ou supprimer des dessins dans les Archives
        </button>
      </div>

      {/* FULLSCREEN PRESENTATION MODE */}
      {isFullscreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Présentation plein écran du book"
          className="fixed inset-0 z-50 bg-stone-950 text-stone-100 flex flex-col justify-between p-4 sm:p-6 overflow-y-auto"
        >
          {/* Minimalist Presentation Top Bar */}
          <div className="max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-3 pb-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-stone-300">
              <span className="font-display font-bold text-base text-white">{bookHeadline}</span>
              <span aria-hidden="true">·</span>
              <span>{filterSubtitle}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {filteredEntries.length} dessin{filteredEntries.length > 1 ? 's' : ''}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="hidden sm:inline-flex items-center gap-1 p-1 bg-stone-900 border border-stone-800 rounded-xl">
                {(
                  [
                    { id: 'all', label: 'Tous' },
                    { id: 'carnage', label: 'Atelier Carnage' },
                    { id: 'libre', label: 'Libre' },
                  ] as { id: BookTypeFilter; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setTypeFilter(opt.id);
                      setSpreadIndex(0);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      typeFilter === opt.id
                        ? 'bg-amber-400 text-stone-950'
                        : 'text-stone-300 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setIsFullscreen(false)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-stone-800 hover:bg-stone-700 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Minimize2 className="w-4 h-4" />
                <span>Quitter</span>
              </button>
            </div>
          </div>

          {/* Center Book Stage */}
          <div className="flex-1 flex items-center justify-center py-2">{renderBookCanvas()}</div>

          {/* Bottom Presentation Controls */}
          <div className="pt-4">{renderPageControls(true)}</div>
        </div>
      )}

      {/* INTERACTIVE IMAGE-BY-IMAGE ZOOM & PAN VIEWER */}
      {zoomSlideIndex !== null && zoomSlides.length > 0 && (
        <SketchbookZoomModal
          slides={zoomSlides}
          initialIndex={zoomSlideIndex}
          onClose={() => setZoomSlideIndex(null)}
        />
      )}

      {/* PAGE & COLLAGE ORGANIZER MODAL */}
      <SketchbookOrganizerModal
        open={organizerOpen}
        entries={filteredEntries.map<OrganizerDrawingSummary>((e) => ({
          id: e.id,
          drawingKey: e.drawingKey,
          title: e.title,
          artistName: e.artistName,
          dateIso: e.dateIso,
          dateLabel: formatShortDateFr(e.dateIso),
          src: e.src,
          refCount: e.references.length,
          category: e.category,
        }))}
        bookLayout={bookLayout}
        bookLinks={bookLinks}
        firestoreConnected={firestoreConnected}
        onClose={() => setOrganizerOpen(false)}
        onSaveOrder={handleSaveOrganizedOrder}
        onToggleForceOwnSpread={handleToggleForceOwnSpread}
        onApplyDateSort={(mode) => {
          onUpdateBookLayout({ sortMode: mode });
          setSpreadIndex(0);
        }}
        onRandomizeCollage={handleRandomizeCollage}
        onStraightenAll={handleStraightenAll}
        onOpenCollageEditor={(drawingKey) => {
          const found = allEntries.find((e) => e.drawingKey === drawingKey);
          if (found) openLinkEditor(found, 'collage');
        }}
      />

      {/* UNIFIED 3-TAB DRAWING STUDIO MODAL: CADRAGE & ZOOM | COLLAGE, TEXTE & STICKERS | RÉFS & ARTISTE */}
      {editingEntry && (
        <SketchbookDrawingStudioModal
          key={editingEntry.drawingKey}
          entry={{
            drawingKey: editingEntry.drawingKey,
            title: editingEntry.title,
            artistName: editingEntry.artistName,
            src: editingEntry.src,
            driveFileId: editingEntry.driveFileId,
            missionId: editingEntry.missionId,
            referenceCount: editingEntry.references.length,
          }}
          initialTab={editorInitialTab}
          initialStyle={resolveEffectiveCollageStyle(
            editingEntry.drawingKey,
            entryOrderIndexMap.get(editingEntry.drawingKey) ?? 0,
            bookLinks[editingEntry.drawingKey],
            bookStyle
          )}
          initialArtistName={bookLinks[editingEntry.drawingKey]?.artistName || editingEntry.artistName}
          initialMissionId={bookLinks[editingEntry.drawingKey]?.missionId || editingEntry.missionId || ''}
          initialRefDriveIds={Array.from(
            new Set([
              ...(bookLinks[editingEntry.drawingKey]?.refDriveFileIds ?? []),
              ...editingEntry.references
                .map((r) => r.driveFileId)
                .filter((id): id is string => Boolean(id)),
            ])
          )}
          artists={artists}
          acceptedMissions={acceptedMissions}
          driveRefFiles={driveRefFiles}
          driveBlobUrls={driveBlobUrls}
          driveToken={driveToken}
          firestoreConnected={firestoreConnected}
          isSaving={isSavingLink}
          isUploadingRef={isUploadingNewRef}
          feedback={linkModalFeedback}
          onUploadRefFile={handleUploadNewRefForEntry}
          onSave={handleSaveEntryStudio}
          onClose={() => setEditingEntryKey(null)}
        />
      )}
    </div>
  );
};
