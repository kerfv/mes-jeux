// ===== Données du jeu : tout ce qui s'équilibre ou s'ajoute facilement est ici =====
// Attention : les listes numérotées (couleurs, coiffures, sols…) servent dans les sauvegardes.
// On ajoute à la fin, on ne change jamais l'ordre.
const W = 22, D = 18, BUILD_D = 16, DOCK = { x: 11, z: 17 };
const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const SAISONS = [
  { n: 'Printemps', grass: '#8fce5a', leaf: '#ff9fb8', ic: 'flower-tulip', fete: 'Fête des fleurs', w: { sun: 5, cloud: 3, rain: 3, fog: 1 } },
  { n: 'Été', grass: '#74c04c', leaf: '#3fa65a', ic: 'sun', fete: 'Nuit des lanternes', w: { sun: 8, cloud: 2, rain: 1, storm: 2 } },
  { n: 'Automne', grass: '#c2b04a', leaf: '#f0803a', ic: 'leaf', fete: 'Fête des récoltes', w: { sun: 3, cloud: 4, rain: 4, fog: 2, storm: 1 } },
  { n: 'Hiver', grass: '#eef4f7', leaf: '#cfe3e6', ic: 'snowflake', fete: 'Fête de l’hiver', w: { sun: 3, cloud: 3, snow: 5, fog: 1 } }
];
const METEO = { sun: ['Soleil', 'sun'], cloud: ['Nuageux', 'cloud'], rain: ['Pluie', 'cloud-rain'], snow: ['Neige', 'snowflake'], storm: ['Orage', 'cloud-lightning'], fog: ['Brume', 'cloud-fog'] };
const isWet = w => w == 'rain' || w == 'snow' || w == 'storm';
// Types d'île : couleur du sol, de la roche, arbres du pourtour, ciel
const BIOMES = {
  prairie: { n: 'Prairie', ic: 'flower', d: 'Suit les saisons', rock: '#d98a63', tree: 'rond' },
  tropical: { n: 'Tropiques', ic: 'tree-palm', d: 'Sable blond et palmiers', grass: '#f3dca4', rock: '#e2a574', tree: 'palm' },
  desert: { n: 'Désert', ic: 'cactus', d: 'Dunes et cactus', grass: '#eab87a', rock: '#c8693f', tree: 'cactus' },
  nordique: { n: 'Grand Nord', ic: 'snowflake', d: 'Neige toute l’année', grass: '#eef4f7', rock: '#8d93ad', tree: 'pine' },
  foret: { n: 'Forêt', ic: 'tree-evergreen', d: 'Sapins et mousse', grass: '#6fae58', rock: '#8a6a55', tree: 'foret' },
  lune: { n: 'Lune', ic: 'moon', d: 'Cratères et ciel étoilé', grass: '#cfcbdc', rock: '#8f8aa8', tree: 'lune', sky: ['#0d1130', '#4b4a86', .8] },
  bonbon: { n: 'Bonbon', ic: 'cookie', d: 'Sucettes et guimauve', grass: '#ffc9da', rock: '#e98aa6', tree: 'lolly' }
};

// ----- Personnages : besoins, talents, caractère -----
const NEEDS = {
  hunger: { n: 'Faim', ic: 'fork-knife', d: .085 }, energy: { n: 'Énergie', ic: 'lightning', d: .075 },
  bladder: { n: 'Vessie', ic: 'toilet', d: .13 }, hygiene: { n: 'Hygiène', ic: 'drop', d: .055 },
  fun: { n: 'Amusement', ic: 'game-controller', d: .085 }, social: { n: 'Social', ic: 'chats-circle', d: .055 }
};
const AGES = {
  enfant: { n: 'Enfant', ic: 'backpack', days: 8, s: .67, h: 1.24 }, ado: { n: 'Ado', ic: 'student', days: 8, s: .91, h: 1.06 },
  adulte: { n: 'Adulte', ic: 'person', days: 28, s: 1, h: 1 }, senior: { n: 'Senior', ic: 'armchair', days: 16, s: .97, h: 1.02 }
};
const AGE_NEXT = { enfant: 'ado', ado: 'adulte', adulte: 'senior' };
const SKILLS = {
  cuisine: ['Cuisine', 'cooking-pot'], charisme: ['Charisme', 'microphone-stage'], fitness: ['Fitness', 'barbell'],
  logique: ['Logique', 'brain'], art: ['Arts plastiques', 'palette'], musique: ['Musique', 'music-notes'],
  ecriture: ['Écriture', 'pen-nib'], tech: ['Programmation', 'code'], jardin: ['Jardinage', 'plant'], brico: ['Bricolage', 'wrench'],
  danse: ['Danse', 'disco-ball'], peche: ['Pêche', 'fish'], photo: ['Photo', 'camera'], famille: ['Vie de famille', 'baby']
};
const TRAITS = {
  sociable: ['Sociable', 'Se lie plus vite, mais a vite besoin de monde', 'users-three'],
  solitaire: ['Solitaire', 'Le besoin social baisse très lentement', 'user'],
  gourmand: ['Gourmand', 'Adore manger, progresse vite en cuisine', 'cookie'],
  sportif: ['Sportif', 'Fitness plus rapide, plus d’énergie', 'person-simple-run'],
  creatif: ['Créatif', 'Peinture, musique et écriture plus rapides', 'paint-brush'],
  genie: ['Génie', 'Logique et programmation plus rapides', 'lightbulb'],
  romantique: ['Romantique', 'Les gestes tendres marchent mieux', 'heart'],
  drole: ['Drôle', 'Les blagues ratent rarement', 'smiley-wink'],
  soigne: ['Maniaque', 'Hygiène plus stable, aime les lieux propres', 'broom'],
  paresseux: ['Pantouflard', 'Se détend mieux, travaille moins bien', 'couch'],
  ambitieux: ['Ambitieux', 'Promotions plus rapides', 'trend-up'],
  vert: ['Main verte', 'Récoltes plus belles', 'plant'],
  optimiste: ['Optimiste', 'Humeur toujours un peu meilleure', 'sun-horizon'],
  noctambule: ['Noctambule', 'En pleine forme la nuit', 'moon-stars'],
  lecteur: ['Rat de bibliothèque', 'Lire l’amuse deux fois plus', 'book-open'],
  geek: ['Geek', 'Programmation rapide, adore les jeux', 'joystick'],
  gaffeur: ['Gaffeur', 'Casse tout, mais fait rire tout le monde', 'smiley-x-eyes'],
  genereux: ['Généreux', 'Ses cadeaux touchent davantage', 'gift'],
  ronchon: ['Ronchon', 'Humeur en berne, mais les disputes l’amusent', 'smiley-angry'],
  timide: ['Timide', 'Charisme lent, amitiés profondes', 'smiley-nervous'],
  aventurier: ['Aventurier', 'Heureux dès qu’on change d’île', 'compass'],
  animaux: ['Ami des bêtes', 'Les animaux l’adorent aussitôt', 'paw-print'],
  familial: ['Esprit de famille', 'S’occupe mieux des enfants', 'baby'],
  econome: ['Économe', 'Factures réduites d’un tiers', 'piggy-bank'],
  fetard: ['Fêtard', 'S’amuse bien plus en groupe', 'confetti'],
  zen: ['Zen', 'Tous les besoins baissent plus lentement', 'flower-lotus'],
  danseur: ['Pieds légers', 'Danse plus vite et avec plus de plaisir', 'disco-ball'],
  bricoleur: ['Bricoleur', 'Répare en un clin d’œil', 'hammer'],
  marin: ['Pied marin', 'Meilleures prises à la pêche', 'anchor'],
  perfectionniste: ['Perfectionniste', 'Crée plus lentement, vend bien plus cher', 'ruler'],
  reveur: ['Rêveur', 'Les vœux rapportent moitié plus', 'cloud'],
  courageux: ['Courageux', 'Ni le feu ni l’orage ne l’inquiètent', 'fire-extinguisher']
};
const EMO = {
  rayonnant: ['Rayonnant', '#ffb400'], heureux: ['Bonne humeur', '#2fb56a'], bien: ['Ça va', '#3aa7d8'], tendu: ['Sous tension', '#f08a24'], triste: ['Au plus bas', '#8b96c8'],
  inspire: ['Inspiration', '#17c2b0'], amour: ['Papillons', '#ff6c98'], energie: ['Pleine énergie', '#ff7d3f'], focus: ['Concentration', '#7f97ff'], colere: ['Colère', '#ff6a5c'], drole: ['Fou rire', '#ffb400'], gene: ['Gêne', '#d9a03c'],
  detente: ['Détente', '#7fd1ae'], fier: ['Fierté', '#ffc23c'], ennui: ['Ennui', '#b9b4c9']
};
const REWARDS = {
  vessie: ['Vessie d’acier', 'La vessie baisse deux fois moins vite', 400, 'toilet'],
  dormeur: ['Sommeil éclair', 'On récupère deux fois plus vite', 600, 'moon'],
  frugal: ['Petit appétit', 'La faim baisse deux fois moins vite', 500, 'bowl-food'],
  frais: ['Toujours frais', 'L’hygiène baisse trois fois moins vite', 400, 'sparkle'],
  savant: ['Esprit vif', 'Compétences 50 % plus rapides', 900, 'graduation-cap'],
  aura: ['Aura', 'Toutes les discussions marchent mieux', 700, 'star'],
  vent: ['Semelles de vent', 'Se déplace 40 % plus vite', 350, 'sneaker-move'],
  chance: ['Bonne étoile', 'Deux fois plus de trésors sur les îles', 450, 'clover'],
  negoce: ['Sens des affaires', 'Créations vendues 25 % plus cher', 600, 'handshake'],
  toque: ['Toque d’or', 'Plus jamais de feu en cuisine', 350, 'chef-hat'],
  carnet: ['Carnet d’adresses', 'Les amitiés ne s’usent plus', 500, 'address-book'],
  fees: ['Doigts de fée', 'Ce que cette personne utilise ne casse plus', 450, 'magic-wand'],
  potion: ['Potion de bien-être', 'Remplit tous les besoins, une fois', 250, 'flask'],
  jouvence: ['Fontaine de jouvence', 'Remet le compteur de l’âge à zéro', 500, 'hourglass'],
  magot: ['Enveloppe surprise', '2 500 plumes d’un coup', 600, 'money']
};
const ASPI = {
  chef: { n: 'Grande table', ic: 'chef-hat', g: [['Cuisiner 2 repas', s => s.st.cook || 0, 2], ['Cuisine niveau 3', s => lvl(s, 'cuisine'), 3], ['Servir 3 plats gastronomiques', s => s.st.gourmet || 0, 3], ['Cuisine niveau 8', s => lvl(s, 'cuisine'), 8]] },
  artiste: { n: 'Vie d’artiste', ic: 'palette', g: [['Peindre 1 toile', s => s.st.paint || 0, 1], ['Gagner 1 500 plumes avec l’art', s => s.st.artcash || 0, 1500], ['Arts plastiques niveau 5', s => lvl(s, 'art'), 5], ['Musique niveau 5', s => lvl(s, 'musique'), 5]] },
  coeur: { n: 'Grand amour', ic: 'heart', ad: 1, g: [['Flirter 3 fois', s => s.st.flirt || 0, 3], ['Échanger un premier baiser', s => s.st.kiss || 0, 1], ['Se mettre en couple', s => s.st.couple || 0, 1], ['Se marier', s => s.st.married || 0, 1]] },
  populaire: { n: 'Cœur du quartier', ic: 'confetti', g: [['Avoir 2 amis', s => friends(s), 2], ['Organiser une fête', s => s.st.party || 0, 1], ['Avoir 5 amis', s => friends(s), 5], ['Charisme niveau 6', s => lvl(s, 'charisme'), 6]] },
  fortune: { n: 'Fortune faite', ic: 'coins', ad: 1, g: [['Trouver un métier', s => s.job ? 1 : 0, 1], ['Obtenir 2 promotions', s => s.st.promo || 0, 2], ['Avoir 25 000 plumes', () => S.money, 25000], ['Atteindre l’échelon 7', s => s.job ? s.job.l + 1 : 0, 7]] },
  athlete: { n: 'Corps d’acier', ic: 'barbell', g: [['S’entraîner 3 fois', s => s.st.sport || 0, 3], ['Fitness niveau 4', s => lvl(s, 'fitness'), 4], ['Nager 3 fois', s => s.st.swim || 0, 3], ['Fitness niveau 8', s => lvl(s, 'fitness'), 8]] },
  famille: { n: 'Grande famille', ic: 'baby-carriage', ad: 1, g: [['Accueillir un enfant', s => s.st.child || 0, 1], ['Partager 5 moments en famille', s => s.st.fam || 0, 5], ['Vie de famille niveau 5', s => lvl(s, 'famille'), 5], ['Voir un enfant devenir adulte', s => s.st.grown || 0, 1]] },
  explorateur: { n: 'Tour de l’archipel', ic: 'compass', g: [['Visiter 2 îles', s => (s.st.isles || []).length, 2], ['Trouver 5 trésors', s => s.st.find || 0, 5], ['Visiter 6 îles', s => (s.st.isles || []).length, 6], ['Découvrir 20 pièces de collection', () => Object.keys(S.col).length, 20]] },
  jardinier: { n: 'Jardin d’Éden', ic: 'plant', g: [['Récolter 2 fois', s => s.st.harvest || 0, 2], ['Jardinage niveau 3', s => lvl(s, 'jardin'), 3], ['Récolter 10 fois', s => s.st.harvest || 0, 10], ['Jardinage niveau 8', s => lvl(s, 'jardin'), 8]] },
  savant: { n: 'Tête bien faite', ic: 'graduation-cap', g: [['Logique niveau 2', s => lvl(s, 'logique'), 2], ['Programmation niveau 3', s => lvl(s, 'tech'), 3], ['Faire 3 expériences', s => s.st.science || 0, 3], ['Logique niveau 8', s => lvl(s, 'logique'), 8]] },
  plume: { n: 'Plume d’or', ic: 'pen-nib', g: [['Lire 2 romans', s => s.st.read || 0, 2], ['Écrire 1 livre', s => s.st.write || 0, 1], ['Écriture niveau 5', s => lvl(s, 'ecriture'), 5], ['Écrire 8 livres', s => s.st.write || 0, 8]] },
  scene: { n: 'Étoile de la scène', ic: 'microphone-stage', g: [['Danser 3 fois', s => s.st.dance || 0, 3], ['Chanter au karaoké', s => s.st.karaoke || 0, 1], ['Danse niveau 5', s => lvl(s, 'danse'), 5], ['Musique niveau 7', s => lvl(s, 'musique'), 7]] },
  pecheur: { n: 'Seigneur des nuages', ic: 'fish', g: [['Attraper 2 poissons', s => s.st.fish || 0, 2], ['Pêche niveau 3', s => lvl(s, 'peche'), 3], ['Découvrir 6 poissons-nuages', () => Object.keys(S.col).filter(k => k.startsWith('poisson')).length, 6], ['Pêche niveau 8', s => lvl(s, 'peche'), 8]] }
};
const CAREERS = {
  resto: { n: 'Restauration', ic: 'chef-hat', sk: 'cuisine', h: [11, 19], t: ['Plonge', 'Commis', 'Partie froide', 'Partie chaude', 'Second de cuisine', 'Cheffe ou chef', 'Table étoilée', 'Légende des fourneaux'] },
  tech: { n: 'Numérique', ic: 'code', sk: 'tech', h: [9, 17], t: ['Stage', 'Support', 'Dev junior', 'Dev confirmé', 'Architecture', 'Direction technique', 'Création de start-up', 'Icône du web'] },
  art: { n: 'Arts', ic: 'palette', sk: 'art', h: [10, 16], t: ['Montage d’expo', 'Croquis de rue', 'Illustration', 'Atelier partagé', 'Galerie locale', 'Artiste en vue', 'Grande rétrospective', 'Chef-d’œuvre vivant'] },
  sport: { n: 'Sport', ic: 'trophy', sk: 'fitness', h: [8, 14], t: ['Vestiaire', 'Remplacement', 'Équipe réserve', 'Équipe première', 'Titulaire', 'Capitanat', 'Sélection nationale', 'Médaille d’or'] },
  science: { n: 'Science', ic: 'flask', sk: 'logique', h: [9, 17], t: ['Lavage d’éprouvettes', 'Aide de labo', 'Technique', 'Recherche', 'Recherche principale', 'Direction de labo', 'Astronautique', 'Prix mondial'] },
  media: { n: 'Médias', ic: 'microphone-stage', sk: 'charisme', h: [13, 20], t: ['Cafés du plateau', 'Figuration', 'Chronique', 'Reportage', 'Présentation', 'Émission phare', 'Star du soir', 'Monument de la télé'] },
  scene: { n: 'Musique', ic: 'music-notes', sk: 'musique', h: [15, 21], t: ['Installation des câbles', 'Premières parties', 'Chœurs', 'Musique de studio', 'Tournée des îles', 'Tête d’affiche', 'Disque de platine', 'Légende vivante'] },
  edition: { n: 'Édition', ic: 'book-open', sk: 'ecriture', h: [10, 16], t: ['Tri du courrier', 'Relecture', 'Petites annonces', 'Pigiste', 'Rédaction', 'Rédaction en chef', 'Best-seller', 'Grand prix littéraire'] },
  fleurs: { n: 'Botanique', ic: 'flower-tulip', sk: 'jardin', h: [7, 13], t: ['Arrosage', 'Rempotage', 'Bouquets', 'Pépinière', 'Paysagisme', 'Jardin botanique', 'Création de roses', 'Gardien des graines'] },
  atelier: { n: 'Artisanat', ic: 'hammer', sk: 'brico', h: [8, 15], t: ['Balayage de l’atelier', 'Ponçage', 'Apprentissage', 'Ébénisterie', 'Chantier naval', 'Maître d’œuvre', 'Bâtisseur d’îles', 'Trésor national'] },
  pilote: { n: 'Taxis volants', ic: 'taxi', sk: 'fitness', h: [6, 12], t: ['Lavage des taxis', 'Tour de contrôle', 'Copilote', 'Ligne du matin', 'Ligne express', 'Voltige', 'Chef de flotte', 'As du ciel'] },
  image: { n: 'Photographie', ic: 'camera', sk: 'photo', h: [11, 17], t: ['Port des trépieds', 'Photos d’identité', 'Mariages', 'Catalogue', 'Portraits', 'Couvertures de magazine', 'Grand reportage', 'Œil du siècle'] }
};
const PAY = [95, 140, 210, 300, 430, 620, 880, 1300];
const ATTITUDES = [['Normalement', 'Rien de spécial', 0, 0, 0, 0], ['À fond', 'Promotion plus rapide, plus de fatigue', 9, -14, -8, 0], ['En discutant', 'Remonte le besoin social', -3, 0, 6, 22], ['Tranquillement', 'Moins de fatigue, promotion lente', -7, 14, 10, 0]];

// ----- Actions -----
// need : gain par minute ; end : gain à la fin ; dur en minutes ; until : s'arrête quand le besoin est plein
// ad : adultes seulement ; kid : enfants seulement ; k : permis aux enfants ; fit : tenue portée
const ACTS = {
  sit: { n: 'S’asseoir', ic: 'armchair', dur: 45, pose: 'sit', need: { fun: .12, energy: .05 }, k: 1 },
  relax: { n: 'Se prélasser', ic: 'couch', dur: 60, pose: 'sit', need: { fun: .28, energy: .08 }, k: 1, mood: ['Bien calé', 3, 120, 'detente'] },
  sleep: { n: 'Dormir', ic: 'bed', until: 'energy', pose: 'lie', need: { energy: .24, hunger: .04, bladder: .06 }, mood: ['Nuit réparatrice', 12, 480], k: 1, fit: 'nuit' },
  nap: { n: 'Faire une sieste', ic: 'moon', dur: 90, pose: 'lie', need: { energy: .26 }, k: 1 },
  jumpbed: { n: 'Sauter sur le lit', ic: 'arrow-fat-up', dur: 20, pose: 'jump', need: { fun: 1.6, energy: -.2 }, k: 1, kid: 1 },
  tan: { n: 'Bronzer', ic: 'sun', dur: 70, pose: 'lie', need: { fun: .4, energy: .1 }, mood: ['Teint ensoleillé', 8, 240, 'detente'], k: 1, fit: 'bain' },
  // repas
  snack: { n: 'Grignoter', ic: 'cookie', dur: 15, pose: 'eat', end: { hunger: 32 }, cost: 4, k: 1 },
  juice: { n: 'Boire un jus', ic: 'orange', dur: 10, pose: 'eat', end: { hunger: 8, energy: 5, bladder: -10 }, cost: 2, k: 1 },
  hotmeal: { n: 'Réchauffer un plat', ic: 'bowl-steam', dur: 14, pose: 'use', end: { hunger: 42 }, cost: 6, k: 1 },
  toast: { n: 'Griller des tartines', ic: 'bread', dur: 10, pose: 'eat', end: { hunger: 24, fun: 3 }, cost: 3, k: 1 },
  tea: { n: 'Prendre le thé', ic: 'tea-bag', dur: 15, pose: 'eat', end: { hunger: 5, energy: 6, bladder: -10 }, cost: 2, mood: ['Pause thé', 6, 180, 'detente'], k: 1 },
  icecream: { n: 'Prendre une glace', ic: 'ice-cream', dur: 14, pose: 'eat', end: { hunger: 14, fun: 18 }, cost: 6, mood: ['Deux boules', 6, 180], k: 1 },
  popcorn: { n: 'Se servir du pop-corn', ic: 'popcorn', dur: 12, pose: 'eat', end: { hunger: 12, fun: 12 }, cost: 4, k: 1 },
  cakeslice: { n: 'Prendre une part', ic: 'cake', dur: 14, pose: 'eat', end: { hunger: 20, fun: 12 }, mood: ['Part de gâteau', 6, 200], k: 1 },
  picnic: { n: 'Pique-niquer', ic: 'basket', dur: 45, pose: 'eatsit', end: { hunger: 55, fun: 15, social: 6 }, cost: 12, mood: ['Déjeuner sur l’herbe', 8, 300], k: 1 },
  cook: { n: 'Cuisiner…', ic: 'cooking-pot', dur: 40, pose: 'cook', sk: 'cuisine', fx: 'cook', menu: 'recipes', tag: 'f' },
  gourmet: { n: 'Plat gastronomique', ic: 'chef-hat', dur: 65, pose: 'cook', sk: 'cuisine', fx: 'cook', hide: 1 },
  grill: { n: 'Faire griller…', ic: 'fire', dur: 35, pose: 'cook', sk: 'cuisine', fx: 'cook', menu: 'recipes', tag: 'g' },
  pizza: { n: 'Préparer une pizza…', ic: 'pizza', dur: 40, pose: 'cook', sk: 'cuisine', fx: 'cook', menu: 'recipes', tag: 'p' },
  eat: { n: 'Manger', ic: 'fork-knife', dur: 25, pose: 'eatsit', hide: 1, k: 1 },
  mixo: { n: 'Préparer un cocktail de fruits', ic: 'martini', dur: 25, pose: 'cook', sk: 'cuisine', skm: .8, cost: 8, end: { fun: 14, hunger: 10 }, mood: ['Cocktail maison', 7, 240, 'drole'] },
  coffee: { n: 'Boire un café', ic: 'coffee', dur: 12, pose: 'eat', end: { energy: 16, bladder: -14, fun: 4 }, cost: 3, mood: ['Coup de fouet', 6, 150, 'energie'] },
  choco: { n: 'Boire un chocolat chaud', ic: 'coffee-bean', dur: 14, pose: 'eat', end: { hunger: 12, fun: 10, bladder: -8 }, cost: 3, mood: ['Moustache de chocolat', 6, 200], k: 1 },
  prep: { n: 'Émincer des légumes', ic: 'knife', dur: 40, pose: 'cook', sk: 'cuisine' },
  dishes: { n: 'Faire la vaisselle', ic: 'drop', dur: 20, pose: 'cook', end: { hygiene: 6 }, mood: ['Cuisine impeccable', 4, 180] },
  marsh: { n: 'Griller des guimauves', ic: 'campfire', dur: 25, pose: 'fish', end: { hunger: 12, fun: 22 }, cost: 3, mood: ['Guimauve fondante', 7, 240], k: 1 },
  // toilette
  pee: { n: 'Aller aux toilettes', ic: 'toilet', until: 'bladder', pose: 'sit', need: { bladder: 8, hygiene: -.2 }, wear: 1, k: 1 },
  shower: { n: 'Prendre une douche', ic: 'shower', until: 'hygiene', pose: 'shower', need: { hygiene: 4 }, wear: 1, k: 1, fit: 'bain' },
  singshower: { n: 'Chanter sous la douche', ic: 'microphone-stage', dur: 28, pose: 'shower', need: { hygiene: 3.4, fun: .7 }, sk: 'musique', skm: .6, wear: 1, k: 1, fit: 'bain', snd: 'voix' },
  coldshower: { n: 'Douche revigorante', ic: 'snowflake', dur: 18, pose: 'shower', need: { hygiene: 3, energy: .5 }, mood: ['Bien réveillé', 7, 200, 'energie'], wear: 1, fit: 'bain' },
  bath: { n: 'Prendre un bain', ic: 'bathtub', dur: 45, pose: 'soak', need: { hygiene: 2.2, fun: .5 }, mood: ['Bain moussant', 9, 240, 'detente'], k: 1, fit: 'bain' },
  wash: { n: 'Se laver les mains', ic: 'hand-soap', dur: 6, pose: 'use', end: { hygiene: 14 }, k: 1 },
  teeth: { n: 'Se brosser les dents', ic: 'tooth', dur: 6, pose: 'eat', end: { hygiene: 12 }, mood: ['Haleine fraîche', 4, 200], k: 1 },
  sauna: { n: 'Transpirer au sauna', ic: 'thermometer-hot', dur: 45, pose: 'sit', need: { fun: .5, hygiene: .6, energy: .15 }, mood: ['Détente nordique', 12, 360, 'detente'], fit: 'bain' },
  laundry: { n: 'Lancer une lessive', ic: 'washing-machine', dur: 20, pose: 'use', end: { hygiene: 8 }, mood: ['Linge tout doux', 6, 480] },
  speech: { n: 'S’exercer devant le miroir', ic: 'microphone-stage', dur: 50, pose: 'talk', sk: 'charisme' },
  style: { n: 'Changer de look', ic: 'coat-hanger', dur: 5, pose: 'use', fx: 'style', k: 1 },
  // écrans et jeux
  tv: { n: 'Regarder une série', ic: 'television', dur: 90, pose: 'sit', near: 1, need: { fun: .55 }, wear: 1, k: 1 },
  tvkid: { n: 'Dessins animés', ic: 'cat', dur: 60, pose: 'sit', near: 1, need: { fun: .8 }, k: 1 },
  tvcook: { n: 'Émission de cuisine', ic: 'chef-hat', dur: 60, pose: 'sit', near: 1, need: { fun: .3 }, sk: 'cuisine', skm: .5 },
  tvsport: { n: 'Suivre le match', ic: 'soccer-ball', dur: 80, pose: 'sit', near: 1, need: { fun: .6 }, mood: ['Quel match !', 6, 180, 'energie'], k: 1 },
  tvdoc: { n: 'Documentaire', ic: 'planet', dur: 70, pose: 'sit', near: 1, need: { fun: .3 }, sk: 'logique', skm: .5, k: 1 },
  tvgame: { n: 'Jouer à la console', ic: 'joystick', dur: 70, pose: 'typesit', near: 1, need: { fun: .85 }, wear: 1, k: 1 },
  tvhorror: { n: 'Film qui fait peur', ic: 'ghost', dur: 100, pose: 'sit', near: 1, need: { fun: .7 }, mood: ['Un bruit dans le couloir', 6, 200, 'drole'], ad: 1 },
  game: { n: 'Jouer', ic: 'game-controller', dur: 70, pose: 'use', need: { fun: .8 }, wear: 1, k: 1 },
  pcgame: { n: 'Jouer en ligne', ic: 'game-controller', dur: 80, pose: 'type', need: { fun: .75 }, wear: 1, k: 1 },
  chat: { n: 'Discuter en ligne', ic: 'chats-circle', dur: 50, pose: 'type', need: { social: .5, fun: .15 }, ad: 1 },
  code: { n: 'S’exercer à coder', ic: 'code', dur: 70, pose: 'type', sk: 'tech', wear: 1, k: 1 },
  freelance: { n: 'Mission en freelance', ic: 'briefcase', dur: 150, pose: 'type', sk: 'tech', need: { fun: -.1 }, fx: 'freelance', min: ['tech', 2], ad: 1 },
  write: { n: 'Écrire…', ic: 'pen-nib', dur: 150, pose: 'type', sk: 'ecriture', fx: 'write', menu: 'genres' },
  homework: { n: 'Faire ses devoirs', ic: 'notebook', dur: 50, pose: 'type', sk: 'logique', skm: .7, fx: 'homework', k: 1, sc: 1 },
  jobs: { n: 'Chercher un métier', ic: 'briefcase', dur: 10, pose: 'type', fx: 'jobs', ad: 1 },
  darts: { n: 'Lancer des fléchettes', ic: 'target', dur: 35, pose: 'toss', need: { fun: .7 }, ad: 1 },
  foos: { n: 'Jouer au baby-foot', ic: 'soccer-ball', dur: 45, pose: 'use', need: { fun: .8 }, k: 1 },
  pinball: { n: 'Lancer une bille', ic: 'poker-chip', dur: 45, pose: 'use', need: { fun: .85 }, wear: 1, k: 1 },
  pool: { n: 'Jouer au billard', ic: 'circle', dur: 60, pose: 'use', need: { fun: .6 }, sk: 'logique', skm: .5 },
  chess: { n: 'Jouer aux échecs', ic: 'brain', dur: 70, pose: 'sit', sk: 'logique', need: { fun: .2 }, k: 1 },
  bowl: { n: 'Faire un strike', ic: 'bowling-ball', dur: 50, pose: 'toss', need: { fun: .85 }, sk: 'fitness', skm: .3, k: 1, mood: ['Strike !', 6, 200, 'fier'] },
  // savoir et création
  read: { n: 'Lire un roman', ic: 'book-open', dur: 60, pose: 'read', need: { fun: .4 }, sk: 'ecriture', skm: .4, k: 1 },
  study: { n: 'Étudier la logique', ic: 'brain', dur: 70, pose: 'read', sk: 'logique', k: 1 },
  studycook: { n: 'Lire un livre de recettes', ic: 'cooking-pot', dur: 60, pose: 'read', sk: 'cuisine', skm: .8 },
  studygarden: { n: 'Manuel de jardinage', ic: 'plant', dur: 60, pose: 'read', sk: 'jardin', skm: .8 },
  studybrico: { n: 'Manuel de bricolage', ic: 'wrench', dur: 60, pose: 'read', sk: 'brico', skm: .8 },
  paint: { n: 'Peindre…', ic: 'palette', dur: 130, pose: 'paint', sk: 'art', need: { fun: .22 }, fx: 'paint', menu: 'styles' },
  doodle: { n: 'Dessiner', ic: 'scribble-loop', dur: 40, pose: 'paint', sk: 'art', skm: .7, need: { fun: .6 }, k: 1, mood: ['Chef-d’œuvre à la craie', 6, 200, 'fier'] },
  pottery: { n: 'Tourner un pot', ic: 'jar', dur: 80, pose: 'typesit', sk: 'art', need: { fun: .25, hygiene: -.15 }, fx: 'pottery' },
  sew: { n: 'Coudre un vêtement', ic: 'needle', dur: 80, pose: 'typesit', sk: 'brico', need: { fun: .15 }, fx: 'sew' },
  photo: { n: 'Séance photo', ic: 'camera', dur: 50, pose: 'use', sk: 'photo', need: { fun: .3 }, fx: 'photo' },
  piano: { n: 'Jouer du piano', ic: 'piano-keys', dur: 70, pose: 'type', sk: 'musique', need: { fun: .35 }, snd: 'piano', k: 1 },
  guitar: { n: 'Jouer de la guitare', ic: 'guitar', dur: 60, pose: 'guitar', sk: 'musique', need: { fun: .4 }, snd: 'guitare', k: 1 },
  violin: { n: 'Jouer du violon', ic: 'music-note', dur: 60, pose: 'violin', sk: 'musique', need: { fun: .35 }, snd: 'violon', k: 1 },
  drums: { n: 'Taper sur la batterie', ic: 'metronome', dur: 50, pose: 'drums', sk: 'musique', need: { fun: .6, energy: -.05 }, snd: 'tambour', k: 1 },
  concert: { n: 'Donner un concert en ligne', ic: 'broadcast', dur: 90, pose: 'guitar', sk: 'musique', fx: 'concert', min: ['musique', 3], snd: 'guitare' },
  dj: { n: 'Mixer', ic: 'vinyl-record', dur: 70, pose: 'dj', sk: 'musique', skm: .8, need: { fun: .7 }, snd: 'basse', fx: 'dj' },
  karaoke: { n: 'Chanter au karaoké', ic: 'microphone-stage', dur: 45, pose: 'sing', sk: 'musique', skm: .7, need: { fun: .8 }, snd: 'voix', k: 1, mood: ['Voix d’or', 7, 240, 'fier'] },
  dance: { n: 'Danser', ic: 'music-notes', dur: 50, pose: 'dance', need: { fun: .8, energy: -.05, hygiene: -.06 }, sk: 'danse', k: 1 },
  ballet: { n: 'S’exercer à la barre', ic: 'person-simple-tai-chi', dur: 55, pose: 'ballet', need: { energy: -.08, fun: .25 }, sk: 'danse', skm: 1.2, k: 1, fit: 'sport' },
  stars: { n: 'Observer les étoiles', ic: 'star', dur: 60, pose: 'use', sk: 'logique', need: { fun: .4 }, mood: ['Tête dans les étoiles', 8, 300, 'inspire'], k: 1 },
  theory: { n: 'Remplir le tableau de calculs', ic: 'chalkboard', dur: 80, pose: 'paint', sk: 'logique', skm: 1.2 },
  science: { n: 'Mener une expérience', ic: 'flask', dur: 90, pose: 'use', sk: 'logique', fx: 'science' },
  micro: { n: 'Regarder au microscope', ic: 'microscope', dur: 45, pose: 'use', sk: 'logique', need: { fun: .2 }, k: 1 },
  craft: { n: 'Fabriquer…', ic: 'hammer', dur: 100, pose: 'cook', sk: 'brico', fx: 'craft', menu: 'crafts' },
  robot: { n: 'Assembler un robot', ic: 'robot', dur: 110, pose: 'cook', sk: 'tech', skm: .8, fx: 'robot', min: ['brico', 2] },
  // sport
  run: { n: 'Courir', ic: 'person-simple-run', dur: 50, pose: 'run', sk: 'fitness', need: { energy: -.14, hygiene: -.3, fun: .1 }, fx: 'sport', mood: ['Endorphines', 8, 240, 'energie'], fit: 'sport' },
  box: { n: 'Boxer', ic: 'boxing-glove', dur: 45, pose: 'box', sk: 'fitness', need: { energy: -.14, hygiene: -.3, fun: .25 }, fx: 'sport', mood: ['Défoulement', 8, 240, 'energie'], fit: 'sport' },
  lift: { n: 'Soulever des poids', ic: 'barbell', dur: 50, pose: 'lift', sk: 'fitness', need: { energy: -.15, hygiene: -.3 }, fx: 'sport', mood: ['Endorphines', 8, 240, 'energie'], fit: 'sport' },
  bike: { n: 'Pédaler', ic: 'bicycle', dur: 45, pose: 'bike', sk: 'fitness', need: { energy: -.12, hygiene: -.25, fun: .15 }, fx: 'sport', mood: ['Endorphines', 8, 240, 'energie'], fit: 'sport' },
  row: { n: 'Ramer', ic: 'boat', dur: 45, pose: 'row', sk: 'fitness', need: { energy: -.13, hygiene: -.28 }, fx: 'sport', mood: ['Endorphines', 8, 240, 'energie'], fit: 'sport' },
  climb: { n: 'Escalader', ic: 'mountains', dur: 40, pose: 'climb', sk: 'fitness', skm: 1.2, need: { energy: -.16, hygiene: -.2, fun: .4 }, fx: 'sport', mood: ['Vue du sommet', 9, 240, 'fier'], k: 1, fit: 'sport' },
  yoga: { n: 'Faire du yoga', ic: 'person-simple-tai-chi', dur: 50, pose: 'yoga', sk: 'fitness', skm: .7, need: { fun: .3, energy: .05 }, mood: ['Zen', 12, 360, 'focus'], fit: 'sport' },
  hoops: { n: 'Tirer au panier', ic: 'basketball', dur: 40, pose: 'toss', sk: 'fitness', skm: .7, need: { fun: .6, energy: -.08, hygiene: -.12 }, fx: 'sport', k: 1, fit: 'sport' },
  pingpong: { n: 'Jouer au ping-pong', ic: 'ping-pong', dur: 40, pose: 'pong', sk: 'fitness', skm: .7, need: { fun: .7, energy: -.07 }, fx: 'sport', k: 1, fit: 'sport' },
  volley: { n: 'Jouer au volley', ic: 'volleyball', dur: 45, pose: 'pong', sk: 'fitness', skm: .8, need: { fun: .75, energy: -.09, hygiene: -.12 }, fx: 'sport', k: 1, fit: 'bain' },
  tramp: { n: 'Rebondir', ic: 'arrow-fat-lines-up', dur: 30, pose: 'jump', sk: 'fitness', skm: .5, need: { fun: 1.1, energy: -.08 }, k: 1, mood: ['Apesanteur', 6, 180, 'drole'] },
  swim: { n: 'Nager', ic: 'swimming-pool', dur: 60, pose: 'swim', sk: 'fitness', skm: .8, need: { fun: .7, hygiene: .3, energy: -.08 }, fx: 'swim', k: 1, fit: 'bain' },
  splash: { n: 'S’éclabousser', ic: 'drop-half', dur: 30, pose: 'splash', need: { fun: 1, hygiene: .3 }, k: 1, fit: 'bain' },
  soak: { n: 'Se détendre dans l’eau', ic: 'waves', dur: 60, pose: 'soak', need: { fun: .6, hygiene: .3, energy: .05 }, mood: ['Bulles et vapeur', 9, 240, 'detente'], fit: 'bain' },
  // jardin et nature
  plant: { n: 'Semer…', ic: 'plant', dur: 15, pose: 'garden', sk: 'jardin', fx: 'plant', cond: o => !o.grow, menu: 'seeds', k: 1 },
  water: { n: 'Arroser et soigner', ic: 'drop', dur: 12, pose: 'garden', sk: 'jardin', fx: 'water', cond: o => o.grow && o.grow < 100 && !o.wet, k: 1 },
  harvest: { n: 'Récolter', ic: 'basket', dur: 15, pose: 'garden', sk: 'jardin', fx: 'harvest', cond: o => o.grow >= 100, k: 1 },
  bouquet: { n: 'Composer un bouquet', ic: 'flower-tulip', dur: 45, pose: 'cook', sk: 'jardin', cost: 10, fx: 'bouquet' },
  bonsai: { n: 'Tailler le bonsaï', ic: 'scissors', dur: 30, pose: 'use', sk: 'jardin', skm: .8, mood: ['Patience', 7, 240, 'focus'] },
  bees: { n: 'Récolter le miel', ic: 'drop-half-bottom', dur: 25, pose: 'garden', sk: 'jardin', fx: 'honey', cond: o => now() > (o.next || 0) },
  fish: { n: 'Pêcher', ic: 'fish', dur: 45, pose: 'fish', sk: 'peche', need: { fun: .3 }, fx: 'fish', k: 1 },
  birds: { n: 'Observer les oiseaux', ic: 'bird', dur: 25, pose: 'idle', need: { fun: .5 }, sk: 'photo', skm: .4, mood: ['Gazouillis', 6, 200, 'detente'], k: 1 },
  watchfish: { n: 'Contempler les poissons', ic: 'fish', dur: 30, pose: 'idle', need: { fun: .5 }, mood: ['Apaisement', 6, 200, 'focus'], k: 1 },
  admire: { n: 'Admirer', ic: 'eye', dur: 12, pose: 'idle', end: { fun: 8 }, mood: ['Sens du beau', 5, 180, 'inspire'], k: 1 },
  warm: { n: 'Se réchauffer', ic: 'campfire', dur: 45, pose: 'use', need: { fun: .5 }, mood: ['Au coin du feu', 7, 200, 'detente'], k: 1 },
  wish: { n: 'Faire un vœu', ic: 'shooting-star', dur: 8, pose: 'toss', cost: 20, fx: 'wish', k: 1 },
  snowman: { n: 'Décorer le bonhomme', ic: 'snowflake', dur: 25, pose: 'use', end: { fun: 25 }, mood: ['Nez en carotte', 6, 240, 'drole'], k: 1 },
  fireworks: { n: 'Lancer le feu d’artifice', ic: 'rocket-launch', dur: 12, pose: 'cheer', cost: 40, fx: 'fireworks', mood: ['Oh ! La belle bleue', 12, 360, 'drole'] },
  bubbles: { n: 'Lancer les bulles', ic: 'circles-three', dur: 15, pose: 'cheer', end: { fun: 16 }, fx: 'bubbles', k: 1 },
  pinata: { n: 'Taper la piñata', ic: 'horse', dur: 15, pose: 'box', cost: 15, end: { fun: 30 }, fx: 'pinata', k: 1 },
  // enfants
  toys: { n: 'Jouer aux figurines', ic: 'lego-smiley', dur: 40, pose: 'floorplay', need: { fun: 1 }, k: 1, kid: 1 },
  dolls: { n: 'Inventer une histoire', ic: 'house-simple', dur: 45, pose: 'floorplay', need: { fun: .9 }, sk: 'ecriture', skm: .5, k: 1, kid: 1 },
  swing: { n: 'Se balancer', ic: 'arrows-horizontal', dur: 30, pose: 'sit', need: { fun: 1 }, k: 1, mood: ['Cheveux au vent', 6, 200] },
  slide: { n: 'Descendre le toboggan', ic: 'person-simple-snowboard', dur: 18, pose: 'slide', need: { fun: 1.8 }, k: 1, kid: 1 },
  sandcastle: { n: 'Faire un château de sable', ic: 'castle-turret', dur: 40, pose: 'floorplay', need: { fun: .9, hygiene: -.1 }, sk: 'art', skm: .4, k: 1, mood: ['Architecte de plage', 6, 200, 'fier'] },
  ride: { n: 'Faire un tour', ic: 'horse', dur: 30, pose: 'sit', need: { fun: 1.4 }, cost: 8, mood: ['La tête qui tourne', 8, 240, 'drole'], k: 1 },
  hide: { n: 'Jouer dans la cabane', ic: 'tipi', dur: 45, pose: 'sitfloor', need: { fun: 1 }, k: 1, kid: 1, mood: ['Mot de passe secret', 7, 240, 'drole'] },
  train: { n: 'Faire rouler le train', ic: 'train-simple', dur: 40, pose: 'floorplay', need: { fun: .9 }, sk: 'logique', skm: .4, k: 1 },
  rockhorse: { n: 'Galoper', ic: 'horse', dur: 25, pose: 'bike', need: { fun: 1.3 }, k: 1, kid: 1 },
  plush: { n: 'Câliner la peluche', ic: 'heart', dur: 12, pose: 'hug', end: { fun: 12, social: 10 }, mood: ['Tout doux', 6, 240, 'detente'], k: 1 },
  candles: { n: 'Souffler les bougies', ic: 'cake', dur: 10, pose: 'blow', fx: 'candles', k: 1 },
  babyfeed: { n: 'Donner le biberon', ic: 'baby', dur: 14, pose: 'cradle', sk: 'famille', fx: 'baby', bb: 34, cond: o => o.baby, end: { social: 8 } },
  babycuddle: { n: 'Bercer', ic: 'hand-heart', dur: 14, pose: 'cradle', sk: 'famille', fx: 'baby', bb: 24, cond: o => o.baby, end: { social: 12 }, mood: ['Petit sourire', 8, 240, 'amour'], k: 1 },
  babysing: { n: 'Chanter une berceuse', ic: 'music-notes', dur: 16, pose: 'sing', sk: 'famille', fx: 'baby', bb: 20, cond: o => o.baby, end: { fun: 8 }, snd: 'voix', k: 1 },
  babygrow: { n: 'Fêter ses premiers pas', ic: 'footprints', dur: 10, pose: 'cheer', fx: 'babygrow', cond: o => o.baby && now() - o.baby.born > 1440 },
  // entretien
  repair: { n: 'Réparer', ic: 'wrench', dur: 45, pose: 'garden', sk: 'brico', fx: 'repair', cond: o => o.broken },
  clean: { n: 'Nettoyer', ic: 'broom', dur: 18, pose: 'cook', fx: 'clean', cond: o => (o.wear || 0) > 3, k: 1 },
  douse: { n: 'Éteindre le feu', ic: 'fire-extinguisher', dur: 10, pose: 'use', fx: 'douse', cond: o => o.fire },
  // boutiques des îles
  shopclothes: { n: 'Essayer des vêtements', ic: 'dress', dur: 15, pose: 'use', cost: 30, fx: 'style', k: 1 },
  shopgift: { n: 'Acheter un souvenir', ic: 'gift', dur: 10, pose: 'use', cost: 25, fx: 'souvenir', k: 1 },
  shopbroc: { n: 'Fouiller la brocante', ic: 'treasure-chest', dur: 20, pose: 'use', cost: 60, fx: 'broc' },
  shopbook: { n: 'Bouquiner', ic: 'books', dur: 30, pose: 'read', need: { fun: .6 }, sk: 'ecriture', skm: .5, k: 1 },
  shopfood: { n: 'Goûter les spécialités', ic: 'fork-knife', dur: 18, pose: 'eat', cost: 14, end: { hunger: 48, fun: 8 }, mood: ['Spécialité locale', 7, 240], k: 1 },
  sellfinds: { n: 'Vendre ses doubles', ic: 'coins', dur: 8, pose: 'use', fx: 'selldup', k: 1 },
  // sans objet
  goto: { n: 'Aller ici', ic: 'footprints', dur: 0, pose: 'idle', k: 1 },
  work: { n: 'Partir travailler', ic: 'briefcase', dur: 0, pose: 'idle' }, school: { n: 'Aller à l’école', ic: 'backpack', dur: 0, pose: 'idle', k: 1 }, out: { n: 'Sortir', ic: 'airplane-takeoff', dur: 0, pose: 'idle', k: 1 },
  emote: { n: 'Émote', ic: 'smiley', dur: 6, pose: 'wave', hide: 1, k: 1 },
  petcuddle: { n: 'Caresser', ic: 'hand-heart', dur: 12, pose: 'garden', end: { fun: 12, social: 14 }, mood: ['Boule de poils', 8, 240], k: 1 },
  petplay: { n: 'Jouer ensemble', ic: 'tennis-ball', dur: 25, pose: 'toss', end: { fun: 28, social: 10 }, k: 1 },
  petfeed: { n: 'Donner une friandise', ic: 'bone', dur: 8, pose: 'garden', end: { social: 6 }, cost: 3, k: 1 },
  pettrick: { n: 'Apprendre un tour', ic: 'magic-wand', dur: 30, pose: 'cheer', end: { fun: 16 }, k: 1 },
  faint: { n: 'Évanouissement', ic: 'moon', dur: 150, pose: 'lie', need: { energy: .25 }, hide: 1, k: 1 }
};

// ----- Interactions sociales : f amitié, r romance (adultes seulement), risk part de risque, c catégorie -----
const SOCCAT = { ami: ['Amical', 'chat-circle-dots'], drole: ['Drôle', 'smiley-wink'], amour: ['Tendre', 'heart'], famille: ['Famille', 'house-line'], ensemble: ['Ensemble', 'users'], mechant: ['Méchant', 'lightning'] };
const SOC = {
  talk: { c: 'ami', n: 'Discuter', ic: 'chat-circle-dots', f: 5, dur: 18 }, compliment: { c: 'ami', n: 'Complimenter', ic: 'star', f: 7, dur: 10, risk: .08 },
  askday: { c: 'ami', n: 'Demander des nouvelles', ic: 'sun-horizon', f: 6, dur: 14 }, hobby: { c: 'ami', n: 'Parler de sa passion', ic: 'lightbulb', f: 8, dur: 22, risk: .12 },
  deep: { c: 'ami', n: 'Parler à cœur ouvert', ic: 'hand-heart', f: 14, dur: 35, min: 35, risk: .1 }, advice: { c: 'ami', n: 'Demander un conseil', ic: 'question', f: 9, dur: 20, min: 20 },
  hug: { c: 'ami', n: 'Serrer dans ses bras', ic: 'hand-heart', f: 9, dur: 8, min: 25, pose: 'hug' }, five: { c: 'ami', n: 'Taper dans la main', ic: 'hand-palm', f: 6, dur: 5, min: 10, pose: 'five' },
  gift: { c: 'ami', n: 'Offrir un cadeau (50)', ic: 'gift', f: 16, dur: 10, cost: 50 }, flowers: { c: 'ami', n: 'Offrir des fleurs (20)', ic: 'flower-tulip', f: 10, dur: 8, cost: 20 },
  sorry: { c: 'ami', n: 'Présenter ses excuses', ic: 'handshake', f: 14, dur: 12, neg: 1 },
  joke: { c: 'drole', n: 'Raconter une blague', ic: 'smiley-wink', f: 9, dur: 14, risk: .25, emo: 'drole' }, gossip: { c: 'drole', n: 'Échanger des potins', ic: 'ear', f: 8, dur: 20, risk: .15 },
  imit: { c: 'drole', n: 'Imiter un canard', ic: 'bird', f: 10, dur: 12, risk: .3, emo: 'drole', pose: 'duck' }, story: { c: 'drole', n: 'Raconter une aventure', ic: 'compass', f: 11, dur: 25, risk: .18 },
  ghost: { c: 'drole', n: 'Histoire de fantômes', ic: 'ghost', f: 9, dur: 22, risk: .15 }, prank: { c: 'drole', n: 'Faire une farce', ic: 'smiley-sticker', f: 12, dur: 10, risk: .42, emo: 'drole' },
  flirt: { c: 'amour', n: 'Flirter', ic: 'heart', r: 11, f: 2, dur: 12, risk: .3, emo: 'amour' }, eyes: { c: 'amour', n: 'Se regarder dans les yeux', ic: 'eyes', r: 9, f: 3, dur: 12, risk: .15, minr: 15, emo: 'amour' },
  serenade: { c: 'amour', n: 'Chanter une sérénade', ic: 'music-notes', r: 14, f: 4, dur: 18, risk: .3, minr: 20, pose: 'sing', emo: 'amour' }, kiss: { c: 'amour', n: 'Embrasser', ic: 'heart', r: 15, f: 3, dur: 8, minr: 35, pose: 'hug', emo: 'amour', risk: .1 },
  slow: { c: 'amour', n: 'Danser un slow', ic: 'disco-ball', r: 12, f: 5, dur: 25, minr: 30, pose: 'hug', emo: 'amour' }, couple: { c: 'amour', n: 'Se mettre en couple', ic: 'heartbeat', r: 15, dur: 12, minr: 55, emo: 'amour', risk: .1 },
  marry: { c: 'amour', n: 'Demander en mariage (500)', ic: 'diamond', r: 25, dur: 15, minr: 85, cost: 500, emo: 'amour', risk: .05 }, babyplan: { c: 'amour', n: 'Appeler la cigogne', ic: 'baby', r: 5, dur: 14, minr: 60, risk: 0 },
  breakup: { c: 'amour', n: 'Rompre', ic: 'heart-break', f: -25, r: -100, dur: 15, mean: 1 },
  helphome: { c: 'famille', n: 'Aider aux devoirs', ic: 'notebook', f: 9, dur: 30, kidt: 1 }, bedtime: { c: 'famille', n: 'Raconter une histoire du soir', ic: 'book-open', f: 11, dur: 25, kidt: 1 },
  tickle: { c: 'famille', n: 'Jouer à chat', ic: 'person-simple-run', f: 10, dur: 14, kidt: 1, pose: 'cheer' }, proud: { c: 'famille', n: 'Dire sa fierté', ic: 'medal', f: 13, dur: 10, fam: 1 },
  scold: { c: 'famille', n: 'Gronder gentiment', ic: 'megaphone', f: -4, dur: 10, kidt: 1 }, allow: { c: 'famille', n: 'Demander de l’argent de poche', ic: 'coins', f: 1, dur: 10, askp: 1, risk: .35 },
  duo: { c: 'ensemble', n: 'Danser à deux', ic: 'music-notes', f: 9, dur: 25, min: 15, pose: 'dance' }, selfie: { c: 'ensemble', n: 'Prendre un selfie', ic: 'camera', f: 8, dur: 8, min: 10, pose: 'selfie' },
  rps: { c: 'ensemble', n: 'Pierre, feuille, ciseaux', ic: 'hand-peace', f: 7, dur: 12, pose: 'five' }, skydream: { c: 'ensemble', n: 'Regarder passer les nuages', ic: 'cloud-sun', f: 9, dur: 28 },
  teach: { c: 'ensemble', n: 'Partager son meilleur talent', ic: 'chalkboard-teacher', f: 7, dur: 35, min: 15 },
  movein: { c: 'ensemble', n: 'Proposer d’emménager', ic: 'house-line', dur: 12, min: 60 },
  tease: { c: 'mechant', n: 'Se moquer', ic: 'smiley-sad', f: -11, dur: 10, mean: 1 }, ignore: { c: 'mechant', n: 'Snober', ic: 'hand-palm', f: -7, dur: 6, mean: 1 }, boast: { c: 'mechant', n: 'Se vanter', ic: 'crown', f: -5, dur: 12, mean: 1, emo: 'fier' },
  argue: { c: 'mechant', n: 'Se disputer', ic: 'lightning', f: -18, r: -8, dur: 14, mean: 1, emo: 'colere' }
};
const LOVE = ['flirt', 'eyes', 'serenade', 'kiss', 'slow', 'couple', 'marry', 'babyplan', 'breakup']; // jamais proposées si l'une des deux personnes n'est pas adulte
const TOPICS = ['cat', 'airplane-tilt', 'pizza', 'music-notes', 'planet', 'book-open', 'cactus', 'football', 'coins', 'cake', 'ghost', 'camera', 'plant', 'umbrella', 'rocket', 'fish', 'sailboat', 'butterfly', 'ice-cream', 'joystick'];
// Émotes : libellé, icône, pose, durée en secondes réelles
const EMOTES = {
  wave: ['Saluer', 'hand-waving', 'wave', 3], dance: ['Danser', 'music-notes', 'dance', 9], disco: ['Disco', 'disco-ball', 'disco', 9], robot: ['Robot', 'robot', 'robot', 8], twist: ['Twist', 'tornado', 'twist', 8],
  clap: ['Applaudir', 'hands-clapping', 'clap', 4], cheer: ['Hourra', 'confetti', 'cheer', 4], laugh: ['Rire', 'smiley', 'laugh', 4], cry: ['Pleurer', 'drop', 'cry', 5], angry: ['Râler', 'smiley-angry', 'angry', 4],
  heart: ['Faire un cœur', 'heart', 'heart', 4], think: ['Réfléchir', 'brain', 'think', 6], bow: ['Révérence', 'crown-simple', 'bow', 4], sit: ['S’asseoir par terre', 'person-arms-spread', 'sitfloor', 25], jump: ['Sauter', 'arrow-fat-up', 'hop', 3], wheel: ['Faire la roue', 'arrow-clockwise', 'wheel', 2.6], duck: ['Canard', 'bird', 'duck', 6], yoga: ['Yoga', 'flower-lotus', 'yoga', 15], selfie: ['Selfie', 'camera', 'selfie', 5], sleep: ['S’allonger', 'moon', 'liefloor', 20]
};
const OUTINGS = {
  parc: ['Promenade', 'tree', 0, 120, { fun: 35, social: 20 }], cine: ['Cinéma', 'film-slate', 25, 150, { fun: 60 }],
  resto: ['Restaurant', 'wine', 60, 120, { hunger: 80, social: 20, fun: 20 }], club: ['Boîte de nuit', 'disco-ball', 40, 200, { fun: 75, social: 60, energy: -25, hygiene: -20 }, null, 1],
  spa: ['Spa des nuages', 'flower-lotus', 90, 150, { hygiene: 100, energy: 30, fun: 40 }], biblio: ['Bibliothèque', 'books', 0, 180, { fun: 10 }, 'logique'],
  salle: ['Salle d’escalade', 'mountains', 20, 120, { fun: 30, energy: -20, hygiene: -30 }, 'fitness'], musee: ['Musée', 'bank', 15, 120, { fun: 30 }, 'art'],
  manege: ['Fête foraine', 'ticket', 30, 150, { fun: 80, social: 25 }], stage: ['Stage de danse', 'person-simple-tai-chi', 35, 120, { fun: 35, energy: -15 }, 'danse'], opera: ['Opéra', 'mask-happy', 70, 180, { fun: 50, social: 15 }, 'musique'], rando: ['Randonnée', 'person-simple-hike', 0, 240, { fun: 45, energy: -30, hygiene: -30 }, 'fitness']
};

// ----- Cuisine, potager, collections -----
// l niveau, h faim, t minutes, tag : f four, g gril, p four à pizza ; ing : ingrédient du garde-manger qui rend le plat gratuit
const RECIPES = {
  salade: { n: 'Salade du jardin', l: 0, cost: 6, h: 42, t: 20, c: '#7ab648', tag: 'f', ing: 'tomate' }, oeufs: { n: 'Œufs au plat', l: 0, cost: 5, h: 45, t: 18, c: '#ffd45e', tag: 'f' },
  pates: { n: 'Pâtes au beurre', l: 0, cost: 8, h: 54, t: 26, c: '#f0c56a', tag: 'f' }, crepes: { n: 'Crêpes', l: 1, cost: 8, h: 50, t: 34, c: '#e6b26a', tag: 'f', m: ['Odeur de crêpes', 6] },
  soupe: { n: 'Soupe de carottes', l: 1, cost: 6, h: 50, t: 35, c: '#ff8a3c', tag: 'f', ing: 'carotte' }, ratatouille: { n: 'Ratatouille', l: 2, cost: 12, h: 64, t: 52, c: '#d9533c', tag: 'f', ing: 'tomate' },
  risotto: { n: 'Risotto aux champignons', l: 3, cost: 20, h: 76, t: 55, c: '#eadbb8', tag: 'f' }, tarte: { n: 'Tarte aux fraises', l: 3, cost: 18, h: 55, t: 60, c: '#ff4b5c', tag: 'f', ing: 'fraise', m: ['Douceur fruitée', 12] },
  sushi: { n: 'Sushis', l: 4, cost: 30, h: 78, t: 60, c: '#ff9d7a', tag: 'f', ing: 'poisson' }, curry: { n: 'Curry aux piments', l: 4, cost: 22, h: 82, t: 60, c: '#e09a2b', tag: 'f', ing: 'piment' },
  lasagnes: { n: 'Lasagnes', l: 5, cost: 26, h: 92, t: 78, c: '#c94f35', tag: 'f' }, paella: { n: 'Paella', l: 6, cost: 38, h: 94, t: 80, c: '#f2b52f', tag: 'f', ing: 'poisson' },
  souffle: { n: 'Soufflé au fromage', l: 7, cost: 32, h: 86, t: 75, c: '#f3cf7a', tag: 'f', m: ['Il n’est pas retombé', 15] }, bouilla: { n: 'Bouillabaisse', l: 8, cost: 45, h: 97, t: 95, c: '#e2703a', tag: 'f', ing: 'poisson' },
  piece: { n: 'Pièce montée', l: 9, cost: 70, h: 90, t: 115, c: '#e8b13c', tag: 'f', m: ['Digne d’un mariage', 20] }, ileflo: { n: 'Île flottante', l: 10, cost: 60, h: 100, t: 90, c: '#fffaf0', tag: 'f', m: ['Le goût du chez-soi', 26] },
  brochettes: { n: 'Brochettes', l: 0, cost: 11, h: 56, t: 30, c: '#b0563a', tag: 'g' }, mais: { n: 'Épis de maïs', l: 0, cost: 6, h: 42, t: 24, c: '#ffd23c', tag: 'g' }, burger: { n: 'Burger maison', l: 2, cost: 14, h: 70, t: 38, c: '#c07a3c', tag: 'g', ing: 'tomate' },
  poissong: { n: 'Poisson grillé', l: 3, cost: 24, h: 80, t: 42, c: '#d9c7a0', tag: 'g', ing: 'poisson' }, festin: { n: 'Grand festin braisé', l: 6, cost: 45, h: 100, t: 75, c: '#8e3f2b', tag: 'g', m: ['Le goût du feu de bois', 16] },
  margherita: { n: 'Margherita', l: 0, cost: 12, h: 62, t: 30, c: '#e8553c', tag: 'p', ing: 'tomate' }, piquante: { n: 'Pizza piquante', l: 3, cost: 18, h: 78, t: 38, c: '#d63a2b', tag: 'p', ing: 'piment' }, truffe: { n: 'Pizza à la truffe', l: 7, cost: 48, h: 96, t: 48, c: '#e9d9b0', tag: 'p', m: ['Luxe en part triangulaire', 18] }
};
const PLANTS = {
  tomate: { n: 'Tomates', cost: 8, val: 45, g: 1, l: 0, c: '#e8452c', f: 'ball' }, carotte: { n: 'Carottes', cost: 6, val: 36, g: 1.25, l: 0, c: '#ff8a3c', f: 'root' }, fraise: { n: 'Fraises', cost: 10, val: 56, g: 1, l: 1, c: '#ff3b5c', f: 'low' },
  tournesol: { n: 'Tournesols', cost: 12, val: 68, g: .85, l: 1, c: '#ffc23c', f: 'flower' }, lavande: { n: 'Lavande', cost: 14, val: 80, g: .8, l: 2, c: '#a08ae8', f: 'spike' }, citrouille: { n: 'Citrouilles', cost: 16, val: 98, g: .6, l: 3, c: '#ff8a2b', f: 'big' },
  piment: { n: 'Piments', cost: 18, val: 112, g: .75, l: 4, c: '#d92f2f', f: 'ball' }, ananas: { n: 'Ananas', cost: 24, val: 155, g: .5, l: 5, c: '#e8b13c', f: 'pine' }, orchidee: { n: 'Orchidées', cost: 35, val: 225, g: .42, l: 6, c: '#ff8fd0', f: 'flower' }, lune: { n: 'Fleurs de lune', cost: 50, val: 350, g: .33, l: 8, c: '#9fe8ff', f: 'glow' }
};
const GENRES = { roman: ['Un roman', 'book-open', 1, 0], poesie: ['Des poèmes', 'feather', .8, 0], jeunesse: ['Un album jeunesse', 'baby', 1.05, 1], polar: ['Un polar', 'detective', 1.2, 2], sf: ['De la science-fiction', 'rocket', 1.35, 4], theatre: ['Une pièce de théâtre', 'mask-happy', 1.5, 6], memoires: ['Ses mémoires', 'scroll', 2, 9] };
const TITRES = { roman: ['Les Nuages lents', 'Un dimanche en l’air', 'Vertige'], poesie: ['Plumes', 'Petits vents', 'L’Heure bleue'], jeunesse: ['Le Canard qui volait mal', 'Bonne nuit, petite île'], polar: ['Le Voisin du dessous', 'Meurtre au ponton', 'Qui a coupé la corde ?'], sf: ['Orbite basse', 'La Dernière Île', 'Taxi 3000'], theatre: ['Le Balcon de travers', 'Tempête à table'], memoires: ['Ma vie là-haut', 'Mémoires d’un nuage'] };
const STYLES = { paysage: ['Un paysage', 'mountains', 1, 0], abstrait: ['De l’abstrait', 'shapes', 1.05, 0], portrait: ['Un portrait', 'smiley', 1.15, 2], pop: ['Du pop art', 'star', 1.3, 4], nuit: ['Une nuit étoilée', 'moon-stars', 1.5, 6] };
const CRAFTS = { vendre: ['Un objet à vendre', 'coins', 0, null], nichoir: ['Un nichoir', 'bird', 1, 'birdbath'], tabouret: ['Un tabouret', 'stool', 1, 'stool'], lampe: ['Une lampe', 'lamp', 2, 'lamp'], cheval: ['Un cheval à bascule', 'horse', 3, 'rockhorse'], horloge: ['Une horloge comtoise', 'clock', 5, 'clock'], sculpture: ['Une sculpture', 'shapes', 7, 'sculpt'] };
// Trésors à trouver en se promenant : nom, couleur, valeur (du plus commun au plus rare)
const COLL = {
  plume: { n: 'Plumes rares', ic: 'feather', w: 'Chez vous et partout', it: [['Plume de pie', '#3f4a86', 6], ['Plume de flamant', '#ff8fb4', 9], ['Plume de geai', '#3f8fe0', 12], ['Plume de paon', '#12a89c', 22], ['Plume dorée', '#ffc23c', 48], ['Plume de phénix', '#ff5f4a', 110]] },
  coquillage: { n: 'Coquillages', ic: 'waves', w: 'Plage du Grand Bleu', it: [['Coque', '#f3dcc0', 6], ['Bulot', '#d9a06c', 9], ['Étoile de mer', '#ff8a5c', 14], ['Oursin', '#8d5fae', 20], ['Nautile', '#ffb0a0', 45], ['Conque arc-en-ciel', '#7fe3d8', 115]] },
  champignon: { n: 'Champignons', ic: 'umbrella', w: 'Forêt des Lanternes', it: [['Girolle', '#ffb02b', 6], ['Cèpe', '#a9683c', 10], ['Morille', '#7d5a44', 14], ['Amanite rouge', '#e8352c', 20], ['Champi bleu', '#4f8df0', 42], ['Truffe lumineuse', '#b6ff9a', 120]] },
  papillon: { n: 'Papillons', ic: 'butterfly', w: 'Parc suspendu', it: [['Citron', '#ffe14a', 6], ['Piéride', '#ffffff', 9], ['Vulcain', '#e8552c', 14], ['Morpho', '#2f8ff0', 24], ['Apollon', '#ffb0c8', 46], ['Papillon de verre', '#b8f4ff', 118]] },
  cristal: { n: 'Cristaux', ic: 'diamond', w: 'Pic des Cristaux', it: [['Quartz', '#f4f1ff', 8], ['Ambre', '#ffae3c', 12], ['Jade', '#3fbf8a', 18], ['Rubis', '#e8304a', 30], ['Saphir', '#3a6cf0', 55], ['Pierre de ciel', '#8ff0ff', 130]] },
  poisson: { n: 'Poissons-nuages', ic: 'fish', w: 'À la pêche, sur un ponton ou une mare', it: [['Brumelet', '#c9d8e6', 8], ['Gardon vapeur', '#9fc3d9', 10], ['Rougelin', '#ff7a5c', 14], ['Cumulus', '#ffffff', 18], ['Perche d’orage', '#6a74c8', 26], ['Poisson-lune', '#fff0b0', 38], ['Truite arc-en-ciel', '#7fe3a8', 55], ['Raie des vents', '#8fb0ff', 80], ['Dragonnet doré', '#ffc23c', 120], ['Baleineau céleste', '#5fd0ff', 240]] }
};
const collName = id => { const m = id.match(/^([a-z]+)(\d+)$/), c = m && COLL[m[1]]; return c && c.it[+m[2]] || null; };

// ----- Apparence des maisons -----
const COLS = ['#ff5f4a', '#12a89c', '#ffc23c', '#3a4fb0', '#f6f1ea', '#33304a', '#f59bb5', '#7a9e4b', '#8ec9ef', '#ff8a3c', '#a9e0d2', '#8f5fae', '#b7342c', '#c7b8a3', '#6d6a80', '#20775a'];
const WOODS = [['Miel', '#c98f5e'], ['Noyer', '#7b4a34'], ['Blanchi', '#efe2cc'], ['Noir', '#3b3750'], ['Rosé', '#e3a59a'], ['Amande', '#9dbfa8'], ['Acier', '#c3c8d2'], ['Laiton', '#e0ab42']];
const FLOORS = [null,
  { n: 'Parquet miel', c: '#dba463', p: 'plank' }, { n: 'Parquet foncé', c: '#7b4a34', p: 'plank' }, { n: 'Bois blanchi', c: '#e9dcc6', p: 'plank' },
  { n: 'Damier corail', c: '#ff9b87', c2: '#fff3ea', p: 'check' }, { n: 'Damier noir', c: '#34324a', c2: '#f4f1ee', p: 'check' }, { n: 'Carreaux menthe', c: '#a9e0d2', c2: '#c9eee4', p: 'check' },
  { n: 'Terrazzo', c: '#f2ebe2', p: 'terra' }, { n: 'Béton ciré', c: '#b9b7bd', p: 'plain' }, { n: 'Moquette bleue', c: '#4d63c4', p: 'plain' }, { n: 'Moquette rose', c: '#f3a3b9', p: 'plain' },
  { n: 'Dalles de jardin', c: '#d9d2c6', c2: '#cbc3b5', p: 'check' }, { n: 'Terrasse en bois', c: '#c08b5c', p: 'plank' }, { n: 'Sable', c: '#f1dba6', p: 'plain' },
  { n: 'Point de Hongrie', c: '#cf9656', c2: '#b87d42', p: 'chev' }, { n: 'Chevrons gris', c: '#a8a4b2', c2: '#8f8b9c', p: 'chev' }, { n: 'Marbre blanc', c: '#f6f3f0', c2: '#cfc9d4', p: 'marbre' }, { n: 'Marbre nuit', c: '#39365a', c2: '#e8b13c', p: 'marbre' },
  { n: 'Damier soleil', c: '#ffc23c', c2: '#fff3cf', p: 'check' }, { n: 'Damier sarcelle', c: '#12857d', c2: '#e6f5ef', p: 'check' }, { n: 'Zellige bleu', c: '#2f6fc0', c2: '#7fb6ee', p: 'mosaic' }, { n: 'Zellige vert', c: '#1f8a6a', c2: '#7fd1ae', p: 'mosaic' }, { n: 'Tomettes', c: '#c9603f', c2: '#b04f33', p: 'hex' }, { n: 'Hexagones roses', c: '#f7bccb', c2: '#ef9db3', p: 'hex' },
  { n: 'Tatami', c: '#d6cf94', c2: '#5d6b3f', p: 'tatami' }, { n: 'Moquette verte', c: '#5fa06a', p: 'plain' }, { n: 'Moquette noire', c: '#3a3650', p: 'plain' }, { n: 'Moquette soleil', c: '#ffcf57', p: 'plain' }, { n: 'Pois', c: '#fff1e6', c2: '#ff7a66', p: 'dots' }, { n: 'Nuit étoilée', c: '#23264e', c2: '#ffe28a', p: 'dots' },
  { n: 'Pavés', c: '#a5a0b0', c2: '#8b8698', p: 'pave' }, { n: 'Pavés rouges', c: '#c4654d', c2: '#a9523e', p: 'pave' }, { n: 'Gazon tondu', c: '#7cc558', c2: '#6db54b', p: 'check' }, { n: 'Gravier', c: '#d8cfc4', p: 'terra' }, { n: 'Neige', c: '#f2f7fa', p: 'plain' }];
const PAINTS = [
  { n: 'Blanc', c: '#fbf7f1', p: 'plain' }, { n: 'Corail', c: '#ff8b76', p: 'plain' }, { n: 'Sarcelle', c: '#1b9c93', p: 'plain' }, { n: 'Soleil', c: '#ffd264', p: 'plain' }, { n: 'Nuit', c: '#2f3560', p: 'plain' }, { n: 'Rose thé', c: '#f7bccb', p: 'plain' }, { n: 'Pistache', c: '#bcd9a0', p: 'plain' },
  { n: 'Rayures corail', c: '#fff1e6', c2: '#ff9f8c', p: 'stripe' }, { n: 'Rayures marine', c: '#f7f4ee', c2: '#4458a8', p: 'stripe' }, { n: 'Soubassement sarcelle', c: '#fdf4e4', c2: '#12857d', p: 'half' }, { n: 'Soubassement nuit', c: '#f7c9b4', c2: '#3b3560', p: 'half' }, { n: 'Briques', c: '#c65f49', c2: '#e2806a', p: 'brick' }, { n: 'Briques blanches', c: '#dcd5cc', c2: '#fbf8f3', p: 'brick' }, { n: 'Faïence', c: '#bfe8e2', c2: '#eafaf7', p: 'tile' },
  { n: 'Ciel', c: '#a8dcf0', p: 'plain' }, { n: 'Lavande', c: '#cfc3ee', p: 'plain' }, { n: 'Abricot', c: '#ffc69a', p: 'plain' }, { n: 'Terre', c: '#b9694a', p: 'plain' }, { n: 'Forêt', c: '#2f6b52', p: 'plain' }, { n: 'Anthracite', c: '#4a475c', p: 'plain' }, { n: 'Grès', c: '#ddd0bd', p: 'plain' },
  { n: 'Rayures soleil', c: '#fff6dd', c2: '#ffcf57', p: 'stripe' }, { n: 'Rayures pistache', c: '#f4f8ea', c2: '#a9cf88', p: 'stripe' }, { n: 'Soubassement corail', c: '#fff3ea', c2: '#ff7a66', p: 'half' }, { n: 'Soubassement forêt', c: '#eef3dc', c2: '#3b7a5a', p: 'half' }, { n: 'Lambris miel', c: '#d6a067', c2: '#c48c52', p: 'wood' }, { n: 'Lambris blanc', c: '#f3ede2', c2: '#dfd6c6', p: 'wood' }, { n: 'Rondins', c: '#a56b42', c2: '#8d5633', p: 'log' },
  { n: 'Pois corail', c: '#fff6ef', c2: '#ff7a66', p: 'dots' }, { n: 'Pois nuit', c: '#2f3560', c2: '#ffd86a', p: 'dots' }, { n: 'Feuillage', c: '#e8f1dc', c2: '#5fa06a', p: 'leaf' }, { n: 'Feuillage rose', c: '#ffe3e6', c2: '#e2758c', p: 'leaf' }, { n: 'Damier mural', c: '#fff8ec', c2: '#12a89c', p: 'check' }, { n: 'Faïence noire', c: '#55526a', c2: '#34324a', p: 'tile' }, { n: 'Briques nuit', c: '#2c2a42', c2: '#454160', p: 'brick' }, { n: 'Nuages', c: '#9fd8ee', c2: '#ffffff', p: 'cloud' }];
const DOORS = ['Pleine', 'Vitrée', 'Hublot', 'De grange', 'À la française', 'Rideau de perles'];
const WINDOWS = ['Classique', 'Grande baie', 'Hublot', 'Bandeau', 'Vitrail', 'Petits carreaux'];
const ARCHES = ['Bois', 'Blanche', 'Voûte'];
const FENCES = ['Piquets blancs', 'Rondins', 'Fer forgé', 'Muret', 'Bambou'];
const ROOFS = [['Tuiles', 'tile'], ['Ardoises', 'slate'], ['Toit plat', 'flat'], ['Chaume', 'straw']];

// ----- Apparence des personnages -----
const SKINS = ['#ffdcc4', '#f6c39c', '#e2a273', '#c07f50', '#935a37', '#623a26', '#8fd3c0', '#b7a6e8', '#ffe9da', '#eab088', '#a96a42', '#4a2b1d', '#9fcdf2', '#ff9fae', '#c9c6d6', '#a9d27a'];
const SKIN_ORDER = [8, 0, 1, 9, 2, 3, 10, 4, 5, 11, 6, 7, 12, 13, 14, 15];
const HAIRC = ['#2a2030', '#5a3524', '#9a5b2e', '#e0a94c', '#f3dfae', '#c9432b', '#d9d6dc', '#ff7fa5', '#22a7a0', '#4a5bd0', '#7a3b2e', '#8d8896', '#8f5fae', '#ff8a3c', '#7ab648', '#ffffff'];
const CLOTH = ['#ff5f4a', '#ffc23c', '#12a89c', '#3a4fb0', '#f6f1ea', '#33304a', '#f59bb5', '#7a9e4b', '#a8552f', '#8ec9ef', '#ff8a3c', '#a9e0d2', '#8f5fae', '#b7342c', '#c7b8a3', '#6d6a80', '#20775a', '#ffe28a'];
const EYEC = ['#241a33', '#5a3524', '#8a5a2b', '#3f8f5a', '#2f7fd0', '#7d8a9c', '#e0962b', '#8f5fd0', '#e0457a'];
const LOOK = {
  hair: ['Court', 'Long', 'Carré', 'Chignon', 'Afro', 'Queue-de-cheval', 'Crête', 'Bouclé', 'Rasé', 'Chauve', 'Tresses', 'Mèche', 'Couettes', 'Macarons', 'Ondulé', 'Frange', 'Locks', 'Banane', 'Au bol', 'Épis', 'Tresse de côté', 'Palmier', 'Dégradé', 'Sirène'],
  brow: ['Naturels', 'Épais', 'Fins', 'Arqués', 'Froncés'], eye: ['Ronds', 'Grands', 'En amande', 'Rieurs', 'Endormis', 'Cils longs', 'Étincelants'], nose: ['Bouton', 'Petit', 'Pointu', 'Large', 'Retroussé'],
  mouth: ['Sourire', 'Doux', 'Neutre', 'Grand sourire', 'Moue', 'Petit o', 'Langue tirée', 'Rouge à lèvres', 'Dents du bonheur'],
  face: ['Aucun', 'Taches de rousseur', 'Grain de beauté', 'Joues roses', 'Fard sarcelle', 'Pansement', 'Peinture de fête', 'Paillettes'],
  beard: ['Aucune', 'Moustache', 'Barbe courte', 'Barbe longue', 'Bouc', 'Favoris', 'Guidon'],
  top: ['T-shirt', 'Chemise', 'Pull à col', 'Débardeur', 'Veste', 'Rayures', 'Salopette', 'Sweat à capuche', 'Blouson', 'Cardigan', 'Gilet', 'Manteau long', 'Kimono', 'Maillot de sport', 'Cape', 'Costume', 'Poncho', 'Tenue de bain', 'Pyjama', 'Tablier'],
  bot: ['Pantalon', 'Short', 'Jupe', 'Robe longue', 'Pantalon large', 'Jupe longue', 'Robe courte', 'Jean retroussé', 'Collant', 'Tutu'],
  shoe: ['Baskets', 'Bottes', 'Sandales', 'Mocassins', 'Bottes de pluie', 'Pieds nus', 'Patins', 'Chaussons lapin'],
  pat: ['Uni', 'Rayures', 'Pois', 'Cœur', 'Étoile', 'Éclair', 'Fleurs', 'Losanges', 'Nuage', 'Bicolore'],
  acc: ['Aucun', 'Lunettes rondes', 'Lunettes de soleil', 'Écharpe', 'Casque audio', 'Boucles d’oreilles', 'Sac à dos', 'Lunettes cœur', 'Nœud papillon', 'Collier de perles', 'Cache-œil', 'Monocle', 'Ailes de papillon', 'Bandana', 'Lunettes carrées', 'Médaille'],
  hat: ['Aucun', 'Bonnet', 'Casquette', 'Béret', 'Canotier', 'Couronne de fleurs', 'Oreilles de chat', 'Couronne', 'Haut-de-forme', 'Chapeau western', 'Bob', 'Chapeau pointu', 'Nœud', 'Casque de pilote', 'Toque', 'Auréole', 'Bonnet de fête', 'Antennes', 'Oreilles de lapin'],
  body: ['Fine', 'Moyenne', 'Ronde', 'Musclée'], tall: ['Petite', 'Moyenne', 'Grande'],
  voice: ['Grave', 'Moyenne', 'Aiguë', 'Robot'], gait: ['Naturelle', 'Énergique', 'Nonchalante', 'Dansante', 'Élégante', 'À pas de loup']
};
const FITS = { nuit: ['Nuit', 'moon'], sport: ['Sport', 'barbell'], bain: ['Bain', 'waves'], fete: ['Fête', 'confetti'] };
const PRENOMS = ['Lila', 'Basile', 'Naïa', 'Octave', 'Zoé', 'Ismaël', 'Colette', 'Andréa', 'Mila', 'Gaspard', 'Awa', 'Lucien', 'Perle', 'Noam', 'Suzon', 'Elio', 'Iris', 'Malik', 'Capucine', 'Tao', 'Margot', 'Solal', 'Fatou', 'Augustin', 'Yuki', 'Rose', 'Anouk', 'Diego', 'Salomé', 'Ulysse', 'Camille', 'Sacha'];
const NOMS = ['Lenoir', 'Marceau', 'Vasseur', 'Diallo', 'Rivoire', 'Caillou', 'Ferrand', 'Benali', 'Castel', 'Nguyen', 'Oliveira', 'Dupré', 'Sorel', 'Traoré', 'Vega', 'Bellanger'];
const PETNAMES = ['Biscuit', 'Nuage', 'Pépite', 'Moustache', 'Caramel', 'Zéphyr', 'Tofu', 'Plume', 'Radis', 'Gaufrette', 'Pistache', 'Comète'];
const PETS = { cat: ['Chat', 'cat', 200], dog: ['Chien', 'dog', 200], lapin: ['Lapin', 'rabbit', 150], canard: ['Canard', 'bird', 120], renard: ['Renard', 'paw-print', 450], tortue: ['Tortue', 'shield', 180], herisson: ['Hérisson', 'cactus', 220], dragon: ['Mini-dragon', 'fire', 2500] };

// ----- Voisins : nom, apparence, traits, âge -----
const NPCS = [
  ['Inès Vautrin', { skin: 2, hair: 5, hc: 0, top: 4, tc: 0, bot: 0, bc: 5, acc: 5 }, ['sociable', 'ambitieux']], ['Marlo Quint', { skin: 4, hair: 4, hc: 0, top: 5, tc: 1, bot: 1, bc: 3, acc: 1 }, ['drole', 'creatif']],
  ['Solène Abadie', { skin: 0, hair: 1, hc: 5, top: 2, tc: 7, bot: 2, bc: 8, hat: 3 }, ['romantique', 'vert']], ['Kofi Duval', { skin: 5, hair: 8, hc: 0, top: 3, tc: 2, bot: 1, bc: 4, body: 3, tall: 2, beard: 2 }, ['sportif', 'optimiste']],
  ['Yuna Lemaire', { skin: 1, hair: 2, hc: 8, top: 7, tc: 6, bot: 4, bc: 5, acc: 4 }, ['genie', 'noctambule']], ['Raoul Pépin', { skin: 1, hair: 9, hc: 6, top: 6, tc: 3, bot: 0, bc: 3, body: 2, beard: 1, hat: 4 }, ['gourmand', 'drole']],
  ['Noor Belkacem', { skin: 3, hair: 7, hc: 1, top: 1, tc: 4, bot: 3, bc: 2, acc: 3 }, ['creatif', 'romantique']], ['Théo Lafleur', { skin: 2, hair: 11, hc: 3, top: 4, tc: 5, bot: 0, bc: 9, acc: 2, tall: 2 }, ['paresseux', 'sociable']],
  ['Amara Koné', { skin: 11, hair: 13, hc: 0, top: 12, tc: 10, bot: 5, bc: 13, eye: 5, acc: 9, shoe: 3, sc: 1 }, ['danseur', 'genereux']], ['Pablo Reyes', { skin: 10, hair: 17, hc: 0, top: 8, tc: 8, bot: 7, bc: 3, beard: 6, shoe: 1, sc: 8 }, ['aventurier', 'fetard']],
  ['Ingrid Solberg', { skin: 8, hair: 20, hc: 4, top: 11, tc: 16, bot: 8, bc: 5, ec: 4, shoe: 1, sc: 5, tall: 2 }, ['zen', 'marin']], ['Kenji Morel', { skin: 1, hair: 19, hc: 9, top: 13, tc: 3, pat: 5, pc: 1, bot: 1, bc: 5, acc: 14 }, ['geek', 'timide']],
  ['Céleste Roy', { skin: 9, hair: 14, hc: 12, top: 0, tc: 17, pat: 6, pc: 0, bot: 6, bc: 0, hat: 5, eye: 1, ec: 3 }, ['reveur', 'animaux']],
  ['Élise Fontanel', { skin: 0, hair: 3, hc: 6, top: 9, tc: 6, bot: 5, bc: 15, acc: 1, body: 2, tall: 0 }, ['lecteur', 'familial'], 'senior'], ['Armand Bossuet', { skin: 9, hair: 9, hc: 15, top: 15, tc: 15, pc: 13, bot: 0, bc: 15, beard: 3, hat: 8, acc: 11 }, ['ronchon', 'perfectionniste'], 'senior'],
  ['Jade Moreau', { skin: 3, hair: 12, hc: 7, top: 7, tc: 11, pat: 4, pc: 0, bot: 1, bc: 3, acc: 4, shoe: 6, sc: 1 }, ['fetard', 'danseur'], 'ado'], ['Hugo Santini', { skin: 2, hair: 22, hc: 1, top: 13, tc: 0, bot: 1, bc: 4, hat: 2 }, ['sportif', 'gaffeur'], 'ado'],
  ['Nina Vautrin', { skin: 2, hair: 13, hc: 0, top: 6, tc: 1, bot: 0, bc: 1, face: 1, shoe: 4, sc: 0 }, ['drole', 'aventurier'], 'enfant'], ['Sacha Duval', { skin: 4, hair: 4, hc: 0, top: 0, tc: 2, pat: 8, pc: 4, bot: 1, bc: 5, acc: 6 }, ['animaux', 'gourmand'], 'enfant'], ['Léo Lafleur', { skin: 1, hair: 18, hc: 3, top: 5, tc: 3, bot: 1, bc: 8, acc: 1 }, ['genie', 'timide'], 'enfant']
];
// Foyers prêts à jouer
const FAMS = {
  duo: { n: 'Marceau-Okoro', d: 'Un couple d’artistes gourmands', ic: 'palette', house: 'villa', link: 'couple' },
  tribu: { n: 'Bellanger', d: 'Deux parents, une ado, un petit et un chien', ic: 'baby-carriage', house: 'famille', link: 'parents' },
  colocs: { n: 'Les Colocs', d: 'Quatre amis, zéro ménage', ic: 'beer-stein', house: 'loft', link: 'amis' },
  solo: { n: 'Benali', d: 'Une aventurière et son renard', ic: 'compass', house: 'cabane', link: 'amis' },
  anciens: { n: 'Castel', d: 'Deux retraités et leur jardin', ic: 'plant', house: 'serre', link: 'couple' },
  lune: { n: 'Vega', d: 'Des scientifiques sur la Lune', ic: 'rocket-launch', house: 'lune', link: 'amis' }
};

const EVENTS = [
  { t: 'Colis mystère', ic: 'package', d: 'Un drone dépose un colis sans adresse devant la porte.', o: [['L’ouvrir', () => Math.random() < .6 ? gain(350, 'Le colis cachait 350 plumes.') : moodAll('Confettis partout', -4, 'gene', 'Une bombe à confettis. Partout.')], ['Le rapporter à la poste', () => moodAll('Conscience légère', 9, null, 'Le facteur est ravi, et vous aussi.')]] },
  { t: 'Un investissement ?', ic: 'chart-line-up', d: 'Un voisin cherche 500 plumes pour lancer un café volant.', o: [['Investir 500', () => S.money < 500 ? toast('Pas assez de plumes.') : Math.random() < .55 ? gain(700, 'Le café cartonne : 700 plumes de bénéfice.') : gain(-500, 'Le café s’est envolé, vos plumes aussi.')], ['Refuser poliment', () => toast('Prudence est mère de sûreté.')]] },
  { t: 'Chanson entêtante', ic: 'music-notes', d: 'Impossible de s’enlever cette mélodie de la tête.', o: [['La chanter à tue-tête', () => { const s = sel(); addXp(s, 'musique', 60); moodlet(s, 'Mélodie du jour', 7, 300, 'inspire'); toast(s.name + ' gagne en musique.'); }], ['L’ignorer', () => toast('Elle revient. Elle revient toujours.')]] },
  { t: 'Concours photo', ic: 'camera', d: 'Le journal du quartier récompense la plus belle maison.', o: [['Participer', () => { const e = S.objs.reduce((a, o) => a + (OBJ[o.t].deco || 0), 0); e > 45 ? gain(600, 'Premier prix ! 600 plumes.') : toast('Pas cette fois : ajoutez de la décoration.'); }], ['Laisser passer', () => toast('L’an prochain, peut-être.')]] },
  { t: 'Tempête de plumes', ic: 'feather', d: 'Des plumes tombent du ciel. Littéralement.', o: [['Courir les ramasser', () => gain(120 + Math.random() * 250 | 0, 'Belle récolte !')], ['Admirer le spectacle', () => moodAll('Moment magique', 12, 'inspire', 'Tout le foyer a les yeux qui brillent.')]] },
  { t: 'Voisin bruyant', ic: 'speaker-high', d: 'La musique du voisin fait trembler les vitres.', o: [['Aller danser avec lui', () => moodAll('Fête improvisée', 10, 'energie', 'Finalement, il a bon goût.')], ['Demander le silence', () => { addXp(sel(), 'charisme', 60); toast(sel().name + ' gagne en charisme.'); }]] },
  { t: 'Chat perché', ic: 'cat', d: 'Un chat miaule tout en haut de l’arbre le plus proche.', o: [['Grimper le chercher', () => { addXp(sel(), 'fitness', 70); moodlet(sel(), 'Sauvetage réussi', 11, 400, 'fier'); toast('Il ronronne déjà.', 'good', 'cat'); }], ['Secouer une boîte de croquettes', () => { S.money -= 5; moodAll('Astuce de génie', 6, 'drole', 'Il descend avant la troisième croquette.'); }]] },
  { t: 'Panne de courant', ic: 'plug', d: 'Tout le quartier est plongé dans le noir.', o: [['Sortir les bougies', () => moodAll('Soirée aux chandelles', 9, 'detente', 'On devrait faire ça plus souvent.')], ['Réparer le compteur', () => { addXp(sel(), 'brico', 90); gain(80, 'Les voisins vous remercient : 80 plumes.'); }]] },
  { t: 'Livre ancien', ic: 'book-bookmark', d: 'Un carnet relié dépasse d’une caisse, au bord du chemin.', o: [['Le lire toute la nuit', () => { const k = pick(Object.keys(SKILLS)); addXp(sel(), k, 110); toast(`Un vrai trésor pour le talent « ${SKILLS[k][0].toLowerCase()} ».`, 'good', SKILLS[k][1]); }], ['Le vendre', () => gain(140, 'Un bouquiniste en offre 140 plumes.')]] },
  { t: 'Vedette en panne', ic: 'star', d: 'Une star de la chanson attend son taxi volant devant chez vous.', o: [['Lui offrir un café', () => { moodAll('Selfie avec une star', 13, 'fier', 'Elle chantonne en partant.'); addXp(sel(), 'charisme', 50); }], ['Vendre l’info au journal', () => gain(260, 'Une du journal : 260 plumes.')]] },
  { t: 'Concours de cuisine', ic: 'chef-hat', d: 'Le village cherche la meilleure tarte de l’archipel.', o: [['Tenter sa chance', () => { const s = [...S.sims].sort((a, b) => lvl(b, 'cuisine') - lvl(a, 'cuisine'))[0], l = lvl(s, 'cuisine'); l + Math.random() * 6 > 6 ? gain(300 + l * 60, `${s.name} remporte le concours !`) : (addXp(s, 'cuisine', 60), toast('Pâte trop cuite, mais la leçon est retenue.')); }], ['Goûter les tartes des autres', () => { S.sims.forEach(s => s.needs.hunger = Math.min(100, s.needs.hunger + 35)); toast('Douze parts chacun. Aucun regret.'); }]] },
  { t: 'Montgolfière égarée', ic: 'parachute', d: 'Une montgolfière se pose en catastrophe sur la pelouse.', o: [['Aider à la regonfler', () => { addXp(sel(), 'brico', 60); gain(180, 'Le pilote laisse 180 plumes et un grand sourire.'); }], ['Demander un tour', () => moodAll('Vue du ciel', 14, 'inspire', 'De là-haut, l’île a la taille d’un biscuit.')]] },
  { t: 'Invasion de canards', ic: 'bird', d: 'Vingt-trois canards ont décidé que votre jardin était à eux.', o: [['Leur donner du grain', () => { S.money -= 10; for (let i = 0; i < 2; i++) S.col.plume0 = (S.col.plume0 || 0) + 1; toast('Ils laissent deux plumes en remerciement.', 'good', 'feather'); }], ['Négocier fermement', () => { addXp(sel(), 'charisme', 70); toast('Ils repartent en file indienne.'); }]] },
  { t: 'Cours gratuit', ic: 'chalkboard-teacher', d: 'Une association propose un atelier découverte à toute la famille.', o: [['S’inscrire', () => { S.sims.forEach(s => addXp(s, pick(['art', 'danse', 'photo', 'jardin', 'logique']), 80)); toast('Chacun a découvert quelque chose.', 'good', 'graduation-cap'); }], ['Rester sous la couette', () => S.sims.forEach(s => s.needs.energy = Math.min(100, s.needs.energy + 25))]] },
  { t: 'Marchand de sable', ic: 'moon', d: 'Un vieux monsieur propose de la poudre à rêves pour 60 plumes.', o: [['Acheter la poudre', () => { if (S.money < 60) return toast('Pas assez de plumes.'); gain(-60); S.sims.forEach(s => { s.needs.energy = 100; moodlet(s, 'Rêves en couleurs', 12, 700, 'inspire'); }); toast('Tout le monde a rêvé d’éléphants roses.', 'good', 'moon'); }], ['Dire non merci', () => toast('Il s’éloigne en bâillant.')]] },
  { t: 'Pluie d’étoiles filantes', ic: 'shooting-star', d: 'Le ciel de ce soir promet un grand spectacle.', o: [['Faire un vœu ensemble', () => { S.sims.forEach(s => { s.sat += 60; }); moodAll('Vœu commun', 10, 'inspire', '60 points de bonheur pour chacun.'); }], ['Prendre des photos', () => { S.sims.forEach(s => addXp(s, 'photo', 60)); gain(120, 'Un magazine achète un cliché : 120 plumes.'); }]] }
];
