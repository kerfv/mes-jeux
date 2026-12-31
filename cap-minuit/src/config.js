// Tous les réglages du jeu : avions, prix, récompenses.
export const AVIONS = [
  { id: 'flamant', nom: 'Flamant', type: 'Jet privé', prix: 0, texte: 'Rapide, stable, élégant. Le compagnon idéal.', croisiere: 112, turbo: 178, virage: 1.05, tangage: 1.15, roulis: 3.4, demi: 10, garde: 2.4, recul: 25, haut: 6.5, notes: [6, 7, 6] },
  { id: 'libellule', nom: 'Libellule', type: 'Voltige', prix: 900, texte: 'Petite, lente, incroyablement agile. Passe partout.', croisiere: 84, turbo: 138, virage: 1.55, tangage: 1.75, roulis: 5.2, demi: 5, garde: 1.8, recul: 13, haut: 3.4, notes: [3, 10, 5] },
  { id: 'pelican', nom: 'Pélican', type: 'Hydravion', prix: 1800, texte: 'Le seul qui se pose sur l’eau, où tu veux.', croisiere: 92, turbo: 148, virage: 1.25, tangage: 1.35, roulis: 3.4, demi: 10, garde: 1.3, recul: 22, haut: 6.5, eau: true, notes: [4, 8, 7] },
  { id: 'espadon', nom: 'Espadon', type: 'Avion de chasse', prix: 3200, texte: 'Une fusée avec des ailes. Pour les réflexes solides.', croisiere: 148, turbo: 250, virage: 1.3, tangage: 1.55, roulis: 5, demi: 7, garde: 2, recul: 24, haut: 6, notes: [10, 8, 4] },
  { id: 'imperial', nom: 'Impérial', type: 'Géant des airs', prix: 5000, texte: 'Énorme. Ses frôlements rapportent le triple.', croisiere: 108, turbo: 170, virage: 0.86, tangage: 0.9, roulis: 2.1, demi: 19, garde: 4.5, recul: 54, haut: 13, bonus: 3, notes: [6, 3, 9] },
];
export const LIVREES = [
  { nom: 'Rouge piste', b: [0.56, 0.035, 0.022], c: [0.8, 0.42, 0.06] },
  { nom: 'Lagon', b: [0.01, 0.3, 0.34], c: [0.85, 0.5, 0.12] },
  { nom: 'Mandarine', b: [0.8, 0.27, 0.01], c: [0.05, 0.09, 0.28] },
  { nom: 'Orchidée', b: [0.42, 0.03, 0.3], c: [0.05, 0.6, 0.65] },
  { nom: 'Nuit d’or', b: [0.035, 0.045, 0.12], c: [0.85, 0.55, 0.12] },
];
export const PRIX_LIVREE = 150;
export const GAINS = { etoile: 100, medaille: [0, 120, 250, 500], anneau: 5, points: 40 };
export const FROLEMENT = { duree: 90, paliers: [4000, 10000, 20000] };
export const MEDAILLES = ['', 'Bronze', 'Argent', 'Or'];
// Vitesse moyenne à tenir pour chaque médaille d'une course (or, argent, bronze)
export const ALLURES = [132, 112, 88];
