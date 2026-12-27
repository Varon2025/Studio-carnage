import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Cloud,
  CloudUpload,
  Flame,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import {
  AgeTier,
  ChallengeCard,
  ChallengeCategory,
  IntensityLevel,
} from '../types';
import {
  CATEGORY_LABELS,
  getAllChallenges,
  INTENSITY_LABELS,
  isChallengeTitleInBase,
  normalizeWordKey,
} from '../data/carnageData';

interface ChallengeBankExplorerModalProps {
  open: boolean;
  onClose: () => void;
  initialTab?: 'browse' | 'gemini';
  ages: number[];
  customChallenges: ChallengeCard[];
  catalogRevision?: number;
  firestoreConnected?: boolean;
  fullCatalogSynced?: boolean;
  catalogMigrating?: boolean;
  onSeedFullCatalog?: () => void;
  onAddCustomChallenge: (challenge: ChallengeCard) => void;
  onAddMultipleCustomChallenges: (challenges: ChallengeCard[]) => void;
  onRemoveCustomChallenge: (challengeId: string) => void;
}

const CHALLENGE_CATEGORIES: ChallengeCategory[] = ['geste', 'matiere', 'secret', 'style'];
const INTENSITY_LEVELS: IntensityLevel[] = ['cool', 'pimente', 'carnage'];

function computeTiersFromMinAge(minAge: number): AgeTier[] {
  const tiers: AgeTier[] = [];
  if (minAge <= 9) tiers.push('6-9');
  if (minAge <= 12) tiers.push('10-12');
  if (minAge <= 15) tiers.push('13-15');
  tiers.push('16+');
  return tiers;
}

const INTENSITY_TEXT_STYLE: Record<IntensityLevel, string> = {
  cool: 'text-emerald-700',
  pimente: 'text-amber-700',
  carnage: 'text-red-600',
};

export const ChallengeBankExplorerModal: React.FC<ChallengeBankExplorerModalProps> = ({
  open,
  onClose,
  initialTab = 'browse',
  ages,
  customChallenges,
  catalogRevision = 0,
  firestoreConnected = false,
  fullCatalogSynced = false,
  catalogMigrating = false,
  onSeedFullCatalog,
  onAddCustomChallenge,
  onAddMultipleCustomChallenges,
  onRemoveCustomChallenge,
}) => {
  const [activeTab, setActiveTab] = useState<'browse' | 'gemini'>(initialTab);

  // Browse & filter state
  const [selectedCategory, setSelectedCategory] = useState<ChallengeCategory | 'all'>('all');
  const [selectedIntensity, setSelectedIntensity] = useState<IntensityLevel | 'all'>('all');
  const [onlyCustom, setOnlyCustom] = useState(false);
  const [query, setQuery] = useState('');

  // Manual add form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDetail, setNewDetail] = useState('');
  const [newCategory, setNewCategory] = useState<ChallengeCategory>('geste');
  const [newIntensity, setNewIntensity] = useState<IntensityLevel>('pimente');
  const [newMinAge, setNewMinAge] = useState(7);
  const [addedBanner, setAddedBanner] = useState<string | null>(null);

  // Gemini proposer state
  const [aiThemeHint, setAiThemeHint] = useState('');
  const [aiCategory, setAiCategory] = useState<ChallengeCategory | 'all'>('all');
  const [aiIntensity, setAiIntensity] = useState<IntensityLevel | 'all'>('all');
  const [aiProposals, setAiProposals] = useState<ChallengeCard[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      setAddedBanner(null);
      setAiError(null);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const customIdSet = useMemo(
    () => new Set(customChallenges.map((c) => c.id)),
    [customChallenges]
  );

  const allChallenges = useMemo(
    () => getAllChallenges(customChallenges),
    [customChallenges, catalogRevision]
  );

  const normalizedQuery = normalizeWordKey(query.trim());

  const displayedChallenges = useMemo(() => {
    return allChallenges.filter((card) => {
      const isCustom = customIdSet.has(card.id);
      if (onlyCustom && !isCustom) return false;
      if (selectedCategory !== 'all' && card.category !== selectedCategory) return false;
      if (selectedIntensity !== 'all' && card.intensity !== selectedIntensity) return false;
      if (
        normalizedQuery &&
        !normalizeWordKey(card.title).includes(normalizedQuery) &&
        !normalizeWordKey(card.detail).includes(normalizedQuery)
      ) {
        return false;
      }
      return true;
    });
  }, [allChallenges, customIdSet, onlyCustom, selectedCategory, selectedIntensity, normalizedQuery]);

  const titleDuplicate = useMemo(() => {
    if (newTitle.trim().length < 2) return false;
    return isChallengeTitleInBase(newTitle, customChallenges);
  }, [newTitle, customChallenges]);

  const unaddedAiProposals = useMemo(
    () => aiProposals.filter((c) => !isChallengeTitleInBase(c.title, customChallenges)),
    [aiProposals, customChallenges]
  );

  if (!open) return null;

  const canCreateChallenge =
    newTitle.trim().length >= 3 && newDetail.trim().length >= 5 && !titleDuplicate;

  const handleCreateChallenge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreateChallenge) return;
    const cleanTitle = newTitle.trim();
    const cleanDetail = newDetail.trim();
    const safeMinAge = Math.min(16, Math.max(6, Math.round(newMinAge) || 7));
    const created: ChallengeCard = {
      id: `custom-ch-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title: cleanTitle.charAt(0).toUpperCase() + cleanTitle.slice(1),
      detail: cleanDetail.charAt(0).toUpperCase() + cleanDetail.slice(1),
      category: newCategory,
      intensity: newIntensity,
      minAge: safeMinAge,
      maxAge: 99,
      tiers: computeTiersFromMinAge(safeMinAge),
    };
    onAddCustomChallenge(created);
    setAddedBanner(`Défi « ${created.title} » ajouté ! Il entre dès maintenant dans les tirages.`);
    setNewTitle('');
    setNewDetail('');
    setShowAddForm(false);
  };

  const handleGenerateWithGemini = async () => {
    setAiLoading(true);
    setAiError(null);
    setAddedBanner(null);

    try {
      const existingTitles = allChallenges
        .slice(0, 40)
        .map((c) => c.title);

      const response = await fetch('/api/gemini/challenges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ages: ages.length > 0 ? ages : [10, 13],
          category: aiCategory,
          intensity: aiIntensity,
          themeHint: aiThemeHint.trim() || undefined,
          count: 4,
          existingTitles,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.error || 'Impossible de contacter Gemini pour le moment.');
      }

      const list: ChallengeCard[] = Array.isArray(data?.challenges) ? data.challenges : [];
      if (list.length === 0) {
        throw new Error('Gemini n’a renvoyé aucun défi. Réessayez !');
      }

      setAiProposals(list);
    } catch (err: unknown) {
      setAiError(
        err instanceof Error && err.message
          ? err.message
          : 'Erreur lors de la proposition de défis.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleAddSingleProposal = (card: ChallengeCard) => {
    if (isChallengeTitleInBase(card.title, customChallenges)) return;
    onAddCustomChallenge({
      ...card,
      id: `custom-ch-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    });
    setAddedBanner(`Défi « ${card.title} » ajouté à la base des tirages !`);
  };

  const handleAddAllProposals = () => {
    if (unaddedAiProposals.length === 0) return;
    const stamp = Date.now();
    const toSave = unaddedAiProposals.map((card, idx) => ({
      ...card,
      id: `custom-ch-${stamp}-${idx}`,
    }));
    onAddMultipleCustomChallenges(toSave);
    setAddedBanner(
      `${toSave.length} nouveau${toSave.length > 1 ? 'x' : ''} défi${toSave.length > 1 ? 's' : ''} ajouté${toSave.length > 1 ? 's' : ''} à la base !`
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-zinc-950/50 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Base des défis et propositions Gemini"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-zinc-200 h-[92vh] sm:h-[88vh] flex flex-col overflow-hidden animate-card-pop">
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between gap-3 shrink-0 bg-white">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display font-extrabold text-lg sm:text-xl text-zinc-950 truncate">
                Tous les défis & idées Gemini
              </h2>
              <p className="text-xs text-zinc-500 tabular-nums">
                {allChallenges.length} défis au total
                {customChallenges.length > 0
                  ? ` · ${customChallenges.length} ajouté${customChallenges.length > 1 ? 's' : ''} par la famille`
                  : ''}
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
              aria-label="Fermer la base des défis"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-zinc-500 hover:text-zinc-950 hover:bg-zinc-100 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mode Switcher Bar */}
        <div className="px-4 sm:px-5 py-3 border-b border-zinc-200 bg-zinc-50/70 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-200/80 rounded-xl w-full sm:w-auto sm:min-w-[360px]">
            <button
              type="button"
              onClick={() => setActiveTab('browse')}
              className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                activeTab === 'browse'
                  ? 'bg-white text-zinc-950 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>Voir & ajouter ({allChallenges.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('gemini')}
              className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                activeTab === 'gemini'
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'text-zinc-700 hover:text-zinc-950'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Proposer avec Gemini</span>
            </button>
          </div>

          {activeTab === 'browse' && (
            <button
              type="button"
              onClick={() => {
                setShowAddForm((v) => !v);
                setAddedBanner(null);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-bold text-white bg-zinc-950 hover:bg-zinc-800 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{showAddForm ? 'Fermer le formulaire' : 'Ajouter un défi'}</span>
            </button>
          )}
        </div>

        {/* Success Feedback Banner */}
        {addedBanner && (
          <div className="mx-4 sm:mx-5 mt-3 flex items-center justify-between gap-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5 shrink-0">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{addedBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setAddedBanner(null)}
              className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
              aria-label="Fermer le message"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* TAB 1: BROWSE + MANUAL ADD */}
        {activeTab === 'browse' && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {/* Optional inline Create Challenge Form */}
            {showAddForm && (
              <form
                onSubmit={handleCreateChallenge}
                className="mx-4 sm:mx-5 mt-3 p-4 bg-blue-50/60 border border-blue-200 rounded-2xl space-y-3 shrink-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-sm text-zinc-950">
                    Créer un nouveau défi famille
                  </h3>
                  <span className="text-[11px] text-zinc-500">
                    Ajouté immédiatement aux tirages
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="new-ch-title" className="text-xs font-semibold text-zinc-700 block">
                      Titre du défi
                    </label>
                    <input
                      id="new-ch-title"
                      type="text"
                      maxLength={80}
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="Ex. : Sans stylo noir, 100 % en triangles…"
                      className="w-full px-3 py-2 min-h-[42px] text-sm bg-white border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-700"
                    />
                    {titleDuplicate && (
                      <p className="text-[11px] font-semibold text-red-600 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        Un défi avec ce titre existe déjà dans la base.
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="space-y-1">
                      <label htmlFor="new-ch-cat" className="text-xs font-semibold text-zinc-700 block">
                        Catégorie
                      </label>
                      <select
                        id="new-ch-cat"
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value as ChallengeCategory)}
                        className="w-full px-2 py-2 min-h-[42px] text-xs font-semibold bg-white border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-700 cursor-pointer"
                      >
                        {CHALLENGE_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {CATEGORY_LABELS[cat]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="new-ch-int" className="text-xs font-semibold text-zinc-700 block">
                        Niveau
                      </label>
                      <select
                        id="new-ch-int"
                        value={newIntensity}
                        onChange={(e) => setNewIntensity(e.target.value as IntensityLevel)}
                        className="w-full px-2 py-2 min-h-[42px] text-xs font-semibold bg-white border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-700 cursor-pointer"
                      >
                        {INTENSITY_LEVELS.map((lvl) => (
                          <option key={lvl} value={lvl}>
                            {INTENSITY_LABELS[lvl].label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="new-ch-age" className="text-xs font-semibold text-zinc-700 block">
                        Dès (âge)
                      </label>
                      <input
                        id="new-ch-age"
                        type="number"
                        min={6}
                        max={16}
                        value={newMinAge}
                        onChange={(e) => setNewMinAge(Number(e.target.value))}
                        className="w-full px-2 py-2 min-h-[42px] text-xs font-mono font-bold text-center bg-white border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-700"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <label htmlFor="new-ch-detail" className="text-xs font-semibold text-zinc-700 block">
                    Consigne du défi
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="new-ch-detail"
                      type="text"
                      maxLength={240}
                      value={newDetail}
                      onChange={(e) => setNewDetail(e.target.value)}
                      placeholder="Ex. : Dessine tout le personnage uniquement avec des triangles et des carrés !"
                      className="flex-1 px-3 py-2 min-h-[42px] text-sm bg-white border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-700"
                    />
                    <button
                      type="submit"
                      disabled={!canCreateChallenge}
                      className="inline-flex items-center justify-center gap-1.5 px-5 py-2 min-h-[42px] text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-zinc-300 disabled:text-zinc-500 rounded-xl transition-colors cursor-pointer shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Enregistrer le défi</span>
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* Search & Filters */}
            <div className="px-4 sm:px-5 py-3 border-b border-zinc-200 space-y-2.5 shrink-0 bg-white">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1 min-w-0">
                  <Search
                    className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Rechercher un défi (ex. main faible, 2 couleurs, caché, manga…)"
                    className="w-full pl-10 pr-9 py-2 min-h-[42px] text-base sm:text-sm bg-zinc-50 border border-zinc-300 rounded-xl text-zinc-950 placeholder:text-zinc-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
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

                {customChallenges.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setOnlyCustom((v) => !v)}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[42px] text-xs font-bold rounded-xl border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      onlyCustom
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-white text-zinc-700 border-zinc-300 hover:bg-zinc-100'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Nos ajouts ({customChallenges.length})</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                {/* Category filter buttons */}
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('all')}
                    className={`px-2.5 py-1.5 min-h-[32px] text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                      selectedCategory === 'all'
                        ? 'bg-zinc-950 text-white'
                        : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                    }`}
                  >
                    Toutes catégories
                  </button>
                  {CHALLENGE_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-2.5 py-1.5 min-h-[32px] text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                        selectedCategory === cat
                          ? 'bg-blue-700 text-white'
                          : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                      }`}
                    >
                      {CATEGORY_LABELS[cat]}
                    </button>
                  ))}
                </div>

                {/* Intensity filter buttons */}
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setSelectedIntensity('all')}
                    className={`px-2.5 py-1.5 min-h-[32px] text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                      selectedIntensity === 'all'
                        ? 'bg-zinc-950 text-white'
                        : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                    }`}
                  >
                    Tous niveaux
                  </button>
                  {INTENSITY_LEVELS.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setSelectedIntensity(lvl)}
                      className={`px-2.5 py-1.5 min-h-[32px] text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                        selectedIntensity === lvl
                          ? lvl === 'carnage'
                            ? 'bg-red-600 text-white'
                            : 'bg-zinc-900 text-white'
                          : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                      }`}
                    >
                      {INTENSITY_LABELS[lvl].label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Challenge Cards List */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              <p className="text-xs text-zinc-500 mb-3 tabular-nums">
                {displayedChallenges.length} défi{displayedChallenges.length > 1 ? 's' : ''} affiché
                {displayedChallenges.length > 1 ? 's' : ''}
              </p>

              {displayedChallenges.length === 0 ? (
                <div className="min-h-[200px] flex flex-col items-center justify-center text-center p-6 space-y-3">
                  <p className="font-display font-bold text-base text-zinc-900">
                    Aucun défi trouvé avec ces filtres
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddForm(true)}
                      className="px-4 py-2 text-xs font-bold text-white bg-zinc-900 hover:bg-zinc-800 rounded-xl cursor-pointer"
                    >
                      Créer ce défi
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('gemini')}
                      className="px-4 py-2 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-xl cursor-pointer"
                    >
                      Demander à Gemini
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {displayedChallenges.map((card) => {
                    const isCustom = customIdSet.has(card.id);
                    return (
                      <div
                        key={card.id}
                        className={`rounded-2xl border p-4 flex items-start justify-between gap-3 ${
                          isCustom
                            ? 'bg-blue-50/50 border-blue-200'
                            : 'bg-zinc-50/60 border-zinc-200/80'
                        }`}
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                            <span className="text-zinc-600">
                              {CATEGORY_LABELS[card.category]}
                            </span>
                            <span className="text-zinc-300" aria-hidden="true">
                              ·
                            </span>
                            <span className={INTENSITY_TEXT_STYLE[card.intensity]}>
                              {INTENSITY_LABELS[card.intensity].label}
                            </span>
                            <span className="text-zinc-300" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-zinc-500 font-mono">
                              dès {card.minAge} ans
                            </span>
                            {isCustom && (
                              <>
                                <span className="text-zinc-300" aria-hidden="true">
                                  ·
                                </span>
                                <span className="text-blue-700">Ajouté</span>
                              </>
                            )}
                          </div>

                          <h4 className="font-display font-bold text-base text-zinc-950 leading-snug">
                            {card.title}
                          </h4>
                          <p className="text-xs text-zinc-600 leading-relaxed">{card.detail}</p>
                        </div>

                        {(isCustom || fullCatalogSynced) && (
                          <button
                            type="button"
                            onClick={() => onRemoveCustomChallenge(card.id)}
                            aria-label={`Supprimer le défi ${card.title}`}
                            title={
                              fullCatalogSynced
                                ? 'Retirer ce défi de ta base Firebase'
                                : 'Retirer ce défi ajouté'
                            }
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: GEMINI CHALLENGE PROPOSER */}
        {activeTab === 'gemini' && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {/* Generator Controls */}
            <div className="p-4 sm:p-5 border-b border-zinc-200 bg-blue-50/40 space-y-3 shrink-0">
              <div className="space-y-1">
                <h3 className="font-display font-bold text-base text-zinc-950 flex items-center gap-2">
                  <Wand2 className="w-4 h-4 text-blue-700" />
                  <span>Demander de nouveaux défis à Gemini</span>
                </h3>
                <p className="text-xs text-zinc-600">
                  Gemini invente 4 nouveaux défis originaux adaptés aux âges de la famille. Cliquez
                  ensuite sur ceux que vous voulez garder dans la base !
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <input
                  type="text"
                  value={aiThemeHint}
                  onChange={(e) => setAiThemeHint(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !aiLoading) {
                      e.preventDefault();
                      handleGenerateWithGemini();
                    }
                  }}
                  placeholder="Envie particulière ? (optionnel : ex. rigolo, BD, vitesse, yeux fermés…)"
                  maxLength={120}
                  className="sm:col-span-6 px-3.5 py-2.5 min-h-[44px] text-base sm:text-sm bg-white border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-700"
                />

                <select
                  aria-label="Catégorie souhaitée"
                  value={aiCategory}
                  onChange={(e) => setAiCategory(e.target.value as ChallengeCategory | 'all')}
                  className="sm:col-span-3 px-3 py-2.5 min-h-[44px] text-base sm:text-xs font-semibold text-zinc-800 bg-white border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-700 cursor-pointer"
                >
                  <option value="all">Catégorie : Toutes</option>
                  {CHALLENGE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Niveau souhaité"
                  value={aiIntensity}
                  onChange={(e) => setAiIntensity(e.target.value as IntensityLevel | 'all')}
                  className="sm:col-span-3 px-3 py-2.5 min-h-[44px] text-base sm:text-xs font-semibold text-zinc-800 bg-white border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-700 cursor-pointer"
                >
                  <option value="all">Niveau : Tous</option>
                  {INTENSITY_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {INTENSITY_LABELS[lvl].label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleGenerateWithGemini}
                  disabled={aiLoading}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] text-xs sm:text-sm font-bold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
                >
                  {aiLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Gemini invente 4 défis…</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>
                        {aiProposals.length > 0
                          ? 'Proposer 4 autres défis'
                          : 'Proposer 4 défis avec Gemini'}
                      </span>
                    </>
                  )}
                </button>

                {unaddedAiProposals.length > 1 && (
                  <button
                    type="button"
                    onClick={handleAddAllProposals}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] text-xs font-bold text-emerald-900 bg-emerald-100 hover:bg-emerald-200 rounded-xl transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tout ajouter ({unaddedAiProposals.length})</span>
                  </button>
                )}
              </div>

              {aiError && (
                <div className="flex items-start gap-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{aiError}</span>
                </div>
              )}
            </div>

            {/* Proposed Cards Area */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              {aiProposals.length === 0 ? (
                <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center p-6 space-y-2">
                  <span className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center mb-1">
                    <Sparkles className="w-6 h-6" />
                  </span>
                  <p className="font-display font-bold text-base text-zinc-900">
                    Prêt pour de nouveaux défis sur mesure ?
                  </p>
                  <p className="text-xs text-zinc-500 max-w-md">
                    Cliquez sur « Proposer 4 défis avec Gemini » ci-dessus, puis choisissez ceux qui
                    vous font envie pour les ajouter définitivement à vos tirages.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {aiProposals.map((card) => {
                    const alreadyAdded = isChallengeTitleInBase(card.title, customChallenges);
                    return (
                      <div
                        key={card.id}
                        className={`rounded-2xl border p-4 flex flex-col justify-between gap-4 transition-colors ${
                          alreadyAdded
                            ? 'bg-emerald-50/60 border-emerald-300'
                            : 'bg-white border-zinc-200 hover:border-blue-300'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                            <span className="text-zinc-600">
                              {CATEGORY_LABELS[card.category]}
                            </span>
                            <span className="text-zinc-300" aria-hidden="true">
                              ·
                            </span>
                            <span className={INTENSITY_TEXT_STYLE[card.intensity]}>
                              {INTENSITY_LABELS[card.intensity].label}
                            </span>
                            <span className="text-zinc-300" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-zinc-500 font-mono">
                              dès {card.minAge} ans
                            </span>
                          </div>

                          <h4 className="font-display font-bold text-base text-zinc-950 leading-snug">
                            {card.title}
                          </h4>
                          <p className="text-xs text-zinc-600 leading-relaxed">{card.detail}</p>
                        </div>

                        <button
                          type="button"
                          disabled={alreadyAdded}
                          onClick={() => handleAddSingleProposal(card)}
                          className={`w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[42px] text-xs font-bold rounded-xl transition-colors cursor-pointer disabled:cursor-default ${
                            alreadyAdded
                              ? 'bg-emerald-600 text-white'
                              : 'bg-zinc-950 hover:bg-blue-700 text-white'
                          }`}
                        >
                          {alreadyAdded ? (
                            <>
                              <Check className="w-4 h-4" />
                              <span>Ajouté à la base</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-4 h-4" />
                              <span>Ajouter ce défi à la base</span>
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
