import { DrawingPrompt, GameModeType } from '../types';
import { CATEGORY_COUNT, TOTAL_WORD_COUNT } from './wordBanks';
import { loadCustomPrompts } from '../utils/storage';

export interface GameModeCardMeta {
  id: GameModeType;
  title: string;
  shortTitle: string;
  kicker: string;
  description: string;
  meta: string;
  accentClass: string;
  minPlayers: number;
}

export const GAME_MODE_CARDS: GameModeCardMeta[] = [
  {
    id: 'classic',
    title: 'Concours Classique',
    shortTitle: 'Classique',
    kicker: 'Sujets + Défis',
    description:
      'Tirez 3 idées décalées (ou inventez-en avec Gemini), ajoutez des défis adaptés à chaque âge et lancez le chrono.',
    meta: '3 à 10 min · 1 à 6 joueurs',
    accentClass: 'text-blue-700',
    minPlayers: 1,
  },
  {
    id: 'rotating_sheet',
    title: 'Feuille Tournante',
    shortTitle: 'Feuille tournante',
    kicker: 'Fous rires en relais',
    description:
      'Toutes les 1 ou 2 minutes, un bip sonne et tout le monde passe sa feuille au voisin pour continuer son dessin avec un twist !',
    meta: '4 à 8 min · 2+ joueurs',
    accentClass: 'text-red-600',
    minPlayers: 2,
  },
  {
    id: 'word_clash',
    title: 'Mots Express & Mashup',
    shortTitle: 'Mots & Mashup',
    kicker: `${TOTAL_WORD_COUNT.toLocaleString('fr-FR')} mots en ${CATEGORY_COUNT} thèmes`,
    description:
      'Piochez de 2 à 4 mots improbables (Tendances & Auras, Célébrités, Manga, BD, Animaux…) ou entrez vos propres mots secrets pour créer un mashup.',
    meta: '30 s à 5 min · Solo ou multi',
    accentClass: 'text-amber-700',
    minPlayers: 1,
  },
  {
    id: 'comic_3_panels',
    title: 'BD en 3 Cases',
    shortTitle: 'BD 3 cases',
    kicker: 'Histoire guidée',
    description:
      'Tracez 3 cases sur votre feuille : le jeu vous guide case par case avec une situation, un rebondissement et une chute absurde.',
    meta: '3 à 6 min · Solo ou multi',
    accentClass: 'text-emerald-700',
    minPlayers: 1,
  },
];

export const COMIC_3_PANEL_PROMPTS: DrawingPrompt[] = [
  {
    id: 'comic-01',
    title: 'Le goûter qui prend vie',
    spark: 'Un sandwich ou un croissant décide soudain de s’enfuir de la cuisine.',
    carnageTip: 'Exagère la tête choquée de celui qui allait le manger !',
    mode: 'bd',
    minAge: 6,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
    comicPanels: [
      'Case 1 : Quelqu’un ouvre grand la bouche pour croquer un énorme sandwich.',
      'Case 2 : Le sandwich sort deux bras musclés, met des lunettes de soleil et saute de l’assiette.',
      'Case 3 : Le sandwich s’enfuit en trottinette pendant que le héros reste bouche bée.',
    ],
  },
  {
    id: 'comic-02',
    title: 'La téléportation ratée',
    spark: 'Une machine à voyager dans l’espace a un tout petit bug de réglage.',
    carnageTip: 'Ajoute des bruits en gros lettres : « BZZZT ! » et « PLOUF ! ».',
    mode: 'bd',
    minAge: 7,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
    comicPanels: [
      'Case 1 : Un inventeur appuie fièrement sur le gros bouton rouge « Direction la plage ! ».',
      'Case 2 : Éclair géant, nuage de fumée et étincelles dans toute la case.',
      'Case 3 : Il atterrit en maillot de bain et bouée canard… au milieu d’une réunion de pingouins sérieux.',
    ],
  },
  {
    id: 'comic-03',
    title: 'Le chat maître ninja',
    spark: 'Ce que fait vraiment le chat dès que la porte de la maison se ferme.',
    carnageTip: 'Contraste son air tout mignon en case 1 avec son regard ultra sérieux en case 2.',
    mode: 'bd',
    minAge: 6,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
    comicPanels: [
      'Case 1 : Un chat ronronne innocemment pendant que son humain dit « À ce soir mon petit ange ! ».',
      'Case 2 : La porte claque — le chat met un bandeau ninja et ouvre un passage secret derrière le canapé.',
      'Case 3 : Il organise un tournoi de skateboard avec les souris du quartier.',
    ],
  },
  {
    id: 'comic-04',
    title: 'Le contrôle de maths de l’espace',
    spark: 'Quand un extraterrestre essaie de se faire passer pour un élève normal.',
    carnageTip: 'Dessine des détails rigolos qui trahissent l’alien (tentacule sous le pull, 3 yeux cachés).',
    mode: 'bd',
    minAge: 8,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
    comicPanels: [
      'Case 1 : Le nouvel élève porte une fausse moustache et une casquette pour cacher ses antennes.',
      'Case 2 : Le prof demande « Qui connaît la réponse ? » et l’élève lève… quatre bras en même temps.',
      'Case 3 : Toute la classe applaudit : « Trop pratique pour écrire plus vite ! ».',
    ],
  },
  {
    id: 'comic-05',
    title: 'Le super-pouvoir le plus inutile',
    spark: 'Un jeune héros découvre son pouvoir secret face à un super-vilain.',
    carnageTip: 'Fais un super-vilain gigantesque et un pouvoir ridiculement minuscule.',
    mode: 'bd',
    minAge: 8,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
    comicPanels: [
      'Case 1 : Un robot géant menace la ville ; le super-héros arrive en pose épique.',
      'Case 2 : Le héros concentre toute son énergie… et fait apparaître un petit canard en plastique qui fait « Couic ».',
      'Case 3 : Le robot géant fond d’admiration, serre le canard dans ses pinces et rentre chez lui.',
    ],
  },
  {
    id: 'comic-06',
    title: 'Michael Jackson chez le boulanger',
    spark: 'Impossible de marcher normalement quand on a le rythme dans la peau.',
    carnageTip: 'Ajoute des petites notes de musique et des flèches de mouvement autour des pieds !',
    mode: 'bd',
    minAge: 8,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
    comicPanels: [
      'Case 1 : Michael Jackson entre dans une boulangerie en faisant un moonwalk parfait.',
      'Case 2 : Il penche à 45 degrés devant la vitrine pour montrer un éclair au chocolat.',
      'Case 3 : Le boulanger et toutes les baguettes se mettent à danser avec lui.',
    ],
  },
  {
    id: 'comic-07',
    title: 'Le boss final qui a peur des araignées',
    spark: 'Un dragon terrifiant a un point faible complètement inattendu.',
    carnageTip: 'Dessine l’araignée minuscule à côté de la taille immense du dragon !',
    mode: 'bd',
    minAge: 7,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
    comicPanels: [
      'Case 1 : Un énorme dragon crache des flammes devant un tout petit chevalier qui tremble.',
      'Case 2 : Une minuscule araignée descend sur son fil juste devant le nez du dragon.',
      'Case 3 : Le dragon grimpe sur un tabouret en criant « AU SECOURS ! » pendant que le chevalier rit.',
    ],
  },
  {
    id: 'comic-08',
    title: 'La livraison de pizza en fusée',
    spark: '« Livré en moins de 30 secondes ou c’est gratuit ! »',
    carnageTip: 'Mets plein de traits de vitesse et du fromage qui s’étire dans l’espace.',
    mode: 'bd',
    minAge: 7,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
    comicPanels: [
      'Case 1 : Un livreur attache un carton de pizza sur le dos d’une mini-fusée.',
      'Case 2 : Il traverse les nuages, frôle la Lune et rebondit sur un satellite.',
      'Case 3 : Il atterrit dans le jardin, cheveux en pétard : « Votre 4 fromages, encore chaude ! ».',
    ],
  },
  {
    id: 'comic-09',
    title: 'Le jeu vidéo qui déborde dans le salon',
    spark: 'Il ne fallait pas appuyer sur le bouton « Mode Réalité » de la manette.',
    carnageTip: 'Mélange des pixels carrés avec les vrais meubles du salon.',
    mode: 'bd',
    minAge: 9,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
    comicPanels: [
      'Case 1 : Deux joueurs s’affrontent sur la console, ultra concentrés.',
      'Case 2 : La télé tremble et des blocs pixelisés, pièces d’or et champignons jaillissent dans la pièce.',
      'Case 3 : Le chien saute sur un bloc mystère et gagne un chapeau de roi.',
    ],
  },
  {
    id: 'comic-10',
    title: 'L’entraînement manga trop intense',
    spark: 'Un héros veut apprendre la technique secrète du grand maître.',
    carnageTip: 'Utilise des traits d’action dynamiques façon manga en case 2 !',
    mode: 'bd',
    minAge: 9,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
    comicPanels: [
      'Case 1 : L’apprenti s’incline devant un vieux maître mystérieux au sommet d’une montagne.',
      'Case 2 : Le maître révèle le rouleau sacré avec une aura lumineuse incroyable.',
      'Case 3 : Sur le rouleau il est juste écrit : « Étape 1 : Range ta chambre. »',
    ],
  },
  {
    id: 'comic-11',
    title: 'Le canard qui veut devenir influenceur',
    spark: 'Une journée de tournage très mouvementée au bord de l’étang.',
    carnageTip: 'Dessine un petit trépied avec un smartphone et des grenouilles en régie.',
    mode: 'bd',
    minAge: 9,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
    comicPanels: [
      'Case 1 : Un canard met des lunettes stylées face à un téléphone : « Salut la team, aujourd’hui tuto plongeon ! ».',
      'Case 2 : Il glisse sur une feuille de nénuphar et fait un plat magistral dans la vase.',
      'Case 3 : Couvert d’algues sur la tête, il regarde l’écran : « 10 millions de vues ! ».',
    ],
  },
  {
    id: 'comic-12',
    title: 'La potion de croissance dans le potager',
    spark: 'Un apprenti sorcier voulait juste faire pousser une petite fraise.',
    carnageTip: 'Fais la fraise de la case 3 plus grande que la maison !',
    mode: 'bd',
    minAge: 6,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
    comicPanels: [
      'Case 1 : Un mini sorcier verse « juste une goutte » de potion qui brille sur une graine.',
      'Case 2 : Oups ! Le bouchon saute et toute la fiole tombe sur la terre.',
      'Case 3 : Toute la famille campe désormais à l’ombre d’une fraise géante de 12 mètres.',
    ],
  },
  {
    id: 'comic-13',
    title: 'Le dinosaure au contrôle de sécurité',
    spark: 'Un T-Rex essaie de partir en vacances en avion comme tout le monde.',
    carnageTip: 'Ses tout petits bras sont parfaits pour la comédie !',
    mode: 'bd',
    minAge: 6,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
    comicPanels: [
      'Case 1 : Un T-Rex en chemise à fleurs tire sa minuscule valise à roulettes à l’aéroport.',
      'Case 2 : Il essaie d’attraper son billet dans sa poche, mais ses petits bras n’y arrivent pas.',
      'Case 3 : L’hôtesse lui donne une pince attrape-tout et il embarque tout fier.',
    ],
  },
  {
    id: 'comic-14',
    title: 'Le voleur le plus maladroit du musée',
    spark: 'Mission impossible… surtout avec des lacets défaits.',
    carnageTip: 'Trace plein de rayons laser rouges croisés en case 1.',
    mode: 'bd',
    minAge: 9,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
    comicPanels: [
      'Case 1 : Un cambrioleur en tenue noire fait des acrobaties folles entre les rayons laser.',
      'Case 2 : Il attrape enfin le diamant, mais éternue gigantesquement : « ATCHOUM ! ».',
      'Case 3 : Il tombe dans une armure de chevalier pendant que le gardien lui tend un mouchoir.',
    ],
  },
  {
    id: 'comic-15',
    title: 'Le robot qui ne comprend pas les blagues',
    spark: 'Prendre une expression au pied de la lettre, c’est risqué.',
    carnageTip: 'Dessine des petits engrenages qui fument au-dessus de la tête du robot.',
    mode: 'bd',
    minAge: 8,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
    comicPanels: [
      'Case 1 : Un enfant dit à son robot domestique : « Garde un œil sur le gâteau ! ».',
      'Case 2 : Le robot réfléchit intensément : « BEEP BOOP. ORDRE COMPRIS. ».',
      'Case 3 : L’enfant revient et trouve le robot qui a dévissé son propre œil pour le poser sur le gâteau.',
    ],
  },
  {
    id: 'comic-16',
    title: 'La revanche du bonhomme de neige',
    spark: 'L’été arrive, mais ce bonhomme de neige refuse de fondre.',
    carnageTip: 'Ajoute des glaçons, un ventilateur et des lunettes de soleil !',
    mode: 'bd',
    minAge: 6,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
    comicPanels: [
      'Case 1 : Le soleil tape fort et le bonhomme de neige commence à transpirer des gouttes.',
      'Case 2 : Il file en courant vers la maison avec un plan diabolique dans les yeux.',
      'Case 3 : On le retrouve installé confortablement dans le frigo avec un jus d’orange et des lunettes noires.',
    ],
  },
  {
    id: 'comic-17',
    title: 'Match de foot dans la station spatiale',
    spark: 'Tirer un penalty en apesanteur, ça réserve des surprises.',
    carnageTip: 'Fais flotter les personnages la tête en bas !',
    mode: 'bd',
    minAge: 8,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
    comicPanels: [
      'Case 1 : Un astronaute prépare sa frappe du siècle devant une cage improvisée dans la fusée.',
      'Case 2 : Il frappe le ballon… mais c’est LUI qui part en toupie en arrière !',
      'Case 3 : Le ballon flotte tout doucement dans le but pendant que le gardien dérive au plafond.',
    ],
  },
  {
    id: 'comic-18',
    title: 'Le coiffeur pour monstres',
    spark: 'Même les créatures terrifiantes veulent une coupe tendance.',
    carnageTip: 'Donne au monstre une coupe complètement ridicule en case 3 !',
    mode: 'bd',
    minAge: 7,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
    comicPanels: [
      'Case 1 : Un yéti ultra poilu s’assoit sur le fauteuil du coiffeur : « Juste les pointes, s’il vous plaît ».',
      'Case 2 : Nuage géant de poils, ciseaux qui volent et tondeuse en surchauffe.',
      'Case 3 : Le yéti ressort avec une petite crête punk rose et fait un selfie ravi.',
    ],
  },
  {
    id: 'comic-19',
    title: 'La Battle d’Auras à la cantine',
    spark: 'Tout ça pour savoir qui aura le dernier yaourt au chocolat.',
    carnageTip: 'Dessine des éclairs et des plateaux qui lévitent tellement l’aura est puissante !',
    mode: 'bd',
    minAge: 8,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
    comicPanels: [
      'Case 1 : Deux élèves repèrent le tout dernier dessert en même temps — leurs yeux s’illuminent.',
      'Case 2 : Duel d’auras gigantesque ! Des flammes d’énergie et des éclairs font trembler les tables (+10 000 AURA).',
      'Case 3 : Pendant qu’ils se fixent, un tout petit chat passe calmement et mange le dessert (-10 000 AURA).',
    ],
  },
  {
    id: 'comic-20',
    title: 'Le Screamer qui se fait peur tout seul',
    spark: 'Même les monstres animatroniques ont parfois les chocottes.',
    carnageTip: 'Fais la case 2 en très gros plan dramatique !',
    mode: 'bd',
    minAge: 8,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
    comicPanels: [
      'Case 1 : Un monstre se cache dans le noir derrière une porte en chuchotant « Je vais lui faire le pire screamer ! ».',
      'Case 2 : Il bondit en criant « BOUUUH ! »… droit devant un grand miroir !',
      'Case 3 : Le monstre s’enfuit en hurlant de peur devant son propre reflet.',
    ],
  },
  {
    id: 'comic-21',
    title: 'La miniature YouTube la plus menteuse',
    spark: 'Ce qu’on voit sur la miniature vs ce qui se passe vraiment dans la vidéo.',
    carnageTip: 'Mets plein de flèches rouges et de « OMG ! » en case 1.',
    mode: 'bd',
    minAge: 8,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
    comicPanels: [
      'Case 1 : La miniature YouTube : tête choquée, 4 flèches rouges, un requin géant et « J’AI SURVÉCU À UN MONSTRE ! ».',
      'Case 2 : On clique sur Lecture : le youtubeur arrive au bord d’une minuscule bassine en plastique.',
      'Case 3 : Le « monstre » est un tout petit poisson rouge qui fait une bulle.',
    ],
  },
  {
    id: 'comic-22',
    title: 'Défi 24h dans le magasin de jouets',
    spark: 'Rester caché toute la nuit sans se faire repérer par le gardien.',
    carnageTip: 'Cache le personnage au milieu des peluches en case 2 !',
    mode: 'bd',
    minAge: 7,
    maxAge: 99,
    tiers: ['6-9', '10-12', '13-15', '16+'],
    comicPanels: [
      'Case 1 : Deux copains chuchotent face caméra : « 24h cachés ici, c’est parti ! ».',
      'Case 2 : Le gardien passe avec sa lampe torche devant une pile de peluches… dont une porte des baskets.',
      'Case 3 : Au matin, le gardien les applaudit et leur demande de passer dans la vidéo !',
    ],
  },
  {
    id: 'comic-23',
    title: 'Coincé dans les Backrooms du collège',
    spark: 'Il ne fallait pas ouvrir la porte mystérieuse au bout du couloir.',
    carnageTip: 'Dessine des murs jaunes à perte de vue avec des néons qui grésillent.',
    mode: 'bd',
    minAge: 10,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
    comicPanels: [
      'Case 1 : Un élève ouvre la porte des toilettes et tombe dans un couloir jaune infini.',
      'Case 2 : Une silhouette géante et flippante arrive au bout du couloir en faisant « BZZZT »…',
      'Case 3 : C’est juste le prof de sport qui lui tend un sifflet : « Tu as 10 tours de Backrooms à courir ! ».',
    ],
  },
  {
    id: 'comic-24',
    title: 'Le Clutch à 1 PV devant 100 000 viewers',
    spark: 'La pression maximale pendant le grand live de la soirée.',
    carnageTip: 'Ajoute le chat live qui explose de « W » en case 3 !',
    mode: 'bd',
    minAge: 9,
    maxAge: 99,
    tiers: ['10-12', '13-15', '16+'],
    comicPanels: [
      'Case 1 : Un gamer transpire à grosses gouttes devant son écran : il ne lui reste plus qu’1 PV face au Boss Final.',
      'Case 2 : Son chat saute soudain sur le clavier en plein combat : « NON PAS MAINTENANT ! ».',
      'Case 3 : La patte du chat déclenche le combo secret : « VICTOIRE ! » — le chat live devient fou.',
    ],
  },
];

export interface RotatingTwist {
  id: string;
  title: string;
  instruction: string;
}

export const ROTATING_SHEET_TWISTS: RotatingTwist[] = [
  {
    id: 'rot-01',
    title: 'Chapeau ou accessoire absurde',
    instruction: 'Ajoutez un chapeau improbable ou un objet délirant sur le dessin que vous venez de recevoir !',
  },
  {
    id: 'rot-02',
    title: 'Décor surprise en arrière-plan',
    instruction: 'Dessinez où se trouve cette scène (sur la Lune, dans un frigo, au skatepark, sous l’eau…).',
  },
  {
    id: 'rot-03',
    title: 'Bulle de dialogue hilarante',
    instruction: 'Ajoutez une grosse bulle de BD qui fait dire quelque chose de totalement inattendu au personnage !',
  },
  {
    id: 'rot-04',
    title: 'Un mini-compagnon rigolo',
    instruction: 'Ajoutez un petit animal, un alien ou un objet vivant qui observe la scène avec une drôle de tête.',
  },
  {
    id: 'rot-05',
    title: 'Effet spécial & mouvement',
    instruction: 'Ajoutez des éclairs, des traits de vitesse, de la fumée ou une grosse onomatopée (« BOOM ! », « SPLASH ! »).',
  },
  {
    id: 'rot-06',
    title: 'Catastrophe imminente',
    instruction: 'Ajoutez quelque chose qui est sur le point de tomber ou d’arriver par surprise dans la scène !',
  },
  {
    id: 'rot-07',
    title: 'Détail caché secret',
    instruction: 'Cachez un tout petit détail rigolo quelque part dans le dessin (une banane, un fantôme, un mini-œil…).',
  },
  {
    id: 'rot-08',
    title: 'Expression faciale amplifiée',
    instruction: 'Rendez les visages ou les objets encore plus expressifs : yeux géants, sourcils froncés, grand sourire !',
  },
  {
    id: 'rot-09',
    title: 'Mode Super-Pouvoir',
    instruction: 'Offrez un super-pouvoir visuel au sujet principal (ailes, cape, rayons laser, bottes à ressort…).',
  },
  {
    id: 'rot-10',
    title: 'Touche de couleur ou motifs',
    instruction: 'Ajoutez des rayures, des pois, des ombres ou une couleur éclatante sur une zone du dessin !',
  },
  {
    id: 'rot-11',
    title: 'Panneau ou écriteau',
    instruction: 'Glissez un panneau rigolo dans le décor (ex. : « Attention canards », « Sortie secours », « Interdit aux ninjas »).',
  },
  {
    id: 'rot-12',
    title: 'Le grand final !',
    instruction: 'Complétez le dessin pour lui donner une fin épique et ajoutez un titre drôle en haut de la feuille !',
  },
  {
    id: 'rot-13',
    title: 'Boost +10 000 AURA !',
    instruction: 'Ajoutez une énorme aura d’éclairs ou de flammes autour du personnage et écrivez « +10 000 AURA » !',
  },
  {
    id: 'rot-14',
    title: 'Flèche rouge YouTube',
    instruction: 'Entourez un détail du dessin en rouge et ajoutez une grosse flèche clickbait avec « OMG ! ».',
  },
  {
    id: 'rot-15',
    title: 'Screamer dans le coin',
    instruction: 'Faites surgir un monstre rigolo ou un animatronique qui fait « BOUH ! » depuis le bord de la feuille !',
  },
  {
    id: 'rot-16',
    title: 'Chat Live en folie',
    instruction: 'Ajoutez une mini barre de chat live sur le côté avec 3 commentaires drôles (« W », « -1000 aura », « GG ») !',
  },
];

export interface FunAwardOption {
  label: string;
  desc: string;
}

export const FUN_FAMILY_AWARDS: FunAwardOption[] = [
  {
    label: 'Prix du détail microscopique',
    desc: 'Pour le petit détail génial qu’on découvre en zoomant.',
  },
  {
    label: 'Prix du hors-sujet de génie',
    desc: 'Ce n’était pas prévu comme ça… mais c’est encore mieux !',
  },
  {
    label: 'Prix du personnage le plus louche',
    desc: 'Pour le regard ou la tête la plus bizarre de la table.',
  },
  {
    label: 'Prix « On dirait un Picasso »',
    desc: 'Un style tellement libre et assumé qu’il mérite un musée.',
  },
  {
    label: 'Prix de l’expression faciale ultime',
    desc: 'Les yeux, la bouche, les sourcils : tout raconte une histoire.',
  },
  {
    label: 'Prix du sauvetage dernière seconde',
    desc: 'Un coup de feutre magistral juste avant la fin du chrono !',
  },
  {
    label: 'Prix du meilleur accessoire',
    desc: 'Chapeau, lunettes, arme absurde ou déguisement inoubliable.',
  },
  {
    label: 'Prix du plot twist inattendu',
    desc: 'Personne n’avait vu venir cette chute !',
  },
  {
    label: 'Prix de la meilleure bulle / titre',
    desc: 'Trois mots bien placés qui ont fait rire toute la famille.',
  },
  {
    label: 'Prix zéro gomme assumé',
    desc: 'Une rature transformée en coup de maître créatif.',
  },
  {
    label: 'Prix du décor le plus fou',
    desc: 'Un arrière-plan rempli de vie et de surprises.',
  },
  {
    label: 'Prix du carnage total',
    desc: 'Le dessin le plus explosif, nerveux et déchaîné de la manche !',
  },
  {
    label: 'Prix du duo improbable',
    desc: 'Pour la rencontre la plus absurde entre deux idées.',
  },
  {
    label: 'Prix du trait supersonique',
    desc: 'Incroyable d’avoir réussi à dessiner autant en si peu de temps.',
  },
  {
    label: 'Prix +10 000 AURA',
    desc: 'Pour le dessin avec le plus de charisme, de style et d’énergie pure !',
  },
  {
    label: 'Prix -10 000 AURA (le plus drôle)',
    desc: 'Pour la catastrophe ou la situation la plus gênante et hilarante.',
  },
  {
    label: 'Prix Meilleure Miniature YouTube',
    desc: 'On cliquerait direct sur cette vidéo — 10 millions de vues garanties !',
  },
  {
    label: 'Prix du Meilleur Screamer',
    desc: 'Le monstre ou la surprise qui nous a le plus fait sursauter (de rire).',
  },
];

export function pickComicPromptsForAges(
  ages: number[],
  count: number,
  excludeIds: string[] = []
): DrawingPrompt[] {
  const youngest = ages.length > 0 ? Math.min(...ages) : 10;
  const excludeSet = new Set(excludeIds);
  const customComics = loadCustomPrompts().filter((p) => Boolean(p.comicPanels));
  const allComics = [...customComics, ...COMIC_3_PANEL_PROMPTS];

  let pool = allComics.filter(
    (p) => p.minAge <= youngest + 1 && !excludeSet.has(p.id)
  );
  if (pool.length < count) {
    pool = allComics.filter((p) => !excludeSet.has(p.id));
  }
  if (pool.length < count) {
    pool = [...allComics];
  }

  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

export function pickRotatingTwist(turnIndex: number, excludeIds: string[] = []): RotatingTwist {
  const excludeSet = new Set(excludeIds);
  const available = ROTATING_SHEET_TWISTS.filter((t) => !excludeSet.has(t.id));
  const pool = available.length > 0 ? available : ROTATING_SHEET_TWISTS;
  return pool[turnIndex % pool.length] ?? ROTATING_SHEET_TWISTS[0];
}

export function pickRandomFunAwards(count = 2, excludeLabels: string[] = []): FunAwardOption[] {
  const excludeSet = new Set(excludeLabels);
  let pool = FUN_FAMILY_AWARDS.filter((a) => !excludeSet.has(a.label));
  if (pool.length < count) {
    pool = [...FUN_FAMILY_AWARDS];
  }
  return [...pool].sort(() => Math.random() - 0.5).slice(0, count);
}
