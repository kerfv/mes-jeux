// Progression : flocons, niveaux et missions, medailles, cristaux, defi du jour, boutique. Aucune dependance au rendu.
const NOM = { main: 'Le Sommet', glacier: 'Le Glacier', foret: 'La Forêt', coul: 'Le Couloir', est: 'Le Snowpark' };
const fr = n => n.toLocaleString('fr-FR'), pl = (n, s, p) => `${fr(n)} ${n > 1 ? p : s}`;
export const MODES = { chrono: 'Chrono', course: 'Course', aval: 'Avalanche' };
export const MEDAILLES = ['', 'bronze', 'argent', 'or'];

// Missions. t : texte, v : valeur atteinte dans la descente R, cum : s'additionne d'une descente a l'autre
const M = {
  or1: { t: n => `Ramasser ${fr(n)} flocons d’or en une descente`, v: R => R.or },
  or: { t: n => `Ramasser ${fr(n)} flocons d’or en tout`, v: R => R.or, cum: 1 },
  fig1: { t: n => `Réussir ${pl(n, 'figure', 'figures')} en une descente`, v: R => R.figs },
  fini: { t: () => 'Rejoindre le village', v: R => R.fini ? 1 : 0 },
  portes1: { t: n => `Passer ${fr(n)} portes en une descente`, v: R => R.portes },
  turbo1: { t: n => `Lancer le turbo ${fr(n)} fois en une descente`, v: R => R.turbos },
  vmax: { t: n => `Atteindre ${n} km/h`, v: R => Math.floor(R.vmax * 3.6), u: ' km/h' },
  podium: { t: () => 'Finir une course sur le podium', v: R => R.fini && R.mode === 'course' && R.rang <= 3 ? 1 : 0 },
  gagne: { t: n => n > 1 ? `Gagner ${n} courses` : 'Gagner une course', v: R => R.fini && R.mode === 'course' && R.rang === 1 ? 1 : 0, cum: 1 },
  gagneP: { t: (n, p) => `Gagner la course sur ${NOM[p]}`, v: (R, p) => R.fini && R.mode === 'course' && R.rang === 1 && R.piste === p ? 1 : 0 },
  prises: { t: n => `Réussir ${pl(n, 'prise', 'prises')} en l’air`, v: R => R.prises, cum: 1 },
  air: { t: n => `Rester ${(n / 10).toLocaleString('fr-FR')} s en l’air`, v: R => Math.floor(R.air * 10 + 1e-6), f: v => (v / 10).toLocaleString('fr-FR') + ' s' },
  saltos: { t: n => n > 1 ? `Réussir ${n} saltos` : 'Réussir un salto', v: R => R.saltos, cum: 1 },
  double: { t: () => 'Réussir un double salto', v: R => R.flips >= 2 ? 1 : 0 },
  vrille: { t: n => `Réussir une vrille de ${n}°`, v: R => R.vrille, u: '°' },
  rails: { t: n => `Glisser sur ${pl(n, 'rail', 'rails')}`, v: R => R.rails, cum: 1 },
  rails1: { t: n => `Glisser sur ${n} rails en une descente`, v: R => R.rails },
  froles: { t: n => `Frôler ${n} sapins`, v: R => R.froles, cum: 1 },
  serie: { t: n => `Enchaîner ${n} figures sans tomber`, v: R => R.serie },
  net: { t: () => 'Rejoindre le village sans tomber', v: R => R.fini && !R.chutes ? 1 : 0 },
  netP: { t: (n, p) => `Descendre ${NOM[p]} sans tomber`, v: (R, p) => R.fini && !R.chutes && R.piste === p ? 1 : 0 },
  piste: { t: (n, p) => `Descendre ${NOM[p]} jusqu’au village`, v: (R, p) => R.fini && R.piste === p ? 1 : 0 },
  nuit: { t: () => 'Rejoindre le village de nuit', v: R => R.fini && R.nuit ? 1 : 0 },
  nuitP: { t: (n, p) => `Descendre ${NOM[p]} de nuit`, v: (R, p) => R.fini && R.nuit && R.piste === p ? 1 : 0 },
  mi: { t: () => 'Tenir jusqu’à mi-piste devant l’avalanche', v: R => R.mode === 'aval' && R.part >= .5 ? 1 : 0 },
  fuite: { t: () => 'Échapper à l’avalanche', v: R => R.mode === 'aval' && R.fini ? 1 : 0 },
  fuiteP: { t: (n, p) => `Échapper à l’avalanche sur ${NOM[p]}`, v: (R, p) => R.mode === 'aval' && R.fini && R.piste === p ? 1 : 0 },
  medaille: { t: n => `Décrocher ${n === 3 ? 'l’or' : n === 2 ? 'l’argent' : 'le bronze'} au chrono`, v: R => R.fini && R.mode === 'chrono' ? R.med : 0, tout: 1 },
  aspi: { t: n => `Rester ${n} s dans l’aspiration d’un rival`, v: R => Math.floor(R.aspi), cum: 1, u: ' s' },
  cristal: { t: n => n > 1 ? `Trouver ${n} cristaux cachés` : 'Trouver un cristal caché', v: () => 0, abs: P => P.nCristaux() },
  medailles: { t: n => `Avoir ${n} médailles`, v: () => 0, abs: P => P.nMedailles() },
  defi: { t: n => n > 1 ? `Réussir ${n} défis du jour` : 'Réussir un défi du jour', v: () => 0, abs: P => P.D.nd },
  km: { t: n => `Parcourir ${n} km en tout`, v: R => R.dist / 1000, cum: 1, u: ' km' },
};
const NIV = [
  [['or1', 25], ['fig1', 2], ['fini', 1]], [['portes1', 6], ['turbo1', 2], ['vmax', 90]], [['podium', 1], ['prises', 3], ['air', 18]], [['saltos', 1], ['piste', 1, 'glacier'], ['or', 200]],
  [['mi', 1], ['froles', 4], ['net', 1]], [['vrille', 360], ['medaille', 1], ['rails', 2]], [['cristal', 1], ['serie', 3], ['piste', 1, 'foret']], [['or1', 90], ['gagne', 1], ['vmax', 110]],
  [['fuite', 1], ['portes1', 12], ['prises', 10]], [['nuit', 1], ['saltos', 6], ['turbo1', 6]], [['piste', 1, 'coul'], ['vrille', 540], ['defi', 1]], [['medaille', 2], ['rails1', 3], ['froles', 12]],
  [['gagneP', 1, 'est'], ['or', 1000], ['air', 21]], [['cristal', 5], ['fig1', 10], ['netP', 1, 'coul']], [['medaille', 3], ['serie', 6], ['fuiteP', 1, 'foret']], [['gagneP', 1, 'coul'], ['aspi', 12], ['vmax', 130]],
  [['double', 1], ['or1', 160], ['nuitP', 1, 'coul']], [['cristal', 10], ['vrille', 720], ['portes1', 18]], [['gagne', 4], ['fuiteP', 1, 'coul'], ['fig1', 14]], [['medailles', 10], ['rails1', 5], ['serie', 10]],
];
export const RANGS = ['Flocon', 'Ourson', '1re étoile', '2e étoile', '3e étoile', 'Étoile de bronze', 'Étoile d’argent', 'Étoile d’or', 'Chamois', 'Aigle', 'Légende'];
export const rang = n => RANGS[Math.min(RANGS.length - 1, Math.floor((n - 1) / 2))];
const alea = s => { s = Math.imul(s ^ 0x5bd1e995, 0x27d4eb2d) >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export function missions(n) { // au-dela du niveau 20 : missions tirees au sort, toujours les memes pour un niveau donne
  if (n <= NIV.length) return NIV[n - 1]; const r = alea(n * 7919), e = n - NIV.length, ks = Object.keys(NOM), p = () => ks[Math.floor(r() * 5)]; const G = [() => ['or', 300 + 50 * Math.min(20, e)], () => ['saltos', 5 + Math.min(20, e)], () => ['fig1', 8 + Math.floor(r() * 6)], () => ['gagneP', 1, p()], () => ['fuiteP', 1, p()], () => ['netP', 1, p()], () => ['nuitP', 1, p()], () => ['km', 20 + 5 * Math.min(10, e)], () => ['froles', 8 + Math.floor(r() * 8)], () => ['rails', 4 + Math.floor(r() * 6)], () => ['prises', 10 + Math.floor(r() * 10)], () => ['or1', 100 + 10 * Math.floor(r() * 6)], () => ['serie', 5 + Math.floor(r() * 5)], () => ['gagne', 2 + Math.floor(r() * 2)]];
  const L = []; while (L.length < 3) L.push(G.splice(Math.floor(r() * G.length), 1)[0]()); return L;
}
export const texteMission = m => M[m[0]].t(m[1], m[2]);

// boutique : ameliorations
export const ATELIER = {
  aimant: { nom: 'Aimant', txt: ['Attire les flocons d’un peu plus loin', 'Attire les flocons de loin', 'Attire les flocons de très loin'], prix: [150, 450, 1000] },
  turbo: { nom: 'Turbo', txt: ['Turbo un peu plus long', 'Turbo plus long', 'Turbo presque deux fois plus long'], prix: [200, 550, 1200] },
  equi: { nom: 'Équilibre', txt: ['Pardonne les réceptions un peu de travers', 'Pardonne les réceptions de travers', 'Pardonne presque toutes les réceptions'], prix: [200, 550, 1200] },
};
// medaille au chrono : vitesse moyenne a tenir, en m/s
export const MOYENNES = [0, 17, 22, 26.5];
export const medChrono = (longueur, t) => { const v = longueur / t; return v >= MOYENNES[3] ? 3 : v >= MOYENNES[2] ? 2 : v >= MOYENNES[1] ? 1 : 0; };
export const jour = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const noel = (d = new Date()) => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() < 7);

const VIDE = () => ({ v: 1, or: 0, ach: [], cad: [], am: {}, niv: 1, mis: [0, 0, 0], ok: [0, 0, 0], med: {}, cri: {}, temps: {}, total: 0, defi: {}, nd: 0, desc: 0 });
const borne = (x, a, b) => Math.min(b, Math.max(a, x)), nbr = (x, d = 0) => typeof x === 'number' && isFinite(x) && x >= 0 ? x : d;
function propre(o) { // accepte une sauvegarde ancienne ou abimee
  const D = VIDE(); if (!o || typeof o !== 'object') o = {}; D.or = nbr(o.or); D.total = nbr(o.total); D.nd = nbr(o.nd); D.desc = nbr(o.desc); D.niv = Math.max(1, Math.floor(nbr(o.niv, 1))); for (const l of ['ach', 'cad']) if (Array.isArray(o[l])) D[l] = [...new Set(o[l].filter(x => typeof x === 'string').slice(0, 60))]; for (const k in ATELIER) D.am[k] = borne(Math.floor(nbr(o.am?.[k])), 0, 3);
  for (const i of [0, 1, 2]) { D.mis[i] = nbr(o.mis?.[i]); D.ok[i] = o.ok?.[i] ? 1 : 0; } for (const p in NOM) { D.med[p] = {}; for (const m in MODES) D.med[p][m] = borne(Math.floor(nbr(o.med?.[p]?.[m])), 0, 3); D.cri[p] = Array.isArray(o.cri?.[p]) ? [...new Set(o.cri[p].filter(i => i === 0 || i === 1 || i === 2))] : []; const t = nbr(o.temps?.[p]); if (t > 20) D.temps[p] = t; } if (o.defi && typeof o.defi.j === 'string') D.defi = { j: o.defi.j, ok: !!o.defi.ok }; return D;
}
// reunit deux sauvegardes (telephone, ordinateur) sans jamais rien faire perdre
export function fusion(a, b) {
  a = propre(a); b = propre(b); const D = VIDE(), mx = Math.max; D.or = mx(a.or, b.or); D.total = mx(a.total, b.total); D.nd = mx(a.nd, b.nd); D.desc = mx(a.desc, b.desc); D.ach = [...new Set([...a.ach, ...b.ach])]; D.cad = [...new Set([...a.cad, ...b.cad])]; for (const k in ATELIER) D.am[k] = mx(a.am[k], b.am[k]);
  const h = a.niv >= b.niv ? a : b; D.niv = h.niv; for (const i of [0, 1, 2]) { D.mis[i] = a.niv === b.niv ? mx(a.mis[i], b.mis[i]) : h.mis[i]; D.ok[i] = a.niv === b.niv ? mx(a.ok[i], b.ok[i]) : h.ok[i]; }
  for (const p in NOM) { D.med[p] = {}; for (const m in MODES) D.med[p][m] = mx(a.med[p][m], b.med[p][m]); D.cri[p] = [...new Set([...a.cri[p], ...b.cri[p]])].sort(); const t = [a.temps[p], b.temps[p]].filter(Boolean); if (t.length) D.temps[p] = Math.min(...t); } const da = a.defi.j || '', db = b.defi.j || ''; D.defi = da === db ? { ...a.defi, ok: !!(a.defi.ok || b.defi.ok) } : da > db ? a.defi : b.defi; return D;
}

export class Progres {
  constructor(sauve, prixTenues, prixSillages, longueur) { this.D = propre(sauve); this.pt = prixTenues; this.ps = prixSillages; this.long = longueur; this.gagnees = [false, false, false]; }
  charge(o) { this.D = propre(o); }
  // anciens records : la medaille correspondante est acquise
  anciens(temps, total) { const D = this.D; D.total = Math.max(D.total, nbr(total)); for (const p in NOM) { const t = nbr(temps?.[p]); if (t > 20) D.temps[p] = D.temps[p] ? Math.min(D.temps[p], t) : t; if (D.temps[p]) D.med[p].chrono = Math.max(D.med[p].chrono, medChrono(this.long[p], D.temps[p])); } }
  depense() { let s = 0; for (const a of this.D.ach) if (!this.D.cad.includes(a)) s += a[0] === 't' ? this.pt[+a.slice(1)] || 0 : a[0] === 's' ? this.ps[+a.slice(1)] || 0 : 0; for (const k in ATELIER) for (let i = 0; i < this.D.am[k]; i++) s += ATELIER[k].prix[i]; return s; }
  solde() { return Math.max(0, this.D.or - this.depense()); }
  a(id) { const p = id[0] === 't' ? this.pt[+id.slice(1)] : this.ps[+id.slice(1)]; return !p || this.D.ach.includes(id) || this.D.cad.includes(id); }
  prix(id) { return (id[0] === 't' ? this.pt : this.ps)[+id.slice(1)] || 0; }
  achete(id) { const p = this.prix(id); if (this.a(id) || this.solde() < p) return false; this.D.ach.push(id); return true; }
  ameliore(k) { const n = this.D.am[k], p = ATELIER[k].prix[n]; if (n >= 3 || this.solde() < p) return false; this.D.am[k]++; return true; }
  offre(id) { if (this.a(id)) return false; this.D.cad.push(id); return true; } // cadeau : ne coute rien
  nCristaux() { let n = 0; for (const p in this.D.cri) n += this.D.cri[p].length; return n; }
  nMedailles() { let n = 0; for (const p in this.D.med) for (const m in MODES) if (this.D.med[p][m]) n++; return n; }
  cristal(p, i) { if (this.D.cri[p].includes(i)) return false; this.D.cri[p].push(i); return true; }

  // etat des missions du niveau, R = descente en cours ou null
  liste(R) { return missions(this.D.niv).map((m, i) => { const d = M[m[0]], v = d.abs ? d.abs(this) : (d.cum ? this.D.mis[i] : 0) + (R ? d.v(R, m[2]) : 0), n = m[1], ok = !!this.D.ok[i] || this.gagnees[i] || v >= n; return { m, txt: texteMission(m), v: Math.min(n, ok ? n : v), n, ok, jauge: n > 1 && !d.tout, f: d.f || (x => fr(Math.floor(x)) + (d.u || '')) }; }); }
  // a appeler pendant la descente : renvoie les missions qui viennent d'etre reussies
  veille(R) { const L = this.liste(R), T = []; L.forEach((l, i) => { if (l.ok && !this.gagnees[i] && !this.D.ok[i]) { this.gagnees[i] = true; T.push(l); } }); return T; }
  // fin ou abandon d'une descente : range les gains ; peut faire monter d'un niveau
  range(R) {
    const L = this.liste(R), avant = this.D.ok.slice(), D = this.D, niv = D.niv; L.forEach((l, i) => { const d = M[l.m[0]]; if (l.ok) D.ok[i] = 1; else if (d.cum) D.mis[i] += d.v(R, l.m[2]); }); D.or += R.or; D.total += R.dist; if (R.fini) D.desc++; this.gagnees = [false, false, false]; const B = { or: R.or, prime: 0, missions: L.map((l, i) => ({ ...l, ok: !!D.ok[i], neuve: !!D.ok[i] && !avant[i] })), niveau: null, niv };
    if (D.ok.every(Boolean)) { D.niv++; D.ok = [0, 0, 0]; D.mis = [0, 0, 0]; const p = 60 + 20 * Math.min(12, niv); D.or += p; B.prime += p; B.niveau = { n: D.niv, nom: rang(D.niv), prime: p }; } return B;
  }
  medaille(p, m, v) { const a = this.D.med[p][m]; if (v <= a) return 0; this.D.med[p][m] = v; const g = [0, 20, 40, 80].slice(a + 1, v + 1).reduce((x, y) => x + y, 0); this.D.or += g; return g; }

  // defi du jour : le meme pour tout le monde a une date donnee
  defi(j = jour()) {
    const r = alea([...j].reduce((a, c) => Math.imul(a, 33) + c.charCodeAt(0) | 0, 5381)); r(); const ks = Object.keys(NOM), p = ks[Math.floor(r() * 5)], amb = ['matin', 'soir', 'nuit'][Math.floor(r() * 3)], q = Math.floor(r() * 6), L = this.long[p]; const s = Math.round(L / (19.5 + r() * 2.5) / 5) * 5, mn = `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}`;
    const T = [{ mode: 'chrono', txt: `Rejoindre le village en moins de ${mn}`, v: R => R.fini && R.t < s }, { mode: 'chrono', txt: 'Ramasser 90 flocons d’or et rejoindre le village', v: R => R.fini && R.or >= 90 }, { mode: 'chrono', txt: 'Réussir 8 figures et rejoindre le village', v: R => R.fini && R.figs >= 8 }, { mode: 'course', txt: 'Finir dans les deux premiers', v: R => R.fini && R.rang <= 2 }, { mode: 'aval', txt: 'Échapper à l’avalanche', v: R => R.fini }, { mode: 'chrono', txt: 'Rejoindre le village sans tomber', v: R => R.fini && !R.chutes }][q];
    return { j, piste: p, nom: NOM[p], amb, ...T, prime: 150, ok: this.D.defi.j === j && !!this.D.defi.ok };
  }
  jugeDefi(R, d) { if (!R.defi || !d || d.ok || R.piste !== d.piste || R.mode !== d.mode || !d.v(R)) return 0; this.D.defi = { j: d.j, ok: true }; this.D.nd++; this.D.or += d.prime; d.ok = true; return d.prime; }
}
