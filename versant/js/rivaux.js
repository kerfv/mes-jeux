// Adversaires : cinq rivaux qui suivent la piste, et le fantome de la meilleure descente.
import { T, altitude, clamp, lerp, ss, damp, rng } from './noyau.js';
import { Skieur, PRISES } from './skieur.js';
import { PISTES, trace, lisse, projete } from './decors.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0), G = 9.81;
export const NOMS = [['Léa', '#ffb21e', 2], ['Marcus', '#1f8fe0', 1], ['Yuki', '#ff4fa3', 7], ['Nils', '#22b573', 8], ['Inès', '#8a4be0', 3]]; // nom, couleur sur la carte, tenue
// force des rivaux : freinage de l'air, du plus rapide au plus lent, selon la derniere medaille obtenue
const FORCE = [[.0043, .0049, .0056, .0063, .0072], [.0037, .0042, .0048, .0055, .0063], [.0032, .0037, .0042, .0048, .0055], [.0027, .0031, .0036, .0042, .0049]];

class Coureur {
  constructor(sk) { this.sk = sk; this.p = V(); this.o = {}; this.q = new T.Quaternion(); this.n = V(0, 1, 0); }
  // pose commune aux rivaux et au fantome
  placer(dt, vit, phi, air, extra = {}) { const s = this.sk.s; s.t += dt; s.sp = vit; s.phi = damp(s.phi, phi, 9, dt); s.st = clamp(-s.phi * 1.1, -1, 1); s.air = damp(s.air, air ? 1 : 0, air ? 6 : 10, dt); s.tuck = damp(s.tuck, extra.tuck || 0, 4, dt); s.br = damp(s.br, extra.br || 0, 6, dt); s.yaw = -Math.sign(s.phi || 1) * s.br * 1.1; s.c = damp(s.c, .27 + Math.abs(s.phi) * .22 + s.tuck * .32 + (extra.ch || 0) * .4, 9, dt); s.gt = extra.gt || s.gt; s.g = damp(s.g, extra.gt ? 1 : 0, 9, dt); s.fete = damp(s.fete || 0, extra.fete ? 1 : 0, 4, dt); this.sk.pose(dt || .016); this.sk.synchro(); }
  montre(v) { this.sk.root.visible = v; for (const [o, s] of this.sk.pieces) if (o.visible) s.userData.on = v; }
}

class Rival extends Coureur {
  constructor(i, sk) { super(sk); this.i = i; [this.nom, this.col] = NOMS[i]; sk.tenue(NOMS[i][2]); if (i % 3 === 1) sk.materiel('snow'); this.r = rng(91 + i * 7); }
  depart(k, lat, kd) { this.k = k; this.s = 2; this.lat = lat; this.vl = 0; this.v = 0; this.kd = kd; this.y = null; this.vy = 0; this.air = false; this.but = lat; this.tb = 1 + this.i * .3; this.fini = 0; this.rot = 0; this.fig = 0; this.t = 0; this.phi = 0; this.cap = 0; this.heurt = 0; this.al = 0; Object.assign(this.sk.s, { fete: 0, g: 0, phi: 0, st: 0, tuck: 0, br: 0, air: 0 }); this.bouge(0); }
  // js : avancee du joueur, sert a garder la course serree sans la truquer d'un coup
  pas(dt, js, vj) {
    const L = trace(this.k).fin, k = this.k; this.t += dt; const a = lisse(k, this.s, 0, this.o), h0 = altitude(a.x - a.dx * 8, a.z - a.dz * 8), h1 = altitude(a.x + a.dx * 14, a.z + a.dz * 14), pente = clamp((h0 - h1) / 22, -.2, .9), n = 1 / Math.sqrt(1 + pente * pente);
    const c0 = lisse(k, this.s + 10).yaw, c1 = lisse(k, this.s + 46).yaw; let vir = c1 - c0; vir = Math.atan2(Math.sin(vir), Math.cos(vir)) / 36; const ecart = this.s - js, el = ecart > 25 ? 1 + .55 * ss(25, 170, ecart) + .5 * ss(140, 320, ecart) : ecart < -25 ? 1 - .36 * ss(25, 190, -ecart) : 1;
    let ac = G * pente * n - .03 * G * n - this.kd * el * this.v * this.v; if (this.v < 7) ac += 3.2; if (ecart < -55 && this.v < vj * 1.05) ac += 3.4 * ss(55, 170, -ecart); // hors de vue, un retardataire revient : la moindre chute se paie
    const vmax = Math.sqrt(10.5 / Math.max(Math.abs(vir), .002)); if (this.v > vmax) ac -= (this.v - vmax) * 1.4; if (this.fini) ac = this.v > .5 ? -5.5 : -this.v / Math.max(dt, .001);
    if (this.air && this.ta > .4) ac = Math.max(-.3, ac * .4); this.v = Math.max(0, this.v + ac * dt); this.s += this.v * dt;
    // choix de ligne : large ondulation, corde dans les virages, tremplins de temps en temps
    if ((this.tb -= dt) < 0) { this.tb = 1.6 + this.r() * 2.6; const e = Math.min(PISTES[k].ec, 9); this.but = clamp((this.r() - .5) * 1.9 * e - Math.sign(vir) * Math.min(1, Math.abs(vir) * 60) * e * .5, -e * 1.05, e * 1.05); if (this.s < 60) this.but = this.lat * 1.6; }
    if (this.fini) this.but = (this.i - 2) * 4.2; const al = this.air ? 0 : clamp((this.but - this.lat) * .5 - this.vl * 1.25, -5, 5) * clamp(this.v / 9); this.vl = clamp(this.vl + (al + this.heurt) * dt, -7, 7); this.heurt = damp(this.heurt, 0, 7, dt); this.lat += this.vl * dt; this.al = damp(this.al || 0, al - this.v * this.v * vir, 6, dt); if (!this.fini && this.s >= L) this.fini = this.t; this.bouge(dt);
  }
  bouge(dt) {
    const o = lisse(this.k, Math.min(this.s, trace(this.k).fin + 60), this.lat, this.o), p = this.p; p.x = o.x; p.z = o.z; const g = this.sol(p.x, p.z); if (this.y === null) { this.y = g; this.gy = g; }
    if (dt) { if (this.air) { this.vy -= G * dt; this.y += this.vy * dt; this.ta += dt; if (this.y <= g) { this.y = g; this.air = false; this.vy = clamp((g - this.gy) / dt, -30, 14); this.rot = 0; this.fig = 0; } } else { const vs = (g - this.gy) / dt, yb = this.y + (this.vy - G * dt) * dt; if (yb > g && this.v > 7 && (this.vy - vs > 2.6 || yb > g + .4) && this.envol(yb)) { this.air = true; this.ta = 0; this.y = yb; } else { this.vy = lerp(this.vy, clamp(vs, -30, 14), .5); this.y = g; } } this.gy = g; } p.y = this.y;
    const e = 1.1, nx = this.sol(p.x - e, p.z) - this.sol(p.x + e, p.z), nz = this.sol(p.x, p.z - e) - this.sol(p.x, p.z + e); this.n.lerp(this.air ? UP : V(nx, 2 * e, nz).normalize(), this.air ? .02 : .35).normalize(); this.cap = o.yaw - Math.atan2(this.vl, Math.max(this.v, 3));
  }
  envol(y) { // prevoit la duree du vol ; sur une simple bosse, les skis restent au sol
    let u = 0, vy = this.vy, t = 0; for (let i = 0; i < 24; i++) { t += .1; u += this.v * .1; vy -= G * .1; y += vy * .1; const q = lisse(this.k, this.s + u, this.lat); if (y < altitude(q.x, q.z)) break; } if (t < .35) return false; this.dur = t; const r = this.r(); this.fig = t < .85 ? 0 : r < .34 ? 1 : r < .58 ? 2 : r < .74 ? 3 : 0; this.sg = this.r() < .5 ? -1 : 1; const P = PRISES[this.sk.type]; this.prise = t > .7 && this.r() < .6 ? P[Math.floor(this.r() * P.length)] : null; return true; }
  dessine(dt, cam) { // seuls les rivaux proches sont poses et affiches
    const d = Math.hypot(this.p.x - cam.x, this.p.z - cam.z), v = d < 330; this.montre(v); if (!v) return; const f = V(-Math.sin(this.cap), 0, -Math.cos(this.cap)); f.addScaledVector(this.n, -f.dot(this.n)).normalize(); const r = V().crossVectors(f, this.n).normalize(); this.q.setFromRotationMatrix(new T.Matrix4().makeBasis(r, this.n, f.negate())); const k = this.air ? ss(.06, .94, clamp(this.ta / Math.max(.3, this.dur - .05))) : 0, pi = V(0, this.fig ? .85 * Math.sin(Math.PI * clamp(this.ta / this.dur)) : 0, 0);
    if (this.fig === 1) this.q.multiply(new T.Quaternion().setFromAxisAngle(UP, this.sg * 6.2832 * k)); else if (this.fig === 2) this.q.multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), 6.2832 * k)); else if (this.fig === 3 && this.dur > 1.5) this.q.multiply(new T.Quaternion().setFromAxisAngle(UP, this.sg * 12.566 * k));
    const R = this.sk.root; R.quaternion.copy(this.q); R.position.copy(this.p).add(pi).sub(pi.clone().applyQuaternion(this.q)); if (!this.air) R.position.y += .045; const lib = this.air && this.ta > .2 && this.ta < this.dur - .28; this.placer(dt, this.v, this.air ? 0 : clamp(this.al * .085, -.85, .85), this.air, { tuck: !this.air && Math.abs(this.al) < 1.6 && this.v > 15 ? .85 : 0, gt: lib ? this.prise : null, fete: this.fini && this.v < 4, br: this.fini && this.v > 1 ? 1 : 0 });
  }
}

export class Course {
  constructor(sol, gros) { this.R = NOMS.map((_, i) => new Rival(i, new Skieur({ gros }))); for (const r of this.R) r.sol = sol; this.group = new T.Group(); this.sh = new T.Group(); for (const r of this.R) { this.group.add(r.sk.root); this.sh.add(r.sk.sh); } this.actif = false; this.cacher(); }
  cacher() { this.actif = false; for (const r of this.R) r.montre(false); this.group.visible = false; }
  // grille : le joueur occupe la quatrieme place
  depart(k, niveau) { const F = FORCE[clamp(niveau, 0, 3)], places = [-5, -3, -1, 3, 5]; this.actif = true; this.group.visible = true; const ordre = [0, 1, 2, 3, 4].map(i => [i, ((i * 7 + k.length * 3 + niveau * 5) % 11)]).sort((a, b) => a[1] - b[1]).map(a => a[0]); this.R.forEach((r, i) => { r.depart(k, places[i] * .92, F[ordre[i]]); }); this.go = false; }
  partez() { this.go = true; this.R.forEach((r, i) => { r.v = 7.6 + (i * 3 % 5) * .32; }); }
  // renvoie le contact eventuel avec le joueur : { dx, dz } a appliquer
  pas(dt, js, ph) { if (!this.actif || !this.go) return null; let c = null; this.aspi = 0; const p = ph.p, vj = ph.v.length(); for (const r of this.R) { r.pas(dt, js, vj); const dx = p.x - r.p.x, dz = p.z - r.p.z, d = Math.hypot(dx, dz), dy = Math.abs(p.y - r.p.y); if (d < 1.15 && dy < 1.7 && !ph.fini) { const m = d || .01, o = r.o, l = (-dx * o.dz + dz * o.dx) / m; r.heurt += -Math.sign(l || 1) * 16; c = { x: dx / m, z: dz / m, f: 1.15 - d, r }; } const o = r.o, u = -(dx * o.dx + dz * o.dz), w = Math.abs(-dx * o.dz + dz * o.dx); if (u > 2.4 && u < 17 && w < 1.7 && dy < 2.5 && vj > 12) this.aspi = Math.max(this.aspi, 1 - u / 19); } // aspiration derriere un rival
    for (let i = 0; i < 5; i++) for (let j = 0; j < i; j++) { const a = this.R[i], b = this.R[j], ds = a.s - b.s, dl = a.lat - b.lat; if (Math.abs(ds) < 2.2 && Math.abs(dl) < 1.3) { const f = Math.sign(dl || i - j) * 9 * dt; a.vl += f; b.vl -= f; } } return c; }
  dessine(dt, cam) { if (this.actif) for (const r of this.R) r.dessine(dt, cam); }
  rang(js, fini) { let n = 1; for (const r of this.R) if (r.fini ? !fini || r.fini < fini : r.s > js) n++; return n; }
  // classement complet : les rivaux encore en piste recoivent un temps estime
  resultats(tj, js) { const L = trace(this.R[0].k).fin; return [...this.R.map(r => ({ nom: r.nom, col: r.col, t: r.fini || tj + Math.max(.4, (L - r.s) / Math.max(12, r.s / Math.max(1, r.t))) })), { nom: 'Vous', moi: true, t: tj }].sort((a, b) => a.t - b.t); }
}

// ---------- fantome : la meilleure descente, rejouee en transparence ----------
const HZ = 6, OCT = 13; // releves par seconde, octets par releve
export class Fantome extends Coureur {
  constructor(sol, gros) { super(new Skieur({ gros, fantome: true })); this.sol = sol; this.rec = null; this.lu = null; this.montre(false); this.q2 = new T.Quaternion(); }
  enregistre() { this.rec = []; this.tr = 0; }
  releve(dt, ph, sk) { if (!this.rec) return; this.tr -= dt; if (this.tr > 0 || this.rec.length > HZ * 900 * OCT) return; this.tr += 1 / HZ; const o = this.rec, w = v => { v = Math.round(clamp(v, 0, 65535)); o.push(v & 255, v >> 8); }, R = sk.root; w((ph.p.x + 4096) * 8); w((ph.p.y - 1000) * 16); w((ph.p.z + 4096) * 8); for (const c of [R.quaternion.x, R.quaternion.y, R.quaternion.z, R.quaternion.w]) o.push(Math.round(c * 127) + 128); o.push(Math.round(clamp(ph.phi, -1, 1) * 127) + 128, ph.etat === 'air' ? 1 : ph.etat === 'chute' ? 2 : 0, Math.round(clamp(sk.s.c) * 255)); }
  texte() { let s = ''; const a = Uint8Array.from(this.rec); for (let i = 0; i < a.length; i += 8190) s += String.fromCharCode(...a.subarray(i, i + 8190)); return btoa(s); }
  charge(txt) { this.lu = null; this.x = null; if (!txt) return; try { const b = atob(txt), n = Math.floor(b.length / OCT); if (n < 8) return; const A = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) A[i] = b.charCodeAt(i); this.lu = { A, n }; } catch {} }
  lit(i, o) { const { A, n } = this.lu, q = clamp(i, 0, n - 1) * OCT, w = k => A[q + k] | A[q + k + 1] << 8; o.x = w(0) / 8 - 4096; o.y = w(2) / 16 + 1000; o.z = w(4) / 8 - 4096; o.q = [6, 7, 8, 9].map(k => (A[q + k] - 128) / 127); o.phi = (A[q + 10] - 128) / 127; o.e = A[q + 11]; o.c = A[q + 12] / 255; return o; }
  // abscisse du fantome a l'instant t, pour l'ecart affiche
  prepare(k) { if (!this.lu) return; const S = this.S = new Float32Array(this.lu.n); let i = -1; const o = {}, r = {}; for (let j = 0; j < this.lu.n; j++) { this.lit(j, o); projete(k, o.x, o.z, i, r); i = r.i; S[j] = Math.max(r.s, j ? S[j - 1] : 0); } this.ip = 0; }
  ecart(s, t) { if (!this.lu || !this.S) return null; const S = this.S; let i = this.ip; while (i < S.length - 1 && S[i] < s) i++; while (i > 0 && S[i - 1] >= s) i--; this.ip = i; if (i >= S.length - 1 && S[i] < s) return null; const a = i ? S[i - 1] : 0, u = i ? (s - a) / Math.max(.01, S[i] - a) : 0; return t - (i - 1 + clamp(u)) / HZ; } // positif : en retard sur le fantome
  maj(dt, t, cam, visible) {
    if (!this.lu || !visible) { this.x = null; this.montre(false); return; } const f = t * HZ, i = Math.floor(f), u = f - i; if (i > this.lu.n + 6) { this.x = null; this.montre(false); return; }
    const a = this.lit(i - 1, this.a ||= {}), b = this.lit(i, this.b ||= {}), c = this.lit(i + 1, this.c ||= {}), d = this.lit(i + 2, this.d ||= {}), h = k => .5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u); this.x = h('x'); this.z = h('z'); let y = h('y'); const dist = Math.hypot(this.x - cam.x, this.z - cam.z); if (dist > 330) { this.montre(false); return; } this.montre(true);
    const g = this.sol(this.x, this.z), air = b.e === 1 || c.e === 1; if (!air) y = Math.max(g, lerp(y, g, .85)); else y = Math.max(y, g); const R = this.sk.root; this.q.set(...b.q).normalize(); this.q2.set(...c.q).normalize(); R.quaternion.slerpQuaternions(this.q, this.q2, u); const pi = V(0, air || b.e === 2 ? .85 : 0, 0); R.position.set(this.x, y + .04, this.z).add(pi).sub(pi.clone().applyQuaternion(R.quaternion));
    this.placer(dt, Math.hypot(c.x - b.x, c.z - b.z) * HZ, lerp(b.phi, c.phi, u), b.e === 1, {}); this.sk.s.c = lerp(b.c, c.c, u);
  }
}
