import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  Clock,
  Cloud,
  Dices,
  Flag,
  Loader2,
  Minus,
  Palette,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Repeat,
  RotateCcw,
  Sparkles,
  Trash2,
  Trophy,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import {
  ActiveDraw,
  AiPhotoAward,
  Artist,
  ContestRound,
  FunAward,
  GeneratorSettings,
  MidRoundEvent,
  ReferenceImageItem,
  RoundAward,
  SavedDrawingPhoto,
} from '../types';
import {
  ARTIST_COLOR_STYLES,
  CATEGORY_LABELS,
  getAgeTierMeta,
  getSelectedChallengesForAssignment,
  MODE_LABELS,
  pickMidRoundEvent,
} from '../data/carnageData';
import {
  FunAwardOption,
  pickRandomFunAwards,
  pickRotatingTwist,
  RotatingTwist,
} from '../data/gameModesData';
import {
  playCarnageAlertSound,
  playFinishSound,
  playTimerTickSound,
} from '../utils/soundFx';
import { compressImageFile } from '../utils/storage';
import {
  buildDatedDrawingFilename,
  DriveAuthError,
  uploadDrawingToDrive,
  uploadMissionReferencesToDrive,
} from '../services/googleDrive';
import { GoogleSignInButton } from './GoogleSignInButton';
import { SquiggleStarter } from './SquiggleStarter';
import { GeminiPhotoAwardsPanel } from './GeminiPhotoAwardsPanel';
import { ReferenceImagesPanel } from './ReferenceImagesPanel';

interface ContestViewProps {
  artists: Artist[];
  draw: ActiveDraw;
  settings: GeneratorSettings;
  referenceImages?: ReferenceImageItem[];
  onChangeReferenceImages?: (refs: ReferenceImageItem[]) => void;
  autoStartNonce?: number;
  onConsumeAutoStart?: () => void;
  driveToken: string | null;
  driveUserEmail: string | null;
  refOwnerArtistName?: string;
  isLoggingIn: boolean;
  onGoogleLogin: () => void;
  onDriveAuthExpired: () => void;
  onUpdateSettings: (patch: Partial<GeneratorSettings>) => void;
  onRegenerateSquiggle: () => void;
  onRollGraphicStyle?: () => void;
  onClearGraphicStyle?: () => void;
  onSaveRound: (round: ContestRound) => void;
  onGoToGenerator: () => void;
  onNewDrawAndStay: () => void;
}

type ContestPhase = 'READY' | 'RUNNING' | 'PAUSED' | 'JURY';

// Quick presets in seconds, stepping cleanly from 30s upwards (0 = libre)
const DURATION_PRESETS_SEC: { sec: number; label: string }[] = [
  { sec: 30, label: '30 s' },
  { sec: 60, label: '1 min' },
  { sec: 90, label: '1m30' },
  { sec: 120, label: '2 min' },
  { sec: 180, label: '3 min' },
  { sec: 300, label: '5 min' },
  { sec: 600, label: '10 min' },
  { sec: 900, label: '15 min' },
  { sec: 0, label: 'Libre' },
];

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDurationCompact(totalSeconds: number): string {
  if (totalSeconds <= 0) return 'Libre';
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins === 0) return `${secs} s`;
  if (secs === 0) return `${mins} min`;
  return `${mins} min ${secs} s`;
}

export const ContestView: React.FC<ContestViewProps> = ({
  artists,
  draw,
  settings,
  referenceImages = [],
  onChangeReferenceImages,
  autoStartNonce = 0,
  onConsumeAutoStart,
  driveToken,
  driveUserEmail,
  refOwnerArtistName = 'Famille',
  isLoggingIn,
  onGoogleLogin,
  onDriveAuthExpired,
  onUpdateSettings,
  onRegenerateSquiggle,
  onRollGraphicStyle,
  onClearGraphicStyle,
  onSaveRound,
  onGoToGenerator,
  onNewDrawAndStay,
}) => {
  const isRotatingSheet = settings.gameType === 'rotating_sheet';
  const rotatingIntervalSec = settings.rotatingIntervalSec ?? 90;
  const rotatingPasses = settings.rotatingPasses ?? 4;

  const initialSec = isRotatingSheet
    ? rotatingIntervalSec * rotatingPasses
    : settings.defaultDurationSeconds !== undefined
      ? settings.defaultDurationSeconds
      : settings.defaultDurationMinutes * 60;

  const [durationSeconds, setDurationSeconds] = useState<number>(initialSec);
  const [phase, setPhase] = useState<ContestPhase>('READY');
  const [secondsLeft, setSecondsLeft] = useState<number>(initialSec);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  // Rotating Sheet relay state
  const [currentPass, setCurrentPass] = useState<number>(1);
  const [passDirection, setPassDirection] = useState<'right' | 'left'>('right');
  const [activePassAlert, setActivePassAlert] = useState<{
    passNumber: number;
    direction: 'right' | 'left';
    twist: RotatingTwist;
  } | null>(null);
  const [usedTwistIds, setUsedTwistIds] = useState<string[]>([]);

  const [checkedChallenges, setCheckedChallenges] = useState<Record<string, boolean>>({});
  const [activeEvent, setActiveEvent] = useState<MidRoundEvent | null>(null);
  const [triggeredEvents, setTriggeredEvents] = useState<MidRoundEvent[]>([]);
  const midEventFiredRef = useRef<boolean>(false);

  // Jury & Drawings state
  const [awards, setAwards] = useState<Record<'creativity' | 'laughter' | 'challenge', string>>({
    creativity: '',
    laughter: '',
    challenge: '',
  });
  const [funAwardOptions, setFunAwardOptions] = useState<FunAwardOption[]>(() =>
    pickRandomFunAwards(2)
  );
  const [funAwardWinners, setFunAwardWinners] = useState<Record<string, string>>({});
  const [aiPhotoAwards, setAiPhotoAwards] = useState<AiPhotoAward[]>([]);
  const [photos, setPhotos] = useState<SavedDrawingPhoto[]>([]);
  const [photoError, setPhotoError] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [savedNotice, setSavedNotice] = useState<string>('');
  const [saveToDrive, setSaveToDrive] = useState<boolean>(true);
  const [isSavingRound, setIsSavingRound] = useState<boolean>(false);
  const [driveUploadError, setDriveUploadError] = useState<string>('');
  const [showOptionalSquiggle, setShowOptionalSquiggle] = useState<boolean>(false);
  const lastConsumedAutoStartRef = useRef<number>(0);

  const contestArtists = draw.assignments
    .map((a) => artists.find((art) => art.id === a.artistId))
    .filter((a): a is Artist => Boolean(a));

  const youngestAge =
    contestArtists.length > 0 ? Math.min(...contestArtists.map((a) => a.age)) : 10;

  // Keep total duration synced when switching to Rotating Sheet or changing its interval/passes while READY
  useEffect(() => {
    if (isRotatingSheet && phase === 'READY') {
      const target = rotatingIntervalSec * rotatingPasses;
      setDurationSeconds(target);
      setSecondsLeft(target);
    }
  }, [isRotatingSheet, rotatingIntervalSec, rotatingPasses, phase]);

  // Reset round state whenever a brand new draw arrives
  useEffect(() => {
    const resetSec = isRotatingSheet ? rotatingIntervalSec * rotatingPasses : durationSeconds;
    setPhase('READY');
    setDurationSeconds(resetSec);
    setSecondsLeft(resetSec);
    setElapsedSeconds(0);
    setCurrentPass(1);
    setActivePassAlert(null);
    setUsedTwistIds([]);
    setCheckedChallenges({});
    setActiveEvent(null);
    setTriggeredEvents([]);
    midEventFiredRef.current = false;
    setAwards({ creativity: '', laughter: '', challenge: '' });
    setFunAwardOptions(pickRandomFunAwards(2));
    setFunAwardWinners({});
    setAiPhotoAwards([]);
    setPhotos([]);
    setNote('');
    setSavedNotice('');
    setDriveUploadError('');
    if (autoStartNonce > 0 && autoStartNonce !== lastConsumedAutoStartRef.current) {
      lastConsumedAutoStartRef.current = autoStartNonce;
      setPhase('RUNNING');
      onConsumeAutoStart?.();
    }
  }, [draw.id, autoStartNonce, onConsumeAutoStart]);

  // Timer loop
  useEffect(() => {
    if (phase !== 'RUNNING') return;

    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);

      if (durationSeconds > 0) {
        setSecondsLeft((prev) => {
          const next = prev - 1;
          if (next > 0 && next <= 5) {
            playTimerTickSound(settings.soundEnabled);
          }

          // Rotating Sheet pass trigger every rotatingIntervalSec
          if (isRotatingSheet && next > 0) {
            const elapsedNow = durationSeconds - next;
            if (
              elapsedNow > 0 &&
              elapsedNow % rotatingIntervalSec === 0 &&
              currentPass < rotatingPasses
            ) {
              const nextPassNum = currentPass + 1;
              const twist = pickRotatingTwist(nextPassNum - 2, usedTwistIds);
              setCurrentPass(nextPassNum);
              setUsedTwistIds((ids) => [...ids, twist.id]);
              setActivePassAlert({
                passNumber: nextPassNum,
                direction: passDirection,
                twist,
              });
              setTriggeredEvents((list) => [
                ...list,
                {
                  id: twist.id,
                  title: `Tour ${nextPassNum} : ${twist.title}`,
                  instruction: twist.instruction,
                  durationLabel: 'Feuille tournante',
                  minAge: 6,
                },
              ]);
              playCarnageAlertSound(settings.soundEnabled);
              setPhase('PAUSED');
              return next;
            }
          }

          // Auto mid-round Carnage surprise at 50% time (only for classic rounds >= 2 min)
          if (
            !isRotatingSheet &&
            settings.midRoundAlertsEnabled &&
            !midEventFiredRef.current &&
            durationSeconds >= 120 &&
            next === Math.floor(durationSeconds / 2)
          ) {
            midEventFiredRef.current = true;
            const ev = pickMidRoundEvent(
              youngestAge,
              triggeredEvents.map((t) => t.id)
            );
            setActiveEvent(ev);
            setTriggeredEvents((list) => [...list, ev]);
            playCarnageAlertSound(settings.soundEnabled);
          }

          if (next <= 0) {
            playFinishSound(settings.soundEnabled);
            setPhase('JURY');
            return 0;
          }
          return next;
        });
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [
    phase,
    durationSeconds,
    settings.soundEnabled,
    settings.midRoundAlertsEnabled,
    youngestAge,
    triggeredEvents,
    isRotatingSheet,
    rotatingIntervalSec,
    rotatingPasses,
    currentPass,
    passDirection,
    usedTwistIds,
  ]);

  const applyDurationSeconds = (secs: number) => {
    const safeSec = Math.max(0, secs);
    setDurationSeconds(safeSec);
    onUpdateSettings({
      defaultDurationSeconds: safeSec,
      defaultDurationMinutes: Math.max(0, Math.round(safeSec / 60)),
    });
    setPhase('READY');
    setSecondsLeft(safeSec);
    setElapsedSeconds(0);
    midEventFiredRef.current = false;
  };

  const handleStepDuration = (deltaSec: number) => {
    if (phase === 'RUNNING') {
      // While running, +30s adds time live!
      if (durationSeconds > 0 && deltaSec > 0) {
        setSecondsLeft((s) => s + deltaSec);
      }
      return;
    }
    const base = durationSeconds === 0 ? 30 : durationSeconds + deltaSec;
    const clamped = Math.min(3600, Math.max(30, base));
    applyDurationSeconds(clamped);
  };

  const handleResetTimer = () => {
    setPhase('READY');
    const resetSec = isRotatingSheet ? rotatingIntervalSec * rotatingPasses : durationSeconds;
    setDurationSeconds(resetSec);
    setSecondsLeft(resetSec);
    setElapsedSeconds(0);
    setCurrentPass(1);
    setActivePassAlert(null);
    setUsedTwistIds([]);
    setActiveEvent(null);
    midEventFiredRef.current = false;
  };

  const handleTriggerEvent = () => {
    const ev = pickMidRoundEvent(
      youngestAge,
      triggeredEvents.map((t) => t.id)
    );
    setActiveEvent(ev);
    setTriggeredEvents((prev) => [...prev, ev]);
    playCarnageAlertSound(settings.soundEnabled);
  };

  const toggleChallengeCheck = (key: string) => {
    setCheckedChallenges((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleArtistPhotoUpload = async (
    artist: Artist | null,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setPhotoError('');

    try {
      const file = files[0];
      const dataUrl = await compressImageFile(file, 640);
      const newPhoto: SavedDrawingPhoto = {
        id: `ph-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        artistId: artist?.id,
        caption: artist ? `Dessin de ${artist.name}` : file.name.replace(/\.[^/.]+$/, ''),
        originalFileName: file.name,
        dataUrl,
      };

      setPhotos((prev) => {
        if (artist) {
          // Replace previous photo for this artist if re-uploading, or append cleanly
          const filtered = prev.filter((p) => p.artistId !== artist.id);
          return [...filtered, newPhoto];
        }
        return [...prev, newPhoto];
      });
    } catch {
      setPhotoError('Impossible de charger cette image. Essayez un fichier JPG, PNG ou photo téléphone.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveContestRound = async () => {
    setIsSavingRound(true);
    setDriveUploadError('');

    const roundId = `round-${Date.now()}`;
    const dateIso = new Date().toISOString();
    const activeGameType = settings.gameType ?? 'classic';

    const roundAwards: RoundAward[] = (['creativity', 'laughter', 'challenge'] as const)
      .filter((type) => Boolean(awards[type]))
      .map((type) => ({ type, artistId: awards[type] }));

    const promptSummary = draw.sharedPrompt
      ? draw.sharedPrompt.title
      : draw.assignments.map((a) => a.prompt.title).join(' / ');

    const finalDurationSec = durationSeconds > 0 ? durationSeconds : Math.max(30, elapsedSeconds);

    let finalPhotos = [...photos];
    let uploadedCount = 0;

    if (driveToken && saveToDrive && photos.length > 0) {
      try {
        const updatedPhotos: SavedDrawingPhoto[] = [];
        const archivedRefArtists = new Set<string>();
        for (const photo of photos) {
          const owner = artists.find((a) => a.id === photo.artistId);
          const ownerName = owner?.name ?? 'Famille';
          const uploaded = await uploadDrawingToDrive(driveToken, {
            dataUrl: photo.dataUrl,
            title: promptSummary,
            originalFileName: photo.originalFileName,
            artistName: ownerName,
            entryType: 'contest',
            gameType: activeGameType,
            roundId,
            dateIso,
            note: note.trim(),
          });
          updatedPhotos.push({
            ...photo,
            driveFileId: uploaded.id,
            driveFileName: uploaded.name,
            driveFolderName: uploaded.childFolderName,
          });
          uploadedCount += 1;

          if (referenceImages.length > 0 && !archivedRefArtists.has(ownerName)) {
            archivedRefArtists.add(ownerName);
            try {
              await uploadMissionReferencesToDrive(driveToken, {
                artistName: ownerName,
                missionTitle: promptSummary,
                dateIso,
                references: referenceImages,
              });
            } catch (refErr) {
              if (refErr instanceof DriveAuthError) throw refErr;
              console.warn('[Google Drive] Failed to archive contest references into /réf:', refErr);
            }
          }
        }
        finalPhotos = updatedPhotos;
        setPhotos(updatedPhotos);
      } catch (err) {
        if (err instanceof DriveAuthError) {
          onDriveAuthExpired();
          setDriveUploadError(
            'Session Google Drive expirée : la manche est sauvée localement. Reconnectez Google Drive pour envoyer les photos.'
          );
        } else {
          setDriveUploadError(
            'Envoi Google Drive interrompu : la manche est quand même sauvegardée localement.'
          );
        }
      }
    }

    const roundFunAwards: FunAward[] = funAwardOptions
      .filter((opt) => Boolean(funAwardWinners[opt.label]))
      .map((opt) => ({
        label: opt.label,
        artistId: funAwardWinners[opt.label],
      }));

    const round: ContestRound = {
      id: roundId,
      entryType: 'contest',
      gameType: activeGameType,
      dateIso,
      durationMinutes: Math.max(1, Math.round(finalDurationSec / 60)),
      durationSeconds: finalDurationSec,
      distributionMode: draw.distributionMode,
      promptSummary,
      participantSummaries: draw.assignments.map((a) => {
        const art = artists.find((x) => x.id === a.artistId);
        const chosenChallenges = getSelectedChallengesForAssignment(draw, a);
        return {
          artistId: a.artistId,
          artistName: art?.name ?? 'Artiste',
          artistAge: art?.age ?? 10,
          promptTitle: a.prompt.title,
          challengeTitles: chosenChallenges.map((c) => c.title),
        };
      }),
      eventsTriggered: triggeredEvents.map((e) => e.title),
      awards: roundAwards,
      funAwards: roundFunAwards,
      aiPhotoAwards: aiPhotoAwards.length > 0 ? aiPhotoAwards : undefined,
      photos: finalPhotos,
      note: note.trim(),
    };

    onSaveRound(round);
    setSavedNotice(
      uploadedCount > 0
        ? `Manche archivée + ${uploadedCount} dessin${uploadedCount > 1 ? 's' : ''} classé${uploadedCount > 1 ? 's' : ''} par enfant dans Google Drive « dessins/ » !`
        : 'Manche et dessins enregistrés dans les archives !'
    );
    setIsSavingRound(false);
    playFinishSound(settings.soundEnabled);
  };

  const progressPct =
    durationSeconds > 0
      ? Math.min(100, Math.max(0, ((durationSeconds - secondsLeft) / durationSeconds) * 100))
      : 0;

  const isUrgent =
    durationSeconds > 0 && secondsLeft > 0 && secondsLeft <= 10 && phase === 'RUNNING';

  const bonusPhotos = photos.filter((p) => !p.artistId);

  return (
    <div className="space-y-6">
      {/* Top Contest Control Bar & 30s-step Chrono */}
      <section className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Timer Readout + -30s / +30s stepper */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
              {isRotatingSheet ? (
                <Repeat className="w-3.5 h-3.5 text-red-600" />
              ) : (
                <Clock className="w-3.5 h-3.5" />
              )}
              <span>
                {isRotatingSheet ? (
                  <>
                    <strong className="text-red-600 font-semibold">
                      Feuille Tournante · Tour {currentPass} / {rotatingPasses}
                    </strong>
                    {phase === 'RUNNING' && durationSeconds > 0 && (
                      <>
                        {' · '}Prochain échange dans{' '}
                        <span className="font-mono font-semibold text-zinc-900 tabular-nums">
                          {formatClock(
                            secondsLeft % rotatingIntervalSec === 0
                              ? rotatingIntervalSec
                              : secondsLeft % rotatingIntervalSec
                          )}
                        </span>
                      </>
                    )}
                  </>
                ) : (
                  <>
                    {phase === 'READY' && 'Prêt à dessiner · Réglage de 30 s en 30 s'}
                    {phase === 'RUNNING' && 'Manche en cours'}
                    {phase === 'PAUSED' && 'Chrono en pause'}
                    {phase === 'JURY' && 'Crayons posés · Chacun propose son dessin'}
                  </>
                )}
              </span>
            </div>

            <div className="flex items-center justify-center lg:justify-start gap-3">
              {phase !== 'RUNNING' && phase !== 'JURY' && !isRotatingSheet && (
                <button
                  type="button"
                  onClick={() => handleStepDuration(-30)}
                  disabled={durationSeconds <= 30 && durationSeconds !== 0}
                  aria-label="Retirer 30 secondes"
                  className="inline-flex items-center justify-center gap-1 px-3 py-2.5 min-h-[44px] min-w-[60px] text-xs font-mono font-semibold text-zinc-700 bg-zinc-100 hover:bg-zinc-200 disabled:opacity-40 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                  30s
                </button>
              )}

              <div
                className={`font-mono text-5xl sm:text-6xl font-bold tracking-tight tabular-nums ${
                  isUrgent ? 'text-red-600' : 'text-zinc-950'
                }`}
              >
                {durationSeconds > 0 ? formatClock(secondsLeft) : formatClock(elapsedSeconds)}
              </div>

              {phase !== 'JURY' && !isRotatingSheet && (
                <button
                  type="button"
                  onClick={() => handleStepDuration(30)}
                  aria-label="Ajouter 30 secondes"
                  className="inline-flex items-center justify-center gap-1 px-3 py-2.5 min-h-[44px] min-w-[60px] text-xs font-mono font-semibold text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  30s
                </button>
              )}
            </div>

            {durationSeconds > 0 && (
              <div className="w-full h-2 bg-zinc-100 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    isUrgent || isRotatingSheet ? 'bg-red-600' : 'bg-blue-700'
                  }`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            )}
          </div>

          {/* Presets & Controls */}
          <div className="lg:col-span-7 space-y-4">
            {/* Rotating Sheet Controls OR Standard 30s-step quick presets */}
            {isRotatingSheet ? (
              <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-zinc-50 border border-zinc-200">
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-zinc-900">
                    Échange toutes les {formatDurationCompact(rotatingIntervalSec)} ({rotatingPasses}{' '}
                    tours au total)
                  </p>
                  <p className="text-xs text-zinc-500">
                    Sens des feuilles :{' '}
                    <strong className="text-zinc-900">
                      {passDirection === 'right' ? 'Vers la DROITE →' : '← Vers la GAUCHE'}
                    </strong>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setPassDirection((d) => (d === 'right' ? 'left' : 'right'))
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-semibold text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {passDirection === 'right' ? (
                      <>
                        <ArrowRight className="w-3.5 h-3.5 text-red-600" />
                        Sens droite
                      </>
                    ) : (
                      <>
                        <ArrowLeft className="w-3.5 h-3.5 text-red-600" />
                        Sens gauche
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={phase === 'RUNNING'}
                    onClick={() => onUpdateSettings({ gameType: 'classic' })}
                    className="px-3 py-2 min-h-[40px] text-xs font-medium text-zinc-600 hover:text-zinc-900 disabled:opacity-40 cursor-pointer"
                  >
                    Mode normal
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-zinc-500 block">
                  Durées rapides (ou ajustez de 30 s en 30 s)
                </span>
                <div className="flex flex-wrap items-center gap-1 p-1 bg-zinc-100 rounded-lg">
                  {DURATION_PRESETS_SEC.map((preset) => (
                    <button
                      key={preset.sec}
                      type="button"
                      disabled={phase === 'RUNNING'}
                      onClick={() => applyDurationSeconds(preset.sec)}
                      className={`px-3 py-2 min-h-[40px] sm:min-h-[34px] text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                        durationSeconds === preset.sec
                          ? 'bg-white text-zinc-950 shadow-xs font-semibold'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex flex-wrap items-center gap-2.5">
              {phase !== 'JURY' && (
                <>
                  {phase === 'RUNNING' ? (
                    <button
                      type="button"
                      onClick={() => setPhase('PAUSED')}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] text-sm font-semibold text-white bg-zinc-900 hover:bg-zinc-800 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Pause className="w-4 h-4" />
                      Pause
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setPhase('RUNNING')}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Play className="w-4 h-4" />
                      {phase === 'PAUSED' ? 'Reprendre' : 'Démarrer le chrono'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleResetTimer}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-50 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Réinitialiser
                  </button>

                  <button
                    type="button"
                    onClick={handleTriggerEvent}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] text-xs font-extrabold text-white bg-red-600 hover:bg-red-700 active:scale-[0.98] rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
                  >
                    <Zap className="w-3.5 h-3.5 text-amber-300" />
                    <span>
                      Coup de théâtre !
                      {triggeredEvents.length > 0 ? ` (${triggeredEvents.length})` : ''}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playFinishSound(settings.soundEnabled);
                      setPhase('JURY');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-zinc-900 bg-amber-100 hover:bg-amber-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    Charger les dessins & Jury
                  </button>
                </>
              )}

              {phase === 'JURY' && (
                <>
                  <button
                    type="button"
                    onClick={() => setPhase('PAUSED')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Revenir au chrono
                  </button>
                  <button
                    type="button"
                    onClick={onNewDrawAndStay}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Dices className="w-4 h-4" />
                    Nouvelle manche
                  </button>
                </>
              )}
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-zinc-600 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={settings.midRoundAlertsEnabled}
                onChange={(e) => onUpdateSettings({ midRoundAlertsEnabled: e.target.checked })}
                className="w-4 h-4 rounded border-zinc-300 accent-red-600 cursor-pointer"
              />
              <span>Déclencher un imprévu automatique à mi-parcours (manches de 2 min et +)</span>
            </label>
          </div>
        </div>
      </section>

      {/* Rotating Sheet Pass Alert Banner */}
      {activePassAlert && (
        <section
          role="alert"
          className="animate-card-pop bg-blue-700 text-white rounded-2xl p-6 sm:p-7 flex flex-wrap items-center justify-between gap-5"
        >
          <div className="space-y-2 max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-100">
              <Repeat className="w-4 h-4" />
              <span>
                Feuille Tournante · Tour {activePassAlert.passNumber} sur {rotatingPasses}
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold flex items-center gap-2.5 flex-wrap">
              <span>
                STOP ! Passez votre feuille{' '}
                {activePassAlert.direction === 'right' ? 'à DROITE →' : '← à GAUCHE'}
              </span>
            </h2>
            <div className="pt-1">
              <p className="text-sm font-bold text-amber-200">
                Mission sur la nouvelle feuille : {activePassAlert.twist.title}
              </p>
              <p className="text-sm sm:text-base text-blue-50 leading-relaxed">
                {activePassAlert.twist.instruction}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setActivePassAlert(null);
              setPhase('RUNNING');
            }}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] text-sm font-bold text-blue-800 bg-white hover:bg-blue-50 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-4 h-4" />
            Feuilles échangées, on continue !
          </button>
        </section>
      )}

      {/* Active Mid-Round Surprise Banner */}
      {activeEvent && (
        <section
          role="alert"
          className="animate-card-pop bg-red-600 text-white rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4"
        >
          <div className="space-y-1 max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-red-100">
              <Zap className="w-4 h-4" />
              <span>Imprévu Carnage · {activeEvent.durationLabel}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold">{activeEvent.title}</h2>
            <p className="text-sm sm:text-base text-red-50 leading-relaxed">
              {activeEvent.instruction}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setActiveEvent(null)}
            className="px-4 py-2 text-xs font-semibold text-red-700 bg-white hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            C’est noté !
          </button>
        </section>
      )}

      {/* JURY & PER-ARTIST DRAWING SUBMISSION */}
      {phase === 'JURY' && (
        <section className="animate-card-pop bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="pb-4 border-b border-zinc-100 space-y-1">
            <p className="text-xs font-semibold text-amber-700">Fin du chrono · Exposition des œuvres</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-950">
              Chacun charge son dessin, puis place au jury !
            </h2>
            <p className="text-sm text-zinc-600">
              Prenez en photo ou importez le dessin de chaque participant pour comparer côte à côte et tout garder dans les archives.
            </p>
          </div>

          {/* Dedicated Per-Artist Drawing Upload Slots */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display font-bold text-lg text-zinc-900">
                1. Les dessins de la manche
              </h3>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0">
                <Upload className="w-3.5 h-3.5" />
                Ajouter une autre photo
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleArtistPhotoUpload(null, e)}
                  className="sr-only"
                />
              </label>
            </div>

            {photoError && <p className="text-xs font-medium text-red-600">{photoError}</p>}

            <div
              className={`grid grid-cols-1 ${
                contestArtists.length >= 2 ? 'md:grid-cols-2' : ''
              } gap-4`}
            >
              {contestArtists.map((artist) => {
                const colorStyle = ARTIST_COLOR_STYLES[artist.color];
                const artistPhoto = photos.find((p) => p.artistId === artist.id);
                const roundSubject = draw.sharedPrompt
                  ? draw.sharedPrompt.title
                  : draw.assignments.find((a) => a.artistId === artist.id)?.prompt.title ||
                    'dessin';
                const targetFilePreview = buildDatedDrawingFilename(roundSubject);

                return (
                  <div
                    key={artist.id}
                    className="bg-zinc-50 border border-zinc-200 rounded-xl p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className={`w-3 h-3 rounded-sm ${colorStyle.swatch} shrink-0`} aria-hidden="true" />
                          <span className="font-display font-bold text-base text-zinc-950 truncate">
                            Dessin de {artist.name}
                          </span>
                          <span className="font-mono text-xs text-zinc-500 tabular-nums shrink-0">
                            {artist.age} ans
                          </span>
                        </div>
                        <p
                          className="text-[11px] font-mono text-zinc-400 truncate"
                          title={`dessins / ${artist.name} / ${targetFilePreview}`}
                        >
                          dessins / {artist.name} / {targetFilePreview}
                        </p>
                      </div>

                      {artistPhoto && (
                        <button
                          type="button"
                          onClick={() =>
                            setPhotos((prev) => prev.filter((p) => p.id !== artistPhoto.id))
                          }
                          aria-label={`Retirer le dessin de ${artist.name}`}
                          className="p-1.5 text-zinc-400 hover:text-red-600 rounded-md transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {artistPhoto ? (
                      <div className="space-y-2">
                        <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white aspect-[4/3]">
                          <img
                            src={artistPhoto.dataUrl}
                            alt={artistPhoto.caption}
                            className="w-full h-full object-contain bg-white"
                          />
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer">
                            <Camera className="w-3.5 h-3.5" />
                            Reprendre en photo
                            <input
                              type="file"
                              accept="image/*"
                              capture="environment"
                              onChange={(e) => handleArtistPhotoUpload(artist, e)}
                              className="sr-only"
                            />
                          </label>
                          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-900 cursor-pointer">
                            <Upload className="w-3.5 h-3.5" />
                            Autre image
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleArtistPhotoUpload(artist, e)}
                              className="sr-only"
                            />
                          </label>
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-lg border border-dashed border-zinc-300 bg-white p-4 space-y-3 text-center">
                        <p className="text-xs font-medium text-zinc-600">
                          Charger le dessin de <strong className="text-zinc-900">{artist.name}</strong>
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <label className="inline-flex items-center justify-center gap-2 px-3 py-2.5 min-h-[44px] text-xs font-semibold text-white bg-zinc-900 hover:bg-zinc-800 rounded-lg transition-colors cursor-pointer">
                            <Camera className="w-4 h-4" />
                            Prendre en photo
                            <input
                              type="file"
                              accept="image/*"
                              capture="environment"
                              onChange={(e) => handleArtistPhotoUpload(artist, e)}
                              className="sr-only"
                            />
                          </label>
                          <label className="inline-flex items-center justify-center gap-2 px-3 py-2.5 min-h-[44px] text-xs font-semibold text-zinc-900 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors cursor-pointer">
                            <Upload className="w-4 h-4 text-blue-700" />
                            Depuis la galerie
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleArtistPhotoUpload(artist, e)}
                              className="sr-only"
                            />
                          </label>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {bonusPhotos.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                {bonusPhotos.map((photo) => (
                  <div
                    key={photo.id}
                    className="relative rounded-lg overflow-hidden border border-zinc-200 aspect-square bg-white"
                  >
                    <img
                      src={photo.dataUrl}
                      alt={photo.caption}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setPhotos((prev) => prev.filter((p) => p.id !== photo.id))}
                      aria-label="Retirer cette photo"
                      className="absolute top-1.5 right-1.5 p-1.5 rounded-md bg-zinc-900/80 text-white hover:bg-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {photos.length > 0 && (
              <div className="pt-2">
                <GeminiPhotoAwardsPanel
                  subjectTitle={
                    draw.sharedPrompt?.title ||
                    draw.assignments.map((a) => a.prompt.title).join(' / ') ||
                    'Concours Atelier Carnage'
                  }
                  graphicStyleTitle={draw.graphicStyle?.title}
                  photos={photos}
                  artists={artists}
                  existingAwards={aiPhotoAwards}
                  onAwardsGenerated={setAiPhotoAwards}
                />
              </div>
            )}
          </div>

          {/* 3 Family Trophies */}
          <div className="space-y-3 pt-2 border-t border-zinc-100">
            <h3 className="font-display font-bold text-lg text-zinc-900">
              2. Prix du jury familial (+2 points par trophée)
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(
                [
                  {
                    key: 'creativity' as const,
                    title: 'Coup de cœur Créativité',
                    desc: 'Pour l’idée la plus originale ou le détail inattendu.',
                  },
                  {
                    key: 'laughter' as const,
                    title: 'Roi / Reine du Fou Rire',
                    desc: 'Pour le dessin qui a fait éclater de rire toute la table.',
                  },
                  {
                    key: 'challenge' as const,
                    title: 'Maître du Défi Carnage',
                    desc: 'Pour avoir relevé ses contraintes haut la main.',
                  },
                ] as const
              ).map((trophy) => (
                <div
                  key={trophy.key}
                  className="bg-zinc-50 border border-zinc-200 rounded-xl p-4 space-y-3"
                >
                  <div>
                    <div className="flex items-center gap-2 text-zinc-900 font-bold text-base">
                      <Trophy className="w-4 h-4 text-amber-600 shrink-0" />
                      <h4>{trophy.title}</h4>
                    </div>
                    <p className="text-xs text-zinc-500 mt-1">{trophy.desc}</p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {contestArtists.map((artist) => {
                      const selected = awards[trophy.key] === artist.id;
                      return (
                        <button
                          key={artist.id}
                          type="button"
                          onClick={() =>
                            setAwards((prev) => ({
                              ...prev,
                              [trophy.key]: selected ? '' : artist.id,
                            }))
                          }
                          className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            selected
                              ? 'bg-zinc-900 text-white border-zinc-900'
                              : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                          }`}
                        >
                          {artist.name} ({artist.age} ans)
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Bonus Fun Awards Ceremony */}
            <div className="pt-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-display font-bold text-base text-zinc-900 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-blue-700" />
                    <span>Bonus : Prix Rigolos de la soirée</span>
                  </h4>
                  <p className="text-xs text-zinc-500">
                    Des trophées décalés pour que chacun reparte avec son fou rire !
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const next = pickRandomFunAwards(
                      2,
                      funAwardOptions.map((o) => o.label)
                    );
                    setFunAwardOptions(next);
                    setFunAwardWinners({});
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Autres prix rigolos
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {funAwardOptions.map((opt) => (
                  <div
                    key={opt.label}
                    className="bg-blue-50/40 border border-blue-200/80 rounded-xl p-4 space-y-3"
                  >
                    <div>
                      <h5 className="font-bold text-sm text-zinc-950">{opt.label}</h5>
                      <p className="text-xs text-zinc-600 mt-0.5">{opt.desc}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {contestArtists.map((artist) => {
                        const selected = funAwardWinners[opt.label] === artist.id;
                        return (
                          <button
                            key={artist.id}
                            type="button"
                            onClick={() =>
                              setFunAwardWinners((prev) => ({
                                ...prev,
                                [opt.label]: selected ? '' : artist.id,
                              }))
                            }
                            className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              selected
                                ? 'bg-blue-700 text-white border-blue-700'
                                : 'bg-white text-zinc-700 border-zinc-200 hover:border-blue-400'
                            }`}
                          >
                            {artist.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Note & Save */}
          <div className="space-y-2 pt-2">
            <label htmlFor="round-note" className="text-sm font-semibold text-zinc-900 block">
              Anecdote ou petit commentaire sur la manche (optionnel)
            </label>
            <input
              id="round-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ex. : L'ange qui livre une pizza en 1m30, fou rire général !"
              className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>

          {/* Google Drive Save Option */}
          <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-4 space-y-2.5">
            {driveToken ? (
              <label className="flex items-start gap-3 text-sm text-zinc-800 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={saveToDrive}
                  onChange={(e) => setSaveToDrive(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-zinc-300 accent-blue-700 cursor-pointer"
                />
                <span>
                  <strong className="font-semibold text-zinc-950">
                    Classer chaque dessin par enfant dans Google Drive (« dessins / Prénom / AAAA-MM-JJ - sujet.jpg »)
                  </strong>
                  <span className="block text-xs text-zinc-500 mt-0.5">
                    Connecté en tant que {driveUserEmail || 'compte Google'}
                  </span>
                </span>
              </label>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
                    <Cloud className="w-4 h-4 text-blue-700" />
                    Sauvegarder les photos sur Google Drive (« dessins »)
                  </p>
                  <p className="text-xs text-zinc-600">
                    Connectez votre compte Google pour archiver automatiquement les photos dans votre Drive.
                  </p>
                </div>
                <GoogleSignInButton onClick={onGoogleLogin} disabled={isLoggingIn} />
              </div>
            )}

            {driveUploadError && <p className="text-xs font-medium text-red-600">{driveUploadError}</p>}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-zinc-100">
            {savedNotice ? (
              <p className="text-sm font-semibold text-emerald-700 flex items-center gap-2">
                <Check className="w-4 h-4 shrink-0" />
                <span>{savedNotice}</span>
              </p>
            ) : (
              <p className="text-xs text-zinc-500">
                Les dessins et les trophées seront ajoutés aux Archives familiales.
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              {!savedNotice && (
                <button
                  type="button"
                  disabled={isSavingRound}
                  onClick={handleSaveContestRound}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isSavingRound ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Trophy className="w-4 h-4" />
                  )}
                  {isSavingRound ? 'Sauvegarde en cours...' : 'Archiver la manche et les dessins'}
                </button>
              )}

              <button
                type="button"
                onClick={onGoToGenerator}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-semibold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Retour au générateur
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Tabletop Mission Recap */}
      <section className="space-y-5">
        {draw.sharedPrompt ? (
          <div className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-blue-700 mb-1.5">
                  {draw.sharedPrompt.comicPanels
                    ? 'BD en 3 Cases · Suivez le rythme du chrono case par case'
                    : draw.sharedPrompt.twoWords
                      ? `${draw.sharedPrompt.twoWords.length} mots express au hasard`
                      : `Sujet de la manche · ${MODE_LABELS[draw.sharedPrompt.mode].label}`}
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 leading-snug mb-2">
                  {draw.sharedPrompt.title}
                </h2>
                <p className="text-sm sm:text-base text-zinc-600">{draw.sharedPrompt.spark}</p>
              </div>

              <button
                type="button"
                onClick={onNewDrawAndStay}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-bold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-blue-700" />
                <span>Réinitialiser le tirage</span>
              </button>
            </div>

            {draw.sharedPrompt.comicPanels && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                {draw.sharedPrompt.comicPanels.map((panelText, pIdx) => {
                  const activePanelIdx =
                    phase === 'RUNNING' && durationSeconds > 0
                      ? progressPct < 33.4
                        ? 0
                        : progressPct < 66.7
                          ? 1
                          : 2
                      : -1;
                  const isCurrentPanel = activePanelIdx === pIdx;

                  return (
                    <div
                      key={pIdx}
                      className={`rounded-xl border p-4 space-y-1.5 transition-all ${
                        isCurrentPanel
                          ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-500/20'
                          : 'bg-zinc-50 border-zinc-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-bold">
                        <span className="inline-flex items-center gap-1.5 text-emerald-700">
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Case {pIdx + 1}</span>
                        </span>
                        {isCurrentPanel && (
                          <span className="text-emerald-700">En cours</span>
                        )}
                      </div>
                      <p className="text-sm text-zinc-800 leading-relaxed">
                        {panelText.replace(/^Case\s*\d+\s*:\s*/i, '')}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
            {draw.graphicStyle ? (
              <div className="rounded-xl border border-violet-200 bg-violet-50/70 p-4 flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-0.5 min-w-0 flex-1">
                  <p className="text-xs font-bold text-violet-800 flex items-center gap-1.5">
                    <Palette className="w-4 h-4 shrink-0" />
                    <span>
                      Style graphique · {draw.graphicStyle.badge} :{' '}
                      <strong className="text-zinc-950">{draw.graphicStyle.title}</strong>
                    </span>
                  </p>
                  <p className="text-xs sm:text-sm text-zinc-700 leading-relaxed">
                    {draw.graphicStyle.instruction}
                  </p>
                </div>
                {onRollGraphicStyle && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={onRollGraphicStyle}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-violet-800 bg-white border border-violet-200 hover:bg-violet-50 rounded-lg cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Autre style
                    </button>
                    {onClearGraphicStyle && (
                      <button
                        type="button"
                        onClick={onClearGraphicStyle}
                        aria-label="Retirer le style graphique"
                        className="p-1.5 text-zinc-400 hover:text-zinc-800 bg-white border border-zinc-200 rounded-lg cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              onRollGraphicStyle && (
                <button
                  type="button"
                  onClick={onRollGraphicStyle}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold text-violet-800 bg-violet-50 hover:bg-violet-100 border border-violet-200 rounded-xl transition-colors cursor-pointer"
                >
                  <Palette className="w-3.5 h-3.5" />
                  <span>Ajouter une carte Style graphique (1 clic)</span>
                </button>
              )
            )}
          </div>
        ) : (
          <div className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-blue-700">Sujets individuels par joueur</p>
              <p className="text-sm font-bold text-zinc-900">
                Chacun a son propre sujet et ses défis adaptés !
              </p>
            </div>
            <button
              type="button"
              onClick={onNewDrawAndStay}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-bold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-blue-700" />
              <span>Réinitialiser le tirage</span>
            </button>
          </div>
        )}

        {onChangeReferenceImages && (
          <ReferenceImagesPanel
            references={referenceImages}
            onChange={onChangeReferenceImages}
            suggestedTerms={
              draw.sharedPrompt?.twoWords && draw.sharedPrompt.twoWords.length > 0
                ? draw.sharedPrompt.twoWords
                : draw.sharedPrompt?.title
                  ? [draw.sharedPrompt.title]
                  : []
            }
            subjectTitle={draw.sharedPrompt?.title ?? ''}
            driveToken={driveToken}
            refOwnerArtistName={refOwnerArtistName}
            compact
          />
        )}

        {(draw.sharedPrompt?.hasSquiggleStarter ||
          draw.assignments.some((a) => a.prompt.hasSquiggleStarter)) && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setShowOptionalSquiggle((v) => !v)}
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-50 rounded-xl transition-colors cursor-pointer"
            >
              {showOptionalSquiggle
                ? 'Masquer la forme de départ'
                : 'Afficher une forme de départ (optionnel)'}
            </button>
            {showOptionalSquiggle && (
              <SquiggleStarter seed={draw.squiggleSeed} onRegenerate={onRegenerateSquiggle} />
            )}
          </div>
        )}

        <div
          className={`grid grid-cols-1 ${draw.assignments.length >= 2 ? 'lg:grid-cols-2' : ''} gap-5`}
        >
          {draw.assignments.map((assignment) => {
            const artist = artists.find((a) => a.id === assignment.artistId);
            if (!artist) return null;
            const colorStyle = ARTIST_COLOR_STYLES[artist.color];
            const tierMeta = getAgeTierMeta(artist.age);

            return (
              <div
                key={artist.id}
                className="bg-white border border-zinc-200 rounded-2xl p-5 space-y-4"
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-zinc-100">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-8 h-8 rounded-lg ${colorStyle.swatch} text-white font-display font-bold text-sm flex items-center justify-center`}
                    >
                      {artist.name.slice(0, 1).toUpperCase() || '?'}
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-lg text-zinc-950 leading-tight">
                        {artist.name}
                      </h3>
                      <p className="text-xs text-zinc-500">
                        <span className="font-mono tabular-nums">{artist.age} ans</span> · {tierMeta.label}
                      </p>
                    </div>
                  </div>
                </div>

                {!draw.sharedPrompt && (
                  <div className="pb-3 border-b border-zinc-100 space-y-1">
                    <span className="text-xs font-medium text-blue-700">Sujet individuel</span>
                    <p className="font-display font-bold text-xl text-zinc-950">
                      {assignment.prompt.title}
                    </p>
                    <p className="text-sm text-zinc-600">{assignment.prompt.spark}</p>
                  </div>
                )}

                {(() => {
                  const chosenChallenges = getSelectedChallengesForAssignment(draw, assignment);
                  if (chosenChallenges.length === 0) {
                    return (
                      <p className="text-sm text-zinc-500">
                        Dessin libre sans contrainte supplémentaire.
                      </p>
                    );
                  }
                  return (
                    <div className="space-y-2.5">
                      <p className="text-xs font-medium text-zinc-500">
                        Cochez les défis choisis ({chosenChallenges.length}) au fur et à mesure :
                      </p>
                      {chosenChallenges.map((challenge) => {
                        const checkKey = `${artist.id}-${challenge.id}`;
                        const checked = Boolean(checkedChallenges[checkKey]);
                        return (
                          <button
                            key={challenge.id}
                            type="button"
                            onClick={() => toggleChallengeCheck(checkKey)}
                            className={`w-full text-left flex items-start gap-3 p-3 rounded-xl border transition-colors cursor-pointer ${
                              checked
                                ? 'bg-emerald-50 border-emerald-200'
                                : 'bg-zinc-50 border-zinc-200 hover:bg-zinc-100/70'
                            }`}
                          >
                            <span
                              className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                checked
                                  ? 'bg-emerald-600 border-emerald-600 text-white'
                                  : 'bg-white border-zinc-300'
                              }`}
                            >
                              {checked && <Check className="w-3.5 h-3.5" />}
                            </span>
                            <div className="min-w-0">
                              <p
                                className={`text-sm font-bold ${
                                  checked ? 'text-emerald-900 line-through' : 'text-zinc-900'
                                }`}
                              >
                                {challenge.title}
                              </p>
                              <p className="text-xs text-zinc-600 mt-0.5 leading-relaxed">
                                {challenge.detail}
                              </p>
                              <p className="text-[11px] text-zinc-500 mt-1">
                                {CATEGORY_LABELS[challenge.category]}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
