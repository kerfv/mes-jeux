// Les règles du jeu, sans aucun affichage : on peut faire jouer des milliers de parties d'un coup (voir outils/simuler.mjs).
import { graine, mix, borne, doux, choix } from './hasard.js';

export const REGLES = {
  vitesse: 16.5, // m/s de base (60 km/h : on est en descente !)
  elanBonus: 7.5, // ce que l'élan ajoute au maximum
  saut: 6.6, accel: 5.5, frein: 15, lateral: 7.6,
  allure: { crete: 1, porte: 1, rue: 1.02, courbe: 1, facade: 0.94, plongeon: 1.42, plafond: 1.05 },
  points: { grelot: 10, figure: 120, double: 150, frole: 40, propre: 25 },
  figures: { salto: ['Salto arrière', 0.86, 1.6], guidon: ['Tour de guidon', 0.5, 1], vrille: ['Vrille', 0.72, 1.3] },
};
const R = REGLES;
const DUR = { caillou: [0.55, 0.6], tronc: [2, 0.62], caisse: [0.62, 0.95], tonneau: [0.5, 1.05], etal: [1.5, 2.1], barriere: [1.15, 0.85], cheminee: [0.75, 1.5] };

export function peupler(route, monde, niveau) {
  const r = graine(monde.graine * 13 + 2), o = { grelots: [], obstacles: [], betes: [], passants: [], rampes: [], rivaux: [] }, fin = route.longueur - 26;
  const grelot = (s, x, h = 0.75) => o.grelots.push({ s, x, h, pris: 0 });
  const ligne = (s, n, dx = () => 0, h) => { for (let i = 0; i < n; i++) { const q = s + i * 3; if (q < fin && q < o.stop) grelot(q, route.centre(q) + dx(i / Math.max(1, n - 1)), h); } };
  const arc = (s, n, haut, x) => { for (let i = 0; i < n; i++) { const t = i / (n - 1); grelot(s + i * 2.7, x, 0.8 + 4 * haut * t * (1 - t)); } };
  let s = 46, avant = '';
  while (s < fin - 24) {
    const q = route.section(s), ville = q.type !== 'crete', x = route.centre(s), droit = q.type !== 'courbe', pas = mix(40, 29, niveau) + r() * 9; o.stop = s + pas - 4;
    const bord = q.s1 - s < 22 || s - q.s0 < 12; // rien de méchant à l'entrée d'un virage ou d'un tunnel
    let m = q.type === 'porte' || !droit || (bord && ville) ? 'ligne' : choix(r, ville ? ['obstacle', 'obstacle', 'rampe', 'passants', 'passants', 'chicane', 'ligne', 'mur'] : ['betes', 'betes', 'rampe', 'caillou', 'caillou', 'tronc', 'ligne', 'chicane', s < 200 ? 'ligne' : 'tronc']);
    if (m === avant && m !== 'ligne') m = 'ligne'; avant = m;
    if (m === 'ligne') { const a = (r() - 0.5) * 3.4, n = 5 + ((r() * 4) | 0); ligne(s, n, (t) => a * Math.sin(t * 6.28)); }
    else if (m === 'rampe') { const L = 5.2, z = s + 9; o.rampes.push({ s: z, x: route.centre(z), l: 1.25, long: L, haut: 1.25 }); ligne(s, 2); arc(z + L + 1.5, 6, 2.1, route.centre(z + L)); }
    else if (m === 'tronc' || m === 'mur') { const z = s + 13, c = route.centre(z); o.obstacles.push({ type: m === 'mur' ? 'barriere' : 'tronc', s: z, x: c + (r() - 0.5) * 0.8, tour: r() * 0.4 - 0.2 }); if (m === 'mur') o.obstacles.push({ type: 'caisse', s: z + 0.3, x: c + (r() > 0.5 ? 2.6 : -2.6), tour: r() }); arc(z - 6, 5, 1.05, c); }
    else if (m === 'caillou' || m === 'obstacle') { const n = 1 + (r() < 0.35 + niveau * 0.5 ? 1 : 0); for (let i = 0; i < n; i++) { const z = s + 8 + i * 14, c = route.centre(z), d = r() > 0.5 ? 1 : -1; o.obstacles.push({ type: ville ? choix(r, ['caisse', 'tonneau', 'etal', q.type === 'rue' || q.type === 'facade' || q.type === 'plafond' ? 'cheminee' : 'caisse']) : 'caillou', s: z, x: c + (r() - 0.5) * 0.9, tour: r() * 6.28 }); for (let k = 0; k < 4; k++) grelot(z - 4.5 + k * 3, borne(c + d * 2.1, -route.limite(z) + 0.8, route.limite(z) - 0.8)); } }
    else if (m === 'chicane') { const d = r() > 0.5 ? 1 : -1; for (let i = 0; i < 2; i++) { const z = s + 7 + i * 15, c = route.centre(z); o.obstacles.push({ type: ville ? choix(r, ['tonneau', 'caisse']) : 'caillou', s: z, x: c + (i ? -d : d) * 1.15, tour: r() * 6 }); } ligne(s + 4, 8, (t) => -d * 1.2 * Math.cos(t * 3.14)); }
    else if (m === 'betes') { const n = 3 + ((r() * 3) | 0), t = choix(r, monde.betes); for (let i = 0; i < n; i++) { const z = s + 7 + r() * 14; o.betes.push({ type: t, s: z, x: route.centre(z) + (i === 0 ? (r() - 0.5) * 0.6 : (r() - 0.5) * 9), cap: r() * 6.28, vs: 0, vx: 0, taille: 0.85 + r() * 0.3, peur: 0, ph: r() * 6 }); } ligne(s + 1, 3); }
    else if (m === 'passants') { const n = 2 + ((r() * 3) | 0); for (let i = 0; i < n; i++) { const z = s + 6 + r() * 16, d = r() > 0.5 ? 1 : -1; o.passants.push({ s: z, x: route.centre(z) + (r() - 0.5) * 5, cap: d > 0 ? 0 : Math.PI, vs: d * (0.7 + r() * 0.5), vx: 0, look: (r() * 5) | 0, peur: 0, ph: r() * 6 }); } ligne(s, 4, (t) => 1.4 * Math.sin(t * 3)); }
    s += pas;
  }
  // Des bêtes et des promeneurs dans le décor, loin du chemin
  for (let i = 0; i < 46; i++) { const z = 90 + r() * (route.LC - 140), d = r() > 0.5 ? 1 : -1, x = route.centre(z) + d * mix(6, 17, r()); if (route.foret(z) > 0.55 || [0.46, 0.7].some((u) => Math.abs(u * route.LC - z) < 9)) continue; for (let k = 0; k < 2 + r() * 3; k++) o.betes.push({ type: choix(r, monde.betes), s: z + (r() - 0.5) * 9, x: x + (r() - 0.5) * 6 + d * 1.5, cap: r() * 6.28, vs: 0, vx: 0, taille: 0.85 + r() * 0.3, peur: 0, ph: r() * 6, decor: 1 }); }
  for (let i = 0; i < 7; i++) { const z = 120 + r() * (route.LC - 200), d = r() > 0.5 ? 1 : -1, x = route.centre(z) + d * (3.4 + r() * 2); o.passants.push({ s: z, x, cap: 0, vs: 0.9, vx: 0, look: 5, peur: 0, ph: r() * 6, decor: 1 }, { s: z + 1.6, x: x + d * 0.8, cap: 0, vs: 0.9, vx: 0, look: 6, peur: 0, ph: r() * 6, decor: 1 }); }
  for (let z = route.LC + 90; z < fin; z += 9 + r() * 8) { const d = r() > 0.5 ? 1 : -1; if (route.section(z).type === 'porte') continue; o.passants.push({ s: z, x: d * (6.9 + r() * 1.7), cap: r() > 0.5 ? 0 : Math.PI, vs: r() > 0.35 ? (r() > 0.5 ? 0.9 : -0.9) : 0, vx: 0, look: (r() * 5) | 0, peur: 0, ph: r() * 6, decor: 1 }); }
  // Les autres cyclistes, à doubler
  const noms = ['Lulu', 'Marcel', 'Nina', 'Gus', 'Zoé', 'Momo']; for (let i = 0; i < 6; i++) { const z = 22 + (i * (route.longueur - 330)) / 5.5; o.rivaux.push({ s: z, x: route.centre(z), v: 0, ph: r() * 6, k: i, nom: noms[(i + monde.graine) % 6], double: false, cote: 0, lance: false, allure: 0.86 + r() * 0.06 }); }
  o.grelots.sort((a, b) => a.s - b.s); o.obstacles.sort((a, b) => a.s - b.s);
  o.grelots = o.grelots.filter((g) => g.s < fin && !o.obstacles.some((q) => Math.abs(q.s - g.s) < 1.4 && Math.abs(q.x - g.x) < DUR[q.type][0] + 0.45 && g.h < DUR[q.type][1] + 0.4));
  return o;
}

export class Partie {
  constructor(route, monde, niveau = 0) {
    this.route = route; this.monde = monde; this.o = peupler(route, monde, niveau); this.evts = [];
    Object.assign(this, { s: 6, x: route.centre(6), h: 0, v: 9, vx: 0, vh: 0, air: false, tAir: 0, elan: 0.15, score: 0, grelots: 0, doubles: 0, chutes: 0, figures: 0, meilleure: 0, serie: 0, t: 0, etat: 'roule', tEtat: 0, garde: 0, figure: null, penche: 0, secousse: 0, sonne: 0, fini: false, ivol: 0, hSol: 0, vSol: 0 });
    this.h = this.hSol = route.sol(6, this.x);
  }
  get mult() { return 1 + Math.floor(this.elan * 4 + 0.001); }
  dit(t, d = {}) { this.evts.push({ t, ...d }); }
  marque(n) { this.score += Math.round(n * this.mult); }
  pousse(e) { const a = this.mult; this.elan = borne(this.elan + e, 0, 1); if (this.mult > a) this.dit('mult', { n: this.mult }); }
  sol(s, x) { // le sol, tremplins compris
    let h = this.route.sol(s, x); this.surRampe = null;
    for (const q of this.o.rampes) { const d = s - q.s; if (d >= 0 && d <= q.long && Math.abs(x - q.x) < q.l + 0.2) { const t = d / q.long; h = Math.max(h, this.route.sol(q.s, q.x) + q.haut * t * (0.35 + 0.65 * t)); this.surRampe = q; } }
    return h;
  }
  pas(dt, c) { while (dt > 0) { const d = Math.min(dt, 1 / 90); this.etape(d, c); c.saut = c.sonne = c.vrille = false; dt -= d; } }
  etape(dt, c) {
    const { route, monde } = this; if (this.fini) return; this.t += dt; this.garde = Math.max(0, this.garde - dt); this.sonne = Math.max(0, this.sonne - dt); this.secousse *= Math.exp(-dt * 5);
    this.vivants(dt);
    if (this.etat === 'chute') { this.tEtat += dt; this.v = Math.max(0, this.v - 22 * dt); this.s += this.v * dt; if (this.tEtat > 1.45) { this.etat = 'roule'; this.garde = 2.2; this.x = route.centre(this.s); this.h = this.hSol = this.sol(this.s, this.x); this.v = 7; this.vx = this.vh = 0; this.air = false; this.dit('repart'); } return; }
    const sec = route.section(this.s), ville = sec.type !== 'crete', d = Math.abs(this.x - route.centre(this.s));
    // --- vitesse ---
    const herbe = ville || this.air ? 0 : doux(1.3, 3, d); let but = (R.vitesse + R.elanBonus * this.elan) * R.allure[sec.type] * (1 - 0.36 * herbe) * (monde.gravite < 10 ? 0.92 : 1);
    if (c.frein) but *= 0.42; this.v += borne(but - this.v, -(c.frein ? R.frein : 9) * dt, R.accel * dt); this.herbe = herbe;
    this.elan = Math.max(0, this.elan - dt * (0.018 + 0.05 * herbe));
    // --- direction ---
    const accroche = (this.air ? 2.2 : 7.5) * (monde.glisse || 1); this.vx += (c.dir * R.lateral * (0.75 + this.v / 60) - this.vx) * Math.min(1, accroche * dt); this.penche += (c.dir * 0.85 + this.vx * 0.03 - this.penche) * Math.min(1, 9 * dt);
    this.s += this.v * dt; this.x += this.vx * dt; const lim = route.limite(this.s);
    if (Math.abs(this.x) > lim) { const e = Math.sign(this.x); if (ville || this.s > route.LC - 40) { this.x = e * lim; if (this.vx * e > 1.5) { this.secousse = Math.min(1, this.secousse + 0.5); this.v *= 0.93; this.pousse(-0.08); this.dit('racle'); } this.vx = -e * 1.6; } else { this.x -= (Math.abs(this.x) - lim) * e * Math.min(1, 5 * dt); this.vx *= Math.exp(-6 * dt); this.v *= Math.exp(-0.9 * dt); } }
    // --- hauteur, sauts et tremplins ---
    const sol = this.sol(this.s, this.x), vs = (sol - this.hSol) / dt; this.hSol = sol;
    if (!this.air) {
      const decolle = this.vSol > 2.2 && vs < this.vSol - 3; // le tremplin s'arrête : on s'envole
      if (decolle || c.saut) { this.air = true; this.tAir = 0; this.vh = (decolle ? Math.min(this.vSol, 7) * 0.8 + 3.4 : Math.max(0, borne(this.vSol, 0, 3))) + (c.saut ? R.saut * (decolle ? 0.35 : 1) : 0) * (monde.gravite < 10 ? 0.8 : 1); this.dit('saut', { fort: decolle }); c.saut = false; this.vSol = 0; } else { this.h = sol; this.vSol = mix(this.vSol, borne(vs, -8, 9), 0.4); }
    } else {
      this.tAir += dt; this.vh -= monde.gravite * dt; this.h += this.vh * dt;
      if (!this.figure) { if (c.saut) this.lance('salto'); else if (c.sonne) this.lance('guidon'); else if (c.vrille) this.lance('vrille'); }
      if (this.figure) { const f = this.figure; f.t += dt / f.duree; if (f.t >= 1) { this.figure = null; this.figures++; this.serie++; const pts = R.points.figure * f.val * this.serie; this.marque(pts); this.pousse(0.2); this.meilleure = Math.max(this.meilleure, Math.round(pts * this.mult)); this.dit('figure', { nom: f.nom, serie: this.serie, pts: Math.round(pts * this.mult) }); } }
      if (this.h <= sol) { const choc = -this.vh, rate = this.figure && this.figure.t < 0.82; this.h = sol; this.air = false; this.vSol = 0; this.secousse = Math.min(1, choc / 14); this.dit('pose', { choc, rate }); if (rate) { this.pousse(-0.25); this.v *= 0.75; } else if (this.tAir > 0.95) { this.marque(R.points.propre); this.pousse(0.05); } this.figure = null; this.serie = 0; }
    }
    if (c.sonne) { this.sonne = 0.5; this.dit('sonnette'); for (const b of [...this.o.betes, ...this.o.passants]) { const e = b.s - this.s; if (e > -2 && e < 42 && Math.abs(b.x - this.x) < 7) this.fuit(b); } for (const q of this.o.rivaux) { const e = q.s - this.s; if (e > 0 && e < 22) { q.cote = q.x > this.x ? 1.9 : -1.9; q.tCote = 2.2; } } }
    this.touche();
    if (this.s >= route.longueur) { this.fini = true; this.dit('fini'); }
  }
  lance(k) { const [nom, duree, val] = R.figures[k]; this.figure = { k, nom, duree: duree * (this.monde.gravite < 10 ? 1.25 : 1), val, t: 0 }; this.dit('lance', { k }); }
  fuit(b) { if (b.peur > 0.2) return; b.peur = 1.6; b.sens = b.x === this.x ? (Math.random() > 0.5 ? 1 : -1) : Math.sign(b.x - this.route.centre(b.s)) || 1; }
  tombe(q) { if (this.garde > 0) return; this.etat = 'chute'; this.tEtat = 0; this.chutes++; this.elan *= 0.35; this.figure = null; this.serie = 0; this.dit('chute', { sur: q }); }
  touche() {
    const { s, x, h, v } = this, base = this.route.sol(s, x), o = this.o;
    for (const g of o.grelots) { if (g.pris || Math.abs(g.s - s) > 1.2) continue; if (Math.abs(g.x - x) < 1.05 && Math.abs(g.h - 0.4 - (h - base)) < 1.35) { g.pris = this.t; this.grelots++; this.suite = this.t - (this.tG || -9) < 0.6 ? (this.suite || 0) + 1 : 0; this.tG = this.t; this.marque(R.points.grelot); this.pousse(0.022); this.dit('grelot', { suite: this.suite }); } }
    for (const q of o.obstacles) { const e = q.s - s; if (q.vu || Math.abs(e) > 1.4) continue; const [l, ht] = DUR[q.type], dx = Math.abs(q.x - x) - l; if (Math.abs(e) < 0.55 && dx < 0.24 && h - base < ht * 0.86) { q.vu = true; this.tombe(q.type); return; } if (e < -0.7) { q.vu = true; if (dx < 0.85 && this.garde <= 0) { this.marque(R.points.frole); this.pousse(0.07); this.dit('frole', { dessus: dx < 0.24 }); } } }
    for (const b of o.betes) { const e = b.s - s; if (Math.abs(e) > 1 || b.touche) continue; if (Math.abs(b.x - x) < 0.72 && h - base < 0.9) { b.touche = true; this.fuit(b); this.v = v * 0.5; this.vx = (x > b.x ? 1 : -1) * 3; this.secousse = 0.8; this.pousse(-0.22); this.dit('bete', { type: b.type }); } }
    for (const b of o.passants) { const e = b.s - s; if (e > 0 && e < 5 && Math.abs(b.x - x) < 0.95 && b.peur < 0.1 && h - base < 1.6) { b.peur = 1.2; b.sens = b.x > x ? 1 : -1; b.saute = 1; if (e < 4.4) { this.v *= 0.82; this.pousse(-0.1); this.dit('passant'); } } }
    for (const q of o.rivaux) { const e = q.s - s; if (!q.double && e < -1.2) { q.double = true; this.doubles++; this.marque(R.points.double); this.pousse(0.16); this.dit('double', { nom: q.nom }); } if (e > 0 && e < 1.9 && Math.abs(q.x - x) < 0.62 && h - base < 1.2) { this.v = Math.min(this.v, q.v * 0.86); if (this.t - (this.tR || -9) > 1.2) { this.tR = this.t; this.secousse = 0.5; this.pousse(-0.06); this.dit('colle', { nom: q.nom }); } } }
  }
  vivants(dt) {
    const { route, s } = this;
    for (const b of this.o.betes) { const e = b.s - s; if (e < -20 || e > 130) continue; b.ph += dt * (b.peur > 0 ? 11 : b.marche ? 5 : 1.2); if (!b.decor && b.peur <= 0 && e > 0 && e < 5.5 && Math.abs(b.x - this.x) < 1.6 && this.v > 5 && Math.random() < dt * 1.5) this.fuit(b);
      if (b.peur > 0) { b.peur -= dt; const lim = route.limite(b.s) + 2; if (Math.abs(b.x) < lim || Math.sign(b.x) !== b.sens) b.x += b.sens * 4.6 * dt; b.s += 1.6 * dt; tourne(b, b.sens > 0 ? -Math.PI / 2 - 0.35 + Math.PI : Math.PI / 2 + 0.35 - Math.PI, dt * 9); b.marche = 1; }
      else { b.tm = (b.tm || 0) - dt; if (b.tm < 0) { b.tm = 1.5 + Math.random() * 3; b.marche = Math.random() > 0.62 ? 1 : 0; b.but = b.cap + (Math.random() - 0.5) * 2; } if (b.marche) { tourne(b, b.but, dt); b.s += Math.cos(b.cap) * 0.5 * dt; b.x += Math.sin(b.cap) * 0.5 * dt; } } }
    for (const b of this.o.passants) { const e = b.s - s; if (e < -20 || e > 130) continue; b.ph += dt * (b.peur > 0 ? 12 : Math.abs(b.vs) * 6.5); if (b.peur > 0) { b.peur -= dt; const lim = route.section(b.s).type === 'crete' ? 7 : 8.4; if (Math.abs(b.x) < lim || Math.sign(b.x) !== b.sens) b.x += b.sens * 4.2 * dt; tourne(b, b.sens > 0 ? Math.PI / 2 : -Math.PI / 2, dt * 10); } else { b.s += b.vs * dt; tourne(b, b.vs >= 0 ? 0 : Math.PI, dt * 4); } b.saute = Math.max(0, (b.saute || 0) - dt * 2); }
    for (const q of this.o.rivaux) { const e = q.s - s; if (e < -30) continue; if (!q.lance && e < 46) q.lance = true; const but = !q.lance ? 0 : q.double ? Math.max(9, this.v * 0.8) : e < 26 ? Math.max(8, Math.min(16.5, 14.2 * q.allure + this.v * 0.02)) : 15.2 * q.allure; q.v += borne(but - q.v, -8 * dt, 9 * dt); q.s += q.v * dt; q.ph += q.v * dt * 0.42; q.tCote = Math.max(0, (q.tCote || 0) - dt); if (q.tCote <= 0) q.cote = q.double ? 0 : 0; let bx = route.centre(q.s + 3) + q.cote + 0.35 * Math.sin(q.ph * 0.23 + q.k); for (const z of this.o.obstacles) { const g = z.s - q.s; if (g > -1.5 && g < 15 && Math.abs(z.x - bx) < DUR[z.type][0] + 0.7) bx = z.x + (bx > z.x || (bx === z.x && q.k % 2) ? 1 : -1) * (DUR[z.type][0] + 0.9); } bx = borne(bx, -route.limite(q.s) + 0.5, route.limite(q.s) - 0.5); const vx = borne((bx - q.x) * 3, -4.5, 4.5); q.x += vx * dt; q.incl = mix(q.incl || 0, vx * 0.09, Math.min(1, dt * 6)); }
  }
}
const tourne = (b, but, k) => { let d = but - b.cap; while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; b.cap += borne(d, -k * 1.4, k * 1.4); };

// Un pilote automatique : il sert à l'écran d'accueil et aux tests.
export function pilote(p, c, adresse = 1) {
  const { route, o } = p, reg = 0.45 * p.v; let but = route.centre(p.s + reg * 0.8), saut = false, sonne = false;
  const g = o.grelots.find((q) => !q.pris && q.s > p.s + 2 && q.s < p.s + 16); if (g && adresse > 0.5) but = g.x;
  for (const q of o.obstacles) { const e = q.s - p.s; if (q.vu || e < 0 || e > 20) continue; const [l, ht] = DUR[q.type]; if (Math.abs(q.x - but) < l + 0.6 || Math.abs(q.x - p.x) < l + 0.5) { if (ht < 0.9) { if (e < p.v * 0.3 && Math.abs(q.x - p.x) < l + 0.4) saut = true; } else { const a = but >= q.x ? 1 : -1; but = q.x + a * (l + 0.75); if (Math.abs(but) > route.limite(q.s) - 0.3) but = q.x - a * (l + 0.75); } } }
  for (const b of [...o.betes, ...o.passants]) { const e = b.s - p.s; if (e > 4 && e < 24 && Math.abs(b.x - p.x) < 1.8 && b.peur <= 0 && p.sonne <= 0) sonne = true; }
  for (const q of o.rivaux) { const e = q.s - p.s; if (e > 0 && e < 9 && Math.abs(q.x - but) < 1.1) { but = q.x + (q.x > 0 ? -1.4 : 1.4); if (p.sonne <= 0 && e < 7) sonne = true; } }
  c.dir = borne((but - p.x) * 0.75 - p.vx * 0.09, -1, 1) * adresse; if (saut && !p.air) c.saut = true; if (sonne && !p.air) c.sonne = true; if (p.air && !p.figure && p.vh > 3.6 && p.tAir > 0.05 && adresse > 0.8) c.saut = true; c.frein = false;
  return c;
}
export { DUR };
