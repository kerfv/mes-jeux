// ============================================================================
//  GRATTE-CIEL TYCOON — CONFIGURATION
//  Tous les prix, gains, niveaux, bonus et textes de jeu sont ici.
//  Aucune ligne de ce fichier ne parle de 3D ni de navigateur : on peut le
//  recopier tel quel dans un ModuleScript Roblox (voir aussi config.json).
// ============================================================================

export const CONFIG = {
  version: 1,

  // --- Construction -----------------------------------------------------------
  etagesMax: 100,
  hauteurEtageMetres: 4,
  construction: {
    base: 50,                 // prix du tout premier étage
    // À chaque étage, le prix est multiplié par : fin + (debut - fin) × exp(-n / vitesse)
    croissance: { debut: 2.5, fin: 1.304, vitesse: 6 },
  },
  gain: {
    base: 2,                  // pièces par seconde du premier étage au niveau 1
    vueParEtage: 1.2835,       // plus c'est haut, plus la vue rapporte
  },

  // --- Améliorations ----------------------------------------------------------
  amelioration: {
    ratio: 0.69,              // 1re amélioration = 69 % du prix de l'étage
    croissance: 1.1495,       // prix de chaque niveau suivant
    niveauMax: 100,
    // Aux paliers, le décor change et le gain est multiplié.
    paliers: [
      { niveau: 10, multiplie: 2, nom: 'Rénové' },
      { niveau: 25, multiplie: 2, nom: 'Chic' },
      { niveau: 50, multiplie: 3, nom: 'Néon' },
      { niveau: 100, multiplie: 4, nom: 'Légende dorée' },
    ],
  },

  // --- Clics et caisse --------------------------------------------------------
  clic: { base: 5, partDuRevenu: 0.05 },   // 5 pièces + 5 % du revenu par seconde
  caisse: { capaciteSecondes: 45 },        // sans manager, la caisse se remplit puis attend

  // --- Les 12 types d'étages (du moins cher au plus cher) ---------------------
  // debloque : nombre d'étages à avoir construit. prix / gain : multiplicateurs.
  // pointe : moment de la journée où le commerce rapporte plus.
  types: [
    { id: 'boulangerie', nom: 'Boulangerie', debloque: 0, prix: 1, gain: 1, pointe: 'matin', phrase: 'Ça sent bon le pain chaud.' },
    { id: 'cafe', nom: 'Café', debloque: 2, prix: 1.3, gain: 1.42, pointe: 'matin', phrase: 'Un expresso avec vue.' },
    { id: 'restaurant', nom: 'Restaurant', debloque: 6, prix: 1.7, gain: 2.05, pointe: 'midi', phrase: 'Le chef vise une étoile.' },
    { id: 'boutique', nom: 'Boutique', debloque: 11, prix: 2.2, gain: 2.9, pointe: 'midi', phrase: 'La mode prend de la hauteur.' },
    { id: 'sport', nom: 'Salle de sport', debloque: 18, prix: 2.9, gain: 4.1, pointe: 'soir', phrase: 'Des squats au-dessus des toits.' },
    { id: 'bureaux', nom: 'Bureaux', debloque: 26, prix: 3.8, gain: 5.8, pointe: 'midi', phrase: 'Réunion à 15 h, sieste à 16 h.' },
    { id: 'cinema', nom: 'Cinéma', debloque: 35, prix: 5, gain: 8.2, pointe: 'soir', phrase: 'Pop-corn à volonté.' },
    { id: 'hotel', nom: 'Hôtel', debloque: 45, prix: 6.5, gain: 11.5, pointe: 'nuit', phrase: 'Chambre avec vue sur les nuages.' },
    { id: 'piscine', nom: 'Piscine', debloque: 56, prix: 8.5, gain: 16, pointe: 'soir', phrase: 'Le plongeoir le plus haut du monde.' },
    { id: 'laboratoire', nom: 'Laboratoire', debloque: 67, prix: 11, gain: 22.5, pointe: 'nuit', phrase: 'Ça bouillonne, tout est normal.' },
    { id: 'heliport', nom: 'Héliport', debloque: 78, prix: 14, gain: 31, pointe: 'matin', phrase: 'Les embouteillages, c’est fini.' },
    { id: 'station', nom: 'Station spatiale', debloque: 89, prix: 18, gain: 44, pointe: 'nuit', phrase: 'Prochain arrêt : les étoiles.' },
  ],

  // --- Managers : un par type d'étage, 3 grades -------------------------------
  // Prix = prix de construction à la hauteur de déblocage × « prix ».
  managers: {
    grades: [
      { nom: 'Gérant', prix: 9, effet: 'Encaisse tout, tout seul' },
      { nom: 'Directeur', prix: 1500, effet: 'Gains du commerce ×2', multiplie: 2 },
      { nom: 'Légende', prix: 600000, effet: 'Gains ×3 et améliore tout seul', multiplie: 3, auto: true },
    ],
    partAuto: 0.04,           // l'amélioration automatique dépense au plus 4 % de l'argent
    noms: ['Odile Levain', 'Marco Presso', 'Gustave Marmite', 'Coco Vitrine', 'Max Haltère', 'Sylvie Tableur',
      'Stan Bobine', 'Édith Oreiller', 'Nino Plouf', 'Dr Éva Bulle', 'Capitaine Rotor', 'Luna Orbite'],
  },

  // --- Idée 1 : bon voisinage -------------------------------------------------
  // Deux commerces amis posés l'un sur l'autre gagnent chacun « bonus ».
  voisinage: {
    bonus: 0.3,
    amis: [
      ['boulangerie', 'cafe', 'Petit déjeuner'],
      ['cafe', 'bureaux', 'Pause café'],
      ['cafe', 'boutique', 'Lèche-vitrine'],
      ['restaurant', 'cafe', 'Café gourmand'],
      ['restaurant', 'cinema', 'Dîner et film'],
      ['restaurant', 'hotel', 'Demi-pension'],
      ['boutique', 'restaurant', 'Journée shopping'],
      ['boutique', 'sport', 'Tenue de sport'],
      ['sport', 'bureaux', 'Pause active'],
      ['bureaux', 'cinema', 'Sortie d’équipe'],
      ['cinema', 'hotel', 'Tapis rouge'],
      ['hotel', 'piscine', 'Grand spa'],
      ['sport', 'piscine', 'Triathlon'],
      ['piscine', 'laboratoire', 'Eau intelligente'],
      ['bureaux', 'laboratoire', 'Start-up'],
      ['hotel', 'heliport', 'Arrivée de star'],
      ['laboratoire', 'heliport', 'Drones livreurs'],
      ['laboratoire', 'station', 'Programme spatial'],
      ['heliport', 'station', 'Rampe de lancement'],
    ],
  },

  // --- Idée 2 : heures de pointe ----------------------------------------------
  journee: {
    dureeSecondes: 240,
    bonusPointe: 1.5,
    moments: [
      { id: 'matin', nom: 'Matin', debut: 0 },
      { id: 'midi', nom: 'Midi', debut: 0.25 },
      { id: 'soir', nom: 'Soir', debut: 0.5 },
      { id: 'nuit', nom: 'Nuit', debut: 0.75 },
    ],
  },

  // --- Idée 3 : pose parfaite -------------------------------------------------
  pose: { bonus: 0.1, bonusSerie: 0.05, serieMax: 4, fenetre: 0.17 },

  // --- Idée 4 : ascenseur musical ---------------------------------------------
  ascenseur: { recharge: 100, secondesDeRevenu: 15, etagesMin: 3 },

  // --- Idée 5 : les anciennes tours restent dans le paysage ---------------------
  souvenirs: { bonusParTour: 0.1 },

  // --- Étages rares (gratuits, jamais achetables) -------------------------------
  rares: {
    chance: 0.055,            // chance à chaque construction
    garantie: 16,             // au pire, un étage rare tous les 16 étages
    partVille: 0.18,          // part des étages rares qui sont ceux de la ville
    multiplie: 3,
    bonusCollection: 0.03,    // bonus permanent par étage rare différent
    liste: [
      { id: 'r_boulangerie', type: 'boulangerie', nom: 'Boulangerie de minuit' },
      { id: 'r_cafe', type: 'cafe', nom: 'Café des chats' },
      { id: 'r_restaurant', type: 'restaurant', nom: 'Restaurant sous-marin' },
      { id: 'r_boutique', type: 'boutique', nom: 'Boutique magique' },
      { id: 'r_sport', type: 'sport', nom: 'Salle antigravité' },
      { id: 'r_bureaux', type: 'bureaux', nom: 'Bureaux-jungle' },
      { id: 'r_cinema', type: 'cinema', nom: 'Cinéma sous les étoiles' },
      { id: 'r_hotel', type: 'hotel', nom: 'Hôtel de glace' },
      { id: 'r_piscine', type: 'piscine', nom: 'Lagon volcanique' },
      { id: 'r_laboratoire', type: 'laboratoire', nom: 'Labo à dinosaures' },
      { id: 'r_heliport', type: 'heliport', nom: 'Port à dirigeables' },
      { id: 'r_station', type: 'station', nom: 'Ambassade alien' },
      { id: 'v_paris', ville: 0, nom: 'Cabaret du Moulin' },
      { id: 'v_newyork', ville: 1, nom: 'Club de jazz' },
      { id: 'v_tokyo', ville: 2, nom: 'Jardin zen' },
      { id: 'v_dubai', ville: 3, nom: 'Oasis suspendue' },
      { id: 'v_lune', ville: 4, nom: 'Serre lunaire' },
      { id: 's_secret', secret: true, nom: 'Jardin secret', indice: 'Réussis 25 poses parfaites' },
    ],
    secretPoses: 25,
  },

  // --- Villes (recommencer avec un bonus permanent) -----------------------------
  // bonus : multiplicateur permanent gagné quand on TERMINE la ville.
  villes: [
    { id: 'paris', nom: 'Paris', couts: 1, bonus: 6, atout: null, atoutTexte: 'Ville de départ' },
    { id: 'newyork', nom: 'New York', couts: 20, bonus: 7, atout: { types: ['bureaux', 'cinema', 'restaurant'], multiplie: 2 }, atoutTexte: 'Restaurants, bureaux et cinémas ×2' },
    { id: 'tokyo', nom: 'Tokyo', couts: 100, bonus: 8, atout: { moment: 'nuit', multiplie: 2 }, atoutTexte: 'Tous les gains ×2 la nuit' },
    { id: 'dubai', nom: 'Dubaï', couts: 1800, bonus: 9, atout: { types: ['boutique', 'hotel', 'piscine'], multiplie: 2.5 }, atoutTexte: 'Boutiques, hôtels et piscines ×2,5' },
    { id: 'lune', nom: 'La Lune', couts: 22000, bonus: 10, atout: { types: ['cafe', 'laboratoire', 'station'], multiplie: 3 }, atoutTexte: 'Cafés, laboratoires et stations ×3' },
  ],
  premierEtageOffert: true,   // dans une nouvelle ville, on arrive avec le prix du premier étage
  // Après la Lune, on refait un tour du monde : prix × couts, gains × bonus déjà acquis.
  tourDuMonde: { couts: 130000 },

  // --- Événements surprises -----------------------------------------------------
  evenements: {
    premier: 70,
    intervalle: [75, 135],
    liste: [
      { id: 'vip', nom: 'Client VIP', poids: 4, duree: 25, etagesMin: 2, secondes: 40, chancePlan: 0.25, texte: 'Une star visite ta tour. Touche-la !' },
      { id: 'or', nom: 'Livraison en or', poids: 4, duree: 22, etagesMin: 1, multiplie: 4, dureeBonus: 25, texte: 'Un drone doré passe. Attrape-le !' },
      { id: 'tempete', nom: 'Tempête', poids: 3, duree: 32, etagesMin: 5, secondes: 10, multiplie: 2, dureeBonus: 40, texte: 'Répare les étages en panne !' },
      { id: 'touristes', nom: 'Bus de touristes', poids: 3, duree: 15, etagesMin: 3, multiplieClic: 8, texte: 'Touche la tour le plus vite possible !' },
      // Fête locale : 5 choses à toucher, différente dans chaque ville (voir `fetes`)
      { id: 'fete', nom: 'Fête', poids: 5, duree: 30, etagesMin: 6, touches: 5, secondes: 8, multiplie: 3, dureeBonus: 30, texte: '' },
    ],
  },

  // La fête de chaque ville (même ordre que `villes`)
  fetes: [
    { effet: 'artifice', nom: 'Feu d’artifice', texte: 'Touche les 5 fusées pour les lancer !', fin: 'Quel bouquet final !' },
    { effet: 'parade', nom: 'Grande parade', texte: 'Attrape les 5 ballons !', fin: 'New York t’applaudit !' },
    { effet: 'petales', nom: 'Fête des cerisiers', texte: 'Cueille les 5 fleurs !', fin: 'La tour est toute fleurie !' },
    { effet: 'sable', nom: 'Tempête de sable', texte: 'Souffle le sable des 5 étages !', fin: 'La tour brille à nouveau !' },
    { effet: 'etoiles', nom: 'Pluie d’étoiles filantes', texte: 'Attrape les 5 étoiles !', fin: 'Tous les vœux sont faits !' },
  ],

  // --- Décoration : achetée avec les étoiles, juste pour le plaisir des yeux ------
  // tons : murs, détails, toit, vitres
  decor: {
    couleurs: [
      { id: 'ocean', nom: 'Océan', prix: 4, tons: [0xd8f0f4, 0x1f9bd1, 0x16466e, 0xa8e8ff] },
      { id: 'bonbon', nom: 'Bonbon', prix: 4, tons: [0xffd1e3, 0xff5fa2, 0x7b4fa3, 0xd5f3ff] },
      { id: 'foret', nom: 'Forêt', prix: 5, tons: [0xeee3c4, 0x5a9e4b, 0x2f5d3a, 0xcdeec4] },
      { id: 'couchant', nom: 'Couchant', prix: 5, tons: [0xffd9b8, 0xff6b4a, 0x8a2f52, 0xffe6c9] },
      { id: 'neige', nom: 'Neige', prix: 6, tons: [0xffffff, 0x8fd0ff, 0x6a86b8, 0xe2f5ff] },
      { id: 'chocolat', nom: 'Chocolat', prix: 6, tons: [0x9a6644, 0xf3d9a8, 0x43281b, 0xffe9c9] },
      { id: 'minuit', nom: 'Minuit', prix: 8, tons: [0x3f4778, 0x57e0d8, 0x171b38, 0xb9c8ff] },
      { id: 'or', nom: 'Tout en or', prix: 20, tons: [0xffd76a, 0xfff1b8, 0xb37a12, 0xfff3cf] },
    ],
    toits: [
      { id: 'mansarde', nom: 'Parisien', prix: 3 }, { id: 'jardin', nom: 'Jardin', prix: 4 }, { id: 'dome', nom: 'Dôme', prix: 4 },
      { id: 'reservoir', nom: 'Château d’eau', prix: 4 }, { id: 'gradins', nom: 'Gradins', prix: 5 }, { id: 'fleche', nom: 'Flèche', prix: 5 },
      { id: 'antenne', nom: 'Antenne', prix: 5 }, { id: 'pagode', nom: 'Pagode', prix: 8 }, { id: 'voile', nom: 'Voile', prix: 8 },
      { id: 'couronne', nom: 'Couronne', prix: 12 },
    ],
  },

  // --- Hors ligne -----------------------------------------------------------------
  horsLigne: { heuresMax: 8, part: 0.4, minimumSecondes: 60 },

  // --- Atelier : bonus permanents achetés avec les étoiles gagnées en jouant ------
  atelier: [
    { id: 'clic', nom: 'Gants en or', effet: 'Clics +50 %', max: 10, prix: 2, hausse: 1.45, valeur: 0.5 },
    { id: 'gains', nom: 'Bonne réputation', effet: 'Tous les gains +10 %', max: 20, prix: 3, hausse: 1.32, valeur: 0.1 },
    { id: 'prix', nom: 'Béton malin', effet: 'Étages −3 %', max: 10, prix: 4, hausse: 1.45, valeur: 0.03 },
    { id: 'chance', nom: 'Architecte rêveur', effet: 'Étages rares +1,5 %', max: 5, prix: 5, hausse: 1.7, valeur: 0.015 },
    { id: 'ascenseur', nom: 'Ascenseur turbo', effet: 'Recharge −8 s', max: 6, prix: 4, hausse: 1.5, valeur: 8 },
    { id: 'pose', nom: 'Grutier expert', effet: 'Pose parfaite plus facile', max: 5, prix: 3, hausse: 1.5, valeur: 0.03 },
    { id: 'nuit', nom: 'Équipe de nuit', effet: 'Gains hors ligne +10 %', max: 6, prix: 3, hausse: 1.45, valeur: 0.1 },
    { id: 'depart', nom: 'Valise pleine', effet: 'Commence la ville avec +2 étages', max: 5, prix: 6, hausse: 1.7, valeur: 2 },
  ],

  // --- Tours rivales (jouées par l'ordinateur) --------------------------------------
  // minutes : temps pour atteindre 100 étages. forme : accélère (<1) ou s'essouffle (>1).
  rivaux: [
    { nom: 'Tour Escargot', minutes: 420, forme: 0.8, couleur: '#8fae5d' },
    { nom: 'Baron Béton', minutes: 270, forme: 0.85, couleur: '#9aa3ad' },
    { nom: 'Kiki Tower', minutes: 200, forme: 0.62, couleur: '#ff7fb0' },
    { nom: 'Frères Parpaing', minutes: 165, forme: 0.8, couleur: '#d9793f' },
    { nom: 'Robo-Bâtisseur', minutes: 135, forme: 0.95, couleur: '#4fc3e8' },
  ],
  rivauxEtoiles: 2,

  // --- Missions (3 à la fois) ---------------------------------------------------------
  missions: {
    actives: 3, etoiles: 1, secondesDeRevenu: 25,
    modeles: [
      { stat: 'clics', texte: 'Touche la tour {n} fois', cibles: [40, 60, 90] },
      { stat: 'ameliorations', texte: 'Achète {n} améliorations', cibles: [15, 30, 60, 100] },
      { stat: 'construits', texte: 'Construis {n} étages', cibles: [2, 3, 4, 5] },
      { stat: 'parfaits', texte: 'Réussis {n} poses parfaites', cibles: [1, 2, 3], etagesMin: 3 },
      { stat: 'ascenseurs', texte: 'Lance l’ascenseur musical {n} fois', cibles: [1, 2, 3], etagesMin: 4 },
      { stat: 'paliers', texte: 'Fais changer {n} décors', cibles: [1, 2, 4], etagesMin: 3 },
      { stat: 'voisins', texte: 'Crée {n} bons voisinages', cibles: [1, 2, 3], etagesMin: 4 },
      { stat: 'evenements', texte: 'Réussis {n} événements', cibles: [1, 2, 3], etagesMin: 3 },
      { stat: 'gagne', texte: 'Gagne {n} pièces', secondes: [150, 240, 400], etagesMin: 4 },
    ],
  },

  // --- Objectif principal, toujours affiché en haut de l'écran --------------------------
  // but : { stat, n } | { etages } | { niveau } | { type, n } | { manager }
  objectifs: [
    { texte: 'Touche le terrain pour gagner tes premières pièces', but: { stat: 'clics', n: 5 }, pieces: 25 },
    { texte: 'Construis ta boulangerie', but: { etages: 1 }, pieces: 35 },
    { texte: 'Améliore ta boulangerie au niveau 3', but: { niveau: 3 }, pieces: 40 },
    { texte: 'Construis un 2e étage', but: { etages: 2 }, pieces: 60 },
    { texte: 'Ouvre ton premier café', but: { type: 'cafe', n: 1 }, pieces: 120 },
    { texte: 'Engage un gérant : il encaisse à ta place', but: { managers: 1 }, etoiles: 1 },
    { texte: 'Amène un étage au niveau 10 : son décor change', but: { niveau: 10 }, etoiles: 1 },
    { texte: 'Monte jusqu’à 6 étages', but: { etages: 6 }, etoiles: 1 },
    { texte: 'Lance l’ascenseur musical', but: { stat: 'ascenseurs', n: 1 }, etoiles: 1 },
    { texte: 'Ouvre un restaurant', but: { type: 'restaurant', n: 1 }, etoiles: 1 },
    { texte: 'Réussis une pose parfaite avec la grue', but: { stat: 'parfaits', n: 1 }, etoiles: 1 },
    { texte: 'Achète un bonus à l’atelier', but: { stat: 'atelier', n: 1 }, etoiles: 1 },
    { texte: 'Atteins 10 étages', but: { etages: 10 }, etoiles: 2 },
    { texte: 'Pose deux commerces amis l’un sur l’autre', but: { stat: 'voisins', n: 1 }, etoiles: 1 },
    { texte: 'Amène un étage au niveau 25', but: { niveau: 25 }, etoiles: 2 },
    { texte: 'Ouvre une boutique', but: { type: 'boutique', n: 1 }, etoiles: 1 },
    { texte: 'Engage 4 gérants', but: { managers: 4 }, etoiles: 2 },
    { texte: 'Dépasse la Tour Escargot : 18 étages', but: { etages: 18 }, etoiles: 2 },
    { texte: 'Ouvre une salle de sport', but: { type: 'sport', n: 1 }, etoiles: 1 },
    { texte: 'Atteins 25 étages : tu touches les nuages', but: { etages: 25 }, etoiles: 3 },
    { texte: 'Amène un étage au niveau 50 : place aux néons', but: { niveau: 50 }, etoiles: 3 },
    { texte: 'Atteins 35 étages et débloque le cinéma', but: { etages: 35 }, etoiles: 3 },
    { texte: 'Atteins 45 étages et débloque l’hôtel', but: { etages: 45 }, etoiles: 3 },
    { texte: 'Atteins 56 étages et débloque la piscine', but: { etages: 56 }, etoiles: 4 },
    { texte: 'Amène un étage au niveau 100 : légende dorée', but: { niveau: 100 }, etoiles: 5 },
    { texte: 'Atteins 67 étages et débloque le laboratoire', but: { etages: 67 }, etoiles: 4 },
    { texte: 'Atteins 78 étages : tu entres dans l’espace', but: { etages: 78 }, etoiles: 5 },
    { texte: 'Atteins 89 étages et débloque la station', but: { etages: 89 }, etoiles: 5 },
    { texte: 'Atteins 100 étages', but: { etages: 100 }, etoiles: 10 },
  ],

  // --- Succès -----------------------------------------------------------------------------
  succesBonus: 0.01,          // +1 % de gains permanents par succès
  succes: [
    ['clics', 100, 'Petits doigts', 'Touche la tour 100 fois', 1],
    ['clics', 1000, 'Doigts de fée', 'Touche la tour 1 000 fois', 2],
    ['clics', 5000, 'Marteau-piqueur', 'Touche la tour 5 000 fois', 4],
    ['construitsTotal', 5, 'Maison de ville', 'Construis 5 étages', 1],
    ['construitsTotal', 25, 'Immeuble', 'Construis 25 étages', 2],
    ['construitsTotal', 50, 'Gratte-ciel', 'Construis 50 étages', 3],
    ['construitsTotal', 100, 'Gratte-espace', 'Construis 100 étages', 5],
    ['construitsTotal', 300, 'Bâtisseur de mondes', 'Construis 300 étages', 8],
    ['ameliorations', 50, 'Bricoleur', 'Achète 50 améliorations', 1],
    ['ameliorations', 500, 'Rénovateur', 'Achète 500 améliorations', 2],
    ['ameliorations', 2500, 'Perfectionniste', 'Achète 2 500 améliorations', 4],
    ['niveauMax', 25, 'Bien décoré', 'Un étage au niveau 25', 1],
    ['niveauMax', 50, 'Plein les yeux', 'Un étage au niveau 50', 2],
    ['niveauMax', 100, 'Palace doré', 'Un étage au niveau 100', 4],
    ['etagesNiv100', 10, 'Dix légendes', '10 étages au niveau 100', 6],
    ['parfaits', 5, 'Œil de lynx', '5 poses parfaites', 1],
    ['parfaits', 25, 'Grutier d’élite', '25 poses parfaites', 3],
    ['parfaits', 100, 'Main de maître', '100 poses parfaites', 6],
    ['serieMax', 5, 'Sans trembler', '5 poses parfaites d’affilée', 3],
    ['managersTotal', 1, 'Premier employé', 'Engage un gérant', 1],
    ['managersTotal', 12, 'Équipe au complet', 'Engage 12 gérants', 4],
    ['legendes', 3, 'Équipe de légende', '3 managers au grade Légende', 4],
    ['voisins', 5, 'Bon voisin', '5 bons voisinages', 1],
    ['voisins', 40, 'Quartier heureux', '40 bons voisinages', 4],
    ['ascenseurs', 10, 'Petite musique', 'Lance l’ascenseur 10 fois', 1],
    ['ascenseurs', 60, 'Chef d’orchestre', 'Lance l’ascenseur 60 fois', 3],
    ['vip', 5, 'Ami des stars', 'Accueille 5 VIP', 2],
    ['or', 5, 'Chasseur d’or', 'Attrape 5 livraisons en or', 2],
    ['reparations', 20, 'Électricien', 'Répare 20 étages', 2],
    ['touristes', 5, 'Guide touristique', 'Accueille 5 bus', 2],
    ['collection', 1, 'Curiosité', 'Trouve un étage rare', 1],
    ['collection', 6, 'Collectionneur', 'Trouve 6 étages rares', 3],
    ['collection', 12, 'Musée vivant', 'Trouve 12 étages rares', 5],
    ['collection', 18, 'Collection complète', 'Trouve les 18 étages rares', 12],
    ['rivauxBattus', 5, 'Roi du quartier', 'Dépasse les 5 rivaux', 4],
    ['villes', 1, 'Citoyen du monde', 'Termine Paris', 5],
    ['villes', 3, 'Globe-trotteur', 'Termine 3 villes', 8],
    ['villes', 5, 'Conquête spatiale', 'Termine la Lune', 15],
    ['nuits', 10, 'Oiseau de nuit', 'Vois passer 10 nuits', 1],
    ['revenuMax', 1e6, 'Millionnaire pressé', '1 million par seconde', 2],
    ['revenuMax', 1e12, 'Billionnaire', '1 billion par seconde', 4],
    ['revenuMax', 1e18, 'Plus riche que la Terre', '1 trillion par seconde', 6],
  ].map(([stat, n, nom, desc, etoiles]) => ({ id: stat + n, stat, n, nom, desc, etoiles })),

  // --- Nombres affichés à la française ------------------------------------------------------
  unites: ['', 'K', 'M', 'Md', 'B', 'Bd', 'T', 'Td', 'Qa', 'Qd', 'Qi', 'Qe', 'Sx', 'Sd', 'Sp', 'Se'],
};
