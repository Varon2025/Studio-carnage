import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clipboard,
  Cloud,
  Download,
  ExternalLink,
  Image as ImageIcon,
  Link2,
  Loader2,
  Maximize2,
  Minimize2,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ReferenceImageItem } from '../types';
import { uploadSingleReferenceImageToDrive } from '../services/googleDrive';

interface ReferenceImagesPanelProps {
  references: ReferenceImageItem[];
  onChange: (next: ReferenceImageItem[]) => void;
  suggestedTerms?: string[];
  subjectTitle?: string;
  compact?: boolean;
  readOnly?: boolean;
  driveToken?: string | null;
  refOwnerArtistName?: string;
}

const MAX_REFERENCES = 10;
const MAX_DATAURL_LENGTH = 74000;
const MAX_HIRES_CACHE_ITEMS = 40;

// Session-scoped high-resolution image cache so fullscreen Mode Pupitre renders crisp photos
// even while Firestore persists a compact <= 74KB thumbnail copy.
const SESSION_HIRES_BY_ID = new Map<string, string>();

function rememberHiResPreview(id: string, dataUrl: string): void {
  if (!id || !dataUrl.startsWith('data:image/')) return;
  if (SESSION_HIRES_BY_ID.size >= MAX_HIRES_CACHE_ITEMS) {
    const oldestKey = SESSION_HIRES_BY_ID.keys().next().value;
    if (oldestKey) SESSION_HIRES_BY_ID.delete(oldestKey);
  }
  SESSION_HIRES_BY_ID.set(id, dataUrl);
}

function getBestImageSrc(item: ReferenceImageItem, isBroken: boolean): string {
  const hiRes = SESSION_HIRES_BY_ID.get(item.id);
  if (hiRes) return hiRes;
  if (item.dataUrl && item.dataUrl.startsWith('data:image/')) return item.dataUrl;
  if (item.kind === 'url' && item.url && !isBroken) return item.url;
  return '';
}

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isPinterestUrl(raw: string): boolean {
  try {
    const host = new URL(raw).hostname.toLowerCase();
    return host.includes('pinterest.') || host === 'pin.it' || host.endsWith('.pin.it');
  } catch {
    return false;
  }
}

function looksLikeDirectImageUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    const path = parsed.pathname.toLowerCase();
    if (/\.(jpg|jpeg|png|webp|gif|avif|bmp)$/i.test(path)) return true;
    const host = parsed.hostname.toLowerCase();
    if (
      host.includes('pinimg.com') ||
      host.includes('unsplash.com') ||
      host.includes('googleusercontent.com')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

async function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Lecture du fichier impossible'));
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) {
        reject(new Error('Image vide'));
        return;
      }
      resolve(src);
    };
    reader.readAsDataURL(blob);
  });
}

async function compressDataUrlForStorage(src: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error('Format d’image non reconnu'));
    img.onload = () => {
      const tryCompress = (maxDim: number, quality: number): string => {
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return src;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        return canvas.toDataURL('image/jpeg', quality);
      };

      const attempts: [number, number][] = [
        [760, 0.78],
        [660, 0.74],
        [580, 0.68],
        [500, 0.62],
        [420, 0.54],
        [340, 0.46],
      ];
      for (const [dim, q] of attempts) {
        const dataUrl = tryCompress(dim, q);
        if (dataUrl.length <= MAX_DATAURL_LENGTH) {
          resolve(dataUrl);
          return;
        }
      }
      resolve(tryCompress(280, 0.42).slice(0, MAX_DATAURL_LENGTH));
    };
    img.src = src;
  });
}

async function extractImageFromRemoteUrl(url: string): Promise<{
  imageDataUrl: string;
  resolvedImageUrl: string;
  suggestedTitle: string;
}> {
  const res = await fetch('/api/reference-image', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    imageDataUrl?: string;
    resolvedImageUrl?: string;
    suggestedTitle?: string;
    error?: string;
  };
  if (!res.ok || !data.imageDataUrl) {
    throw new Error(data.error || 'Impossible de récupérer automatiquement la photo depuis ce lien.');
  }
  return {
    imageDataUrl: data.imageDataUrl,
    resolvedImageUrl: data.resolvedImageUrl || url,
    suggestedTitle: data.suggestedTitle || '',
  };
}

export interface ReferencePupitreFullscreenProps {
  references: ReferenceImageItem[];
  initialIndex?: number;
  subjectTitle?: string;
  onClose: () => void;
}

export const ReferencePupitreFullscreen: React.FC<ReferencePupitreFullscreenProps> = ({
  references,
  initialIndex = 0,
  subjectTitle = '',
  onClose,
}) => {
  const [activeIndex, setActiveIndex] = useState(() =>
    Math.max(0, Math.min(initialIndex, Math.max(0, references.length - 1)))
  );
  const [brokenIds, setBrokenIds] = useState<Record<string, boolean>>({});
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [showHud, setShowHud] = useState(true);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const hudTimerRef = useRef<number | null>(null);

  const scheduleHudHide = useCallback(() => {
    if (hudTimerRef.current !== null) {
      window.clearTimeout(hudTimerRef.current);
    }
    hudTimerRef.current = window.setTimeout(() => {
      setShowHud(false);
    }, 2600);
  }, []);

  const revealHudTemporarily = useCallback(() => {
    setShowHud(true);
    scheduleHudHide();
  }, [scheduleHudHide]);

  useEffect(() => {
    scheduleHudHide();
    return () => {
      if (hudTimerRef.current !== null) {
        window.clearTimeout(hudTimerRef.current);
      }
    };
  }, [scheduleHudHide]);

  useEffect(() => {
    if (references.length === 0) {
      onClose();
      return;
    }
    if (activeIndex >= references.length) {
      setActiveIndex(references.length - 1);
    }
  }, [references.length, activeIndex, onClose]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const el = rootRef.current ?? document.documentElement;
    if (el && typeof el.requestFullscreen === 'function' && !document.fullscreenElement) {
      el.requestFullscreen().catch(() => {
        // Fallback cleanly to edge-to-edge 100dvh fixed overlay
      });
    }

    const handleFsChange = () => {
      setIsNativeFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    handleFsChange();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && references.length > 1) {
        setActiveIndex((idx) => (idx + 1) % references.length);
      } else if (e.key === 'ArrowLeft' && references.length > 1) {
        setActiveIndex((idx) => (idx - 1 + references.length) % references.length);
      } else if (e.key === ' ' || e.key === 'h' || e.key === 'H') {
        setShowHud((v) => !v);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('fullscreenchange', handleFsChange);
      window.removeEventListener('keydown', handleKeyDown);
      if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, [references.length, onClose]);

  const toggleNativeFullscreen = (e: React.MouseEvent) => {
    e.stopPropagation();
    revealHudTemporarily();
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      const el = rootRef.current ?? document.documentElement;
      el?.requestFullscreen?.().catch(() => {});
    }
  };

  const activeItem = references[activeIndex] ?? null;
  if (!activeItem || typeof document === 'undefined') return null;

  const imgSrc = getBestImageSrc(activeItem, Boolean(brokenIds[activeItem.id]));
  const hasInlineImg = Boolean(imgSrc);

  const goPrev = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setActiveIndex((idx) => (idx - 1 + references.length) % references.length);
    revealHudTemporarily();
  };
  const goNext = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setActiveIndex((idx) => (idx + 1) % references.length);
    revealHudTemporarily();
  };

  return createPortal(
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label="Mode Pupitre plein écran"
      onMouseMove={revealHudTemporarily}
      onClick={() => {
        if (showHud) {
          setShowHud(false);
        } else {
          revealHudTemporarily();
        }
      }}
      onTouchStart={(e) => {
        touchStartXRef.current = e.changedTouches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const startX = touchStartXRef.current;
        touchStartXRef.current = null;
        if (startX === null || references.length <= 1) return;
        const endX = e.changedTouches[0]?.clientX ?? startX;
        const delta = endX - startX;
        if (Math.abs(delta) > 48) {
          if (delta < 0) goNext();
          else goPrev();
        }
      }}
      className="fixed inset-0 z-[9999] w-screen h-[100dvh] bg-black text-white select-none overflow-hidden"
    >
      {/* Pure Edge-to-Edge Fullscreen Image Surface (100% viewport, zero permanent bars) */}
      <div className="w-full h-full flex items-center justify-center">
        {hasInlineImg ? (
          <img
            src={imgSrc}
            alt={activeItem.label}
            referrerPolicy="no-referrer"
            draggable={false}
            onError={() => setBrokenIds((prev) => ({ ...prev, [activeItem.id]: true }))}
            className="w-full h-full object-contain"
          />
        ) : (
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-md w-[90%] rounded-3xl border border-white/15 bg-zinc-900/95 p-7 text-center space-y-3"
          >
            <div className="w-12 h-12 mx-auto rounded-2xl bg-white/10 text-zinc-200 flex items-center justify-center">
              <ImageIcon className="w-6 h-6" />
            </div>
            <p className="font-display font-extrabold text-lg text-white">{activeItem.label}</p>
            <p className="text-xs text-zinc-300 leading-relaxed">
              Cette ancienne référence n’a pas encore d’image locale. Ferme le pupitre et clique sur « Récupérer la photo » dans la fiche pour l’afficher plein écran sans quitter l’atelier.
            </p>
          </div>
        )}
      </div>

      {/* Auto-Hiding Discreet Floating Top HUD (zero external Pinterest links!) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`fixed top-3 sm:top-4 inset-x-3 sm:inset-x-5 z-20 flex items-center justify-between gap-3 transition-opacity duration-300 ${
          showHud ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-2xl bg-black/65 backdrop-blur-md border border-white/15 min-w-0 max-w-[68vw]">
          {references.length > 1 && (
            <span className="font-mono text-xs font-bold text-blue-300 tabular-nums shrink-0">
              {activeIndex + 1}/{references.length}
            </span>
          )}
          <span className="font-display font-bold text-xs sm:text-sm text-white truncate">
            {activeItem.label}
          </span>
          {subjectTitle && (
            <span className="hidden md:inline text-[11px] text-zinc-400 truncate">
              · {subjectTitle}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleNativeFullscreen}
            title={isNativeFullscreen ? 'Quitter le plein écran' : 'Plein écran'}
            aria-label={isNativeFullscreen ? 'Quitter le plein écran' : 'Plein écran'}
            className="w-10 h-10 rounded-2xl bg-black/65 hover:bg-black/85 backdrop-blur-md border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            {isNativeFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            aria-label="Fermer le mode pupitre"
            className="inline-flex items-center gap-1.5 px-3.5 h-10 rounded-2xl bg-white/95 hover:bg-white text-zinc-950 text-xs font-extrabold transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>Fermer</span>
          </button>
        </div>
      </div>

      {/* Auto-Hiding Left / Right Navigation Arrows */}
      {references.length > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Référence précédente"
            className={`fixed left-3 sm:left-5 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-2xl bg-black/60 hover:bg-black/85 backdrop-blur-md border border-white/15 text-white flex items-center justify-center transition-opacity duration-300 cursor-pointer ${
              showHud ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
            }`}
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Référence suivante"
            className={`fixed right-3 sm:right-5 top-1/2 -translate-y-1/2 z-20 w-12 h-12 rounded-2xl bg-black/60 hover:bg-black/85 backdrop-blur-md border border-white/15 text-white flex items-center justify-center transition-opacity duration-300 cursor-pointer ${
              showHud ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
            }`}
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </>
      )}

      {/* Auto-Hiding Floating Bottom Thumbnail Switcher */}
      {references.length > 1 && (
        <div
          onClick={(e) => e.stopPropagation()}
          className={`fixed bottom-4 inset-x-4 z-20 flex justify-center transition-opacity duration-300 ${
            showHud ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
        >
          <div className="flex items-center gap-2 px-2.5 py-2 rounded-2xl bg-black/70 backdrop-blur-md border border-white/15 overflow-x-auto max-w-full">
            {references.map((item, idx) => {
              const selected = idx === activeIndex;
              const thumbSrc = getBestImageSrc(item, Boolean(brokenIds[item.id]));
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveIndex(idx);
                    revealHudTemporarily();
                  }}
                  className={`w-11 h-11 rounded-xl overflow-hidden border-2 transition-all shrink-0 cursor-pointer bg-zinc-900 flex items-center justify-center ${
                    selected
                      ? 'border-blue-400 scale-105'
                      : 'border-white/20 opacity-70 hover:opacity-100'
                  }`}
                  title={item.label}
                >
                  {thumbSrc ? (
                    <img
                      src={thumbSrc}
                      alt={item.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="w-4 h-4 text-zinc-400" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>,
    document.body
  );
};

export const ReferenceImagesPanel: React.FC<ReferenceImagesPanelProps> = ({
  references,
  onChange,
  suggestedTerms = [],
  subjectTitle = '',
  compact = false,
  readOnly = false,
  driveToken = null,
  refOwnerArtistName = 'Famille',
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [showAdder, setShowAdder] = useState(references.length === 0 && !compact);
  const [linkInput, setLinkInput] = useState('');
  const [labelInput, setLabelInput] = useState('');
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [busyText, setBusyText] = useState('');
  const [upgradingId, setUpgradingId] = useState<string | null>(null);
  const [brokenPreviewIds, setBrokenPreviewIds] = useState<Record<string, boolean>>({});

  const safeOwnerName = refOwnerArtistName.trim() || 'Famille';

  const searchTerms = useMemo(() => {
    const list: string[] = [];
    const seen = new Set<string>();
    for (const term of suggestedTerms) {
      const clean = term.trim();
      if (clean && !seen.has(clean.toLowerCase())) {
        seen.add(clean.toLowerCase());
        list.push(clean);
      }
    }
    if (list.length === 0 && subjectTitle.trim()) {
      list.push(subjectTitle.trim());
    }
    return list.slice(0, 6);
  }, [suggestedTerms, subjectTitle]);

  useEffect(() => {
    if (references.length === 0) {
      setActiveIndex(0);
      setFullscreenOpen(false);
    } else if (activeIndex >= references.length) {
      setActiveIndex(references.length - 1);
    }
  }, [references.length, activeIndex]);

  const activeItem = references[activeIndex] ?? null;

  const syncImageToDriveRefFolder = useCallback(
    async (params: { label: string; hiResDataUrl: string; sourceUrl?: string }) => {
      if (!driveToken) return;
      try {
        const res = await uploadSingleReferenceImageToDrive(driveToken, {
          artistName: safeOwnerName,
          missionTitle: subjectTitle,
          label: params.label,
          dataUrl: params.hiResDataUrl,
          sourceUrl: params.sourceUrl,
        });
        setStatusMessage(
          `Image rangée automatiquement dans Drive : dessins / ${res.artistFolderName} / réf`
        );
      } catch {
        // Keep the local/Firestore image working even if Drive sync fails temporarily
        setStatusMessage('Image ajoutée à la fiche (Drive non disponible pour le moment).');
      }
    },
    [driveToken, safeOwnerName, subjectTitle]
  );

  const appendReference = (item: ReferenceImageItem) => {
    if (references.length >= MAX_REFERENCES) {
      setError(`Maximum ${MAX_REFERENCES} références par dessin atteint.`);
      return;
    }
    const next = [...references, item];
    onChange(next);
    setActiveIndex(next.length - 1);
    setLinkInput('');
    setLabelInput('');
    setError('');
  };

  const handleAddLink = async () => {
    const trimmed = linkInput.trim();
    if (!trimmed) {
      setError('Colle un lien Pinterest ou un lien d’image.');
      return;
    }
    if (references.length >= MAX_REFERENCES) {
      setError(`Maximum ${MAX_REFERENCES} références par dessin atteint.`);
      return;
    }
    const normalizedUrl = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    if (!isSafeHttpUrl(normalizedUrl)) {
      setError('Ce lien ne semble pas valide (utilise un lien https://…).');
      return;
    }

    const pinterest = isPinterestUrl(normalizedUrl);
    setBusy(true);
    setBusyText(
      pinterest ? 'Récupération de la photo Pinterest…' : 'Récupération de l’image…'
    );
    setError('');
    setStatusMessage('');

    try {
      const extracted = await extractImageFromRemoteUrl(normalizedUrl);
      const compactDataUrl = await compressDataUrlForStorage(extracted.imageDataUrl);
      const id = `ref_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      rememberHiResPreview(id, extracted.imageDataUrl);

      const label =
        labelInput.trim() ||
        extracted.suggestedTitle ||
        searchTerms[references.length % Math.max(1, searchTerms.length)] ||
        (pinterest ? 'Modèle Pinterest' : `Référence ${references.length + 1}`);

      appendReference({
        id,
        label: label.slice(0, 75),
        kind: 'image',
        url: normalizedUrl.slice(0, 990),
        dataUrl: compactDataUrl,
      });

      if (driveToken) {
        setStatusMessage(
          `Image récupérée ! Enregistrement dans Drive (dessins / ${safeOwnerName} / réf)…`
        );
        void syncImageToDriveRefFolder({
          label: label.slice(0, 75),
          hiResDataUrl: extracted.imageDataUrl,
          sourceUrl: normalizedUrl,
        });
      } else {
        setStatusMessage('Image récupérée et prête pour le mode Pupitre plein écran !');
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Impossible de récupérer automatiquement la photo depuis ce lien.';

      // If it looks like a direct image URL, still allow saving it directly
      if (looksLikeDirectImageUrl(normalizedUrl)) {
        const label =
          labelInput.trim() ||
          searchTerms[references.length % Math.max(1, searchTerms.length)] ||
          `Référence ${references.length + 1}`;
        appendReference({
          id: `ref_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          label: label.slice(0, 75),
          kind: 'url',
          url: normalizedUrl.slice(0, 990),
          dataUrl: '',
        });
        setStatusMessage('Image ajoutée via son lien direct.');
      } else {
        setError(
          `${msg} Astuce : fais clic droit → « Copier l’image » puis Ctrl+V ici pour l’afficher plein écran.`
        );
      }
    } finally {
      setBusy(false);
      setBusyText('');
    }
  };

  // Upgrade an older Pinterest/web link reference (that only stored a URL) into a real local/Drive image
  const handleUpgradeLegacyReference = async (item: ReferenceImageItem) => {
    if (!item.url || upgradingId) return;
    setUpgradingId(item.id);
    setError('');
    setStatusMessage('');
    try {
      const extracted = await extractImageFromRemoteUrl(item.url);
      const compactDataUrl = await compressDataUrlForStorage(extracted.imageDataUrl);
      rememberHiResPreview(item.id, extracted.imageDataUrl);
      const next = references.map((r) =>
        r.id === item.id
          ? {
              ...r,
              kind: 'image' as const,
              dataUrl: compactDataUrl,
              label:
                r.label === 'Inspiration Pinterest' && extracted.suggestedTitle
                  ? extracted.suggestedTitle.slice(0, 75)
                  : r.label,
            }
          : r
      );
      onChange(next);
      if (driveToken) {
        void syncImageToDriveRefFolder({
          label: item.label,
          hiResDataUrl: extracted.imageDataUrl,
          sourceUrl: item.url,
        });
      } else {
        setStatusMessage('Photo récupérée ! Tu peux maintenant l’ouvrir en plein écran.');
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Impossible d’extraire cette image automatiquement. Colle une capture (Ctrl+V).'
      );
    } finally {
      setUpgradingId(null);
    }
  };

  const handleImageBlob = async (blob: Blob, fallbackName: string) => {
    if (references.length >= MAX_REFERENCES) {
      setError(`Maximum ${MAX_REFERENCES} références par dessin atteint.`);
      return;
    }
    setBusy(true);
    setBusyText('Préparation de l’image…');
    setError('');
    setStatusMessage('');
    try {
      const hiResDataUrl = await readBlobAsDataUrl(blob);
      const compactDataUrl = await compressDataUrlForStorage(hiResDataUrl);
      const id = `ref_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      rememberHiResPreview(id, hiResDataUrl);

      const label =
        labelInput.trim() ||
        searchTerms[references.length % Math.max(1, searchTerms.length)] ||
        fallbackName ||
        `Image ${references.length + 1}`;
      appendReference({
        id,
        label: label.slice(0, 75),
        kind: 'image',
        url: '',
        dataUrl: compactDataUrl,
      });

      if (driveToken) {
        setStatusMessage(`Enregistrement dans Drive (dessins / ${safeOwnerName} / réf)…`);
        void syncImageToDriveRefFolder({
          label: label.slice(0, 75),
          hiResDataUrl,
        });
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Impossible de préparer cette image de référence.'
      );
    } finally {
      setBusy(false);
      setBusyText('');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const remaining = MAX_REFERENCES - references.length;
    const filesToProcess = Array.from(files).slice(0, Math.max(1, remaining));
    setBusy(true);
    setBusyText('Import des images…');
    setError('');
    setStatusMessage('');
    try {
      const created: { item: ReferenceImageItem; hiRes: string }[] = [];
      for (let i = 0; i < filesToProcess.length; i++) {
        const file = filesToProcess[i];
        const hiRes = await readBlobAsDataUrl(file);
        const compactDataUrl = await compressDataUrlForStorage(hiRes);
        const id = `ref_${Date.now().toString(36)}_${i}_${Math.random().toString(36).slice(2, 5)}`;
        rememberHiResPreview(id, hiRes);

        const cleanName = file.name.replace(/\.[^/.]+$/, '').slice(0, 60);
        const label =
          (i === 0 && labelInput.trim()) ||
          searchTerms[(references.length + i) % Math.max(1, searchTerms.length)] ||
          cleanName ||
          `Image ${references.length + i + 1}`;
        created.push({
          hiRes,
          item: {
            id,
            label: label.slice(0, 75),
            kind: 'image',
            url: '',
            dataUrl: compactDataUrl,
          },
        });
      }
      if (created.length > 0) {
        const next = [...references, ...created.map((c) => c.item)].slice(0, MAX_REFERENCES);
        onChange(next);
        setActiveIndex(next.length - 1);
        setLabelInput('');

        if (driveToken) {
          setStatusMessage(
            `Enregistrement dans Drive (dessins / ${safeOwnerName} / réf)…`
          );
          for (const entry of created) {
            void syncImageToDriveRefFolder({
              label: entry.item.label,
              hiResDataUrl: entry.hiRes,
            });
          }
        }
      }
    } catch {
      setError('Impossible d’importer une des images. Essayez JPG, PNG ou capture d’écran.');
    } finally {
      setBusy(false);
      setBusyText('');
      e.target.value = '';
    }
  };

  const handlePasteEvent = (e: React.ClipboardEvent) => {
    if (readOnly) return;
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.startsWith('image/')) {
        const blob = item.getAsFile();
        if (blob) {
          e.preventDefault();
          void handleImageBlob(blob, 'Image collée');
          return;
        }
      }
    }
  };

  const handleRemove = (id: string) => {
    SESSION_HIRES_BY_ID.delete(id);
    const next = references.filter((r) => r.id !== id);
    onChange(next);
  };

  const renderPreviewSurface = (item: ReferenceImageItem) => {
    const imgSrc = getBestImageSrc(item, Boolean(brokenPreviewIds[item.id]));

    if (imgSrc) {
      return (
        <button
          type="button"
          onClick={() => setFullscreenOpen(true)}
          title="Cliquer pour afficher plein écran sans perturbation (Mode Pupitre)"
          className={`group relative w-full overflow-hidden rounded-xl border border-zinc-200 bg-zinc-950 flex items-center justify-center cursor-zoom-in ${
            compact ? 'h-56 sm:h-64' : 'h-64 sm:h-80'
          }`}
        >
          <img
            src={imgSrc}
            alt={item.label}
            referrerPolicy="no-referrer"
            onError={() =>
              setBrokenPreviewIds((prev) => ({ ...prev, [item.id]: true }))
            }
            className="max-w-full max-h-full object-contain transition-transform duration-200 group-hover:scale-[1.01]"
          />
          <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-black/70 text-white text-[11px] font-bold backdrop-blur-xs opacity-90 group-hover:opacity-100">
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Plein écran</span>
          </span>
        </button>
      );
    }

    return (
      <div className="w-full min-h-[190px] rounded-xl border border-dashed border-zinc-300 bg-zinc-50 flex flex-col items-center justify-center text-center p-6 gap-3">
        <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center">
          <Link2 className="w-6 h-6" />
        </div>
        <div className="space-y-1 max-w-md">
          <p className="font-display font-bold text-base text-zinc-950">{item.label}</p>
          <p className="text-xs text-zinc-600 leading-relaxed">
            Référence enregistrée en lien seul. Récupère automatiquement la photo pour l’afficher en plein écran sans quitter l’app !
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          {!readOnly && item.url && (
            <button
              type="button"
              disabled={upgradingId === item.id}
              onClick={() => void handleUpgradeLegacyReference(item)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              {upgradingId === item.id ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>
                {upgradingId === item.id ? 'Récupération…' : 'Récupérer la photo'}
              </span>
            </button>
          )}
          {item.url && (
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-xl bg-white hover:bg-zinc-100 border border-zinc-300 text-zinc-700 text-xs font-bold transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Voir lien</span>
            </a>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      onPaste={handlePasteEvent}
      className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5 space-y-4"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 flex items-center justify-center shrink-0">
            <ImageIcon className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h3 className="font-display font-bold text-sm sm:text-base text-zinc-950">
              Images de référence ({references.length}/{MAX_REFERENCES})
            </h3>
            <p className="text-[11px] text-zinc-500 flex flex-wrap items-center gap-1.5">
              <span>
                Colle un lien Pinterest ou une photo : l’image est récupérée automatiquement pour le Pupitre plein écran.
              </span>
              {driveToken && (
                <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                  <Cloud className="w-3 h-3" />
                  <span>Auto-rangée dans Drive / {safeOwnerName} / réf</span>
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {references.length > 0 && (
            <button
              type="button"
              onClick={() => setFullscreenOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-bold text-white bg-zinc-950 hover:bg-zinc-800 rounded-lg transition-colors cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Pupitre plein écran</span>
            </button>
          )}
          {!readOnly && (
            <button
              type="button"
              onClick={() => setShowAdder((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-bold text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showAdder ? 'Masquer ajout' : 'Ajouter'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Quick Pinterest & Google Images Search Bar per word */}
      {searchTerms.length > 0 && (
        <div className="space-y-2 rounded-xl bg-zinc-50 border border-zinc-200/80 p-3">
          <p className="text-[11px] font-bold text-zinc-600 flex items-center gap-1.5">
            <Search className="w-3.5 h-3.5 text-rose-600" />
            <span>Trouver des modèles en 1 clic puis coller le lien ou l’image ici :</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {searchTerms.map((term) => {
              const q = encodeURIComponent(`${term} dessin référence`);
              const qSimple = encodeURIComponent(term);
              return (
                <div
                  key={term}
                  className="inline-flex items-center gap-1 bg-white border border-zinc-200 rounded-xl pl-2.5 pr-1.5 py-1 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setLabelInput(term);
                      setShowAdder(true);
                    }}
                    title="Utiliser ce mot comme étiquette"
                    className="font-bold text-zinc-900 hover:text-blue-700 cursor-pointer"
                  >
                    {term}
                  </button>
                  <a
                    href={`https://www.pinterest.com/search/pins/?q=${q}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 py-0.5 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[11px] transition-colors"
                  >
                    Pinterest
                  </a>
                  <a
                    href={`https://www.google.com/search?tbm=isch&q=${qSimple}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2 py-0.5 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-[11px] transition-colors"
                  >
                    Google
                  </a>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Status Confirmation Banner (Drive /réf auto-save) */}
      {statusMessage && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 flex items-center gap-2 text-xs font-semibold text-emerald-900">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Active Reference Carousel / Switcher */}
      {activeItem && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="px-2.5 py-1 rounded-lg bg-zinc-950 text-white font-mono text-xs font-bold tabular-nums shrink-0">
                {activeIndex + 1} / {references.length}
              </span>
              <p className="font-display font-bold text-sm sm:text-base text-zinc-950 truncate">
                {activeItem.label}
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {references.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveIndex((idx) => (idx - 1 + references.length) % references.length)
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[38px] text-xs font-bold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded-xl transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Précédent</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveIndex((idx) => (idx + 1) % references.length)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[38px] text-xs font-bold text-white bg-zinc-950 hover:bg-zinc-800 rounded-xl transition-colors cursor-pointer"
                  >
                    <span>Suivant</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => handleRemove(activeItem.id)}
                  aria-label="Supprimer cette référence"
                  className="w-9 h-9 flex items-center justify-center rounded-xl text-zinc-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {renderPreviewSurface(activeItem)}

          {/* Quick Thumbnail Switcher Strip */}
          {references.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {references.map((item, idx) => {
                const selected = idx === activeIndex;
                const thumbSrc = getBestImageSrc(item, Boolean(brokenPreviewIds[item.id]));
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={`group flex items-center gap-2 p-1.5 pr-3 rounded-xl border-2 transition-all shrink-0 cursor-pointer ${
                      selected
                        ? 'border-blue-700 bg-blue-50/70'
                        : 'border-zinc-200 bg-white hover:border-zinc-400'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-lg overflow-hidden bg-zinc-100 flex items-center justify-center shrink-0">
                      {thumbSrc ? (
                        <img
                          src={thumbSrc}
                          alt={item.label}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Link2 className="w-4 h-4 text-rose-600" />
                      )}
                    </div>
                    <div className="text-left min-w-0 max-w-[110px]">
                      <p className="text-[10px] font-mono text-zinc-400">#{idx + 1}</p>
                      <p className="text-xs font-bold text-zinc-900 truncate">{item.label}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Add Pinterest / Web URL (auto-extracted!) OR Upload / Paste Image */}
      {!readOnly && showAdder && references.length < MAX_REFERENCES && (
        <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 p-3.5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              value={labelInput}
              onChange={(e) => setLabelInput(e.target.value)}
              disabled={busy}
              placeholder="Étiquette (ex. Dragon, Pose, Costume…)"
              maxLength={70}
              className="sm:col-span-4 px-3 py-2 min-h-[42px] text-base sm:text-xs bg-white border border-zinc-300 rounded-xl text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-700 disabled:opacity-60"
            />
            <div className="sm:col-span-8 flex gap-2">
              <input
                type="url"
                value={linkInput}
                disabled={busy}
                onChange={(e) => {
                  setLinkInput(e.target.value);
                  if (error) setError('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleAddLink();
                  }
                }}
                placeholder="Coller un lien Pinterest ou d’image (photo récupérée auto)"
                className="flex-1 min-w-0 px-3 py-2 min-h-[42px] text-base sm:text-xs bg-white border border-zinc-300 rounded-xl text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-700 disabled:opacity-60"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleAddLink()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] text-xs font-bold text-white bg-zinc-950 hover:bg-zinc-800 disabled:opacity-60 rounded-xl transition-colors shrink-0 cursor-pointer"
              >
                {busy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>{busy ? 'Extraction…' : 'Récupérer photo'}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-zinc-200/70">
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-bold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition-colors cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{busy && busyText ? busyText : 'Importer image(s) / photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={busy}
                  onChange={(e) => void handleFileChange(e)}
                  className="sr-only"
                />
              </label>

              <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500">
                <Clipboard className="w-3.5 h-3.5 text-zinc-400" />
                <span>Astuce : tu peux aussi coller une image copiée avec Ctrl+V !</span>
              </span>
            </div>
          </div>

          {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
        </div>
      )}

      {/* True Distraction-Free Fullscreen "Mode Pupitre de Dessin" Portal */}
      {fullscreenOpen && references.length > 0 && (
        <ReferencePupitreFullscreen
          references={references}
          initialIndex={activeIndex}
          subjectTitle={subjectTitle}
          onClose={() => setFullscreenOpen(false)}
        />
      )}
    </div>
  );
};
