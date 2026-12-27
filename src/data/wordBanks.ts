import { WordCategory } from '../types';
import { EXTRA_WORDS_FOR_EXISTING_CATEGORIES } from './wordBanksExtraExisting';
import { NEW_CATEGORY_WORDS } from './wordBanksNewCategories';

export const WORD_CATEGORY_LABELS: Record<WordCategory, string> = {
  all: 'Tout mélangé',
  animal: 'Animaux & Créatures',
  adjectif: 'Adjectifs & États',
  objet: 'Objets & Gadgets',
  personnage: 'Personnages & Métiers',
  celebrites: 'Personnages célèbres',
  tendances: 'Tendances, YouTube & Auras',
  manga: 'Héros Manga & Anime',
  bd: 'Héros BD & Comics',
  jeux_video: 'Jeux Vidéo',
  cinema_series: 'Cinéma, Séries & Dessins Animés',
  mythologie: 'Mythologie, Monstres & Légendes',
  sport: 'Sports, Jeux & Compétitions',
  musique: 'Musique, Instruments & Concerts',
  espace_scifi: 'Espace, Robots & Science-Fiction',
  magie_fantasy: 'Magie, Potions & Royaumes',
  maison_ecole: 'École, Maison & Vie Quotidienne',
  emotions_expressions: 'Émotions, Grimaces & Expressions',
  action: 'Actions & Situations',
  nourriture: 'Nourriture & Gourmandises',
  lieu: 'Lieux & Décors',
  vehicule: 'Véhicules & Transports',
  costume: 'Costumes & Accessoires',
  nature: 'Nature & Phénomènes',
  style: 'Styles & Univers',
};

const RAW_BANKS: Record<keyof typeof EXTRA_WORDS_FOR_EXISTING_CATEGORIES, string[]> = {
  animal: [
    'Canard', 'Chat', 'Dragon', 'Requin', 'Panda', 'Lama', 'Pieuvre', 'Renard', 'Pigeon', 'Hibou',
    'Escargot', 'Gorille', 'Tigre', 'Baleine', 'Hérisson', 'T-Rex', 'Manchot', 'Koala', 'Caméléon', 'Crabe',
    'Loup', 'Hamster', 'Poule', 'Raton laveur', 'Éléphant', 'Flamant rose', 'Crocodile', 'Grenouille', 'Capybara', 'Axolotl',
    'Girafe', 'Zèbre', 'Kangourou', 'Paresseux', 'Orque', 'Dauphin', 'Toucan', 'Perroquet', 'Corbeau', 'Aigle',
    'Tortue', 'Méduse', 'Hippocampe', 'Sanglier', 'Cerf', 'Ours polaire', 'Panthère', 'Guépard', 'Chauve-souris', 'Abeille',
    'Mante religieuse', 'Scarabée', 'Singe', 'Chèvre', 'Mouton', 'Teckel', 'Carlin', 'Shiba Inu', 'Chihuahua', 'Husky',
    'Chat sphynx', 'Chat noir', 'Furet', 'Loutre', 'Castor', 'Écureuil', 'Marmotte', 'Blaireau', 'Taupe', 'Souris',
    'Lapin', 'Lièvre', 'Biche', 'Élan', 'Renne', 'Bison', 'Yack', 'Chameau', 'Dromadaire', 'Alpaga',
    'Hippopotame', 'Rhinocéros', 'Lion', 'Lionne', 'Lynx', 'Puma', 'Jaguar', 'Ours brun', 'Panda roux', 'Suricate',
    'Lémurien', 'Orang-outan', 'Chimpanzé', 'Babouin', 'Paon', 'Autruche', 'Pélican', 'Mouette', 'Cygne', 'Oie',
    'Dinde', 'Coq', 'Poussin', 'Colibri', 'Pic-vert', 'Faucon', 'Vautour', 'Chouette', 'Crapaud', 'Salamandre',
    'Iguane', 'Gecko', 'Cobra', 'Python', 'Tricératops', 'Stégosaure', 'Ptérodactyle', 'Diplodocus', 'Mammouth', 'Tigre à dents de sabre',
    'Narval', 'Morse', 'Phoque', 'Otarie', 'Raie manta', 'Poisson-clown', 'Poisson-globe', 'Espadon', 'Homard', 'Crevette',
    'Étoile de mer', 'Calmar géant', 'Kraken', 'Phénix', 'Griffon', 'Pégase', 'Hydre', 'Basilic', 'Yéti', 'Monstre du Loch Ness',
    'Papillon', 'Libellule', 'Coccinelle', 'Fourmi', 'Sauterelle', 'Araignée', 'Scorpion', 'Mille-pattes', 'Chenille', 'Luciole',
  ],
  adjectif: [
    'Géant', 'Minuscule', 'En panique', 'Furieux', 'Invisible', 'Gluant', 'Électrique', 'Royal', 'Maladroit', 'Endormi',
    'Cosmique', 'Déguisé', 'Gonflable', 'Rebelle', 'Mignon', 'Mutant', 'Pixelisé', 'Flottant', 'Gelé', 'Explosif',
    'Timide', 'Hypnotisé', 'Futuriste', 'Fâché', 'Rayé', 'Magique', 'Fluorescent', 'Cyborg', 'En retard', 'En pyjama',
    'Très fier', 'Suspect', 'Épuisé', 'Légendaire', 'Gourmand', 'Acrobatique', 'Élastique', 'Volant', 'En cristal', 'En papier',
    'En carton', 'Hyperactif', 'Moustachu', 'À paillettes', 'Préhistorique', 'Vénéneux', 'Holographique', 'Bavard', 'En vacances', 'Sans gravité',
    'Ultra stylé', 'Tout carré', 'Tout rond', 'Tout mou', 'Très grand', 'Minuscule et féroce', 'Bionique', 'Magnétique', 'Radioactif', 'Fantomatique',
    'Solaire', 'Lunaire', 'Arc-en-ciel', 'En or massif', 'En chocolat', 'En gelée', 'En LEGO', 'En peluche', 'En bois', 'En pierre',
    'En métal', 'En feu', 'En glace', 'En nuage', 'En verre', 'En mousse', 'En caoutchouc', 'Décoiffé', 'Ébouriffé', 'Chauve',
    'Barbu', 'À lunettes', 'À pois', 'À carreaux', 'Camouflé', 'Brillant', 'Étincelant', 'Fumant', 'Trempé', 'Tout poussiéreux',
    'Très riche', 'Très curieux', 'Très concentré', 'Choqué', 'Mort de rire', 'Vexé', 'Jaloux', 'Amoureux', 'Héroïque', 'Grognon',
    'Zen', 'Stressé', 'Super rapide', 'Ultra lent', 'Génial', 'Bizarre', 'Mystérieux', 'Secret', 'Oublié', 'Maudit',
    'Enchanté', 'Acrobate', 'Mélomane', 'Champion', 'Débutant', 'Expert', 'Clandestin', 'Farceur', 'Rêveur', 'Tête en l’air',
    'Surdimensionné', 'Miniature', 'Inversé', 'Transparent', 'Phosphorescent', 'Chromé', 'Rétro', 'Vintage', 'Punk', 'Disco',
    'Glacial', 'Brûlant', 'Aérodynamique', 'Bricolé', 'Recyclé', 'Mécanique', 'Automatique', 'Téléguidé', 'Infini', 'Improbable',
  ],
  objet: [
    'Skateboard', 'Parapluie', 'Aspirateur', 'Grille-pain', 'Baskets', 'Guitare', 'Fusée', 'Couronne', 'Manette', 'Valise',
    'Trampoline', 'Télécommande', 'Chaussette', 'Trottinette', 'Sac à dos', 'Lampe magique', 'Catapulte', 'Vélo', 'Réveil', 'Micro-ondes',
    'Crayon', 'Bateau', 'Avion', 'Cactus', 'Nuage', 'Éclair', 'Jetpack', 'Sabre laser', 'Casque audio', 'Jumelles',
    'Boussole', 'Coffre au trésor', 'Planche de surf', 'Ballon de basket', 'Baguette magique', 'Grimoire', 'Appareil photo', 'Télescope', 'Machine à remonter le temps', 'Tondeuse',
    'Caddie', 'Baignoire', 'Canapé', 'Robot mixeur', 'Extincteur', 'Mégaphone', 'Drone', 'Sous-marin', 'Montgolfière', 'Parachute',
    'Pelle mécanique', 'Tente de camping', 'Batterie de musique', 'Piano', 'Trompette', 'Violon', 'Synthétiseur', 'Microphone', 'Enceinte géante', 'Platine DJ',
    'Console portable', 'Casque VR', 'Ordinateur portable', 'Tablette', 'Imprimante 3D', 'Clé USB géante', 'Batterie externe', 'Lampe torche', 'Lanterne', 'Bougie',
    'Sablier', 'Horloge coucou', 'Miroir magique', 'Loupe', 'Microscope', 'Éprouvette', 'Fiole de potion', 'Chaudron', 'Balai volant', 'Tapis volant',
    'Bouclier', 'Épée en mousse', 'Arc et flèches', 'Boomerang', 'Frisbee', 'Yo-yo', 'Toupie', 'Cerf-volant', 'Ballon de foot', 'Raquette de tennis',
    'Gants de boxe', 'Haltères', 'Roller', 'Patins à glace', 'Skis', 'Snowboard', 'Luge', 'Bouée flamant', 'Pistolet à eau', 'Épuisette',
    'Canne à pêche', 'Arrosoir', 'Brouette', 'Échelle', 'Marteau', 'Scie', 'Clé à molette', 'Boîte à outils', 'Ruban adhésif', 'Ciseaux géants',
    'Tube de colle', 'Pinceau géant', 'Palette de peinture', 'Carnet de croquis', 'Gomme géante', 'Règle', 'Compas', 'Globe terrestre', 'Carte au trésor', 'Longue-vue',
    'Sifflet', 'Clochette', 'Tambour', 'Cadenas', 'Trousseau de clés', 'Tirelire', 'Pièce d’or', 'Diamant géant', 'Bocal', 'Thermos',
    'Théière', 'Cafetière', 'Poêle à frire', 'Rouleau à pâtisserie', 'Fouet de cuisine', 'Ventilateur', 'Radiateur', 'Machine à laver', 'Frigo', 'Distributeur de bonbons',
  ],
  personnage: [
    'Ange', 'Pirate', 'Ninja', 'Fantôme', 'Robot', 'Chevalier', 'Sorcier', 'Vampire', 'Alien', 'Samouraï',
    'Sirène', 'Squelette', 'Fée', 'Roi', 'Super-héros', 'Détective', 'Astronaute', 'Monstre', 'Savant fou', 'Viking',
    'Espion', 'Zombie', 'Licorne', 'Clown', 'Pharaon', 'Momie', 'Loup-garou', 'Génie de la lampe', 'Chef cuisinier', 'Pompier',
    'Cow-boy', 'Gladiateur', 'Alchimiste', 'Explorateur', 'Magicien', 'Lutin farceur', 'Troll', 'Gobelin', 'Centaure', 'Cyclope',
    'Cyborg', 'DJ', 'Skateur', 'Pizzaiolo', 'Facteur', 'Archéologue', 'Pilote de course', 'Reine', 'Princesse rebelle', 'Prince maladroit',
    'Bouffon du roi', 'Mousquetaire', 'Corsaire', 'Capitaine', 'Matelot', 'Plongeur', 'Surfeur', 'Alpiniste', 'Parachutiste', 'Aviateur',
    'Cosmonaute', 'Chasseur de trésors', 'Gardien de phare', 'Garde forestier', 'Bûcheron', 'Jardinier', 'Fleuriste', 'Apiculteur', 'Vétérinaire', 'Biologiste',
    'Inventeur', 'Bricoleur', 'Mécanicien', 'Horloger', 'Forgeron', 'Boulanger', 'Pâtissier', 'Glacier', 'Barista', 'Serveur',
    'Artiste peintre', 'Sculpteur', 'Dessinateur de BD', 'Photographe', 'Cinéaste', 'Acteur', 'Cascadeur', 'Acrobate', 'Jongleur', 'Funambule',
    'Dompteur', 'Ventriloque', 'Rockstar', 'Rappeur', 'Chef d’orchestre', 'Danseur de breakdance', 'Boxeur', 'Karatéka', 'Judoka', 'Escrimeur',
    'Archer', 'Footballeur', 'Basketteur', 'Tennisman', 'Cycliste', 'Voleur gentleman', 'Hacker', 'Super-vilain', 'Homme invisible', 'Géant gentil',
    'Nain mineur', 'Elfe', 'Druide', 'Barde', 'Paladin', 'Nécromancien', 'Valkyrie', 'Spationaute', 'Androïde', 'Voyageur du temps',
  ],
  celebrites: [
    'Michael Jackson', 'Freddie Mercury', 'Elvis Presley', 'Bob Marley', 'John Lennon', 'Daft Punk', 'Stromae', 'Angèle', 'Maître Gims', 'Soprano',
    'Orelsan', 'Bigflo & Oli', 'Aya Nakamura', 'Taylor Swift', 'Billie Eilish', 'Bruno Mars', 'Ed Sheeran', 'Dua Lipa', 'Beyoncé', 'Rihanna',
    'Lady Gaga', 'Eminem', 'Shakira', 'Mozart', 'Beethoven', 'Bach', 'Léonard de Vinci', 'Pablo Picasso', 'Vincent Van Gogh', 'Frida Kahlo',
    'Salvador Dalí', 'Claude Monet', 'Banksy', 'Albert Einstein', 'Marie Curie', 'Isaac Newton', 'Nikola Tesla', 'Galilée', 'Charles Darwin', 'Stephen Hawking',
    'Thomas Pesquet', 'Neil Armstrong', 'Cléopâtre', 'Jules César', 'Napoléon', 'Jeanne d’Arc', 'Louis XIV', 'Charlemagne', 'Christophe Colomb', 'Marco Polo',
    'Charlie Chaplin', 'Mister Bean', 'Louis de Funès', 'Omar Sy', 'Jean Dujardin', 'Kylian Mbappé', 'Lionel Messi', 'Cristiano Ronaldo', 'Zinedine Zidane', 'Antoine Griezmann',
    'Olivier Giroud', 'Neymar', 'Erling Haaland', 'Pelé', 'Teddy Riner', 'Léon Marchand', 'Tony Parker', 'Victor Wembanyama', 'Michael Jordan', 'LeBron James',
    'Stephen Curry', 'Usain Bolt', 'Rafael Nadal', 'Roger Federer', 'Novak Djokovic', 'Serena Williams', 'Simone Biles', 'Lewis Hamilton', 'Charles Leclerc', 'Max Verstappen',
    'Antoine Dupont', 'Bruce Lee', 'Jackie Chan', 'Dwayne Johnson', 'Tom Holland', 'Zendaya', 'Robert Downey Jr.', 'Johnny Depp', 'Jack Sparrow', 'Harry Potter',
    'Hermione Granger', 'Gandalf', 'Dark Vador', 'Yoda', 'Chewbacca', 'E.T.', 'Willy Wonka', 'Mercredi Addams', 'Indiana Jones', 'Marty McFly',
    'Squeezie', 'Inoxtag', 'Michou', 'Amixem', 'Cyprien', 'Mcfly & Carlito', 'MrBeast', 'Gotaga', 'Léna Situations', 'Tibo InShape',
    'Cyril Lignac', 'Philippe Etchebest', 'Gordon Ramsay', 'Steve Jobs', 'Walt Disney', 'Hayao Miyazaki', 'Stan Lee', 'Hergé', 'Albert Uderzo', 'Roi Arthur',
  ],
  manga: [
    'Naruto', 'Luffy', 'Son Goku', 'Pikachu', 'Totoro', 'Tanjiro', 'Nezuko', 'Chopper', 'Zoro', 'Gojo Satoru',
    'Deku', 'Doraemon', 'Sailor Moon', 'Vegeta', 'Sanji', 'Killua', 'Gon', 'Saitama', 'Eren', 'Livaï',
    'Chihiro', 'Sans-Visage', 'Évoli', 'Dracaufeu', 'Rondoudou', 'Kirby', 'Astro Boy', 'Anya Forger', 'Pochita', 'Sasuke',
    'Kakashi', 'Nami', 'Usopp', 'Brook', 'Shanks', 'Piccolo', 'Trunks', 'Bulma', 'Zenitsu', 'Inosuke',
    'Yuji Itadori', 'Sukuna', 'Bakugo', 'All Might', 'Shoto Todoroki', 'Edward Elric', 'Natsu', 'Happy', 'Light Yagami', 'Ryuk',
    'Loid Forger', 'Yor Forger', 'Kiki la petite sorcière', 'Ponyo', 'Calcifer', 'Mewtwo', 'Ronflex', 'Ectoplasma', 'Lucario', 'Sakura',
    'Gaara', 'Itachi', 'Jiraiya', 'Hinata', 'Rock Lee', 'Robin', 'Franky', 'Jinbe', 'Ace', 'Trafalgar Law',
    'Son Gohan', 'Krillin', 'Tortue Géniale', 'Freezer', 'Cell', 'Boo', 'Rengoku', 'Giyu Tomioka', 'Shinobu', 'Muzan',
    'Megumi Fushiguro', 'Nobara', 'Panda (JJK)', 'Ochaco Uraraka', 'Tsuyu Asui', 'Hawks', 'Alphonse Elric', 'Roy Mustang', 'Mikasa', 'Armin',
    'Titan Colossal', 'Hisoka', 'Kurapika', 'Leorio', 'Genos', 'Tatsumaki', 'Denji', 'Power', 'Ichigo Kurosaki', 'Rukia',
    'Kon', 'Lucy Heartfilia', 'Gray Fullbuster', 'Erza Scarlet', 'Asta', 'Yuno', 'Hinata Shoyo', 'Kageyama', 'Isagi Yoichi', 'Senku Ishigami',
    'Mob (Shigeo)', 'Reigen', 'Spike Spiegel', 'Princesse Mononoké', 'Hauru', 'Nausicaä', 'Porco Rosso', 'Jiji le chat', 'Amphinobi', 'Carapuce',
    'Bulbizarre', 'Salamèche', 'Psykokwak', 'Miaouss', 'Magicarpe', 'Léviator', 'Rayquaza', 'Lugia',
  ],
  bd: [
    'Astérix', 'Obélix', 'Idéfix', 'Tintin', 'Milou', 'Capitaine Haddock', 'Gaston Lagaffe', 'Marsupilami', 'Lucky Luke', 'Rantanplan',
    'Spirou', 'Grand Schtroumpf', 'Schtroumpf grognon', 'Gargamel', 'Titeuf', 'Kid Paddle', 'Cédric', 'Boule & Bill', 'Garfield', 'Snoopy',
    'Calvin & Hobbes', 'Mortelle Adèle', 'Spider-Man', 'Batman', 'Deadpool', 'Hulk', 'Iron Man', 'Bob l’Éponge', 'Stitch', 'Minion',
    'Panoramix', 'Professeur Tournesol', 'Dupond et Dupont', 'Fantasio', 'Les Dalton', 'Schtroumpfette', 'Schtroumpf à lunettes', 'Blacksad', 'Thorgal', 'Yoko Tsuno',
    'Léonard le génie', 'Iznogoud', 'Yakari', 'Benoît Brisefer', 'Achille Talon', 'Zombillénium', 'Lou !', 'Les Sisters', 'Superman', 'Wonder Woman',
    'Thor', 'Captain America', 'Wolverine', 'Venom', 'Joker', 'Harley Quinn', 'Groot', 'Rocket Raccoon', 'Patrick Étoile', 'Scooby-Doo',
    'Assurancetourix', 'Abraracourcix', 'Jules César', 'Bianca Castafiore', 'Jolly Jumper', 'Schtroumpf farceur', 'Schtroumpf costaud', 'Schtroumpf cuisinier', 'Azraël', 'Spip',
    'Zorglub', 'Comte de Champignac', 'Gai-Luron', 'Cubitus', 'Ducobu', 'Mélusine', 'Nadia', 'Manu', 'Le Petit Spirou', 'Game Over (Petit Barbare)',
    'Seuls (Dodji)', 'Les Légendaires (Danaël)', 'Shimy', 'Gryf', 'Jadina', 'Razzia', 'Trolls de Troy', 'Lanfeust', 'Donjon (Herbert)', 'Marvin',
    'Ariol', 'Anatole Latuile', 'Tom-Tom et Nana', 'Picsou', 'Donald Duck', 'Mickey Mouse', 'Dingo', 'Popeye', 'Bugs Bunny', 'Daffy Duck',
    'Titi et Grosminet', 'Bip Bip', 'Coyote', 'Tom et Jerry', 'La Panthère Rose', 'Wallace et Gromit', 'Shaun le Mouton', 'Bart Simpson', 'Homer Simpson', 'Finn et Jake',
    'Gumball', 'Dipper et Mabel', 'Miles Morales', 'Doctor Strange', 'Black Panther', 'Flash', 'Aquaman', 'Catwoman', 'Shrek', 'Kung Fu Panda',
    'Wall-E', 'Buzz l’Éclair', 'Woody', 'Totoro', 'Oggy', 'Zig et Sharko',
  ],
  jeux_video: [
    'Mario (Super Mario)', 'Luigi (Super Mario)', 'Peach (Super Mario)', 'Yoshi (Super Mario)', 'Bowser (Super Mario)', 'Toad (Super Mario)', 'Wario (Super Mario)', 'Waluigi (Super Mario)', 'Donkey Kong (Donkey Kong)', 'Diddy Kong (Donkey Kong)',
    'Link (Zelda)', 'Zelda (Zelda)', 'Ganondorf (Zelda)', 'Korogu (Zelda)', 'Sonic (Sonic)', 'Tails (Sonic)', 'Knuckles (Sonic)', 'Shadow (Sonic)', 'Dr Eggman (Sonic)', 'Kirby (Kirby)',
    'Meta Knight (Kirby)', 'Roi DaDiDou (Kirby)', 'Samus Aran (Metroid)', 'Fox McCloud (Star Fox)', 'Olimar (Pikmin)', 'Pikmin (Pikmin)', 'Tom Nook (Animal Crossing)', 'Marie (Animal Crossing)', 'Kéké Laglisse (Animal Crossing)', 'Inkling (Splatoon)',
    'Steve (Minecraft)', 'Alex (Minecraft)', 'Creeper (Minecraft)', 'Enderman (Minecraft)', 'Cochon cubique (Minecraft)', 'Loup apprivoisé (Minecraft)', 'Villageois (Minecraft)', 'Ender Dragon (Minecraft)', 'Wither (Minecraft)', 'Golem de fer (Minecraft)',
    'Imposteur (Among Us)', 'Équipier (Among Us)', 'Peely la banane (Fortnite)', 'Lama à butin (Fortnite)', 'Bambi (Fortnite)', 'Bus de combat (Fortnite)', 'Noob (Roblox)', 'Bacon Hair (Roblox)', 'Spike (Brawl Stars)', 'El Primo (Brawl Stars)',
    'Colt (Brawl Stars)', 'Shelly (Brawl Stars)', 'Léon (Brawl Stars)', 'Crow (Brawl Stars)', 'Roi Bleu (Clash Royale)', 'Chevaucheur de cochon (Clash Royale)', 'P.E.K.K.A (Clash Royale)', 'Gobelin (Clash Royale)', 'Pac-Man (Pac-Man)', 'Fantôme (Pac-Man)',
    'Bloc (Tetris)', 'Bomberman (Bomberman)', 'Mega Man (Mega Man)', 'Ryu (Street Fighter)', 'Chun-Li (Street Fighter)', 'Crash Bandicoot (Crash Bandicoot)', 'Spyro le dragon (Spyro)', 'Rayman (Rayman)', 'Lapin Crétin (Lapins Crétins)', 'Sackboy (LittleBigPlanet)',
    'Astro Bot (Astro Bot)', 'Ratchet & Clank (Ratchet & Clank)', 'Kratos (God of War)', 'Aloy (Horizon)', 'Master Chief (Halo)', 'Lara Croft (Tomb Raider)', 'Solid Snake (Metal Gear Solid)', 'Cloud Strife (Final Fantasy VII)', 'Chocobo (Final Fantasy)', 'Moogle (Final Fantasy)',
    'Sora (Kingdom Hearts)', 'Slime (Dragon Quest)', 'The Knight (Hollow Knight)', 'Hornet (Hollow Knight)', 'Sans (Undertale)', 'Papyrus (Undertale)', 'Frisk (Undertale)', 'Cuphead (Cuphead)', 'Mugman (Cuphead)', 'Shovel Knight (Shovel Knight)',
    'Madeline (Celeste)', 'Ori (Ori)', 'Oie malicieuse (Untitled Goose Game)', 'Haricot coloré (Fall Guys)', 'Poulet (Crossy Road)', 'Oiseau rouge (Angry Birds)', 'Cochon vert (Angry Birds)', 'Plante Piranha (Super Mario)', 'Goomba (Super Mario)', 'Koopa Troopa (Super Mario)',
    'Boo (Super Mario)', 'Tournesol (Plants vs Zombies)', 'Pisto-pois (Plants vs Zombies)', 'Zombie Cône (Plants vs Zombies)', 'Freddy Fazbear (Five Nights at Freddy’s)', 'Huggy Wuggy (Poppy Playtime)', 'Cube géométrique (Geometry Dash)', 'Voiture de foot (Rocket League)', 'Sim avec prisme vert (Les Sims)', 'Chasseur (Monster Hunter)',
    'Palico (Monster Hunter)', 'Geralt de Riv (The Witcher)', 'Dragon (Skyrim)', 'Dresseur (Pokémon)', 'Poké Ball géante (Pokémon)', 'Galion pirate (Sea of Thieves)', 'Coffre Mimic (Donjons & RPG)', 'Potion de soin (Zelda)', 'Épée en diamant (Minecraft)', 'Pioche en diamant (Minecraft)',
  ],
  action: [
    'Fait du skateboard', 'Jongle avec des pizzas', 'Danse le breakdance', 'Fait une sieste', 'Saute en parachute', 'Fait du karaté', 'Cuisiner des crêpes', 'Joue de la guitare électrique', 'Fait de la trottinette', 'Fait du surf',
    'Fait du trampoline', 'Est coincé dans un arbre', 'Court après un bus', 'Fait des bulles géantes', 'Peint un chef-d’œuvre', 'Joue aux jeux vidéo', 'Fait un selfie', 'Fait du yoga', 'Soulève des haltères', 'Fait de la magie',
    'Lance un sort raté', 'Fait un château de sable', 'Fait du ski', 'Glisse sur une peau de banane', 'Mange des spaghettis', 'Boit un chocolat chaud', 'Fait la vaisselle', 'Passe l’aspirateur', 'Tond la pelouse', 'Arrose des cactus',
    'Pêche un gros poisson', 'Chasse des papillons', 'Fait un barbecue', 'Camper sous les étoiles', 'Explore une grotte', 'Creuse un trésor', 'Vole dans les nuages', 'Plonge sous l’eau', 'Fait du patin à glace', 'Joue au basket',
    'Marque un but', 'Fait un match de boxe', 'Fait de l’escalade', 'Traverse un pont suspendu', 'Fuit un volcan', 'Échappe à un dinosaure', 'Rencontre un alien', 'Répare un robot', 'Construit une fusée', 'Lit une BD',
    'Fait ses devoirs', 'Dort en classe', 'Éternue très fort', 'Rigole aux éclats', 'Fait une grimace', 'Se déguise', 'Fait la course', 'Gagne un trophée', 'Fait du monocycle', 'Marche sur un fil',
    'Dompte un dragon', 'Promène son chien', 'Donne un bain à un chat', 'Fait des courses au supermarché', 'Pousse un caddie trop plein', 'Fait un pique-nique', 'Joue à cache-cache', 'Fait une bataille de polochons', 'Fait une bataille de boules de neige', 'Construit un bonhomme de neige',
    'Fait du karaoké', 'Mixe comme un DJ', 'Joue de la batterie', 'Dirige un orchestre', 'Fait un tour de magie', 'Sort un lapin d’un chapeau', 'Fait des origamis', 'Construit une tour en LEGO', 'Fait un puzzle géant', 'Joue aux échecs',
    'Est poursuivi par des abeilles', 'Essaye d’attraper son chapeau', 'Se perd avec une carte', 'Regarde au télescope', 'Prend une photo floue', 'Fait un gâteau qui explose', 'Goûte un citron très acide', 'Souffle ses bougies', 'Ouvre un cadeau géant', 'Fait du kayak',
    'Navigue dans une tempête', 'Pilote un sous-marin', 'Conduit un tracteur', 'Fait du cheval', 'Chevauche une autruche', 'Flotte dans l’espace', 'Fait du hula-hoop', 'Saute à la corde', 'Fait la roue', 'Marche sur les mains',
    'Fait une pyramide humaine', 'Joue au bowling', 'Joue au ping-pong', 'Tire à l’arc', 'Fait du roller', 'Fait de la luge', 'Fait du paddle', 'Fait du snowboard', 'Fait un salto arrière', 'Se fait aspirer par un ovni',
    'Négocie avec un pigeon', 'Fait un duel de regards', 'Écrit une lettre secrète', 'Déchiffre une énigme', 'Trouve une porte cachée', 'Fait du jardinage spatial', 'Fait du camping dans son salon', 'Fait un concours de dessin', 'Fait du patin à roulettes', 'Réveille tout le quartier',
  ],
  nourriture: [
    'Pizza', 'Sushi', 'Croissant', 'Glace', 'Fromage', 'Gâteau', 'Spaghetti', 'Gaufre', 'Brocoli', 'Baguette',
    'Burger', 'Donut', 'Tacos', 'Guimauve', 'Crêpe', 'Pomme', 'Pastèque', 'Popcorn', 'Ketchup', 'Camembert',
    'Frites', 'Chocolat', 'Ramen', 'Onigiri', 'Bretzel', 'Hot-dog', 'Pancake', 'Macaron', 'Tarte aux fraises', 'Churros',
    'Barbe à papa', 'Banane', 'Ananas', 'Citron', 'Avocat', 'Carotte', 'Champignon', 'Oignon', 'Piment', 'Raclette',
    'Fondue', 'Ravioli', 'Nuggets', 'Cookie', 'Muffin', 'Cupcake', 'Éclair au chocolat', 'Religieuse', 'Pain au chocolat', 'Brioche',
    'Madeleine', 'Cannelé', 'Tiramisu', 'Mousse au chocolat', 'Crème brûlée', 'Flan', 'Profiterole', 'Mille-feuille', 'Brownie', 'Cheesecake',
    'Bonbon ours', 'Sucette géante', 'Réglisse', 'Chewing-gum', 'Tablette de chocolat', 'Pot de Nutella', 'Pot de miel', 'Confiture', 'Beurre de cacahuète', 'Yaourt',
    'Milkshake', 'Smoothie', 'Bubble tea', 'Limonade', 'Jus d’orange', 'Chocolat chaud', 'Cappuccino', 'Fraise', 'Cerise', 'Framboise',
    'Myrtille', 'Kiwi', 'Mangue', 'Noix de coco', 'Raisin', 'Melon', 'Poire', 'Pêche', 'Abricot', 'Grenade',
    'Tomate', 'Concombre', 'Radis', 'Maïs', 'Petits pois', 'Aubergine', 'Courgette', 'Citrouille', 'Patate douce', 'Pomme de terre',
    'Œuf au plat', 'Omelette', 'Sandwich géant', 'Kebab', 'Burrito', 'Nachos', 'Lasagnes', 'Gnocchis', 'Paella', 'Couscous',
    'Quiche lorraine', 'Croque-monsieur', 'Tartine', 'Bol de céréales', 'Bento', 'Maki', 'Gyoza', 'Takoyaki', 'Mochi', 'Taiyaki',
  ],
  lieu: [
    'Volcan', 'Château', 'Lune', 'Plage', 'Boulangerie', 'Supermarché', 'École', 'Forêt magique', 'Espace', 'Désert',
    'Cuisine', 'Bateau pirate', 'Phare', 'Parc aquatique', 'Cabane', 'Montagne', 'Île déserte', 'Chambre', 'Cinéma', 'Stade',
    'Gare', 'Aéroport', 'Musée', 'Zoo', 'Aquarium', 'Fête foraine', 'Cirque', 'Piscine', 'Skatepark', 'Bibliothèque',
    'Laboratoire secret', 'Station spatiale', 'Pyramide', 'Jungle', 'Banquise', 'Grotte', 'Ville sous-marine', 'Nuages', 'Pizzeria', 'Cantine',
    'Château hanté', 'Tour Eiffel', 'Tokyo la nuit', 'Village médiéval', 'Cité futuriste', 'Planète Mars', 'Anneaux de Saturne', 'Base lunaire', 'Vaisseau spatial', 'Salle d’arcade',
    'Magasin de jouets', 'Librairie manga', 'Atelier d’artiste', 'Garage', 'Grenier', 'Cave secrète', 'Jardin japonais', 'Serre tropicale', 'Potager', 'Ferme',
    'Grange', 'Moulin à vent', 'Pont-levis', 'Donjon', 'Labyrinthe', 'Oasis', 'Canyon', 'Cascade', 'Lac gelé', 'Rivière',
    'Marais', 'Savane', 'Toundra', 'Île flottante', 'Arbre géant', 'Maison champignon', 'Igloo', 'Tipi', 'Yourte', 'Chalet de ski',
    'Télésiège', 'Sommet enneigé', 'Port de pêche', 'Paquebot', 'Radeau', 'Épave sous-marine', 'Récif de corail', 'Terrain de basket', 'Ring de boxe', 'Dojo',
    'Salle de concert', 'Scène de théâtre', 'Studio TV', 'Bateau-mouche', 'Métro', 'Arrêt de bus', 'Parking', 'Station-service', 'Laverie', 'Salon de coiffure',
    'Pâtisserie', 'Glacier', 'Food truck', 'Restaurant sushi', 'Parc d’attractions', 'Montagnes russes', 'Maison de poupée', 'Intérieur d’un frigo', 'Sur un clavier géant', 'Dans un bocal',
  ],
  vehicule: [
    'Fusée', 'Skateboard volant', 'Trottinette turbo', 'Vélo tandem', 'VTT', 'BMX', 'Tricycle géant', 'Monocycle', 'Roller fusée', 'Patins à réaction',
    'Voiture de course', 'Formule 1', 'Kart', 'Monster truck', '4x4 d’aventure', 'Camping-car', 'Van de surfeur', 'Bus scolaire', 'Bus à impériale', 'Tramway',
    'Train à vapeur', 'TGV', 'Métro', 'Téléphérique', 'Funiculaire', 'Tracteur', 'Moissonneuse', 'Pelleteuse', 'Camion de pompiers', 'Camion poubelle',
    'Camion de glaces', 'Food truck', 'Dépanneuse', 'Ambulance', 'Voiture de police', 'Taxi jaune', 'Limousine', 'Voiture rétro', 'Voiture volante', 'Voiture amphibie',
    'Moto cross', 'Scooter', 'Vespa', 'Quad', 'Motoneige', 'Dameuse', 'Chasse-neige', 'Avion en papier géant', 'Biplan', 'Avion de ligne',
    'Jet supersonique', 'Hydravion', 'Hélicoptère', 'Dirigeable', 'Montgolfière', 'Deltaplane', 'Parapente', 'Soucoupe volante', 'Vaisseau spatial', 'Navette spatiale',
    'Rover martien', 'Capsule spatiale', 'Bateau pirate', 'Drakkar viking', 'Voilier', 'Yacht', 'Paquebot', 'Brise-glace', 'Bateau de pêche', 'Péniche',
    'Gondole', 'Canoë', 'Kayak', 'Radeau en bois', 'Pédalo cygne', 'Jet-ski', 'Hors-bord', 'Aéroglisseur', 'Sous-marin jaune', 'Bathyscaphe',
    'Carrosse royal', 'Diligence', 'Char romain', 'Traîneau du Père Noël', 'Char à voile', 'Tapis volant', 'Balai volant', 'Nuage magique', 'Robot marcheur', 'Caddie de course',
  ],
  costume: [
    'Cape de super-héros', 'Chapeau de sorcier', 'Casque de viking', 'Couronne royale', 'Chapeau de pirate', 'Bandeau de ninja', 'Armure de chevalier', 'Armure en carton', 'Scaphandre d’astronaute', 'Masque de plongée',
    'Tuba et palmes', 'Lunettes de soleil géantes', 'Lunettes 3D', 'Lunettes d’aviateur', 'Monocle', 'Fausse moustache', 'Barbe postiche', 'Perruque afro', 'Perruque arc-en-ciel', 'Chapeau de cow-boy',
    'Sombrero', 'Béret français', 'Casquette à l’envers', 'Casquette à hélice', 'Bonnet à pompon', 'Chapka', 'Haut-de-forme', 'Chapeau melon', 'Toque de chef', 'Casque de pompier',
    'Casque de chantier', 'Casque de moto', 'Casque de football américain', 'Casque de samouraï', 'Ailes d’ange', 'Ailes de papillon', 'Ailes de dragon', 'Queue de sirène', 'Costume de dinosaure', 'Costume de banane',
    'Costume de hot-dog', 'Costume de fantôme en drap', 'Pyjama licorne', 'Pyjama requin', 'Peignoir de boxe', 'Kimono de judo', 'Tenue de karaté', 'Tutu rose', 'Costume trois-pièces', 'Nœud papillon géant',
    'Cravate à pois', 'Écharpe géante', 'Tablier de cuisine', 'Blouse de savant fou', 'Imperméable jaune', 'Bottes en caoutchouc', 'Bottes de cow-boy', 'Chaussures de clown', 'Baskets lumineuses', 'Chaussons lapin',
    'Chaussettes dépareillées', 'Gants de boxe géants', 'Gants de cuisine', 'Moufles', 'Sac à dos fusée', 'Bouée canard', 'Brassards de piscine', 'Collier de fleurs', 'Médaille d’or', 'Ceinture à gadgets',
    'Bandeau de sport', 'Gilet fluorescent', 'Poncho', 'Kilt écossais', 'Toge romaine', 'Masque de carnaval', 'Masque de loup', 'Couronne de fleurs', 'Couronne en papier', 'Bague géante',
    'Montre gadget', 'Talkie-walkie', 'Parapluie chapeau', 'Bretelles colorées', 'Salopette tachée de peinture', 'Veste en cuir punk', 'Robe de bal', 'Cape d’invisibilité', 'Tenue de camouflage', 'Tenue de plongée rétro',
  ],
  nature: [
    'Tornade', 'Arc-en-ciel', 'Éclair géant', 'Volcan en éruption', 'Tsunami', 'Avalanche', 'Aurore boréale', 'Éclipse solaire', 'Pluie de météorites', 'Comète',
    'Étoile filante', 'Trou noir', 'Galaxie', 'Nébuleuse', 'Pleine lune', 'Soleil souriant', 'Nuage d’orage', 'Brouillard épais', 'Tempête de neige', 'Tempête de sable',
    'Grêle géante', 'Goutte d’eau', 'Flocon de neige', 'Glaçon', 'Iceberg', 'Geyser', 'Source chaude', 'Cascade géante', 'Tourbillon marin', 'Vague géante',
    'Plante carnivore', 'Cactus géant', 'Bambou', 'Cerisier en fleurs', 'Bonsaï', 'Baobab', 'Séquoia géant', 'Palmier', 'Sapin enneigé', 'Saule pleureur',
    'Arbre enchanté', 'Champignon géant', 'Champignon lumineux', 'Tournesol géant', 'Rose géante', 'Lotus', 'Nénuphar', 'Liane', 'Ronces', 'Mousse fluorescente',
    'Cristal géant', 'Géode d’améthyste', 'Stalactite', 'Lave en fusion', 'Obsidienne', 'Rocher en équilibre', 'Falaise', 'Dune de sable', 'Cratère', 'Fossile',
    'Ambre préhistorique', 'Coquillage géant', 'Perle géante', 'Corail multicolore', 'Algue géante', 'Feu de camp', 'Feu follet', 'Bulle de savon', 'Poussière d’étoiles', 'Vent tourbillonnant',
    'Feuilles d’automne', 'Gland', 'Pomme de pin', 'Trèfle à 4 feuilles', 'Pissenlit', 'Toile d’araignée', 'Ruche d’abeilles', 'Nid d’oiseau', 'Terrier', 'Termitière',
    'Rivière de lave', 'Pluie de bonbons', 'Neige violette', 'Nuage en barbe à papa', 'Soleil carré', 'Lune en fromage', 'Arbre à pizzas', 'Forêt de cristal', 'Île tortue', 'Montagne dragon',
  ],
  style: [
    'En mode Manga', 'En mode Chibi (tout mignon)', 'En mode BD franco-belge', 'En mode Comics américain', 'En mode Pixel Art', 'En mode Minecraft (tout cube)', 'En mode LEGO', 'En mode Origami', 'En mode Steampunk', 'En mode Cyberpunk',
    'En mode Futuriste', 'En mode Médiéval', 'En mode Préhistorique', 'En mode Égypte antique', 'En mode Western', 'En mode Pirate', 'En mode Viking', 'En mode Samouraï', 'En mode Spatial', 'En mode Sous-marin',
    'Version Robot', 'Version Zombie', 'Version Fantôme', 'Version Squelette', 'Version Super-héros', 'Version Super-vilain', 'Version Bébé', 'Version Papy / Mamie', 'Version Géant Kaiju', 'Version Miniature',
    'Version Peluche', 'Version Ballon gonflable', 'Version Statue grecque', 'Version Bonhomme de neige', 'Version Gâteau', 'Version Glace', 'Version Pizza', 'Version Plante', 'Version Feu', 'Version Glace',
    'Version Électrique', 'Version Cristal', 'Version Slime', 'Version Ombre', 'Version Néon', 'En noir et blanc', 'Avec une seule couleur', 'Sans lever le crayon', 'En formes géométriques', 'En gribouillis fou',
    'Façon Picasso', 'Façon Van Gogh', 'Façon graffiti / street art', 'Façon affiche de cinéma', 'Façon couverture de jeu vidéo', 'Façon carte Pokémon', 'Façon timbre-poste', 'Façon logo de marque', 'Façon tatouage', 'Façon vitrail',
    'Façon mosaïque', 'Façon dessin animé années 30', 'Façon années 80 rétro', 'Façon disco', 'Façon rockstar', 'Façon kawaii', 'Façon horreur rigolote', 'Façon conte de fées', 'Façon film d’espionnage', 'Façon dessin d’architecte',
    'Vu de très haut', 'Vu de très bas', 'En gros plan extrême', 'En vue rayon X', 'En coupe (on voit dedans)', 'En train de fondre', 'En train d’exploser en confettis', 'Reflété dans un miroir déformant', 'Sortant d’un écran', 'Dessiné sur un cahier à carreaux',
    'Version double tête', 'Version quatre bras', 'Version ailée', 'Version aquatique', 'Version ninja secret', 'Version roi ou reine', 'Version vacances à la plage', 'Version hiver au ski', 'Version Halloween', 'Version Noël',
  ],
  tendances: [
    'Battle d’auras', 'Aura +10 000', 'Aura -10 000', 'Aura cosmique', 'Aura dorée', 'Aura noire et violette',
    'Miniature YouTube', 'Flèche rouge géante', 'Cercle rouge clickbait', 'Tête choquée YouTube', 'Bouton 1 million d’abonnés', 'Trophée Diamant YouTube',
    'Screamer rigolo', 'Jumpscare surprise', 'Caméra de nuit 03h00', 'Batterie à 1 %', 'Animatronique', 'Freddy Fazbear', 'Huggy Wuggy', 'Monstre de Doors',
    'Les Backrooms', 'Couloir infini jaune', 'Monstre en carton', 'Fantôme qui fait BOUH', 'Clignotement de lampe',
    'Live Twitch', 'Chat qui spamme W', 'Chat qui spamme OMG', 'Don géant en live', 'Micro qui sature', 'Setup gamer LED', 'Chaise gamer volante',
    '24h dans un magasin', '24h dans un bunker', 'Cache-cache géant', 'Dernier sorti du cercle', 'Colis mystère XXL', 'Unboxing fou', 'Prank qui tourne mal',
    'Vidéo à 3h du matin', 'Défi ne pas rire', 'Défi 1 € vs 10 000 €', 'Dégustation extrême', 'Piscine de slime', 'Piscine de balles',
    'Speedrun chrono', 'Clutch à 1 PV', 'Boss final secret', 'Barre de vie géante', 'Game Over', 'Lag de la matrice', 'Bug de collision', 'NPC bloqué dans un mur',
    'Mode Sigma', 'Giga Chad', 'POV caméra', 'Tier List S/A/B/C', 'Plot Twist', 'Stonks', 'Rickroll', 'Imposteur suspect', 'Éjecté dans l’espace',
    'Squeezie', 'Inoxtag', 'Michou', 'Amixem', 'Mastu', 'Joyca', 'Fuze III', 'McFly et Carlito', 'Cyprien', 'MrBeast', 'IShowSpeed',
    'Roblox Obby', 'Brawl Stars', 'Lethal Company', 'Poppy Playtime', 'FNAF', 'Subway Surfers', 'Geometry Dash', 'Fall Guys', 'Among Us', 'Skibidi',
  ],
};

const MERGED_RAW_BANKS: Record<Exclude<WordCategory, 'all'>, string[]> = {
  animal: [...RAW_BANKS.animal, ...EXTRA_WORDS_FOR_EXISTING_CATEGORIES.animal],
  adjectif: [...RAW_BANKS.adjectif, ...EXTRA_WORDS_FOR_EXISTING_CATEGORIES.adjectif],
  objet: [...RAW_BANKS.objet, ...EXTRA_WORDS_FOR_EXISTING_CATEGORIES.objet],
  personnage: [...RAW_BANKS.personnage, ...EXTRA_WORDS_FOR_EXISTING_CATEGORIES.personnage],
  celebrites: [...RAW_BANKS.celebrites, ...EXTRA_WORDS_FOR_EXISTING_CATEGORIES.celebrites],
  tendances: [...RAW_BANKS.tendances, ...EXTRA_WORDS_FOR_EXISTING_CATEGORIES.tendances],
  manga: [...RAW_BANKS.manga, ...EXTRA_WORDS_FOR_EXISTING_CATEGORIES.manga],
  bd: [...RAW_BANKS.bd, ...EXTRA_WORDS_FOR_EXISTING_CATEGORIES.bd],
  jeux_video: [...RAW_BANKS.jeux_video, ...EXTRA_WORDS_FOR_EXISTING_CATEGORIES.jeux_video],
  cinema_series: NEW_CATEGORY_WORDS.cinema_series,
  mythologie: NEW_CATEGORY_WORDS.mythologie,
  sport: NEW_CATEGORY_WORDS.sport,
  musique: NEW_CATEGORY_WORDS.musique,
  espace_scifi: NEW_CATEGORY_WORDS.espace_scifi,
  magie_fantasy: NEW_CATEGORY_WORDS.magie_fantasy,
  maison_ecole: NEW_CATEGORY_WORDS.maison_ecole,
  emotions_expressions: NEW_CATEGORY_WORDS.emotions_expressions,
  action: [...RAW_BANKS.action, ...EXTRA_WORDS_FOR_EXISTING_CATEGORIES.action],
  nourriture: [...RAW_BANKS.nourriture, ...EXTRA_WORDS_FOR_EXISTING_CATEGORIES.nourriture],
  lieu: [...RAW_BANKS.lieu, ...EXTRA_WORDS_FOR_EXISTING_CATEGORIES.lieu],
  vehicule: [...RAW_BANKS.vehicule, ...EXTRA_WORDS_FOR_EXISTING_CATEGORIES.vehicule],
  costume: [...RAW_BANKS.costume, ...EXTRA_WORDS_FOR_EXISTING_CATEGORIES.costume],
  nature: [...RAW_BANKS.nature, ...EXTRA_WORDS_FOR_EXISTING_CATEGORIES.nature],
  style: [...RAW_BANKS.style, ...EXTRA_WORDS_FOR_EXISTING_CATEGORIES.style],
};

function dedupeWords(list: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const w of list) {
    const key = w
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[’'`]/g, "'")
      .replace(/[-–—]/g, ' ')
      .replace(/\s+/g, ' ');
    if (key && !seen.has(key)) {
      seen.add(key);
      out.push(w);
    }
  }
  return out;
}

export const WORD_BANKS_BY_CATEGORY: Record<Exclude<WordCategory, 'all'>, string[]> = Object.fromEntries(
  Object.entries(MERGED_RAW_BANKS).map(([k, list]) => [k, dedupeWords(list)])
) as Record<Exclude<WordCategory, 'all'>, string[]>;

export const WORD_BANK_CATEGORY_KEYS = Object.keys(WORD_BANKS_BY_CATEGORY) as Exclude<
  WordCategory,
  'all'
>[];

export const TOTAL_WORD_COUNT: number = Object.values(WORD_BANKS_BY_CATEGORY).reduce(
  (sum, list) => sum + list.length,
  0
);

export const CATEGORY_COUNT: number = WORD_BANK_CATEGORY_KEYS.length;

let firestoreWordCatalogOverride: Record<Exclude<WordCategory, 'all'>, string[]> | null = null;

export function setFirestoreWordCatalogOverride(
  catalog: Record<Exclude<WordCategory, 'all'>, string[]> | null
): void {
  firestoreWordCatalogOverride = catalog;
}

export function getActiveWordBanksByCategory(): Record<Exclude<WordCategory, 'all'>, string[]> {
  return firestoreWordCatalogOverride ?? WORD_BANKS_BY_CATEGORY;
}

export function isUsingFirestoreWordCatalog(): boolean {
  return firestoreWordCatalogOverride !== null;
}

/**
 * Accent-insensitive, punctuation-tolerant normalization for French duplicate & search checks.
 */
export function normalizeWordKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’'`]/g, "'")
    .replace(/[-–—]/g, ' ')
    .replace(/\s+/g, ' ');
}

export function getMergedCategoryWords(
  category: Exclude<WordCategory, 'all'>,
  customWords: Partial<Record<Exclude<WordCategory, 'all'>, string[]>> = {}
): string[] {
  const activeBank = getActiveWordBanksByCategory();
  const base = activeBank[category] ?? [];
  if (firestoreWordCatalogOverride) {
    return base;
  }
  const extras = customWords[category] ?? [];
  if (extras.length === 0) return base;

  const seen = new Set(base.map((w) => normalizeWordKey(w)));
  const uniqueExtras: string[] = [];
  for (const w of extras) {
    const key = normalizeWordKey(w);
    if (key && !seen.has(key)) {
      seen.add(key);
      uniqueExtras.push(w);
    }
  }
  return [...uniqueExtras, ...base];
}

export function getMergedTotalWordCount(
  customWords: Partial<Record<Exclude<WordCategory, 'all'>, string[]>> = {}
): number {
  return WORD_BANK_CATEGORY_KEYS.reduce(
    (sum, cat) => sum + getMergedCategoryWords(cat, customWords).length,
    0
  );
}

export interface WordMatchHit {
  word: string;
  category: Exclude<WordCategory, 'all'>;
  isCustom: boolean;
  exact: boolean;
}

export function findWordMatchesAcrossBank(
  query: string,
  customWords: Partial<Record<Exclude<WordCategory, 'all'>, string[]>> = {}
): { exactMatches: WordMatchHit[]; similarMatches: WordMatchHit[] } {
  const normQuery = normalizeWordKey(query);
  if (!normQuery) return { exactMatches: [], similarMatches: [] };

  const exactMatches: WordMatchHit[] = [];
  const similarMatches: WordMatchHit[] = [];

  for (const cat of WORD_BANK_CATEGORY_KEYS) {
    const builtIn = WORD_BANKS_BY_CATEGORY[cat] ?? [];
    const customList = customWords[cat] ?? [];
    const customKeys = new Set(customList.map((w) => normalizeWordKey(w)));
    const merged = getMergedCategoryWords(cat, customWords);

    for (const word of merged) {
      const normWord = normalizeWordKey(word);
      const isCustom =
        customKeys.has(normWord) && !builtIn.some((b) => normalizeWordKey(b) === normWord);

      if (normWord === normQuery) {
        exactMatches.push({ word, category: cat, isCustom, exact: true });
      } else if (
        normQuery.length >= 2 &&
        (normWord.includes(normQuery) || normQuery.includes(normWord))
      ) {
        similarMatches.push({ word, category: cat, isCustom, exact: false });
      }
    }
  }

  return { exactMatches, similarMatches };
}

export const DUO_CATEGORY_PRESETS: {
  id: string;
  label: string;
  cat1: WordCategory;
  cat2: WordCategory;
}[] = [
  { id: 'tendances-animal', label: 'Tendances + Animal', cat1: 'tendances', cat2: 'animal' },
  { id: 'celeb-tendances', label: 'Célébrité + Tendances', cat1: 'celebrites', cat2: 'tendances' },
  { id: 'jv-lieu', label: 'Jeux vidéo + Lieu', cat1: 'jeux_video', cat2: 'lieu' },
  { id: 'cinema-action', label: 'Cinéma + Action', cat1: 'cinema_series', cat2: 'action' },
  { id: 'mytho-sport', label: 'Mythologie + Sport', cat1: 'mythologie', cat2: 'sport' },
  { id: 'espace-nourriture', label: 'Espace + Nourriture', cat1: 'espace_scifi', cat2: 'nourriture' },
  { id: 'magie-ecole', label: 'Magie + École/Maison', cat1: 'magie_fantasy', cat2: 'maison_ecole' },
  { id: 'musique-animal', label: 'Musique + Animal', cat1: 'musique', cat2: 'animal' },
  { id: 'emotions-perso', label: 'Émotions + Personnage', cat1: 'emotions_expressions', cat2: 'personnage' },
  { id: 'animal-adj', label: 'Animal + Adjectif', cat1: 'animal', cat2: 'adjectif' },
  { id: 'manga-obj', label: 'Manga + Objet', cat1: 'manga', cat2: 'objet' },
  { id: 'bd-costume', label: 'BD + Costume', cat1: 'bd', cat2: 'costume' },
  { id: 'perso-vehicule', label: 'Personnage + Véhicule', cat1: 'personnage', cat2: 'vehicule' },
  { id: 'animal-style', label: 'Animal + Style', cat1: 'animal', cat2: 'style' },
  { id: 'all-all', label: 'Mots 100 % libres', cat1: 'all', cat2: 'all' },
];
