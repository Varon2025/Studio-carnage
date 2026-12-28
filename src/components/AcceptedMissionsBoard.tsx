import React, { useMemo, useState } from 'react';
import {
  BookmarkCheck,
  BookOpen,
  Calendar,
  CheckCircle2,
  Circle,
  Cloud,
  FileText,
  Image as ImageIcon,
  ImagePlus,
  Lightbulb,
  Palette,
  Play,
  Trash2,
} from 'lucide-react';
import { AcceptedMission, Artist } from '../types';
import { ARTIST_COLOR_STYLES, INTENSITY_LABELS, MODE_LABELS } from '../data/carnageData';
import { GAME_MODE_CARDS } from '../data/gameModesData';

interface AcceptedMissionsBoardProps {
  missions: AcceptedMission[];
  artists: Artist[];
  activeChildId: string | null;
  activeChildName: string | null;
  onOpenMissionBrief: (mission: AcceptedMission) => void;
  onResumeMission: (mission: AcceptedMission) => void;
  onUploadDrawingForMission: (mission: AcceptedMission) => void;
  onToggleMissionCompleted: (missionId: string) => void;
  onDeleteMission: (missionId: string) => void;
}

function formatMissionDate(iso: string): string {
  try {
    const date = new Date(iso);
    const dayStr = new Intl.DateTimeFormat('fr-FR', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(date);
    const timeStr = new Intl.DateTimeFormat('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
    return `${dayStr} · ${timeStr}`;
  } catch {
    return iso;
  }
}

export const AcceptedMissionsBoard: React.FC<AcceptedMissionsBoardProps> = ({
  missions,
  artists,
  activeChildId,
  activeChildName,
  onOpenMissionBrief,
  onResumeMission,
  onUploadDrawingForMission,
  onToggleMissionCompleted,
  onDeleteMission,
}) => {
  const [ownerFilter, setOwnerFilter] = useState<string>(activeChildId ?? 'all');
  const [showCompleted, setShowCompleted] = useState<boolean>(false);

  const visibleMissions = useMemo(() => {
    return missions.filter((m) => {
      if (!showCompleted && m.status === 'completed') return false;
      if (ownerFilter === 'all') return true;
      return m.artistId === ownerFilter || m.artistId === 'all';
    });
  }, [missions, ownerFilter, showCompleted]);

  const activeCount = useMemo(
    () =>
      missions.filter((m) => {
        if (m.status !== 'active') return false;
        if (ownerFilter === 'all') return true;
        return m.artistId === ownerFilter || m.artistId === 'all';
      }).length,
    [missions, ownerFilter]
  );

  const completedCount = useMemo(
    () =>
      missions.filter((m) => {
        if (m.status !== 'completed') return false;
        if (ownerFilter === 'all') return true;
        return m.artistId === ownerFilter || m.artistId === 'all';
      }).length,
    [missions, ownerFilter]
  );

  if (missions.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Missions et défis enregistrés"
      className="bg-white border-2 border-blue-200 rounded-3xl p-5 sm:p-6 space-y-5"
    >
      {/* Header + Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-700 flex items-center gap-1.5">
            <BookmarkCheck className="w-4 h-4" />
            <span>Base familiale · Fiches missions, conseils Gemini & références</span>
          </p>
          <h2 className="font-display font-extrabold text-xl sm:text-2xl text-zinc-950">
            {activeChildName && ownerFilter === activeChildId
              ? `Missions & défis de ${activeChildName}`
              : 'Carnet des missions enregistrées'}
          </h2>
        </div>

        {/* Owner Filter + Completed Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center bg-zinc-100 rounded-xl p-1 gap-1">
            <button
              type="button"
              onClick={() => setOwnerFilter('all')}
              className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                ownerFilter === 'all'
                  ? 'bg-white text-zinc-950 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              Tous ({missions.filter((m) => m.status === 'active').length})
            </button>
            {artists.map((artist) => {
              const count = missions.filter(
                (m) =>
                  m.status === 'active' && (m.artistId === artist.id || m.artistId === 'all')
              ).length;
              return (
                <button
                  key={artist.id}
                  type="button"
                  onClick={() => setOwnerFilter(artist.id)}
                  className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    ownerFilter === artist.id
                      ? 'bg-white text-zinc-950 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  {artist.name} ({count})
                </button>
              );
            })}
          </div>

          {completedCount > 0 && (
            <button
              type="button"
              onClick={() => setShowCompleted((v) => !v)}
              className={`px-3 py-1.5 min-h-[38px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                showCompleted
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : 'bg-white border-zinc-200 text-zinc-600 hover:text-zinc-950'
              }`}
            >
              {showCompleted
                ? `Masquer terminées (${completedCount})`
                : `Voir terminées (${completedCount})`}
            </button>
          )}
        </div>
      </div>

      {/* Missions Grid */}
      {visibleMissions.length === 0 ? (
        <div className="bg-zinc-50 border border-dashed border-zinc-300 rounded-2xl p-5 text-center space-y-1">
          <p className="text-sm font-semibold text-zinc-700">
            {activeCount === 0 && completedCount > 0
              ? 'Toutes les missions de ce filtre sont déjà terminées !'
              : 'Aucune mission en cours pour ce profil.'}
          </p>
          {completedCount > 0 && !showCompleted && (
            <button
              type="button"
              onClick={() => setShowCompleted(true)}
              className="text-xs font-bold text-blue-700 hover:underline cursor-pointer"
            >
              Afficher les {completedCount} mission(s) terminée(s)
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {visibleMissions.map((mission) => {
            const artistObj =
              mission.artistId !== 'all'
                ? artists.find((a) => a.id === mission.artistId) ?? null
                : null;
            const colorStyle = artistObj ? ARTIST_COLOR_STYLES[artistObj.color] : null;
            const gameMeta =
              GAME_MODE_CARDS.find((g) => g.id === mission.gameType) ?? GAME_MODE_CARDS[0];
            const isCompleted = mission.status === 'completed';
            const refCount = mission.referenceImages?.length ?? 0;
            const hasTips = Boolean(mission.geminiTips);
            const themeLabel =
              mission.themeMode && mission.themeMode !== 'all'
                ? MODE_LABELS[mission.themeMode].short
                : MODE_LABELS[mission.prompt.mode].short;

            const groupPlayerCount =
              mission.artistId !== 'all'
                ? 1
                : mission.drawSnapshot?.assignments.length ||
                  Math.max(
                    2,
                    mission.artistName
                      .split(/\s+VS\s+|,\s*|\s+&\s+/i)
                      .map((s) => s.trim())
                      .filter(Boolean).length
                  );
            const groupBadgeText =
              groupPlayerCount === 1
                ? mission.artistName.slice(0, 1).toUpperCase()
                : groupPlayerCount === 2
                  ? 'VS'
                  : `${groupPlayerCount}J`;
            const groupModeLabel =
              groupPlayerCount === 1
                ? 'Solo'
                : groupPlayerCount === 2
                  ? 'Duel · 2 joueurs'
                  : `${groupPlayerCount} joueurs`;

            return (
              <article
                key={mission.id}
                className={`rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors ${
                  isCompleted
                    ? 'bg-zinc-50 border-zinc-200 opacity-85'
                    : colorStyle
                      ? `${colorStyle.softBg} ${colorStyle.border}`
                      : 'bg-zinc-50 border-zinc-200'
                }`}
              >
                <div className="space-y-3">
                  {/* Top Row: Owner + Date + Status + Delete */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-xl ${
                          colorStyle?.swatch ?? 'bg-zinc-900'
                        } text-white font-display font-extrabold text-xs flex items-center justify-center shrink-0`}
                      >
                        {groupBadgeText}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-zinc-950 truncate flex items-center gap-1.5">
                          <span>{mission.artistName}</span>
                          <span className="font-normal text-zinc-500">
                            · {groupModeLabel} · {gameMeta.title}
                          </span>
                          {mission.syncedToFirestore ? (
                            <span
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold shrink-0"
                              title="Synchronisée en ligne sur Firebase"
                            >
                              <Cloud className="w-3 h-3" />
                              <span>Cloud</span>
                            </span>
                          ) : (
                            <span
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold shrink-0"
                              title="Enregistrée localement, en attente de synchronisation cloud"
                            >
                              <Cloud className="w-3 h-3" />
                              <span>Local</span>
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-zinc-500 flex items-center gap-1">
                          <Calendar className="w-3 h-3 shrink-0" />
                          <span>{formatMissionDate(mission.acceptedAtIso)}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleMissionCompleted(mission.id)}
                        title={
                          isCompleted ? 'Remettre en cours' : 'Marquer cette mission terminée'
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                          isCompleted
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white border border-zinc-200 text-zinc-700 hover:border-emerald-500'
                        }`}
                      >
                        {isCompleted ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Terminée</span>
                          </>
                        ) : (
                          <>
                            <Circle className="w-3.5 h-3.5" />
                            <span>En cours</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteMission(mission.id)}
                        title="Supprimer cette mission"
                        aria-label="Supprimer cette mission"
                        className="p-2 min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-white transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Mission Prompt Title & Theme/Style/Meta */}
                  <div className="space-y-1.5">
                    <h3
                      className={`font-display font-extrabold text-lg text-zinc-950 leading-snug ${
                        isCompleted ? 'line-through text-zinc-500' : ''
                      }`}
                    >
                      {mission.prompt.title}
                    </h3>
                    {mission.prompt.spark && (
                      <p className="text-xs text-zinc-600 leading-relaxed">
                        {mission.prompt.spark}
                      </p>
                    )}

                    {/* Compact metadata line: Theme, Graphic Style, Gemini Tips, References */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-zinc-200 font-semibold text-zinc-700">
                        <Palette className="w-3 h-3 text-violet-600" />
                        <span>
                          {themeLabel}
                          {mission.graphicStyle ? ` · ${mission.graphicStyle.title}` : ''}
                        </span>
                      </span>
                      {hasTips && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 font-semibold text-amber-900">
                          <Lightbulb className="w-3 h-3 text-amber-600" />
                          <span>Conseils Gemini</span>
                        </span>
                      )}
                      {refCount > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 border border-rose-200 font-semibold text-rose-800">
                          <ImageIcon className="w-3 h-3 text-rose-600" />
                          <span>
                            {refCount} réf{refCount > 1 ? 's' : ''}
                          </span>
                        </span>
                      )}
                    </div>

                    {/* 3-Panel Comic Recap if applicable */}
                    {mission.prompt.comicPanels && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 pt-1">
                        {mission.prompt.comicPanels.map((panel, idx) => (
                          <div
                            key={idx}
                            className="bg-white/90 border border-zinc-200 rounded-lg px-2.5 py-1.5 text-[11px] text-zinc-700"
                          >
                            <span className="font-bold text-emerald-700 inline-flex items-center gap-1">
                              <BookOpen className="w-3 h-3" />
                              Case {idx + 1} ·{' '}
                            </span>
                            {panel.replace(/^Case\s*\d+\s*:\s*/i, '')}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Accepted Challenges List */}
                  {mission.challenges.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                        Défi{mission.challenges.length > 1 ? 's' : ''} ({mission.challenges.length})
                      </p>
                      <div className="space-y-1.5">
                        {mission.challenges.map((ch, idx) => (
                          <div
                            key={`${mission.id}-${ch.id}-${idx}`}
                            className="bg-white border border-zinc-200 rounded-xl px-3 py-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-bold text-xs text-zinc-950">{ch.title}</p>
                              <span className="text-[10px] font-semibold text-zinc-500 shrink-0">
                                {INTENSITY_LABELS[ch.intensity].label}
                              </span>
                            </div>
                            <p className="text-[11px] text-zinc-600 leading-snug mt-0.5">
                              {ch.detail}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Action Footer: Fiche Mission + Resume + Upload Drawing */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-zinc-200/70">
                  <button
                    type="button"
                    onClick={() => onOpenMissionBrief(mission)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[42px] rounded-xl bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Fiche & Réfs</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onResumeMission(mission)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[42px] rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Reprendre</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onUploadDrawingForMission(mission)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[42px] rounded-xl bg-white hover:bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    <span>Dessin</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
