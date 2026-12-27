import {
  ActiveDraw,
  AgeTier,
  Artist,
  ArtistAssignment,
  ArtistColorKey,
  CarnageMode,
  ChallengeCard,
  ChallengeCategory,
  DrawingPrompt,
  GeneratorSettings,
  GraphicStyleCard,
  IntensityLevel,
  MidRoundEvent,
  WordBankCategory,
  WordCategory,
  WordEntryWithCategory,
} from '../types';

import heroDeskImg from '../assets/images/hero_carnage_desk_1798220984468.jpg';
import modeDelireImg from '../assets/images/mode_sujet_libre_1798220985595.jpg';
import modeGribouillisImg from '../assets/images/mode_gribouillis_1798220985465.jpg';
import modeBonusImg from '../assets/images/mode_carnage_bonus_1798220988556.jpg';
import hubPlayBattleImg from '../assets/images/hub_play_battle_1798277143480.jpg';
import hubSaveDrawingImg from '../assets/images/hub_save_drawing_1798277144853.jpg';
import gameRotatingSheetImg from '../assets/images/game_rotating_sheet_1798277145595.jpg';
import gameWordClashImg from '../assets/images/game_word_clash_1798277147375.jpg';
import gameComicStripImg from '../assets/images/game_comic_strip_1798277148103.jpg';
import hubFamilyGamesImg from '../assets/images/hub_family_games_1798279014692.jpg';
import hubFamilyMissionsImg from '../assets/images/hub_family_missions_1798367463119.jpg';
import hubMonBookImg from '../assets/images/hub_mon_book_1798368037981.jpg';
import {
  CATEGORY_COUNT,
  DUO_CATEGORY_PRESETS,
  findWordMatchesAcrossBank,
  getActiveWordBanksByCategory,
  getMergedCategoryWords,
  getMergedTotalWordCount,
  isUsingFirestoreWordCatalog,
  normalizeWordKey,
  setFirestoreWordCatalogOverride,
  TOTAL_WORD_COUNT,
  WORD_BANK_CATEGORY_KEYS,
  WORD_BANKS_BY_CATEGORY,
  WORD_CATEGORY_LABELS,
} from './wordBanks';
import { loadCustomChallenges, loadCustomPrompts, loadCustomWords } from '../utils/storage';
import {
  EXTRA_DRAWING_PROMPTS,
  EXTRA_MASHUP_ACTIONS,
  EXTRA_MASHUP_SUBJECTS,
  EXTRA_MASHUP_TWISTS,
} from './extraPrompts';
import { EXTRA_CHALLENGE_CARDS } from './extraChallenges';
import { SIMPLE_BONUS_CHALLENGES } from './simpleBonusChallenges';

export {
  CATEGORY_COUNT,
  DUO_CATEGORY_PRESETS,
  findWordMatchesAcrossBank,
  getActiveWordBanksByCategory,
  getMergedCategoryWords,
  getMergedTotalWordCount,
  isUsingFirestoreWordCatalog,
  normalizeWordKey,
  setFirestoreWordCatalogOverride,
  TOTAL_WORD_COUNT,
  WORD_BANK_CATEGORY_KEYS,
  WORD_BANKS_BY_CATEGORY,
  WORD_CATEGORY_LABELS,
};

export const STUDIO_ASSETS = {
  heroDesk: heroDeskImg,
  modeDelire: modeDelireImg,
  modeGribouillis: modeGribouillisImg,
  modeBonus: modeBonusImg,
  hubPlayBattle: hubPlayBattleImg,
  hubSaveDrawing: hubSaveDrawingImg,
  gameRotatingSheet: gameRotatingSheetImg,
  gameWordClash: gameWordClashImg,
  gameComicStrip: gameComicStripImg,
  hubFamilyGames: hubFamilyGamesImg,
  hubFamilyMissions: hubFamilyMissionsImg,
  hubMonBook: hubMonBookImg,
} as const;

export interface AgeTierMeta {
  tier: AgeTier;
  label: string;
  rangeLabel: string;
  summary: string;
  drawingFocus: string;
  challengeFocus: string;
}

export const AGE_TIERS: Record<AgeTier, AgeTierMeta> = {
  '6-9': {
    tier: '6-9',
    label: "P'tits Gribouilleurs",
    rangeLabel: '6–9 ans',
    summary: 'Sujets directs, rigolos et très visuels pour dessiner sans jamais bloquer.',
    drawingFocus: 'Animaux rigolos, monstres gentils, objets avec des yeux et des jambes.',
    challengeFocus: 'Contraintes simples, ludiques et très accessibles (couleurs, détails cachés).',
  },
  '10-12': {
    tier: '10-12',
    label: 'Explorateurs du Trait',
    rangeLabel: '10–12 ans',
    summary: 'Humour décalé, situations absurdes et gribouillages transformés façon carnet sauvage.',
    drawingFocus: 'Détournements malins, créatures expressives, mini-histoires loufoques.',
    challengeFocus: 'Défis de geste, zéro gomme, matières détournées et clins d’œil cachés.',
  },
  '13-15': {
    tier: '13-15',
    label: 'Ados Sans Limites',
    rangeLabel: '13–15 ans',
    summary: 'Second degré, character design audacieux, compositions dynamiques et contraintes corsées.',
    drawingFocus: 'Mashups improbables, parodies, angles de vue fous, créatures stylisées.',
    challengeFocus: 'Handicaps techniques fun, restrictions d’outils, narration en une image.',
  },
  '16+': {
    tier: '16+',
    label: 'Vétérans du Carnage',
    rangeLabel: '16 ans et +',
    summary: 'Parodies grinçantes, détournements graphiques et défis corsés pour les grands et les parents.',
    drawingFocus: 'Satire du quotidien, affiches impossibles, compositions narratives riches.',
    challengeFocus: 'Contraintes d’encrage, double lecture, retournements visuels audacieux.',
  },
};

export function getAgeTier(age: number): AgeTier {
  if (age <= 9) return '6-9';
  if (age <= 12) return '10-12';
  if (age <= 15) return '13-15';
  return '16+';
}

export function getAgeTierMeta(age: number): AgeTierMeta {
  return AGE_TIERS[getAgeTier(age)];
}

export const MODE_LABELS: Record<CarnageMode, { label: string; short: string; description: string }> = {
  all: {
    label: 'Carnage total',
    short: 'Tout mélangé',
    description: 'Mélange toutes les ambiances pour des tirages imprévisibles.',
  },
  delire: {
    label: 'Délire & Absurde',
    short: 'Délire',
    description: 'Canards en panique, animaux improbables et situations complètement folles.',
  },
  gribouillis: {
    label: 'Tache & Gribouillis',
    short: 'Gribouillis',
    description: 'L’esprit pur du carnet sauvage : partir d’un accident, d’un gribouillis ou d’une forme bizarre.',
  },
  detournement: {
    label: 'Détournement & Mashup',
    short: 'Détournement',
    description: 'Objets du quotidien vivants, fusions impossibles et super-héros ratés.',
  },
  bd: {
    label: 'BD & Affiche Express',
    short: 'BD Express',
    description: 'Une case de BD, une bulle culte ou une affiche de film qui n’existe pas.',
  },
};

export const INTENSITY_LABELS: Record<IntensityLevel, { label: string; description: string }> = {
  cool: {
    label: 'Cool',
    description: 'Contraintes douces pour s’échauffer en douceur.',
  },
  pimente: {
    label: 'Pimenté',
    description: 'Le parfait équilibre entre rigolade et vrai défi.',
  },
  carnage: {
    label: 'Pur Carnage',
    description: 'Geste fou, zéro gomme et règles totalement déjantées.',
  },
};

export const CATEGORY_LABELS: Record<ChallengeCategory, string> = {
  geste: 'Geste & Outil',
  matiere: 'Papier & Matière',
  secret: 'Détail caché',
  style: 'Style & Cadre',
};

export const ARTIST_COLOR_STYLES: Record<
  ArtistColorKey,
  { label: string; swatch: string; text: string; softBg: string; border: string }
> = {
  cobalt: {
    label: 'Bleu Posca',
    swatch: 'bg-blue-700',
    text: 'text-blue-700',
    softBg: 'bg-blue-50',
    border: 'border-blue-200',
  },
  crimson: {
    label: 'Rouge Marqueur',
    swatch: 'bg-red-600',
    text: 'text-red-600',
    softBg: 'bg-red-50',
    border: 'border-red-200',
  },
  amber: {
    label: 'Ocre Surligneur',
    swatch: 'bg-amber-600',
    text: 'text-amber-700',
    softBg: 'bg-amber-50',
    border: 'border-amber-200',
  },
  emerald: {
    label: 'Vert Encre',
    swatch: 'bg-emerald-700',
    text: 'text-emerald-700',
    softBg: 'bg-emerald-50',
    border: 'border-emerald-200',
  },
  violet: {
    label: 'Violet Feutre',
    swatch: 'bg-violet-700',
    text: 'text-violet-700',
    softBg: 'bg-violet-50',
    border: 'border-violet-200',
  },
  slate: {
    label: 'Noir Graphite',
    swatch: 'bg-zinc-800',
    text: 'text-zinc-800',
    softBg: 'bg-zinc-100',
    border: 'border-zinc-300',
  },
};

export const DRAWING_PROMPTS: DrawingPrompt[] = [
  // === DÉLIRE & ABSURDE ===
  {
    id: 'del-01',
    title: 'Un canard en panique totale qui vient de rater son bus',
    spark: 'Ses baskets sont trop grandes, son sac à dos s’ouvre et tout vole derrière lui.',
    carnageTip: 'Exagère ses yeux ronds et les gouttes de sueur : plus c’est dramatique, plus c’est drôle.',
    mode: 'delire',
    minAge: 6,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'del-02',
    title: 'Une réunion secrète de pigeons qui préparent un braquage de boulangerie',
    spark: 'Carte au mur, croissant entouré en rouge et chef pigeon avec des lunettes noires.',
    carnageTip: 'Donne à chaque pigeon une personnalité différente (le musclé, le stressé, le cerveau).',
    mode: 'delire',
    minAge: 9,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'del-03',
    title: 'Un monstre géant qui a une peur bleue d’une minuscule araignée',
    spark: 'Il grimpe sur un tabouret minuscule qui menace de craquer sous son poids.',
    carnageTip: 'Joue sur le contraste énorme entre la taille du monstre et la petite araignée tranquille.',
    mode: 'delire',
    minAge: 6,
    maxAge: 14,
    tiers: ['6-9', '10-12', '13-15'],
  },
  {
    id: 'del-04',
    title: 'Un chat persuadé d’être le président de la galaxie',
    spark: 'Cape improvisée avec un torchon, trône fait de cartons et sujets humains soumis.',
    carnageTip: 'Ajoute des petits détails ridicules autour de son trône (croquettes royales, pelote sceptre).',
    mode: 'delire',
    minAge: 8,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'del-05',
    title: 'Un T-Rex qui essaie désespérément de mettre un pull à col roulé',
    spark: 'Ses petits bras n’atteignent pas les manches et il commence à perdre patience.',
    carnageTip: 'Fais ressortir son expression agacée et les plis tordus du pull.',
    mode: 'delire',
    minAge: 6,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'del-06',
    title: 'Un ninja ultra sérieux qui vient de marcher sur une brique de Lego',
    spark: 'Saut acrobatique involontaire, shurikens qui volent partout et silence brisé.',
    carnageTip: 'Dessine des lignes de mouvement explosives pour montrer la douleur instantanée.',
    mode: 'delire',
    minAge: 9,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'del-07',
    title: 'Un poulpe serveur dans un restaurant 5 étoiles pendant le coup de feu',
    spark: 'Huit tentacules, huit assiettes en équilibre et un client très exigeant.',
    carnageTip: 'Mets au moins un plat qui part complètement en catastrophe dans un coin.',
    mode: 'delire',
    minAge: 7,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'del-08',
    title: 'Des extraterrestres qui découvrent pour la première fois un caddie de supermarché',
    spark: 'Ils l’étudient comme une technologie avancée et ne comprennent pas la roue qui bloque.',
    carnageTip: 'Ajoute des annotations façon carnet scientifique complètement fausses autour du caddie.',
    mode: 'delire',
    minAge: 10,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'del-09',
    title: 'Un chevalier en armure coincé dans un toboggan de parc aquatique',
    spark: 'File d’attente d’enfants impatients derrière lui et brassards gonflables par-dessus l’armure.',
    carnageTip: 'Amuse-toi avec les reflets de l’armure et les éclaboussures partout.',
    mode: 'delire',
    minAge: 8,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'del-10',
    title: 'Une compétition olympique de lancer de chaussettes sales',
    spark: 'Stade bondé, commentateurs choqués et traînée verte de parfum douteux dans le ciel.',
    carnageTip: 'Dessine les expressions dégoûtées des spectateurs au premier rang.',
    mode: 'delire',
    minAge: 9,
    maxAge: 16,
    tiers: ['10-12', '13-15'],
  },
  {
    id: 'del-11',
    title: 'Un fantôme qui essaie de faire peur mais qui a choisi un drap fleuri',
    spark: 'Il fait « BOUH ! » avec beaucoup d’énergie mais tout le monde le trouve trop mignon.',
    carnageTip: 'Lâche-toi sur les motifs ridicules du drap (fleurs, canards, cœurs ou rayures).',
    mode: 'delire',
    minAge: 6,
    maxAge: 15,
    tiers: ['6-9', '10-12', '13-15'],
  },
  {
    id: 'del-12',
    title: 'Un dragon qui a attrapé un gros rhume et éternue des guimauves grillées',
    spark: 'Mouchoir géant, écharpe tricotée et villageois qui attrapent les guimauves avec des bâtons.',
    carnageTip: 'Remplis l’air de fumée rigolote et de petites étincelles.',
    mode: 'delire',
    minAge: 6,
    maxAge: 13,
    tiers: ['6-9', '10-12'],
  },
  {
    id: 'del-13',
    title: 'Un samouraï qui affronte une guêpe en plein pique-nique',
    spark: 'Pose épique ultra stylée, sabre prêt… mais sueur froide face à un insecte minuscule.',
    carnageTip: 'Utilise un cadrage très dynamique comme dans un manga d’action.',
    mode: 'delire',
    minAge: 11,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'del-14',
    title: 'Le vrai visage de ce qui vit sous ton lit quand la lumière s’éteint',
    spark: 'En fait, ils tiennent un club de jeux de société avec toutes tes chaussettes perdues.',
    carnageTip: 'Dessine plein de petits objets disparus cachés dans leur repaire.',
    mode: 'delire',
    minAge: 9,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'del-15',
    title: 'Un sorcier qui a raté sa potion et s’est transformé la moitié du corps en brocoli',
    spark: 'Grimoire ouvert à l’envers, chaudron qui déborde et chat familier qui lève les yeux au ciel.',
    carnageTip: 'Fais des bulles de potion de toutes les tailles qui envahissent la page.',
    mode: 'delire',
    minAge: 8,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'del-16',
    title: 'Un robot ultra moderne en panne devant un escalier de trois marches',
    spark: 'Écran bleu d’erreur sur le visage, bras qui agitent un drapeau blanc.',
    carnageTip: 'Invente des messages d’erreur absurdes affichés sur son torse.',
    mode: 'delire',
    minAge: 11,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'del-17',
    title: 'Une grand-mère championne du monde de skateboard en plein salto',
    spark: 'Chignon qui tient bon, lunettes accrochées par une chaînette et foule en délire.',
    carnageTip: 'Incline l’horizon pour donner un vrai effet de vitesse et de hauteur.',
    mode: 'delire',
    minAge: 10,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'del-18',
    title: 'Un manchot qui part en vacances à la plage avec tout l’équipement de ski',
    spark: 'Bouée flamant rose, skis sur l’épaule, crème solaire sur le bec.',
    carnageTip: 'Mets un soleil qui rigole ou qui transpire dans le coin de la feuille.',
    mode: 'delire',
    minAge: 6,
    maxAge: 12,
    tiers: ['6-9', '10-12'],
  },

  // === TACHE & GRIBOUILLIS (ADN TY CARNAGE) ===
  {
    id: 'gri-01',
    title: 'Fais 3 gros gribouillis les yeux fermés, puis transforme-les en bande de monstres',
    spark: 'Ne corrige rien : chaque boucle bizarre devient une oreille, un nez énorme ou un chapeau.',
    carnageTip: 'Utilise l’Amorce Gribouillis ci-dessous si tu veux exactement la même base pour tous !',
    mode: 'gribouillis',
    minAge: 6,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
    hasSquiggleStarter: true,
  },
  {
    id: 'gri-02',
    title: 'Transforme une tache de couleur en créature qui sort du papier en hurlant',
    spark: 'Commence par gribouiller une grosse tache informe au feutre, puis donne-lui vie au stylo noir.',
    carnageTip: 'Ajoute des petits bras ridicules et des dents dans tous les sens.',
    mode: 'gribouillis',
    minAge: 6,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
    hasSquiggleStarter: true,
  },
  {
    id: 'gri-03',
    title: 'Remplis toute la feuille d’une foule serrée de têtes bizarres sans laisser de vide',
    spark: 'Chacune a une émotion différente : paniquée, fière, endormie, suspecte, amoureuse d’un fromage.',
    carnageTip: 'Ne réfléchis pas trop longtemps entre deux têtes : enchaîne vite, c’est le chaos qui rend le dessin génial !',
    mode: 'gribouillis',
    minAge: 8,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'gri-04',
    title: 'Trace une seule ligne folle qui traverse la page, puis construis tout un monde dessus',
    spark: 'La ligne peut devenir une montagne russe, un serpent géant, une route ou les cheveux d’un géant.',
    carnageTip: 'Regarde ta feuille en la tournant dans les 4 sens avant de décider ce que tu y vois.',
    mode: 'gribouillis',
    minAge: 7,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
    hasSquiggleStarter: true,
  },
  {
    id: 'gri-05',
    title: 'Le jeu de l’erreur volontaire : fais 5 traits ratés au hasard et sauve-les en chef-d’œuvre',
    spark: 'Plus tes 5 traits de départ sont moches et mal placés, plus le sauvetage sera légendaire.',
    carnageTip: 'Règle d’or du carnage : interdiction de gommer, chaque trait raté doit être assumé !',
    mode: 'gribouillis',
    minAge: 9,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
    hasSquiggleStarter: true,
  },
  {
    id: 'gri-06',
    title: 'Dessine un monstre-spaghetti fait uniquement de boucles, de spirales et de zigzags',
    spark: 'Il doit quand même avoir l’air extrêmement poli et tenir une tasse de thé.',
    carnageTip: 'Alterne des traits très épais et des traits tout fins pour créer du relief.',
    mode: 'gribouillis',
    minAge: 6,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
    hasSquiggleStarter: true,
  },
  {
    id: 'gri-07',
    title: 'Complète l’amorce mystère en la détournant de la façon la plus absurde possible',
    spark: 'Recopie la forme de l’Amorce au centre de ta feuille et surprends tout le monde.',
    carnageTip: 'Si tout le monde voit un nuage, fais-en un dinosaure coincé dans un grille-pain !',
    mode: 'gribouillis',
    minAge: 7,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
    hasSquiggleStarter: true,
  },
  {
    id: 'gri-08',
    title: 'L’invasion de mini-créatures qui grignotent les bords de ta feuille',
    spark: 'Fais comme si des dizaines de bestioles croquaient, poussaient et escaladaient le cadre du papier.',
    carnageTip: 'Laisse un petit personnage au milieu qui essaie de balayer tout ce bazar.',
    mode: 'gribouillis',
    minAge: 9,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'gri-09',
    title: 'Dessine ton humeur du jour sous la forme d’une créature chaotique',
    spark: 'Fatigué, survolté, affamé ou moqueur : exagère tout avec des éclairs, des nuages et des ressorts.',
    carnageTip: 'Ajoute des petits symboles graphiques autour (spirales, étoiles, points d’exclamation).',
    mode: 'gribouillis',
    minAge: 10,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'gri-10',
    title: 'Trois formes géométriques au hasard deviennent un véhicule de course délirant',
    spark: 'Un triangle, un rond géant et un rectangle tordu : assemble-les en bolide de l’impossible.',
    carnageTip: 'Ajoute un pilote beaucoup trop confiant et des pièces qui se détachent derrière.',
    mode: 'gribouillis',
    minAge: 6,
    maxAge: 15,
    tiers: ['6-9', '10-12', '13-15'],
    hasSquiggleStarter: true,
  },
  {
    id: 'gri-11',
    title: 'Un dessin qui déborde de son cadre : quelque chose s’échappe de la case',
    spark: 'Trace un rectangle au milieu de la feuille et fais exploser ton personnage en dehors.',
    carnageTip: 'Les lignes du cadre peuvent se tordre, se casser ou se faire mordre.',
    mode: 'gribouillis',
    minAge: 11,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'gri-12',
    title: 'Un portrait de famille de monstres faits à partir d’empreintes de doigts ou de taches',
    spark: 'Fais 4 formes rondes ou patatoïdes rapides, puis transforme chacune en membre d’une famille loufoque.',
    carnageTip: 'Écris leur prénom ridicule sous chaque monstre.',
    mode: 'gribouillis',
    minAge: 6,
    maxAge: 13,
    tiers: ['6-9', '10-12'],
    hasSquiggleStarter: true,
  },

  // === DÉTOURNEMENT & MASHUP ===
  {
    id: 'det-01',
    title: 'Un grille-pain qui fait une crise de nerfs parce que les tartines sautent trop haut',
    spark: 'Ajoute-lui des bras, des jambes ridicules et des tartines en parachute.',
    carnageTip: 'Les objets de cuisine sont encore plus drôles avec des sourcils très froncés.',
    mode: 'detournement',
    minAge: 7,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'det-02',
    title: 'Un super-héros avec le pouvoir le plus inutile de l’univers',
    spark: 'Exemples : faire tiédir la soupe, attirer les moustiques ou parler aux chaises en plastique.',
    carnageTip: 'Donne-lui quand même un costume ultra épique et un nom de héros ridicule.',
    mode: 'detournement',
    minAge: 8,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'det-03',
    title: 'Fusion impossible : mi-requin, mi-caniche, 100 % féroce (ou presque)',
    spark: 'Pompons moelleux, collier rose et rangée de dents redoutables en train de demander la balle.',
    carnageTip: 'Invente-lui son nom d’espèce scientifique en bas de la feuille.',
    mode: 'detournement',
    minAge: 8,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'det-04',
    title: 'La révolte des fournitures scolaires un dimanche soir',
    spark: 'La gomme mène la révolution, la règle sert de catapulte et le compas joue les chefs pirates.',
    carnageTip: 'Pense à la trousse comme à un château fort en plein siège !',
    mode: 'detournement',
    minAge: 8,
    maxAge: 16,
    tiers: ['6-9', '10-12', '13-15'],
  },
  {
    id: 'det-05',
    title: 'Une maison construite à l’intérieur d’une vieille chaussure géante',
    spark: 'Fenêtre dans la languette, cheminée dans le talon, lacets qui servent de tyrolienne.',
    carnageTip: 'Ajoute plein de petits habitants qui vivent leur vie sur les œillets.',
    mode: 'detournement',
    minAge: 6,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'det-06',
    title: 'Un boss de jeu vidéo inspiré d’un aspirateur domestique',
    spark: 'Barre de vie géante en haut de la feuille, mode turbo-cyclone et chats qui s’accrochent aux rideaux.',
    carnageTip: 'Invente son titre épique de boss (ex. : « DYSONOR, DÉVOREUR DE MIETTES »).',
    mode: 'detournement',
    minAge: 10,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'det-07',
    title: 'Un arbre géant qui pousse des objets complètement improbables au lieu de fruits',
    spark: 'Des baskets mûres, des manettes de jeu, des pizzas ou des réveils qui sonnent quand on secoue les branches.',
    carnageTip: 'Dessine quelqu’un dessous avec un panier qui attend la récolte.',
    mode: 'detournement',
    minAge: 6,
    maxAge: 15,
    tiers: ['6-9', '10-12', '13-15'],
  },
  {
    id: 'det-08',
    title: 'Une pizza qui essaie de s’évader de sa boîte avant d’être mangée',
    spark: 'Les parts s’organisent en commando, les olives servent de jumelles et le fromage fondu de grappin.',
    carnageTip: 'Dessine une main géante affamée qui approche dangereusement en arrière-plan.',
    mode: 'detournement',
    minAge: 7,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'det-09',
    title: 'Une version cyber-futuriste (an 3050) d’un escargot ordinaire',
    spark: 'Coquille réacteur, visière laser, antennes Wi-Fi… mais il avance toujours à 2 km/h.',
    carnageTip: 'Contraste les détails high-tech ultra stylés avec une trace de bave toute simple.',
    mode: 'detournement',
    minAge: 11,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'det-10',
    title: 'Ce que voit une fourmi quand quelqu’un fait tomber une frite par terre',
    spark: 'Vue en contre-plongée épique : la frite ressemble à un monument sacré venu du ciel.',
    carnageTip: 'Joue à fond sur la perspective géante pour rendre la frite majestueuse.',
    mode: 'detournement',
    minAge: 11,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'det-11',
    title: 'Un sac à dos vivant qui recrache tous les trucs oubliés au fond depuis 6 mois',
    spark: 'Un vieux goûter mutant, 14 stylos sans bouchon, un devoir froissé qui crie à l’aide.',
    carnageTip: 'La fermeture éclair fait une immense bouche pleine de dents !',
    mode: 'detournement',
    minAge: 8,
    maxAge: 16,
    tiers: ['6-9', '10-12', '13-15'],
  },
  {
    id: 'det-12',
    title: 'Détourne un tableau célèbre (ou une statue) en y ajoutant un détail moderne ridicule',
    spark: 'La Joconde avec un casque gaming, le Penseur sur les toilettes ou un pharaon en trottinette.',
    carnageTip: 'Garde un cadre doré tout chic autour pour renforcer le décalage.',
    mode: 'detournement',
    minAge: 12,
    maxAge: 99,
    tiers: ['13-15', '16+'],
  },

  // === BD & AFFICHE EXPRESS ===
  {
    id: 'bd-01',
    title: 'L’affiche d’un film d’action épique intitulé « L’Attaque des Canards Mutants »',
    spark: 'Un titre géant, une explosion en arrière-plan et un héros armé d’une baguette de pain.',
    carnageTip: 'Ajoute des fausses critiques de presse en bas (« 5 étoiles ! » — Le Journal de la Mare).',
    mode: 'bd',
    minAge: 9,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'bd-02',
    title: 'Une mini-BD en 3 cases qui se termine par la pire idée du monde',
    spark: 'Case 1 : « J’ai un plan génial ! » · Case 2 : la mise en place · Case 3 : le désastre total.',
    carnageTip: 'Pas besoin de grands discours : les têtes des personnages en case 3 suffisent !',
    mode: 'bd',
    minAge: 9,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'bd-03',
    title: 'Un mode d’emploi illustré complètement faux : « Comment dresser un nuage »',
    spark: '3 ou 4 petites étapes numérotées avec flèches, avertissements et schémas absurdes.',
    carnageTip: 'Ajoute une case « ATTENTION : ne jamais… » totalement farfelue.',
    mode: 'bd',
    minAge: 9,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'bd-04',
    title: 'La couverture d’un jeu vidéo inventé auquel tu aurais vraiment envie de jouer',
    spark: 'Logo stylé, héros principal au premier plan, ennemi mystérieux et mention « Édition Carnage ».',
    carnageTip: 'Pense au petit logo PEGI détourné dans le coin (ex. : « Interdit aux gens trop sérieux »).',
    mode: 'bd',
    minAge: 9,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'bd-05',
    title: 'Une seule case de BD avec la bulle : « Promis, je peux tout expliquer ! »',
    spark: 'Imagine la scène la plus catastrophique et mystérieuse possible autour du personnage qui dit ça.',
    carnageTip: 'Plus on se demande comment il en est arrivé là, plus ta case est réussie !',
    mode: 'bd',
    minAge: 10,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'bd-06',
    title: 'L’avis de recherche (WANTED) d’un animal totalement inoffensif accusé d’un crime absurde',
    spark: 'Exemple : un hamster recherché pour avoir volé toutes les télécommandes du quartier.',
    carnageTip: 'Dessine sa photo de profil bien sérieuse, la récompense et son surnom de bandit.',
    mode: 'bd',
    minAge: 7,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'bd-07',
    title: 'La carte au trésor d’une île complètement loufoque',
    spark: 'Volcan de ketchup, forêt de brocolis géants, mer des chaussettes et croix du trésor.',
    carnageTip: 'Ajoute des petits monstres marins dans l’eau et une boussole qui indique n’importe quoi.',
    mode: 'bd',
    minAge: 6,
    maxAge: 15,
    tiers: ['6-9', '10-12', '13-15'],
  },
  {
    id: 'bd-08',
    title: 'Une publicité mensongère pour un objet complètement nul',
    spark: 'Exemples : un parapluie en passoire, des chaussures à ressorts incontrôlables ou un crayon qui s’enfuit.',
    carnageTip: 'Mets un prix absurde en gros (« Seulement 999 cailloux ! ») et un client trop enthousiaste.',
    mode: 'bd',
    minAge: 11,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'bd-09',
    title: 'Une page de bestiaire secret décrivant une créature que personne n’a jamais vue',
    spark: 'Dessin principal + zoom sur un détail (ses pattes, son cri, son plat préféré, son point faible).',
    carnageTip: 'Écris des petites flèches explicatives drôles tout autour comme un vrai explorateur.',
    mode: 'bd',
    minAge: 9,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'bd-10',
    title: 'La Une d’un journal de demain avec une catastrophe totalement ridicule',
    spark: 'Gros titre en haut, photo dessinée au centre et mini-météo farfelue sur le côté.',
    carnageTip: 'Exemple : « ALERTE : LES CHATS ONT PRIS LE CONTRÔLE DU FRIGO ».',
    mode: 'bd',
    minAge: 10,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  // === NOUVEAUX CHOIX DÉCALÉS (ADAPTÉS 10–15 ANS & FAMILLE) ===
  {
    id: 'del-19',
    title: 'Un gorille en costume de danseuse étoile en pleine audition stressante',
    spark: 'Jury très sérieux devant lui, tutu minuscule et pointe du pied ultra appliquée.',
    carnageTip: 'Contraste ses gros muscles poilus avec une posture ultra gracieuse.',
    mode: 'delire',
    minAge: 8,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'del-20',
    title: 'La salle d’attente d’un dentiste pour monstres et créatures fantastiques',
    spark: 'Un vampire qui lit un magazine, un dragon avec un énorme mal de dent, un cyclope stressé.',
    carnageTip: 'Ajoute des affiches drôles au mur (« N’oubliez pas de brosser vos 42 crocs »).',
    mode: 'delire',
    minAge: 9,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'del-21',
    title: 'Un renard livreur de pizzas sur une trottinette supersonique',
    spark: 'Boîtes en équilibre impossible, oreilles plaquées en arrière par le vent et pigeon esquivé de justesse.',
    carnageTip: 'Trace plein de traits de vitesse et un fromage qui s’étire derrière la boîte.',
    mode: 'delire',
    minAge: 8,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'del-22',
    title: 'Un concert de rock donné par des animaux de la ferme dans une grange',
    spark: 'Chèvre à la guitare électrique, poule à la batterie et vaches qui font du pogo.',
    carnageTip: 'Ajoute des projecteurs, des notes de musique explosives et de la paille qui vole.',
    mode: 'delire',
    minAge: 7,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'del-23',
    title: 'Un loup-garou qui a oublié que c’était la pleine lune pendant son contrôle de maths',
    spark: 'Bureau trop petit, crayon cassé entre ses griffes et prof qui ne remarque rien.',
    carnageTip: 'Dessine les voisins de classe qui le regardent d’un air super suspect.',
    mode: 'delire',
    minAge: 10,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'det-13',
    title: 'Invente la chambre secrète ultime perchée dans un arbre géant',
    spark: 'Toboggan de sortie, hamac suspendu, poulie à goûter et télescope sur le toit.',
    carnageTip: 'Dessine-la en vue coupée (comme une maison de poupée) pour voir tous les recoins !',
    mode: 'detournement',
    minAge: 7,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'det-14',
    title: 'Un distributeur automatique complètement fou qui vend des choses impossibles',
    spark: 'Bouteille d’orage, boîte de blagues nulles, mini dragon en conserve, Wi-Fi en bocal.',
    carnageTip: 'Écris les petits codes et les prix bizarres sous chaque objet dans la vitrine.',
    mode: 'detournement',
    minAge: 9,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'det-15',
    title: 'Une basket géante transformée en vaisseau spatial prêt au décollage',
    spark: 'Réacteurs sous la semelle, hublots sur les côtés, astronautes qui grimpent par les lacets.',
    carnageTip: 'Ajoute la fumée de décollage et un compte à rebours géant.',
    mode: 'detournement',
    minAge: 8,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'det-16',
    title: 'Ce que font vraiment tes écouteurs ou câbles dès que tu les mets dans ta poche',
    spark: 'Une armée de petits lutins ou de pieuvres qui font exprès de les nouer en nœuds marins impossibles.',
    carnageTip: 'Dessine l’intérieur géant de la poche avec des pièces, des miettes et un mouchoir.',
    mode: 'detournement',
    minAge: 10,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'det-17',
    title: 'Un personnage style manga / animé dont le pouvoir magique est basé sur la cuisine',
    spark: 'Aura de vapeur brûlante, spatule géante légendaire et attaque spéciale « Tourbillon de Crêpes ».',
    carnageTip: 'Fais une pose de combat ultra classe avec des éclairs et des lignes d’action.',
    mode: 'detournement',
    minAge: 11,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'det-18',
    title: 'Un téléphone portable qui part en vacances parce qu’il en a marre des notifications',
    spark: 'Valise à roulettes, lunettes de soleil, chapeau de paille et bulles de messages qui lui courent après.',
    carnageTip: 'Fais-lui un visage ultra détendu sur son écran.',
    mode: 'detournement',
    minAge: 10,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'gri-13',
    title: 'Une seule courbe simple devient un animal ou un personnage en plein mouvement',
    spark: 'Recopie le trait simple de l’Amorce et fais-en un dos de chat, un nez énorme, une vague ou une cape.',
    carnageTip: 'Moins il y a de traits au départ, plus tu peux surprendre tout le monde !',
    mode: 'gribouillis',
    minAge: 6,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
    hasSquiggleStarter: true,
  },
  {
    id: 'gri-14',
    title: 'Transforme une forme patate toute simple en créature ultra expressive',
    spark: 'Ajoute des yeux immenses, des minuscules pattes, une coiffure improbable et un accessoire bizarre.',
    carnageTip: 'Donne-lui une émotion précise : vexé, fier, affamé ou complètement perdu.',
    mode: 'gribouillis',
    minAge: 6,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
    hasSquiggleStarter: true,
  },
  {
    id: 'gri-15',
    title: 'Un bocal en verre géant rempli d’un mini-monde secret complètement fou',
    spark: 'Une forêt miniature, un monstre en pyjama, une mini ville ou des planètes qui flottent dedans.',
    carnageTip: 'Fais une grosse étiquette collée sur le bocal avec un nom mystérieux.',
    mode: 'gribouillis',
    minAge: 8,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'bd-11',
    title: 'Invente la carte à collectionner légendaire d’une créature complètement absurde',
    spark: 'Cadre de carte, illustration qui déborde un peu, PV, deux attaques ridicules et sa faiblesse.',
    carnageTip: 'Exemple d’attaque : « Regard vide (-40 PV) » ou « Sieste immédiate ».',
    mode: 'bd',
    minAge: 8,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'bd-12',
    title: 'Le plan d’une machine inutile à 5 étapes pour se réveiller le lundi matin',
    spark: 'Un réveil déclenche un ressort, qui réveille un chat, qui renverse un seau d’eau glacée…',
    carnageTip: 'Numérote les étapes de 1 à 5 avec de grosses flèches bien visibles.',
    mode: 'bd',
    minAge: 9,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'bd-13',
    title: 'Une fausse couverture de manga au titre improbable : « Mon Chien est un Espion »',
    spark: 'Héros au regard déterminé, chien en lunettes noires derrière lui et numéro de tome « #42 ».',
    carnageTip: 'Utilise un gros titre stylé en haut et une mise en page dynamique.',
    mode: 'bd',
    minAge: 10,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'bd-14',
    title: 'Avant / Après : deux cases qui racontent une expérience scientifique qui a mal tourné',
    spark: 'À gauche : « Une goutte de plus et c’est parfait ! » · À droite : le chaos absolu.',
    carnageTip: 'Exagère la coiffure explosée et les lunettes de travers dans la case « Après ».',
    mode: 'bd',
    minAge: 9,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  ...EXTRA_DRAWING_PROMPTS,
];

// Combinatorial Mashup Machine for infinite fresh Ty Carnage-style prompts
const MASHUP_SUBJECTS: { text: string; minAge: number; maxAge: number }[] = [
  { text: 'Un canard survolté', minAge: 6, maxAge: 99 },
  { text: 'Un lama en rollers', minAge: 6, maxAge: 99 },
  { text: 'Un crocodile très timide', minAge: 6, maxAge: 99 },
  { text: 'Un grille-pain rebelle', minAge: 7, maxAge: 99 },
  { text: 'Un alien touriste', minAge: 7, maxAge: 99 },
  { text: 'Un viking amateur de pâtisserie', minAge: 9, maxAge: 99 },
  { text: 'Un raton laveur détective privé', minAge: 9, maxAge: 99 },
  { text: 'Une plante verte beaucoup trop susceptible', minAge: 10, maxAge: 99 },
  { text: 'Un squelette qui fait du yoga', minAge: 10, maxAge: 99 },
  { text: 'Un pigeon philosophe', minAge: 12, maxAge: 99 },
  { text: 'Un chevalier ultra maladroit', minAge: 6, maxAge: 99 },
  { text: 'Un poulpe DJ', minAge: 8, maxAge: 99 },
  { text: 'Un panda espion secret', minAge: 7, maxAge: 99 },
  { text: 'Un frigo qui s’enfuit', minAge: 8, maxAge: 99 },
  { text: 'Un mage qui a perdu ses lunettes', minAge: 9, maxAge: 99 },
  { text: 'Un blob gélatineux en costume-cravate', minAge: 11, maxAge: 99 },
  ...EXTRA_MASHUP_SUBJECTS,
];

const MASHUP_ACTIONS: { text: string; minAge: number; maxAge: number }[] = [
  { text: 'qui tente de battre un record du monde absurde', minAge: 8, maxAge: 99 },
  { text: 'qui vient de faire tomber son goûter géant', minAge: 6, maxAge: 15 },
  { text: 'qui essaie de passer inaperçu avec un faux déguisement', minAge: 7, maxAge: 99 },
  { text: 'qui dirige un orchestre de casseroles', minAge: 6, maxAge: 99 },
  { text: 'qui négocie avec un dragon très têtu', minAge: 9, maxAge: 99 },
  { text: 'qui passe son permis de conduire une soucoupe volante', minAge: 9, maxAge: 99 },
  { text: 'qui découvre que la gravité vient de s’inverser', minAge: 10, maxAge: 99 },
  { text: 'qui affronte son reflet devenu complètement fou', minAge: 12, maxAge: 99 },
  { text: 'qui tente de construire un meuble sans la notice', minAge: 11, maxAge: 99 },
  { text: 'qui lance une révolution dans un supermarché', minAge: 10, maxAge: 99 },
  { text: 'qui fait du surf sur une vague de spaghettis', minAge: 6, maxAge: 99 },
  { text: 'qui essaie de cacher un éléphant dans sa chambre', minAge: 6, maxAge: 99 },
  ...EXTRA_MASHUP_ACTIONS,
];

const MASHUP_TWISTS: string[] = [
  'avec un public de petits animaux morts de rire',
  'pendant qu’il pleut des objets totalement improbables',
  'sous le regard choqué d’un mini canard dans le coin',
  'dans une cuisine complètement sens dessus dessous',
  'sur un bateau en papier géant',
  'au sommet d’une montagne de coussins',
  'avec au moins trois trucs en train de voler dans les airs',
  'en pleine nuit éclairée par une lampe de poche',
  ...EXTRA_MASHUP_TWISTS,
];

export const CHALLENGE_CARDS: ChallengeCard[] = [
  // === COOL ===
  {
    id: 'ch-01',
    title: 'Le mini-canard caché',
    detail: 'Cache un tout petit canard en panique quelque part dans le décor. Les autres devront le retrouver !',
    category: 'secret',
    intensity: 'cool',
    minAge: 6,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'ch-02',
    title: 'Chaussettes dépareillées obligatoires',
    detail: 'Au moins un personnage (ou un objet !) doit porter des chaussures ou chaussettes complètement dépareillées.',
    category: 'secret',
    intensity: 'cool',
    minAge: 6,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'ch-03',
    title: 'Palette express : 3 couleurs max',
    detail: 'Choisis seulement 3 couleurs (plus le noir/crayon) avant de commencer. Interdiction d’en prendre une 4e !',
    category: 'style',
    intensity: 'cool',
    minAge: 6,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'ch-04',
    title: 'Onomatopée géante',
    detail: 'Intègre un énorme bruit de BD dessiné en grosses lettres expressives (« SPLASH ! », « BOUM ! », « COUAC ! »).',
    category: 'style',
    intensity: 'cool',
    minAge: 6,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'ch-05',
    title: 'La bulle hors-sujet',
    detail: 'Ajoute une bulle de dialogue dans laquelle un personnage dit une phrase qui n’a absolument rien à voir avec la scène.',
    category: 'secret',
    intensity: 'cool',
    minAge: 8,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'ch-06',
    title: 'Un objet ordinaire a des yeux',
    detail: 'Choisis un objet du décor (nuage, lampe, caillou, chaise) et donne-lui des yeux expressifs qui jugent la scène.',
    category: 'secret',
    intensity: 'cool',
    minAge: 6,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'ch-07',
    title: 'Panneau d’avertissement absurde',
    detail: 'Ajoute un panneau triangulaire ou une pancarte avec une règle stupide dans ton décor.',
    category: 'secret',
    intensity: 'cool',
    minAge: 8,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'ch-08',
    title: 'Chapeau ridicule imposé',
    detail: 'Le personnage principal doit porter un couvre-chef complètement inadapté à la situation.',
    category: 'secret',
    intensity: 'cool',
    minAge: 6,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },

  // === PIMENTÉ ===
  {
    id: 'ch-09',
    title: 'Zéro gomme !',
    detail: 'Range ta gomme loin de toi. Chaque trait raté doit être transformé en détail, en ombre ou en gag du dessin.',
    category: 'geste',
    intensity: 'pimente',
    minAge: 8,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'ch-10',
    title: 'Direct au stylo ou au feutre',
    detail: 'Interdiction de faire un croquis au crayon gris avant : tu attaques directement à l’encre ou au feutre !',
    category: 'geste',
    intensity: 'pimente',
    minAge: 9,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'ch-11',
    title: '100 % rempli jusqu’aux bords',
    detail: 'Aucun grand espace vide autorisé : remplis le fond de motifs, de gribouillis, d’objets ou de mini-créatures.',
    category: 'matiere',
    intensity: 'pimente',
    minAge: 8,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'ch-12',
    title: 'Noir + 1 seule couleur flash',
    detail: 'Dessine tout en noir et blanc, sauf UN seul élément clé mis en valeur avec une couleur vive.',
    category: 'style',
    intensity: 'pimente',
    minAge: 9,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'ch-13',
    title: 'La surprise pliée',
    detail: 'Plie un coin ou un bord de ta feuille : quand on le déplie, on découvre une surprise cachée liée au dessin !',
    category: 'matiere',
    intensity: 'pimente',
    minAge: 8,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'ch-14',
    title: 'Gros plan extrême ou vue du ciel',
    detail: 'Interdiction de dessiner une scène bien droite de face : choisis une vue plongeante du plafond ou ras du sol.',
    category: 'style',
    intensity: 'pimente',
    minAge: 11,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'ch-15',
    title: 'Deux textures différentes',
    detail: 'Mélange au moins deux techniques sur la page : hachures, gros aplats, pointillés, gribouillages ou frottage.',
    category: 'matiere',
    intensity: 'pimente',
    minAge: 10,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'ch-16',
    title: 'Le témoin choqué',
    detail: 'Ajoute un personnage secondaire dans un coin qui regarde la scène avec l’expression la plus dramatique possible.',
    category: 'secret',
    intensity: 'pimente',
    minAge: 8,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'ch-17',
    title: 'Contour épais, détails fins',
    detail: 'Fais un gros contour bien appuyé autour de ton sujet principal et des tout petits traits fins pour le décor.',
    category: 'style',
    intensity: 'pimente',
    minAge: 10,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'ch-18',
    title: 'Une tache volontaire au départ',
    detail: 'Avant le premier trait, fais une grosse tache de couleur n’importe où sur la feuille et intègre-la obligatoirement.',
    category: 'matiere',
    intensity: 'pimente',
    minAge: 7,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'ch-19',
    title: 'Style géométrique',
    detail: 'Tout ton dessin doit être construit avec des formes anguleuses (triangles, carrés, éclairs) — presque aucune courbe !',
    category: 'style',
    intensity: 'pimente',
    minAge: 11,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'ch-20',
    title: 'Le détail anachronique',
    detail: 'Glisse un objet d’une toute autre époque (smartphone au Moyen Âge, dinosaure dans le métro, etc.).',
    category: 'secret',
    intensity: 'pimente',
    minAge: 11,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },

  // === PUR CARNAGE ===
  {
    id: 'ch-21',
    title: '60 secondes sans lever le stylo',
    detail: 'La toute première minute du dessin doit se faire d’un seul trait continu, sans jamais décoller la pointe du papier !',
    category: 'geste',
    intensity: 'carnage',
    minAge: 8,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'ch-22',
    title: 'Main faible pour le décor',
    detail: 'Dessine le sujet principal avec ta main habituelle, mais TOUT le décor avec ton autre main !',
    category: 'geste',
    intensity: 'carnage',
    minAge: 9,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'ch-23',
    title: 'Feuille froissée ou déchirée',
    detail: 'Froisse un coin de ta feuille (ou déchire une mini bande) et fais en sorte que cette cassure raconte quelque chose dans le dessin.',
    category: 'matiere',
    intensity: 'carnage',
    minAge: 8,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'ch-24',
    title: 'Les yeux fermés pour le visage',
    detail: 'Dessine les yeux, le nez et la bouche de ton personnage principal complètement à l’aveugle, puis assume le résultat !',
    category: 'geste',
    intensity: 'carnage',
    minAge: 7,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'ch-25',
    title: 'Couleurs tirées au hasard',
    detail: 'Ferme les yeux, pioche 2 feutres ou crayons au hasard dans la trousse : tu n’as droit qu’à ces deux-là !',
    category: 'geste',
    intensity: 'carnage',
    minAge: 7,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'ch-26',
    title: 'Dessin à l’envers pendant 2 minutes',
    detail: 'Retourne ta feuille tête en bas pour dessiner les 2 premières minutes, puis remets-la à l’endroit pour continuer.',
    category: 'geste',
    intensity: 'carnage',
    minAge: 11,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'ch-27',
    title: 'Double sens visuel',
    detail: 'Ton dessin doit pouvoir se lire différemment si on tourne la feuille à 90° ou à 180° (ou cacher un deuxième visage).',
    category: 'style',
    intensity: 'carnage',
    minAge: 13,
    maxAge: 99,
    tiers: ['13-15', '16+'],
  },
  {
    id: 'ch-28',
    title: 'Le sabotage amical de départ',
    detail: 'Avant de démarrer, un autre joueur trace 3 traits mystères sur ta feuille : tu dois obligatoirement les intégrer !',
    category: 'matiere',
    intensity: 'carnage',
    minAge: 8,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
  },
  {
    id: 'ch-29',
    title: 'Uniquement des hachures et des gribouillis',
    detail: 'Interdiction de colorier proprement : toutes les zones de couleur doivent être faites en zigzags, spirales ou hachures sauvages.',
    category: 'matiere',
    intensity: 'carnage',
    minAge: 10,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  {
    id: 'ch-30',
    title: 'Outil tenu tout au bout',
    detail: 'Tiens ton stylo ou feutre par l’extrémité du manche (le plus loin possible de la pointe) pour tout le croquis de base.',
    category: 'geste',
    intensity: 'carnage',
    minAge: 9,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
  },
  ...EXTRA_CHALLENGE_CARDS,
  ...SIMPLE_BONUS_CHALLENGES,
];

export const TOTAL_CHALLENGE_COUNT = CHALLENGE_CARDS.length;

export const MID_ROUND_EVENTS: MidRoundEvent[] = [
  {
    id: 'ev-01',
    title: 'Alerte Canard !',
    instruction: 'Tout le monde doit immédiatement ajouter un mini canard très suspect quelque part sur sa feuille.',
    durationLabel: 'Immédiat',
    minAge: 6,
  },
  {
    id: 'ev-02',
    title: 'Échange de trousse express',
    instruction: 'Échangez un feutre ou un crayon avec votre voisin et utilisez-le pendant la prochaine minute !',
    durationLabel: '1 minute',
    minAge: 6,
  },
  {
    id: 'ev-03',
    title: 'Main faible obligatoire',
    instruction: 'Posez votre crayon dans votre autre main : pendant 45 secondes, vous dessinez uniquement de la main faible !',
    durationLabel: '45 secondes',
    minAge: 7,
  },
  {
    id: 'ev-04',
    title: 'Mode Debout !',
    instruction: 'Levez-vous ! Pendant 1 minute, tout le monde dessine debout penché au-dessus de sa feuille.',
    durationLabel: '1 minute',
    minAge: 6,
  },
  {
    id: 'ev-05',
    title: 'Pluie de détails',
    instruction: 'Ajoutez au moins 3 petits objets qui tombent du ciel (chaussettes, étoiles, frites, boulons…).',
    durationLabel: 'Immédiat',
    minAge: 6,
  },
  {
    id: 'ev-06',
    title: 'La bulle surprise',
    instruction: 'Rajoutez une bulle où un personnage s’exclame : « C’est pas moi, c’est le chat ! »',
    durationLabel: 'Immédiat',
    minAge: 8,
  },
  {
    id: 'ev-07',
    title: 'Un coup de feutre chez le voisin',
    instruction: 'Avec son accord, trace un tout petit gribouillis gentil dans un coin de la feuille de ton voisin : il doit l’intégrer !',
    durationLabel: '15 secondes',
    minAge: 8,
  },
  {
    id: 'ev-08',
    title: 'Chrono turbo sans lever le stylo',
    instruction: 'Pendant 30 secondes, dessinez des détails du fond sans jamais décoller la pointe du papier.',
    durationLabel: '30 secondes',
    minAge: 8,
  },
  {
    id: 'ev-09',
    title: 'Le regard qui juge',
    instruction: 'Ajoutez un pigeon ou un nuage en haut de la feuille qui regarde la scène avec un air très dubitatif.',
    durationLabel: 'Immédiat',
    minAge: 7,
  },
  {
    id: 'ev-10',
    title: 'Signature de star',
    instruction: 'Inventez dès maintenant un nom de signature d’artiste ultra classe et placez-le dans un coin de votre dessin.',
    durationLabel: 'Immédiat',
    minAge: 6,
  },
  {
    id: 'ev-11',
    title: 'Changez de couleur !',
    instruction: 'Posez immédiatement votre crayon actuel et prenez une toute autre couleur (ou un stylo différent) pour les 45 prochaines secondes !',
    durationLabel: '45 secondes',
    minAge: 6,
  },
  {
    id: 'ev-12',
    title: 'Chapeau ridicule obligatoire !',
    instruction: 'Ajoutez un chapeau complètement absurde (sombrero, couronne géante, casserole, chapeau-gâteau…) sur le personnage ou l’objet principal !',
    durationLabel: 'Immédiat',
    minAge: 6,
  },
  {
    id: 'ev-13',
    title: 'Feuille à l’envers !',
    instruction: 'Retournez votre feuille tête en bas ! Pendant 20 secondes, continuez votre dessin la feuille à l’envers sans la remettre droite.',
    durationLabel: '20 secondes',
    minAge: 7,
  },
  {
    id: 'ev-14',
    title: 'Moustache géante !',
    instruction: 'Offrez une magnifique moustache (ou des lunettes de star) à un personnage, un animal… ou même à un objet du décor !',
    durationLabel: 'Immédiat',
    minAge: 6,
  },
  {
    id: 'ev-15',
    title: 'Effet turbo / éclairs !',
    instruction: 'Ajoutez des traits de vitesse, des éclairs ou une onomatopée géante (« ZOOOM ! », « BAM ! », « SPLASH ! ») pour dynamiser la scène !',
    durationLabel: 'Immédiat',
    minAge: 6,
  },
  {
    id: 'ev-16',
    title: 'Un mini invité surprise',
    instruction: 'Cachez un tout petit personnage miniature (escargot, alien, chaton, fantôme) en train d’observer la scène dans un recoin.',
    durationLabel: 'Immédiat',
    minAge: 6,
  },
];

export const GRAPHIC_STYLES: GraphicStyleCard[] = [
  {
    id: 'style-pokemon-card',
    title: 'Carte Pokémon / Collection',
    badge: 'Carte à collectionner',
    instruction: 'Dessinez un cadre de carte avec le nom en haut, des PV, une illustration centrale et 2 attaques rigolotes en bas !',
  },
  {
    id: 'style-manga-cover',
    title: 'Couverture de Manga',
    badge: 'Manga',
    instruction: 'Titre géant en haut, numéro de tome (#1), personnage en pose héroïque avec lignes de vitesse et grands yeux expressifs !',
  },
  {
    id: 'style-pixel-art',
    title: 'Pixel Art rétro',
    badge: 'Jeu vidéo 8-bit',
    instruction: 'Tracez tout avec des petits carrés, des angles droits et des escaliers façon vieux jeu vidéo d’arcade !',
  },
  {
    id: 'style-movie-poster',
    title: 'Affiche de film au cinéma',
    badge: 'Blockbuster',
    instruction: 'Gros titre dramatique, phrase d’accroche (« Cet été, rien ne va plus… ») et noms des acteurs inventés tout en bas !',
  },
  {
    id: 'style-creature-sheet',
    title: 'Fiche d’animal imaginaire annotée',
    badge: 'Carnet d’explorateur',
    instruction: 'Dessinez votre sujet comme une découverte scientifique avec des flèches qui expliquent ses pouvoirs, sa taille et ce qu’il mange !',
  },
  {
    id: 'style-retro-cartoon',
    title: 'Cartoon rétro années 30',
    badge: 'Cartoon vintage',
    instruction: 'Bras souples en « tuyaux », grands gants blancs, yeux en camembert et gros sourires exagérés !',
  },
  {
    id: 'style-silent-comic',
    title: 'BD muette (zéro texte)',
    badge: 'Bande dessinée',
    instruction: 'Racontez toute l’action uniquement avec des mimiques, des flèches, des petits cœurs, des éclairs ou des points d’exclamation !',
  },
  {
    id: 'style-street-art',
    title: 'Graffiti / Street Art',
    badge: 'Mur urbain',
    instruction: 'Contours bien épais, lettres gonflées en bulles, coulures de peinture, étoiles et briques en arrière-plan !',
  },
  {
    id: 'style-invention-blueprint',
    title: 'Plan d’invention de savant fou',
    badge: 'Schéma technique',
    instruction: 'Ajoutez des boutons, des engrenages, des tuyaux et des petites légendes fléchées (« Bouton turbo », « NE PAS TOUCHER ») !',
  },
  {
    id: 'style-kawaii-stickers',
    title: 'Planche de stickers kawaii',
    badge: 'Tout mignon',
    instruction: 'Formes toutes rondes, joues roses, petits yeux brillants et un gros contour blanc autour comme un vrai autocollant !',
  },
  {
    id: 'style-stained-glass',
    title: 'Vitrail géométrique',
    badge: 'Mosaïque',
    instruction: 'Découpez votre dessin et le fond en plein de triangles, losanges et formes géométriques aux contours bien marqués !',
  },
  {
    id: 'style-giant-stamp',
    title: 'Timbre-poste géant',
    badge: 'Courrier royal',
    instruction: 'Dessinez les bords dentelés d’un timbre, le prix (ex. « 1000 € »), le pays imaginaire et le tampon de la poste !',
  },
];

export function pickGraphicStyle(excludeId?: string): GraphicStyleCard {
  const candidates = excludeId
    ? GRAPHIC_STYLES.filter((s) => s.id !== excludeId)
    : GRAPHIC_STYLES;
  return randomItem(candidates.length > 0 ? candidates : GRAPHIC_STYLES);
}

function randomItem<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateMashupPrompt(
  minAge: number,
  maxAge: number,
  targetMode: Exclude<CarnageMode, 'all'> = 'detournement'
): DrawingPrompt {
  const validSubjects = MASHUP_SUBJECTS.filter((s) => s.minAge <= minAge && s.maxAge >= maxAge);
  const validActions = MASHUP_ACTIONS.filter((a) => a.minAge <= minAge && a.maxAge >= maxAge);

  const subject = randomItem(validSubjects.length > 0 ? validSubjects : MASHUP_SUBJECTS);
  const action = randomItem(validActions.length > 0 ? validActions : MASHUP_ACTIONS);
  const twist = randomItem(MASHUP_TWISTS);

  const tiers: AgeTier[] = [];
  if (minAge <= 9) tiers.push('6-9');
  if (minAge <= 12 && maxAge >= 10) tiers.push('10-12');
  if (minAge <= 15 && maxAge >= 13) tiers.push('13-15');
  if (maxAge >= 16) tiers.push('16+');

  return {
    id: `mash-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    title: `${subject.text} ${action.text}`,
    spark: `Bonus d’ambiance : ${twist}.`,
    carnageTip: 'Combinaison aléatoire : lâche-toi sur les expressions et invente le décor le plus fou possible !',
    mode: targetMode,
    minAge,
    maxAge,
    tiers: tiers.length > 0 ? tiers : ['10-12', '13-15'],
    isMashup: true,
  };
}

let firestoreChallengesOverride: ChallengeCard[] | null = null;
let firestorePromptsOverride: DrawingPrompt[] | null = null;

export function setFirestoreChallengesOverride(items: ChallengeCard[] | null): void {
  firestoreChallengesOverride = items;
}

export function setFirestorePromptsOverride(items: DrawingPrompt[] | null): void {
  firestorePromptsOverride = items;
}

export function getActiveBaseChallenges(): ChallengeCard[] {
  return firestoreChallengesOverride ?? CHALLENGE_CARDS;
}

export function getActiveBasePrompts(): DrawingPrompt[] {
  return firestorePromptsOverride ?? DRAWING_PROMPTS;
}

export function isUsingFirestoreChallengesCatalog(): boolean {
  return firestoreChallengesOverride !== null;
}

export function isUsingFirestorePromptsCatalog(): boolean {
  return firestorePromptsOverride !== null;
}

export function isPromptTitleInBase(
  title: string,
  customPrompts: DrawingPrompt[] = loadCustomPrompts(),
  extraBuiltInTitles: string[] = []
): boolean {
  const key = normalizeWordKey(title);
  if (!key) return false;
  if (getActiveBasePrompts().some((p) => normalizeWordKey(p.title) === key)) return true;
  if (customPrompts.some((p) => normalizeWordKey(p.title) === key)) return true;
  if (extraBuiltInTitles.some((t) => normalizeWordKey(t) === key)) return true;
  return false;
}

export function pickPromptForAges(
  ages: number[],
  mode: CarnageMode,
  allowMashups: boolean,
  excludeIds: string[] = []
): DrawingPrompt {
  const youngest = ages.length > 0 ? Math.min(...ages) : 10;
  const oldest = ages.length > 0 ? Math.max(...ages) : 13;

  // Chance to craft an infinite combinatorial mashup when allowed & mode fits
  if (allowMashups && (mode === 'all' || mode === 'detournement' || mode === 'delire') && Math.random() < 0.28) {
    return generateMashupPrompt(youngest, oldest, mode === 'delire' ? 'delire' : 'detournement');
  }

  const basePrompts = getActiveBasePrompts();
  const allPrompts = firestorePromptsOverride
    ? basePrompts
    : [...loadCustomPrompts().filter((p) => !p.comicPanels), ...basePrompts];

  let pool = allPrompts.filter((p) => {
    const modeOk = mode === 'all' || p.mode === mode;
    const ageOk = p.minAge <= youngest && p.maxAge >= oldest;
    return modeOk && ageOk;
  });

  // Relax upper bound if group has wide age gap (e.g. 10-year-old + 40-year-old parent)
  if (pool.length < 4) {
    pool = allPrompts.filter((p) => {
      const modeOk = mode === 'all' || p.mode === mode;
      const ageOk = p.minAge <= youngest;
      return modeOk && ageOk;
    });
  }

  if (pool.length === 0) {
    pool = mode === 'all' ? allPrompts : allPrompts.filter((p) => p.mode === mode);
  }

  const fresh = pool.filter((p) => !excludeIds.includes(p.id));
  const candidates = fresh.length > 0 ? fresh : pool;
  return randomItem(candidates);
}

function getAllowedIntensities(intensity: IntensityLevel, age: number): IntensityLevel[] {
  // Older players always have access to younger/gentler tiers as well as their own age-tier challenges
  if (intensity === 'cool') return ['cool'];
  if (intensity === 'pimente') {
    if (age >= 13) return ['cool', 'pimente', 'carnage'];
    return ['cool', 'pimente'];
  }
  return ['pimente', 'carnage'];
}

export function getAllChallenges(customChallenges?: ChallengeCard[]): ChallengeCard[] {
  if (firestoreChallengesOverride) {
    return firestoreChallengesOverride;
  }
  const custom = customChallenges ?? loadCustomChallenges();
  if (custom.length === 0) return CHALLENGE_CARDS;
  return [...custom, ...CHALLENGE_CARDS];
}

export function isChallengeTitleInBase(
  title: string,
  customChallenges?: ChallengeCard[]
): boolean {
  const key = normalizeWordKey(title);
  if (!key) return false;
  return getAllChallenges(customChallenges).some((c) => normalizeWordKey(c.title) === key);
}

export const CHALLENGE_TRIO_TIERS: readonly IntensityLevel[] = ['cool', 'pimente', 'carnage'];

export function pickChallengeForIntensity(
  age: number,
  intensity: IntensityLevel,
  excludeIds: string[] = [],
  existingCategories: ChallengeCategory[] = []
): ChallengeCard {
  const allChallenges = getAllChallenges();
  let pool = allChallenges.filter(
    (c) =>
      c.intensity === intensity &&
      c.minAge <= age &&
      c.maxAge >= age &&
      !excludeIds.includes(c.id)
  );

  if (pool.length === 0) {
    pool = allChallenges.filter((c) => c.intensity === intensity && !excludeIds.includes(c.id));
  }
  if (pool.length === 0) {
    pool = allChallenges.filter((c) => c.intensity === intensity);
  }
  if (pool.length === 0) {
    pool = allChallenges;
  }

  const shuffled = shuffle(pool);
  const usedCats = new Set<ChallengeCategory>(existingCategories);
  const diverseMatch = shuffled.find((card) => !usedCats.has(card.category));
  return diverseMatch ?? shuffled[0];
}

export function pickChallengeTrioForAge(
  age: number,
  excludeIds: string[] = [],
  lockedCards: ChallengeCard[] = []
): ChallengeCard[] {
  const trio: ChallengeCard[] = [];
  const usedIds = new Set<string>(excludeIds);
  const usedCats: ChallengeCategory[] = [];

  for (const tier of CHALLENGE_TRIO_TIERS) {
    const lockedMatch = lockedCards.find((c) => c.intensity === tier);
    if (lockedMatch) {
      trio.push(lockedMatch);
      usedIds.add(lockedMatch.id);
      usedCats.push(lockedMatch.category);
      continue;
    }
    const picked = pickChallengeForIntensity(age, tier, Array.from(usedIds), usedCats);
    if (picked) {
      trio.push(picked);
      usedIds.add(picked.id);
      usedCats.push(picked.category);
    }
  }

  return trio;
}

export function getDefaultSelectedChallengeIds(
  challenges: ChallengeCard[],
  preferredIntensity: IntensityLevel = 'pimente'
): string[] {
  if (challenges.length === 0) return [];
  const match = challenges.find((c) => c.intensity === preferredIntensity) ?? challenges[0];
  return match ? [match.id] : [];
}

export function getSelectedChallengesFromPool(
  challenges: ChallengeCard[],
  selectedIds?: string[]
): ChallengeCard[] {
  if (challenges.length === 0) return [];
  if (!selectedIds || selectedIds.length === 0) {
    return challenges.slice(0, Math.min(2, challenges.length));
  }
  const idSet = new Set(selectedIds);
  const matched = challenges.filter((c) => idSet.has(c.id)).slice(0, 2);
  return matched.length > 0 ? matched : challenges.slice(0, 1);
}

export function getSelectedChallengesForAssignment(
  draw: ActiveDraw,
  assignment?: ArtistAssignment | null
): ChallengeCard[] {
  if (draw.distributionMode === 'shared_identical') {
    return getSelectedChallengesFromPool(draw.sharedChallenges, draw.selectedSharedChallengeIds);
  }
  if (assignment) {
    return getSelectedChallengesFromPool(assignment.challenges, assignment.selectedChallengeIds);
  }
  return getSelectedChallengesFromPool(draw.sharedChallenges, draw.selectedSharedChallengeIds);
}

export function pickChallengesForAge(
  age: number,
  count: number,
  intensity: IntensityLevel,
  excludeIds: string[] = [],
  existingCategories: ChallengeCategory[] = []
): ChallengeCard[] {
  if (count <= 0) return [];

  const allChallenges = getAllChallenges();
  const allowedIntensities = getAllowedIntensities(intensity, age);
  let pool = allChallenges.filter(
    (c) =>
      c.minAge <= age &&
      c.maxAge >= age &&
      allowedIntensities.includes(c.intensity) &&
      !excludeIds.includes(c.id)
  );

  if (pool.length < count) {
    pool = allChallenges.filter((c) => c.minAge <= age && !excludeIds.includes(c.id));
  }

  if (pool.length < count) {
    pool = allChallenges.filter((c) => c.minAge <= age);
  }

  const shuffled = shuffle(pool);
  const chosen: ChallengeCard[] = [];
  const usedCats = new Set<ChallengeCategory>(existingCategories);

  // First pass: prefer diverse categories so the artist doesn't get 2 contradictory hand rules
  for (const card of shuffled) {
    if (chosen.length >= count) break;
    if (!usedCats.has(card.category)) {
      chosen.push(card);
      usedCats.add(card.category);
    }
  }

  // Second pass: fill remaining slots if needed
  for (const card of shuffled) {
    if (chosen.length >= count) break;
    if (!chosen.some((c) => c.id === card.id)) {
      chosen.push(card);
    }
  }

  return chosen;
}

export const RANDOM_SEED_WORDS: string[] = [
  'canard',
  'skateboard',
  'pizza',
  'ninja',
  'volcan',
  'chaussette',
  'robot',
  'dragon',
  'sushi',
  'cactus',
  'pirate',
  'aspirateur',
  'fantôme',
  'dinosaure',
  'manette',
  'fromage',
  'pigeon',
  'fusée',
  'boulangerie',
  'trottinette',
  'extraterrestre',
  'croissant',
  'pieuvre',
  'chevalier',
  'trampoline',
  'baskets',
  'nuage',
  'requin',
  'télécommande',
  'panda',
  'grimoire',
  'spaghetti',
  'escargot',
  'guitare',
  'monstre',
  'catapulte',
  'koala',
  'camembert',
  'hamster',
  'parasol',
  'baleine',
  'micro-ondes',
  'lama',
  'parapluie',
  'gaufre',
  'samouraï',
  'pingouin',
  'zombie',
  'licorne',
  'château',
  'roller',
  'brocoli',
];

export function pickRandomSeedWord(exclude: string[] = []): string {
  const lowerExcluded = exclude.map((w) => normalizeWordKey(w));
  const customFlat = Object.values(loadCustomWords()).flat();
  const combined = [...customFlat, ...RANDOM_SEED_WORDS];
  const pool = combined.filter((w) => !lowerExcluded.includes(normalizeWordKey(w)));
  return randomItem(pool.length > 0 ? pool : combined);
}

export function pickWordWithCategory(
  category: WordCategory,
  exclude: string[] = [],
  customWords = loadCustomWords()
): { word: string; category: WordBankCategory } {
  const lowerExcluded = exclude.map((w) => normalizeWordKey(w));
  if (category !== 'all') {
    const source = getMergedCategoryWords(category, customWords);
    const pool = source.filter((w) => !lowerExcluded.includes(normalizeWordKey(w)));
    const picked = randomItem(pool.length > 0 ? pool : source);
    return { word: picked, category };
  }

  const taggedSource = WORD_BANK_CATEGORY_KEYS.flatMap((cat) =>
    getMergedCategoryWords(cat, customWords).map((word) => ({ word, category: cat }))
  );
  const pool = taggedSource.filter((item) => !lowerExcluded.includes(normalizeWordKey(item.word)));
  return randomItem(pool.length > 0 ? pool : taggedSource);
}

export function resolveWordCategory(
  word: string,
  preferredCategory?: WordCategory,
  customWords = loadCustomWords()
): WordBankCategory | undefined {
  if (preferredCategory && preferredCategory !== 'all') {
    return preferredCategory;
  }
  const trimmed = word.trim();
  if (!trimmed) return undefined;
  const { exactMatches } = findWordMatchesAcrossBank(trimmed, customWords);
  if (exactMatches.length === 1) {
    return exactMatches[0].category;
  }
  return undefined;
}

export function pickWordByCategory(
  category: WordCategory,
  exclude: string[] = [],
  customWords = loadCustomWords()
): string {
  return pickWordWithCategory(category, exclude, customWords).word;
}

export function pickSimpleWord(exclude: string[] = []): string {
  return pickWordByCategory('all', exclude);
}

export function createMultiWordPrompt(
  rawWords: string[],
  ages: number[],
  wordEntries?: WordEntryWithCategory[]
): DrawingPrompt {
  const words = rawWords.map((w) => w.trim()).filter(Boolean);
  const safeWords = words.length >= 2 ? words.slice(0, 4) : ['Ange', 'Pizza'];
  const youngest = ages.length > 0 ? Math.min(...ages) : 10;
  const oldest = ages.length > 0 ? Math.max(...ages) : 13;
  const tiers: AgeTier[] = ['6-9', '10-12', '13-15', '16+'];
  const quoted = formatQuotedWords(safeWords);

  return {
    id: `multi-${safeWords.length}-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    title: safeWords.join(' + '),
    spark: `Dessinez librement une scène, un personnage ou une fusion qui réunit ${quoted} !`,
    carnageTip: `${safeWords.length} mots au hasard, zéro règle rigide : drôle, stylé, mignon ou complètement absurde, tout est permis.`,
    mode: 'detournement',
    minAge: youngest,
    maxAge: oldest,
    tiers,
    isMashup: true,
    twoWords: safeWords,
    wordEntries: wordEntries && wordEntries.length > 0 ? wordEntries.slice(0, 4) : undefined,
  };
}

export function createTwoWordPrompt(wordA: string, wordB: string, ages: number[]): DrawingPrompt {
  return createMultiWordPrompt([wordA, wordB], ages);
}

function formatQuotedWords(words: string[]): string {
  const quoted = words.map((w) => `« ${w} »`);
  if (quoted.length === 1) return quoted[0];
  if (quoted.length === 2) return `${quoted[0]} et ${quoted[1]}`;
  return `${quoted.slice(0, -1).join(', ')} et ${quoted[quoted.length - 1]}`;
}

export function generateWordMashupChoices(rawWords: string[], ages: number[]): DrawingPrompt[] {
  const words = rawWords.map((w) => w.trim()).filter(Boolean);
  if (words.length === 0) return [];

  const youngest = ages.length > 0 ? Math.min(...ages) : 10;
  const oldest = ages.length > 0 ? Math.max(...ages) : 13;
  const allQuoted = formatQuotedWords(words);
  const w1 = `« ${words[0]} »`;
  const w2 = words[1] ? `« ${words[1]} »` : `« surprise »`;
  const extraWords = words.length > 2 ? ` (avec ${formatQuotedWords(words.slice(2))} dans le décor !)` : '';
  const stamp = Date.now();

  const fusionTemplates: { title: string; spark: string; tip: string }[] =
    words.length === 1
      ? [
          {
            title: `Créature mutante inspirée de ${w1} en pleine crise de panique`,
            spark: `Donne à ${w1} des bras, des jambes ridicules et un air complètement dépassé par les événements.`,
            tip: 'Exagère ses yeux et ajoute des petites gouttes de sueur partout autour.',
          },
          {
            title: `Le boss final de jeu vidéo version ${w1} ultime`,
            spark: `Imagine la forme géante, stylée et complètement absurde de ${w1} avec une barre de vie en haut.`,
            tip: 'Invente son nom de boss épique et son attaque spéciale ridicule.',
          },
          {
            title: `La vie secrète de ${w1} quand personne ne regarde`,
            spark: `Imagine une scène totalement inattendue qui révèle ce que fait ${w1} la nuit.`,
            tip: 'Glisse un petit témoin choqué dans un coin de la feuille.',
          },
        ]
      : [
          {
            title: `Fusion 100 % Carnage : crée une créature ou un engin qui mélange ${allQuoted}`,
            spark: `Combine des morceaux de ${w1} et de ${w2}${extraWords} pour inventer un truc qui n’a jamais existé !`,
            tip: 'Invente son nom bizarre en bas de la feuille comme dans un bestiaire secret.',
          },
          {
            title: `Boss de jeu vidéo hybride : moitié ${w1}, moitié ${w2}${extraWords}`,
            spark: `Ajoute une barre de vie géante en haut de la feuille et montre son attaque spéciale la plus absurde.`,
            tip: 'Plus le mélange entre vos mots est improbable, plus le design est génial !',
          },
          {
            title: `Un super-héros (ou super-vilain) complètement raté basé sur ${allQuoted}`,
            spark: `Son costume, son pouvoir et son point faible viennent tous de vos mots !`,
            tip: 'Donne-lui une pose ultra héroïque malgré son costume ridicule.',
          },
        ];

  const sceneTemplates: { title: string; spark: string; tip: string }[] =
    words.length === 1
      ? [
          {
            title: `Invasion géante de ${w1} dans la cuisine ou la rue`,
            spark: `Il y en a partout, ça déborde, et un pauvre personnage essaie de garder son calme au milieu.`,
            tip: 'Remplis un maximum la page avec plein de petits détails rigolos.',
          },
          {
            title: `Une compétition olympique complètement folle autour du thème ${w1}`,
            spark: `Stade plein, arbitre en panique et athlètes ultra concentrés sur une épreuve absurde.`,
            tip: 'Dessine les réactions choquées du public au premier rang.',
          },
        ]
      : [
          {
            title: `Catastrophe en direct : ${allQuoted} se retrouvent dans la même pièce et tout part en vrille`,
            spark: `Imagine la scène pile 2 secondes avant l’explosion de bazar avec des objets qui volent dans tous les sens.`,
            tip: 'Ajoute une bulle de dialogue : « C’était censé être une bonne idée ! »',
          },
          {
            title: `Course-poursuite totalement folle qui réunit ${allQuoted}`,
            spark: `Qui poursuit qui ? À toi de décider — sous le regard dubitatif d’un mini canard dans le coin !`,
            tip: 'Incline un peu le sol et trace de grosses lignes de vitesse.',
          },
          {
            title: `Alliance secrète : ${w1} et ${w2} préparent un plan diabolique${extraWords}`,
            spark: `Carte accrochée au mur, loupe, tableau avec des flèches et regards ultra suspects.`,
            tip: 'Ajoute des petits schémas absurdes sur le tableau du plan secret.',
          },
          {
            title: `Échange de rôles complet entre ${w1} et ${w2}${extraWords}`,
            spark: `Chacun essaie de faire le métier ou de vivre la vie de l’autre… et ça se passe très mal !`,
            tip: 'Joue à fond sur les expressions de panique ou de fierté exagérée.',
          },
        ];

  const formatTemplates: { title: string; spark: string; tip: string }[] = [
    {
      title: `L’affiche du film culte (ou du jeu vidéo) réunissant ${allQuoted}`,
      spark: `Un gros titre explosif en haut, la scène culte au centre et une fausse critique « 5 étoiles ! » en bas.`,
      tip: 'Ajoute un petit macaron détourné dans le coin (ex. : « Édition Carnage »).',
    },
    {
      title: `Carte à collectionner légendaire inspirée de ${allQuoted}`,
      spark: `Cadre stylé, créature ou scène qui déborde du cadre, points de vie et deux attaques absurdes.`,
      tip: 'Invente une faiblesse drôle tout en bas de la carte.',
    },
    {
      title: `Une publicité mensongère (ou un avis WANTED) qui mélange ${allQuoted}`,
      spark: `Soit tu vends le produit le plus nul du monde, soit tu lances un avis de recherche avec récompense absurde !`,
      tip: 'Gribouille des tampons « PROMO ! » ou « DANGER ! » pour dynamiser la page.',
    },
    {
      title: `Une case de BD culte avec ${allQuoted} et la bulle : « Promis, je peux tout expliquer ! »`,
      spark: `Montre le résultat d’une énorme bêtise qui implique absolument tous vos mots.`,
      tip: 'Ne cherche pas la perfection : les expressions des visages font tout le sel du dessin.',
    },
  ];

  const pick1 = randomItem(fusionTemplates);
  const pick2 = randomItem(sceneTemplates);
  const pick3 = randomItem(formatTemplates);

  const tiers: AgeTier[] = ['10-12', '13-15'];
  if (youngest <= 9) tiers.unshift('6-9');
  if (oldest >= 16) tiers.push('16+');

  return [
    {
      id: `word-mash-1-${stamp}`,
      title: pick1.title,
      spark: pick1.spark,
      carnageTip: pick1.tip,
      mode: 'detournement',
      minAge: youngest,
      maxAge: oldest,
      tiers,
      isMashup: true,
    },
    {
      id: `word-mash-2-${stamp}`,
      title: pick2.title,
      spark: pick2.spark,
      carnageTip: pick2.tip,
      mode: 'delire',
      minAge: youngest,
      maxAge: oldest,
      tiers,
      isMashup: true,
    },
    {
      id: `word-mash-3-${stamp}`,
      title: pick3.title,
      spark: pick3.spark,
      carnageTip: pick3.tip,
      mode: 'bd',
      minAge: youngest,
      maxAge: oldest,
      tiers,
      isMashup: true,
    },
  ];
}

export function pickMultiplePromptsForAges(
  ages: number[],
  mode: CarnageMode,
  allowMashups: boolean,
  count: number,
  excludeIds: string[] = []
): DrawingPrompt[] {
  const results: DrawingPrompt[] = [];
  const localExcludes = [...excludeIds];
  const allModes: Exclude<CarnageMode, 'all'>[] = shuffle(['delire', 'gribouillis', 'detournement', 'bd']);

  for (let i = 0; i < count; i++) {
    // When mode is 'all', vary modes across the 3 choices for rich diversity
    const targetMode: CarnageMode = mode === 'all' ? allModes[i % allModes.length] : mode;
    const candidate = pickPromptForAges(ages, targetMode, allowMashups && i === count - 1, localExcludes);
    results.push(candidate);
    localExcludes.push(candidate.id);
  }

  return results;
}

export function createActiveDraw(
  artists: Artist[],
  settings: GeneratorSettings,
  previousDraw?: ActiveDraw | null
): ActiveDraw {
  const activeArtists = artists.filter((a) => a.active);
  const workingArtists = activeArtists.length > 0 ? activeArtists : artists.slice(0, 1);
  const ages = workingArtists.map((a) => a.age);

  const prevPromptIds = previousDraw
    ? [
        ...(previousDraw.sharedPrompt ? [previousDraw.sharedPrompt.id] : []),
        ...previousDraw.sharedPromptChoices.map((p) => p.id),
        ...previousDraw.assignments.map((a) => a.prompt.id),
      ]
    : [];

  let sharedPrompt: DrawingPrompt | null = null;
  let sharedPromptChoices: DrawingPrompt[] = [];
  let lockedSharedPrompt = false;
  let sharedChallenges: ChallengeCard[] = [];
  let selectedSharedChallengeIds: string[] = [];
  let lockedSharedChallengeIds: string[] = [];

  if (settings.distributionMode === 'shared_adapted' || settings.distributionMode === 'shared_identical') {
    if (previousDraw?.lockedSharedPrompt && previousDraw.sharedPrompt) {
      sharedPrompt = previousDraw.sharedPrompt;
      sharedPromptChoices =
        previousDraw.sharedPromptChoices.length > 0
          ? previousDraw.sharedPromptChoices
          : [previousDraw.sharedPrompt];
      lockedSharedPrompt = true;
    } else {
      const choiceCount = settings.choiceCount ?? 3;
      sharedPromptChoices = pickMultiplePromptsForAges(
        ages,
        settings.mode,
        settings.allowMashups,
        choiceCount,
        prevPromptIds
      );
      sharedPrompt = sharedPromptChoices[0] ?? null;
    }
  }

  if (settings.distributionMode === 'shared_identical') {
    const youngest = Math.min(...ages);
    const keptLocked = (previousDraw?.sharedChallenges ?? []).filter((c) =>
      previousDraw?.lockedSharedChallengeIds.includes(c.id)
    );
    sharedChallenges = pickChallengeTrioForAge(
      youngest,
      previousDraw?.sharedChallenges.map((c) => c.id) ?? [],
      keptLocked
    );
    lockedSharedChallengeIds = keptLocked
      .filter((c) => sharedChallenges.some((s) => s.id === c.id))
      .map((c) => c.id);
    const preservedSelected = (previousDraw?.selectedSharedChallengeIds ?? []).filter((id) =>
      sharedChallenges.some((c) => c.id === id)
    );
    selectedSharedChallengeIds =
      preservedSelected.length > 0
        ? preservedSelected.slice(0, 2)
        : getDefaultSelectedChallengeIds(sharedChallenges, settings.intensity);
  }

  const usedCustomPromptIds = [...prevPromptIds];

  const assignments: ArtistAssignment[] = workingArtists.map((artist) => {
    const prevAssignment = previousDraw?.assignments.find((a) => a.artistId === artist.id);

    let prompt: DrawingPrompt;
    let lockedPrompt = false;

    if (sharedPrompt) {
      prompt = sharedPrompt;
      lockedPrompt = lockedSharedPrompt;
    } else if (prevAssignment?.lockedPrompt) {
      prompt = prevAssignment.prompt;
      lockedPrompt = true;
    } else {
      prompt = pickPromptForAges([artist.age], settings.mode, settings.allowMashups, usedCustomPromptIds);
      usedCustomPromptIds.push(prompt.id);
    }

    let challenges: ChallengeCard[];
    let selectedChallengeIds: string[] = [];
    let lockedChallengeIds: string[] = [];

    if (settings.distributionMode === 'shared_identical') {
      challenges = sharedChallenges;
      selectedChallengeIds = selectedSharedChallengeIds;
      lockedChallengeIds = lockedSharedChallengeIds;
    } else {
      const keptLocked = (prevAssignment?.challenges ?? []).filter((c) =>
        prevAssignment?.lockedChallengeIds.includes(c.id)
      );
      challenges = pickChallengeTrioForAge(
        artist.age,
        prevAssignment?.challenges.map((c) => c.id) ?? [],
        keptLocked
      );
      lockedChallengeIds = keptLocked
        .filter((c) => challenges.some((s) => s.id === c.id))
        .map((c) => c.id);
      const preservedSelected = (prevAssignment?.selectedChallengeIds ?? []).filter((id) =>
        challenges.some((c) => c.id === id)
      );
      selectedChallengeIds =
        preservedSelected.length > 0
          ? preservedSelected.slice(0, 2)
          : getDefaultSelectedChallengeIds(challenges, settings.intensity);
    }

    return {
      artistId: artist.id,
      prompt,
      challenges,
      selectedChallengeIds,
      lockedPrompt,
      lockedChallengeIds,
    };
  });

  return {
    id: `draw-${Date.now()}`,
    distributionMode: settings.distributionMode,
    sharedPrompt,
    sharedPromptChoices,
    lockedSharedPrompt,
    sharedChallenges,
    selectedSharedChallengeIds,
    lockedSharedChallengeIds,
    assignments,
    squiggleSeed: Math.floor(Math.random() * 1000000),
    createdAt: Date.now(),
  };
}

export function pickMidRoundEvent(youngestAge: number, usedIds: string[]): MidRoundEvent {
  const pool = MID_ROUND_EVENTS.filter((e) => e.minAge <= youngestAge);
  const fresh = pool.filter((e) => !usedIds.includes(e.id));
  const candidates = fresh.length > 0 ? fresh : pool.length > 0 ? pool : MID_ROUND_EVENTS;
  return randomItem(candidates);
}
