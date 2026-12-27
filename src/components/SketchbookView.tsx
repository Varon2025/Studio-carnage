import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Cloud,
  ExternalLink,
  ImagePlus,
  LayoutGrid,
  Loader2,
  Maximize2,
  Minimize2,
  Pin,
  RefreshCw,
  Square,
  X,
} from 'lucide-react';
import {
  AcceptedMission,
  Artist,
  ArtistColorKey,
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
} from '../services/googleDrive';
import { GoogleSignInButton } from './GoogleSignInButton';

interface SketchbookViewProps {
  archives: ContestRound[];
  acceptedMissions: AcceptedMission[];
  artists: Artist[];
  activeSession: FamilyProfileSession;
  driveToken: string | null;
  isLoggingIn: boolean;
  onGoogleLogin: () => void;
  onDriveAuthExpired: () => void;
  onQuickSaveDrawing: () => void;
  onOpenArchives: () => void;
  onGoToGenerator: () => void;
}

type BookTypeFilter = 'all' | 'carnage' | 'libre';
type BookDensityMode = 'smart' | 'single';
type BookSortOrder = 'newest' | 'oldest';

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

interface BookLightboxItem {
  src: string;
  title: string;
  subtitle: string;
  note?: string;
  externalUrl?: string;
  isReference?: boolean;
}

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

function extractDatePrefix(raw: string, fallbackIso?: string): string {
  const match = raw.match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  return (fallbackIso || '').slice(0, 10);
}

function titlesLookRelated(a: string, b: string): boolean {
  const ka = extractCoreKey(a);
  const kb = extractCoreKey(b);
  if (!ka || !kb) return false;
  if (ka === kb) return true;
  if (ka.length >= 5 && kb.includes(ka)) return true;
  if (kb.length >= 5 && ka.includes(kb)) return true;
  const wordsA = ka.split(/\s+/).filter((w) => w.length >= 4);
  const wordsB = new Set(kb.split(/\s+/).filter((w) => w.length >= 4));
  const shared = wordsA.filter((w) => wordsB.has(w));
  return shared.length >= 2;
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

function buildBookSpreads(entries: BookEntry[], density: BookDensityMode): BookSpread[] {
  const spreads: BookSpread[] = [{ id: 'cover', kind: 'cover' }];
  let pageCursor = 1;
  let i = 0;

  while (i < entries.length) {
    const current = entries[i];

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

    // Standalone drawings (no references)
    if (density === 'single') {
      const leftEntries = [current];
      const rightEntries: BookEntry[] = [];
      if (i + 1 < entries.length && entries[i + 1].references.length === 0) {
        rightEntries.push(entries[i + 1]);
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
    while (i < entries.length && entries[i].references.length === 0 && soloBatch.length < 4) {
      soloBatch.push(entries[i]);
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

const TAPE_ROTATIONS = ['-rotate-2', 'rotate-1', 'rotate-2', '-rotate-1', '-rotate-2', 'rotate-1'];

export const SketchbookView: React.FC<SketchbookViewProps> = ({
  archives,
  acceptedMissions,
  artists,
  activeSession,
  driveToken,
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
  const [sortOrder, setSortOrder] = useState<BookSortOrder>('newest');

  const [spreadIndex, setSpreadIndex] = useState(0);
  const [turnDirection, setTurnDirection] = useState<'next' | 'prev' | null>(null);
  const [turnAnimNonce, setTurnAnimNonce] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [lightboxItem, setLightboxItem] = useState<BookLightboxItem | null>(null);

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

  // Build unified deduplicated book entries with automatic reference linking
  const allEntries = useMemo<BookEntry[]>(() => {
    const artistColorByName = new Map<string, ArtistColorKey>();
    for (const a of artists) {
      artistColorByName.set(normalizeWordKey(a.name), a.color);
    }

    const collectMatchedReferences = (params: {
      title: string;
      artistName: string;
      dateIso: string;
      driveFileId?: string;
      missionId?: string;
      directRefs?: ReferenceImageItem[];
    }): { refs: BookRefItem[]; matchedMission?: AcceptedMission } => {
      const results: BookRefItem[] = [];
      const seenKeys = new Set<string>();

      const pushRef = (item: BookRefItem) => {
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

      // 1. Direct references stored on the round itself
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
      const normArtist = normalizeWordKey(params.artistName);
      const matchedMission = acceptedMissions.find((mission) => {
        if (params.missionId && mission.id === params.missionId) return true;
        if (params.driveFileId && mission.driveDrawingUrl?.includes(params.driveFileId)) return true;

        const missionArtist = normalizeWordKey(mission.artistName);
        const artistMatches =
          !normArtist ||
          mission.artistId === 'all' ||
          missionArtist === normArtist ||
          missionArtist.includes(normArtist);
        if (!artistMatches) return false;
        return titlesLookRelated(mission.prompt.title, params.title);
      });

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

      // 3. Match against Google Drive dessins/<Prénom>/réf/ files
      const drawingDate = extractDatePrefix(params.title, params.dateIso);
      for (const refFile of driveRefFiles) {
        const refArtist = normalizeWordKey(
          refFile.childFolderName || refFile.appProperties?.artistName || ''
        );
        if (normArtist && refArtist && refArtist !== normArtist) continue;

        const refTitle = refFile.appProperties?.title || refFile.name;
        const refDate = extractDatePrefix(refFile.name, refFile.createdTime);
        const titleMatch =
          titlesLookRelated(refTitle, params.title) || titlesLookRelated(refFile.name, params.title);
        const sameDateLooseMatch =
          Boolean(drawingDate && refDate && drawingDate === refDate) &&
          extractCoreKey(params.title).length >= 3 &&
          extractCoreKey(refFile.name).includes(extractCoreKey(params.title).split(' ')[0]);

        if (titleMatch || sameDateLooseMatch) {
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
        }
      }

      return { refs: results, matchedMission };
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
        const artistName =
          artistObj?.name ||
          participantSnap?.artistName ||
          photo.driveFolderName ||
          'Famille';

        if (photo.driveFileId) {
          localRoundByDriveId.set(photo.driveFileId, {
            round,
            photoCaption: photo.caption,
            artistName,
          });
        }

        const originKey = resolveDrawingOriginKey(round.entryType, round.gameType);
        const title =
          cleanDrawingTitle(round.promptSummary || photo.caption || photo.originalFileName || '') ||
          (originKey === 'free_drawing' ? 'Dessin libre' : GAME_ORIGIN_LABELS[originKey]);

        const { refs, matchedMission } = collectMatchedReferences({
          title,
          artistName,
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
          id: `local-${round.id}-${photo.id}`,
          title,
          artistName,
          artistColor: artistColorByName.get(normalizeWordKey(artistName)),
          dateIso: round.dateIso,
          category,
          originKey,
          originLabel,
          src: photo.dataUrl,
          driveFileId: photo.driveFileId,
          note: round.note || undefined,
          challenges: participantSnap?.challengeTitles,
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
      const artistName =
        file.childFolderName ||
        file.appProperties?.artistName ||
        linkedLocal?.artistName ||
        'Famille';
      const rawTitle = file.appProperties?.title || cleanDrawingTitle(file.name) || 'Dessin';
      const title = cleanDrawingTitle(rawTitle) || rawTitle;
      const dateIso = file.appProperties?.dateIso || file.createdTime || new Date().toISOString();

      const { refs, matchedMission } = collectMatchedReferences({
        title,
        artistName,
        dateIso,
        driveFileId: file.id,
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
        title,
        artistName,
        artistColor: artistColorByName.get(normalizeWordKey(artistName)),
        dateIso,
        category,
        originKey,
        originLabel,
        src: driveBlobUrls[file.id] || '',
        driveFileId: file.id,
        driveWebViewLink: file.webViewLink,
        note: file.appProperties?.note || undefined,
        challenges: matchedMission?.challenges.map((c) => c.title),
        references: refs,
        source: 'drive',
      });
    }

    entries.sort((a, b) => {
      const ta = new Date(a.dateIso).getTime() || 0;
      const tb = new Date(b.dateIso).getTime() || 0;
      return sortOrder === 'newest' ? tb - ta : ta - tb;
    });

    return entries;
  }, [archives, acceptedMissions, artists, driveFiles, driveRefFiles, driveBlobUrls, sortOrder]);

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
    () => buildBookSpreads(filteredEntries, densityMode),
    [filteredEntries, densityMode]
  );

  // Clamp spread index cleanly when filters change
  useEffect(() => {
    setSpreadIndex((prev) => Math.min(prev, Math.max(0, spreads.length - 1)));
  }, [spreads.length]);

  const currentSpread = spreads[spreadIndex] ?? spreads[0];
  const canGoPrev = spreadIndex > 0;
  const canGoNext = spreadIndex < spreads.length - 1;

  const goToSpread = useCallback(
    (targetIndex: number) => {
      const clamped = Math.max(0, Math.min(spreads.length - 1, targetIndex));
      if (clamped === spreadIndex) return;
      setTurnDirection(clamped > spreadIndex ? 'next' : 'prev');
      setTurnAnimNonce((n) => n + 1);
      setSpreadIndex(clamped);
    },
    [spreadIndex, spreads.length]
  );

  const handleNextSpread = useCallback(() => {
    if (canGoNext) goToSpread(spreadIndex + 1);
  }, [canGoNext, goToSpread, spreadIndex]);

  const handlePrevSpread = useCallback(() => {
    if (canGoPrev) goToSpread(spreadIndex - 1);
  }, [canGoPrev, goToSpread, spreadIndex]);

  // Keyboard navigation (← / → / Esc / F)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Escape') {
        if (lightboxItem) {
          setLightboxItem(null);
        } else if (isFullscreen) {
          setIsFullscreen(false);
        }
        return;
      }

      if (lightboxItem) return;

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
  }, [handleNextSpread, handlePrevSpread, goToSpread, spreads.length, isFullscreen, lightboxItem]);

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

  const openEntryLightbox = (entry: BookEntry) => {
    if (!entry.src) return;
    setLightboxItem({
      src: entry.src,
      title: entry.title,
      subtitle: `${entry.artistName} · ${formatShortDateFr(entry.dateIso)} · ${entry.originLabel}`,
      note: entry.note,
      externalUrl: entry.driveWebViewLink,
    });
  };

  const openRefLightbox = (ref: BookRefItem, parentTitle: string) => {
    if (!ref.src && !ref.externalUrl) return;
    setLightboxItem({
      src: ref.src,
      title: ref.label || 'Image de référence',
      subtitle: `Référence pour « ${parentTitle} »`,
      externalUrl: ref.externalUrl,
      isReference: true,
    });
  };

  // Renders a pinned studio reference card around a drawing
  const renderReferencePin = (ref: BookRefItem, idx: number, parentTitle: string) => {
    const rotation = TAPE_ROTATIONS[idx % TAPE_ROTATIONS.length];
    return (
      <button
        key={ref.id}
        type="button"
        onClick={() => openRefLightbox(ref, parentTitle)}
        className={`group relative bg-white p-1.5 sm:p-2 rounded-lg border border-stone-200/90 shadow-sm hover:shadow-md hover:scale-[1.03] hover:z-20 transition-all text-left cursor-pointer ${rotation}`}
      >
        {/* Subtle masking tape accent at top center */}
        <span
          aria-hidden="true"
          className="absolute -top-2 left-1/2 -translate-x-1/2 w-10 h-3 bg-amber-100/85 border border-amber-200/60 rounded-[2px] pointer-events-none"
        />
        <div className="aspect-[4/3] w-full overflow-hidden rounded bg-stone-100 flex items-center justify-center">
          {ref.src ? (
            <img
              src={ref.src}
              alt={ref.label}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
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
    );
  };

  // Renders a single drawing plate inside a gallery spread (multi-drawing or solo page)
  const renderDrawingPlate = (entry: BookEntry, compact: boolean) => {
    const swatch = entry.artistColor ? ARTIST_COLOR_STYLES[entry.artistColor].swatch : 'bg-zinc-800';
    return (
      <figure
        key={entry.id}
        className={`flex flex-col ${compact ? 'gap-2' : 'gap-3 h-full justify-center'}`}
      >
        <button
          type="button"
          onClick={() => openEntryLightbox(entry)}
          className={`group relative w-full bg-white rounded-xl border border-stone-200/90 shadow-xs hover:shadow-md transition-all overflow-hidden flex items-center justify-center p-2 sm:p-3 cursor-pointer ${
            compact ? 'aspect-[4/3] max-h-[255px]' : 'aspect-[4/3] max-h-[470px]'
          }`}
        >
          {entry.src ? (
            <img
              src={entry.src}
              alt={entry.title}
              referrerPolicy="no-referrer"
              className="max-w-full max-h-full object-contain rounded transition-transform duration-300 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 text-stone-400 py-8">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span className="text-xs">Chargement du dessin…</span>
            </div>
          )}
        </button>

        <figcaption className="px-1 space-y-0.5">
          <div className="flex items-baseline justify-between gap-2">
            <h3
              className={`font-display font-bold text-stone-900 truncate ${
                compact ? 'text-sm sm:text-base' : 'text-lg sm:text-xl'
              }`}
            >
              {entry.title}
            </h3>
            <span className="text-[11px] font-mono text-stone-500 whitespace-nowrap shrink-0 tabular-nums">
              {formatShortDateFr(entry.dateIso)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-stone-500">
            <span className="inline-flex items-center gap-1.5 font-semibold text-stone-700">
              <span className={`w-2 h-2 rounded-xs ${swatch}`} aria-hidden="true" />
              {entry.artistName}
            </span>
            <span aria-hidden="true">·</span>
            <span
              className={
                entry.category === 'carnage' ? 'text-blue-700 font-medium' : 'text-emerald-700 font-medium'
              }
            >
              {entry.originLabel}
            </span>
          </div>

          {entry.note && !compact && (
            <p className="text-xs text-stone-600 italic pt-0.5 line-clamp-2">« {entry.note} »</p>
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

    // COVER SPREAD (Page 0)
    if (currentSpread.kind === 'cover') {
      const previewArtworks = filteredEntries.slice(0, 3);
      return (
        <div
          key={`spread-cover-${turnAnimNonce}`}
          className={`relative mx-auto max-w-3xl ${
            turnDirection === 'prev' ? 'animate-book-prev' : turnDirection === 'next' ? 'animate-book-next' : ''
          }`}
        >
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
            aria-label="Ouvrir le book et tourner la première page"
            className="group relative rounded-r-3xl rounded-l-lg overflow-hidden border-2 border-stone-800 bg-stone-900 text-stone-50 shadow-2xl cursor-pointer transition-transform duration-200 hover:translate-y-[-2px]"
          >
            {/* Book cloth spine strip on the left */}
            <div
              aria-hidden="true"
              className="absolute inset-y-0 left-0 w-7 sm:w-10 bg-stone-950 border-r border-stone-700/80 flex flex-col justify-between py-6 items-center"
            >
              <span className="w-1 h-12 rounded-full bg-amber-400/50" />
              <span className="w-1 h-12 rounded-full bg-amber-400/50" />
            </div>

            {/* Subtle paper stack edge on the right */}
            <div
              aria-hidden="true"
              className="absolute inset-y-3 right-0 w-2 bg-gradient-to-l from-stone-200 via-stone-100 to-stone-300 opacity-85"
            />

            <div className="pl-12 sm:pl-16 pr-8 sm:pr-12 py-8 sm:py-12 space-y-8">
              <div className="space-y-2 border-b border-stone-700/80 pb-6">
                <p className="text-xs font-medium text-amber-300 tracking-wide">
                  Cahier de dessin · {filterSubtitle}
                </p>
                <h2 className="font-display font-extrabold text-3xl sm:text-5xl tracking-tight text-white">
                  {bookHeadline}
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-stone-300 pt-1 tabular-nums">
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
                        {filteredEntries.filter((e) => e.references.length > 0).length} avec modèles
                        autour
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Cover inset framed previews */}
              <div className="grid grid-cols-3 gap-3 sm:gap-4">
                {previewArtworks.map((art, idx) => (
                  <div
                    key={art.id}
                    className={`bg-stone-100 rounded-xl p-1.5 sm:p-2 border border-stone-700/60 shadow-md ${
                      idx === 0 ? '-rotate-1' : idx === 2 ? 'rotate-1' : ''
                    }`}
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden rounded bg-white flex items-center justify-center">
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

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <span className="text-xs text-stone-400">
                  Cliquez sur la couverture ou utilisez ← / → pour feuilleter
                </span>
                <span className="inline-flex items-center gap-2 px-5 py-3 min-h-[46px] rounded-xl bg-amber-400 group-hover:bg-amber-300 text-stone-950 text-sm font-extrabold transition-colors">
                  <BookOpen className="w-4 h-4" />
                  <span>Ouvrir le cahier</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </span>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // OPEN DOUBLE-PAGE BOOK FRAME
    return (
      <div className="book-perspective relative mx-auto w-full max-w-6xl">
        {/* Outer hardcover binding backing */}
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="relative rounded-2xl sm:rounded-3xl bg-stone-800 p-2 sm:p-3 shadow-2xl"
        >
          {/* Open paper spread */}
          <div
            key={`${currentSpread.id}-${turnAnimNonce}`}
            className={`relative sketchbook-paper rounded-xl sm:rounded-2xl border border-stone-300/90 overflow-hidden min-h-[520px] sm:min-h-[600px] flex flex-col justify-between ${
              turnDirection === 'next'
                ? 'animate-book-next'
                : turnDirection === 'prev'
                  ? 'animate-book-prev'
                  : ''
            }`}
          >
            {/* Animated translucent turning leaf overlay */}
            {turnDirection && (
              <div
                key={`leaf-${turnAnimNonce}`}
                aria-hidden="true"
                className={`hidden lg:block pointer-events-none absolute inset-y-0 z-30 w-1/2 bg-gradient-to-r from-[#f8f4ea] via-[#fcfaf5] to-[#ede5d5] shadow-xl ${
                  turnDirection === 'next'
                    ? 'right-0 book-leaf-next border-l border-stone-300/60'
                    : 'left-0 book-leaf-prev border-r border-stone-300/60'
                }`}
              />
            )}

            {/* Central realistic spine shadow on desktop double-page spread */}
            <div
              aria-hidden="true"
              className="hidden lg:block pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-12 sketchbook-spine-shadow z-10"
            />

            {/* SPREAD CONTENT */}
            <div className="relative z-10 flex-1 p-5 sm:p-8 lg:p-10">
              {currentSpread.kind === 'feature_with_refs' ? (
                /* FEATURE SPREAD: Drawing centered/prominent with its reference images arranged AROUND it */
                (() => {
                  const { entry } = currentSpread;
                  const refs = entry.references;
                  // Distribute references cleanly around the central drawing
                  const leftRefs = refs.filter((_, idx) => idx % 2 === 0).slice(0, 3);
                  const rightRefs = refs.filter((_, idx) => idx % 2 === 1).slice(0, 3);
                  const overflowBottomRefs = refs.slice(6);
                  const swatch = entry.artistColor
                    ? ARTIST_COLOR_STYLES[entry.artistColor].swatch
                    : 'bg-zinc-800';

                  return (
                    <div className="space-y-6 h-full flex flex-col justify-center">
                      {/* Spread top editorial line */}
                      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-stone-200/80 pb-3">
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-stone-800">
                              <span className={`w-2 h-2 rounded-xs ${swatch}`} aria-hidden="true" />
                              {entry.artistName}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                entry.category === 'carnage'
                                  ? 'text-blue-700 font-semibold'
                                  : 'text-emerald-700 font-semibold'
                              }
                            >
                              {entry.originLabel}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{formatShortDateFr(entry.dateIso)}</span>
                          </div>
                          <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-stone-950">
                            {entry.title}
                          </h2>
                        </div>
                        <span className="text-xs font-medium text-stone-500 tabular-nums">
                          {refs.length} référence{refs.length > 1 ? 's' : ''} autour du dessin
                        </span>
                      </div>

                      {/* Surround layout: Left Refs — Hero Finished Drawing — Right Refs */}
                      <div
                        className={`grid grid-cols-1 gap-5 items-center ${
                          rightRefs.length > 0
                            ? 'lg:grid-cols-12'
                            : 'lg:grid-cols-12'
                        }`}
                      >
                        {/* Left reference column */}
                        <div
                          className={`${
                            rightRefs.length > 0 ? 'lg:col-span-3' : 'lg:col-span-4'
                          } grid grid-cols-2 lg:grid-cols-1 gap-4 order-2 lg:order-1`}
                        >
                          {leftRefs.map((ref, idx) =>
                            renderReferencePin(ref, idx * 2, entry.title)
                          )}
                        </div>

                        {/* Central Hero Drawing */}
                        <div
                          className={`${
                            rightRefs.length > 0 ? 'lg:col-span-6' : 'lg:col-span-8'
                          } order-1 lg:order-2 flex flex-col items-center gap-3`}
                        >
                          <button
                            type="button"
                            onClick={() => openEntryLightbox(entry)}
                            className="group relative w-full bg-white rounded-2xl border-2 border-stone-200/90 shadow-md hover:shadow-xl transition-all p-3 sm:p-4 flex items-center justify-center min-h-[280px] sm:min-h-[380px] max-h-[500px] cursor-pointer"
                          >
                            {entry.src ? (
                              <img
                                src={entry.src}
                                alt={entry.title}
                                referrerPolicy="no-referrer"
                                className="max-w-full max-h-[460px] object-contain rounded-lg transition-transform duration-300 group-hover:scale-[1.015]"
                              />
                            ) : (
                              <div className="flex flex-col items-center gap-2 text-stone-400">
                                <Loader2 className="w-6 h-6 animate-spin" />
                                <span className="text-xs">Chargement du dessin…</span>
                              </div>
                            )}
                          </button>

                          {(entry.note || (entry.challenges && entry.challenges.length > 0)) && (
                            <div className="text-center space-y-1 max-w-lg">
                              {entry.challenges && entry.challenges.length > 0 && (
                                <p className="text-xs text-stone-600">
                                  Défis : {entry.challenges.join(' · ')}
                                </p>
                              )}
                              {entry.note && (
                                <p className="text-xs text-stone-500 italic">« {entry.note} »</p>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Right reference column (when ≥ 2 refs) */}
                        {rightRefs.length > 0 && (
                          <div className="lg:col-span-3 grid grid-cols-2 lg:grid-cols-1 gap-4 order-3">
                            {rightRefs.map((ref, idx) =>
                              renderReferencePin(ref, idx * 2 + 1, entry.title)
                            )}
                          </div>
                        )}
                      </div>

                      {/* Additional references neatly along the bottom edge if more than 6 */}
                      {overflowBottomRefs.length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-stone-200/70">
                          {overflowBottomRefs.map((ref, idx) =>
                            renderReferencePin(ref, idx + 6, entry.title)
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()
              ) : (
                /* GALLERY DOUBLE-PAGE SPREAD: Multiple solo drawings harmoniously composed */
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-14 h-full items-stretch">
                  {/* Left Page */}
                  <div
                    className={`flex flex-col justify-center ${
                      currentSpread.leftEntries.length > 1 ? 'gap-6' : ''
                    }`}
                  >
                    {currentSpread.leftEntries.map((entry) =>
                      renderDrawingPlate(entry, currentSpread.leftEntries.length > 1)
                    )}
                  </div>

                  {/* Right Page */}
                  <div
                    className={`flex flex-col justify-center border-t border-stone-200/80 pt-7 lg:border-t-0 lg:pt-0 ${
                      currentSpread.rightEntries.length > 1 ? 'gap-6' : ''
                    }`}
                  >
                    {currentSpread.rightEntries.length > 0 ? (
                      currentSpread.rightEntries.map((entry) =>
                        renderDrawingPlate(entry, currentSpread.rightEntries.length > 1)
                      )
                    ) : (
                      /* Quiet sketchbook end-page colophon when odd number of drawings */
                      <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center px-6 py-10 space-y-4 border border-dashed border-stone-300/80 rounded-2xl bg-stone-50/50">
                        <BookOpen className="w-7 h-7 text-stone-400" />
                        <div className="space-y-1 max-w-xs">
                          <p className="font-display font-bold text-lg text-stone-800">
                            Page prête pour le prochain dessin
                          </p>
                          <p className="text-xs text-stone-500 leading-relaxed">
                            Ajoutez un nouveau dessin libre ou relevez un défi Atelier Carnage pour
                            remplir la suite du cahier.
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
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Paper Folio Strip with Page Corners */}
            <div className="relative z-10 px-5 sm:px-8 py-3 border-t border-stone-200/70 flex items-center justify-between text-[11px] font-mono text-stone-500 tabular-nums">
              <button
                type="button"
                onClick={handlePrevSpread}
                disabled={!canGoPrev}
                className="inline-flex items-center gap-1.5 py-1 pr-2 hover:text-stone-950 disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-default"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>p. {String(currentSpread.pageStart).padStart(2, '0')}</span>
              </button>

              <span className="font-sans text-[11px] text-stone-400 truncate max-w-[180px] sm:max-w-none">
                {bookHeadline} · {filterSubtitle}
              </span>

              <button
                type="button"
                onClick={handleNextSpread}
                disabled={!canGoNext}
                className="inline-flex items-center gap-1.5 py-1 pl-2 hover:text-stone-950 disabled:opacity-35 transition-colors cursor-pointer disabled:cursor-default"
              >
                <span>p. {String(currentSpread.pageEnd).padStart(2, '0')}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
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
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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

        {/* Layout Density & Sort Controls */}
        <div className="flex flex-wrap items-center gap-2">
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
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                densityMode === 'smart'
                  ? 'bg-white text-zinc-950 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Multi-dessins</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDensityMode('single');
                setSpreadIndex(0);
              }}
              title="1 grand dessin par page"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                densityMode === 'single'
                  ? 'bg-white text-zinc-950 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              <Square className="w-3.5 h-3.5" />
              <span>1 par page</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setSortOrder((s) => (s === 'newest' ? 'oldest' : 'newest'))}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-zinc-50 hover:bg-zinc-100 border border-zinc-200 text-xs font-semibold text-zinc-700 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5 text-zinc-500" />
            <span>{sortOrder === 'newest' ? 'Plus récents' : 'Chronologique'}</span>
          </button>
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

      {/* HIGH-RES LIGHTBOX FOR ANY DRAWING OR REFERENCE IMAGE */}
      {lightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title}
          onClick={() => setLightboxItem(null)}
          className="fixed inset-0 z-[60] bg-black/90 backdrop-blur-xs flex flex-col items-center justify-center p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-5xl w-full flex flex-col items-center gap-4"
          >
            <div className="w-full flex items-center justify-between gap-4 text-white">
              <div className="min-w-0">
                <p className="text-xs text-stone-300 truncate">{lightboxItem.subtitle}</p>
                <h3 className="font-display font-bold text-lg sm:text-xl truncate">
                  {lightboxItem.title}
                </h3>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {lightboxItem.externalUrl && (
                  <a
                    href={lightboxItem.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Ouvrir source</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setLightboxItem(null)}
                  aria-label="Fermer l’aperçu"
                  className="w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="w-full bg-stone-950/60 rounded-2xl p-2 sm:p-4 flex items-center justify-center max-h-[78vh]">
              {lightboxItem.src ? (
                <img
                  src={lightboxItem.src}
                  alt={lightboxItem.title}
                  referrerPolicy="no-referrer"
                  className="max-w-full max-h-[74vh] object-contain rounded-lg shadow-2xl"
                />
              ) : (
                <div className="py-12 px-6 text-center space-y-4 text-stone-200">
                  <Pin className="w-8 h-8 text-amber-300 mx-auto" />
                  <p className="text-sm">
                    Cette référence est enregistrée sous forme de lien web externe.
                  </p>
                  {lightboxItem.externalUrl && (
                    <a
                      href={lightboxItem.externalUrl}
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
            </div>

            {lightboxItem.note && (
              <p className="text-sm text-stone-300 italic text-center max-w-2xl">
                « {lightboxItem.note} »
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
