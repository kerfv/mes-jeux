// La progression reste dans le navigateur du joueur.
const CLE = 'roue-libre-1', VIDE = { ouverts: 1, grelots: 0, records: {}, velos: ['rouge'], velo: 'rouge', son: true, musique: true, doux: false, vus: {}, qualite: null, dernier: 0 };
export function lire() { try { return { ...VIDE, ...JSON.parse(localStorage.getItem(CLE) || '{}') }; } catch { return { ...VIDE }; } }
export function ecrire(s) { try { localStorage.setItem(CLE, JSON.stringify(s)); } catch { /* navigation privée : tant pis, on joue quand même */ } }
