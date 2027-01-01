// ============================================================================
//  RESTAURANT TYCOON : CONFIGURATION
//  Tous les prix, gains, plats, niveaux et textes du jeu sont ici.
//  Aucune ligne de ce fichier ne dépend de la 3D : il peut être copié tel quel
//  (ou via donnees.json, produit par "npm run build") vers Roblox.
// ============================================================================

// Croissance générale : une étape rapporte environ 12 fois plus que la précédente.
const PRIX_DEPART = 5;
const CROISSANCE_PRIX = 1.5;
const prixPlat = (i) => arrondi(PRIX_DEPART * Math.pow(CROISSANCE_PRIX, i));
const coutPlat = (i) => i === 0 ? 0 : arrondi(prixPlat(i) * 5.5 * Math.pow(1.27, i));

function arrondi(v) {
  if (v < 20) return Math.round(v);
  const p = Math.pow(10, Math.floor(Math.log10(v)) - 1);
  return Math.round(v / p) * p;
}

// t : température (chaud / froid / doux) utilisée par la « météo gourmande »
const PLATS_BRUTS = [
  // Étape 1 : stand de hot-dogs
  ['hotdog', 'Hot-dog classique', 'chaud', ['#d9643a', '#f0b765', '#ffd23f'], 'La recette de tes débuts.'],
  ['newyork', 'Hot-dog new-yorkais', 'chaud', ['#d9643a', '#e9e2c0', '#b5442e'], 'Oignons fondants et ketchup maison.'],
  ['corndog', 'Corn-dog doré', 'chaud', ['#e0a030', '#d9643a', '#ffd23f'], 'Une saucisse en robe croustillante.'],
  ['chili', 'Hot-dog chili-cheese', 'chaud', ['#a33a20', '#ffc145', '#d9643a'], 'Le fromage coule, les doigts aussi.'],
  ['geant', 'Hot-dog géant', 'chaud', ['#d9643a', '#6bbf59', '#ffd23f'], 'Un mètre de bonheur. Presque.'],
  // Étape 2 : burger
  ['cheese', 'Cheeseburger', 'chaud', ['#7a4226', '#ffc145', '#6bbf59'], 'Simple, chaud, parfait.'],
  ['frites', 'Frites dorées', 'chaud', ['#f4c04a', '#e5432d', '#f4c04a'], 'Cuites deux fois, croquées une seule.'],
  ['bacon', 'Burger bacon fumé', 'chaud', ['#7a4226', '#b5442e', '#ffc145'], 'Le bacon dépasse, exprès.'],
  ['milkshake', 'Milk-shake fraise', 'froid', ['#ff9ab5', '#ffffff', '#e5432d'], 'Une paille, deux sourires.'],
  ['tour', 'Burger tour infernale', 'chaud', ['#7a4226', '#ffc145', '#e5432d'], 'Cinq étages, sans ascenseur.'],
  // Étape 3 : pizzeria
  ['margherita', 'Pizza margherita', 'chaud', ['#e5432d', '#fff3d6', '#4c9a4a'], 'Tomate, mozzarella, basilic.'],
  ['calzone', 'Calzone soufflée', 'chaud', ['#e0a55a', '#e5432d', '#fff3d6'], 'Une pizza qui garde un secret.'],
  ['fromages', 'Pizza 4 fromages', 'chaud', ['#ffd76b', '#fff3d6', '#8fb3d9'], 'Un cinquième serait de trop.'],
  ['lasagnes', 'Lasagnes de la nonna', 'chaud', ['#b5442e', '#ffd76b', '#fff3d6'], 'Sept couches de tendresse.'],
  ['volcan', 'Pizza volcan à la truffe', 'chaud', ['#3a2a22', '#ff7a2a', '#ffd76b'], 'Le cœur est en fusion.'],
  // Étape 4 : sushi
  ['maki', 'Makis au saumon', 'froid', ['#ff8a5c', '#ffffff', '#2f4a38'], 'Roulés serrés, coupés net.'],
  ['nigiri', 'Nigiris royaux', 'froid', ['#ff8a5c', '#ffffff', '#e5432d'], 'Un nuage de riz sous la mer.'],
  ['ramen', 'Ramen fumant', 'chaud', ['#d9a05a', '#fff3d6', '#6bbf59'], 'Le bouillon a mijoté toute la nuit.'],
  ['dragon', 'Rouleau dragon', 'froid', ['#7dbb4a', '#ff8a5c', '#ffffff'], 'Il ne crache pas de feu. Enfin, un peu.'],
  ['bateau', 'Bateau de sushis', 'froid', ['#a8683a', '#ff8a5c', '#ffffff'], 'Tout l’équipage est délicieux.'],
  // Étape 5 : brasserie
  ['oignon', 'Soupe à l’oignon gratinée', 'chaud', ['#c98a3a', '#ffd76b', '#7a4226'], 'Le fromage file jusqu’au menton.'],
  ['steak', 'Steak-frites', 'chaud', ['#7a3322', '#f4c04a', '#6bbf59'], 'Saignant, à point, toujours bon.'],
  ['moules', 'Moules marinière', 'chaud', ['#2c3550', '#ff9a4a', '#6bbf59'], 'On mange avec les doigts, et c’est très bien.'],
  ['crepes', 'Crêpes flambées', 'chaud', ['#eebc62', '#ff8a2a', '#8fd0ff'], 'Baissez la lumière, ça flambe.'],
  ['fruitsmer', 'Plateau de fruits de mer', 'froid', ['#ff6a4a', '#dff3ff', '#ffd76b'], 'Trois étages de marée haute.'],
  // Étape 6 : palace
  ['homard', 'Homard au beurre d’or', 'chaud', ['#e5341f', '#ffd76b', '#6bbf59'], 'Il porte mieux le rouge que tout le monde.'],
  ['wellington', 'Bœuf Wellington', 'chaud', ['#d99a4a', '#a33a3a', '#6b4a34'], 'Un trésor en croûte feuilletée.'],
  ['caviar', 'Caviar sur glace', 'froid', ['#1f2430', '#c8ecff', '#ffd76b'], 'Chaque grain a son propre majordome.'],
  ['montee', 'Pièce montée royale', 'doux', ['#eebc62', '#fff3d6', '#ff9ab5'], 'Cent choux et un vertige.'],
  ['dome', 'Dôme d’or au chocolat', 'doux', ['#ffcf4a', '#4a2a1c', '#ff7a2a'], 'Il s’ouvre, et toute la salle se tait.'],
];

const PLATS = PLATS_BRUTS.map(([id, nom, t, couleurs, texte], i) => ({
  id, nom, t, couleurs, texte, etape: Math.floor(i / 5) + 1, rang: i, prix: prixPlat(i), cout: coutPlat(i),
}));

// Plats locaux : 3 par pays, débloqués aux étapes 2, 4 et 6. « rang » règle leur prix.
const local = (pays, liste) => liste.map(([id, nom, t, couleurs, texte], k) => ({
  id, nom, t, couleurs, texte, pays, etape: [2, 4, 6][k], rang: [8.6, 18.6, 28.8][k],
  prix: prixPlat([8.6, 18.6, 28.8][k]), cout: coutPlat([8, 18, 28][k]),
}));
const PLATS_LOCAUX = [
  ...local('france', [
    ['ratatouille', 'Ratatouille', 'chaud', ['#e5432d', '#7a4a9a', '#6bbf59'], 'Un arc-en-ciel mijoté.'],
    ['bouillabaisse', 'Bouillabaisse', 'chaud', ['#e07a2a', '#ff8a5c', '#6bbf59'], 'Marseille dans une assiette creuse.'],
    ['macarons', 'Tour de macarons', 'doux', ['#ff9ab5', '#a8dcb0', '#ffd76b'], 'Plus haute que raisonnable.'],
  ]),
  ...local('italie', [
    ['carbonara', 'Vraie carbonara', 'chaud', ['#f7d774', '#b5442e', '#fff3d6'], 'Sans crème. On ne plaisante pas.'],
    ['risotto', 'Risotto au safran', 'chaud', ['#f4b52a', '#fff3d6', '#4c9a4a'], 'Remué avec amour pendant 18 minutes.'],
    ['tiramisu', 'Tiramisu monumental', 'froid', ['#6b4a34', '#fff3d6', '#4a2a1c'], 'Un café, un nuage, une sieste.'],
  ]),
  ...local('japon', [
    ['takoyaki', 'Takoyakis', 'chaud', ['#c9843a', '#7a3322', '#6bbf59'], 'Brûlants dehors, brûlants dedans.'],
    ['tempura', 'Tempura croustillant', 'chaud', ['#f2c463', '#ff8a5c', '#6bbf59'], 'Il chante quand on croque.'],
    ['bento', 'Bento impérial', 'froid', ['#8a2a2a', '#ffffff', '#ff8a5c'], 'Un jardin rangé dans une boîte.'],
  ]),
  ...local('mexique', [
    ['tacos', 'Tacos al pastor', 'chaud', ['#f0c25a', '#c9502a', '#6bbf59'], 'Trois, jamais deux.'],
    ['enchiladas', 'Enchiladas brûlantes', 'chaud', ['#c9402a', '#ffd76b', '#6bbf59'], 'Le piment dit bonjour en partant.'],
    ['pinata', 'Gâteau piñata', 'doux', ['#ff5c9a', '#4ac0d9', '#ffd23f'], 'À partager, ou à casser.'],
  ]),
  ...local('espace', [
    ['nebuleuse', 'Soupe de nébuleuse', 'chaud', ['#7a4ad9', '#ff7ad0', '#6be0ff'], 'Remuer dans le sens de la galaxie.'],
    ['meteorite', 'Burger météorite', 'chaud', ['#4a4458', '#ff7a2a', '#8affc0'], 'Encore un peu chaud de l’atmosphère.'],
    ['trounoir', 'Gâteau trou noir', 'froid', ['#14101f', '#ff9a4a', '#7a4ad9'], 'La dernière part disparaît toujours.'],
  ]),
];

const INGREDIENTS = [
  { id: 'pain', nom: 'Pain', etape: 1 }, { id: 'viande', nom: 'Viande', etape: 1 },
  { id: 'fromage', nom: 'Fromage', etape: 1 }, { id: 'tomate', nom: 'Tomate', etape: 1 },
  { id: 'oeuf', nom: 'Œuf', etape: 1 }, { id: 'piment', nom: 'Piment', etape: 1 },
  { id: 'patate', nom: 'Pomme de terre', etape: 2 }, { id: 'creme', nom: 'Crème', etape: 2 },
  { id: 'miel', nom: 'Miel', etape: 2 }, { id: 'champignon', nom: 'Champignon', etape: 3 },
  { id: 'citron', nom: 'Citron', etape: 3 }, { id: 'chocolat', nom: 'Chocolat', etape: 3 },
  { id: 'riz', nom: 'Riz', etape: 4 }, { id: 'poisson', nom: 'Poisson', etape: 4 },
  { id: 'algue', nom: 'Algue', etape: 4 }, { id: 'fraise', nom: 'Fraise', etape: 5 },
];

// Recettes secrètes : 3 ingrédients, dans n'importe quel ordre. Chacune donne +10 % sur toutes les ventes.
const SECRETS = [
  { id: 'croque', nom: 'Croque-soleil', combo: ['pain', 'fromage', 'oeuf'], indice: 'Un sandwich du matin, avec le soleil posé dessus.', couleurs: ['#e0a55a', '#ffd23f', '#ffffff'] },
  { id: 'chiliv', nom: 'Chili du volcan', combo: ['viande', 'tomate', 'piment'], indice: 'Rouge, lent et dangereux. Le cow-boy en reprend.', couleurs: ['#a32a1a', '#e5432d', '#6bbf59'] },
  { id: 'painperdu', nom: 'Pain perdu retrouvé', combo: ['pain', 'miel', 'oeuf'], indice: 'Hier il était dur. Une abeille l’a consolé.', couleurs: ['#e0a030', '#ffc145', '#fff3d6'] },
  { id: 'tartiflette', nom: 'Tartiflette des neiges', combo: ['patate', 'fromage', 'creme'], indice: 'Après le ski, tout ce qui fond est bon.', couleurs: ['#f4d06a', '#fff3d6', '#c98a3a'] },
  { id: 'veloute', nom: 'Velouté de la forêt', combo: ['champignon', 'creme', 'patate'], indice: 'Il pousse après la pluie et finit en douceur.', couleurs: ['#b89a78', '#fff3d6', '#6b4a34'] },
  { id: 'nuage', nom: 'Nuage au citron', combo: ['citron', 'oeuf', 'creme'], indice: 'Acide dessous, blanc et léger dessus.', couleurs: ['#ffe14a', '#ffffff', '#eebc62'] },
  { id: 'lave', nom: 'Fondant en éruption', combo: ['chocolat', 'oeuf', 'piment'], indice: 'Un dessert noir qui pique et qui coule.', couleurs: ['#3a1f14', '#ff5a1f', '#6b3a22'] },
  { id: 'onigiri', nom: 'Onigiri du pêcheur', combo: ['riz', 'poisson', 'algue'], indice: 'Un triangle blanc en pyjama vert.', couleurs: ['#ffffff', '#2f4a38', '#ff8a5c'] },
  { id: 'fishburger', nom: 'Sandwich du vieux port', combo: ['pain', 'poisson', 'citron'], indice: 'La mer entre deux tranches, avec une goutte de soleil acide.', couleurs: ['#e0a55a', '#f2c463', '#ffe14a'] },
  { id: 'kimbap', nom: 'Rouleau de feu', combo: ['riz', 'algue', 'piment'], indice: 'Blanc, vert, et soudain tout rouge.', couleurs: ['#2f4a38', '#ffffff', '#e5341f'] },
  { id: 'fee', nom: 'Coupe des fées', combo: ['fraise', 'creme', 'miel'], indice: 'Rose, blanc, doré : le goûter des ailes.', couleurs: ['#ff5c7a', '#ffffff', '#ffc145'] },
  { id: 'fraisier', nom: 'Fraise en smoking', combo: ['fraise', 'chocolat', 'creme'], indice: 'Elle s’habille en noir pour aller au bal.', couleurs: ['#ff5c7a', '#3a1f14', '#fff3d6'] },
];

export const CONFIG = {
  version: 1,

  depart: { argent: 0, heure: 9 },
  dureeJour: 300,            // secondes réelles pour 24 h de jeu

  // ---- Les 6 étapes ---------------------------------------------------------
  // cout : prix pour passer À cette étape. colonnes x rangees = tables.
  etapes: [
    { id: 'stand', nom: 'Stand de hot-dogs', court: 'Stand', cout: 0, colonnes: 2, rangees: 1, passe: 3, file: 6, arrivee: 0.30, texte: 'Trois planches, une plaque, un grand rêve.' },
    { id: 'burger', nom: 'Burger des années 50', court: 'Burger', cout: 2600, colonnes: 2, rangees: 2, passe: 4, file: 7, arrivee: 0.42, texte: 'Néons, damier et banquettes rouges.' },
    { id: 'pizzeria', nom: 'Pizzeria du village', court: 'Pizzeria', cout: 90000, colonnes: 3, rangees: 2, passe: 5, file: 8, arrivee: 0.55, texte: 'Un four à bois et des oliviers.' },
    { id: 'sushi', nom: 'Maison de sushi', court: 'Sushi', cout: 4.5e6, colonnes: 3, rangees: 3, passe: 6, file: 9, arrivee: 0.70, texte: 'Bois sombre, lanternes et cerisier.' },
    { id: 'brasserie', nom: 'Grande brasserie', court: 'Brasserie', cout: 2.2e8, colonnes: 4, rangees: 3, passe: 7, file: 10, arrivee: 0.86, texte: 'Laiton, miroirs et nappes blanches.' },
    { id: 'palace', nom: 'Palace 5 étoiles', court: 'Palace', cout: 9e9, colonnes: 4, rangees: 4, passe: 8, file: 10, arrivee: 1.05, texte: 'Marbre, or et lustres de cristal.' },
  ],

  // ---- Ce qui s'achète et s'améliore ----------------------------------------
  // max : quantité possible à chaque étape. achat : base x facteur^(déjà achetés). niveau : pareil.
  niveauxParEtape: 5,
  objets: {
    four: { nom: 'Fours', unite: 'un four', debut: 1, max: [1, 2, 3, 4, 5, 6], achat: { base: 1500, x: 34 }, niveau: { base: 5, x: 1.8 }, bonus: 0.07, effet: 'Cuisson plus rapide' },
    plan: { nom: 'Plans de travail', unite: 'un plan de travail', debut: 1, max: [1, 2, 3, 4, 5, 6], achat: { base: 1100, x: 34 }, niveau: { base: 8, x: 1.8 }, bonus: 0.07, effet: 'Préparation plus rapide' },
    table: { nom: 'Tables', unite: 'une table', debut: 1, max: [2, 4, 6, 9, 12, 16], achat: { base: 45, x: 3.2 }, niveau: { base: 18, x: 1.8 }, bonus: 0.05, effet: 'Pourboires plus généreux' },
    deco: { nom: 'Décoration', unite: 'une décoration', debut: 0, max: [5, 10, 15, 20, 25, 30], achat: { base: 22, x: 1.9 }, niveau: { base: 30, x: 1.8 }, bonus: 0.04, bonusUnite: 0.04, effet: 'Prix de vente et patience' },
    cuisinier: { nom: 'Cuisiniers', unite: 'un cuisinier', debut: 0, max: [1, 2, 3, 4, 6, 8], achat: { base: 30, x: 15 }, niveau: { base: 26, x: 1.8 }, bonus: 0.045, effet: 'Gestes plus rapides' },
    serveur: { nom: 'Serveurs', unite: 'un serveur', debut: 0, max: [1, 2, 3, 4, 5, 6], achat: { base: 55, x: 32 }, niveau: { base: 24, x: 1.8 }, bonus: 0.045, effet: 'Service plus rapide' },
    livreur: { nom: 'Livreurs', unite: 'un livreur', debut: 0, max: [0, 1, 2, 3, 4, 5], achat: { base: 2500, x: 32 }, niveau: { base: 420, x: 1.8 }, bonus: 0.06, effet: 'Livraisons mieux payées' },
  },

  decorations: [
    'Guirlande lumineuse', 'Pots de fleurs', 'Parasol rayé', 'Ballons géants', 'Statue saucisse',
    'Juke-box', 'Néon « Ouvert »', 'Distributeur de bonbons', 'Flipper', 'Voiture de collection',
    'Oliviers en pot', 'Tonneaux de vin', 'Tresses d’ail', 'Statue romaine', 'Fontaine italienne',
    'Lanternes rouges', 'Chat porte-bonheur', 'Bambous', 'Bassin aux carpes', 'Cerisier en fleurs',
    'Globes de laiton', 'Miroirs dorés', 'Horloge ancienne', 'Pyramide de champagne', 'Piano à queue',
    'Lustres de cristal', 'Tapis rouge', 'Aquarium géant', 'Fontaine de marbre', 'Statue d’or du chef',
  ],

  // ---- Plats ----------------------------------------------------------------
  plats: PLATS,
  platsLocaux: PLATS_LOCAUX,
  ingredients: INGREDIENTS,
  secrets: SECRETS,
  carte: 6,                  // nombre de plats servis en même temps (les plus chers débloqués)
  platNiveauMax: 25,
  platNiveau: { base: 0.42, x: 1.42, bonus: 0.16, paliers: { 10: 2, 25: 2 } }, // coût = cout du plat x base x x^niveau
  platNiveauCoutMin: 10,
  bonusRecette: 0.02,        // chaque plat débloqué : +2 % sur toutes les ventes
  bonusSecret: 0.10,
  prixSecret: 1.35,          // un plat secret vaut 1,35 x le meilleur plat

  // ---- Rythme de la cuisine et de la salle (secondes) -------------------------
  temps: {
    commande: 0.9, frigo: 0.45, preparation: 1.7, cuisson: 2.6, dressage: 0.45, service: 0.3,
    repas: 6.5, patienceFile: 55, patienceTable: 60, livraison: 9,
    premierPlat: 0.3,       // la toute première commande cuit plus vite
  },
  vitesses: { client: 2.3, personnel: 2.6, heros: 4.2, scooter: 9 },
  clientsMax: 44,

  // ---- Bonus --------------------------------------------------------------------
  serie: { gain: 0.01, max: 0.5, perte: 0.5 },   // série de sourires : +1 % par client content, moitié perdue si mécontent
  pourboire: 0.12,
  livraisonPrix: 1.6,
  etoile: { ventes: 0.08, clients: 0.02, affluence: 40, affluenceX: 1.7 },
  flambee: { x: 3, delai: [16, 30], fenetre: 2.6 },
  encourager: { x: 1.5, duree: 6, recharge: 14 },
  heuresDePointe: [{ de: 12, a: 14, nom: 'Coup de feu de midi' }, { de: 19, a: 21, nom: 'Service du soir' }],
  pointeX: 1.9,
  pointePrix: 1.25,

  clientsSpeciaux: {
    vip: { delai: [110, 170], x: 10, patience: 0.75, des: 2 },
    critique: { delai: [150, 210], premier: 75, attenteMax: 48, x: 2 },
    habitue: { delai: [45, 80], x: 2 },
  },
  geante: { delai: [170, 260], premier: 150, plats: [6, 8, 10, 12, 14, 16], temps: 75, x: 1.6, bonusSecondes: 60, des: 2 },

  meteo: {
    delai: [80, 130], bonus: 0.5,
    types: [
      { id: 'soleil', nom: 'Beau temps', nomEspace: 'Ciel dégagé', t: 'doux', texte: 'desserts' },
      { id: 'canicule', nom: 'Canicule', nomEspace: 'Vent solaire', t: 'froid', texte: 'plats froids' },
      { id: 'pluie', nom: 'Pluie', nomEspace: 'Pluie d’étoiles', t: 'chaud', texte: 'plats chauds' },
      { id: 'neige', nom: 'Neige', nomEspace: 'Poussière de comète', t: 'chaud', texte: 'plats chauds' },
    ],
  },

  chat: { des: 1, premier: 100, delai: [100, 150], cadeauSecondes: 25, nom: 'Moustache' },

  // Habitués : chaque visite réussie donne des cœurs (2 si leur plat préféré est à la carte).
  paliersAmitie: [3, 8, 15],
  bonusAmitie: 0.03,
  habitues: [
    { id: 'lucette', nom: 'Mamie Lucette', aime: 'hotdog', mots: 'Comme en 1962 !' },
    { id: 'marcel', nom: 'Marcel le facteur', aime: 'cheese', mots: 'Vite, j’ai du courrier !' },
    { id: 'zoe', nom: 'Zoé, 8 ans', aime: 'milkshake', mots: 'Encore ! Encore !' },
    { id: 'enzo', nom: 'Enzo le mécano', aime: 'fromages', mots: 'Ça, c’est du moteur.' },
    { id: 'yuki', nom: 'Yuki la pianiste', aime: 'ramen', mots: 'Une note parfaite.' },
    { id: 'armand', nom: 'Capitaine Armand', aime: 'moules', mots: 'Ça sent le large !' },
    { id: 'diva', nom: 'Rosalba la diva', aime: 'macarons', mots: 'Bravo, bravissimo !' },
    { id: 'nils', nom: 'Professeur Nils', aime: 'dome', mots: 'Eurêka, et miam.' },
  ],

  // ---- Pays (nouvelle partie avec bonus permanent) ------------------------------
  pays: [
    { id: 'ville', difficulte: 1, nom: 'Ma ville', bonus: 1, cout: 0, texte: 'Là où tout commence.' },
    { id: 'france', difficulte: 6, nom: 'France', bonus: 3, cout: 2e11, texte: 'Toits de zinc et tour de fer.' },
    { id: 'italie', difficulte: 24, nom: 'Italie', bonus: 3, cout: 1e12, texte: 'Façades ocres et tour penchée.' },
    { id: 'japon', difficulte: 90, nom: 'Japon', bonus: 3, cout: 5e12, texte: 'Volcan enneigé et cerisiers.' },
    { id: 'mexique', difficulte: 330, nom: 'Mexique', bonus: 3, cout: 2.5e13, texte: 'Couleurs vives et pyramide.' },
    { id: 'espace', difficulte: 1500, nom: 'Espace', bonus: 4, cout: 1.2e14, texte: 'Un petit pas, un grand menu.' },
  ],
  apresEspace: { bonus: 3, coutX: 3 },   // après l'espace, on peut repartir dans le pays de son choix

  // ---- Hors ligne ---------------------------------------------------------------
  horsLigne: { heuresMax: 8, rendement: 0.5, minimumSecondes: 60 },

  // ---- Classement contre l'ordinateur ---------------------------------------------
  rivaux: [
    { id: 'baron', nom: 'Burger Baron', depart: 30, vitesse: 0.9, couleur: '#c9502a' },
    { id: 'ginette', nom: 'Chez Ginette', depart: 75, vitesse: 1.3, couleur: '#7a9a3a' },
    { id: 'pastaga', nom: 'Don Pastaga', depart: 150, vitesse: 1.8, couleur: '#3a8a6a' },
    { id: 'sensei', nom: 'Sushi Sensei', depart: 270, vitesse: 2.4, couleur: '#3a5a9a' },
    { id: 'ivoire', nom: 'La Tour d’Ivoire', depart: 450, vitesse: 3.0, couleur: '#8a5ab0' },
  ],
  ligues: ['Ligue du quartier', 'Ligue de la ville', 'Ligue régionale', 'Ligue nationale', 'Ligue mondiale', 'Ligue des légendes'],
  ligueX: 2.2,
  renommee: { client: 1, livraison: 1, vip: 10, etoile: 25, geante: 20, secret: 30, duel: 30, etape: 60 },
  // Décors selon la date : de / a = mois x 100 + jour
  saisons: [{ id: 'noel', de: 1201, a: 106, nom: 'Noël' }, { id: 'printemps', de: 320, a: 430, nom: 'Printemps' }, { id: 'ete', de: 621, a: 831, nom: 'Été' }, { id: 'halloween', de: 1015, a: 1103, nom: 'Halloween' }],
  cadeauDuJour: { secondes: 150, minimum: 15, apresClients: 8 }, // un cadeau par jour, sans série à tenir
  duel: { duree: 60, recharge: 150, exigence: 1.08, minimum: 6, bonus: 0.04, des: 2 },

  // ---- Missions : 3 actives à la fois. gain = secondes de revenu, min = gain minimum -----------
  missions: [
    { t: 'Servir {n} clients', s: 'servis', n: 3, gain: 20, min: 20 },
    { t: 'Faire {n} améliorations', s: 'achats', n: 3, gain: 20, min: 25 },
    { t: 'Débloquer {n} plat', s: 'plats', n: 1, gain: 25, min: 40 },
    { t: 'Servir {n} clients', s: 'servis', n: 12, gain: 40, min: 60 },
    { t: 'Réussir {n} flambée parfaite', s: 'flambees', n: 1, gain: 40, min: 80 },
    { t: 'Atteindre une série de {n} sourires', s: 'maxSerie', n: 10, abs: 1, gain: 40, min: 100 },
    { t: 'Faire {n} améliorations', s: 'achats', n: 10, gain: 50, min: 150 },
    { t: 'Découvrir {n} recette secrète', s: 'secrets', n: 1, gain: 90, min: 300 },
    { t: 'Débloquer {n} plats', s: 'plats', n: 3, gain: 60, min: 400 },
    { t: 'Gagner {n} étoile', s: 'etoiles', n: 1, gain: 90, min: 500 },
    { t: 'Servir {n} clients', s: 'servis', n: 40, gain: 70, min: 600 },
    { t: 'Livrer {n} commandes', s: 'livres', n: 5, gain: 60, min: 1500 },
    { t: 'Caresser Moustache {n} fois', s: 'caresses', n: 3, gain: 40, min: 900 },
    { t: 'Servir {n} client VIP', s: 'vip', n: 1, gain: 80, min: 2000 },
    { t: 'Réussir {n} flambées parfaites', s: 'flambees', n: 5, gain: 80, min: 2500 },
    { t: 'Gagner {n} cœurs d’habitués', s: 'coeurs', n: 6, gain: 80, min: 3000 },
    { t: 'Terminer {n} commande géante', s: 'geantes', n: 1, gain: 120, min: 5000 },
    { t: 'Remporter {n} duel', s: 'duels', n: 1, gain: 120, min: 5000 },
    { t: 'Faire {n} améliorations', s: 'achats', n: 25, gain: 90, min: 6000 },
    { t: 'Débloquer {n} plats', s: 'plats', n: 5, gain: 100, min: 9000 },
    { t: 'Atteindre une série de {n} sourires', s: 'maxSerie', n: 40, abs: 1, gain: 100, min: 9000 },
    { t: 'Servir {n} clients', s: 'servis', n: 120, gain: 120, min: 12000 },
    { t: 'Découvrir {n} recettes secrètes', s: 'secrets', n: 2, gain: 150, min: 15000 },
    { t: 'Livrer {n} commandes', s: 'livres', n: 25, gain: 110, min: 20000 },
    { t: 'Gagner {n} étoiles', s: 'etoiles', n: 3, gain: 150, min: 25000 },
    { t: 'Servir {n} clients VIP', s: 'vip', n: 4, gain: 140, min: 30000 },
    { t: 'Terminer {n} commandes géantes', s: 'geantes', n: 3, gain: 160, min: 40000 },
    { t: 'Remporter {n} duels', s: 'duels', n: 3, gain: 160, min: 40000 },
  ],
  missionsBoucle: 1.6,       // une fois la liste finie, elle recommence avec des objectifs x1,6

  // ---- Succès : +1 % de ventes chacun, gardés pour toujours ---------------------------------
  bonusSucces: 0.01,
  succes: [
    { id: 's1', nom: 'Premier sourire', texte: 'Servir 1 client', s: 'servis', n: 1 },
    { id: 's2', nom: 'Ça se bouscule', texte: 'Servir 100 clients', s: 'servis', n: 100 },
    { id: 's3', nom: 'Table ouverte', texte: 'Servir 500 clients', s: 'servis', n: 500 },
    { id: 's4', nom: 'La ville entière', texte: 'Servir 2 500 clients', s: 'servis', n: 2500 },
    { id: 's5', nom: 'Dix mille bouches', texte: 'Servir 10 000 clients', s: 'servis', n: 10000 },
    { id: 'p1', nom: 'Une vraie carte', texte: 'Débloquer 5 plats', s: 'plats', n: 5 },
    { id: 'p2', nom: 'Chef de partie', texte: 'Débloquer 15 plats', s: 'plats', n: 15 },
    { id: 'p3', nom: 'Grand chef', texte: 'Débloquer 30 plats', s: 'plats', n: 30 },
    { id: 'a1', nom: 'Bricoleur', texte: 'Faire 25 améliorations', s: 'achats', n: 25 },
    { id: 'a2', nom: 'Bâtisseur', texte: 'Faire 150 améliorations', s: 'achats', n: 150 },
    { id: 'a3', nom: 'Architecte', texte: 'Faire 500 améliorations', s: 'achats', n: 500 },
    { id: 'e1', nom: 'Repéré', texte: 'Gagner 1 étoile', s: 'etoiles', n: 1 },
    { id: 'e2', nom: 'Cinq étoiles', texte: 'Gagner 5 étoiles', s: 'etoiles', n: 5 },
    { id: 'e3', nom: 'Constellation', texte: 'Gagner 25 étoiles', s: 'etoiles', n: 25 },
    { id: 'f1', nom: 'Premières flammes', texte: 'Réussir 5 flambées', s: 'flambees', n: 5 },
    { id: 'f2', nom: 'Maître du feu', texte: 'Réussir 50 flambées', s: 'flambees', n: 50 },
    { id: 'v1', nom: 'Tapis rouge', texte: 'Servir 5 VIP', s: 'vip', n: 5 },
    { id: 'v2', nom: 'Carnet d’adresses', texte: 'Servir 30 VIP', s: 'vip', n: 30 },
    { id: 'r1', nom: 'Apprenti sorcier', texte: 'Découvrir 1 recette secrète', s: 'secrets', n: 1 },
    { id: 'r2', nom: 'Alchimiste', texte: 'Découvrir 6 recettes secrètes', s: 'secrets', n: 6 },
    { id: 'r3', nom: 'Le grand livre', texte: 'Découvrir les 12 recettes secrètes', s: 'secrets', n: 12 },
    { id: 'l1', nom: 'Ça roule', texte: 'Livrer 50 commandes', s: 'livres', n: 50 },
    { id: 'l2', nom: 'Partout en ville', texte: 'Livrer 500 commandes', s: 'livres', n: 500 },
    { id: 'g1', nom: 'Cantine', texte: 'Terminer 3 commandes géantes', s: 'geantes', n: 3 },
    { id: 'g2', nom: 'Banquet', texte: 'Terminer 20 commandes géantes', s: 'geantes', n: 20 },
    { id: 'c1', nom: 'Ronron', texte: 'Caresser Moustache 10 fois', s: 'caresses', n: 10 },
    { id: 'h1', nom: 'Comme à la maison', texte: 'Gagner 15 cœurs d’habitués', s: 'coeurs', n: 15 },
    { id: 'h2', nom: 'Une grande famille', texte: 'Gagner 80 cœurs d’habitués', s: 'coeurs', n: 80 },
    { id: 'd1', nom: 'Toque contre toque', texte: 'Remporter 1 duel', s: 'duels', n: 1 },
    { id: 'd2', nom: 'Invaincu', texte: 'Remporter 10 duels', s: 'duels', n: 10 },
    { id: 'm1', nom: 'Que du bonheur', texte: 'Série de 50 sourires', s: 'maxSerie', n: 50 },
    { id: 'w1', nom: 'Passeport', texte: 'Ouvrir dans un nouveau pays', s: 'voyages', n: 1 },
    { id: 'w2', nom: 'Tour du monde', texte: 'Atteindre l’espace', s: 'voyages', n: 5 },
  ],

  unites: ['', ' k', ' M', ' Md', ' B', ' Bd', ' T', ' Td', ' Q', ' Qd', ' S', ' Sd'],
};

// Recherche rapide d'un plat, quel que soit son type.
export const TOUS_PLATS = {};
CONFIG.plats.forEach((p) => { TOUS_PLATS[p.id] = p; });
CONFIG.platsLocaux.forEach((p) => { TOUS_PLATS[p.id] = p; });
CONFIG.secrets.forEach((p) => { TOUS_PLATS[p.id] = { ...p, secret: true, t: 'doux', texte: p.indice }; });
