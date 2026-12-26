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

export interface DrawingTipsRequestInput {
  words?: unknown;
  subjectTitle?: unknown;
  ages?: unknown;
  artistName?: unknown;
}

export interface DrawingTipsPayload {
  sceneIdea: string;
  steps: [string, string, string];
  funnyDetails: string[];
  carnageBoost: string;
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

  const cleanWords = Array.isArray(input.words)
    ? input.words
        .map((w) => (typeof w === 'string' ? w.trim().slice(0, 60) : ''))
        .filter((w) => w.length > 0)
        .slice(0, 6)
    : [];

  const cleanTitle =
    typeof input.subjectTitle === 'string' ? input.subjectTitle.trim().slice(0, 160) : '';

  const artistName =
    typeof input.artistName === 'string' ? input.artistName.trim().slice(0, 40) : '';

  if (cleanWords.length === 0 && !cleanTitle) {
    throw Object.assign(new Error('Aucun mot ou sujet fourni pour les conseils dessin.'), {
      statusCode: 400,
    });
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const subjectDesc =
    cleanWords.length > 0
      ? `Mots tirés à combiner dans un seul dessin : ${cleanWords.join(' + ')}`
      : `Sujet de dessin choisi : « ${cleanTitle} »`;

  const userPrompt = [
    artistName
      ? `L’enfant (${artistName}, ${ages.join(' / ')} ans) demande un petit coup de pouce pour démarrer son dessin.`
      : `Un jeune dessinateur (${youngest === oldest ? `${youngest} ans` : `${youngest} à ${oldest} ans`}) demande un petit coup de pouce pour démarrer son dessin.`,
    subjectDesc,
    `Propose en français simple, vivant et encourageant :`,
    `- sceneIdea : 1 idée de mise en scène drôle et très visuelle pour relier tous les éléments sur la feuille (1 à 2 phrases courtes).`,
    `- step1 : Étape 1 très simple pour démarrer (quelles formes basiques tracer au centre de la feuille).`,
    `- step2 : Étape 2 pour ajouter l’action, les autres mots et des expressions exagérées.`,
    `- step3 : Étape 3 pour le décor, le mouvement (traits de vitesse, onomatopées, bulle BD) ou les couleurs.`,
    `- funnyDetails : 3 petits détails rigolos ou clins d’œil faciles à ajouter au choix (courts, 1 petite phrase chacun).`,
    `- carnageBoost : 1 conseil décomplexé « zéro gomme » pour oser et s’amuser même si le trait part de travers.`,
  ].join('\n');

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: userPrompt,
    system_instruction:
      'Tu es un coach de dessin bienveillant, fun et créatif pour enfants et ados (esprit Atelier Carnage / zéro pression). Tu donnes des pistes concrètes, visuelles et faciles à dessiner au crayon ou feutre, jamais trop longues ni scolaires. Réponds uniquement en français.',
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

