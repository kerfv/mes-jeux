/* Brumeval — toutes les données du jeu : ressources, bâtiments, recherches, objets, événements, objectifs.
   Les productions sont données par travailleur et par minute de jeu. */

const SAISONS = ['Printemps', 'Été', 'Automne', 'Hiver'];
const DUREE_SAISON = 100; // secondes de jeu

const RES = {
  bois:       { n: 'Bois', val: 1 },
  pierre:     { n: 'Pierre', val: 1.2 },
  vivres:     { n: 'Vivres', val: 1, food: 1 },
  ble:        { n: 'Blé', val: .8, food: 0 },
  pain:       { n: 'Pain', val: 2, food: 2 },
  planches:   { n: 'Planches', val: 2 },
  laine:      { n: 'Laine', val: 2 },
  vetements:  { n: 'Vêtements', val: 5 },
  fer:        { n: 'Minerai de fer', val: 2 },
  charbon:    { n: 'Charbon', val: 1.6 },
  acier:      { n: 'Acier', val: 5 },
  outils:     { n: 'Outils', val: 6 },
  sable:      { n: 'Sable', val: 1.2 },
  verre:      { n: 'Verre', val: 4 },
  engrenages: { n: 'Engrenages', val: 8 },
  cristal:    { n: 'Cristal d’éther', val: 12 },
  lentilles:  { n: 'Lentilles', val: 25 },
  automates:  { n: 'Automates', val: 0 },
  savoir:     { n: 'Savoir', val: 0 },
};
const RK = Object.keys(RES);

const TERRAINS = {
  prairie: { n: 'Prairie', d: 'Un sol plat et fertile, bon pour presque tout.' },
  foret:   { n: 'Forêt', d: 'Laissez-la debout : bûcherons et cueilleurs s’installent à côté.' },
  rocher:  { n: 'Affleurement rocheux', d: 'On y ouvre une carrière.' },
  eau:     { n: 'Eaux claires', d: 'Poissonneuses. Les pêcheries se posent sur la rive.' },
  fer:     { n: 'Filon de fer', d: 'De quoi nourrir une fonderie.' },
  charbon: { n: 'Veine de charbon', d: 'Le combustible des fours et des chaudières.' },
  sable:   { n: 'Dune', d: 'Du sable pour la verrerie. On peut aussi y bâtir.' },
  ether:   { n: 'Champ d’éther', d: 'Des cristaux qui bourdonnent. La brume les évite.' },
};

const ERES = [
  null,
  { n: 'Campement', centre: 'Feu de camp', stock: 150 },
  { n: 'Village', centre: 'Maison commune', stock: 260, pop: 12, cost: { bois: 100, pierre: 60 },
    d: 'Les tentes laissent place aux cabanes. Scierie, ferme, école et atelier deviennent possibles.' },
  { n: 'Cité de fer', centre: 'Hôtel de ville', stock: 420, pop: 26, cost: { planches: 150, pierre: 180, vetements: 15 },
    d: 'Mines, fonderies et verreries. Les bâtiments peuvent passer au niveau 2.' },
  { n: 'Cité de vapeur', centre: 'Beffroi à vapeur', stock: 650, pop: 48, cost: { acier: 110, outils: 35, verre: 45 },
    d: 'L’énergie arrive : usines, serres, laboratoires et premiers automates.' },
  { n: 'Cité d’éther', centre: 'Palais d’éther', stock: 950, pop: 75, cost: { engrenages: 120, verre: 160, automates: 5 },
    d: 'Les cristaux d’éther s’ouvrent à vous, et avec eux le Grand Phare.' },
];

const CATS = [
  { id: 'logement', n: 'Logement' }, { id: 'vivres', n: 'Vivres' }, { id: 'brut', n: 'Extraction' },
  { id: 'industrie', n: 'Industrie' }, { id: 'energie', n: 'Énergie' }, { id: 'services', n: 'Services' }, { id: 'merveille', n: 'Merveille' },
];

/* hab: places de logement · w: travailleurs · i/o: consommé/produit · s: facteur par saison
   on: terrains autorisés · near: terrain voisin exigé et bonus par case · pw: énergie consommée · gen: énergie produite
   pol: pollution pour les logements voisins · joy: bonheur · stock: entreposage */
const BLD = {
  centre: { n: 'Centre', cat: null, era: 1, hab: 6, q: 0, d: 'Le cœur de la colonie. Faites-le évoluer pour changer d’ère.' },

  tente: { n: 'Tente', cat: 'logement', era: 1, cost: { bois: 14 }, time: 5, hab: 3, q: 0, up: 'cabane', d: 'Trois places, à l’abri du vent. Presque.' },
  cabane: { n: 'Cabane', cat: 'logement', era: 2, cost: { planches: 18, pierre: 8 }, time: 9, hab: 5, q: 7, up: 'maison', d: 'Cinq places au sec. Les tentes peuvent être améliorées en cabanes.' },
  maison: { n: 'Maison', cat: 'logement', era: 3, cost: { planches: 25, pierre: 35, acier: 4 }, time: 14, hab: 8, q: 13, up: 'residence', d: 'Huit places, un étage et une vraie cheminée.' },
  residence: { n: 'Résidence', cat: 'logement', era: 4, cost: { pierre: 60, acier: 20, verre: 20 }, time: 20, hab: 14, q: 18, pw: 1, d: 'Quatorze places chauffées à la vapeur.' },

  cueillette: { n: 'Cueilleurs', cat: 'vivres', era: 1, cost: { bois: 15 }, time: 6, w: 2, o: { vivres: 9.5 }, s: [1, 1.25, 1.15, .25], near: { t: 'foret', b: .1 }, d: 'Baies et champignons. Presque rien en hiver.' },
  pecherie: { n: 'Pêcherie', cat: 'vivres', era: 1, cost: { bois: 22, pierre: 5 }, time: 8, w: 2, o: { vivres: 10.5 }, s: [1.1, 1, 1, .7], near: { t: 'eau', b: .08 }, d: 'Du poisson toute l’année, même sous la glace.' },
  ferme: { n: 'Ferme', cat: 'vivres', era: 2, cost: { bois: 30, pierre: 10 }, time: 9, w: 3, o: { ble: 12 }, s: [.8, 1.2, 1.9, 0], on: ['prairie'], bonus: { t: 'eau', b: .1 }, d: 'Du blé, avec une grosse moisson à l’automne et rien en hiver.' },
  boulangerie: { n: 'Boulangerie', cat: 'vivres', era: 2, cost: { planches: 25, pierre: 25 }, time: 11, w: 2, i: { ble: 12, bois: 1 }, o: { pain: 12 }, d: 'Un pain nourrit autant que deux vivres et rend les gens heureux.' },
  bergerie: { n: 'Bergerie', cat: 'vivres', era: 2, cost: { bois: 30, planches: 8 }, time: 9, w: 2, o: { laine: 6, vivres: 3 }, s: [1.2, 1, 1, .7], on: ['prairie'], bonus: { t: 'prairie', b: .05 }, d: 'De la laine et un peu de fromage. Aime les prairies libres autour.' },
  serre: { n: 'Serre', cat: 'vivres', era: 4, cost: { acier: 20, verre: 45, planches: 20 }, time: 16, w: 2, o: { vivres: 24 }, pw: 4, d: 'Des légumes en toute saison, tant qu’il y a de l’énergie.' },

  bucheron: { n: 'Bûcherons', cat: 'brut', era: 1, cost: { bois: 12 }, time: 5, w: 2, o: { bois: 10 }, s: [1, 1, 1, .85], near: { t: 'foret', b: .12 }, d: 'Le bois sert à tout, surtout au début.' },
  carriere: { n: 'Carrière', cat: 'brut', era: 1, cost: { bois: 20 }, time: 7, w: 2, o: { pierre: 7.5 }, on: ['rocher'], d: 'Se pose sur un affleurement rocheux.' },
  minefer: { n: 'Mine de fer', cat: 'brut', era: 3, cost: { planches: 35, pierre: 25 }, time: 12, w: 3, o: { fer: 7 }, on: ['fer'], pol: 1, d: 'Se pose sur un filon de fer.' },
  minecharbon: { n: 'Mine de charbon', cat: 'brut', era: 3, cost: { planches: 35, pierre: 20 }, time: 12, w: 3, o: { charbon: 8 }, on: ['charbon'], pol: 1, d: 'Se pose sur une veine de charbon.' },
  sabliere: { n: 'Sablière', cat: 'brut', era: 3, cost: { planches: 25, pierre: 10 }, time: 9, w: 2, o: { sable: 9 }, on: ['sable'], d: 'Se pose sur une dune.' },
  extracteur: { n: 'Extracteur d’éther', cat: 'brut', era: 5, cost: { acier: 60, engrenages: 30, verre: 25 }, time: 24, w: 2, o: { cristal: 4 }, pw: 8, on: ['ether'], d: 'Fait chanter les cristaux jusqu’à ce qu’ils se détachent.' },

  scierie: { n: 'Scierie', cat: 'industrie', era: 2, cost: { bois: 40, pierre: 20 }, time: 10, w: 2, i: { bois: 9 }, o: { planches: 9 }, bonus: { t: 'eau', b: .08 }, d: 'Débite le bois en planches. L’eau voisine aide la roue.' },
  tisserand: { n: 'Tisserand', cat: 'industrie', era: 2, cost: { planches: 22, pierre: 15 }, time: 10, w: 2, i: { laine: 5 }, o: { vetements: 2.6 }, d: 'Des vêtements chauds, indispensables en hiver.' },
  fonderie: { n: 'Fonderie', cat: 'industrie', era: 3, cost: { pierre: 60, planches: 30 }, time: 16, w: 3, i: { fer: 6, charbon: 3 }, o: { acier: 4 }, pol: 2, d: 'Fer et charbon deviennent acier. Ça fume beaucoup.' },
  forge: { n: 'Forge', cat: 'industrie', era: 3, cost: { pierre: 35, planches: 25, acier: 5 }, time: 12, w: 2, i: { acier: 2, planches: 2 }, o: { outils: 3 }, pol: 1, d: 'Des outils pour tous : +20 % de production partout tant qu’il y en a.' },
  verrerie: { n: 'Verrerie', cat: 'industrie', era: 3, cost: { pierre: 45, planches: 20, acier: 5 }, time: 14, w: 2, i: { sable: 7, charbon: 2 }, o: { verre: 5 }, pol: 1, d: 'Du sable, du feu, du souffle.' },
  engrenage: { n: 'Usine d’engrenages', cat: 'industrie', era: 4, cost: { acier: 45, pierre: 60, planches: 40 }, time: 18, w: 3, i: { acier: 4 }, o: { engrenages: 3 }, pw: 5, pol: 2, d: 'Les pièces de toutes les machines à venir.' },
  automaterie: { n: 'Usine d’automates', cat: 'industrie', era: 4, cost: { acier: 70, engrenages: 40, verre: 25 }, time: 22, w: 3, i: { engrenages: 3, acier: 2, verre: 1 }, o: { automates: .3 }, pw: 8, pol: 1, d: 'Assemble des automates : ils travaillent sans manger ni dormir.' },
  optique: { n: 'Atelier d’optique', cat: 'industrie', era: 5, cost: { acier: 50, verre: 60, engrenages: 30 }, time: 22, w: 3, i: { verre: 5, cristal: 1.5 }, o: { lentilles: 1.4 }, pw: 6, d: 'Taille les lentilles du Grand Phare.' },

  eolienne: { n: 'Éolienne', cat: 'energie', era: 4, cost: { planches: 40, acier: 20, engrenages: 4 }, time: 12, gen: 7, s: [1, .8, 1.2, 1.3], on: ['prairie', 'sable', 'rocher'], bonus: { t: 'eau', b: .1 }, d: 'Aucun combustible. Le vent du large la fait tourner plus vite.' },
  centrale: { n: 'Centrale à vapeur', cat: 'energie', era: 4, cost: { acier: 50, pierre: 60 }, time: 18, w: 2, i: { charbon: 5 }, gen: 24, pol: 3, d: 'Brûle du charbon pour alimenter les usines.' },
  reacteur: { n: 'Réacteur d’éther', cat: 'energie', era: 5, cost: { acier: 90, engrenages: 50, verre: 50, cristal: 20 }, time: 28, w: 2, i: { cristal: .5 }, gen: 85, d: 'Beaucoup d’énergie pour quelques cristaux. Sans fumée.' },

  entrepot: { n: 'Entrepôt', cat: 'services', era: 1, cost: { bois: 30, pierre: 15 }, time: 8, stock: 150, d: 'Augmente la réserve maximale de chaque ressource.' },
  guet: { n: 'Tour de guet', cat: 'services', era: 1, cost: { bois: 25, pierre: 15 }, time: 8, w: 1, d: 'Expéditions 30 % moins chères et colonie mieux défendue.' },
  jardin: { n: 'Jardin', cat: 'services', era: 1, cost: { bois: 15, pierre: 10 }, time: 5, joy: 2.5, d: 'Un peu de beauté. Compte double contre un logement.' },
  ecole: { n: 'École', cat: 'services', era: 2, cost: { planches: 25, pierre: 25 }, time: 11, w: 2, o: { savoir: 4 }, d: 'Produit le savoir nécessaire aux recherches.' },
  atelier: { n: 'Atelier', cat: 'services', era: 2, cost: { planches: 25, pierre: 20 }, time: 11, w: 2, craft: 1, d: 'Fabrique des objets qui améliorent toute la colonie.' },
  taverne: { n: 'Taverne', cat: 'services', era: 2, cost: { planches: 28, pierre: 15 }, time: 11, w: 1, i: { vivres: 4 }, serve: 25, d: 'Égaie 25 habitants, en échange de quelques vivres.' },
  infirmerie: { n: 'Infirmerie', cat: 'services', era: 2, cost: { planches: 25, pierre: 25 }, time: 11, w: 1, heal: 30, d: 'Veille sur 30 habitants et limite les épidémies.' },
  marche: { n: 'Marché', cat: 'services', era: 2, cost: { planches: 30, pierre: 15 }, time: 10, w: 1, d: 'Ouvre le troc : échangez vos surplus contre ce qui manque.' },
  labo: { n: 'Laboratoire', cat: 'services', era: 4, cost: { acier: 35, verre: 40, planches: 30 }, time: 18, w: 3, o: { savoir: 9 }, pw: 5, d: 'Le savoir à grande vitesse.' },
  aeroport: { n: 'Port aérien', cat: 'services', era: 4, cost: { planches: 60, acier: 50, vetements: 25 }, time: 22, w: 2, pw: 3, joy: 3, d: 'Une expédition de plus à la fois, et de meilleurs taux au marché.' },
  statue: { n: 'Monument', cat: 'services', era: 3, cost: { pierre: 80, acier: 8 }, time: 14, joy: 6, d: 'On y voit la montgolfière des fondateurs.' },

  phare: { n: 'Grand Phare', cat: 'merveille', era: 5, cost: { pierre: 200, planches: 100 }, time: 30, uniq: 1, on: ['prairie', 'sable', 'rocher'], d: 'La seule lumière capable de dissiper la Brume pour toujours.' },
};

const PHARE = [
  { n: 'Fondations', cost: { pierre: 500, planches: 250 } },
  { n: 'Tour d’acier', cost: { acier: 280, pierre: 300 } },
  { n: 'Grand mécanisme', cost: { engrenages: 220, acier: 150 } },
  { n: 'Lanterne', cost: { verre: 260, lentilles: 35 } },
  { n: 'Cœur d’éther', cost: { cristal: 90, lentilles: 50, automates: 6 } },
];

/* fx: multiplicateurs lus par la simulation. Clé = bâtiment ou effet global. */
const TECHS = {
  sentiers:   { n: 'Sentiers balisés', era: 2, cost: 15, ic: 'guet', d: 'Expéditions 25 % moins chères.', fx: { exploCost: .75 } },
  sylvi:      { n: 'Sylviculture', era: 2, cost: 25, ic: 'bucheron', d: 'Bûcherons +25 %. Permet de replanter des forêts.', fx: { bucheron: 1.25 } },
  rotation:   { n: 'Rotation des cultures', era: 2, cost: 30, ic: 'ferme', d: 'Fermes +30 %.', fx: { ferme: 1.3 } },
  ecriture:   { n: 'Écriture', era: 2, cost: 35, ic: 'savoir', d: 'Écoles et laboratoires +25 %.', fx: { ecole: 1.25, labo: 1.25 } },
  macon:      { n: 'Maçonnerie', era: 2, cost: 45, ic: 'pierre', d: 'Chantiers deux fois plus rapides, carrières +20 %.', fx: { build: 2, carriere: 1.2 } },
  medecine:   { n: 'Médecine', era: 3, cost: 60, ic: 'infirmerie', d: 'Épidémies bien moins graves, colonie qui grandit 20 % plus vite.', fx: { growth: 1.2 } },
  commerce:   { n: 'Lettres de change', era: 3, cost: 60, ic: 'marche', d: 'De meilleurs taux au marché.', fx: { trade: .15 } },
  metal:      { n: 'Métallurgie', era: 3, cost: 80, ic: 'acier', d: 'Fonderies et forges +30 %.', fx: { fonderie: 1.3, forge: 1.3 } },
  profond:    { n: 'Galeries profondes', era: 3, cost: 90, ic: 'minefer', d: 'Toutes les mines, carrières et sablières +30 %.', fx: { minefer: 1.3, minecharbon: 1.3, carriere: 1.3, sabliere: 1.3 } },
  isolation:  { n: 'Isolation', era: 3, cost: 100, ic: 'maison', d: 'Chauffage réduit de 40 %.', fx: { heat: .6 } },
  thermo:     { n: 'Thermodynamique', era: 4, cost: 150, ic: 'centrale', d: 'Centrales et éoliennes +35 %.', fx: { centrale: 1.35, eolienne: 1.35 } },
  chaine:     { n: 'Chaînes de montage', era: 4, cost: 200, ic: 'engrenages', d: 'Usines d’engrenages et d’automates +35 %.', fx: { engrenage: 1.35, automaterie: 1.35 } },
  hydro:      { n: 'Hydroponie', era: 4, cost: 180, ic: 'serre', d: 'Serres +40 %.', fx: { serre: 1.4 } },
  robot:      { n: 'Cerveaux à cames', era: 4, cost: 240, ic: 'automates', d: 'Chaque automate travaille comme un et demi.', fx: { auto: 1.5 } },
  resonance:  { n: 'Résonance', era: 5, cost: 320, ic: 'cristal', d: 'Extracteurs et réacteurs +35 %.', fx: { extracteur: 1.35, reacteur: 1.35 } },
  optiqueav:  { n: 'Taille parfaite', era: 5, cost: 380, ic: 'lentilles', d: 'Ateliers d’optique +40 %.', fx: { optique: 1.4 } },
};

const OBJETS = {
  haches:    { n: 'Haches affûtées', era: 2, cost: { bois: 25, pierre: 25 }, time: 20, d: 'Bûcherons +20 %.', fx: { bucheron: 1.2 } },
  paniers:   { n: 'Paniers tressés', era: 2, cost: { bois: 30 }, time: 16, d: 'Cueilleurs +25 %.', fx: { cueillette: 1.25 } },
  filets:    { n: 'Filets de laine', era: 2, cost: { laine: 15, bois: 15 }, time: 20, d: 'Pêcheries +25 %.', fx: { pecherie: 1.25 } },
  carte:     { n: 'Carte de la Brume', era: 2, cost: { planches: 15, laine: 8 }, time: 22, d: 'Montre les gisements cachés sous la Brume.', fx: { carte: 1 } },
  brouette:  { n: 'Brouettes', era: 2, cost: { planches: 30, pierre: 10 }, time: 24, d: 'Réserve maximale +20 %.', fx: { stock: 1.2 } },
  luth:      { n: 'Luths et tambours', era: 2, cost: { planches: 20, laine: 10 }, time: 24, d: 'Bonheur +4.', joy: 4 },
  couvertures: { n: 'Couvertures épaisses', era: 2, cost: { laine: 30 }, time: 24, d: 'Chauffage réduit de 25 %.', fx: { heat: .75 } },
  charrue:   { n: 'Charrue d’acier', era: 3, cost: { acier: 12, planches: 15 }, time: 28, d: 'Fermes +30 %.', fx: { ferme: 1.3 } },
  bottes:    { n: 'Bottes fourrées', era: 3, cost: { vetements: 12, acier: 4 }, time: 26, d: 'Expéditions deux fois plus rapides.', fx: { exploTime: .5 } },
  cloche:    { n: 'Cloche du bourg', era: 3, cost: { acier: 25, planches: 10 }, time: 32, d: 'Bonheur +5.', joy: 5 },
  wagonnets: { n: 'Wagonnets', era: 3, cost: { acier: 30, planches: 30 }, time: 34, d: 'Mines de fer et de charbon +25 %.', fx: { minefer: 1.25, minecharbon: 1.25 } },
  lanternes: { n: 'Lanternes', era: 3, cost: { verre: 25, acier: 10 }, time: 30, d: 'Toute la production +6 %.', fx: { all: 1.06 } },
  horloge:   { n: 'Grande horloge', era: 4, cost: { engrenages: 25, verre: 15 }, time: 40, d: 'Toute la production +8 %.', fx: { all: 1.08 } },
  gramophone:{ n: 'Gramophone', era: 4, cost: { engrenages: 12, planches: 20, verre: 8 }, time: 36, d: 'Bonheur +6.', joy: 6 },
  boussole:  { n: 'Boussole d’éther', era: 5, cost: { cristal: 12, engrenages: 15 }, time: 40, d: 'Expéditions à moitié prix.', fx: { exploCost: .5 } },
  lampes:    { n: 'Lampes d’éther', era: 5, cost: { cristal: 20, verre: 30 }, time: 46, d: 'Toute la production +12 %.', fx: { all: 1.12 } },
};

const TRAITS = {
  costaud:  { n: 'Costaud', d: '+20 % à l’extraction', cat: 'brut' },
  mainverte:{ n: 'Main verte', d: '+20 % aux vivres', cat: 'vivres' },
  bricoleur:{ n: 'Doigts d’or', d: '+20 % à l’industrie', cat: 'industrie' },
  erudit:   { n: 'Esprit vif', d: '+20 % aux services', cat: 'services' },
  boute:    { n: 'Boute-en-train', d: 'Rend les autres plus heureux', joy: .4 },
  frileux:  { n: 'Grand frileux', d: 'Déteste l’hiver' },
  gourmand: { n: 'Gros appétit', d: 'Mange pour deux' },
};

const PRENOMS = 'Ambre,Anouk,Basile,Blanche,Camille,Célestin,Cléo,Colombe,Côme,Cyprien,Dahlia,Diane,Édith,Élio,Elsa,Esteban,Eugénie,Faustine,Félix,Fleur,Gaspard,Gustave,Hector,Honorine,Inès,Iris,Isidore,Jeanne,Joachim,Joseph,Judith,Jules,Léonie,Lila,Lison,Louison,Lucien,Madeleine,Malo,Marcelin,Margot,Marius,Maude,Maya,Naël,Nina,Nour,Octave,Odette,Olympe,Oscar,Pénélope,Philémon,Prune,Rachid,Romy,Rosalie,Sacha,Salomé,Samuel,Sidonie,Solène,Suzanne,Théa,Théodore,Tristan,Ulysse,Valentin,Violette,Yasmine,Youri,Zélie,Zoé'.split(',');
const NOMS = 'Aubépin,Baptiste,Belleroche,Boisvert,Brindille,Chantefeu,Clairval,Coquelin,Cordier,Dupré,Fontaine,Forgeron,Garance,Hautbois,Lagrive,Lalande,Lanterne,Lebrun,Lefèvre,Mésange,Meunier,Montclair,Moreau,Nuage,Ormeau,Perdrix,Petitjean,Pinson,Rivière,Rocher,Roussel,Sabatier,Sorbier,Tisserand,Tournesol,Valleroy,Vannier,Verdier'.split(',');

/* Événements. S = simulation. fx(S) renvoie le texte de conséquence. */
const EVENTS = [
  { id: 'errants', w: 3, art: 'errants', t: 'Des lueurs dans la Brume', x: 'Trois silhouettes épuisées sortent du blanc. Elles ont suivi la lumière de votre feu pendant deux jours.',
    c: [
      { t: 'Les accueillir', n: '+3 habitants, −15 vivres', cost: { vivres: 15 }, fx: S => { S.join(3); return 'Trois nouveaux habitants posent leurs sacs.'; } },
      { t: 'Donner des vivres et les laisser repartir', n: '−8 vivres, bonheur +4', cost: { vivres: 8 }, fx: S => { S.mood('Un geste généreux', 4, 90); return 'Ils repartent en chantant. Tout le monde en parle encore.'; } },
      { t: 'Rester silencieux', n: 'Bonheur −5', fx: S => { S.mood('Des voix ignorées', -5, 90); return 'Les lueurs s’éloignent. Personne ne dort très bien.'; } },
    ] },
  { id: 'marchand', w: 3, era: 2, art: 'marchand', t: 'La marchande aux cent poches', x: 'Une marchande arrive avec sa charrette. Elle prétend avoir exactement ce qu’il vous faut, ce qui est suspect.',
    c: [
      { t: 'Échanger du bois contre des vêtements', n: '−60 bois, +18 vêtements', cost: { bois: 60 }, fx: S => { S.add('vetements', 18); return 'Les manteaux sentent un peu le chameau, mais ils sont chauds.'; } },
      { t: 'Échanger des vivres contre des outils', n: '−70 vivres, +14 outils', cost: { vivres: 70 }, fx: S => { S.add('outils', 14); return 'De bons outils, à peine rouillés.'; } },
      { t: 'La saluer poliment', n: 'Rien ne change', fx: () => 'Elle repart en promettant de revenir plus chère.' },
    ] },
  { id: 'tempete', w: 2, art: 'tempete', t: 'Une tempête se lève', x: 'Le vent arrache déjà les bâches. Il reste une heure pour s’organiser.',
    c: [
      { t: 'Renforcer les toits', n: '−30 bois', cost: { bois: 30 }, fx: () => 'Les toits ont tenu. Les poules sont un peu décoiffées.' },
      { t: 'Mettre tout le monde à l’abri', n: 'Production −40 % pendant 25 s', fx: S => { S.boost('Tempête', .6, 25); return 'On joue aux dés pendant que ça souffle dehors.'; } },
      { t: 'Serrer les dents', n: 'Un bâtiment risque d’être détruit', fx: S => { const b = S.wreck(); return b ? `Au matin, il ne reste rien de : ${b}.` : 'Par miracle, tout est encore debout.'; } },
    ] },
  { id: 'secheresse', w: 2, season: 1, era: 2, art: 'soleil', t: 'Pas une goutte depuis des semaines', x: 'Les champs jaunissent et le puits rend un son creux.',
    c: [
      { t: 'Creuser des rigoles', n: '−25 pierre, −15 bois', cost: { pierre: 25, bois: 15 }, fx: () => 'L’eau arrive au pied des blés. Bien vu.' },
      { t: 'Prier pour la pluie', n: 'Une chance sur trois', fx: S => { if (S.rnd() < .34) { S.mood('La pluie est venue', 6, 80); return 'Il pleut. Tout le monde danse, même les sceptiques.'; } S.boostOf('ferme', 'Sécheresse', .4, 70); return 'Rien. Les fermes tournent au ralenti.'; } },
    ] },
  { id: 'fievre', w: 2, minPop: 14, art: 'fiole', t: 'La fièvre grise', x: 'Plusieurs habitants toussent et refusent de quitter leur lit. La Brume est entrée par les fenêtres.',
    c: [
      { t: 'Tisanes et couvertures pour tous', n: '−35 vivres', cost: { vivres: 35 }, fx: S => { S.boost('Convalescence', .85, 30); return 'La fièvre retombe en quelques jours.'; } },
      { t: 'Isoler les malades', n: 'Dépend de vos infirmeries', fx: S => { if (S.care() >= 1) return 'L’infirmerie a tout géré. Aucune perte.'; const n = S.st.techs.medecine ? 1 : Math.max(1, Math.round(S.pop() * .06 * (1 - S.care() * .6))); S.lose(n, 'la fièvre grise'); return n > 1 ? `${n} habitants nous ont quittés.` : 'Un habitant nous a quittés.'; } },
    ] },
  { id: 'loups', w: 2, art: 'loup', t: 'Des yeux jaunes à la lisière', x: 'Une meute de loups de brume tourne autour des réserves. Ils sont grands, et patients.',
    c: [
      { t: 'Les faire fuir avec des torches', n: '−20 bois', cost: { bois: 20 }, fx: () => 'Les loups n’aiment pas la lumière. Ils ne reviendront pas de sitôt.' },
      { t: 'Compter sur la tour de guet', n: 'Sûr si une tour est active', fx: S => { if (S.active('guet')) { S.add('vivres', 15); return 'La sentinelle a donné l’alerte. Les loups ont fui en abandonnant leur gibier : +15 vivres.'; } const n = Math.min(S.st.res.vivres, 25 + S.pop()); S.add('vivres', -n); return `Sans tour, personne n’a rien vu venir. ${Math.round(n)} vivres ont disparu.`; } },
      { t: 'En apprivoiser un', n: 'Risqué', fx: S => { if (S.rnd() < .5) { S.mood('Le loup du village', 7, 260); return 'Il s’appelle Biscuit. Il dort devant la taverne.'; } S.lose(1, 'une morsure de loup'); return 'Ça a mal tourné. Un habitant est mort.'; } },
    ] },
  { id: 'fete', w: 3, minPop: 10, art: 'fete', t: 'Et si on faisait la fête ?', x: 'Les habitants ont tendu des guirlandes sans vous demander. Il ne manque que votre accord, et le buffet.',
    c: [
      { t: 'Un vrai banquet', n: '−45 vivres, bonheur +12', cost: { vivres: 45 }, fx: S => { S.mood('Le grand banquet', 12, 120); return 'On en parlera jusqu’à l’an prochain.'; } },
      { t: 'Un petit bal', n: '−15 vivres, bonheur +5', cost: { vivres: 15 }, fx: S => { S.mood('Le petit bal', 5, 90); return 'Trois accordéons, un seul dans le ton.'; } },
      { t: 'Au travail', n: 'Production +15 %, bonheur −6', fx: S => { S.mood('Fête annulée', -6, 80); S.boost('Zèle', 1.15, 60); return 'Les guirlandes sont rangées. Dans un silence pesant.'; } },
    ] },
  { id: 'incendie', w: 1.6, era: 2, art: 'feu', t: 'Au feu !', x: 'Une lanterne renversée, et les flammes lèchent déjà la charpente.',
    c: [
      { t: 'Faire la chaîne avec des seaux', n: 'Production arrêtée 15 s', fx: S => { S.boost('Chaîne de seaux', .1, 15); return 'Le feu est maîtrisé. Tout le monde est trempé et fier.'; } },
      { t: 'Protéger les réserves d’abord', n: 'Un bâtiment est perdu', fx: S => { const b = S.wreck(); return b ? `Perdu : ${b}. Les réserves sont intactes.` : 'Le feu s’est éteint seul.'; } },
    ] },
  { id: 'inventrice', w: 2, era: 2, art: 'livre', t: 'Une inventrice de passage', x: 'Elle a des plans plein son manteau et de la suie jusqu’aux sourcils. Elle cherche un atelier pour l’hiver.',
    c: [
      { t: 'Financer ses travaux', n: '−30 planches, +40 savoir', cost: { planches: 30 }, fx: S => { S.add('savoir', 40); return 'Sa machine à éplucher ne marche pas, mais ses notes sont brillantes.'; } },
      { t: 'L’embaucher', n: '+1 habitant à l’esprit vif, +10 savoir', fx: S => { S.join(1, 'erudit'); S.add('savoir', 10); return 'Elle s’installe. Quelque chose explose dès le premier soir.'; } },
    ] },
  { id: 'etoile', w: 1.5, art: 'cristal', t: 'Une étoile est tombée', x: 'Un trait de lumière a percé la Brume, juste au-delà des champs. Le cratère est encore tiède.',
    c: [
      { t: 'Récupérer les éclats', n: 'Pierre et savoir', fx: S => { S.add('pierre', 40); S.add('savoir', 15); if (S.st.era >= 4) S.add('cristal', 6); return 'Des éclats noirs et lourds. Certains murmurent.'; } },
      { t: 'En faire un lieu de vœux', n: 'Bonheur +8 durablement', fx: S => { S.mood('Le cratère aux vœux', 8, 240); return 'On vient y déposer de petits papiers pliés.'; } },
    ] },
  { id: 'blizzard', w: 3, season: 3, art: 'neige', t: 'Le grand blizzard', x: 'On ne voit plus sa propre main. Le froid passe sous toutes les portes.',
    c: [
      { t: 'Allumer de grands feux', n: '−45 bois', cost: { bois: 45 }, fx: S => { S.mood('Au coin du feu', 3, 60); return 'On se serre, on raconte des histoires, on attend.'; } },
      { t: 'Distribuer des vêtements', n: '−10 vêtements', cost: { vetements: 10 }, fx: () => 'Bien emmitouflés, les habitants tiennent bon.' },
      { t: 'Tenir sans rien dépenser', n: 'Des habitants pourraient mourir', fx: S => { const n = Math.max(1, Math.round(S.pop() * .07)); S.lose(n, 'le blizzard'); S.mood('Le deuil', -6, 80); return n > 1 ? `Le blizzard emporte ${n} habitants.` : 'Le blizzard emporte un habitant.'; } },
    ] },
  { id: 'recolte', w: 3, season: 2, era: 2, art: 'ble', t: 'Une moisson exceptionnelle', x: 'Les épis ploient jusqu’à terre. Les greniers n’ont jamais vu ça.',
    c: [
      { t: 'Tout engranger', n: '+60 blé', fx: S => { S.add('ble', 60); return 'Les greniers débordent.'; } },
      { t: 'En offrir une part à la fête', n: '+25 blé, bonheur +7', fx: S => { S.add('ble', 25); S.mood('La fête des moissons', 7, 110); return 'Couronnes de blé, tartes et mauvais poèmes.'; } },
    ] },
  { id: 'greve', w: 2, era: 3, maxJoy: 48, art: 'pancarte', t: 'Les outils restent au sol', x: 'Un attroupement s’est formé devant le centre. Les pancartes sont pleines de fautes, mais le message est clair.',
    c: [
      { t: 'Distribuer pain et vivres', n: '−60 vivres, bonheur +10', cost: { vivres: 60 }, fx: S => { S.mood('On nous a écoutés', 10, 130); return 'Le travail reprend, et l’humeur avec.'; } },
      { t: 'Promettre des jours meilleurs', n: 'Bonheur +4, puis…', fx: S => { S.mood('Des promesses', 4, 40); S.boost('Méfiance', .85, 60); return 'On vous croit. À moitié.'; } },
    ] },
  { id: 'grisou', w: 2, era: 3, has: 'minecharbon', art: 'pioche', t: 'Un grondement sous la mine', x: 'La galerie principale du charbon a bougé. Des mineurs sont encore en bas.',
    c: [
      { t: 'Étayer en urgence', n: '−30 planches', cost: { planches: 30 }, fx: () => 'Tout le monde remonte, noir de poussière et bien vivant.' },
      { t: 'Descendre les chercher', n: 'Risqué', fx: S => { if (S.rnd() < .6) { S.mood('Des héros', 8, 120); return 'Ils sont tous remontés. La taverne offre sa tournée.'; } S.lose(2, 'un éboulement'); return 'Deux habitants ne sont pas remontés.'; } },
    ] },
  { id: 'baleine', w: 1.6, minTiles: 60, art: 'baleine', t: 'La baleine des brumes', x: 'Une ombre immense glisse au-dessus des toits. Elle chante. Les vitres vibrent doucement.',
    c: [
      { t: 'L’écouter en silence', n: 'Bonheur +10', fx: S => { S.mood('Le chant de la baleine', 10, 160); return 'Personne ne parle pendant une heure. Personne n’en a envie.'; } },
      { t: 'La suivre en ballon', n: 'Révèle un pan de Brume', fx: S => { const n = S.revealRandom(2); return n ? 'Elle ouvre un sillage dans la Brume : de nouvelles terres apparaissent.' : 'Elle s’élève trop vite. Le ballon rentre bredouille.'; } },
    ] },
  { id: 'dirigeable', w: 2, era: 4, art: 'dirigeable', t: 'Un dirigeable en panne', x: 'Le capitaine jure en quatre langues. Il lui manque une poignée d’engrenages pour repartir.',
    c: [
      { t: 'Réparer son moteur', n: '−10 engrenages, +60 verre, +30 acier', cost: { engrenages: 10 }, fx: S => { S.add('verre', 60); S.add('acier', 30); return 'Il paie en marchandises, et en anecdotes interminables.'; } },
      { t: 'Inviter l’équipage à rester', n: '+4 habitants', fx: S => { S.join(4); return 'Quatre marins du ciel découvrent la terre ferme.'; } },
    ] },
  { id: 'automate', w: 2, era: 4, art: 'automate', need: 'automates', t: 'Un automate a dessiné une fleur', x: 'Au lieu de serrer des boulons, l’automate numéro 7 dessine sur les murs. Les ouvriers sont partagés.',
    c: [
      { t: 'Lui donner des craies', n: 'Bonheur +8', fx: S => { S.mood('L’automate artiste', 8, 180); return 'Le mur nord de l’usine est couvert de tournesols.'; } },
      { t: 'L’étudier', n: '+60 savoir', fx: S => { S.add('savoir', 60); return 'Une came tordue. Ou une âme. Les avis divergent.'; } },
    ] },
  { id: 'panne', w: 1.6, era: 4, has: 'centrale', art: 'eclair', t: 'La chaudière siffle', x: 'L’aiguille est dans le rouge, et même un peu au-delà du rouge.',
    c: [
      { t: 'Changer les joints', n: '−15 acier', cost: { acier: 15 }, fx: () => 'La pression redescend. Tout le monde respire.' },
      { t: 'Ouvrir les vannes', n: 'Énergie coupée 25 s', fx: S => { S.boostOf('power', 'Vannes ouvertes', 0, 25); return 'Un geyser de vapeur, puis le silence des usines.'; } },
    ] },
  { id: 'chant', w: 2, era: 5, art: 'cristal', t: 'Les cristaux chantent juste', x: 'Cette nuit, tous les cristaux de la cité ont tenu la même note. La Brume a reculé d’un pas.',
    c: [
      { t: 'Accorder les machines dessus', n: 'Production +25 % pendant 60 s', fx: S => { S.boost('L’accord parfait', 1.25, 60); return 'Les usines ronronnent à l’unisson.'; } },
      { t: 'Tailler la note dans le cristal', n: '+15 cristaux', fx: S => { S.add('cristal', 15); return 'Quinze cristaux d’une pureté rare.'; } },
    ] },
];

const POIS = {
  ruine:   { n: 'Ruines anciennes', fx: S => { S.add('pierre', 30); S.add('savoir', 10 + S.st.era * 5); return `Des ruines anciennes : +30 pierre et +${10 + S.st.era * 5} savoir.`; } },
  camp:    { n: 'Camp isolé', fx: S => { S.join(2); return 'Un camp isolé : deux habitants vous rejoignent.'; } },
  coffre:  { n: 'Caisse échouée', fx: S => { const k = S.st.era >= 4 ? 'engrenages' : S.st.era >= 3 ? 'acier' : S.st.era >= 2 ? 'planches' : 'bois'; const n = { engrenages: 12, acier: 18, planches: 25, bois: 30 }[k]; S.add(k, n); return `Une caisse échouée : +${n} ${RES[k].n.toLowerCase()}.`; } },
  verger:  { n: 'Verger oublié', fx: S => { S.add('vivres', 45); return 'Un verger oublié : +45 vivres.'; } },
  stele:   { n: 'Stèle chantante', fx: S => { S.mood('La stèle chantante', 6, 200); return 'Une stèle chantante : le moral remonte.'; } },
};

/* Objectifs : p(S) renvoie [actuel, cible] */
const has = (k, n = 1) => S => [Math.min(n, S.count(k)), n];
const hold = (k, n) => S => [Math.min(n, Math.floor(S.st.res[k])), n];
const QUETES = [
  { t: 'Du bois pour commencer', b: 'bucheron', d: 'Construisez une hutte de bûcherons à côté d’une forêt.', p: has('bucheron'), r: { bois: 15 } },
  { t: 'Ne pas mourir de faim', b: 'cueillette', d: 'Installez des cueilleurs près d’une forêt ou une pêcherie au bord de l’eau.', p: S => [Math.min(1, S.count('cueillette') + S.count('pecherie')), 1], r: { vivres: 25 } },
  { t: 'Un toit pour chacun', b: 'tente', d: 'Plantez deux tentes. De nouveaux habitants arrivent dès qu’il y a de la place.', p: S => [Math.min(2, S.count('tente') + S.count('cabane') + S.count('maison')), 2], r: { bois: 20 } },
  { t: 'Percer la Brume', d: 'Choisissez une case de Brume voisine de vos terres pour y envoyer le ballon.', p: S => [Math.min(1, S.st.stats.explo), 1], r: { vivres: 20 } },
  { t: 'De la pierre', b: 'carriere', d: 'Ouvrez une carrière sur un affleurement rocheux.', p: has('carriere'), r: { pierre: 15 } },
  { t: 'Une douzaine', d: 'Atteignez 12 habitants.', p: S => [Math.min(12, S.pop()), 12], r: { bois: 25, vivres: 25 } },
  { t: 'Fonder le village', d: 'Sélectionnez le feu de camp et passez à l’ère suivante.', p: S => [Math.min(2, S.st.era), 2], r: { planches: 20 } },
  { t: 'Le sens du bois', b: 'scierie', d: 'Construisez une scierie pour produire des planches.', p: has('scierie'), r: { planches: 15 } },
  { t: 'Passer l’hiver', d: 'Gardez du bois et des vivres : l’hiver, on se chauffe et rien ne pousse.', p: S => [Math.min(1, S.st.stats.hivers), 1], r: { bois: 40, vivres: 40 } },
  { t: 'Le pain quotidien', b: 'ferme', d: 'Construisez une ferme et une boulangerie.', p: S => [Math.min(1, S.count('ferme')) + Math.min(1, S.count('boulangerie')), 2], r: { pain: 25 } },
  { t: 'Des idées', b: 'ecole', d: 'Construisez une école, puis terminez une recherche.', p: S => [Math.min(1, S.count('ecole')) + Math.min(1, Object.keys(S.st.techs).length), 2], r: { savoir: 15 } },
  { t: 'Bien habillés', b: 'bergerie', d: 'Une bergerie et un tisserand : 15 vêtements en réserve.', p: hold('vetements', 15), r: { laine: 20 } },
  { t: 'Le premier objet', b: 'atelier', d: 'Construisez un atelier et fabriquez un objet.', p: S => [Math.min(1, Object.keys(S.st.objets).length), 1], r: { savoir: 20 } },
  { t: 'Fonder la cité de fer', d: 'Atteignez 26 habitants et la troisième ère.', p: S => [Math.min(3, S.st.era), 3], r: { acier: 10 } },
  { t: 'Le feu et le fer', b: 'fonderie', d: 'Produisez de l’acier : mine de fer, mine de charbon, fonderie.', p: hold('acier', 25), r: { charbon: 30 }, seek: ['fer', 'charbon'] },
  { t: 'Transparence', b: 'verrerie', d: 'Trouvez une dune et fabriquez 25 verres.', p: hold('verre', 25), r: { sable: 30 }, seek: ['sable'] },
  { t: 'Bien équipés', b: 'forge', d: 'Une forge et 20 outils en réserve.', p: hold('outils', 20), r: { acier: 15 } },
  { t: 'Fonder la cité de vapeur', d: 'Atteignez 48 habitants et la quatrième ère.', p: S => [Math.min(4, S.st.era), 4], r: { engrenages: 10 } },
  { t: 'Sous pression', b: 'centrale', d: 'Produisez 24 unités d’énergie.', p: S => [Math.min(24, Math.floor(S.st.gen)), 24], r: { acier: 20 } },
  { t: 'Tout s’engrène', b: 'engrenage', d: 'Réunissez 40 engrenages.', p: hold('engrenages', 40), r: { verre: 20 } },
  { t: 'Des bras de laiton', b: 'automaterie', d: 'Assemblez 3 automates.', p: hold('automates', 3), r: { engrenages: 15 } },
  { t: 'Fonder la cité d’éther', d: 'Atteignez 75 habitants et la cinquième ère.', p: S => [Math.min(5, S.st.era), 5], r: { verre: 40 } },
  { t: 'Le chant des cristaux', b: 'extracteur', d: 'Trouvez un champ d’éther et réunissez 20 cristaux.', p: hold('cristal', 20), r: { engrenages: 20 }, seek: ['ether'] },
  { t: 'La lumière', b: 'phare', d: 'Commencez le Grand Phare.', p: has('phare'), r: { lentilles: 5 } },
  { t: 'Dissiper la Brume', d: 'Achevez les cinq étapes du Grand Phare.', p: S => [S.st.phare, 5], r: {} },
];

/* Typographie française : espace insécable avant ! ? : ; % » et après « */
const ty = s => s.replace(/ ([!?:;%»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
const tyAll = o => { for (const k in o) if (typeof o[k] === 'string') o[k] = ty(o[k]); else if (o[k] && typeof o[k] === 'object') tyAll(o[k]); };
[BLD, TECHS, OBJETS, EVENTS, QUETES, TERRAINS, ERES, TRAITS, PHARE].forEach(tyAll);

if (typeof module !== 'undefined') module.exports = { ty, SAISONS, DUREE_SAISON, RES, RK, TERRAINS, ERES, CATS, BLD, PHARE, TECHS, OBJETS, TRAITS, PRENOMS, NOMS, EVENTS, POIS, QUETES };
