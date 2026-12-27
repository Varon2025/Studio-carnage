import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownAZ,
  BookMarked,
  CheckCircle2,
  Cloud,
  CloudUpload,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { CustomWordBank, DrawingPrompt, WordBankCategory, WordCategory } from '../types';
import {
  findWordMatchesAcrossBank,
  getMergedCategoryWords,
  getMergedTotalWordCount,
  normalizeWordKey,
  WORD_BANK_CATEGORY_KEYS,
  WORD_BANKS_BY_CATEGORY,
  WORD_CATEGORY_LABELS,
} from '../data/wordBanks';

interface WordBankExplorerModalProps {
  open: boolean;
  onClose: () => void;
  initialCategory?: WordCategory;
  customWords: CustomWordBank;
  customPrompts?: DrawingPrompt[];
  catalogRevision?: number;
  firestoreConnected?: boolean;
  fullCatalogSynced?: boolean;
  catalogMigrating?: boolean;
  onSeedFullCatalog?: () => void;
  onAddCustomWord: (category: WordBankCategory, word: string) => void;
  onRemoveCustomWord: (category: WordBankCategory, word: string) => void;
  onRemoveCustomPrompt?: (promptId: string) => void;
  selectionLabel?: string;
  onSelectWord?: (word: string, category: WordBankCategory) => void;
}

interface DisplayWordItem {
  word: string;
  category: WordBankCategory;
  isCustom: boolean;
}

export const WordBankExplorerModal: React.FC<WordBankExplorerModalProps> = ({
  open,
  onClose,
  initialCategory = 'tendances',
  customWords,
  customPrompts = [],
  catalogRevision = 0,
  firestoreConnected = false,
  fullCatalogSynced = false,
  catalogMigrating = false,
  onSeedFullCatalog,
  onAddCustomWord,
  onRemoveCustomWord,
  onRemoveCustomPrompt,
  selectionLabel,
  onSelectWord,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<WordCategory | 'saved_ideas'>(
    initialCategory
  );
  const [addTargetCategory, setAddTargetCategory] = useState<WordBankCategory>(
    initialCategory === 'all' ? 'tendances' : initialCategory
  );
  const [query, setQuery] = useState('');
  const [sortAlpha, setSortAlpha] = useState(true);
  const [onlyCustom, setOnlyCustom] = useState(false);
  const [addedBanner, setAddedBanner] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setSelectedCategory(initialCategory);
      if (initialCategory !== 'all') {
        setAddTargetCategory(initialCategory);
      }
      setAddedBanner(null);
    }
  }, [open, initialCategory]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const effectiveTargetCategory: WordBankCategory =
    selectedCategory === 'all' || selectedCategory === 'saved_ideas'
      ? addTargetCategory
      : selectedCategory;

  const totalWordCount = useMemo(
    () => getMergedTotalWordCount(customWords),
    [customWords, catalogRevision]
  );

  const totalCustomCount = useMemo(
    () =>
      WORD_BANK_CATEGORY_KEYS.reduce((sum, cat) => sum + (customWords[cat]?.length ?? 0), 0),
    [customWords]
  );

  const trimmedQuery = query.trim();
  const normalizedQuery = normalizeWordKey(trimmedQuery);

  // Live verification across ALL 24 categories
  const verification = useMemo(() => {
    if (!normalizedQuery) {
      return {
        exactMatches: [],
        similarMatches: [],
        existsInTargetCategory: false,
        existsInOtherCategories: [] as WordBankCategory[],
      };
    }

    const { exactMatches, similarMatches } = findWordMatchesAcrossBank(trimmedQuery, customWords);
    const existsInTargetCategory = exactMatches.some(
      (hit) => hit.category === effectiveTargetCategory
    );
    const existsInOtherCategories = Array.from(
      new Set(
        exactMatches
          .filter((hit) => hit.category !== effectiveTargetCategory)
          .map((hit) => hit.category)
      )
    );

    return {
      exactMatches,
      similarMatches,
      existsInTargetCategory,
      existsInOtherCategories,
    };
  }, [trimmedQuery, normalizedQuery, customWords, effectiveTargetCategory, catalogRevision]);

  // Displayed items for the active category & search query
  const displayedItems = useMemo<DisplayWordItem[]>(() => {
    if (selectedCategory === 'saved_ideas') return [];
    const categoriesToRead: WordBankCategory[] =
      selectedCategory === 'all' ? WORD_BANK_CATEGORY_KEYS : [selectedCategory];

    const list: DisplayWordItem[] = [];

    for (const cat of categoriesToRead) {
      const baseWords = WORD_BANKS_BY_CATEGORY[cat] ?? [];
      const baseKeys = new Set(baseWords.map((w) => normalizeWordKey(w)));
      const merged = getMergedCategoryWords(cat, customWords);

      for (const word of merged) {
        const isCustom = !baseKeys.has(normalizeWordKey(word));
        if (onlyCustom && !isCustom) continue;
        if (normalizedQuery && !normalizeWordKey(word).includes(normalizedQuery)) continue;
        list.push({ word, category: cat, isCustom });
      }
    }

    if (sortAlpha) {
      list.sort((a, b) => {
        if (a.isCustom !== b.isCustom) return a.isCustom ? -1 : 1;
        return a.word.localeCompare(b.word, 'fr', { sensitivity: 'base' });
      });
    }

    return list;
  }, [selectedCategory, customWords, onlyCustom, normalizedQuery, sortAlpha, catalogRevision]);

  if (!open) return null;

  const canAddWord = trimmedQuery.length >= 2 && !verification.existsInTargetCategory;

  const handleConfirmAdd = () => {
    if (!canAddWord) return;
    // Capitalize first letter nicely while preserving internal casing (e.g. "iPhone", "MrBeast")
    const formatted =
      trimmedQuery.charAt(0).toUpperCase() + trimmedQuery.slice(1);
    onAddCustomWord(effectiveTargetCategory, formatted);
    if (onSelectWord) {
      onSelectWord(formatted, effectiveTargetCategory);
      setQuery('');
      onClose();
      return;
    }
    setAddedBanner(
      `« ${formatted} » ajouté dans « ${WORD_CATEGORY_LABELS[effectiveTargetCategory]} » !`
    );
    setQuery('');
    if (selectedCategory !== 'all' && selectedCategory !== effectiveTargetCategory) {
      setSelectedCategory(effectiveTargetCategory);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-zinc-950/50 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Base de mots par catégories"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-zinc-200 h-[92vh] sm:h-[86vh] flex flex-col overflow-hidden animate-card-pop">
        {/* Top Modal Header */}
        <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between gap-3 shrink-0 bg-white">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
              <BookMarked className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display font-extrabold text-lg sm:text-xl text-zinc-950 truncate">
                {onSelectWord && selectionLabel
                  ? `Choisir un mot · ${selectionLabel}`
                  : 'Base de mots & catégories'}
              </h2>
              <p className="text-xs text-zinc-500 tabular-nums">
                {onSelectWord
                  ? `Touchez un mot existant pour le choisir, ou ajoutez-en un nouveau (${totalWordCount.toLocaleString('fr-FR')} mots)`
                  : `${totalWordCount.toLocaleString('fr-FR')} mots répartis en ${WORD_BANK_CATEGORY_KEYS.length} catégories${
                      totalCustomCount > 0
                        ? ` · ${totalCustomCount} ajouté${totalCustomCount > 1 ? 's' : ''} par la famille`
                        : ''
                    }`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {firestoreConnected && fullCatalogSynced && (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-800">
                <Cloud className="w-3.5 h-3.5 text-emerald-600" />
                <span>100 % sur Firebase</span>
              </span>
            )}
            {firestoreConnected && !fullCatalogSynced && onSeedFullCatalog && (
              <button
                type="button"
                disabled={catalogMigrating}
                onClick={onSeedFullCatalog}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                {catalogMigrating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CloudUpload className="w-3.5 h-3.5" />
                )}
                <span>{catalogMigrating ? 'Transfert…' : 'Tout basculer sur Firebase'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer la base de mots"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-zinc-500 hover:text-zinc-950 hover:bg-zinc-100 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main 2-Pane Responsive Body */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row">
          {/* Categories Sidebar (Desktop) / Horizontal Scroller (Mobile) */}
          <aside
            aria-label="Catégories de mots"
            className="md:w-64 lg:w-72 border-b md:border-b-0 md:border-r border-zinc-200 bg-zinc-50/70 shrink-0 overflow-x-auto md:overflow-y-auto"
          >
            <div className="flex md:flex-col gap-1 p-2.5 sm:p-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setAddedBanner(null);
                }}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 min-h-[40px] rounded-xl text-left text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCategory === 'all'
                    ? 'bg-zinc-950 text-white'
                    : 'text-zinc-700 hover:bg-zinc-200/70'
                }`}
              >
                <span className="truncate">Toutes les catégories</span>
                <span
                  className={`font-mono tabular-nums text-[11px] ${
                    selectedCategory === 'all' ? 'text-zinc-300' : 'text-zinc-500'
                  }`}
                >
                  {totalWordCount}
                </span>
              </button>

              {customPrompts.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('saved_ideas');
                    setAddedBanner(null);
                  }}
                  className={`flex items-center justify-between gap-2 px-3 py-2.5 min-h-[40px] rounded-xl text-left text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedCategory === 'saved_ideas'
                      ? 'bg-emerald-700 text-white'
                      : 'text-emerald-800 bg-emerald-50 hover:bg-emerald-100'
                  }`}
                >
                  <span className="truncate flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    Idées Gemini sauvées
                  </span>
                  <span
                    className={`font-mono tabular-nums text-[11px] ${
                      selectedCategory === 'saved_ideas' ? 'text-emerald-100' : 'text-emerald-700'
                    }`}
                  >
                    {customPrompts.length}
                  </span>
                </button>
              )}

              {WORD_BANK_CATEGORY_KEYS.map((catKey) => {
                const count = getMergedCategoryWords(catKey, customWords).length;
                const customInCat = customWords[catKey]?.length ?? 0;
                const active = selectedCategory === catKey;
                return (
                  <button
                    key={catKey}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(catKey);
                      setAddTargetCategory(catKey);
                      setAddedBanner(null);
                    }}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 min-h-[40px] rounded-xl text-left text-xs font-semibold transition-colors whitespace-nowrap md:whitespace-normal shrink-0 cursor-pointer ${
                      active
                        ? 'bg-blue-700 text-white'
                        : 'text-zinc-700 hover:bg-zinc-200/70'
                    }`}
                  >
                    <span className="truncate">{WORD_CATEGORY_LABELS[catKey]}</span>
                    <span className="flex items-center gap-1.5 shrink-0 font-mono tabular-nums text-[11px]">
                      {customInCat > 0 && (
                        <span
                          className={
                            active ? 'text-blue-200 font-bold' : 'text-blue-700 font-bold'
                          }
                        >
                          +{customInCat}
                        </span>
                      )}
                      <span className={active ? 'text-blue-100' : 'text-zinc-500'}>{count}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Workspace: Search + Live Duplicate Verification + Add + Word List */}
          <div className="flex-1 min-h-0 flex flex-col bg-white">
            {/* Search, Check & Add Panel */}
            <div className="p-4 sm:p-5 border-b border-zinc-200 space-y-3 bg-zinc-50/40 shrink-0">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1 min-w-0">
                  <Search
                    className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      if (addedBanner) setAddedBanner(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && canAddWord) {
                        e.preventDefault();
                        handleConfirmAdd();
                      }
                    }}
                    placeholder={`Chercher ou ajouter un mot dans ${
                      selectedCategory === 'all' || selectedCategory === 'saved_ideas'
                        ? 'toute la base'
                        : WORD_CATEGORY_LABELS[selectedCategory]
                    }…`}
                    maxLength={60}
                    className="w-full pl-10 pr-9 py-2.5 min-h-[46px] text-base sm:text-sm bg-white border border-zinc-300 rounded-xl text-zinc-950 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="Effacer la recherche"
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* When browsing "Toutes", let the user choose which category to add into */}
                {(selectedCategory === 'all' || selectedCategory === 'saved_ideas') &&
                  trimmedQuery.length >= 2 && (
                  <select
                    aria-label="Catégorie où ajouter ce mot"
                    value={addTargetCategory}
                    onChange={(e) => setAddTargetCategory(e.target.value as WordBankCategory)}
                    className="px-3 py-2.5 min-h-[46px] text-base sm:text-xs font-semibold text-zinc-800 bg-white border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-700 cursor-pointer"
                  >
                    {WORD_BANK_CATEGORY_KEYS.map((catKey) => (
                      <option key={catKey} value={catKey}>
                        Dans : {WORD_CATEGORY_LABELS[catKey]}
                      </option>
                    ))}
                  </select>
                )}

                <button
                  type="button"
                  onClick={handleConfirmAdd}
                  disabled={!canAddWord}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[46px] text-xs sm:text-sm font-bold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-zinc-200 disabled:text-zinc-500 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Plus className="w-4 h-4" />
                  <span>{onSelectWord ? 'Ajouter & choisir' : 'Ajouter'}</span>
                </button>
              </div>

              {/* Instant Verification Feedback */}
              {addedBanner && (
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>{addedBanner}</span>
                </div>
              )}

              {trimmedQuery.length >= 2 && (
                <div className="space-y-2">
                  {verification.existsInTargetCategory ? (
                    <div className="flex items-start gap-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                      <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      <span>
                        « {trimmedQuery} » existe déjà dans{' '}
                        <strong>{WORD_CATEGORY_LABELS[effectiveTargetCategory]}</strong> — pas
                        besoin de le rajouter !
                      </span>
                    </div>
                  ) : verification.existsInOtherCategories.length > 0 ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                        <span>
                          <strong>Déjà présent ailleurs :</strong> « {trimmedQuery} » existe déjà
                          dans{' '}
                          {verification.existsInOtherCategories
                            .map((c) => WORD_CATEGORY_LABELS[c])
                            .join(', ')}
                          . Vous pouvez quand même l’ajouter dans{' '}
                          <strong>{WORD_CATEGORY_LABELS[effectiveTargetCategory]}</strong> si
                          besoin.
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const firstCat = verification.existsInOtherCategories[0];
                          setSelectedCategory(firstCat);
                          setAddTargetCategory(firstCat);
                        }}
                        className="text-xs font-bold text-amber-900 underline hover:text-zinc-950 shrink-0 cursor-pointer"
                      >
                        Voir là-bas
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span>
                        Vérifié : « {trimmedQuery} » n’existe pas encore — cliquez sur{' '}
                        <strong>Ajouter</strong> pour l’enregistrer dans{' '}
                        <strong>{WORD_CATEGORY_LABELS[effectiveTargetCategory]}</strong>.
                      </span>
                    </div>
                  )}

                  {/* Similar words found across other categories */}
                  {selectedCategory !== 'all' &&
                    selectedCategory !== 'saved_ideas' &&
                    verification.similarMatches.some((m) => m.category !== selectedCategory) && (
                      <p className="text-[11px] text-zinc-500 px-1 leading-relaxed">
                        <span className="font-semibold text-zinc-700">
                          Mots proches ailleurs dans la base :{' '}
                        </span>
                        {verification.similarMatches
                          .filter((m) => m.category !== selectedCategory)
                          .slice(0, 6)
                          .map((m) => `${m.word} (${WORD_CATEGORY_LABELS[m.category]})`)
                          .join(' · ')}
                      </p>
                    )}
                </div>
              )}

              {/* Sub-bar: category summary + filters */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <p className="text-xs text-zinc-600 font-medium tabular-nums">
                  <strong className="text-zinc-950">
                    {selectedCategory === 'saved_ideas'
                      ? 'Idées & mini-BD enregistrées (Gemini / famille)'
                      : selectedCategory === 'all'
                        ? 'Toutes les catégories'
                        : WORD_CATEGORY_LABELS[selectedCategory]}
                  </strong>{' '}
                  ·{' '}
                  {selectedCategory === 'saved_ideas'
                    ? `${customPrompts.length} idée${customPrompts.length > 1 ? 's' : ''}`
                    : `${displayedItems.length} résultat${displayedItems.length > 1 ? 's' : ''}`}
                </p>

                {selectedCategory !== 'saved_ideas' && (
                  <div className="flex items-center gap-2">
                    {totalCustomCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setOnlyCustom((v) => !v)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                          onlyCustom
                            ? 'bg-blue-700 text-white border-blue-700'
                            : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-100'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Nos ajouts ({totalCustomCount})</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setSortAlpha((v) => !v)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                        sortAlpha
                          ? 'bg-zinc-900 text-white border-zinc-900'
                          : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-100'
                      }`}
                    >
                      <ArrowDownAZ className="w-3.5 h-3.5" />
                      <span>{sortAlpha ? 'Tri A → Z' : 'Ordre base'}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Scrollable Word Grid OR Saved Gemini Ideas */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              {selectedCategory === 'saved_ideas' ? (
                <div className="space-y-3">
                  {customPrompts
                    .filter(
                      (p) =>
                        !normalizedQuery ||
                        normalizeWordKey(p.title).includes(normalizedQuery) ||
                        normalizeWordKey(p.spark).includes(normalizedQuery)
                    )
                    .map((idea) => (
                      <div
                        key={idea.id}
                        className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 flex items-start justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <p className="text-[11px] font-bold text-emerald-700">
                            {idea.comicPanels ? 'Mini-BD 3 cases' : 'Idée de dessin'} · incluse dans les tirages
                          </p>
                          <h4 className="font-display font-bold text-base text-zinc-950 leading-snug">
                            {idea.title}
                          </h4>
                          <p className="text-xs text-zinc-600 leading-relaxed">{idea.spark}</p>
                        </div>

                        {onRemoveCustomPrompt && (
                          <button
                            type="button"
                            onClick={() => onRemoveCustomPrompt(idea.id)}
                            aria-label={`Supprimer l'idée ${idea.title}`}
                            className="w-9 h-9 rounded-xl flex items-center justify-center text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                </div>
              ) : displayedItems.length === 0 ? (
                <div className="h-full min-h-[180px] flex flex-col items-center justify-center text-center p-6 space-y-2">
                  <p className="font-display font-bold text-base text-zinc-900">
                    Aucun mot trouvé dans cette catégorie
                  </p>
                  <p className="text-xs text-zinc-500 max-w-md">
                    {trimmedQuery.length >= 2
                      ? `Bonne nouvelle : « ${trimmedQuery} » n'est pas encore ici. Cliquez sur « Ajouter » juste au-dessus pour l'intégrer aux tirages !`
                      : 'Essayez un autre mot-clé ou désactivez le filtre « Nos ajouts ».'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                  {displayedItems.map((item) => {
                    const selectable = Boolean(onSelectWord);
                    return (
                      <div
                        key={`${item.category}-${item.word}`}
                        role={selectable ? 'button' : undefined}
                        tabIndex={selectable ? 0 : undefined}
                        onClick={
                          selectable
                            ? () => {
                                onSelectWord?.(item.word, item.category);
                                onClose();
                              }
                            : undefined
                        }
                        onKeyDown={
                          selectable
                            ? (e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  onSelectWord?.(item.word, item.category);
                                  onClose();
                                }
                              }
                            : undefined
                        }
                        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs transition-colors ${
                          item.isCustom
                            ? 'bg-blue-50/70 border-blue-200 text-zinc-950'
                            : 'bg-zinc-50/70 border-zinc-200/80 text-zinc-800'
                        } ${
                          selectable
                            ? 'hover:border-blue-700 hover:bg-blue-50 cursor-pointer active:scale-[0.98]'
                            : ''
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-semibold leading-snug break-words">{item.word}</p>
                          {selectedCategory === 'all' && (
                            <p className="text-[10px] text-zinc-500 truncate mt-0.5">
                              {WORD_CATEGORY_LABELS[item.category]}
                            </p>
                          )}
                        </div>

                        {(item.isCustom || fullCatalogSynced) && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onRemoveCustomWord(item.category, item.word);
                            }}
                            aria-label={`Supprimer ${item.word}`}
                            title={
                              fullCatalogSynced
                                ? 'Retirer ce mot de ta base Firebase'
                                : 'Retirer ce mot ajouté'
                            }
                            className="w-7 h-7 rounded-lg flex items-center justify-center text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
