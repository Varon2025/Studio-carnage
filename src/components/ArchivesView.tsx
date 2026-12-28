import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  Camera,
  Check,
  Clock,
  Cloud,
  CloudUpload,
  Dices,
  Download,
  ExternalLink,
  FolderOpen,
  ImagePlus,
  Loader2,
  Lock,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import {
  AcceptedMission,
  AiPhotoAward,
  Artist,
  ContestRound,
  DrawingOriginKey,
  FamilyProfileSession,
  MissionUploadPrefill,
  ReferenceImageItem,
  SavedDrawingPhoto,
} from '../types';
import { compressImageFile } from '../utils/storage';
import {
  buildDatedDrawingFilename,
  deleteDriveDrawing,
  DriveAuthError,
  DriveChildFolder,
  DriveDrawingFile,
  fetchDriveImageBlobUrl,
  GAME_ORIGIN_LABELS,
  listDriveDrawings,
  resolveDrawingOriginKey,
  uploadDrawingToDrive,
  uploadMissionReferencesToDrive,
} from '../services/googleDrive';
import { GoogleSignInButton } from './GoogleSignInButton';
import { formatDurationCompact } from './ContestView';
import { GeminiPhotoAwardsPanel } from './GeminiPhotoAwardsPanel';

interface ArchivesViewProps {
  archives: ContestRound[];
  artists: Artist[];
  activeSession: FamilyProfileSession;
  driveToken: string | null;
  driveUserEmail: string | null;
  isCheckingAuth: boolean;
  isLoggingIn: boolean;
  authNotice: string | null;
  autoOpenUploader?: boolean;
  onAutoOpenUploaderConsumed?: () => void;
  acceptedMissions?: AcceptedMission[];
  missionPrefill?: MissionUploadPrefill | null;
  onMissionPrefillConsumed?: () => void;
  onMissionDrawingUploaded?: (
    missionId: string,
    driveLinks?: { driveRefFolderUrl?: string; driveDrawingUrl?: string }
  ) => void;
  onOpenProfileSwitcher: () => void;
  onGoogleLogin: () => void;
  onGoogleLogout: () => void;
  onDriveAuthExpired: () => void;
  onSaveFreeDrawing: (round: ContestRound) => void;
  onDeleteRound: (roundId: string) => void;
  onMarkPhotoUploadedToDrive: (
    roundId: string,
    photoId: string,
    driveFileId: string,
    driveFileName?: string,
    driveFolderName?: string
  ) => void;
  onUpdateRoundAiAwards?: (roundId: string, awards: AiPhotoAward[]) => void;
  onOpenSketchbook?: () => void;
  onGoToGenerator: () => void;
}

interface LightboxItem {
  src: string;
  caption: string;
  sublabel?: string;
}

const AWARD_LABELS: Record<'creativity' | 'laughter' | 'challenge', string> = {
  creativity: 'Coup de cœur Créativité',
  laughter: 'Roi / Reine du Fou Rire',
  challenge: 'Maître du Défi Carnage',
};

function formatDateFr(iso: string): string {
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export const ArchivesView: React.FC<ArchivesViewProps> = ({
  archives,
  artists,
  activeSession,
  driveToken,
  driveUserEmail,
  isCheckingAuth,
  isLoggingIn,
  authNotice,
  autoOpenUploader = false,
  onAutoOpenUploaderConsumed,
  acceptedMissions = [],
  missionPrefill = null,
  onMissionPrefillConsumed,
  onMissionDrawingUploaded,
  onOpenProfileSwitcher,
  onGoogleLogin,
  onGoogleLogout,
  onDriveAuthExpired,
  onSaveFreeDrawing,
  onDeleteRound,
  onMarkPhotoUploadedToDrive,
  onUpdateRoundAiAwards,
  onOpenSketchbook,
  onGoToGenerator,
}) => {
  const isParent = activeSession.role === 'parent';
  const activeChildId = activeSession.role === 'child' ? activeSession.artistId : null;
  const activePlayerId =
    activeSession.role === 'child' ? activeSession.artistId : activeSession.artistId ?? null;
  const activeChildArtist = activeChildId
    ? artists.find((a) => a.id === activeChildId) ?? null
    : null;

  const [lightboxItem, setLightboxItem] = useState<LightboxItem | null>(null);
  const [originFilter, setOriginFilter] = useState<'all' | DrawingOriginKey>('all');
  const [artistFilter, setArtistFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Standalone drawing uploader state ("sans aucun objectif" or tagged to a game)
  const [showUploader, setShowUploader] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadOrigin, setUploadOrigin] = useState<DrawingOriginKey>('free_drawing');
  const [uploadArtistId, setUploadArtistId] = useState<string>(
    activePlayerId ?? artists[0]?.id ?? 'collective'
  );

  useEffect(() => {
    if (activePlayerId) {
      setUploadArtistId(activePlayerId);
    }
  }, [activePlayerId]);

  const [linkedMissionId, setLinkedMissionId] = useState<string | null>(null);
  const [linkedMissionRefs, setLinkedMissionRefs] = useState<ReferenceImageItem[]>([]);
  const [linkedMissionSummary, setLinkedMissionSummary] = useState<string>('');
  const [saveRefsToDrive, setSaveRefsToDrive] = useState(true);

  useEffect(() => {
    if (missionPrefill) {
      setShowUploader(true);
      setUploadTitle(missionPrefill.title);
      setUploadOrigin(missionPrefill.gameType);
      setLinkedMissionId(missionPrefill.missionId);
      const matched = acceptedMissions.find((m) => m.id === missionPrefill.missionId);
      const refs =
        missionPrefill.referenceImages && missionPrefill.referenceImages.length > 0
          ? missionPrefill.referenceImages
          : matched?.referenceImages ?? [];
      setLinkedMissionRefs(refs);
      setLinkedMissionSummary(
        missionPrefill.expectedSummary || matched?.expectedSummary || ''
      );
      setSaveRefsToDrive(true);
      if (missionPrefill.artistId) {
        setUploadArtistId(missionPrefill.artistId);
      } else if (activeChildId) {
        setUploadArtistId(activeChildId);
      }
      onMissionPrefillConsumed?.();
      return;
    }

    if (autoOpenUploader) {
      setShowUploader(true);
      setUploadOrigin('free_drawing');
      setLinkedMissionId(null);
      setLinkedMissionRefs([]);
      setLinkedMissionSummary('');
      if (activeChildId) {
        setUploadArtistId(activeChildId);
      }
      onAutoOpenUploaderConsumed?.();
    }
  }, [
    missionPrefill,
    acceptedMissions,
    autoOpenUploader,
    activeChildId,
    onMissionPrefillConsumed,
    onAutoOpenUploaderConsumed,
  ]);

  const [uploadNote, setUploadNote] = useState('');
  const [uploadPhotos, setUploadPhotos] = useState<SavedDrawingPhoto[]>([]);
  const [uploadToDrive, setUploadToDrive] = useState(true);
  const [isSubmittingUpload, setIsSubmittingUpload] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadNotice, setUploadNotice] = useState('');

  // Live Google Drive "dessins" gallery state (supports per-child subfolders)
  const [driveFiles, setDriveFiles] = useState<DriveDrawingFile[]>([]);
  const [driveChildFolders, setDriveChildFolders] = useState<DriveChildFolder[]>([]);
  const [driveFolderUrl, setDriveFolderUrl] = useState<string | null>(null);
  const [isLoadingDrive, setIsLoadingDrive] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [driveBlobUrls, setDriveBlobUrls] = useState<Record<string, string>>({});
  const blobUrlsRef = useRef<Record<string, string>>({});

  // Syncing local photos to Drive
  const [uploadingPhotoId, setUploadingPhotoId] = useState<string | null>(null);
  const [isSyncingAll, setIsSyncingAll] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  // Explicit confirmation modal for destructive Google Drive delete
  const [pendingDeleteDriveFile, setPendingDeleteDriveFile] = useState<DriveDrawingFile | null>(
    null
  );
  const [isDeletingDriveFile, setIsDeletingDriveFile] = useState(false);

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

  const loadDriveGallery = useCallback(
    async (token: string) => {
      setIsLoadingDrive(true);
      setDriveError(null);
      try {
        const { folderUrl, childFolders, files } = await listDriveDrawings(token);
        setDriveFolderUrl(folderUrl);
        setDriveChildFolders(childFolders);
        setDriveFiles(files);

        // Fetch authenticated image previews in small parallel batches
        const nextMap: Record<string, string> = {};
        const prevMap = blobUrlsRef.current;

        // Reuse already fetched blob URLs for unchanged file IDs
        const toFetch: DriveDrawingFile[] = [];
        for (const file of files) {
          if (prevMap[file.id]) {
            nextMap[file.id] = prevMap[file.id];
          } else {
            toFetch.push(file);
          }
        }

        // Revoke stale blob URLs no longer in the list
        for (const [id, url] of Object.entries(prevMap)) {
          if (!nextMap[id]) {
            URL.revokeObjectURL(url);
          }
        }

        blobUrlsRef.current = nextMap;
        setDriveBlobUrls({ ...nextMap });

        // Load missing previews (limit concurrency cleanly)
        for (let i = 0; i < toFetch.length; i += 4) {
          const chunk = toFetch.slice(i, i + 4);
          await Promise.all(
            chunk.map(async (file) => {
              try {
                const url = await fetchDriveImageBlobUrl(token, file.id);
                blobUrlsRef.current[file.id] = url;
              } catch (err) {
                if (err instanceof DriveAuthError) {
                  throw err;
                }
              }
            })
          );
          setDriveBlobUrls({ ...blobUrlsRef.current });
        }
      } catch (err) {
        if (err instanceof DriveAuthError) {
          onDriveAuthExpired();
          setDriveError('Votre session Google Drive a expiré. Reconnectez-vous pour afficher le dossier « dessins ».');
        } else {
          setDriveError(
            'Impossible de lire le dossier « dessins » sur Google Drive pour le moment.'
          );
        }
      } finally {
        setIsLoadingDrive(false);
      }
    },
    [onDriveAuthExpired]
  );

  useEffect(() => {
    if (driveToken) {
      loadDriveGallery(driveToken);
    } else {
      setDriveFiles([]);
      setDriveChildFolders([]);
      setDriveFolderUrl(null);
      setDriveError(null);
      revokeAllBlobUrls();
    }
  }, [driveToken, loadDriveGallery, revokeAllBlobUrls]);

  const totalTrophies = archives.reduce((acc, r) => acc + r.awards.length, 0);
  const totalPhotos = archives.reduce((acc, r) => acc + r.photos.length, 0);

  const getArtistName = (id: string, round: ContestRound): string => {
    const live = artists.find((a) => a.id === id);
    if (live) return live.name;
    const snap = round.participantSummaries.find((p) => p.artistId === id);
    return snap?.artistName ?? 'Artiste';
  };

  const handleSelectFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadError('');
    setUploadNotice('');

    const remaining = Math.max(0, 6 - uploadPhotos.length);
    const chosen = Array.from(files).slice(0, remaining);

    try {
      const processed: SavedDrawingPhoto[] = [];
      const selectedArtist = artists.find((a) => a.id === uploadArtistId);
      for (const file of chosen) {
        const dataUrl = await compressImageFile(file, 960);
        processed.push({
          id: `free-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          artistId: selectedArtist?.id,
          originalFileName: file.name,
          caption: selectedArtist
            ? `Dessin de ${selectedArtist.name}`
            : file.name.replace(/\.[^/.]+$/, ''),
          dataUrl,
        });
      }
      setUploadPhotos((prev) => [...prev, ...processed]);
    } catch {
      setUploadError('Impossible de charger cette image. Essayez un fichier JPG ou PNG.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmitFreeDrawing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadPhotos.length === 0) {
      setUploadError('Prenez ou choisissez au moins une photo de dessin à sauvegarder.');
      return;
    }

    setIsSubmittingUpload(true);
    setUploadError('');
    setUploadNotice('');

    const roundId = `entry-${Date.now()}`;
    const dateIso = new Date().toISOString();
    const selectedArtist = artists.find((a) => a.id === uploadArtistId);
    const artistLabel = selectedArtist ? selectedArtist.name : 'Collectif';
    const isFreeEntry = uploadOrigin === 'free_drawing';
    const title = uploadTitle.trim() || (isFreeEntry ? 'Dessin libre' : GAME_ORIGIN_LABELS[uploadOrigin]);
    const note = uploadNote.trim();

    let savedPhotos: SavedDrawingPhoto[] = uploadPhotos.map((p) => ({
      ...p,
      artistId: selectedArtist?.id,
      caption: selectedArtist
        ? uploadTitle.trim()
          ? `${selectedArtist.name} · ${title}`
          : p.originalFileName
            ? `${selectedArtist.name} · ${p.originalFileName.replace(/\.[^/.]+$/, '')}`
            : `Dessin de ${selectedArtist.name}`
        : title,
    }));

    let uploadedToDriveCount = 0;
    let driveFailureNote = '';
    let driveDrawingUrl = '';
    let driveRefFolderUrl = '';
    let refUploadedCount = 0;

    if (driveToken && uploadToDrive) {
      try {
        const enriched: SavedDrawingPhoto[] = [];
        for (const photo of savedPhotos) {
          const uploaded = await uploadDrawingToDrive(driveToken, {
            dataUrl: photo.dataUrl,
            title: uploadTitle.trim() || title,
            originalFileName: photo.originalFileName,
            artistName: artistLabel,
            entryType: isFreeEntry ? 'free_drawing' : 'contest',
            gameType: isFreeEntry ? undefined : uploadOrigin,
            roundId,
            missionId: linkedMissionId || undefined,
            dateIso,
            note,
          });
          if (!driveDrawingUrl) {
            driveDrawingUrl =
              uploaded.webViewLink || `https://drive.google.com/file/d/${uploaded.id}/view`;
          }
          enriched.push({
            ...photo,
            driveFileId: uploaded.id,
            driveFileName: uploaded.name,
            driveFolderName: uploaded.childFolderName,
          });
          uploadedToDriveCount += 1;
        }
        savedPhotos = enriched;

        // Also archive linked mission's reference images & Pinterest/web links into dessins/<Prénom>/réf/
        if (saveRefsToDrive && linkedMissionRefs.length > 0) {
          try {
            const refRes = await uploadMissionReferencesToDrive(driveToken, {
              artistName: artistLabel,
              missionTitle: uploadTitle.trim() || title,
              missionId: linkedMissionId || undefined,
              dateIso,
              expectedSummary: linkedMissionSummary,
              references: linkedMissionRefs,
            });
            driveRefFolderUrl = refRes.refFolderUrl;
            refUploadedCount = refRes.uploadedFilesCount;
          } catch (refErr) {
            if (refErr instanceof DriveAuthError) {
              throw refErr;
            }
            console.warn('[Google Drive] Failed to archive references into /réf:', refErr);
          }
        }
      } catch (err) {
        if (err instanceof DriveAuthError) {
          onDriveAuthExpired();
          driveFailureNote =
            ' Sauvegardé sur cet appareil, mais la session Google Drive a expiré — reconnectez-vous pour l’envoyer sur Drive.';
        } else {
          driveFailureNote =
            ' Sauvegardé sur cet appareil, mais l’envoi vers Google Drive a échoué (vous pouvez réessayer depuis la galerie).';
        }
      }
    }

    const entry: ContestRound = {
      id: roundId,
      entryType: isFreeEntry ? 'free_drawing' : 'contest',
      gameType: isFreeEntry ? undefined : uploadOrigin,
      dateIso,
      durationMinutes: 0,
      durationSeconds: 0,
      distributionMode: 'shared_identical',
      promptSummary: title,
      participantSummaries: selectedArtist
        ? [
            {
              artistId: selectedArtist.id,
              artistName: selectedArtist.name,
              artistAge: selectedArtist.age,
              promptTitle: title,
              challengeTitles: [],
            },
          ]
        : [
            {
              artistId: 'collective',
              artistName: 'Collectif',
              artistAge: 0,
              promptTitle: title,
              challengeTitles: [],
            },
          ],
      eventsTriggered: [],
      awards: [],
      photos: savedPhotos,
      missionId: linkedMissionId || undefined,
      referenceImages: linkedMissionRefs.length > 0 ? linkedMissionRefs : undefined,
      note,
    };

    onSaveFreeDrawing(entry);
    if (linkedMissionId) {
      onMissionDrawingUploaded?.(linkedMissionId, {
        driveRefFolderUrl: driveRefFolderUrl || undefined,
        driveDrawingUrl: driveDrawingUrl || undefined,
      });
      setLinkedMissionId(null);
      setLinkedMissionRefs([]);
      setLinkedMissionSummary('');
    }
    setUploadTitle('');
    setUploadOrigin('free_drawing');
    setUploadNote('');
    setUploadPhotos([]);
    setShowUploader(false);
    setIsSubmittingUpload(false);

    if (uploadedToDriveCount > 0 && driveToken) {
      const refSuffix =
        refUploadedCount > 0
          ? ` + ${refUploadedCount} fichier${refUploadedCount > 1 ? 's' : ''} de référence archivé${
              refUploadedCount > 1 ? 's' : ''
            } dans « dessins / ${artistLabel} / réf » !`
          : ' !';
      setUploadNotice(
        `${uploadedToDriveCount} dessin${uploadedToDriveCount > 1 ? 's' : ''} classé${
          uploadedToDriveCount > 1 ? 's' : ''
        } dans Google Drive « dessins / ${artistLabel} » avec la date devant${refSuffix}`
      );
      loadDriveGallery(driveToken);
    } else {
      setUploadNotice(`Dessin sauvegardé dans la galerie locale !${driveFailureNote}`);
    }
  };

  const handleUploadLocalPhotoToDrive = async (round: ContestRound, photo: SavedDrawingPhoto) => {
    if (!driveToken) return;
    setUploadingPhotoId(photo.id);
    setSyncNotice(null);

    try {
      const artistName = photo.artistId
        ? getArtistName(photo.artistId, round)
        : round.participantSummaries[0]?.artistName || 'Famille';
      const uploaded = await uploadDrawingToDrive(driveToken, {
        dataUrl: photo.dataUrl,
        title: round.promptSummary || 'Dessin libre',
        originalFileName: photo.originalFileName,
        artistName,
        entryType: round.entryType ?? 'contest',
        gameType: round.gameType,
        roundId: round.id,
        dateIso: round.dateIso,
        note: round.note,
      });
      onMarkPhotoUploadedToDrive(
        round.id,
        photo.id,
        uploaded.id,
        uploaded.name,
        uploaded.childFolderName
      );
      setSyncNotice(
        `Dessin classé dans Google Drive « dessins / ${uploaded.childFolderName || artistName} » (${uploaded.name}) !`
      );
      loadDriveGallery(driveToken);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        onDriveAuthExpired();
        setSyncNotice('Session Google Drive expirée. Reconnectez-vous pour synchroniser.');
      } else {
        setSyncNotice('Impossible d’envoyer cette photo sur Google Drive pour le moment.');
      }
    } finally {
      setUploadingPhotoId(null);
    }
  };

  const pendingLocalPhotos = archives.flatMap((round) =>
    round.photos
      .filter((photo) => !photo.driveFileId)
      .map((photo) => ({ round, photo }))
  );

  const handleSyncAllPendingToDrive = async () => {
    if (!driveToken || pendingLocalPhotos.length === 0 || isSyncingAll) return;
    setIsSyncingAll(true);
    setSyncNotice(null);
    let syncedCount = 0;

    try {
      for (const { round, photo } of pendingLocalPhotos) {
        const artistName = photo.artistId
          ? getArtistName(photo.artistId, round)
          : round.participantSummaries[0]?.artistName || 'Famille';
        const uploaded = await uploadDrawingToDrive(driveToken, {
          dataUrl: photo.dataUrl,
          title: round.promptSummary || 'Dessin libre',
          originalFileName: photo.originalFileName,
          artistName,
          entryType: round.entryType ?? 'contest',
          gameType: round.gameType,
          roundId: round.id,
          dateIso: round.dateIso,
          note: round.note,
        });
        onMarkPhotoUploadedToDrive(
          round.id,
          photo.id,
          uploaded.id,
          uploaded.name,
          uploaded.childFolderName
        );
        syncedCount += 1;
      }
      setSyncNotice(
        `${syncedCount} dessin${syncedCount > 1 ? 's' : ''} synchronisé${
          syncedCount > 1 ? 's' : ''
        } et classé${syncedCount > 1 ? 's' : ''} par enfant dans Google Drive !`
      );
      loadDriveGallery(driveToken);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        onDriveAuthExpired();
        setSyncNotice('Session Google Drive expirée pendant la synchronisation.');
      } else {
        setSyncNotice(
          syncedCount > 0
            ? `${syncedCount} dessin(s) synchronisé(s), mais un envoi a échoué. Réessayez.`
            : 'Impossible de synchroniser les dessins vers Google Drive pour le moment.'
        );
      }
    } finally {
      setIsSyncingAll(false);
    }
  };

  const handleDownloadLocalPhoto = (round: ContestRound, photo: SavedDrawingPhoto) => {
    const rawName =
      photo.driveFileName ||
      buildDatedDrawingFilename(
        round.promptSummary && round.promptSummary.toLowerCase() !== 'dessin libre'
          ? round.promptSummary
          : photo.originalFileName || photo.caption || 'dessin',
        round.dateIso,
        'jpg'
      );
    const link = document.createElement('a');
    link.href = photo.dataUrl;
    link.download = rawName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleConfirmDeleteDriveFile = async () => {
    if (!driveToken || !pendingDeleteDriveFile) return;
    setIsDeletingDriveFile(true);
    try {
      await deleteDriveDrawing(driveToken, pendingDeleteDriveFile.id);
      const removedId = pendingDeleteDriveFile.id;
      setDriveFiles((prev) => prev.filter((f) => f.id !== removedId));
      if (blobUrlsRef.current[removedId]) {
        URL.revokeObjectURL(blobUrlsRef.current[removedId]);
        delete blobUrlsRef.current[removedId];
        setDriveBlobUrls({ ...blobUrlsRef.current });
      }
      setPendingDeleteDriveFile(null);
    } catch (err) {
      if (err instanceof DriveAuthError) {
        onDriveAuthExpired();
      } else {
        setDriveError('Impossible de supprimer ce fichier sur Google Drive.');
      }
      setPendingDeleteDriveFile(null);
    } finally {
      setIsDeletingDriveFile(false);
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const selectedArtistObj = artists.find((a) => a.id === artistFilter);

  const filteredArchives = archives.filter((round) => {
    const roundOrigin = resolveDrawingOriginKey(round.entryType, round.gameType);
    if (originFilter !== 'all' && roundOrigin !== originFilter) return false;
    if (artistFilter !== 'all') {
      const inParticipants = round.participantSummaries.some((p) => p.artistId === artistFilter);
      const inPhotos = round.photos.some((p) => p.artistId === artistFilter);
      if (!inParticipants && !inPhotos) return false;
    }
    if (normalizedQuery) {
      const hay = [
        round.promptSummary,
        round.note,
        GAME_ORIGIN_LABELS[roundOrigin],
        round.dateIso.slice(0, 10),
        ...round.participantSummaries.map((p) => p.artistName),
        ...round.photos.map((p) => `${p.caption} ${p.driveFileName || ''} ${p.originalFileName || ''}`),
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(normalizedQuery)) return false;
    }
    return true;
  });

  const filteredDriveFiles = driveFiles.filter((file) => {
    const fileOrigin = resolveDrawingOriginKey(
      file.appProperties?.entryType,
      file.appProperties?.gameMode
    );
    if (originFilter !== 'all' && fileOrigin !== originFilter) return false;
    if (artistFilter !== 'all' && selectedArtistObj) {
      const folderOrArtist = (
        file.childFolderName ||
        file.appProperties?.artistName ||
        ''
      ).toLowerCase();
      if (folderOrArtist !== selectedArtistObj.name.trim().toLowerCase()) {
        return false;
      }
    }
    if (normalizedQuery) {
      const hay = [
        file.name,
        file.childFolderName || '',
        file.appProperties?.artistName || '',
        file.appProperties?.title || '',
        file.appProperties?.gameModeLabel || GAME_ORIGIN_LABELS[fileOrigin],
        file.appProperties?.note || '',
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(normalizedQuery)) return false;
    }
    return true;
  });

  const previewArtistName =
    artists.find((a) => a.id === uploadArtistId)?.name || 'Collectif';
  const previewBaseName =
    uploadTitle.trim() ||
    uploadPhotos[0]?.originalFileName ||
    (uploadOrigin === 'free_drawing' ? 'mon-dessin' : GAME_ORIGIN_LABELS[uploadOrigin]);
  const previewFileName = buildDatedDrawingFilename(previewBaseName);

  return (
    <div className="space-y-8">
      {/* Header & Summary Strip */}
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-zinc-500">Galerie familiale & Google Drive</p>
          <h1 className="text-3xl font-extrabold text-zinc-950">Archives des dessins</h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 pt-1 tabular-nums">
            <span>
              {archives.length} souvenir{archives.length > 1 ? 's' : ''} local
              {archives.length > 1 ? 'aux' : ''}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {totalPhotos} photo{totalPhotos > 1 ? 's' : ''}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {totalTrophies} trophée{totalTrophies > 1 ? 's' : ''}
            </span>
            {driveToken && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-blue-700 font-medium">
                  {driveFiles.length} sur Drive « dessins »
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onOpenSketchbook && (
            <button
              type="button"
              onClick={onOpenSketchbook}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              Feuilleter Mon Book
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setShowUploader((v) => !v);
              setUploadNotice('');
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ImagePlus className="w-4 h-4" />
            {showUploader ? 'Fermer l’ajout' : 'Sauvegarder un dessin (sans objectif)'}
          </button>

          <button
            type="button"
            onClick={onGoToGenerator}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Dices className="w-4 h-4" />
            Nouveau tirage
          </button>
        </div>
      </section>

      {uploadNotice && (
        <div className="animate-card-pop bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-4 py-3 text-sm font-medium flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{uploadNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setUploadNotice('')}
            aria-label="Fermer le message"
            className="p-1 text-emerald-700 hover:text-emerald-950 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {syncNotice && (
        <div className="animate-card-pop bg-blue-50 border border-blue-200 text-blue-900 rounded-xl px-4 py-3 text-sm font-medium flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Cloud className="w-4 h-4 shrink-0 text-blue-700" />
            <span>{syncNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setSyncNotice('')}
            aria-label="Fermer le message"
            className="p-1 text-blue-700 hover:text-blue-950 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Upload ANY drawing form ("sans aucun objectif") */}
      {showUploader && (
        <form
          onSubmit={handleSubmitFreeDrawing}
          className="animate-card-pop bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6 space-y-5"
        >
          <div>
            <h2 className="font-display font-bold text-xl text-zinc-950">
              {activeChildArtist
                ? `Ranger un dessin de ${activeChildArtist.name}`
                : 'Ranger un dessin (hors jeu ou concours)'}
            </h2>
            <p className="text-sm text-zinc-600 mt-0.5">
              Un croquis spontané, une page de carnet ou un dessin hors concours : prenez la photo
              et classez-la directement avec la date devant.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="free-artist" className="text-xs font-semibold text-zinc-700 block">
                Enfant / Dossier
              </label>
              {activeChildArtist ? (
                <div className="w-full px-3.5 py-2.5 min-h-[44px] text-sm font-semibold text-zinc-900 bg-zinc-100 border border-zinc-200 rounded-xl flex items-center justify-between gap-2">
                  <span>
                    {activeChildArtist.name} ({activeChildArtist.age} ans)
                  </span>
                  <span className="text-[11px] font-normal text-zinc-500">Mon dossier</span>
                </div>
              ) : (
                <select
                  id="free-artist"
                  value={uploadArtistId}
                  onChange={(e) => setUploadArtistId(e.target.value)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm bg-white border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-700"
                >
                  {artists.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.age} ans)
                    </option>
                  ))}
                  <option value="collective">Collectif / Invité</option>
                </select>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="free-origin" className="text-xs font-semibold text-zinc-700 block">
                Origine du dessin
              </label>
              <select
                id="free-origin"
                value={uploadOrigin}
                onChange={(e) => setUploadOrigin(e.target.value as DrawingOriginKey)}
                className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm bg-white border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                <option value="free_drawing">Dessin libre (hors jeu)</option>
                <option value="classic">Concours Classique</option>
                <option value="rotating_sheet">Feuille Tournante</option>
                <option value="word_clash">Mots Express & Mashup</option>
                <option value="comic_3_panels">BD en 3 Cases</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="free-title" className="text-xs font-semibold text-zinc-700 block">
                Nom du fichier / sujet <span className="font-normal text-zinc-400">(optionnel)</span>
              </label>
              <input
                id="free-title"
                type="text"
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
                placeholder="Ex. : Dragon cosmique..."
                className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm bg-white border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>
          </div>

          {linkedMissionRefs.length > 0 && (
            <div className="bg-amber-50/80 border border-amber-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
              <div className="flex items-center gap-2 min-w-0">
                <FolderOpen className="w-4 h-4 text-amber-700 shrink-0" />
                <span>
                  <strong>
                    {linkedMissionRefs.length} image{linkedMissionRefs.length > 1 ? 's' : ''} / lien
                    {linkedMissionRefs.length > 1 ? 's' : ''} de référence
                  </strong>{' '}
                  associé{linkedMissionRefs.length > 1 ? 's' : ''} à cette mission : seront enregistrés automatiquement dans{' '}
                  <strong className="font-mono">
                    dessins / {artists.find((a) => a.id === uploadArtistId)?.name || 'Collectif'} / réf
                  </strong>{' '}
                  sur Google Drive.
                </span>
              </div>
              <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={saveRefsToDrive}
                  onChange={(e) => setSaveRefsToDrive(e.target.checked)}
                  className="rounded border-amber-400 text-blue-700 focus:ring-blue-700"
                />
                <span>Archiver dans /réf</span>
              </label>
            </div>
          )}

          <div className="bg-blue-50/70 border border-blue-200/70 rounded-xl px-3.5 py-2.5 text-xs text-blue-950 flex flex-wrap items-center gap-2">
            <FolderOpen className="w-4 h-4 text-blue-700 shrink-0" />
            <span>
              Classement automatique :{' '}
              <span className="font-mono font-semibold">
                dessins / {previewArtistName} / {previewFileName}
              </span>
            </span>
          </div>

          {/* Photo picker: direct camera OR gallery */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-zinc-700">
                Photo(s) du dessin ({uploadPhotos.length}/6)
              </span>
              {uploadPhotos.length < 6 && (
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[44px] text-xs font-semibold text-white bg-zinc-900 hover:bg-zinc-800 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0">
                    <Camera className="w-4 h-4" />
                    Prendre une photo
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleSelectFiles}
                      className="sr-only"
                    />
                  </label>
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[44px] text-xs font-semibold text-zinc-900 bg-zinc-100 hover:bg-zinc-200 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0">
                    <ImagePlus className="w-4 h-4 text-blue-700" />
                    Depuis la galerie
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleSelectFiles}
                      className="sr-only"
                    />
                  </label>
                </div>
              )}
            </div>

            {uploadPhotos.length === 0 ? (
              <label className="flex flex-col items-center justify-center gap-2 py-8 px-4 rounded-xl border border-dashed border-zinc-300 bg-zinc-50 hover:border-blue-700 hover:bg-blue-50/30 transition-colors cursor-pointer text-center">
                <Camera className="w-6 h-6 text-blue-700" />
                <span className="text-sm font-semibold text-zinc-900">
                  Touchez ici pour prendre en photo ou choisir un dessin
                </span>
                <span className="text-xs text-zinc-500">
                  Fonctionne sur téléphone, tablette ou ordinateur (JPG, PNG)
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleSelectFiles}
                  className="sr-only"
                />
              </label>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {uploadPhotos.map((photo) => (
                  <div
                    key={photo.id}
                    className="relative rounded-xl overflow-hidden border border-zinc-200 aspect-square bg-white"
                  >
                    <img
                      src={photo.dataUrl}
                      alt={photo.caption}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setUploadPhotos((prev) => prev.filter((p) => p.id !== photo.id))
                      }
                      aria-label="Retirer cette photo"
                      className="absolute top-1.5 right-1.5 p-2 rounded-lg bg-zinc-900/80 text-white hover:bg-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="free-note" className="text-xs font-semibold text-zinc-700 block">
              Petit mot <span className="font-normal text-zinc-400">(optionnel)</span>
            </label>
            <input
              id="free-note"
              type="text"
              value={uploadNote}
              onChange={(e) => setUploadNote(e.target.value)}
              placeholder="Ex. : Dessiné pendant le trajet, feutre noir..."
              className="w-full px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm bg-white border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>

          {/* Google Drive destination option */}
          <div className="bg-zinc-50 border border-zinc-200/80 rounded-xl p-4">
            {driveToken ? (
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={uploadToDrive}
                  onChange={(e) => setUploadToDrive(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-blue-700 focus:ring-blue-700"
                />
                <div className="space-y-0.5">
                  <span className="text-sm font-semibold text-zinc-900 block">
                    Sauvegarder aussi dans Google Drive (dossier « dessins »)
                  </span>
                  <span className="text-xs text-zinc-500 block">
                    Connecté en tant que {driveUserEmail || 'Google Drive'}. Chaque photo sera
                    classée automatiquement avec la date et le prénom.
                  </span>
                </div>
              </label>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-zinc-900">
                    Envoyer directement sur votre Google Drive ?
                  </p>
                  <p className="text-xs text-zinc-600">
                    Connectez le compte familial Google pour classer automatiquement chaque dessin
                    dans <span className="font-mono font-semibold">dessins / Prénom</span>.
                  </p>
                </div>
                <GoogleSignInButton
                  onClick={onGoogleLogin}
                  disabled={isLoggingIn}
                  label={isLoggingIn ? 'Connexion...' : 'Connecter Google Drive'}
                />
              </div>
            )}
          </div>

          {uploadError && <p className="text-xs font-medium text-red-600">{uploadError}</p>}

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-zinc-100">
            <button
              type="button"
              onClick={() => setShowUploader(false)}
              disabled={isSubmittingUpload}
              className="px-4 py-2.5 min-h-[44px] text-xs font-medium text-zinc-600 hover:text-zinc-900 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isSubmittingUpload}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isSubmittingUpload ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Sauvegarde en cours...
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  {driveToken && uploadToDrive
                    ? 'Sauvegarder (galerie + Drive)'
                    : 'Sauvegarder dans la galerie'}
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* Google Drive — Dossier « dessins » Section */}
      <section className="bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-zinc-100">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-700">
              <FolderOpen className="w-4 h-4" />
              <span>Google Drive · Dossier « dessins »</span>
            </div>
            <h2 className="font-display font-bold text-xl text-zinc-950">
              Sauvegarde cloud de vos dessins
            </h2>
            {driveToken && driveUserEmail && (
              <p className="text-xs text-zinc-500">
                Connecté avec <span className="font-medium text-zinc-800">{driveUserEmail}</span>
              </p>
            )}
          </div>

          {driveToken && (
            <div className="flex flex-wrap items-center gap-2">
              {pendingLocalPhotos.length > 0 && (
                <button
                  type="button"
                  onClick={handleSyncAllPendingToDrive}
                  disabled={isSyncingAll}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  {isSyncingAll ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CloudUpload className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {isSyncingAll
                      ? 'Synchronisation...'
                      : `Envoyer ${pendingLocalPhotos.length} dessin${
                          pendingLocalPhotos.length > 1 ? 's' : ''
                        } en attente`}
                  </span>
                </button>
              )}
              {driveFolderUrl && (
                <a
                  href={driveFolderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-semibold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Ouvrir dans Drive
                </a>
              )}
              <button
                type="button"
                onClick={() => loadDriveGallery(driveToken)}
                disabled={isLoadingDrive}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-semibold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingDrive ? 'animate-spin' : ''}`} />
                Actualiser
              </button>
              {isParent && (
                <button
                  type="button"
                  onClick={onGoogleLogout}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium text-zinc-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Déconnexion
                </button>
              )}
            </div>
          )}
        </div>

        {/* Auth checking skeleton */}
        {isCheckingAuth ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 animate-pulse">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="space-y-2">
                <div className="aspect-[4/3] rounded-xl bg-zinc-100" />
                <div className="h-3 w-3/4 rounded bg-zinc-100" />
              </div>
            ))}
          </div>
        ) : !driveToken ? (
          /* Signed-out state: clear connect card (no fake/mock Drive files) */
          <div className="bg-zinc-50 border border-zinc-200/80 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-1.5 max-w-xl">
              <h3 className="font-display font-bold text-base text-zinc-950">
                Retrouvez tous les dessins dans votre dossier Google Drive « dessins »
              </h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Connectez le compte familial Google une seule fois : chaque dessin pris en photo par
                Owen, Léonie, Papa, Maman ou un invité est automatiquement rangé dans{' '}
                <span className="font-mono font-semibold">dessins / Prénom</span> avec la date.
              </p>
              {authNotice && (
                <div className="mt-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-xs font-medium text-amber-950 whitespace-pre-line">
                  {authNotice}
                </div>
              )}
            </div>
            <div className="shrink-0">
              <GoogleSignInButton
                onClick={onGoogleLogin}
                disabled={isLoggingIn}
                label={isLoggingIn ? 'Connexion en cours...' : 'Se connecter avec Google'}
              />
            </div>
          </div>
        ) : isLoadingDrive && driveFiles.length === 0 ? (
          /* Loading skeletons while fetching real Drive files */
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 animate-pulse">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="space-y-2">
                <div className="aspect-[4/3] rounded-xl bg-zinc-100" />
                <div className="h-3.5 w-2/3 rounded bg-zinc-100" />
                <div className="h-3 w-1/2 rounded bg-zinc-100" />
              </div>
            ))}
          </div>
        ) : driveError ? (
          /* Real error state with retry / reconnect */
          <div className="bg-red-50/70 border border-red-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-red-900">{driveError}</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => loadDriveGallery(driveToken)}
                className="px-3.5 py-2 min-h-[40px] text-xs font-semibold text-white bg-zinc-900 hover:bg-zinc-800 rounded-lg cursor-pointer"
              >
                Réessayer
              </button>
            </div>
          </div>
        ) : driveFiles.length === 0 ? (
          /* Genuine empty folder state */
          <div className="text-center py-8 px-4 bg-zinc-50 rounded-xl border border-dashed border-zinc-200 space-y-3">
            <Cloud className="w-8 h-8 text-zinc-400 mx-auto" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-zinc-900">
                Votre dossier Google Drive « dessins » est prêt mais encore vide
              </p>
              <p className="text-xs text-zinc-600 max-w-md mx-auto">
                Chaque dessin sauvegardé sera automatiquement rangé dans un sous-dossier par enfant
                (ex. « dessins / Prénom / AAAA-MM-JJ - nom.jpg »).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowUploader(true)}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              Ajouter un premier dessin
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Child subfolders quick links */}
            {driveChildFolders.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-zinc-500 font-medium">Dossiers enfants :</span>
                {driveChildFolders.map((folder) => (
                  <a
                    key={folder.id}
                    href={folder.webViewLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 font-medium rounded-lg transition-colors"
                  >
                    <FolderOpen className="w-3.5 h-3.5 text-blue-700" />
                    <span>dessins / {folder.name}</span>
                  </a>
                ))}
              </div>
            )}

            {filteredDriveFiles.length === 0 ? (
              <p className="text-sm text-zinc-500 py-4 text-center">
                Aucun dessin Google Drive ne correspond aux filtres sélectionnés.
              </p>
            ) : (
              /* Live Drive Drawings Grid */
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {filteredDriveFiles.map((file) => {
                  const previewUrl = driveBlobUrls[file.id];
                  const originKey = resolveDrawingOriginKey(
                    file.appProperties?.entryType,
                    file.appProperties?.gameMode
                  );
                  const originLabel =
                    file.appProperties?.gameModeLabel || GAME_ORIGIN_LABELS[originKey];
                  const displayTitle =
                    file.appProperties?.title || file.name.replace(/\.[^/.]+$/, '');
                  const displayArtist =
                    file.childFolderName || file.appProperties?.artistName || '';
                  const dateLabel = file.createdTime ? formatDateFr(file.createdTime) : '';

                  return (
                    <div
                      key={file.id}
                      className="group rounded-xl border border-zinc-200 bg-zinc-50 overflow-hidden flex flex-col"
                    >
                      <button
                        type="button"
                        disabled={!previewUrl}
                        onClick={() =>
                          previewUrl &&
                          setLightboxItem({
                            src: previewUrl,
                            caption: displayArtist
                              ? `${displayArtist} · ${displayTitle}`
                              : displayTitle,
                            sublabel: [
                              originLabel,
                              displayArtist ? `dessins / ${displayArtist}` : 'dessins',
                              file.name,
                            ]
                              .filter(Boolean)
                              .join(' · '),
                          })
                        }
                        className="aspect-[4/3] w-full overflow-hidden bg-white relative cursor-pointer disabled:cursor-default"
                      >
                        {previewUrl ? (
                          <img
                            src={previewUrl}
                            alt={displayTitle}
                            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-zinc-100 animate-pulse">
                            <Loader2 className="w-5 h-5 text-zinc-400 animate-spin" />
                          </div>
                        )}
                      </button>

                      <div className="p-3 flex items-start justify-between gap-2 bg-white border-t border-zinc-100 flex-1">
                        <div className="min-w-0 space-y-1">
                          <span
                            className={`inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                              originKey === 'free_drawing'
                                ? 'bg-zinc-100 text-zinc-700'
                                : 'bg-blue-50 text-blue-700'
                            }`}
                          >
                            {originLabel}
                          </span>
                          <p
                            className="text-xs font-semibold text-zinc-900 truncate"
                            title={file.name}
                          >
                            {file.name}
                          </p>
                          <p className="text-[11px] text-zinc-500 truncate">
                            {[
                              displayArtist ? `dessins / ${displayArtist}` : '',
                              dateLabel,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        </div>
                        {isParent && (
                          <button
                            type="button"
                            onClick={() => setPendingDeleteDriveFile(file)}
                            aria-label={`Supprimer ${displayTitle} de Google Drive`}
                            className="p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Unified Filters for Drive + Local Database (Enfant, Origine jeu/concours, Recherche) */}
      {(archives.length > 0 || driveFiles.length > 0) && (
        <section className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-semibold text-zinc-700">
              Retrouver un dessin par enfant, par jeu / concours ou par date
            </p>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher date, titre, fichier..."
                className="w-full pl-9 pr-3 py-2 min-h-[38px] text-xs bg-zinc-50 border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['all', 'Toutes origines'],
                ['classic', 'Concours Classique'],
                ['rotating_sheet', 'Feuille Tournante'],
                ['word_clash', 'Mots & Mashup'],
                ['comic_3_panels', 'BD 3 Cases'],
                ['free_drawing', 'Dessin libre'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setOriginFilter(val)}
                className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  originFilter === val
                    ? 'bg-blue-700 text-white font-semibold'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-zinc-100">
            <button
              type="button"
              onClick={() => setArtistFilter('all')}
              className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                artistFilter === 'all'
                  ? 'bg-zinc-900 text-white'
                  : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
              }`}
            >
              Tous les enfants
            </button>
            {artists.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setArtistFilter(a.id)}
                className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  artistFilter === a.id
                    ? 'bg-zinc-900 text-white'
                    : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                }`}
              >
                {a.name}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Local Archives Header */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display font-bold text-xl text-zinc-950">
            Carnet local sur cet appareil
          </h2>
        </div>

        {/* Archive List or Empty State */}
        {filteredArchives.length === 0 ? (
          <section className="bg-white border border-zinc-200 rounded-2xl p-10 text-center space-y-4">
            <Trophy className="w-10 h-10 text-zinc-300 mx-auto" />
            <div className="space-y-1">
              <h3 className="font-display font-bold text-xl text-zinc-900">
                {archives.length === 0
                  ? 'Le carnet local est encore vierge'
                  : 'Aucun dessin ne correspond à ce filtre'}
              </h3>
              <p className="text-sm text-zinc-600 max-w-md mx-auto">
                {archives.length === 0
                  ? 'Terminez un concours ou prenez directement en photo n’importe quel dessin libre pour commencer votre galerie familiale.'
                  : 'Essayez de revenir sur « Tout voir » pour afficher toute la galerie.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setShowUploader(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-xl transition-colors cursor-pointer"
              >
                <ImagePlus className="w-4 h-4" />
                Sauvegarder un dessin
              </button>
              <button
                type="button"
                onClick={onGoToGenerator}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded-xl transition-colors cursor-pointer"
              >
                Lancer un concours
              </button>
            </div>
          </section>
        ) : (
          <section className="space-y-5">
            {filteredArchives.map((round) => {
              const isFree = round.entryType === 'free_drawing';
              const roundOrigin = resolveDrawingOriginKey(round.entryType, round.gameType);
              const originLabel = GAME_ORIGIN_LABELS[roundOrigin];
              const durationText =
                round.durationSeconds !== undefined && round.durationSeconds > 0
                  ? formatDurationCompact(round.durationSeconds)
                  : round.durationMinutes > 0
                    ? `${round.durationMinutes} min`
                    : null;

              return (
                <article
                  key={round.id}
                  className="bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6 space-y-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-zinc-100">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
                        <span
                          className={`px-2 py-0.5 rounded font-semibold ${
                            isFree
                              ? 'bg-zinc-100 text-zinc-700'
                              : 'bg-blue-50 text-blue-700'
                          }`}
                        >
                          {originLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {formatDateFr(round.dateIso)}
                        </span>
                        {durationText && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                              <Clock className="w-3.5 h-3.5" />
                              {durationText}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>
                          {round.participantSummaries
                            .map((p) =>
                              p.artistAge > 0 ? `${p.artistName} (${p.artistAge} ans)` : p.artistName
                            )
                            .join(', ')}
                        </span>
                      </div>
                      <h3 className="font-display font-bold text-xl text-zinc-950 leading-snug">
                        {round.promptSummary}
                      </h3>
                    </div>

                    {isParent ? (
                      <button
                        type="button"
                        onClick={() => onDeleteRound(round.id)}
                        aria-label="Supprimer cette archive locale"
                        className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    ) : (
                      <span
                        title="Suppression réservée à l'espace Parent"
                        className="inline-flex items-center gap-1 text-[11px] text-zinc-400 shrink-0"
                      >
                        <Lock className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>

                  {/* Saved Photos prominently displayed */}
                  {round.photos.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {round.photos.map((photo) => {
                        const isUploadingThis = uploadingPhotoId === photo.id;
                        const datedLabel =
                          photo.driveFileName ||
                          buildDatedDrawingFilename(
                            round.promptSummary &&
                              round.promptSummary.toLowerCase() !== 'dessin libre'
                              ? round.promptSummary
                              : photo.originalFileName || photo.caption || 'dessin',
                            round.dateIso,
                            'jpg'
                          );
                        return (
                          <div
                            key={photo.id}
                            className="overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50 flex flex-col"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setLightboxItem({
                                  src: photo.dataUrl,
                                  caption: photo.caption || round.promptSummary,
                                  sublabel: `${originLabel} · ${datedLabel}`,
                                })
                              }
                              className="group text-left aspect-[4/3] w-full overflow-hidden bg-white cursor-pointer"
                            >
                              <img
                                src={photo.dataUrl}
                                alt={photo.caption || 'Dessin archivé'}
                                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                              />
                            </button>

                            <div className="px-3 py-2 bg-white border-t border-zinc-100 flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-xs font-medium text-zinc-800 truncate" title={datedLabel}>
                                  {photo.caption || 'Dessin archivé'}
                                </p>
                                <p className="text-[10px] font-mono text-zinc-400 truncate" title={datedLabel}>
                                  {datedLabel}
                                </p>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleDownloadLocalPhoto(round, photo)}
                                  title={`Télécharger (${datedLabel})`}
                                  aria-label={`Télécharger ${datedLabel}`}
                                  className="p-1 text-zinc-400 hover:text-zinc-900 rounded cursor-pointer"
                                >
                                  <Download className="w-3.5 h-3.5" />
                                </button>

                                {photo.driveFileId ? (
                                  <span
                                    className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 shrink-0"
                                    title={
                                      photo.driveFolderName
                                        ? `Classé dans Google Drive « dessins / ${photo.driveFolderName} »`
                                        : 'Déjà sauvegardé dans Google Drive « dessins »'
                                    }
                                  >
                                    <Cloud className="w-3.5 h-3.5" />
                                    Drive
                                  </span>
                                ) : driveToken ? (
                                  <button
                                    type="button"
                                    disabled={isUploadingThis}
                                    onClick={() => handleUploadLocalPhotoToDrive(round, photo)}
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:text-blue-900 disabled:opacity-50 shrink-0 cursor-pointer"
                                  >
                                    {isUploadingThis ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <CloudUpload className="w-3.5 h-3.5" />
                                    )}
                                    <span>{isUploadingThis ? 'Envoi...' : 'Drive'}</span>
                                  </button>
                                ) : null}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {round.photos.length > 0 && onUpdateRoundAiAwards && (
                    <GeminiPhotoAwardsPanel
                      subjectTitle={round.promptSummary || 'Dessin en famille'}
                      photos={round.photos}
                      artists={artists}
                      existingAwards={round.aiPhotoAwards ?? []}
                      onAwardsGenerated={(nextAwards) =>
                        onUpdateRoundAiAwards(round.id, nextAwards)
                      }
                      compact
                    />
                  )}

                  {/* Participant challenges for contests */}
                  {!isFree && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {round.participantSummaries.map((p) => (
                        <div key={p.artistId} className="bg-zinc-50 rounded-xl p-4 space-y-1.5">
                          <p className="text-sm font-bold text-zinc-900">
                            {p.artistName}{' '}
                            <span className="font-mono text-xs font-normal text-zinc-500 tabular-nums">
                              {p.artistAge} ans
                            </span>
                          </p>
                          {round.distributionMode === 'custom_per_artist' && (
                            <p className="text-xs text-zinc-700 font-medium">{p.promptTitle}</p>
                          )}
                          {p.challengeTitles.length > 0 ? (
                            <p className="text-xs text-zinc-600">
                              Défis : {p.challengeTitles.join(' · ')}
                            </p>
                          ) : (
                            <p className="text-xs text-zinc-500">Dessin libre sans défi imposé</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Awards & Events */}
                  {(round.awards.length > 0 ||
                    (round.funAwards && round.funAwards.length > 0) ||
                    round.eventsTriggered.length > 0) && (
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-zinc-700 pt-1">
                      {round.awards.map((award) => (
                        <span
                          key={`${award.type}-${award.artistId}`}
                          className="inline-flex items-center gap-1.5"
                        >
                          <Trophy className="w-3.5 h-3.5 text-amber-600" />
                          <span className="text-zinc-500">{AWARD_LABELS[award.type]} :</span>
                          <span className="font-semibold text-zinc-950">
                            {getArtistName(award.artistId, round)}
                          </span>
                        </span>
                      ))}

                      {round.funAwards?.map((fun) => (
                        <span
                          key={`${fun.label}-${fun.artistId}`}
                          className="inline-flex items-center gap-1.5"
                        >
                          <Trophy className="w-3.5 h-3.5 text-blue-700" />
                          <span className="text-zinc-500">{fun.label} :</span>
                          <span className="font-semibold text-zinc-950">
                            {getArtistName(fun.artistId, round)}
                          </span>
                        </span>
                      ))}

                      {round.eventsTriggered.length > 0 && (
                        <span className="text-red-700">
                          Imprévus : {round.eventsTriggered.join(', ')}
                        </span>
                      )}
                    </div>
                  )}

                  {round.note && (
                    <p className="text-sm text-zinc-700 italic pt-2 border-t border-zinc-100">
                      « {round.note} »
                    </p>
                  )}
                </article>
              );
            })}
          </section>
        )}
      </div>

      {/* Lightbox Modal for saved photos */}
      {lightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxItem(null)}
          className="fixed inset-0 z-50 bg-zinc-950/80 p-4 flex items-center justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl w-full bg-white rounded-2xl overflow-hidden p-3 space-y-2"
          >
            <button
              type="button"
              onClick={() => setLightboxItem(null)}
              aria-label="Fermer l'image"
              className="absolute top-4 right-4 p-2 rounded-lg bg-zinc-900/80 text-white hover:bg-zinc-900 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={lightboxItem.src}
              alt={lightboxItem.caption || 'Dessin agrandi'}
              className="w-full max-h-[76vh] object-contain rounded-xl bg-zinc-50"
            />
            <div className="px-2 pb-1">
              {lightboxItem.caption && (
                <p className="text-sm font-semibold text-zinc-900">{lightboxItem.caption}</p>
              )}
              {lightboxItem.sublabel && (
                <p className="text-xs text-zinc-500 mt-0.5">{lightboxItem.sublabel}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mandatory Explicit Confirmation Modal for Deleting a File from Google Drive */}
      {pendingDeleteDriveFile && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-drive-delete-title"
          onClick={() => !isDeletingDriveFile && setPendingDeleteDriveFile(null)}
          className="fixed inset-0 z-50 bg-zinc-950/75 p-4 flex items-center justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-md w-full bg-white rounded-2xl border border-zinc-200 p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-red-50 text-red-600 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3
                  id="confirm-drive-delete-title"
                  className="font-display font-bold text-lg text-zinc-950"
                >
                  Supprimer de Google Drive ?
                </h3>
                <p className="text-sm text-zinc-600 leading-relaxed">
                  Vous êtes sur le point de supprimer définitivement{' '}
                  <span className="font-semibold text-zinc-950">
                    « {pendingDeleteDriveFile.appProperties?.title || pendingDeleteDriveFile.name} »
                  </span>{' '}
                  ({pendingDeleteDriveFile.name}) de votre dossier Google Drive « dessins ».
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-zinc-100">
              <button
                type="button"
                disabled={isDeletingDriveFile}
                onClick={() => setPendingDeleteDriveFile(null)}
                className="px-4 py-2.5 min-h-[44px] text-xs font-semibold text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-xl transition-colors cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                disabled={isDeletingDriveFile}
                onClick={handleConfirmDeleteDriveFile}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
              >
                {isDeletingDriveFile ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Suppression...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    Supprimer définitivement
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
