import React, { useEffect, useMemo, useState } from 'react';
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

  useEffect(() => {
    if (!fullscreenOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreenOpen(false);
      else if (e.key === 'ArrowRight' && references.length > 1) {
        setActiveIndex((idx) => (idx + 1) % references.length);
      } else if (e.key === 'ArrowLeft' && references.length > 1) {
        setActiveIndex((idx) => (idx - 1 + references.length) % references.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullscreenOpen, references.length]);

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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-bold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Mode Pupitre</span>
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

      {/* Fullscreen "Mode Pupitre de Dessin" Switcher */}
      {fullscreenOpen && activeItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pupitre images de référence"
          className="fixed inset-0 z-50 bg-zinc-950/90 backdrop-blur-xs flex flex-col p-4 sm:p-6 gap-4"
        >
          <div className="flex items-center justify-between gap-3 text-white">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="px-2.5 py-1 rounded-lg bg-white/15 font-mono text-xs font-bold tabular-nums">
                {activeIndex + 1} / {references.length}
              </span>
              <h4 className="font-display font-bold text-base sm:text-lg truncate">
                {activeItem.label}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setFullscreenOpen(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[42px] rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer"
            >
              <Minimize2 className="w-4 h-4" />
              <span>Fermer</span>
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 flex items-center justify-center min-h-0">
            <div className="w-full max-w-5xl bg-white rounded-2xl p-3 sm:p-4">
              {renderPreviewSurface(activeItem, true)}
            </div>
          </div>

          {references.length > 1 && (
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((idx) => (idx - 1 + references.length) % references.length)
                }
                className="inline-flex items-center gap-2 px-6 py-3.5 min-h-[50px] rounded-2xl bg-white text-zinc-950 hover:bg-zinc-200 font-display font-bold text-sm cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
                <span>Référence précédente</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex((idx) => (idx + 1) % references.length)}
                className="inline-flex items-center gap-2 px-6 py-3.5 min-h-[50px] rounded-2xl bg-blue-600 text-white hover:bg-blue-500 font-display font-bold text-sm cursor-pointer"
              >
                <span>Référence suivante</span>
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
