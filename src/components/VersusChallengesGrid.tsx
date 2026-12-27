import React from 'react';
import { BookmarkCheck, Check, Dices, Lock, RefreshCw, Unlock } from 'lucide-react';
import {
  ActiveDraw,
  Artist,
  ArtistAssignment,
  ChallengeCard,
  DrawingPrompt,
  IntensityLevel,
} from '../types';
import {
  ARTIST_COLOR_STYLES,
  CATEGORY_LABELS,
  getAgeTierMeta,
  getSelectedChallengesFromPool,
  INTENSITY_LABELS,
  MODE_LABELS,
} from '../data/carnageData';

interface VersusChallengesGridProps {
  artists: Artist[];
  draw: ActiveDraw;
  onToggleSelectSharedChallenge: (challengeId: string) => void;
  onToggleLockSharedChallenge: (challengeId: string) => void;
  onRerollSharedChallenge: (challengeIndex: number) => void;
  onToggleLockArtistPrompt: (artistId: string) => void;
  onRerollArtistPrompt: (artistId: string) => void;
  onToggleSelectArtistChallenge: (artistId: string, challengeId: string) => void;
  onToggleLockArtistChallenge: (artistId: string, challengeId: string) => void;
  onRerollArtistChallenge: (artistId: string, challengeIndex: number) => void;
  onRerollAllChallenges: () => void;
  onAcceptArtistMission?: (
    artist: Artist,
    prompt: DrawingPrompt,
    challenges: ChallengeCard[]
  ) => void;
  isArtistMissionAccepted?: (artistId: string, promptTitle: string) => boolean;
}

const TIER_STYLES: Record<
  IntensityLevel,
  {
    badgeSelected: string;
    badgeIdle: string;
    cardSelected: string;
    cardIdle: string;
    checkBg: string;
  }
> = {
  cool: {
    badgeSelected: 'bg-emerald-600 text-white',
    badgeIdle: 'bg-emerald-100 text-emerald-800',
    cardSelected: 'bg-emerald-50/90 border-emerald-500 ring-2 ring-emerald-500/20',
    cardIdle: 'bg-white border-zinc-200 hover:border-emerald-300',
    checkBg: 'bg-emerald-600 border-emerald-600 text-white',
  },
  pimente: {
    badgeSelected: 'bg-amber-600 text-white',
    badgeIdle: 'bg-amber-100 text-amber-900',
    cardSelected: 'bg-amber-50/90 border-amber-500 ring-2 ring-amber-500/20',
    cardIdle: 'bg-white border-zinc-200 hover:border-amber-300',
    checkBg: 'bg-amber-600 border-amber-600 text-white',
  },
  carnage: {
    badgeSelected: 'bg-red-600 text-white',
    badgeIdle: 'bg-red-100 text-red-800',
    cardSelected: 'bg-red-50/90 border-red-500 ring-2 ring-red-500/20',
    cardIdle: 'bg-white border-zinc-200 hover:border-red-300',
    checkBg: 'bg-red-600 border-red-600 text-white',
  },
};

export const VersusChallengesGrid: React.FC<VersusChallengesGridProps> = ({
  artists,
  draw,
  onToggleSelectSharedChallenge,
  onToggleLockSharedChallenge,
  onRerollSharedChallenge,
  onToggleLockArtistPrompt,
  onRerollArtistPrompt,
  onToggleSelectArtistChallenge,
  onToggleLockArtistChallenge,
  onRerollArtistChallenge,
  onRerollAllChallenges,
  onAcceptArtistMission,
  isArtistMissionAccepted,
}) => {
  const isSharedIdentical = draw.distributionMode === 'shared_identical';

  // Resolve assignments paired with their artist object
  const resolvedEntries: { artist: Artist; assignment: ArtistAssignment }[] = [];
  for (const assignment of draw.assignments) {
    const artist = artists.find((a) => a.id === assignment.artistId);
    if (artist) {
      resolvedEntries.push({ artist, assignment });
    }
  }

  const renderChallengeCard = (
    challenge: ChallengeCard,
    idx: number,
    artistId: string,
    isLocked: boolean,
    isSelected: boolean
  ) => {
    const tierStyle = TIER_STYLES[challenge.intensity] ?? TIER_STYLES.pimente;

    return (
      <div
        key={`${artistId}-${challenge.id}-${idx}`}
        role="button"
        tabIndex={0}
        aria-pressed={isSelected}
        onClick={() =>
          isSharedIdentical
            ? onToggleSelectSharedChallenge(challenge.id)
            : onToggleSelectArtistChallenge(artistId, challenge.id)
        }
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (isSharedIdentical) {
              onToggleSelectSharedChallenge(challenge.id);
            } else {
              onToggleSelectArtistChallenge(artistId, challenge.id);
            }
          }
        }}
        className={`animate-card-pop rounded-xl border-2 p-3.5 sm:p-4 space-y-2 transition-all cursor-pointer select-none ${
          isSelected ? tierStyle.cardSelected : tierStyle.cardIdle
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                isSelected ? tierStyle.checkBg : 'bg-white border-zinc-300'
              }`}
            >
              {isSelected && <Check className="w-3.5 h-3.5" />}
            </span>

            <span
              className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold uppercase tracking-wide shrink-0 ${
                isSelected ? tierStyle.badgeSelected : tierStyle.badgeIdle
              }`}
            >
              {INTENSITY_LABELS[challenge.intensity].label}
            </span>

            <span className="text-[11px] text-zinc-500 truncate">
              {CATEGORY_LABELS[challenge.category]}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (isSharedIdentical) {
                  onToggleLockSharedChallenge(challenge.id);
                } else {
                  onToggleLockArtistChallenge(artistId, challenge.id);
                }
              }}
              aria-label={isLocked ? 'Déverrouiller ce défi' : 'Verrouiller ce défi'}
              title={isLocked ? 'Défi verrouillé' : 'Verrouiller ce défi'}
              className={`min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                isLocked
                  ? 'bg-blue-700 text-white'
                  : 'text-zinc-500 hover:text-zinc-900 hover:bg-white/80'
              }`}
            >
              {isLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (isSharedIdentical) {
                  onRerollSharedChallenge(idx);
                } else {
                  onRerollArtistChallenge(artistId, idx);
                }
              }}
              aria-label={`Relancer ce défi ${INTENSITY_LABELS[challenge.intensity].label}`}
              title={`Autre défi ${INTENSITY_LABELS[challenge.intensity].label}`}
              className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-white/80 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="pl-7 space-y-1">
          <h4 className="font-display font-bold text-sm sm:text-base text-zinc-950 leading-snug">
            {challenge.title}
          </h4>
          <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed">{challenge.detail}</p>
        </div>
      </div>
    );
  };

  const renderArtistColumn = (artist: Artist, assignment: ArtistAssignment, playerNumber: number) => {
    const colorStyle = ARTIST_COLOR_STYLES[artist.color];
    const tierMeta = getAgeTierMeta(artist.age);
    const challenges = isSharedIdentical ? draw.sharedChallenges : assignment.challenges;
    const rawSelectedIds = isSharedIdentical
      ? draw.selectedSharedChallengeIds
      : assignment.selectedChallengeIds;
    const selectedChallenges = getSelectedChallengesFromPool(challenges, rawSelectedIds);
    const selectedIdSet = new Set(selectedChallenges.map((c) => c.id));
    const lockedIds = isSharedIdentical
      ? draw.lockedSharedChallengeIds
      : assignment.lockedChallengeIds;

    return (
      <div
        key={artist.id}
        className={`rounded-2xl border ${colorStyle.border} ${colorStyle.softBg} p-4 sm:p-5 flex flex-col gap-3.5`}
      >
        {/* Artist Header */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-zinc-200/70">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl ${colorStyle.swatch} text-white font-display font-extrabold text-sm flex items-center justify-center shrink-0`}
            >
              {resolvedEntries.length > 1 ? `J${playerNumber}` : artist.name.slice(0, 1).toUpperCase() || '?'}
            </div>
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <h3 className="font-display font-extrabold text-lg sm:text-xl text-zinc-950 truncate">
                  {artist.name}
                </h3>
                <span className="font-mono text-xs font-bold text-zinc-600 tabular-nums shrink-0">
                  {artist.age} ans
                </span>
              </div>
              <p className="text-xs text-zinc-600 truncate">
                {resolvedEntries.length === 1
                  ? `Solo · ${tierMeta.label}`
                  : `Joueur ${playerNumber} · ${tierMeta.label}`}
              </p>
            </div>
          </div>

          {isSharedIdentical && resolvedEntries.length > 1 && (
            <span className="text-[11px] font-semibold text-zinc-500 shrink-0">Mêmes défis</span>
          )}
        </div>

        {/* Individual Prompt if custom_per_artist */}
        {draw.distributionMode === 'custom_per_artist' && (
          <div
            key={assignment.prompt.id}
            className="animate-card-pop bg-white border border-zinc-200 rounded-xl p-3.5 space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className={`text-[11px] font-bold ${colorStyle.text}`}>
                Sujet perso · {MODE_LABELS[assignment.prompt.mode].short}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onToggleLockArtistPrompt(artist.id)}
                  aria-label="Verrouiller le sujet"
                  className={`min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                    assignment.lockedPrompt
                      ? 'bg-blue-700 text-white'
                      : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100'
                  }`}
                >
                  {assignment.lockedPrompt ? (
                    <Lock className="w-3.5 h-3.5" />
                  ) : (
                    <Unlock className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onRerollArtistPrompt(artist.id)}
                  aria-label="Changer le sujet"
                  className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <p className="font-display font-bold text-base sm:text-lg text-zinc-950 leading-snug">
              {assignment.prompt.title}
            </p>
            <p className="text-xs text-zinc-600 leading-relaxed">{assignment.prompt.spark}</p>
          </div>
        )}

        {/* Trio selector instruction bar */}
        <div className="flex items-center justify-between gap-2 px-1">
          <p className="text-xs font-bold text-zinc-800">
            Choisis 1 ou 2 défis parmi les 3 :
          </p>
          <span className="font-mono text-xs font-extrabold text-blue-700 tabular-nums shrink-0">
            {selectedChallenges.length}/2 {selectedChallenges.length > 1 ? 'choisis' : 'choisi'}
          </span>
        </div>

        {/* 3 Challenges Trio (Cool · Pimenté · Carnage) */}
        {challenges.length > 0 ? (
          <div className="space-y-2.5 flex-1">
            {challenges.map((challenge, idx) =>
              renderChallengeCard(
                challenge,
                idx,
                artist.id,
                lockedIds.includes(challenge.id),
                selectedIdSet.has(challenge.id)
              )
            )}
          </div>
        ) : (
          <div className="bg-white/80 border border-dashed border-zinc-300 rounded-xl p-4 text-center flex-1 flex items-center justify-center">
            <p className="text-xs sm:text-sm text-zinc-500">
              Clique sur « Nouveau tirage des défis » pour tirer Cool, Pimenté et Carnage.
            </p>
          </div>
        )}

        {/* Per-player Accept & Save Mission Button */}
        {onAcceptArtistMission && (
          (() => {
            const effectivePrompt =
              draw.distributionMode === 'custom_per_artist'
                ? assignment.prompt
                : draw.sharedPrompt ?? assignment.prompt;
            const accepted = Boolean(
              isArtistMissionAccepted?.(artist.id, effectivePrompt.title)
            );
            return (
              <button
                type="button"
                onClick={() => onAcceptArtistMission(artist, effectivePrompt, selectedChallenges)}
                className={`mt-1 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  accepted
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white hover:bg-zinc-900 text-zinc-900 hover:text-white border border-zinc-300'
                }`}
              >
                {accepted ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Mission gardée pour {artist.name}</span>
                  </>
                ) : (
                  <>
                    <BookmarkCheck className="w-4 h-4" />
                    <span>
                      Accepter pour {artist.name} ({selectedChallenges.length}{' '}
                      {selectedChallenges.length > 1 ? 'défis' : 'défi'})
                    </span>
                  </>
                )}
              </button>
            );
          })()
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {resolvedEntries.length === 1 && (
        <div className="max-w-xl mx-auto">
          {renderArtistColumn(resolvedEntries[0].artist, resolvedEntries[0].assignment, 1)}
        </div>
      )}

      {resolvedEntries.length === 2 && (
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-3 sm:gap-4 items-stretch">
          {renderArtistColumn(resolvedEntries[0].artist, resolvedEntries[0].assignment, 1)}

          <div className="flex sm:flex-col items-center justify-center py-0.5 sm:py-0">
            <span className="h-px flex-1 sm:h-auto sm:w-px bg-zinc-200" aria-hidden="true" />
            <span className="mx-3 sm:mx-0 sm:my-3 w-10 h-10 rounded-full bg-zinc-950 text-white font-display font-extrabold text-xs tracking-wider flex items-center justify-center shrink-0">
              VS
            </span>
            <span className="h-px flex-1 sm:h-auto sm:w-px bg-zinc-200" aria-hidden="true" />
          </div>

          {renderArtistColumn(resolvedEntries[1].artist, resolvedEntries[1].assignment, 2)}
        </div>
      )}

      {resolvedEntries.length >= 3 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <p className="text-xs font-bold uppercase tracking-wider text-zinc-600">
              Session multi-joueurs · {resolvedEntries.length} participants
            </p>
            <p className="text-xs text-zinc-500">
              {resolvedEntries.map((entry, i) => `J${i + 1} ${entry.artist.name}`).join(' · ')}
            </p>
          </div>
          <div
            className={`grid grid-cols-1 gap-4 items-stretch ${
              resolvedEntries.length === 4 ? 'md:grid-cols-2' : 'md:grid-cols-2 xl:grid-cols-3'
            }`}
          >
            {resolvedEntries.map((entry, idx) =>
              renderArtistColumn(entry.artist, entry.assignment, idx + 1)
            )}
          </div>
        </div>
      )}

      {/* Reroll all unlocked challenges button directly underneath */}
      <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
        <button
          type="button"
          onClick={onRerollAllChallenges}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] text-sm font-semibold text-zinc-900 bg-white hover:bg-zinc-100 border border-zinc-300 rounded-xl transition-colors cursor-pointer"
        >
          <Dices className="w-4 h-4 text-blue-700" />
          Nouveau tirage Cool / Pimenté / Carnage
        </button>
      </div>
    </div>
  );
};
