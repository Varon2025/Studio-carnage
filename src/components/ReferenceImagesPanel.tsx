import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronLeft,
  ChevronRight,
  Clipboard,
  ExternalLink,
  Image as ImageIcon,
  Link2,
  Maximize2,
  Minimize2,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ReferenceImageItem } from '../types';

interface ReferenceImagesPanelProps {
  references: ReferenceImageItem[];
  onChange: (next: ReferenceImageItem[]) => void;
  suggestedTerms?: string[];
  subjectTitle?: string;
  compact?: boolean;
  readOnly?: boolean;
}

const MAX_REFERENCES = 10;
const MAX_DATAURL_LENGTH = 74000;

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
    if (host.includes('pinimg.com') || host.includes('unsplash.com') || host.includes('googleusercontent.com')) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

async function compressReferenceImageBlob(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Lecture du fichier impossible'));
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) {
        reject(new Error('Image vide'));
        return;
      }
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
          [600, 0.72],
          [520, 0.65],
          [440, 0.58],
          [360, 0.52],
        ];
        for (const [dim, q] of attempts) {
          const dataUrl = tryCompress(dim, q);
          if (dataUrl.length <= MAX_DATAURL_LENGTH) {
            resolve(dataUrl);
            return;
          }
        }
        resolve(tryCompress(300, 0.45).slice(0, MAX_DATAURL_LENGTH));
      };
      img.src = src;
    };
    reader.readAsDataURL(blob);
  });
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
  const rootRef = useRef<HTMLDivElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);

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
        // Fallback smoothly to 100dvh fixed viewport overlay if iframe/browser blocks native fullscreen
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

  const toggleNativeFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      const el = rootRef.current ?? document.documentElement;
      el?.requestFullscreen?.().catch(() => {});
    }
  };

  const activeItem = references[activeIndex] ?? null;
  if (!activeItem || typeof document === 'undefined') return null;

  const hasInlineImg =
    Boolean(activeItem.dataUrl) ||
    (activeItem.kind === 'url' && Boolean(activeItem.url) && !brokenIds[activeItem.id]);
  const imgSrc = activeItem.dataUrl || activeItem.url;

  const goPrev = () =>
    setActiveIndex((idx) => (idx - 1 + references.length) % references.length);
  const goNext = () => setActiveIndex((idx) => (idx + 1) % references.length);

  return createPortal(
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label="Mode Pupitre plein écran"
      onTouchStart={(e) => {
        touchStartXRef.current = e.changedTouches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const startX = touchStartXRef.current;
        touchStartXRef.current = null;
        if (startX === null || references.length <= 1) return;
        const endX = e.changedTouches[0]?.clientX ?? startX;
        const delta = endX - startX;
        if (Math.abs(delta) > 50) {
          if (delta < 0) goNext();
          else goPrev();
        }
      }}
      className="fixed inset-0 z-[9999] w-screen h-[100dvh] bg-zinc-950 text-white flex flex-col select-none"
    >
      {/* Compact Top Bar */}
      <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3 bg-zinc-950/90 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-mono text-xs font-bold tabular-nums shrink-0">
            {activeIndex + 1} / {references.length}
          </span>
          <div className="min-w-0">
            <h4 className="font-display font-bold text-sm sm:text-base text-white truncate">
              {activeItem.label}
            </h4>
            {subjectTitle && (
              <p className="text-[11px] text-zinc-400 truncate hidden sm:block">
                Pupitre · {subjectTitle}
              </p>
            )}
          </div>
          {activeItem.url && (
            <a
              href={activeItem.url}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-blue-200 transition-colors shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{activeItem.kind === 'pinterest' ? 'Pinterest' : 'Source'}</span>
            </a>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleNativeFullscreen}
            title={isNativeFullscreen ? 'Quitter le plein écran navigateur' : 'Plein écran navigateur'}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            {isNativeFullscreen ? (
              <>
                <Minimize2 className="w-4 h-4" />
                <span>Fenêtre</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-4 h-4" />
                <span>Plein écran</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl bg-white text-zinc-950 hover:bg-zinc-200 text-xs font-extrabold transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>Fermer</span>
          </button>
        </div>
      </div>

      {/* Edge-to-Edge Image Stage */}
      <div className="relative flex-1 min-h-0 w-full flex items-center justify-center p-2 sm:p-5 overflow-hidden">
        {references.length > 1 && (
          <button
            type="button"
            onClick={goPrev}
            aria-label="Référence précédente"
            className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-10 w-12 h-12 rounded-2xl bg-black/60 hover:bg-black/80 border border-white/15 text-white items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}

        {hasInlineImg && imgSrc ? (
          <img
            src={imgSrc}
            alt={activeItem.label}
            referrerPolicy="no-referrer"
            onError={() => setBrokenIds((prev) => ({ ...prev, [activeItem.id]: true }))}
            className="w-full h-full object-contain rounded-lg"
          />
        ) : (
          <div className="max-w-lg w-full rounded-3xl border border-white/15 bg-zinc-900 p-7 sm:p-9 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-500/20 text-rose-300 flex items-center justify-center">
              <Link2 className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <p className="font-display font-extrabold text-xl text-white">{activeItem.label}</p>
              <p className="text-sm text-zinc-300 leading-relaxed">
                {activeItem.kind === 'pinterest'
                  ? 'Épingle Pinterest enregistrée ! Ouvre-la dans un nouvel onglet, ou fais une capture d’écran (Ctrl+V) dans la fiche pour l’afficher plein écran.'
                  : 'Ce site bloque l’aperçu direct. Ouvre le lien ci-dessous ou colle une capture d’écran dans la fiche.'}
              </p>
            </div>
            {activeItem.url && (
              <a
                href={activeItem.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[46px] rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-bold transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                <span>{activeItem.kind === 'pinterest' ? 'Ouvrir sur Pinterest' : 'Ouvrir le lien'}</span>
              </a>
            )}
          </div>
        )}

        {references.length > 1 && (
          <button
            type="button"
            onClick={goNext}
            aria-label="Référence suivante"
            className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-10 w-12 h-12 rounded-2xl bg-black/60 hover:bg-black/80 border border-white/15 text-white items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        )}
      </div>

      {/* Bottom Thumbnail + Navigation Bar */}
      {references.length > 1 && (
        <div className="px-3 sm:px-6 py-2.5 bg-zinc-950/95 border-t border-white/10 shrink-0 flex flex-col sm:flex-row items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 overflow-x-auto max-w-full pb-0.5">
            {references.map((item, idx) => {
              const selected = idx === activeIndex;
              const thumbSrc =
                item.dataUrl || (item.kind === 'url' && !brokenIds[item.id] ? item.url : '');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`flex items-center gap-2 p-1 pr-2.5 rounded-xl border-2 transition-all shrink-0 cursor-pointer ${
                    selected
                      ? 'border-blue-500 bg-blue-600/25 text-white'
                      : 'border-white/15 bg-white/5 hover:border-white/40 text-zinc-300'
                  }`}
                >
                  <div className="w-9 h-9 rounded-lg overflow-hidden bg-zinc-800 flex items-center justify-center shrink-0">
                    {thumbSrc ? (
                      <img
                        src={thumbSrc}
                        alt={item.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Link2 className="w-4 h-4 text-rose-400" />
                    )}
                  </div>
                  <span className="text-xs font-bold max-w-[96px] truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={goPrev}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Précédente</span>
            </button>
            <button
              type="button"
              onClick={goNext}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
            >
              <span>Suivante</span>
              <ChevronRight className="w-4 h-4" />
            </button>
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
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [showAdder, setShowAdder] = useState(references.length === 0 && !compact);
  const [linkInput, setLinkInput] = useState('');
  const [labelInput, setLabelInput] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [brokenPreviewIds, setBrokenPreviewIds] = useState<Record<string, boolean>>({});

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

  const handleAddLink = () => {
    const trimmed = linkInput.trim();
    if (!trimmed) {
      setError('Colle un lien d’image ou un lien Pinterest.');
      return;
    }
    const normalizedUrl = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    if (!isSafeHttpUrl(normalizedUrl)) {
      setError('Ce lien ne semble pas valide (utilise un lien https://...).');
      return;
    }
    const pinterest = isPinterestUrl(normalizedUrl);
    const label =
      labelInput.trim() ||
      searchTerms[references.length % Math.max(1, searchTerms.length)] ||
      (pinterest ? 'Inspiration Pinterest' : `Référence ${references.length + 1}`);

    appendReference({
      id: `ref_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      label: label.slice(0, 75),
      kind: pinterest && !looksLikeDirectImageUrl(normalizedUrl) ? 'pinterest' : 'url',
      url: normalizedUrl.slice(0, 990),
      dataUrl: '',
    });
  };

  const handleImageBlob = async (blob: Blob, fallbackName: string) => {
    if (references.length >= MAX_REFERENCES) {
      setError(`Maximum ${MAX_REFERENCES} références par dessin atteint.`);
      return;
    }
    setBusy(true);
    setError('');
    try {
      const dataUrl = await compressReferenceImageBlob(blob);
      const label =
        labelInput.trim() ||
        searchTerms[references.length % Math.max(1, searchTerms.length)] ||
        fallbackName ||
        `Image ${references.length + 1}`;
      appendReference({
        id: `ref_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        label: label.slice(0, 75),
        kind: 'image',
        url: '',
        dataUrl,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Impossible de préparer cette image de référence.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const remaining = MAX_REFERENCES - references.length;
    const filesToProcess = Array.from(files).slice(0, Math.max(1, remaining));
    setBusy(true);
    setError('');
    try {
      const created: ReferenceImageItem[] = [];
      for (let i = 0; i < filesToProcess.length; i++) {
        const file = filesToProcess[i];
        const dataUrl = await compressReferenceImageBlob(file);
        const cleanName = file.name.replace(/\.[^/.]+$/, '').slice(0, 60);
        const label =
          (i === 0 && labelInput.trim()) ||
          searchTerms[(references.length + i) % Math.max(1, searchTerms.length)] ||
          cleanName ||
          `Image ${references.length + i + 1}`;
        created.push({
          id: `ref_${Date.now().toString(36)}_${i}_${Math.random().toString(36).slice(2, 5)}`,
          label: label.slice(0, 75),
          kind: 'image',
          url: '',
          dataUrl,
        });
      }
      if (created.length > 0) {
        const next = [...references, ...created].slice(0, MAX_REFERENCES);
        onChange(next);
        setActiveIndex(next.length - 1);
        setLabelInput('');
      }
    } catch {
      setError('Impossible d’importer une des images. Essayez JPG, PNG ou capture d’écran.');
    } finally {
      setBusy(false);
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
    const next = references.filter((r) => r.id !== id);
    onChange(next);
  };

  const renderPreviewSurface = (item: ReferenceImageItem, isFullscreen: boolean) => {
    const hasInlineImg =
      Boolean(item.dataUrl) ||
      (item.kind === 'url' && Boolean(item.url) && !brokenPreviewIds[item.id]);
    const imgSrc = item.dataUrl || item.url;

    if (hasInlineImg && imgSrc) {
      return (
        <div
          className={`relative w-full overflow-hidden rounded-xl border border-zinc-200 bg-zinc-950/5 flex items-center justify-center ${
            isFullscreen ? 'h-[68vh]' : compact ? 'h-56 sm:h-64' : 'h-64 sm:h-80'
          }`}
        >
          <img
            src={imgSrc}
            alt={item.label}
            referrerPolicy="no-referrer"
            onError={() =>
              setBrokenPreviewIds((prev) => ({ ...prev, [item.id]: true }))
            }
            className="max-w-full max-h-full object-contain"
          />
        </div>
      );
    }

    return (
      <div
        className={`w-full rounded-xl border border-dashed border-zinc-300 bg-zinc-50 flex flex-col items-center justify-center text-center p-6 gap-3 ${
          isFullscreen ? 'h-[55vh]' : 'min-h-[190px]'
        }`}
      >
        <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center">
          <Link2 className="w-6 h-6" />
        </div>
        <div className="space-y-1 max-w-md">
          <p className="font-display font-bold text-base text-zinc-950">{item.label}</p>
          <p className="text-xs text-zinc-600 leading-relaxed">
            {item.kind === 'pinterest'
              ? 'Lien Pinterest enregistré ! Ouvre-le en 1 clic pour voir l’épingle, ou colle une capture d’écran ici pour l’afficher en grand.'
              : 'Ce site bloque l’aperçu direct. Ouvre le lien ou fais une capture d’écran (Ctrl+V) pour l’afficher ici.'}
          </p>
        </div>
        {item.url && (
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
            <span>{item.kind === 'pinterest' ? 'Ouvrir sur Pinterest' : 'Ouvrir le lien'}</span>
          </a>
        )}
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
            <p className="text-[11px] text-zinc-500">
              Cherche sur Pinterest / Google, ajoute des liens ou images et passe de l’une à l’autre en dessinant !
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
            <span>Trouver des modèles en 1 clic pour chaque mot :</span>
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
              {activeItem.url && (
                <a
                  href={activeItem.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline shrink-0"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Source</span>
                </a>
              )}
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

          {renderPreviewSurface(activeItem, false)}

          {/* Quick Thumbnail Switcher Strip */}
          {references.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {references.map((item, idx) => {
                const selected = idx === activeIndex;
                const thumbSrc = item.dataUrl || (item.kind === 'url' && !brokenPreviewIds[item.id] ? item.url : '');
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

      {/* Add URL / Pinterest OR Upload / Paste Image */}
      {!readOnly && showAdder && references.length < MAX_REFERENCES && (
        <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 p-3.5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              value={labelInput}
              onChange={(e) => setLabelInput(e.target.value)}
              placeholder="Étiquette (ex. Dragon, Pose, Costume…)"
              maxLength={70}
              className="sm:col-span-4 px-3 py-2 min-h-[42px] text-base sm:text-xs bg-white border border-zinc-300 rounded-xl text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
            <div className="sm:col-span-8 flex gap-2">
              <input
                type="url"
                value={linkInput}
                onChange={(e) => {
                  setLinkInput(e.target.value);
                  if (error) setError('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddLink();
                  }
                }}
                placeholder="Coller un lien d’image ou Pinterest (https://…)"
                className="flex-1 min-w-0 px-3 py-2 min-h-[42px] text-base sm:text-xs bg-white border border-zinc-300 rounded-xl text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
              <button
                type="button"
                onClick={handleAddLink}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] text-xs font-bold text-white bg-zinc-950 hover:bg-zinc-800 rounded-xl transition-colors shrink-0 cursor-pointer"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>Ajouter lien</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-zinc-200/70">
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-bold text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition-colors cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{busy ? 'Préparation…' : 'Importer image(s) / photo'}</span>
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

      {/* True Fullscreen "Mode Pupitre de Dessin" Portal */}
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
