import React, { useState } from 'react';
import { Award, Eye, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import { AiPhotoAward, Artist, SavedDrawingPhoto } from '../types';

interface GeminiPhotoAwardsPanelProps {
  subjectTitle: string;
  graphicStyleTitle?: string;
  photos: SavedDrawingPhoto[];
  artists: Artist[];
  existingAwards?: AiPhotoAward[];
  onAwardsGenerated: (awards: AiPhotoAward[]) => void;
  compact?: boolean;
}

export const GeminiPhotoAwardsPanel: React.FC<GeminiPhotoAwardsPanelProps> = ({
  subjectTitle,
  graphicStyleTitle,
  photos,
  artists,
  existingAwards = [],
  onAwardsGenerated,
  compact = false,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  if (photos.length === 0) return null;

  const handleRequestAwards = async () => {
    setIsLoading(true);
    setError('');
    try {
      const payloadPhotos = photos.slice(0, 6).map((photo, idx) => {
        const matchedArtist = photo.artistId
          ? artists.find((a) => a.id === photo.artistId)
          : null;
        const artistName =
          matchedArtist?.name ||
          (photo.caption ? photo.caption.replace(/^Dessin de\s+/i, '').trim() : '') ||
          `Artiste ${idx + 1}`;
        return {
          photoId: photo.id,
          artistName,
          artistAge: matchedArtist?.age,
          caption: photo.caption || artistName,
          dataUrl: photo.dataUrl,
        };
      });

      const res = await fetch('/api/gemini/awards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectTitle,
          graphicStyleTitle,
          photos: payloadPhotos,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        awards?: AiPhotoAward[];
        error?: string;
      };
      if (!res.ok || !Array.isArray(data.awards) || data.awards.length === 0) {
        throw new Error(data.error || 'Impossible de générer les prix rigolos pour le moment.');
      }
      onAwardsGenerated(data.awards);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Impossible de contacter Gemini pour les prix rigolos.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className={`rounded-2xl border border-amber-200/90 bg-gradient-to-br from-amber-50/80 via-white to-blue-50/40 ${
        compact ? 'p-4 space-y-3' : 'p-5 space-y-4'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-sm font-bold text-zinc-950 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Prix rigolos de Gemini sur les dessins</span>
          </p>
          <p className="text-xs text-zinc-600">
            Gemini observe chaque photo et invente un trophée positif sur-mesure (zéro perdant !).
          </p>
        </div>

        <button
          type="button"
          disabled={isLoading}
          onClick={() => void handleRequestAwards()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] text-xs font-bold text-white bg-zinc-950 hover:bg-zinc-800 disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Gemini observe les dessins…</span>
            </>
          ) : existingAwards.length > 0 ? (
            <>
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Nouveaux prix rigolos</span>
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>
                Remettre les prix Gemini ({Math.min(photos.length, 6)} dessin
                {photos.length > 1 ? 's' : ''})
              </span>
            </>
          )}
        </button>
      </div>

      {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

      {existingAwards.length > 0 && (
        <div
          className={`grid grid-cols-1 ${
            existingAwards.length >= 2 ? 'md:grid-cols-2' : ''
          } gap-3`}
        >
          {existingAwards.map((award) => (
            <div
              key={`${award.photoId}-${award.trophyTitle}`}
              className="animate-card-pop bg-white border border-amber-200 rounded-xl p-3.5 space-y-2 shadow-2xs"
            >
              <div className="flex items-start gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
                  <Award className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-amber-700">
                    {award.artistName}
                  </p>
                  <h4 className="font-display font-extrabold text-sm sm:text-base text-zinc-950 leading-snug">
                    {award.trophyTitle}
                  </h4>
                </div>
              </div>

              <p className="text-xs text-zinc-700 leading-relaxed">{award.compliment}</p>

              <p className="text-[11px] text-blue-800 bg-blue-50/80 border border-blue-100 rounded-lg px-2.5 py-1.5 flex items-start gap-1.5">
                <Eye className="w-3.5 h-3.5 shrink-0 mt-0.5 text-blue-700" />
                <span>
                  <strong>Détail repéré :</strong> {award.spottedDetail}
                </span>
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
