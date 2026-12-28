// ============================================================================
//  LOGIQUE DU JEU — aucune 3D, aucun affichage. Tout vient de config.js.
//  Utilisable dans le navigateur, dans Node (simulation) ou à traduire en Luau.
// ============================================================================
import { CONFIG as C } from './config.js';

const TYPES = C.types;
export const INDEX = Object.fromEntries(TYPES.map((t, i) => [t.id, i]));
export const RARES = C.rares.liste;
const RARE = Object.fromEntries(RARES.map((r) => [r.id, r]));
const AMIS = new Map();
for (const [a, b, nom] of C.voisinage.amis) {
  AMIS.set(INDEX[a] + '-' + INDEX[b], nom); AMIS.set(INDEX[b] + '-' + INDEX[a], nom);
}
export const nomVoisinage = (a, b) => AMIS.get(a + '-' + b) || null;

// Prix de base cumulé de chaque hauteur (indépendant du type et de la ville).
const HAUTEUR = [], VUE = [];
export function calculerHauteurs() {
  HAUTEUR.length = VUE.length = 0;
  let p = C.construction.base;
  for (let n = 0; n <= C.etagesMax; n++) {
    HAUTEUR.push(p); VUE.push(C.gain.base * C.gain.vueParEtage ** n);
    const g = C.construction.croissance;
    p *= g.fin + (g.debut - g.fin) * Math.exp(-n / g.vitesse);
  }
}
calculerHauteurs();

export function multiPaliers(niveau) {
  let m = 1;
  for (const p of C.amelioration.paliers) if (niveau >= p.niveau) m *= p.multiplie;
  return m;
}
export const palierDe = (niveau) => C.amelioration.paliers.filter((p) => niveau >= p.niveau).length;
export const prochainPalier = (niveau) => C.amelioration.paliers.find((p) => niveau < p.niveau) || null;

export function format(n) {
  if (!isFinite(n)) return '∞';
  if (n < 0) return '-' + format(-n);
  if (n < 1000) return n < 10 && n % 1 > 0.05 ? n.toFixed(1).replace('.', ',') : String(Math.floor(n));
  let u = Math.floor(Math.log10(n) / 3 + 1e-9);
  if (u >= C.unites.length) return n.toExponential(2).replace('.', ',');
  let v = n / 1000 ** u;
  if (v >= 999.5) { v /= 1000; u++; }
  const t = v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2);
  return t.replace('.', ',') + ' ' + (C.unites[u] ?? 'e' + u * 3);
}
export function duree(s) {
  s = Math.max(0, Math.round(s));
  if (s < 60) return s + ' s';
  if (s < 3600) return Math.floor(s / 60) + ' min' + (s % 60 && s < 600 ? ' ' + (s % 60) + ' s' : '');
  return Math.floor(s / 3600) + ' h ' + String(Math.floor((s % 3600) / 60)).padStart(2, '0');
}

export function etatNeuf(graine = (Math.random() * 1e9) | 0) {
  return {
    v: C.version, graine, hasard: graine, ville: 0, tour: 0, argent: 0, etages: [],
    managers: TYPES.map(() => 0), auto: TYPES.map(() => true),
    etoiles: 0, atelier: {}, succes: {}, collection: {}, sansRare: 0, plans: 0,
    missions: [], objectif: 0, objCible: null, serie: 0, boosts: [],
    heure: 0.03, tempsVille: 0, temps: 0, ascenseur: 0, evt: null, prochainEvt: C.evenements.premier,
    battus: 0, souvenirs: [], deco: { c: 'ville', t: 'ville', ok: {} }, feteVue: 0, bonusVilles: 1, dernier: Date.now(), tuto: 0,
    stats: {
      clics: 0, ameliorations: 0, construits: 0, parfaits: 0, serieMax: 0, gagne: 0, ascenseurs: 0, paliers: 0,
      voisins: 0, evenements: 0, vip: 0, or: 0, reparations: 0, touristes: 0, atelier: 0, managersTotal: 0,
      legendes: 0, niveauMax: 0, etagesNiv100: 0, villes: 0, nuits: 0, revenuMax: 0, rivauxBattus: 0,
    },
  };
}

// Remet d'équerre une sauvegarde (ancienne version, valeurs abîmées…).
export function reparer(brut) {
  const n = etatNeuf(brut?.graine);
  if (!brut || typeof brut !== 'object') return n;
  const e = { ...n, ...brut, stats: { ...n.stats, ...(brut.stats || {}) } };
  const nombre = (v, d = 0) => (Number.isFinite(v) ? v : d);
  e.argent = Math.max(0, nombre(e.argent)); e.etoiles = Math.max(0, nombre(e.etoiles));
  e.ville = Math.min(C.villes.length - 1, Math.max(0, nombre(e.ville) | 0));
  e.etages = (Array.isArray(e.etages) ? e.etages : []).slice(0, C.etagesMax).filter((f) => f && TYPES[f.t]).map((f) => ({
    t: f.t, n: Math.min(C.amelioration.niveauMax, Math.max(1, nombre(f.n, 1) | 0)), r: RARE[f.r] ? f.r : 0,
    p: nombre(f.p), s: nombre(f.s, 1) | 0, c: Math.max(0, nombre(f.c)),
  }));
  e.managers = TYPES.map((_, i) => Math.min(3, Math.max(0, nombre(e.managers?.[i]) | 0)));
  e.auto = TYPES.map((_, i) => e.auto?.[i] !== false);
  e.bonusVilles = Math.max(1, nombre(e.bonusVilles, 1));
  e.boosts = Array.isArray(e.boosts) ? e.boosts.filter((b) => b && b.t > 0 && b.m > 0) : [];
  e.missions = Array.isArray(e.missions) ? e.missions.filter((m) => m && C.missions.modeles[m.m]) : [];
  e.souvenirs = Array.isArray(e.souvenirs) ? e.souvenirs : [];
  for (const k of Object.keys(e.stats)) e.stats[k] = nombre(e.stats[k]);
  const dc = e.deco && typeof e.deco === 'object' ? e.deco : {}, vaut = (l, id) => (l.some((x) => x.id === id) ? id : 'ville');
  e.deco = { c: vaut(C.decor.couleurs, dc.c), t: vaut(C.decor.toits, dc.t), ok: dc.ok && typeof dc.ok === 'object' ? dc.ok : {} }; e.feteVue = nombre(e.feteVue);
  e.evt = null; e.heure = ((nombre(e.heure) % 1) + 1) % 1;
  return e;
}

export class Jeu {
  constructor(etat) {
    this.e = etat || etatNeuf();
    this.ecoute = {};
    this.revenus = []; this.revenu = 0; this.revenuAuto = 0;
    this.moment = this.momentDe(this.e.heure);
    this.calculer();
    this.remplirMissions();
  }
  on(nom, f) { (this.ecoute[nom] ||= []).push(f); return this; }
  dire(nom, d) { for (const f of this.ecoute[nom] || []) f(d); }
  alea() { // générateur pseudo-aléatoire reproductible
    let t = (this.e.hasard = (this.e.hasard + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // --- Lectures ---------------------------------------------------------------
  get ville() { return C.villes[this.e.ville]; }
  get nb() { return this.e.etages.length; }
  get fini() { return this.nb >= C.etagesMax; }
  atelier(id) { const a = C.atelier.find((x) => x.id === id); return (this.e.atelier[id] || 0) * a.valeur; }
  momentDe(h) { const m = C.journee.moments; let r = m[0]; for (const x of m) if (h >= x.debut) r = x; return r.id; }
  debloque(t) { return this.nb >= TYPES[t].debloque; }
  facteurVille() { return this.ville.couts * C.tourDuMonde.couts ** this.e.tour; }

  bonusGlobal() {
    const e = this.e;
    let m = e.bonusVilles * (1 + this.atelier('gains')) * (1 + Object.keys(e.succes).length * C.succesBonus)
      * (1 + Object.keys(e.collection).length * C.rares.bonusCollection) * (1 + e.souvenirs.length * C.souvenirs.bonusParTour);
    if (this.ville.atout?.moment === this.moment) m *= this.ville.atout.multiplie;
    return m;
  }
  boost(sorte = 'gain') { return this.e.boosts.reduce((m, b) => (b.k === sorte ? m * b.m : m), 1); }

  voisinsDe(i) {
    const f = this.e.etages; let n = 0;
    if (f[i - 1] && AMIS.has(f[i].t + '-' + f[i - 1].t)) n++;
    if (f[i + 1] && AMIS.has(f[i].t + '-' + f[i + 1].t)) n++;
    return n;
  }
  gainEtage(i, niveau = this.e.etages[i].n) { // sans les bonus globaux
    const f = this.e.etages[i], t = TYPES[f.t], v = this.ville.atout;
    let g = VUE[i] * t.gain * niveau * multiPaliers(niveau) * (1 + f.p);
    if (f.r) g *= C.rares.multiplie;
    g *= 1 + this.voisinsDe(i) * C.voisinage.bonus;
    if (t.pointe === this.moment) g *= C.journee.bonusPointe;
    if (v?.types?.includes(t.id)) g *= v.multiplie;
    const m = this.e.managers[f.t];
    for (let k = 0; k < m; k++) g *= C.managers.grades[k].multiplie || 1;
    return g;
  }
  calculer() {
    const b = this.bonusGlobal() * this.boost();
    this.global = b; this.revenu = 0; this.revenuAuto = 0;
    const pannes = this.e.evt?.id === 'tempete' ? this.e.evt.pannes : null;
    this.revenus.length = this.nb;
    for (let i = 0; i < this.nb; i++) {
      let g = this.gainEtage(i) * b;
      if (pannes?.includes(i)) g *= 0.5;
      this.revenus[i] = g; this.revenu += g;
      if (this.e.managers[this.e.etages[i].t]) this.revenuAuto += g;
    }
    if (this.revenu > this.e.stats.revenuMax) this.e.stats.revenuMax = this.revenu;
  }
  get gainClic() {
    return (C.clic.base * this.e.bonusVilles + C.clic.partDuRevenu * this.revenu) * (1 + this.atelier('clic')) * this.boost('clic');
  }

  prixEtage(t, n = this.nb) {
    return Math.ceil(HAUTEUR[Math.min(n, C.etagesMax)] * TYPES[t].prix * this.facteurVille() * (1 - this.atelier('prix')));
  }
  prixNiveau(i, niveau = this.e.etages[i].n) {
    const f = this.e.etages[i], a = C.amelioration;
    return Math.ceil(HAUTEUR[i] * TYPES[f.t].prix * this.facteurVille() * a.ratio * a.croissance ** (niveau - 1));
  }
  // mode : 1, 10, 'palier' ou 'max' → { n, prix }
  devis(i, mode = 1) {
    const f = this.e.etages[i], max = C.amelioration.niveauMax;
    if (f.n >= max) return { n: 0, prix: 0 };
    let but = mode === 'palier' ? (prochainPalier(f.n)?.niveau ?? max) : mode === 'max' ? max : Math.min(max, f.n + mode);
    let prix = 0, n = 0;
    for (let k = f.n; k < but; k++) {
      const p = this.prixNiveau(i, k);
      if (mode === 'max' && n > 0 && prix + p > this.e.argent) break;
      prix += p; n++;
    }
    return { n, prix };
  }
  prixManager(t) {
    const g = this.e.managers[t]; if (g >= 3) return Infinity;
    return Math.ceil(HAUTEUR[TYPES[t].debloque] * TYPES[t].prix * this.facteurVille() * C.managers.grades[g].prix);
  }
  prixAtelier(a) { const n = this.e.atelier[a.id] || 0; return n >= a.max ? Infinity : Math.round(a.prix * a.hausse ** n); }

  // Meilleur étage à améliorer (celui qui se rembourse le plus vite).
  meilleur(budget = this.e.argent) {
    let best = -1, score = 0, bi = -1, bs = 0;
    for (let i = 0; i < this.nb; i++) {
      const f = this.e.etages[i]; if (f.n >= C.amelioration.niveauMax) continue;
      const g0 = this.revenus[i], prix = this.prixNiveau(i);
      const par = g0 / (f.n * multiPaliers(f.n));
      let s = (par * (f.n + 1) * multiPaliers(f.n + 1) - g0) / prix;
      const p = prochainPalier(f.n);
      if (p) {
        const r = C.amelioration.croissance, k = p.niveau - f.n;
        const total = prix * (r ** k - 1) / (r - 1);
        s = Math.max(s, (par * p.niveau * multiPaliers(p.niveau) - g0) / total);
      }
      if (s > bs) { bs = s; bi = i; }
      if (prix <= budget && s > score) { score = s; best = i; }
    }
    return { i: best >= 0 ? best : bi, score: best >= 0 ? score : bs, payable: best >= 0 };
  }
  // Type conseillé pour le prochain étage : le meilleur rapport gain / prix, voisinage compris.
  conseil() {
    let best = 0, s = -1; const n = this.nb, prec = this.e.etages[n - 1];
    for (let t = 0; t < TYPES.length; t++) {
      if (!this.debloque(t)) continue;
      let g = TYPES[t].gain; if (this.ville.atout?.types?.includes(TYPES[t].id)) g *= this.ville.atout.multiplie;
      if (prec && AMIS.has(prec.t + '-' + t)) g *= 1 + C.voisinage.bonus * 1.6;
      if (this.e.managers[t]) g *= 1.15;
      const v = g / TYPES[t].prix; if (v > s) { s = v; best = t; }
    }
    return best;
  }

  // --- Actions -------------------------------------------------------------------
  gagner(x) { this.e.argent += x; this.e.stats.gagne += x; }
  payer(x) { if (this.e.argent + 1e-9 < x) return false; this.e.argent = Math.max(0, this.e.argent - x); return true; }

  cliquer(i = -1) {
    let g = this.gainClic; this.e.stats.clics++;
    if (i >= 0 && i < this.nb) g += this.vider(i);
    this.gagner(g); return g;
  }
  vider(i) { const f = this.e.etages[i], c = f.c; f.c = 0; return c; }
  encaisser(i) { const c = this.vider(i); if (c > 0) this.gagner(c); return c; }
  toutEncaisser() { let s = 0; for (let i = 0; i < this.nb; i++) s += this.vider(i); this.gagner(s); return s; }
  get enCaisse() { let s = 0; for (const f of this.e.etages) s += f.c; return s; }

  construire(t) {
    if (this.fini || !TYPES[t] || !this.debloque(t) || !this.payer(this.prixEtage(t))) return null;
    return this.poser(t);
  }
  poser(t, silencieux) {
    const e = this.e, i = this.nb, avant = TYPES.filter((_, k) => this.debloque(k)).length;
    const f = { t, n: 1, r: 0, p: 0, s: (this.alea() * 1e6) | 0, c: 0 };
    if (!silencieux) f.r = this.tirerRare(t);
    e.etages.push(f); e.stats.construits++;
    const v = i > 0 ? nomVoisinage(f.t, e.etages[i - 1].t) : null;
    if (v) e.stats.voisins++;
    let nouveauRare = false;
    if (f.r) { nouveauRare = !e.collection[f.r]; e.collection[f.r] = (e.collection[f.r] || 0) + 1; }
    this.calculer();
    const apres = TYPES.filter((_, k) => this.debloque(k)).length;
    const r = { i, f, voisinage: v, rare: f.r ? RARE[f.r] : null, nouveauRare, deblocage: apres > avant ? apres - 1 : -1 };
    if (!silencieux) { this.dire('etage', r); this.verifier(); if (this.fini) this.dire('sommet'); }
    return r;
  }
  tirerRare(t) {
    const e = this.e, R = C.rares;
    if (e.stats.parfaits >= R.secretPoses && !e.collection.s_secret) return 's_secret';
    if (this.nb < 3) return 0;
    e.sansRare++;
    const oui = e.plans > 0 || e.sansRare >= R.garantie || this.alea() < R.chance + this.atelier('chance');
    if (!oui) return 0;
    if (e.plans > 0) e.plans--;
    e.sansRare = 0;
    const ville = RARES.find((r) => r.ville === e.ville);
    const duType = RARES.find((r) => r.type === TYPES[t].id);
    if (ville && ((this.alea() < R.partVille) || (e.collection[duType.id] && !e.collection[ville.id]))) return ville.id;
    return duType.id;
  }
  // Appelé quand le joueur touche l'écran au bon moment pendant la pose.
  poseParfaite(i) {
    const f = this.e.etages[i], e = this.e; if (!f || f.p) return 0;
    e.serie = Math.min(C.pose.serieMax + 1, e.serie + 1); e.stats.parfaits++; e.serieEnCours = (e.serieEnCours || 0) + 1;
    e.stats.serieMax = Math.max(e.stats.serieMax, e.serieEnCours);
    f.p = C.pose.bonus + C.pose.bonusSerie * (e.serie - 1);
    this.calculer(); this.dire('parfait', { i, bonus: f.p, serie: e.serieEnCours }); this.verifier(); return f.p;
  }
  poseRatee() { this.e.serie = 0; this.e.serieEnCours = 0; }
  fenetrePose() { return C.pose.fenetre + this.atelier('pose'); }

  ameliorer(i, mode = 1, silencieux = false) {
    const f = this.e.etages[i]; if (!f) return null;
    const d = this.devis(i, mode); if (!d.n || !this.payer(d.prix)) return null;
    const p0 = palierDe(f.n); f.n += d.n;
    const p1 = palierDe(f.n), s = this.e.stats;
    s.ameliorations += d.n; s.paliers += p1 - p0; s.niveauMax = Math.max(s.niveauMax, f.n);
    if (f.n >= 100 && p1 > p0) s.etagesNiv100++;
    this.calculer();
    const r = { i, n: d.n, niveau: f.n, palier: p1 > p0 ? p1 : 0, silencieux };
    this.dire('niveau', r); if (p1 > p0 || !silencieux) this.verifier();
    return r;
  }
  engager(t) {
    if (!this.e.etages.some((f) => f.t === t) || !this.payer(this.prixManager(t))) return null;
    const g = ++this.e.managers[t]; this.e.stats.managersTotal += g === 1 ? 1 : 0; this.e.stats.legendes += g === 3 ? 1 : 0;
    if (g === 1) for (let i = 0; i < this.nb; i++) if (this.e.etages[i].t === t) this.encaisser(i);
    this.calculer(); this.dire('manager', { t, grade: g }); this.verifier(); return g;
  }
  acheterAtelier(id) {
    const a = C.atelier.find((x) => x.id === id), p = this.prixAtelier(a);
    if (this.e.etoiles < p) return false;
    this.e.etoiles -= p; this.e.atelier[id] = (this.e.atelier[id] || 0) + 1; this.e.stats.atelier++;
    this.calculer(); this.verifier(); return true;
  }
  get rechargeAscenseur() { return C.ascenseur.recharge - this.atelier('ascenseur'); }
  lancerAscenseur() {
    if (this.e.ascenseur > 0 || this.nb < C.ascenseur.etagesMin) return null;
    this.e.ascenseur = this.rechargeAscenseur; this.e.stats.ascenseurs++;
    const parts = this.revenus.map((r) => r * C.ascenseur.secondesDeRevenu + 1);
    this.verifier(); return parts; // l'affichage appelle gagner() étage par étage
  }

  // --- Événements ------------------------------------------------------------------
  choisirEvt() {
    const l = C.evenements.liste.filter((x) => this.nb >= x.etagesMin && x.id !== this.e.dernierEvt);
    if (!l.length) return null;
    const fete = l.find((x) => x.id === 'fete'); if (fete && this.e.feteVue !== this.e.stats.villes + 1 && this.e.dernierEvt) return fete; // on découvre vite la fête de la ville
    let r = this.alea() * l.reduce((s, x) => s + x.poids, 0);
    return l.find((x) => (r -= x.poids) <= 0) || l[0];
  }
  lancerEvt(id) {
    const d = id ? C.evenements.liste.find((x) => x.id === id) : this.choisirEvt(); if (!d) return null;
    const v = { id: d.id, reste: d.duree, duree: d.duree, compte: 0 };
    if (d.id === 'vip') v.etage = Math.max(0, this.nb - 1 - Math.floor(this.alea() * Math.min(5, this.nb)));
    if (d.id === 'tempete') {
      const bas = Math.max(0, this.nb - 9), l = [];
      for (let i = bas; i < this.nb; i++) l.push(i);
      v.pannes = []; const n = Math.min(4, Math.max(3, Math.floor(l.length / 2)));
      for (let k = 0; k < n && l.length; k++) v.pannes.push(l.splice(Math.floor(this.alea() * l.length), 1)[0]);
      v.total = v.pannes.length;
    }
    if (d.id === 'fete') {
      this.e.feteVue = this.e.stats.villes + 1; v.fete = C.fetes[this.e.ville]; const h = Math.min(8, this.nb - 1);
      v.pts = Array.from({ length: d.touches }, (_, k) => ({ k, i: this.nb - 1 - Math.round((k * h) / (d.touches - 1)), a: (k % 2 ? 1 : -1) * (0.3 + this.alea() * 0.35) }));
    }
    if (d.id === 'touristes') this.e.boosts.push({ k: 'clic', m: d.multiplieClic, t: d.duree, d: d.duree, nom: 'Touristes' });
    this.e.evt = v; this.e.dernierEvt = d.id; this.calculer(); this.dire('evt', { ...v, def: v.fete ? { ...d, ...v.fete } : d }); return v;
  }
  finEvt(reussi, extra = {}) {
    const v = this.e.evt; if (!v) return; const d = C.evenements.liste.find((x) => x.id === v.id);
    this.e.evt = null; const [a, b] = C.evenements.intervalle; this.e.prochainEvt = a + this.alea() * (b - a);
    if (reussi) { this.e.stats.evenements++; if (v.id === 'touristes') this.e.stats.touristes++; }
    this.calculer(); this.dire('evtFin', { ...v, def: d, reussi, ...extra }); this.verifier();
  }
  attraper() { // VIP ou livraison en or
    const v = this.e.evt; if (!v || (v.id !== 'vip' && v.id !== 'or')) return null;
    const d = C.evenements.liste.find((x) => x.id === v.id);
    if (v.id === 'vip') {
      const gain = Math.max(50, this.revenu * d.secondes); this.gagner(gain); this.e.stats.vip++;
      const plan = this.alea() < d.chancePlan; if (plan) this.e.plans++;
      this.finEvt(true, { gain, plan }); return { gain, plan };
    }
    this.e.stats.or++; this.e.boosts.push({ k: 'gain', m: d.multiplie, t: d.dureeBonus, d: d.dureeBonus, nom: 'Livraison en or' });
    this.finEvt(true, { multiplie: d.multiplie }); return { multiplie: d.multiplie };
  }
  toucherFete(k) { // une des 5 choses à toucher de la fête locale
    const v = this.e.evt; if (v?.id !== 'fete' || !v.pts.some((p) => p.k === k)) return 0;
    const d = C.evenements.liste.find((x) => x.id === 'fete'); v.pts = v.pts.filter((p) => p.k !== k);
    const g = Math.max(20, this.revenu * d.secondes); this.gagner(g);
    if (!v.pts.length) { this.e.boosts.push({ k: 'gain', m: d.multiplie, t: d.dureeBonus, d: d.dureeBonus, nom: v.fete.nom }); this.finEvt(true, { multiplie: d.multiplie }); }
    return g;
  }
  // Décoration : genre 'c' (couleurs) ou 't' (toit). Achetée une fois, gardée pour toujours.
  decorer(genre, id) {
    const d = this.e.deco, x = (genre === 'c' ? C.decor.couleurs : C.decor.toits).find((y) => y.id === id), cle = genre + '_' + id;
    if (id !== 'ville' && !x) return false; if (d[genre] === id) return false;
    if (x && !d.ok[cle]) { if (this.e.etoiles < x.prix) return false; this.e.etoiles -= x.prix; d.ok[cle] = 1; }
    d[genre] = id; return true;
  }
  reparerEtage(i) {
    const v = this.e.evt; if (v?.id !== 'tempete' || !v.pannes.includes(i)) return 0;
    const d = C.evenements.liste.find((x) => x.id === 'tempete');
    v.pannes = v.pannes.filter((x) => x !== i); this.e.stats.reparations++;
    const g = Math.max(20, this.revenu * d.secondes); this.gagner(g); this.calculer();
    if (!v.pannes.length) {
      this.e.boosts.push({ k: 'gain', m: d.multiplie, t: d.dureeBonus, d: d.dureeBonus, nom: 'Après la tempête' });
      this.finEvt(true, { multiplie: d.multiplie });
    }
    return g;
  }

  // --- Missions, objectifs, succès ----------------------------------------------------
  stat(nom) {
    const e = this.e;
    if (nom === 'construitsTotal') return e.stats.construits;
    if (nom === 'collection') return Object.keys(e.collection).length;
    return e.stats[nom] || 0;
  }
  remplirMissions() {
    const M = C.missions, e = this.e;
    while (e.missions.length < M.actives) {
      const pris = e.missions.map((m) => m.m);
      const l = M.modeles.map((x, i) => i).filter((i) => !pris.includes(i) && i !== e.derniereMission && this.nb >= (M.modeles[i].etagesMin || 0)
        && !(M.modeles[i].stat === 'construits' && this.nb > C.etagesMax - 6));
      const libres = l.length ? l : M.modeles.map((x, i) => i).filter((i) => !pris.includes(i));
      const i = libres[Math.floor(this.alea() * libres.length)], x = M.modeles[i];
      const k = Math.min((x.cibles || x.secondes).length - 1, Math.floor(this.alea() * (1 + this.nb / 12)));
      const n = x.secondes ? Math.ceil(Math.max(100, this.revenu * x.secondes[k])) : x.cibles[k];
      e.missions.push({ m: i, n, d: this.stat(x.stat) });
    }
  }
  missionInfo(m) {
    const x = C.missions.modeles[m.m], fait = Math.min(m.n, Math.max(0, this.stat(x.stat) - m.d));
    return { texte: x.texte.replace('{n}', format(m.n)), fait, n: m.n, pret: fait >= m.n };
  }
  reclamerMission(k) {
    const m = this.e.missions[k]; if (!m || !this.missionInfo(m).pret) return null;
    const gain = Math.max(25, this.revenu * C.missions.secondesDeRevenu);
    this.gagner(gain); this.e.etoiles += C.missions.etoiles; this.e.derniereMission = m.m;
    this.e.missions.splice(k, 1); this.remplirMissions();
    this.dire('recompense', { gain, etoiles: C.missions.etoiles }); return { gain, etoiles: C.missions.etoiles };
  }
  objectif() {
    let o = C.objectifs[this.e.objectif];
    if (!o) { // après la liste : la prochaine dizaine
      if (this.fini) return { texte: 'Tour terminée : pars pour la ville suivante', fait: 1, n: 1, fini: true, pret: false };
      const n = this.e.objCible ||= Math.min(C.etagesMax, Math.floor(this.nb / 5) * 5 + 5);
      o = { texte: `Atteins ${n} étages (${this.ville.nom})`, but: { etages: n }, etoiles: 2 };
    }
    const b = o.but; let fait = 0, n = b.n ?? 1;
    if (b.stat) fait = this.stat(b.stat);
    else if (b.etages) { n = b.etages; fait = this.nb; }
    else if (b.niveau) { n = b.niveau; fait = Math.max(0, ...this.e.etages.map((f) => f.n)); }
    else if (b.type) fait = this.e.etages.filter((f) => f.t === INDEX[b.type]).length;
    else if (b.managers) { n = b.managers; fait = this.e.managers.filter((x) => x > 0).length; }
    return { ...o, fait: Math.min(fait, n), n, pret: fait >= n };
  }
  reclamerObjectif() {
    const o = this.objectif(); if (!o.pret) return null;
    this.e.objectif++; this.e.objCible = null;
    const gain = (o.pieces || 0) * this.e.bonusVilles + (o.etoiles ? this.revenu * 10 : 0);
    this.gagner(gain); this.e.etoiles += o.etoiles || 0;
    this.dire('recompense', { gain, etoiles: o.etoiles || 0 }); return { gain, etoiles: o.etoiles || 0 };
  }
  verifier() {
    const r = this.rivaux(), battus = r.filter((x) => !x.moi && x.etages < this.nb).length;
    if (this.nb > 2 && battus > this.e.battus) {
      const nom = r.filter((x) => !x.moi && x.etages < this.nb).sort((a, b) => b.etages - a.etages)[0].nom;
      this.e.battus = battus; this.e.etoiles += C.rivauxEtoiles; this.dire('rival', { nom, etoiles: C.rivauxEtoiles });
      this.e.stats.rivauxBattus = Math.max(this.e.stats.rivauxBattus, battus);
    }
    for (const s of C.succes) if (!this.e.succes[s.id] && this.stat(s.stat) >= s.n) {
      this.e.succes[s.id] = 1; this.e.etoiles += s.etoiles; this.calculer(); this.dire('succes', s);
    }
  }

  // --- Rivaux ordinateurs -----------------------------------------------------------------
  rivaux() {
    const t = this.e.tempsVille / 60;
    const l = C.rivaux.map((r, i) => ({ ...r, i, etages: Math.min(100, Math.floor(100 * Math.min(1, t / r.minutes) ** r.forme)) }));
    l.push({ nom: 'Ta tour', moi: true, etages: this.nb, couleur: '#ffc531' });
    return l.sort((a, b) => b.etages - a.etages || (b.moi ? 1 : 0) - (a.moi ? 1 : 0));
  }

  // --- Changer de ville -----------------------------------------------------------------------
  prochaineVille() { return C.villes[(this.e.ville + 1) % C.villes.length]; }
  partir() {
    if (!this.fini) return false;
    const e = this.e, v = this.ville;
    e.souvenirs.push({ g: e.graine, v: e.ville, t: e.etages.map((f) => f.t).join(','), min: Math.round(e.tempsVille / 60), d: { c: e.deco.c, t: e.deco.t } });
    if (e.souvenirs.length > 10) e.souvenirs.shift();
    e.bonusVilles *= v.bonus; e.stats.villes++;
    e.ville++; if (e.ville >= C.villes.length) { e.ville = 0; e.tour++; }
    Object.assign(e, {
      argent: 0, etages: [], managers: TYPES.map(() => 0), boosts: [], evt: null, prochainEvt: C.evenements.premier,
      tempsVille: 0, battus: 0, ascenseur: 0, serie: 0, serieEnCours: 0, heure: 0.03, objCible: null,
      graine: (this.alea() * 1e9) | 0, sansRare: 0, missions: [],
    });
    if (e.objectif < C.objectifs.length) e.objectif = C.objectifs.length;
    for (let k = 0; k < this.atelier('depart'); k++) this.poser(this.conseil(), true);
    if (C.premierEtageOffert) e.argent = this.prixEtage(this.conseil()); // on arrive avec de quoi poser le premier étage
    this.calculer(); this.remplirMissions(); this.verifier(); this.dire('ville'); return true;
  }

  // --- Le temps qui passe ------------------------------------------------------------------------
  avancer(dt) {
    const e = this.e; e.temps += dt; e.tempsVille += dt;
    e.heure = (e.heure + dt / C.journee.dureeSecondes) % 1;
    const m = this.momentDe(e.heure); let sale = false;
    if (m !== this.moment) { this.moment = m; sale = true; if (m === 'nuit') e.stats.nuits++; this.dire('moment', m); }
    if (e.boosts.length) {
      for (const b of e.boosts) b.t -= dt;
      if (e.boosts.some((b) => b.t <= 0)) { e.boosts = e.boosts.filter((b) => b.t > 0); sale = true; }
    }
    if (sale) this.calculer();
    if (this.nb) {
      this.gagner(this.revenuAuto * dt);
      if (this.revenuAuto < this.revenu) for (let i = 0; i < this.nb; i++) {
        const f = e.etages[i]; if (e.managers[f.t]) continue;
        f.c = Math.min(this.revenus[i] * C.caisse.capaciteSecondes, f.c + this.revenus[i] * dt);
      }
      if (e.ascenseur > 0) e.ascenseur = Math.max(0, e.ascenseur - dt);
      if (e.evt) { e.evt.reste -= dt; if (e.evt.reste <= 0) this.finEvt(e.evt.id === 'touristes' && e.evt.compte > 5); }
      else if ((e.prochainEvt -= dt) <= 0) { if (!this.lancerEvt()) e.prochainEvt = 20; }
    }
    this.tAuto = (this.tAuto || 0) + dt;
    if (this.tAuto > 0.5) { this.tAuto = 0; this.ameliorationAuto(); this.tVerif = (this.tVerif || 0) + 1; if (this.tVerif % 4 === 0) this.verifier(); }
  }
  ameliorationAuto() {
    const e = this.e;
    for (let t = 0; t < TYPES.length; t++) {
      if (e.managers[t] < 3 || !e.auto[t]) continue;
      let bi = -1, bp = Infinity;
      for (let i = 0; i < this.nb; i++) if (e.etages[i].t === t && e.etages[i].n < C.amelioration.niveauMax) {
        const p = this.prixNiveau(i); if (p < bp) { bp = p; bi = i; }
      }
      if (bi >= 0 && bp <= e.argent * C.managers.partAuto) this.ameliorer(bi, 1, true);
    }
  }

  // --- Gains hors ligne (8 heures maximum) ----------------------------------------------------------
  horsLigne(secondes) {
    const H = C.horsLigne; if (!(secondes >= H.minimumSecondes) || !this.revenuAuto) return null;
    const s = Math.min(secondes, H.heuresMax * 3600), part = Math.min(1, H.part + this.atelier('nuit'));
    const base = this.revenuAuto / this.boost(); // les bonus temporaires ne comptent pas
    const gain = base * s * part; this.e.tempsVille += s * 0.15;
    return { gain, secondes: s, plafond: secondes > s, part };
  }
}
