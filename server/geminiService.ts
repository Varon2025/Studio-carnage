import { GoogleGenAI } from '@google/genai';

export type ServerCarnageMode = 'all' | 'delire' | 'gribouillis' | 'detournement' | 'bd';

export type ServerWordCategory =
  | 'animal'
  | 'adjectif'
  | 'objet'
  | 'personnage'
  | 'celebrites'
  | 'tendances'
  | 'manga'
  | 'bd'
  | 'jeux_video'
  | 'cinema_series'
  | 'mythologie'
  | 'sport'
  | 'musique'
  | 'espace_scifi'
  | 'magie_fantasy'
  | 'maison_ecole'
  | 'emotions_expressions'
  | 'action'
  | 'nourriture'
  | 'lieu'
  | 'vehicule'
  | 'costume'
  | 'nature'
  | 'style';

export interface SuggestedWordPayload {
  word: string;
  category: ServerWordCategory;
}

export interface GeneratedGeminiTipsPayload {
  sceneIdea: string;
  steps: [string, string, string];
  funnyDetails: string[];
  carnageBoost: string;
}

export interface GeneratedPromptPayload {
  id: string;
  title: string;
  spark: string;
  carnageTip: string;
  mode: Exclude<ServerCarnageMode, 'all'>;
  minAge: number;
  maxAge: number;
  tiers: ('6-9' | '10-12' | '13-15' | '16+')[];
  isMashup: boolean;
  isAiGenerated: boolean;
  comicPanels?: [string, string, string];
  suggestedWords?: SuggestedWordPayload[];
  geminiTips?: GeneratedGeminiTipsPayload;
}

export interface AiIdeaRequestInput {
  ages?: unknown;
  mode?: unknown;
  themeHint?: unknown;
  count?: unknown;
  kind?: unknown;
}

const VALID_MODES = new Set<ServerCarnageMode>([
  'all',
  'delire',
  'gribouillis',
  'detournement',
  'bd',
]);

const VALID_WORD_CATEGORIES: ServerWordCategory[] = [
  'animal',
  'adjectif',
  'objet',
  'personnage',
  'celebrites',
  'tendances',
  'manga',
  'bd',
  'jeux_video',
  'cinema_series',
  'mythologie',
  'sport',
  'musique',
  'espace_scifi',
  'magie_fantasy',
  'maison_ecole',
  'emotions_expressions',
  'action',
  'nourriture',
  'lieu',
  'vehicule',
  'costume',
  'nature',
  'style',
];

const VALID_WORD_CATEGORY_SET = new Set<string>(VALID_WORD_CATEGORIES);

const MODE_DESCRIPTIONS: Record<ServerCarnageMode, string> = {
  all: 'un mélange varié de délire absurde, détournement rigolo, gribouillis simple et scène BD express',
  delire: 'sujet libre, absurde, drôle et totalement décalé',
  gribouillis: 'dessin créatif simple à partir d’une tache, d’un chiffre, d’une lettre ou d’une forme ultra simple',
  detournement: 'détournement ou mashup décalé (héros, célébrités adaptées à l’âge, objets du quotidien, manga/BD)',
  bd: 'mini-BD en 2 ou 3 cases, fausse affiche de film, carte à collectionner ou scène Avant/Après',
};

function normalizeAges(raw: unknown): number[] {
  if (!Array.isArray(raw)) return [10, 13];
  const valid = raw
    .map((n) => Number(n))
    .filter((n) => Number.isFinite(n) && n >= 5 && n <= 99)
    .map((n) => Math.round(n))
    .slice(0, 8);
  return valid.length > 0 ? valid : [10, 13];
}

function normalizeMode(raw: unknown): ServerCarnageMode {
  if (typeof raw === 'string' && VALID_MODES.has(raw as ServerCarnageMode)) {
    return raw as ServerCarnageMode;
  }
  return 'all';
}

function computeTiers(minAge: number, maxAge: number): ('6-9' | '10-12' | '13-15' | '16+')[] {
  const tiers: ('6-9' | '10-12' | '13-15' | '16+')[] = [];
  if (minAge <= 9) tiers.push('6-9');
  if (minAge <= 12 && maxAge >= 10) tiers.push('10-12');
  if (minAge <= 15 && maxAge >= 13) tiers.push('13-15');
  if (maxAge >= 16) tiers.push('16+');
  return tiers.length > 0 ? tiers : ['10-12', '13-15'];
}

export async function generateAiIdeasWithGemini(
  input: AiIdeaRequestInput
): Promise<GeneratedPromptPayload[]> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw Object.assign(
      new Error(
        'Clé API Gemini absente côté serveur (variable GEMINI_API_KEY non configurée).'
      ),
      { statusCode: 503 }
    );
  }

  const ages = normalizeAges(input.ages);
  const youngest = Math.min(...ages);
  const oldest = Math.max(...ages);
  const mode = normalizeMode(input.mode);
  const isComic3 = input.kind === 'comic3';
  const themeHint =
    typeof input.themeHint === 'string' ? input.themeHint.trim().slice(0, 120) : '';
  const countRaw = Number(input.count);
  const count = Number.isFinite(countRaw) ? Math.min(3, Math.max(1, Math.round(countRaw))) : 3;

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const keywordInstruction = `Ajoute aussi un champ "keywords" contenant 2 à 4 éléments/mots-clés courts et réutilisables tirés de cette idée (ex. un personnage, un animal, une tendance, un objet ou un lieu), chacun classé dans une des catégories exactes : ${VALID_WORD_CATEGORIES.join(', ')}. Pour tout mot-clé de la catégorie "jeux_video", mets TOUJOURS le nom du jeu entre parenthèses (ex. "Creeper (Minecraft)", "Link (Zelda)").`;

  const userPrompt = isComic3
    ? [
        `Génère exactement ${count} scénarios de mini-BD en 3 cases à dessiner en famille, en français.`,
        `Âges des participants : ${ages.join(' ans, ')} ans (100 % adapté aux enfants/ados, très drôle, visuel et facile à dessiner vite).`,
        themeHint
          ? `Thème demandé par la famille : « ${themeHint} ». Intègre ce thème dans chaque mini-BD !`
          : `Varie les univers : animaux malicieux, manga/jeux vidéo, tendances YouTube/memes, célébrités connues des enfants/ados, vie quotidienne absurde.`,
        `Chaque mini-BD doit avoir : title (titre court), spark (résumé 1 phrase), carnageTip (astuce dessin 1 phrase), case1 (situation de départ commençant par « Case 1 : »), case2 (rebondissement/catastrophe commençant par « Case 2 : »), case3 (chute drôle commençant par « Case 3 : »).`,
        keywordInstruction,
      ].join('\n')
    : [
        `Génère exactement ${count} idées originales de concours de dessin en famille, en français.`,
        `Âges des participants : ${ages.join(' ans, ')} ans (doit plaire à ${youngest} ans comme à ${oldest} ans, 100 % adapté aux enfants/ados, fun et bienveillant).`,
        `Ambiance souhaitée : ${MODE_DESCRIPTIONS[mode]}.`,
        themeHint
          ? `Thème ou envie demandée par la famille : « ${themeHint} ». Intègre ce thème de façon créative et drôle !`
          : `Surprends-les avec des idées très visuelles, faciles à imaginer vite, mêlant humour, tendances YouTube/memes, pop-culture (manga, BD, jeux vidéo, célébrités connues des enfants/ados) ou animaux décalés.`,
        `Chaque idée doit avoir : un titre percutant (1 phrase courte), une étincelle visuelle (spark, 1 phrase avec des détails amusants à dessiner), un conseil esprit libre « zéro gomme » (carnageTip, 1 phrase courte) et le mode exact parmi delire, gribouillis, detournement ou bd.`,
        keywordInstruction,
      ].join('\n');

  const keywordsSchema = {
    type: 'array',
    items: {
      type: 'object',
      properties: {
        word: { type: 'string' },
        category: {
          type: 'string',
          enum: VALID_WORD_CATEGORIES,
        },
      },
      required: ['word', 'category'],
    },
  };

  const itemSchema = isComic3
    ? {
        type: 'object',
        properties: {
          title: { type: 'string' },
          spark: { type: 'string' },
          carnageTip: { type: 'string' },
          case1: { type: 'string' },
          case2: { type: 'string' },
          case3: { type: 'string' },
          keywords: keywordsSchema,
        },
        required: ['title', 'spark', 'carnageTip', 'case1', 'case2', 'case3', 'keywords'],
      }
    : {
        type: 'object',
        properties: {
          title: { type: 'string' },
          spark: { type: 'string' },
          carnageTip: { type: 'string' },
          mode: {
            type: 'string',
            enum: ['delire', 'gribouillis', 'detournement', 'bd'],
          },
          keywords: keywordsSchema,
        },
        required: ['title', 'spark', 'carnageTip', 'mode', 'keywords'],
      };

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: userPrompt,
    system_instruction:
      'Tu es l’animateur créatif d’Atelier Carnage, un jeu de concours de dessin familial inspiré de l’esprit libre, joueur et décomplexé de Ty Carnage. Réponds uniquement en français naturel, dynamique et 100 % adapté à des enfants et adolescents.',
    generation_config: {
      thinking_level: 'low',
    },
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          ideas: {
            type: 'array',
            items: itemSchema,
          },
        },
        required: ['ideas'],
      },
    },
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw Object.assign(new Error('Gemini n’a renvoyé aucune idée. Réessayez.'), {
      statusCode: 502,
    });
  }

  let parsed: {
    ideas?: {
      title?: string;
      spark?: string;
      carnageTip?: string;
      mode?: string;
      case1?: string;
      case2?: string;
      case3?: string;
      keywords?: { word?: string; category?: string }[];
    }[];
  };
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw Object.assign(new Error('Réponse IA illisible. Réessayez dans un instant.'), {
      statusCode: 502,
    });
  }

  const ideas = Array.isArray(parsed.ideas) ? parsed.ideas : [];
  if (ideas.length === 0) {
    throw Object.assign(new Error('Aucune idée générée par Gemini. Réessayez.'), {
      statusCode: 502,
    });
  }

  const stamp = Date.now();
  const tiers = computeTiers(youngest, oldest);

  return ideas.slice(0, count).map((item, idx) => {
    const resolvedMode: Exclude<ServerCarnageMode, 'all'> = isComic3
      ? 'bd'
      : item.mode === 'delire' ||
          item.mode === 'gribouillis' ||
          item.mode === 'detournement' ||
          item.mode === 'bd'
        ? item.mode
        : mode === 'all'
          ? 'delire'
          : mode;

    const rawKeywords = Array.isArray(item.keywords) ? item.keywords : [];
    const suggestedWords: SuggestedWordPayload[] = [];
    for (const kw of rawKeywords.slice(0, 5)) {
      const cleanWord = typeof kw?.word === 'string' ? kw.word.trim().slice(0, 50) : '';
      const cat = typeof kw?.category === 'string' ? kw.category.trim() : '';
      if (cleanWord.length >= 2 && VALID_WORD_CATEGORY_SET.has(cat)) {
        suggestedWords.push({
          word: cleanWord.charAt(0).toUpperCase() + cleanWord.slice(1),
          category: cat as ServerWordCategory,
        });
      }
    }

    const base: GeneratedPromptPayload = {
      id: `gemini-${isComic3 ? 'bd-' : ''}${stamp}-${idx}`,
      title: String(item.title || 'Idée surprise Gemini').trim(),
      spark: String(item.spark || 'Invente la scène la plus expressive possible !').trim(),
      carnageTip: String(
        item.carnageTip || 'Zéro gomme : fonce sur le premier trait et exagère les expressions.'
      ).trim(),
      mode: resolvedMode,
      minAge: youngest,
      maxAge: oldest,
      tiers,
      isMashup: true,
      isAiGenerated: true,
      suggestedWords,
    };

    if (isComic3 && item.case1 && item.case2 && item.case3) {
      base.comicPanels = [
        String(item.case1).trim(),
        String(item.case2).trim(),
        String(item.case3).trim(),
      ];
    }

    return base;
  });
}

export interface WordEntryInput {
  word?: unknown;
  categoryLabel?: unknown;
}

export interface DrawingTipsRequestInput {
  words?: unknown;
  wordEntries?: unknown;
  subjectTitle?: unknown;
  ages?: unknown;
  artistName?: unknown;
  themeLabel?: unknown;
  graphicStyleTitle?: unknown;
  challengeTitles?: unknown;
}

export interface DrawingTipsPayload {
  sceneIdea: string;
  steps: [string, string, string];
  funnyDetails: string[];
  carnageBoost: string;
}

function normalizeWordEntries(
  rawEntries: unknown,
  rawWords: unknown
): { word: string; categoryLabel?: string }[] {
  if (Array.isArray(rawEntries)) {
    const fromEntries: { word: string; categoryLabel?: string }[] = [];
    for (const entry of rawEntries) {
      if (!entry || typeof entry !== 'object') continue;
      const obj = entry as WordEntryInput;
      const word = typeof obj.word === 'string' ? obj.word.trim().slice(0, 60) : '';
      if (!word) continue;
      const categoryLabel =
        typeof obj.categoryLabel === 'string' && obj.categoryLabel.trim().length > 0
          ? obj.categoryLabel.trim().slice(0, 60)
          : undefined;
      fromEntries.push(categoryLabel ? { word, categoryLabel } : { word });
      if (fromEntries.length >= 6) break;
    }
    if (fromEntries.length > 0) return fromEntries;
  }

  if (!Array.isArray(rawWords)) return [];
  const fallback: { word: string; categoryLabel?: string }[] = [];
  for (const w of rawWords) {
    const word = typeof w === 'string' ? w.trim().slice(0, 60) : '';
    if (!word) continue;
    fallback.push({ word });
    if (fallback.length >= 6) break;
  }
  return fallback;
}

function formatWordEntryForPrompt(entry: { word: string; categoryLabel?: string }): string {
  return entry.categoryLabel ? `« ${entry.word} » (catégorie : ${entry.categoryLabel})` : `« ${entry.word} »`;
}

export async function generateDrawingTipsWithGemini(
  input: DrawingTipsRequestInput
): Promise<DrawingTipsPayload> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw Object.assign(
      new Error(
        'Clé API Gemini absente côté serveur (variable GEMINI_API_KEY non configurée).'
      ),
      { statusCode: 503 }
    );
  }

  const ages = normalizeAges(input.ages);
  const youngest = Math.min(...ages);
  const oldest = Math.max(...ages);

  const wordEntries = normalizeWordEntries(input.wordEntries, input.words);

  const cleanTitle =
    typeof input.subjectTitle === 'string' ? input.subjectTitle.trim().slice(0, 180) : '';

  const artistName =
    typeof input.artistName === 'string' ? input.artistName.trim().slice(0, 40) : '';

  const themeLabel =
    typeof input.themeLabel === 'string' ? input.themeLabel.trim().slice(0, 80) : '';

  const graphicStyleTitle =
    typeof input.graphicStyleTitle === 'string' ? input.graphicStyleTitle.trim().slice(0, 80) : '';

  const challengeTitles = Array.isArray(input.challengeTitles)
    ? input.challengeTitles
        .map((c) => (typeof c === 'string' ? c.trim().slice(0, 90) : ''))
        .filter((c) => c.length > 0)
        .slice(0, 6)
    : [];

  if (wordEntries.length === 0 && !cleanTitle) {
    throw Object.assign(new Error('Aucun mot ou sujet fourni pour les conseils dessin.'), {
      statusCode: 400,
    });
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const hasCategories = wordEntries.some((e) => Boolean(e.categoryLabel));
  const subjectDesc =
    wordEntries.length > 0 && cleanTitle
      ? `Sujet choisi : « ${cleanTitle} »\nMots utilisés avec leurs catégories exactes : ${wordEntries.map(formatWordEntryForPrompt).join(' + ')}`
      : wordEntries.length > 0
        ? `Mots tirés à combiner dans un seul dessin : ${wordEntries.map(formatWordEntryForPrompt).join(' + ')}`
        : `Sujet de dessin choisi : « ${cleanTitle} »`;

  const disambiguationRule = hasCategories
    ? `RÈGLE ESSENTIELLE DE SENS : respecte impérativement le sens correspondant à la catégorie indiquée entre parenthèses pour chaque mot (par exemple « Avocat » dans Personnages & Métiers = l’avocat au tribunal en robe noire, PAS le fruit/légume ; « Souris » dans Maison / Objets = la souris d’ordinateur, PAS l’animal), sauf si tu glisses en bonus un petit jeu de mots visuel assumé en plus du vrai sens.`
    : '';

  const contextLines = [
    themeLabel ? `Thème / ambiance choisie : ${themeLabel}.` : '',
    graphicStyleTitle ? `Style graphique choisi : ${graphicStyleTitle}.` : '',
    challengeTitles.length > 0
      ? `Défi(s) à respecter dans le dessin : ${challengeTitles.join(' ; ')}. Donne au moins une astuce pratique pour réussir ce(s) défi(s) sans bloquer !`
      : '',
  ].filter(Boolean);

  const userPrompt = [
    artistName
      ? `Le dessinateur (${artistName}, ${ages.join(' / ')} ans) demande un coup de pouce concret pour démarrer son dessin.`
      : `Un dessinateur (${youngest === oldest ? `${youngest} ans` : `${youngest} à ${oldest} ans`}) demande un coup de pouce concret pour démarrer son dessin.`,
    subjectDesc,
    ...contextLines,
    disambiguationRule,
    `Propose en français simple, vivant et encourageant :`,
    `- sceneIdea : 1 idée de mise en scène drôle, cohérente et très visuelle pour relier tous les éléments sur la feuille (1 à 2 phrases courtes).`,
    `- step1 : Étape 1 très simple pour démarrer (quelles formes basiques tracer au centre de la feuille).`,
    `- step2 : Étape 2 pour ajouter l’action, les autres mots et des expressions exagérées.`,
    `- step3 : Étape 3 pour le décor, le mouvement (traits de vitesse, onomatopées, bulle BD) ou les couleurs.`,
    `- funnyDetails : 3 petits détails rigolos ou clins d’œil faciles à ajouter au choix (courts, 1 petite phrase chacun).`,
    `- carnageBoost : 1 conseil décomplexé « zéro gomme » pour oser et s’amuser même si le trait part de travers.`,
  ]
    .filter(Boolean)
    .join('\n');

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: userPrompt,
    system_instruction:
      'Tu es un coach de dessin bienveillant, fun et créatif pour enfants et ados (esprit Atelier Carnage / zéro pression). Tu respectes toujours le sens exact lié à la catégorie de chaque mot (ne confonds jamais un métier avec un aliment ou un objet homonyme, sauf clin d’œil humoristique explicite). Tu donnes des pistes concrètes, visuelles et faciles à dessiner au crayon ou feutre, jamais trop longues ni scolaires. Réponds uniquement en français.',
    generation_config: {
      thinking_level: 'minimal',
    },
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          sceneIdea: { type: 'string' },
          step1: { type: 'string' },
          step2: { type: 'string' },
          step3: { type: 'string' },
          funnyDetails: {
            type: 'array',
            items: { type: 'string' },
          },
          carnageBoost: { type: 'string' },
        },
        required: ['sceneIdea', 'step1', 'step2', 'step3', 'funnyDetails', 'carnageBoost'],
      },
    },
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw Object.assign(new Error('Gemini n’a renvoyé aucun conseil. Réessayez.'), {
      statusCode: 502,
    });
  }

  let parsed: {
    sceneIdea?: string;
    step1?: string;
    step2?: string;
    step3?: string;
    funnyDetails?: string[];
    carnageBoost?: string;
  };
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw Object.assign(new Error('Réponse IA illisible. Réessayez dans un instant.'), {
      statusCode: 502,
    });
  }

  const funnyDetails = Array.isArray(parsed.funnyDetails)
    ? parsed.funnyDetails
        .map((d) => String(d ?? '').trim())
        .filter((d) => d.length > 0)
        .slice(0, 4)
    : [];

  return {
    sceneIdea: String(
      parsed.sceneIdea ||
        'Place le personnage principal au milieu et fais-lui vivre une scène super mouvementée !'
    ).trim(),
    steps: [
      String(
        parsed.step1 ||
          'Commence par de grands ronds et carrés simples pour placer la silhouette au centre.'
      ).trim(),
      String(
        parsed.step2 ||
          'Ajoute les autres éléments autour avec de grands yeux expressifs et du mouvement.'
      ).trim(),
      String(
        parsed.step3 ||
          'Termine avec un petit décor, des traits de vitesse et une bulle rigolote !'
      ).trim(),
    ],
    funnyDetails:
      funnyDetails.length > 0
        ? funnyDetails
        : [
            'Ajoute une petite bulle « OUPS ! » ou « AÏE ! ».',
            'Exagère la taille des yeux ou des sourcils pour rendre l’expression hilarante.',
            'Glisse un petit animal spectateur choqué dans un coin.',
          ],
    carnageBoost: String(
      parsed.carnageBoost ||
        'Un trait raté ? Transforme-le en éclair, en nuage de fumée ou en moustache !'
    ).trim(),
  };
}

export type ServerChallengeCategory = 'geste' | 'matiere' | 'secret' | 'style';
export type ServerChallengeIntensity = 'cool' | 'pimente' | 'carnage';

export interface AiChallengesRequestInput {
  ages?: unknown;
  category?: unknown;
  intensity?: unknown;
  themeHint?: unknown;
  count?: unknown;
  existingTitles?: unknown;
}

export interface GeneratedChallengePayload {
  id: string;
  title: string;
  detail: string;
  category: ServerChallengeCategory;
  intensity: ServerChallengeIntensity;
  minAge: number;
  maxAge: number;
  tiers: ('6-9' | '10-12' | '13-15' | '16+')[];
}

const VALID_CHALLENGE_CATEGORIES: ServerChallengeCategory[] = [
  'geste',
  'matiere',
  'secret',
  'style',
];
const VALID_CHALLENGE_CATEGORY_SET = new Set<string>(VALID_CHALLENGE_CATEGORIES);

const VALID_CHALLENGE_INTENSITIES: ServerChallengeIntensity[] = ['cool', 'pimente', 'carnage'];
const VALID_CHALLENGE_INTENSITY_SET = new Set<string>(VALID_CHALLENGE_INTENSITIES);

const CHALLENGE_CATEGORY_HINTS: Record<ServerChallengeCategory, string> = {
  geste: 'contrainte de geste ou de main (main faible, sans lever le stylo, trait continu, yeux fermés, etc.)',
  matiere: 'contrainte de couleur, d’outil ou de matière (2 couleurs max, pointillisme, hachures, stylo bille, etc.)',
  secret: 'élément caché, clin d’œil secret ou détail rigolo à glisser dans le dessin',
  style: 'style graphique ou cadrage (manga, pixel art, gros plan, silhouette, BD muette, etc.)',
};

export async function generateAiChallengesWithGemini(
  input: AiChallengesRequestInput
): Promise<GeneratedChallengePayload[]> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw Object.assign(
      new Error(
        'Clé API Gemini absente côté serveur (variable GEMINI_API_KEY non configurée).'
      ),
      { statusCode: 503 }
    );
  }

  const ages = normalizeAges(input.ages);
  const youngest = Math.min(...ages);
  const oldest = Math.max(...ages);

  const requestedCategory =
    typeof input.category === 'string' && VALID_CHALLENGE_CATEGORY_SET.has(input.category)
      ? (input.category as ServerChallengeCategory)
      : 'all';

  const requestedIntensity =
    typeof input.intensity === 'string' && VALID_CHALLENGE_INTENSITY_SET.has(input.intensity)
      ? (input.intensity as ServerChallengeIntensity)
      : 'all';

  const themeHint =
    typeof input.themeHint === 'string' ? input.themeHint.trim().slice(0, 120) : '';

  const countRaw = Number(input.count);
  const count = Number.isFinite(countRaw) ? Math.min(6, Math.max(1, Math.round(countRaw))) : 4;

  const existingTitles = Array.isArray(input.existingTitles)
    ? input.existingTitles
        .map((t) => (typeof t === 'string' ? t.trim().slice(0, 80) : ''))
        .filter((t) => t.length > 0)
        .slice(0, 45)
    : [];

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const userPrompt = [
    `Invente exactement ${count} nouveaux défis / contraintes de dessin rigolos et créatifs pour un concours de dessin familial sur papier (Atelier Carnage), en français.`,
    `Âges des joueurs : ${ages.join(' ans, ')} ans (adaptés dès ${Math.max(6, Math.min(10, youngest))} ans jusqu’aux adultes, 100 % faisables avec du papier et des crayons/feutres normaux).`,
    requestedCategory === 'all'
      ? `Varie les 4 catégories : geste (${CHALLENGE_CATEGORY_HINTS.geste}), matiere (${CHALLENGE_CATEGORY_HINTS.matiere}), secret (${CHALLENGE_CATEGORY_HINTS.secret}), style (${CHALLENGE_CATEGORY_HINTS.style}).`
      : `Tous les défis doivent appartenir à la catégorie « ${requestedCategory} » : ${CHALLENGE_CATEGORY_HINTS[requestedCategory]}.`,
    requestedIntensity === 'all'
      ? `Varie les intensités entre cool (facile et fun), pimente (malin et drôle) et carnage (fou rire garanti).`
      : `Tous les défis doivent avoir l’intensité « ${requestedIntensity} ».`,
    themeHint ? `Envie ou thème demandé par la famille : « ${themeHint} ».` : '',
    existingTitles.length > 0
      ? `Ne répète PAS ces titres déjà présents dans la base : ${existingTitles.join(', ')}.`
      : '',
    `Pour chaque défi, renvoie :`,
    `- title : titre court et percutant (3 à 6 mots max).`,
    `- detail : consigne concrète, claire et amusante (1 à 2 phrases courtes).`,
    `- category : geste, matiere, secret ou style.`,
    `- intensity : cool, pimente ou carnage.`,
    `- minAge : âge minimum recommandé entre 6 et 13.`,
  ]
    .filter(Boolean)
    .join('\n');

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: userPrompt,
    system_instruction:
      'Tu es l’animateur créatif d’Atelier Carnage. Tu crées des défis de dessin drôles, originaux, immédiatement compréhensibles et jouables sur papier par des enfants et leurs parents. Réponds uniquement en français.',
    generation_config: {
      thinking_level: 'minimal',
    },
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          challenges: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                detail: { type: 'string' },
                category: {
                  type: 'string',
                  enum: VALID_CHALLENGE_CATEGORIES,
                },
                intensity: {
                  type: 'string',
                  enum: VALID_CHALLENGE_INTENSITIES,
                },
                minAge: { type: 'integer' },
              },
              required: ['title', 'detail', 'category', 'intensity', 'minAge'],
            },
          },
        },
        required: ['challenges'],
      },
    },
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw Object.assign(new Error('Gemini n’a renvoyé aucun défi. Réessayez.'), {
      statusCode: 502,
    });
  }

  let parsed: {
    challenges?: {
      title?: string;
      detail?: string;
      category?: string;
      intensity?: string;
      minAge?: number;
    }[];
  };
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw Object.assign(new Error('Réponse IA illisible. Réessayez dans un instant.'), {
      statusCode: 502,
    });
  }

  const list = Array.isArray(parsed.challenges) ? parsed.challenges : [];
  if (list.length === 0) {
    throw Object.assign(new Error('Aucun défi généré par Gemini. Réessayez.'), {
      statusCode: 502,
    });
  }

  const stamp = Date.now();
  return list.slice(0, count).map((item, idx) => {
    const resolvedCategory: ServerChallengeCategory =
      requestedCategory !== 'all'
        ? requestedCategory
        : typeof item.category === 'string' && VALID_CHALLENGE_CATEGORY_SET.has(item.category)
          ? (item.category as ServerChallengeCategory)
          : 'secret';

    const resolvedIntensity: ServerChallengeIntensity =
      requestedIntensity !== 'all'
        ? requestedIntensity
        : typeof item.intensity === 'string' && VALID_CHALLENGE_INTENSITY_SET.has(item.intensity)
          ? (item.intensity as ServerChallengeIntensity)
          : 'pimente';

    const rawMinAge = Number(item.minAge);
    const minAge = Number.isFinite(rawMinAge)
      ? Math.min(13, Math.max(6, Math.round(rawMinAge)))
      : Math.min(10, Math.max(6, youngest));
    const maxAge = Math.max(99, oldest);

    return {
      id: `ai-challenge-${stamp}-${idx}`,
      title: String(item.title || 'Défi surprise Gemini').trim().slice(0, 80),
      detail: String(
        item.detail || 'Ajoute un détail complètement inattendu dans un coin du dessin !'
      )
        .trim()
        .slice(0, 260),
      category: resolvedCategory,
      intensity: resolvedIntensity,
      minAge,
      maxAge,
      tiers: computeTiers(minAge, maxAge),
    };
  });
}

export interface AiMashupRequestInput {
  words?: unknown;
  wordEntries?: unknown;
  existingTitle?: unknown;
  existingSpark?: unknown;
  improveHint?: unknown;
  ages?: unknown;
  count?: unknown;
}

export async function generateMashupScenariosWithGemini(
  input: AiMashupRequestInput
): Promise<GeneratedPromptPayload[]> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw Object.assign(
      new Error(
        'Clé API Gemini absente côté serveur (variable GEMINI_API_KEY non configurée).'
      ),
      { statusCode: 503 }
    );
  }

  const ages = normalizeAges(input.ages);
  const youngest = Math.min(...ages);
  const oldest = Math.max(...ages);
  const wordEntries = normalizeWordEntries(input.wordEntries, input.words);
  const existingTitle =
    typeof input.existingTitle === 'string' ? input.existingTitle.trim().slice(0, 180) : '';
  const existingSpark =
    typeof input.existingSpark === 'string' ? input.existingSpark.trim().slice(0, 320) : '';
  const improveHint =
    typeof input.improveHint === 'string' ? input.improveHint.trim().slice(0, 140) : '';
  const countRaw = Number(input.count);
  const count = Number.isFinite(countRaw) ? Math.min(3, Math.max(1, Math.round(countRaw))) : 3;

  if (wordEntries.length === 0 && !existingTitle) {
    throw Object.assign(new Error('Aucun mot ni mashup fourni pour créer ou améliorer les scénarios.'), {
      statusCode: 400,
    });
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const hasCategories = wordEntries.some((e) => Boolean(e.categoryLabel));
  const formattedWords = wordEntries.map(formatWordEntryForPrompt).join(' + ');

  const userPrompt = [
    existingTitle
      ? `Améliore et transforme ce mashup de dessin en exactement ${count} versions encore plus drôles, cohérentes, crédibles et visuelles à raconter sur une feuille !`
      : `Transforme ces mots en exactement ${count} scénarios de dessin en famille, chacun racontant une VRAIE histoire crédible, cohérente, drôle et très visuelle à dessiner.`,
    existingTitle ? `Mashup de départ : « ${existingTitle} »${existingSpark ? ` (${existingSpark})` : ''}.` : '',
    formattedWords ? `Mots imposés à réunir dans CHAQUE scénario : ${formattedWords}.` : '',
    improveHint
      ? `Envie / direction demandée pour améliorer le mashup : « ${improveHint} ». Applique clairement cette touche dans les propositions !`
      : '',
    `Âges des dessinateurs : ${ages.join(' ans, ')} ans (100 % adapté aux enfants, ados et parents).`,
    hasCategories
      ? `RÈGLE ESSENTIELLE DE SENS : respecte impérativement le sens de la catégorie entre parenthèses pour chaque mot (ex. « Avocat » dans Personnages & Métiers = l’avocat en robe au tribunal, PAS le fruit/légume, sauf si c’est un jeu de mots assumé en bonus).`
      : '',
    `Ne fais PAS un collage absurde sans logique : trouve une vraie raison narrative crédible (situation du quotidien, mission, enquête, aventure, accident drôle, couverture de BD ou affiche de film) qui explique POURQUOI tous ces éléments se retrouvent ensemble dans la même scène !`,
    `Varie les angles :`,
    `- Scénario 1 : une scène d’action ou de vie quotidienne drôle et super vivante (mode delire ou detournement).`,
    `- Scénario 2 : une aventure, mission secrète ou rencontre pleine de caractère (mode detournement).`,
    `- Scénario 3 : une scène façon affiche de film, une de journal ou couverture de BD (mode bd).`,
    `Pour chaque scénario, renvoie :`,
    `- title : titre percutant qui résume l’histoire en 1 phrase courte.`,
    `- spark : la mini-histoire et la mise en scène concrète à dessiner (2 phrases courtes et très visuelles reliant TOUS les éléments de façon logique).`,
    `- carnageTip : 1 astuce dessin amusante « zéro gomme » pour donner vie à la scène.`,
    `- mode : delire, detournement ou bd.`,
    `- tips : des conseils de dessin concrets et motivants pour réussir ce scénario :`,
    `  * sceneIdea : idée de cadrage / mise en scène en 1 phrase simple.`,
    `  * steps : exactement 3 étapes progressives courtes (1: formes de base, 2: poses & expressions, 3: décor, bulles & détails).`,
    `  * funnyDetails : 2 ou 3 petits détails rigolos faciles à ajouter.`,
    `  * carnageBoost : 1 touche finale fun façon Atelier Carnage.`,
  ]
    .filter(Boolean)
    .join('\n');

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: userPrompt,
    system_instruction:
      'Tu es scénariste de bande dessinée familiale et coach de dessin pour Atelier Carnage. À partir de quelques mots imposés, tu inventes des histoires courtes, cohérentes, crédibles, drôles et faciles à mettre en scène en un seul dessin, accompagnées de conseils simples étape par étape. Tu respectes toujours le sens exact de la catégorie de chaque mot. Réponds uniquement en français.',
    generation_config: {
      thinking_level: 'minimal',
    },
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          scenarios: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                spark: { type: 'string' },
                carnageTip: { type: 'string' },
                mode: {
                  type: 'string',
                  enum: ['delire', 'detournement', 'bd'],
                },
                tips: {
                  type: 'object',
                  properties: {
                    sceneIdea: { type: 'string' },
                    steps: {
                      type: 'array',
                      items: { type: 'string' },
                    },
                    funnyDetails: {
                      type: 'array',
                      items: { type: 'string' },
                    },
                    carnageBoost: { type: 'string' },
                  },
                  required: ['sceneIdea', 'steps', 'funnyDetails', 'carnageBoost'],
                },
              },
              required: ['title', 'spark', 'carnageTip', 'mode', 'tips'],
            },
          },
        },
        required: ['scenarios'],
      },
    },
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw Object.assign(new Error('Gemini n’a renvoyé aucun scénario. Réessayez.'), {
      statusCode: 502,
    });
  }

  let parsed: {
    scenarios?: {
      title?: string;
      spark?: string;
      carnageTip?: string;
      mode?: string;
      tips?: {
        sceneIdea?: string;
        steps?: string[];
        funnyDetails?: string[];
        carnageBoost?: string;
      };
    }[];
  };
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw Object.assign(new Error('Réponse IA illisible. Réessayez dans un instant.'), {
      statusCode: 502,
    });
  }

  const list = Array.isArray(parsed.scenarios) ? parsed.scenarios : [];
  if (list.length === 0) {
    throw Object.assign(new Error('Aucun scénario généré par Gemini. Réessayez.'), {
      statusCode: 502,
    });
  }

  const stamp = Date.now();
  const tiers = computeTiers(youngest, oldest);
  const plainWords = wordEntries.map((e) => e.word);

  return list.slice(0, count).map((item, idx) => {
    const resolvedMode: Exclude<ServerCarnageMode, 'all'> =
      item.mode === 'delire' || item.mode === 'detournement' || item.mode === 'bd'
        ? item.mode
        : idx === 2
          ? 'bd'
          : 'detournement';

    const fallbackTitle = plainWords.length > 0 ? plainWords.join(' + ') : existingTitle || 'Mashup créatif';
    const fallbackSpark =
      plainWords.length > 0
        ? `Mets en scène ${plainWords.join(', ')} dans une histoire pleine d’action !`
        : existingSpark || `Imagine une scène super vivante autour de « ${fallbackTitle} » !`;
    const resolvedTitle = String(item.title || fallbackTitle).trim();
    const resolvedSpark = String(item.spark || fallbackSpark).trim();
    const resolvedCarnageTip = String(
      item.carnageTip || 'Exagère les expressions et ajoute une bulle rigolote pour raconter la scène.'
    ).trim();

    const rawSteps = Array.isArray(item.tips?.steps)
      ? item.tips.steps.map((s) => String(s ?? '').trim()).filter(Boolean)
      : [];
    const steps: [string, string, string] = [
      rawSteps[0] || `Trace les grandes formes simples du personnage et des éléments clés de « ${resolvedTitle} ».`,
      rawSteps[1] || 'Ajoute des poses bien dynamiques, de grands yeux expressifs et des lignes d’action.',
      rawSteps[2] || 'Complète le décor autour, ajoute une petite bulle ou une onomatopée puis repasse tes traits.',
    ];
    const rawFunny = Array.isArray(item.tips?.funnyDetails)
      ? item.tips.funnyDetails.map((s) => String(s ?? '').trim()).filter(Boolean).slice(0, 3)
      : [];
    const funnyDetails =
      rawFunny.length > 0
        ? rawFunny
        : ['Une mini-bulle de pensée décalée', 'Un petit témoin caché dans le décor'];

    const geminiTips: GeneratedGeminiTipsPayload = {
      sceneIdea: String(item.tips?.sceneIdea || resolvedSpark).trim(),
      steps,
      funnyDetails,
      carnageBoost: String(item.tips?.carnageBoost || resolvedCarnageTip).trim(),
    };

    return {
      id: `gemini-mashup-${stamp}-${idx}`,
      title: resolvedTitle,
      spark: resolvedSpark,
      carnageTip: resolvedCarnageTip,
      mode: resolvedMode,
      minAge: youngest,
      maxAge: oldest,
      tiers,
      isMashup: true,
      isAiGenerated: true,
      geminiTips,
    };
  });
}

export interface PhotoAwardInputItem {
  photoId?: unknown;
  artistName?: unknown;
  artistAge?: unknown;
  caption?: unknown;
  dataUrl?: unknown;
}

export interface AiPhotoAwardsRequestInput {
  subjectTitle?: unknown;
  graphicStyleTitle?: unknown;
  photos?: unknown;
}

export interface GeneratedPhotoAwardPayload {
  photoId: string;
  artistName: string;
  trophyTitle: string;
  compliment: string;
  spottedDetail: string;
}

function parseImageDataUrl(raw: string): { mimeType: string; base64Data: string } | null {
  const match = raw.match(/^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match) return null;
  const rawMime = match[1].toLowerCase();
  const mimeType = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
  const base64Data = match[2].replace(/\s+/g, '');
  if (base64Data.length < 32) return null;
  return { mimeType, base64Data };
}

export async function generatePhotoAwardsWithGemini(
  input: AiPhotoAwardsRequestInput
): Promise<GeneratedPhotoAwardPayload[]> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw Object.assign(
      new Error(
        'Clé API Gemini absente côté serveur (variable GEMINI_API_KEY non configurée).'
      ),
      { statusCode: 503 }
    );
  }

  const subjectTitle =
    typeof input.subjectTitle === 'string' && input.subjectTitle.trim()
      ? input.subjectTitle.trim().slice(0, 160)
      : 'Dessin libre en famille';

  const graphicStyleTitle =
    typeof input.graphicStyleTitle === 'string' && input.graphicStyleTitle.trim()
      ? input.graphicStyleTitle.trim().slice(0, 100)
      : '';

  const rawPhotos = Array.isArray(input.photos) ? (input.photos as PhotoAwardInputItem[]) : [];
  const validPhotos: {
    photoId: string;
    artistName: string;
    artistAge?: number;
    caption: string;
    mimeType: string;
    base64Data: string;
  }[] = [];

  for (let i = 0; i < rawPhotos.length && validPhotos.length < 6; i++) {
    const item = rawPhotos[i];
    if (!item || typeof item !== 'object') continue;
    const rawUrl = typeof item.dataUrl === 'string' ? item.dataUrl.trim() : '';
    const parsed = parseImageDataUrl(rawUrl);
    if (!parsed) continue;
    const photoId =
      typeof item.photoId === 'string' && item.photoId.trim()
        ? item.photoId.trim().slice(0, 80)
        : `photo-${i + 1}`;
    const artistName =
      typeof item.artistName === 'string' && item.artistName.trim()
        ? item.artistName.trim().slice(0, 60)
        : `Artiste ${i + 1}`;
    const ageNum = Number(item.artistAge);
    const artistAge =
      Number.isFinite(ageNum) && ageNum >= 3 && ageNum <= 110 ? Math.round(ageNum) : undefined;
    const caption =
      typeof item.caption === 'string' && item.caption.trim()
        ? item.caption.trim().slice(0, 100)
        : artistName;
    validPhotos.push({
      photoId,
      artistName,
      artistAge,
      caption,
      mimeType: parsed.mimeType,
      base64Data: parsed.base64Data,
    });
  }

  if (validPhotos.length === 0) {
    throw Object.assign(
      new Error(
        'Ajoutez au moins une photo de dessin valide pour recevoir les prix rigolos de Gemini.'
      ),
      { statusCode: 400 }
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const manifestLines = validPhotos.map((p, idx) => {
    const ageSuffix = p.artistAge ? ` (${p.artistAge} ans)` : '';
    return `Dessin n°${idx + 1} -> photoId: "${p.photoId}", artiste: "${p.artistName}"${ageSuffix}, légende: "${p.caption}"`;
  });

  const promptText = [
    `Tu es le jury officiel le plus enthousiaste, drôle et bienveillant d’Atelier Carnage (concours de dessin en famille).`,
    `Sujet de la manche : « ${subjectTitle} ».`,
    graphicStyleTitle ? `Style graphique choisi : « ${graphicStyleTitle} ».` : '',
    `Voici les ${validPhotos.length} dessin(s) dans l’ordre exact des images jointes :`,
    ...manifestLines,
    ``,
    `RÈGLES D’OR :`,
    `- Décerne EXACTEMENT 1 prix rigolo unique, original et positif à CHAQUE dessin (il n’y a JAMAIS de perdant ni de classement !).`,
    `- Regarde VRAIMENT chaque image : repère un détail précis et amusant réellement visible sur le dessin (expression, accessoire, couleur, trait, mise en scène, détail rigolo) et cite-le.`,
    `- Invente des intitulés de trophées hilarants et variés (ex. « Prix du Regard le Plus Épique », « Médaille d’Or du Détail Qui Tue », « Trophée de la Pose Héroïque », « Prix Spécial du Trait Supersonique »…).`,
    `- Conserve EXACTEMENT le photoId et l’artistName correspondants pour chaque dessin.`,
    `- Réponds uniquement en français, avec chaleur, humour familial et enthousiasme.`,
  ]
    .filter(Boolean)
    .join('\n');

  const multimodalInput: Array<
    { type: 'image'; mime_type: string; data: string } | { type: 'text'; text: string }
  > = [
    ...validPhotos.map((p) => ({
      type: 'image' as const,
      mime_type: p.mimeType,
      data: p.base64Data,
    })),
    { type: 'text' as const, text: promptText },
  ];

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: multimodalInput,
    system_instruction:
      'Tu es un jury de dessin familial super drôle, chaleureux et observateur. Tu trouves toujours un vrai détail visuel rigolo sur chaque dessin et tu attribues un trophée unique, positif et mémorable à chaque participant, sans jamais critiquer ni désigner de perdant. Réponds uniquement en français.',
    generation_config: {
      thinking_level: 'minimal',
    },
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          awards: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                photoId: { type: 'string' },
                artistName: { type: 'string' },
                trophyTitle: { type: 'string' },
                spottedDetail: { type: 'string' },
                compliment: { type: 'string' },
              },
              required: ['photoId', 'artistName', 'trophyTitle', 'spottedDetail', 'compliment'],
            },
          },
        },
        required: ['awards'],
      },
    },
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw Object.assign(new Error('Gemini n’a renvoyé aucun prix rigolo. Réessayez.'), {
      statusCode: 502,
    });
  }

  let parsed: {
    awards?: {
      photoId?: string;
      artistName?: string;
      trophyTitle?: string;
      spottedDetail?: string;
      compliment?: string;
    }[];
  };
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw Object.assign(new Error('Réponse IA illisible. Réessayez dans un instant.'), {
      statusCode: 502,
    });
  }

  const rawAwards = Array.isArray(parsed.awards) ? parsed.awards : [];
  if (rawAwards.length === 0) {
    throw Object.assign(new Error('Aucun prix généré par Gemini. Réessayez.'), {
      statusCode: 502,
    });
  }

  return validPhotos.map((photo, idx) => {
    const matched =
      rawAwards.find((a) => a.photoId === photo.photoId) ?? rawAwards[idx] ?? rawAwards[0];
    return {
      photoId: photo.photoId,
      artistName: photo.artistName,
      trophyTitle: String(matched?.trophyTitle || 'Trophée Spécial Atelier Carnage')
        .trim()
        .slice(0, 90),
      spottedDetail: String(
        matched?.spottedDetail || 'Un coup de crayon plein d’énergie et d’imagination !'
      )
        .trim()
        .slice(0, 180),
      compliment: String(
        matched?.compliment || 'Bravo pour ce dessin bourré de personnalité qui met le sourire !'
      )
        .trim()
        .slice(0, 260),
    };
  });
}



