import React from 'react';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Cloud,
  ExternalLink,
  Flame,
  FolderOpen,
  ImagePlus,
  Palette,
  Play,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react';
import { AcceptedMission, Artist, MissionGeminiTips, ReferenceImageItem } from '../types';
import { INTENSITY_LABELS, MODE_LABELS } from '../data/carnageData';
import { GAME_MODE_CARDS } from '../data/gameModesData';
import { GeminiDrawingCoach } from './GeminiDrawingCoach';
import { ReferenceImagesPanel } from './ReferenceImagesPanel';

interface MissionBriefPanelProps {
  mission: AcceptedMission;
  artists: Artist[];
  firestoreConnected: boolean;
  driveToken?: string | null;
  refOwnerArtistName?: string;
  onClose: () => void;
  onLaunchContest: (mission: AcceptedMission) => void;
  onUploadDrawing: (mission: AcceptedMission) => void;
  onSaveMissionTips: (missionId: string, tips: MissionGeminiTips) => void;
  onSaveMissionReferences: (missionId: string, refs: ReferenceImageItem[]) => void;
}

export const MissionBriefPanel: React.FC<MissionBriefPanelProps> = ({
  mission,
  artists,
  firestoreConnected,
  driveToken = null,
  refOwnerArtistName = 'Famille',
  onClose,
  onLaunchContest,
  onUploadDrawing,
  onSaveMissionTips,
  onSaveMissionReferences,
}) => {
  const isSolo = mission.artistId !== 'all';
  const soloArtist = isSolo ? artists.find((a) => a.id === mission.artistId) ?? null : null;
  const targetAges = soloArtist
    ? [soloArtist.age]
    : artists.filter((a) => a.active).map((a) => a.age);
  const safeAges = targetAges.length > 0 ? targetAges : [10, 13];

  const gameMeta =
    GAME_MODE_CARDS.find((g) => g.id === mission.gameType) ?? GAME_MODE_CARDS[0];
  const themeMeta =
    mission.themeMode && mission.themeMode !== 'all'
      ? MODE_LABELS[mission.themeMode]
      : MODE_LABELS[mission.prompt.mode];

  const suggestedTerms =
    mission.prompt.twoWords && mission.prompt.twoWords.length > 0
      ? mission.prompt.twoWords
      : [mission.prompt.title];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Fiche mission enregistrée"
      className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs overflow-y-auto p-3 sm:p-6 flex items-start justify-center"
    >
      <div className="w-full max-w-4xl bg-zinc-50 border border-zinc-200 rounded-3xl shadow-xl overflow-hidden my-2 sm:my-6 animate-card-pop">
        {/* Top Banner */}
        <div className="bg-zinc-950 text-white px-5 sm:px-7 py-5 flex items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-emerald-300">
                {firestoreConnected || mission.syncedToFirestore ? (
                  <>
                    <Cloud className="w-4 h-4" />
                    <span>Enregistrée dans la base familiale (Firestore)</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Enregistrée dans ton carnet local</span>
                  </>
                )}
              </span>
              <span className="text-zinc-500">·</span>
              <span className="text-zinc-300 inline-flex items-center gap-1">
                {isSolo ? <User className="w-3.5 h-3.5" /> : <Users className="w-3.5 h-3.5" />}
                <span>
                  {isSolo
                    ? `Solo · ${mission.artistName}${soloArtist ? ` (${soloArtist.age} ans)` : ''}`
                    : `Collectif · ${mission.artistName}`}
                </span>
              </span>
              {mission.durationMinutes && (
                <>
                  <span className="text-zinc-500">·</span>
                  <span className="text-zinc-300 inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{mission.durationMinutes} min</span>
                  </span>
                </>
              )}
              {mission.driveRefFolderUrl && (
                <>
                  <span className="text-zinc-500">·</span>
                  <a
                    href={mission.driveRefFolderUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-300 hover:text-blue-200 font-semibold underline"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>Dossier Drive /réf</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </>
              )}
            </div>

            <h2 className="font-display font-extrabold text-2xl sm:text-3xl leading-tight">
              Voici ce qui est attendu !
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fiche mission"
            className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-7 space-y-5">
          {/* 3-Column Clear Expected Brief: 1. Dessin, 2. Thème & Style, 3. Défi(s) */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {/* 1. Le Dessin */}
            <div className="md:col-span-2 bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5 space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>1. Le dessin choisi · {gameMeta.title}</span>
              </p>
              <h3 className="font-display font-extrabold text-xl sm:text-2xl text-zinc-950 leading-snug">
                {mission.prompt.title}
              </h3>
              {mission.prompt.spark && (
                <p className="text-sm text-zinc-700 leading-relaxed">{mission.prompt.spark}</p>
              )}

              {mission.prompt.twoWords && mission.prompt.twoWords.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {mission.prompt.twoWords.map((w, i) => (
                    <span
                      key={`${w}-${i}`}
                      className="px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-xs font-bold text-blue-900"
                    >
                      {w}
                    </span>
                  ))}
                </div>
              )}

              {mission.prompt.comicPanels && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
                  {mission.prompt.comicPanels.map((panel, idx) => (
                    <div
                      key={idx}
                      className="bg-zinc-50 border border-zinc-200 rounded-xl p-2.5 text-xs text-zinc-700"
                    >
                      <p className="font-bold text-emerald-700 flex items-center gap-1 mb-0.5">
                        <BookOpen className="w-3 h-3" />
                        <span>Case {idx + 1}</span>
                      </p>
                      <p>{panel.replace(/^Case\s*\d+\s*:\s*/i, '')}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 2. Thème & Style */}
            <div className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5 space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-violet-700 flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5" />
                  <span>2. Thème & Style</span>
                </p>
                <div className="rounded-xl bg-zinc-50 border border-zinc-200 p-3 space-y-0.5">
                  <p className="text-xs font-bold text-zinc-950">{themeMeta.label}</p>
                  <p className="text-[11px] text-zinc-600">{themeMeta.description}</p>
                </div>

                {mission.graphicStyle && (
                  <div className="rounded-xl bg-violet-50 border border-violet-200 p-3 space-y-0.5">
                    <p className="text-xs font-bold text-violet-900">
                      Style : {mission.graphicStyle.title}
                    </p>
                    {mission.graphicStyle.instruction && (
                      <p className="text-[11px] text-violet-800">
                        {mission.graphicStyle.instruction}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {mission.prompt.carnageTip && (
                <p className="text-[11px] text-zinc-600 pt-2 border-t border-zinc-100">
                  <strong className="text-red-600">Esprit Carnage : </strong>
                  {mission.prompt.carnageTip}
                </p>
              )}
            </div>
          </section>

          {/* 3. Défi(s) à relever */}
          <section className="bg-white border border-zinc-200 rounded-2xl p-4 sm:p-5 space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5" />
              <span>
                3. Défi{mission.challenges.length > 1 ? 's' : ''} à relever (
                {mission.challenges.length})
              </span>
            </p>
            {mission.challenges.length === 0 ? (
              <p className="text-sm text-zinc-600">
                Aucun défi imposé : dessin 100 % libre, amuse-toi !
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {mission.challenges.map((ch, idx) => (
                  <div
                    key={`${ch.id}-${idx}`}
                    className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-3 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-display font-bold text-sm text-zinc-950">{ch.title}</p>
                      <span className="text-[10px] font-bold text-amber-800 shrink-0">
                        {INTENSITY_LABELS[ch.intensity].label}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-700 leading-relaxed">{ch.detail}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 4. Conseils Gemini (auto-loaded once & saved to Firestore) */}
          <GeminiDrawingCoach
            words={mission.prompt.twoWords}
            wordEntries={mission.prompt.wordEntries}
            subjectTitle={mission.prompt.title}
            ages={safeAges}
            artistName={mission.artistName}
            themeLabel={themeMeta.label}
            graphicStyleTitle={mission.graphicStyle?.title}
            challengeTitles={mission.challenges.map((c) => `${c.title} (${c.detail})`)}
            initialTips={mission.geminiTips ?? null}
            autoFetch={!mission.geminiTips}
            alwaysExpanded
            onTipsLoaded={(tips) => onSaveMissionTips(mission.id, tips)}
          />

          {/* 5. Reference Images Board (URL / Pinterest / Uploaded Image + Switcher) */}
          <ReferenceImagesPanel
            references={mission.referenceImages ?? []}
            onChange={(nextRefs) => onSaveMissionReferences(mission.id, nextRefs)}
            suggestedTerms={suggestedTerms}
            subjectTitle={mission.prompt.title}
            driveToken={driveToken}
            refOwnerArtistName={isSolo ? mission.artistName : refOwnerArtistName}
          />

          {/* Action Footer */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-2 border-t border-zinc-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-3 min-h-[46px] text-xs font-bold text-zinc-700 bg-white hover:bg-zinc-100 border border-zinc-300 rounded-xl transition-colors cursor-pointer"
            >
              Retour à l’atelier
            </button>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <button
                type="button"
                onClick={() => onUploadDrawing(mission)}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] text-xs font-bold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-xl transition-colors cursor-pointer"
              >
                <ImagePlus className="w-4 h-4" />
                <span>Charger mon dessin terminé</span>
              </button>

              <button
                type="button"
                onClick={() => onLaunchContest(mission)}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[48px] text-sm font-extrabold text-white bg-blue-700 hover:bg-blue-800 rounded-xl transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4" />
                <span>Lancer le chrono & dessiner !</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
