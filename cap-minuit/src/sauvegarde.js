// La partie est gardée dans le navigateur.
const CLE = 'cap-minuit-1';
const neuf = () => ({ pieces: 0, avions: ['flamant'], avion: 'flamant', livrees: { flamant: 0 }, peintures: {}, ville: 'cap-minuit', ciel: 'nuit', etoiles: {}, records: {}, medailles: {}, vus: {}, reglages: { radio: 'minuit', mus: 0.6, son: 0.8, inverse: false, aide: true, qualite: 'auto' } });
let S = neuf(); try { const l = JSON.parse(localStorage.getItem(CLE)); if (l) S = { ...S, ...l, reglages: { ...S.reglages, ...l.reglages } }; } catch { /* mémoire indisponible : on joue quand même */ }
export const partie = S; export const garder = () => { try { localStorage.setItem(CLE, JSON.stringify(S)); } catch { /* rien */ } };
export const effacer = () => { const n = neuf(); for (const k of Object.keys(S)) delete S[k]; Object.assign(S, n); garder(); };
// garde un peu après, pour ne pas écrire à chaque pièce gagnée
let attente; export const garderBientot = () => { attente ??= setTimeout(() => { attente = undefined; garder(); }, 700); };
if (typeof document !== 'undefined') { addEventListener('pagehide', garder); document.addEventListener('visibilitychange', () => document.hidden && garder()); }
