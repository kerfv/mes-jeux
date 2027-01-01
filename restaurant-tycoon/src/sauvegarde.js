// Sauvegarde tolérante : si le navigateur bloque le stockage, le jeu continue en mémoire.
import { CONFIG as C, TOUS_PLATS } from './config.js';
const CLE = 'restaurant-tycoon-v1';
let memoire = null;
export let stockageOk = true;

export function etatNeuf() {
  const objets = {}; for (const k in C.objets) objets[k] = { n: C.objets[k].debut, l: 0 };
  return {
    v: C.version, argent: C.depart.argent, heure: C.depart.heure, etape: 1, pays: 0, voyages: 0, bonusPays: 1, finMonde: false,
    objets, plats: { hotdog: 0 }, livre: { hotdog: 1 }, secrets: [], essais: {}, indices: {}, etoiles: 0, serie: 0,
    succes: {}, coeurs: {}, trophees: 0, renommee: 0, ligue: 0, rivaux: C.rivaux.map((r) => r.depart),
    stats: { servis: 0, plats: 0, gagne: 0, etoiles: 0, vip: 0, flambees: 0, geantes: 0, livres: 0, achats: 0, secrets: 0, caresses: 0, duels: 0, mecontents: 0, maxSerie: 0, coeurs: 0, voyages: 0 },
    missions: [], missionSuiv: 0, missionTour: 0, missionsFaites: 0, gagneIci: 0, taux: 0, temps: 0, dernier: 0, tuto: 0, jourCadeau: '',
    minuteries: { vip: 60, critique: C.clientsSpeciaux.critique.premier, habitue: 35, geante: C.geante.premier, meteo: 90, chat: C.chat.premier, duel: 0, flambee: 20 },
    meteo: 'soleil', reglages: { son: true, musique: true, qualite: 'auto', vibre: true, eco: false },
  };
}

const nombre = (v, d) => (typeof v === 'number' && isFinite(v) && v >= 0 ? v : d);
function fusion(base, lu) {
  for (const k in base) {
    const b = base[k], l = lu?.[k];
    if (l === undefined || l === null) continue;
    if (typeof b === 'number') base[k] = nombre(l, b);
    else if (typeof b === 'boolean') base[k] = !!l;
    else if (typeof b === 'string') base[k] = typeof l === 'string' ? l.slice(0, 40) : b;
    else if (Array.isArray(b)) { if (Array.isArray(l)) base[k] = l; }
    else if (typeof b === 'object' && typeof l === 'object') { if (Object.keys(b).length && k !== 'plats' && k !== 'livre') fusion(b, l); else base[k] = l; }
  }
  return base;
}
// Remet d'aplomb une sauvegarde ancienne, abîmée ou bricolée.
export function reparer(lu) {
  const s = fusion(etatNeuf(), lu || {});
  s.etape = Math.min(6, Math.max(1, Math.round(s.etape))); s.pays = Math.min(C.pays.length - 1, Math.round(s.pays));
  for (const k in s.objets) {
    const o = s.objets[k]; o.n = Math.min(C.objets[k].max[s.etape - 1], Math.max(C.objets[k].debut, Math.round(o.n))); o.l = Math.min(C.niveauxParEtape * s.etape, Math.round(o.l));
  }
  const entiers = (o, garde) => { const r = {}; for (const k in o) if (garde(k)) r[k] = Math.round(nombre(o[k], 0)); return r; };
  s.plats = entiers(s.plats, (k) => TOUS_PLATS[k] && !TOUS_PLATS[k].secret); for (const k in s.plats) s.plats[k] = Math.min(C.platNiveauMax, s.plats[k]);
  if (s.plats.hotdog === undefined) s.plats.hotdog = 0;
  s.livre = entiers(s.livre, (k) => TOUS_PLATS[k]); for (const k in s.plats) s.livre[k] = 1;
  s.secrets = [...new Set(s.secrets)].filter((k) => C.secrets.some((x) => x.id === k));
  s.coeurs = entiers(s.coeurs, (k) => C.habitues.some((h) => h.id === k));
  s.succes = entiers(s.succes, (k) => C.succes.some((h) => h.id === k));
  s.essais = entiers(s.essais, (k) => /^[a-z+]{5,60}$/.test(k)); 
  const ind = {}; for (const k in s.indices) if (C.secrets.some((x) => x.id === k) && C.ingredients.some((x) => x.id === s.indices[k])) ind[k] = s.indices[k]; s.indices = ind;
  s.rivaux = C.rivaux.map((r, i) => nombre(s.rivaux[i], r.depart));
  s.missions = s.missions.filter((m) => m && C.missions[m.i] && typeof m.n === 'number' && typeof m.base === 'number').slice(0, 3).map((m) => ({ i: m.i, n: m.n, base: m.base }));
  if (!C.meteo.types.some((m) => m.id === s.meteo)) s.meteo = 'soleil';
  return s;
}

export function charger() {
  let t = null;
  try { t = localStorage.getItem(CLE); } catch { stockageOk = false; }
  try { return t ? reparer(JSON.parse(t)) : null; } catch { return null; }
}
export function enregistrer(s) {
  s.dernier = Date.now(); memoire = JSON.stringify(s);
  try { localStorage.setItem(CLE, memoire); stockageOk = true; } catch { stockageOk = false; }
  return stockageOk;
}
export function effacer() { memoire = null; try { localStorage.removeItem(CLE); } catch { /* stockage bloqué */ } }

const controle = (t) => { let h = 7; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return h.toString(36); };
export function exporter(s) {
  s.dernier = Date.now(); const o = new TextEncoder().encode(JSON.stringify(s));
  let b = ''; for (const c of o) b += String.fromCharCode(c);
  b = btoa(b); return `RT1.${controle(b)}.${b}`;
}
export function importer(code) {
  const m = String(code).replace(/\s+/g, '').match(/^RT1\.([a-z0-9]+)\.([A-Za-z0-9+/=]+)$/);
  if (!m) throw new Error('Ce texte n’est pas une partie de Restaurant Tycoon.');
  if (controle(m[2]) !== m[1]) throw new Error('Le code est incomplet ou abîmé. Copie-le en entier.');
  const o = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0));
  return reparer(JSON.parse(new TextDecoder().decode(o)));
}
