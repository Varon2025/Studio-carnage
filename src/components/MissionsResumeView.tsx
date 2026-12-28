import React, { useMemo, useState } from 'react';
import {
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  Clock,
  Cloud,
  Dices,
  ExternalLink,
  Flame,
  FolderOpen,
  Image as ImageIcon,
  ImagePlus,
  Link2,
  Loader2,
  Maximize2,
  Palette,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import { AcceptedMission, Artist, ReferenceImageItem } from '../types';
import { ARTIST_COLOR_STYLES, INTENSITY_LABELS, MODE_LABELS } from '../data/carnageData';
import { GAME_MODE_CARDS } from '../data/gameModesData';
import { ReferencePupitreFullscreen } from './ReferenceImagesPanel';

interface MissionsResumeViewProps {
  missions: AcceptedMission[];
  artists: Artist[];
  activeChildId?: string | null;
  firestoreConnected: boolean;
  isReconnectingCloud?: boolean;
  cloudSyncError?: string | null;
  onReconnectCloud?: () => void;
  onSyncPendingMissions?: () => void;
  onOpenMissionBrief: (mission: AcceptedMission) => void;
  onResumeToContest: (mission: AcceptedMission) => void;
  onResumeToWorkshop: (mission: AcceptedMission) => void;
  onUploadDrawingForMission: (mission: AcceptedMission) => void;
  onToggleMissionCompleted: (missionId: string) => void;
  onDeleteMission: (missionId: string) => void;
  onCreateNewMission: () => void;
}

function formatDateTimeFr(iso: string): string {
  try {
    return new Intl.DateTimeFormat('fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export const MissionsResumeView: React.FC<MissionsResumeViewProps> = ({
  missions,
  artists,
  activeChildId = null,
  firestoreConnected,
  isReconnectingCloud = false,
  cloudSyncError = null,
  onReconnectCloud,
  onSyncPendingMissions,
  onOpenMissionBrief,
  onResumeToContest,
  onResumeToWorkshop,
  onUploadDrawingForMission,
  onToggleMissionCompleted,
  onDeleteMission,
  onCreateNewMission,
}) => {
  const [statusFilter, setStatusFilter] = useState<'active' | 'completed' | 'all'>('active');
  const [artistFilter, setArtistFilter] = useState<string>(activeChildId || 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [pupitreState, setPupitreState] = useState<{
    references: ReferenceImageItem[];
    initialIndex: number;
    subjectTitle: string;
  } | null>(null);

  const activeCount = useMemo(
    () => missions.filter((m) => m.status === 'active').length,
    [missions]
  );
  const completedCount = useMemo(
    () => missions.filter((m) => m.status === 'completed').length,
    [missions]
  );
  const pendingCloudCount = useMemo(
    () => missions.filter((m) => !m.syncedToFirestore).length,
    [missions]
  );

  const filteredMissions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return missions.filter((m) => {
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;

      if (artistFilter !== 'all') {
        const matchesDirect = m.artistId === artistFilter;
        const matchesParticipant =
          Array.isArray(m.participantArtistIds) && m.participantArtistIds.includes(artistFilter);
        const matchesAll = m.artistId === 'all' && !m.participantArtistIds?.length;
        if (!matchesDirect && !matchesParticipant && !matchesAll) return false;
      }

      if (q) {
        const haystack = [
          m.prompt.title,
          m.prompt.spark,
          ...(m.prompt.twoWords ?? []),
          m.artistName,
          m.graphicStyle?.title ?? '',
          ...m.challenges.map((c) => `${c.title} ${c.detail}`),
          ...(m.referenceImages ?? []).map((r) => `${r.label} ${r.url}`),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [missions, statusFilter, artistFilter, searchQuery]);

  const effectiveStatusEmpty =
    statusFilter === 'active' && activeCount === 0 && completedCount > 0;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span
              className={`inline-flex items-center gap-1.5 ${
                firestoreConnected ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {firestoreConnected ? (
                <>
                  <Cloud className="w-4 h-4" />
                  <span>Cloud actif · synchronisé automatiquement entre PC et téléphone</span>
                </>
              ) : (
                <>
                  <BookmarkCheck className="w-4 h-4" />
                  <span>Mode local · connecte Google pour synchroniser entre appareils</span>
                </>
              )}
            </span>
          </div>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-zinc-950 tracking-tight leading-tight">
            Base familiale · Fiches missions, conseils & références
          </h1>
          <p className="text-sm text-zinc-600 max-w-2xl">
            Retrouve tous les dessins choisis (joueurs, mots, thème, style, défis, conseils Gemini et modèles photo en Mode Pupitre plein écran) sur tous tes appareils.
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateNewMission}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] text-xs font-extrabold text-white bg-blue-700 hover:bg-blue-800 rounded-xl transition-colors cursor-pointer shrink-0"
        >
          <Dices className="w-4 h-4" />
          <span>Nouvelle mission</span>
        </button>
      </section>

      {/* Cloud Sync Warning / 1-Click Reconnect or Pending Push */}
      {(!firestoreConnected || cloudSyncError || pendingCloudCount > 0) && (
        <section className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-semibold text-amber-950 leading-relaxed">
            {cloudSyncError ||
              (!firestoreConnected
                ? 'La synchronisation cloud n’est pas encore active sur cet appareil. Connecte ton compte Google pour retrouver et partager automatiquement tes fiches entre PC et téléphone.'
                : `${pendingCloudCount} fiche${pendingCloudCount > 1 ? 's' : ''} mission${pendingCloudCount > 1 ? 's' : ''} en attente d’envoi vers le cloud Firebase.`)}
          </p>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {firestoreConnected && pendingCloudCount > 0 && onSyncPendingMissions && (
              <button
                type="button"
                disabled={isReconnectingCloud}
                onClick={onSyncPendingMissions}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-extrabold transition-colors cursor-pointer"
              >
                <Cloud className="w-3.5 h-3.5" />
                <span>Synchroniser ({pendingCloudCount})</span>
              </button>
            )}
            {(!firestoreConnected || cloudSyncError) && onReconnectCloud && (
              <button
                type="button"
                disabled={isReconnectingCloud}
                onClick={onReconnectCloud}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-xs font-extrabold transition-colors cursor-pointer"
              >
                {isReconnectingCloud ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Cloud className="w-3.5 h-3.5" />
                )}
                <span>{isReconnectingCloud ? 'Connexion Firebase…' : 'Activer la synchro cloud'}</span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* Filters & Search Bar */}
      <section className="bg-white border border-zinc-200 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Status tabs */}
          <div className="inline-flex items-center bg-zinc-100 rounded-xl p-1 gap-1">
            <button
              type="button"
              onClick={() => setStatusFilter('active')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                statusFilter === 'active'
                  ? 'bg-zinc-950 text-white shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              En cours ({activeCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('completed')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                statusFilter === 'completed'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              Terminées ({completedCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                statusFilter === 'all'
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              Toutes ({missions.length})
            </button>
          </div>

          {/* Search box */}
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher un sujet, mot, défi, joueur…"
              className="w-full pl-9 pr-3 py-2 min-h-[40px] text-base sm:text-xs bg-zinc-50 border border-zinc-200 rounded-xl text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:bg-white"
            />
          </div>
        </div>

        {/* Artist Filter Strip */}
        {artists.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-zinc-100">
            <span className="text-[11px] font-bold text-zinc-500 mr-1">Joueur :</span>
            <button
              type="button"
              onClick={() => setArtistFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                artistFilter === 'all'
                  ? 'bg-zinc-950 text-white'
                  : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
              }`}
            >
              Toute la famille
            </button>
            {artists.map((artist) => {
              const selected = artistFilter === artist.id;
              const style = ARTIST_COLOR_STYLES[artist.color];
              return (
                <button
                  key={artist.id}
                  type="button"
                  onClick={() => setArtistFilter(artist.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    selected
                      ? 'bg-zinc-950 text-white'
                      : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${style.swatch}`} />
                  <span>{artist.name}</span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Empty States */}
      {missions.length === 0 ? (
        <section className="bg-white border-2 border-dashed border-zinc-200 rounded-3xl p-8 sm:p-12 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center">
            <BookmarkCheck className="w-7 h-7" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="font-display font-extrabold text-xl text-zinc-950">
              Aucune mission enregistrée pour l’instant
            </h2>
            <p className="text-sm text-zinc-600 leading-relaxed">
              Dès que tu choisis un dessin, un thème et un défi dans l’Atelier et que tu valides ou lances le chrono, tout est sauvegardé ici automatiquement (mots, défis, conseils Gemini et images de référence).
            </p>
          </div>
          <button
            type="button"
            onClick={onCreateNewMission}
            className="inline-flex items-center gap-2 px-5 py-3 min-h-[46px] rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-extrabold transition-colors cursor-pointer"
          >
            <Dices className="w-4 h-4" />
            <span>Préparer mon premier dessin</span>
          </button>
        </section>
      ) : filteredMissions.length === 0 ? (
        <section className="bg-white border border-zinc-200 rounded-2xl p-8 text-center space-y-3">
          <p className="font-display font-bold text-base text-zinc-900">
            {effectiveStatusEmpty
              ? 'Toutes les missions sont terminées !'
              : 'Aucune mission ne correspond à ce filtre.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {effectiveStatusEmpty && (
              <button
                type="button"
                onClick={() => setStatusFilter('completed')}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                Voir les {completedCount} missions terminées
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setStatusFilter('all');
                setArtistFilter('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-xs font-bold cursor-pointer"
            >
              Afficher toutes les missions
            </button>
          </div>
        </section>
      ) : (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredMissions.map((mission) => {
            const isSolo = mission.artistId !== 'all';
            const soloArtist = isSolo
              ? artists.find((a) => a.id === mission.artistId) ?? null
              : null;
            const participantArtists = (mission.participantArtistIds ?? [])
              .map((id) => artists.find((a) => a.id === id))
              .filter((a): a is Artist => Boolean(a));
            const gameMeta =
              GAME_MODE_CARDS.find((g) => g.id === mission.gameType) ?? GAME_MODE_CARDS[0];
            const themeMeta =
              mission.themeMode && mission.themeMode !== 'all'
                ? MODE_LABELS[mission.themeMode]
                : MODE_LABELS[mission.prompt.mode];
            const refs = mission.referenceImages ?? [];
            const isDone = mission.status === 'completed';

            return (
              <article
                key={mission.id}
                className={`bg-white rounded-3xl border-2 p-5 sm:p-6 flex flex-col justify-between gap-4 transition-all ${
                  isDone ? 'border-emerald-200/90 bg-emerald-50/15' : 'border-zinc-200 hover:border-blue-300'
                }`}
              >
                <div className="space-y-3.5">
                  {/* Top Meta Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {isSolo && soloArtist ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-100 text-zinc-900 text-xs font-bold">
                          <span
                            className={`w-2.5 h-2.5 rounded-full ${ARTIST_COLOR_STYLES[soloArtist.color].swatch}`}
                          />
                          <span>{soloArtist.name}</span>
                        </span>
                      ) : participantArtists.length > 0 ? (
                        participantArtists.map((a) => (
                          <span
                            key={a.id}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-zinc-100 text-zinc-900 text-[11px] font-bold"
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${ARTIST_COLOR_STYLES[a.color].swatch}`}
                            />
                            <span>{a.name}</span>
                          </span>
                        ))
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-100 text-zinc-800 text-xs font-bold">
                          {isSolo ? <User className="w-3.5 h-3.5" /> : <Users className="w-3.5 h-3.5" />}
                          <span>{mission.artistName}</span>
                        </span>
                      )}

                      <span className="px-2 py-0.5 rounded-lg bg-blue-50 text-blue-800 text-[11px] font-bold">
                        {gameMeta.title}
                      </span>

                      <span className="px-2 py-0.5 rounded-lg bg-zinc-100 text-zinc-700 text-[11px] font-semibold">
                        {themeMeta.label}
                      </span>

                      {mission.durationMinutes && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-zinc-100 text-zinc-700 text-[11px] font-semibold">
                          <Clock className="w-3 h-3" />
                          <span>{mission.durationMinutes} min</span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px]">
                      {isDone ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Terminée</span>
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-800 font-bold">
                          En cours
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Subject & Date */}
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="text-zinc-500">
                        Enregistrée le {formatDateTimeFr(mission.acceptedAtIso)}
                      </span>
                      {mission.syncedToFirestore ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
                          <Cloud className="w-3 h-3" />
                          <span>En ligne · Cloud</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 font-bold">
                          <Cloud className="w-3 h-3" />
                          <span>Local · En attente cloud</span>
                        </span>
                      )}
                    </div>
                    <h2 className="font-display font-extrabold text-xl text-zinc-950 leading-snug">
                      {mission.prompt.title}
                    </h2>
                    {mission.prompt.spark && (
                      <p className="text-xs text-zinc-600 leading-relaxed line-clamp-2">
                        {mission.prompt.spark}
                      </p>
                    )}
                  </div>

                  {/* Words + Graphic Style */}
                  {((mission.prompt.twoWords && mission.prompt.twoWords.length > 0) ||
                    mission.graphicStyle) && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {mission.prompt.twoWords?.map((w, idx) => (
                        <span
                          key={`${w}-${idx}`}
                          className="px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-xs font-bold text-blue-900"
                        >
                          {w}
                        </span>
                      ))}
                      {mission.graphicStyle && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-50 border border-violet-200 text-xs font-bold text-violet-900">
                          <Palette className="w-3.5 h-3.5" />
                          <span>{mission.graphicStyle.title}</span>
                        </span>
                      )}
                    </div>
                  )}

                  {/* Comic 3 Panels if BD */}
                  {mission.prompt.comicPanels && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                      {mission.prompt.comicPanels.map((panel, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl bg-zinc-50 border border-zinc-200 p-2 text-[11px] text-zinc-700"
                        >
                          <p className="font-bold text-emerald-700 flex items-center gap-1 mb-0.5">
                            <BookOpen className="w-3 h-3" />
                            <span>Case {idx + 1}</span>
                          </p>
                          <p className="line-clamp-2">{panel.replace(/^Case\s*\d+\s*:\s*/i, '')}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Challenges */}
                  {mission.challenges.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700 flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5" />
                        <span>
                          Défi{mission.challenges.length > 1 ? 's' : ''} ({mission.challenges.length})
                        </span>
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {mission.challenges.map((ch, idx) => (
                          <div
                            key={`${ch.id}-${idx}`}
                            title={ch.detail}
                            className="px-2.5 py-1 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950"
                          >
                            <span className="font-bold">{ch.title}</span>
                            <span className="text-[10px] text-amber-700 ml-1.5">
                              ({INTENSITY_LABELS[ch.intensity].label})
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Gemini Tips Summary */}
                  {mission.geminiTips && (
                    <div className="rounded-xl bg-indigo-50/70 border border-indigo-200/80 p-3 space-y-1">
                      <p className="text-[11px] font-bold text-indigo-800 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Conseils Gemini enregistrés</span>
                      </p>
                      <p className="text-xs text-indigo-950 leading-relaxed line-clamp-2">
                        {mission.geminiTips.sceneIdea}
                      </p>
                    </div>
                  )}

                  {/* Reference Images & Pinterest Links Strip */}
                  {refs.length > 0 && (
                    <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-3 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-bold text-zinc-700 flex items-center gap-1.5">
                          <ImageIcon className="w-3.5 h-3.5 text-rose-600" />
                          <span>
                            {refs.length} image{refs.length > 1 ? 's' : ''} / lien
                            {refs.length > 1 ? 's' : ''} de référence
                          </span>
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            setPupitreState({
                              references: refs,
                              initialIndex: 0,
                              subjectTitle: mission.prompt.title,
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-950 hover:bg-zinc-800 text-white text-[11px] font-bold cursor-pointer"
                        >
                          <Maximize2 className="w-3 h-3" />
                          <span>Pupitre plein écran</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                        {refs.map((ref, idx) => {
                          const thumb = ref.dataUrl || (ref.kind === 'url' ? ref.url : '');
                          return (
                            <div
                              key={ref.id}
                              className="flex items-center gap-2 p-1.5 pr-2.5 rounded-xl bg-white border border-zinc-200 shrink-0 max-w-[190px]"
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setPupitreState({
                                    references: refs,
                                    initialIndex: idx,
                                    subjectTitle: mission.prompt.title,
                                  })
                                }
                                title="Ouvrir dans le Pupitre plein écran"
                                className="w-10 h-10 rounded-lg overflow-hidden bg-zinc-100 flex items-center justify-center shrink-0 cursor-pointer"
                              >
                                {thumb ? (
                                  <img
                                    src={thumb}
                                    alt={ref.label}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <Link2 className="w-4 h-4 text-rose-600" />
                                )}
                              </button>
                              <div className="min-w-0">
                                <p className="text-[11px] font-bold text-zinc-900 truncate">
                                  {ref.label}
                                </p>
                                {ref.url ? (
                                  <a
                                    href={ref.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-blue-700 hover:underline"
                                  >
                                    <span>{ref.kind === 'pinterest' ? 'Pinterest' : 'Lien'}</span>
                                    <ExternalLink className="w-2.5 h-2.5" />
                                  </a>
                                ) : (
                                  <span className="text-[10px] text-zinc-500">Image sauvée</span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Archived Google Drive Links */}
                  {(mission.driveRefFolderUrl || mission.driveDrawingUrl) && (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {mission.driveRefFolderUrl && (
                        <a
                          href={mission.driveRefFolderUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-xs font-bold text-blue-800 transition-colors"
                        >
                          <FolderOpen className="w-3.5 h-3.5" />
                          <span>Références archivées Drive (/réf)</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {mission.driveDrawingUrl && (
                        <a
                          href={mission.driveDrawingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-xs font-bold text-emerald-800 transition-colors"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Dessin sur Drive</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  )}
                </div>

                {/* Actions Footer */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-zinc-100">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onResumeToContest(mission)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-extrabold transition-colors cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Reprendre (Chrono)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenMissionBrief(mission)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-900 text-xs font-bold transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Fiche & Réfs</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onResumeToWorkshop(mission)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-white hover:bg-zinc-100 border border-zinc-200 text-zinc-700 text-xs font-bold transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Modifier</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onUploadDrawingForMission(mission)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 text-xs font-bold transition-colors cursor-pointer"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>Charger fini</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleMissionCompleted(mission.id)}
                      title={isDone ? 'Remettre en cours' : 'Marquer comme terminée'}
                      className={`w-10 h-10 flex items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                        isDone
                          ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                          : 'bg-white text-zinc-500 border-zinc-200 hover:text-emerald-700 hover:border-emerald-300'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteMission(mission.id)}
                      aria-label="Supprimer cette mission"
                      className="w-10 h-10 flex items-center justify-center rounded-xl text-zinc-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Direct Fullscreen Pupitre Launcher */}
      {pupitreState && (
        <ReferencePupitreFullscreen
          references={pupitreState.references}
          initialIndex={pupitreState.initialIndex}
          subjectTitle={pupitreState.subjectTitle}
          onClose={() => setPupitreState(null)}
        />
      )}
    </div>
  );
};
