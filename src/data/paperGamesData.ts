export interface DictatedSubject {
  id: string;
  word: string;
  category: string;
  difficulty: 'Facile' | 'Moyen' | 'Malin';
  shapeHints: [string, string, string, string];
}

export interface CadavreExquisTheme {
  id: string;
  part: 'head' | 'body' | 'feet';
  prompt: string;
}

export const DICTATED_DRAWING_SUBJECTS: DictatedSubject[] = [
  {
    id: 'dic-01',
    word: 'Une fusée spatiale',
    category: 'Espace',
    difficulty: 'Facile',
    shapeHints: [
      'Un grand rectangle vertical (ou ovale allongé) au milieu de la feuille.',
      'Un triangle pointu posé juste au-dessus du rectangle.',
      'Deux petits triangles collés en bas à gauche et à droite comme des ailerons.',
      'Un rond au centre (hublot) et des zigzags qui sortent tout en bas.',
    ],
  },
  {
    id: 'dic-02',
    word: 'Un robot rigolo',
    category: 'Science-fiction',
    difficulty: 'Facile',
    shapeHints: [
      'Un grand carré au milieu de la feuille, et un carré plus petit posé juste dessus.',
      'Une petite tige verticale tout en haut avec un rond au bout.',
      'Deux ronds côte à côte dans le petit carré et un petit rectangle plat dessous.',
      'Deux rectangles sur les côtés et deux rectangles tout en bas pour le tenir debout.',
    ],
  },
  {
    id: 'dic-03',
    word: 'Un château fort',
    category: 'Lieu',
    difficulty: 'Facile',
    shapeHints: [
      'Un grand rectangle horizontal en bas de la feuille.',
      'Deux rectangles verticaux plus hauts collés à gauche et à droite.',
      'Deux triangles pointus posés au sommet de chaque tour, avec des petits fanions.',
      'Une grande arche (demi-cercle) en bas au milieu et des créneaux carrés en haut du mur.',
    ],
  },
  {
    id: 'dic-04',
    word: 'Un cactus en pot',
    category: 'Nature',
    difficulty: 'Facile',
    shapeHints: [
      'Un trapèze (plus large en haut qu’en bas) posé en bas au centre.',
      'Un grand ovale vertical épais qui sort du milieu du trapèze.',
      'Deux formes en L arrondies qui partent à gauche et à droite vers le haut.',
      'Plein de petits traits courts tout autour et une petite fleur tout au sommet.',
    ],
  },
  {
    id: 'dic-05',
    word: 'Un gâteau d’anniversaire',
    category: 'Nourriture',
    difficulty: 'Facile',
    shapeHints: [
      'Un large rectangle horizontal en bas, puis un rectangle un peu plus petit empilé dessus.',
      'Une ligne ondulée (vagues) qui longe le bord supérieur de chaque rectangle.',
      'Trois ou quatre petits bâtons verticaux plantés tout en haut.',
      'Une petite forme de goutte pointue posée au bout de chaque bâton.',
    ],
  },
  {
    id: 'dic-06',
    word: 'Un hibou perché',
    category: 'Animal',
    difficulty: 'Moyen',
    shapeHints: [
      'Un gros ovale vertical au centre, posé sur un long trait horizontal épais.',
      'Deux grands ronds côte à côte dans le haut de l’ovale, avec un point au milieu de chacun.',
      'Un petit triangle pointe vers le bas coincé entre les deux ronds.',
      'Deux petites touffes pointues sur le sommet et deux demi-ovales sur les côtés.',
    ],
  },
  {
    id: 'dic-07',
    word: 'Un sous-marin',
    category: 'Véhicule',
    difficulty: 'Moyen',
    shapeHints: [
      'Un gros ovale horizontal (comme un gros ballon de rugby) au milieu de la feuille.',
      'Un petit rectangle posé sur le dos de l’ovale, surmonté d’un tube courbé en forme de canne.',
      'Trois petits ronds alignés horizontalement au centre du gros ovale.',
      'Deux petites pales à l’arrière et plein de ronds qui montent vers le haut de la feuille.',
    ],
  },
  {
    id: 'dic-08',
    word: 'Une tortue marine',
    category: 'Animal',
    difficulty: 'Facile',
    shapeHints: [
      'Un grand demi-cercle posé à plat, ou un gros ovale, au centre de la feuille.',
      'Des petits hexagones ou taches dessinés à l’intérieur de cette grande forme.',
      'Un petit rond qui dépasse à droite (avec un point et un sourire) et un mini triangle à gauche.',
      'Quatre petites formes arrondies qui dépassent en dessous.',
    ],
  },
  {
    id: 'dic-09',
    word: 'Un fantôme gentil',
    category: 'Magie',
    difficulty: 'Facile',
    shapeHints: [
      'Une grande arche (comme un U à l’envers) qui prend le milieu de la feuille.',
      'Relie les deux bas avec une ligne en vagues pointues ou arrondies.',
      'Deux grands ovales noirs côte à côte dans le haut et un rond ouvert dessous.',
      'Deux petites bosses arrondies qui ressortent sur les côtés.',
    ],
  },
  {
    id: 'dic-10',
    word: 'Une montgolfière',
    category: 'Véhicule',
    difficulty: 'Facile',
    shapeHints: [
      'Un très grand rond (ou forme d’ampoule) dans la moitié haute de la feuille.',
      'Des lignes courbes verticales qui partent du sommet jusqu’en bas du grand rond.',
      'Un petit carré placé un peu plus bas, bien centré.',
      'Deux traits fins qui relient le bas du grand rond aux coins du petit carré.',
    ],
  },
  {
    id: 'dic-11',
    word: 'Un phare au bord de l’eau',
    category: 'Lieu',
    difficulty: 'Moyen',
    shapeHints: [
      'Un grand trapèze très haut et étroit (plus large en bas) posé sur une bosse arrondie.',
      'Des rayures horizontales espacées du bas jusqu’en haut du grand trapèze.',
      'Un petit carré vitré au sommet, recouvert d’un petit toit en triangle.',
      'Deux grands faisceaux en triangles qui partent du sommet vers la gauche et la droite, et des vagues en bas.',
    ],
  },
  {
    id: 'dic-12',
    word: 'Une pieuvre souriante',
    category: 'Animal',
    difficulty: 'Moyen',
    shapeHints: [
      'Un gros rond un peu allongé placé en haut au centre.',
      'Deux grands yeux ronds et un grand sourire dans le bas de ce rond.',
      'Six à huit longs rubans ondulés qui partent du bas dans toutes les directions.',
      'Des tout petits ronds collés le long de ces rubans.',
    ],
  },
  {
    id: 'dic-13',
    word: 'Une part de pizza',
    category: 'Nourriture',
    difficulty: 'Facile',
    shapeHints: [
      'Un grand triangle pointé vers le bas (ou vers la droite).',
      'Un boudin épais et arrondi le long du bord le plus court du triangle.',
      'Cinq ou six petits ronds répartis à l’intérieur du triangle.',
      'Quelques petits gouttes qui dégoulinent sur les côtés du triangle.',
    ],
  },
  {
    id: 'dic-14',
    word: 'Un bonhomme de neige',
    category: 'Hiver',
    difficulty: 'Facile',
    shapeHints: [
      'Un grand rond en bas, un rond moyen dessus et un plus petit rond tout en haut.',
      'Un petit triangle pointu qui dépasse vers la droite au milieu du petit rond.',
      'Trois points alignés verticalement dans le rond du milieu et deux branches fines sur les côtés.',
      'Un rectangle plat surmonté d’un carré tout au sommet.',
    ],
  },
  {
    id: 'dic-15',
    word: 'Un volcan en éruption',
    category: 'Nature',
    difficulty: 'Facile',
    shapeHints: [
      'Un grand trapèze large en bas et coupé plat tout en haut (comme une montagne sans pointe).',
      'Des coulées en vagues qui redescendent le long des pentes depuis le haut.',
      'Un gros nuage bouffi qui jaillit au-dessus du sommet.',
      'Des petits cailloux et des points qui volent tout autour du nuage.',
    ],
  },
  {
    id: 'dic-16',
    word: 'Une voiture de course',
    category: 'Véhicule',
    difficulty: 'Moyen',
    shapeHints: [
      'Un long rectangle bas et arrondi à l’avant, avec deux grands cercles en bas (avec un petit rond au centre).',
      'Une petite bulle arrondie posée sur le dessus du rectangle.',
      'Un petit aileron en L qui dépasse à l’arrière.',
      'Un gros numéro écrit sur le côté et trois traits horizontaux derrière pour la vitesse.',
    ],
  },
  {
    id: 'dic-17',
    word: 'Un escargot géant',
    category: 'Animal',
    difficulty: 'Facile',
    shapeHints: [
      'Une forme allongée et plate en bas, qui remonte légèrement à droite.',
      'Un gros rond posé sur son dos, rempli d’une grande spirale qui tourne vers le centre.',
      'Deux petites tiges fines qui partent du haut de la droite avec un petit rond au bout de chacune.',
      'Un petit sourire et un brin d’herbe devant lui.',
    ],
  },
  {
    id: 'dic-18',
    word: 'Un casque de chevalier',
    category: 'Costume',
    difficulty: 'Malin',
    shapeHints: [
      'Un grand ovale (ou dôme arrondi en haut et plat en bas) au milieu de la feuille.',
      'Une fente horizontale étroite au milieu et une ligne verticale qui forme un T.',
      'Des petits points alignés en bas de chaque côté (pour respirer).',
      'Une grande plume courbée et touffue qui part du sommet vers l’arrière.',
    ],
  },
  {
    id: 'dic-19',
    word: 'Un parapluie sous la pluie',
    category: 'Objet',
    difficulty: 'Facile',
    shapeHints: [
      'Un grand demi-cercle dans le haut de la feuille.',
      'Relie ses deux extrémités par trois ou quatre petits ponts (arcs) vers le haut.',
      'Un long trait vertical qui descend du centre et finit en crochet (comme un J).',
      'Des petites gouttes obliques qui tombent tout autour dans le ciel.',
    ],
  },
  {
    id: 'dic-20',
    word: 'Une soucoupe volante',
    category: 'Espace',
    difficulty: 'Facile',
    shapeHints: [
      'Un très large ovale tout plat au centre de la feuille.',
      'Un demi-cercle transparent posé juste au milieu sur le dessus.',
      'Quatre petits ronds lumineux alignés sur la bande du milieu.',
      'Un grand cône lumineux en pointillés qui descend vers le bas de la feuille.',
    ],
  },
  {
    id: 'dic-21',
    word: 'Un coffre au trésor',
    category: 'Objet',
    difficulty: 'Moyen',
    shapeHints: [
      'Un rectangle horizontal en bas et un demi-ovale posé au-dessus (un peu ouvert).',
      'Deux bandes verticales qui traversent tout le coffre et un petit cadenas carré au centre.',
      'Plein de petits ronds empilés qui débordent à l’intérieur.',
      'Quelques petites étoiles brillantes autour pour montrer que ça brille.',
    ],
  },
  {
    id: 'dic-22',
    word: 'Un manchot (pingouin)',
    category: 'Animal',
    difficulty: 'Facile',
    shapeHints: [
      'Un grand ovale vertical au centre, avec un ovale plus petit dessiné à l’intérieur.',
      'Deux formes en goutte collées de chaque côté qui pointent vers le bas.',
      'Deux petits points pour les yeux et un petit losange (ou triangle) au milieu du visage.',
      'Deux petites formes en éventail (ou petits triangles) tout en bas.',
    ],
  },
  {
    id: 'dic-23',
    word: 'Un casque audio (écouteurs)',
    category: 'Musique',
    difficulty: 'Facile',
    shapeHints: [
      'Un grand arc en forme de fer à cheval (ou U à l’envers) bien épais.',
      'Deux gros ovales verticaux accrochés aux deux bouts de l’arc.',
      'Un rectangle fin collé à l’intérieur de chaque gros ovale.',
      'Deux petites notes de musique qui flottent juste à côté.',
    ],
  },
  {
    id: 'dic-24',
    word: 'Un vélo',
    category: 'Véhicule',
    difficulty: 'Malin',
    shapeHints: [
      'Deux grands ronds identiques en bas, bien espacés à gauche et à droite.',
      'Deux triangles reliés qui forment un losange entre les centres des deux ronds.',
      'Un petit triangle plat posé sur une tige au milieu, et une tige courbée à droite pour les mains.',
      'Quelques rayons qui partent du centre de chaque grand rond.',
    ],
  },
  {
    id: 'dic-25',
    word: 'Une glace à 3 boules',
    category: 'Nourriture',
    difficulty: 'Facile',
    shapeHints: [
      'Un grand triangle pointu vers le bas, rempli d’un quadrillage en diagonale.',
      'Deux gros ronds collés côte à côte posés sur le bord haut du triangle.',
      'Un troisième gros rond posé juste au-dessus entre les deux autres.',
      'Une petite boule avec une tige courbée tout au sommet, et un petit biscuit planté sur le côté.',
    ],
  },
  {
    id: 'dic-26',
    word: 'Un avion à hélice',
    category: 'Véhicule',
    difficulty: 'Moyen',
    shapeHints: [
      'Un grand ovale très allongé horizontalement (plus épais devant, fin derrière).',
      'Deux grands rectangles arrondis qui sortent du milieu vers le haut et vers le bas (en perspective).',
      'Un petit aileron en triangle à l’arrière.',
      'Une petite croix ou deux pales qui tournent tout à l’avant, et un petit rond pour le pilote.',
    ],
  },
  {
    id: 'dic-27',
    word: 'Un champignon magique',
    category: 'Nature',
    difficulty: 'Facile',
    shapeHints: [
      'Un gros pied en cylindre un peu bombé en bas au centre.',
      'Un très grand demi-cercle bombé posé dessus comme un grand chapeau.',
      'Cinq ou six gros ronds (taches) posés sur le chapeau.',
      'Une petite porte arrondie dessinée en bas du pied et deux brins d’herbe autour.',
    ],
  },
  {
    id: 'dic-28',
    word: 'Une guitare électrique',
    category: 'Musique',
    difficulty: 'Malin',
    shapeHints: [
      'Une forme de gros 8 un peu pointu en bas de la feuille (ou en diagonale).',
      'Un long rectangle tout fin qui part du haut de cette forme.',
      'Un petit rectangle penché au bout avec 6 mini points sur le côté.',
      'Quatre traits droits tendus tout le long et trois petits boutons ronds en bas.',
    ],
  },
];

export const CADAVRE_HEAD_PROMPTS: string[] = [
  'Tête de robot qui bugue avec des étincelles',
  'Tête de chat ninja avec un bandeau',
  'Tête de grand-mère pirate avec un perroquet',
  'Tête de dinosaure avec des lunettes de soleil',
  'Tête d’alien à 3 yeux très surpris',
  'Tête de sorcier avec un chapeau géant rempli d’étoiles',
  'Tête de burger géant qui sourit',
  'Tête de licorne rockstar avec une crête punk',
  'Tête de chevalier dont la visière est coincée',
  'Tête de poulpe avec une couronne de roi',
  'Tête de savant fou aux cheveux électrisés',
  'Tête de grenouille super-héros avec un masque',
];

export const CADAVRE_BODY_PROMPTS: string[] = [
  'Torse en armure médiévale avec un sac à dos fusée',
  'Corps en tutu de danseuse avec des bras ultra musclés',
  'Buste de cosmonaute qui tient une guitare électrique',
  'Corps de sirène avec une veste de survêtement',
  'Buste de chef cuisinier qui jongle avec des pizzas',
  'Corps en bouée flamant rose avec une cape de super-héros',
  'Torse de squelette qui porte un pull de Noël rigolo',
  'Corps de robot à 4 bras qui tient des pinceaux',
  'Buste en costume-cravate avec des ailes de papillon géantes',
  'Corps de tortue avec une carapace pleine d’autocollants',
  'Torse de ninja qui tient un énorme parapluie',
  'Corps de momie avec des bandages qui s’envolent',
];

export const CADAVRE_FEET_PROMPTS: string[] = [
  'Jambes sur un skateboard volant au-dessus d’un volcan',
  'Pattes de poulet géantes avec des baskets fluo',
  'Tentacules de pieuvre qui font du ski sur la neige',
  'Roues de monster-truck qui écrasent des bonbons',
  'Bottes de pirate debout sur une mini île déserte',
  'Pattes de grenouille en train de rebondir sur un trampoline',
  'Pieds en palmes de plongée sur la Lune',
  'Jambes sur des ressorts géants dans un champ de champignons',
  'Patins à roulettes avec des flammes qui sortent derrière',
  'Chaussures de clown géantes sur un fil de funambule',
  'Queue de sirène qui sort d’une baignoire à bulles',
  'Sabots de cheval sur une trottinette turbo',
];
