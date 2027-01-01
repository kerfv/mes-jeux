// Physique : glisse, carres, sauts, rotations, reception, chocs. Fonctionne sans rendu (voir le pilote automatique).
import { T, paths, clamp, lerp, ss, damp, altitude, champ, piste, pdist } from './noyau.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0), G = 9.81, PI = Math.PI;
export const DEP = { x: 180, z: 2736 }, FINZ = -2598;
const angle = a => { a = (a + PI) % (2 * PI); return a < 0 ? a + PI : a - PI; };

export class Physique {
  constructor(deco, foret, rochers) { this.d = deco; this.f = foret; this.r = rochers; this.p = V(); this.v = V(); this.n = V(0, 1, 0); this.q = new T.Quaternion(); this.ev = []; this.vus = new Set(); this.dep = { ...DEP, yaw: 0 }; this.duree = 2.6; this.gain = 1; this.tol = 0; this.reset(); }
  reset() { this.place(this.dep.x, this.dep.z, this.dep.yaw); this.t = 0; this.dist = 0; this.vmax = 0; this.best = null; this.figs = 0; this.chutes = 0; this.nPortes = 0; this.airMax = 0; this.vus.clear(); this.fini = false; this.portesOk = new Set(); this.en = .3; this.bo = 0; this.tb = false; this.aspi = 0; this.serie = 0; this.tFrole = 0; this.S = { saltos: 0, prises: 0, rails: 0, froles: 0, turbos: 0, serie: 0, vrille: 0, flips: 0, tAspi: 0 }; }
  place(x, z, yaw) { this.p.set(x, this.d.sol(x, z), z); this.v.set(0, 0, 0); this.yaw = yaw; this.etat = 'sol'; this.st = 0; this.ch = 0; this.br = 0; this.tuck = 0; this.sw = 0; this.air = 0; this.wx = this.wy = 0; this.rx = this.ry = 0; this.gr = 0; this.grT = 0; this.gt = -1; this.tc = 0; this.comp = 0; this.cv = 0; this.phi = 0; this.skid = 0; this.rail = null; this.normale(this.n); this.nl = this.n.clone(); this.orient(); }
  normale(o, e = .9, p = this.p) { const s = this.d, t = s.sousPied(p.x, p.z); return o.set(s.sol(p.x - e, p.z, t) - s.sol(p.x + e, p.z, t), 2 * e, s.sol(p.x, p.z - e, t) - s.sol(p.x, p.z + e, t)).normalize(); }
  orient(n = this.nl) { const f = V(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); f.addScaledVector(n, -f.dot(n)).normalize(); const r = V().crossVectors(f, n).normalize(); this.q.setFromRotationMatrix(new T.Matrix4().makeBasis(r, n, f.clone().negate())); }
  charge(q) { const a = this.en; this.en = Math.min(1, this.en + q * this.gain); if (a < 1 && this.en >= 1) this.dire('plein'); }
  dire(k, o) { this.ev.push({ k, ...o }); }

  // e : { st:-1..1, av:-1..1 (avant/arriere), saut:bool, prise:bool, mou:vivacite de la direction }
  pas(dt, e) {
    this.ent = e; if (!this.fini) this.t += dt;
    if (e.turbo && !this.fini && this.etat !== 'chute' && (this.tb || this.en > .1)) { if (!this.tb) { this.tb = true; this.S.turbos++; this.dire('turbo'); } this.en = Math.max(0, this.en - dt / this.duree); if (!this.en) this.tb = false; } else this.tb = false; this.bo = damp(this.bo, this.tb ? 1 : 0, this.tb ? 8 : 3, dt); if (this.aspi > .1) { this.charge(this.aspi * .06 * dt); this.S.tAspi += dt; } this.tFrole -= dt;
    this.st = damp(this.st, e.st, e.st === 0 ? 9 : e.mou || 6.5, dt); const x0 = this.p.x, z0 = this.p.z;
    if (this.etat === 'sol') this.sol(dt, e); else if (this.etat === 'air') this.vol(dt, e); else if (this.etat === 'rail') this.glisseRail(dt, e); else this.chute(dt);
    this.cv += (-this.comp * 95 - this.cv * 13) * dt; this.comp += this.cv * dt; this.comp = clamp(this.comp, -.35, .1);
    const sp = this.v.length(); if (sp > this.vmax) this.vmax = sp; if (!this.fini) this.dist += Math.hypot(this.p.x - x0, this.p.z - z0); this.obstacles(sp, x0, z0);
    if (!this.fini && this.p.z < FINZ && Math.abs(this.p.x) < 260) { this.fini = true; this.dire('fin'); }
    const d = champ(pdist, this.p.x, this.p.z); if (this.etat === 'sol' && d > 140 && sp < 1.2) { this.perdu = (this.perdu || 0) + dt; if (this.perdu > 3) { this.perdu = 0; this.dire('perdu'); } } else this.perdu = 0;
  }

  sol(dt, e) {
    const { p, v, n } = this; this.normale(n); this.nl.lerp(n, 1 - Math.exp(-14 * dt)).normalize(); const frein = this.fini ? 1 : clamp(-e.av), pousse = this.fini ? 0 : clamp(e.av);
    this.br = damp(this.br, frein > .3 ? 1 : 0, 8, dt); this.tuck = damp(this.tuck, pousse > .3 && Math.abs(e.st) < .5 && !e.saut ? 1 : 0, 5, dt);
    v.x += G * n.y * n.x * dt; v.z += G * n.y * n.z * dt; v.y += (G * n.y * n.y - G) * dt;
    let sp = v.length(); const w = this.st * lerp(2.5, 1.02, clamp(sp / 30)) * (1 + .45 * this.br) * (sp < 1 ? .8 : 1); this.yaw -= w * dt;
    const f = V(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); f.addScaledVector(n, -f.dot(n)).normalize(); const r = V().crossVectors(f, n);
    let vf = v.dot(f), vl = v.dot(r); if (vf < -.6) { this.yaw = damp(this.yaw, this.yaw + angle(Math.atan2(-v.x, -v.z) - this.yaw), 4, dt); }
    const k = lerp(6.2, 2.2, this.br), nl = vl * Math.exp(-k * dt); vf = Math.sign(vf || 1) * Math.sqrt(vf * vf + (vl * vl - nl * nl) * .9); vl = nl; this.skid = sp > 1 ? Math.abs(vl) / sp : 0;
    const da = champ(piste, p.x, p.z) / 255, raide = Math.hypot(n.x, n.z) / n.y, roc = ss(1.15, 1.4, raide) * (1 - da); this.da = da; this.roc = roc;
    if (pousse > .3 && sp < 12) vf += 4.6 * (1 - sp / 14) * dt; else if (!this.fini && frein < .3 && sp < 7) vf += 2.4 * (1 - sp / 9) * dt; // pas de patineur au depart et sur le plat
    vf += (this.bo * 12 * (1 - ss(30, 43, sp)) + this.aspi * 2.4 * (1 - ss(32, 40, sp))) * dt;
    let a = (.03 + .03 * (1 - da) + this.skid * .22 + .5 * roc) * G * n.y + lerp(.0040, .0028, Math.max(this.tuck, this.bo)) * sp * sp + this.br * 6.8 * clamp(sp / 2); if (this.fini) a += 3.2; const s1 = Math.hypot(vf, vl), s2 = Math.max(0, s1 - a * dt), m = s1 > 1e-4 ? s2 / s1 : 0;
    v.set(0, 0, 0).addScaledVector(f, vf * m).addScaledVector(r, vl * m); if (this.br > .7 && sp < .9 && raide < .6) v.set(0, 0, 0); sp = v.length();
    const lat = w * sp / G; this.phi = damp(this.phi, clamp(lat * .62 + this.st * .16 * clamp(sp / 8), -.98, .98), 8, dt);
    this.sw = damp(this.sw, 0, 2.4, dt); this.ch = e.saut ? Math.min(1, this.ch + dt * 2.1) : this.ch; let bond = 0; if (!e.saut && this.ch > 0) { bond = 2.4 + 2.6 * this.ch; this.ch = 0; }
    // avance puis choisit : coller au sol ou decoller
    const vy0 = v.y; p.x += v.x * dt; p.z += v.z * dt; const yb = p.y + (vy0 - G * dt) * dt, h = this.d.sol(p.x, p.z);
    if (bond) { v.addScaledVector(n, bond * .55); v.y += bond * .62; p.y = Math.max(h, p.y + v.y * dt); this.decolle(true); return; }
    const m2 = this.normale(V(), .5), vg = -(m2.x * v.x + m2.z * v.z) / m2.y, gap = yb - h;
    if (gap > 0 && (vy0 - vg > 1.9 + (1 - this.tuck * .3) * .5 || gap > .32) && sp > 4) { p.y = yb; v.y = vy0 - G * dt; this.decolle(false); return; }
    const saute = h - p.y; p.y = h; const vn = v.dot(m2); if (vn < -.6) this.cv += vn * .28; const s0 = v.length(); v.addScaledVector(m2, -vn); const s3 = v.length(); if (s3 > .1) v.multiplyScalar(lerp(s3, s0, Math.abs(vn) / (s0 + .1) < .3 ? .9 : .3) / s3); void saute;
    this.orient(); this.air = 0;
  }
  // une direction deja tenue au sol ne lance pas de figure : il faut la relacher, ou sauter expres
  decolle(saut) { const e = this.ent || {}; this.tenuF = Math.abs(e.av) > .3 && !(saut && e.av < 0) ? Math.sign(e.av) : 0; this.tenuS = !saut && Math.abs(e.st) > .2 ? Math.sign(e.st) : 0; this.etat = 'air'; this.air = 0; this.rx = this.ry = 0; this.wx = 0; this.wy = saut ? -this.st * 1.5 : -this.st * .6; this.grT = 0; this.gt = -1; this.p0 = this.p.clone(); this.q0 = this.q.clone(); this.pris = null; this.dire('saut', { f: saut }); }

  vol(dt, e) {
    const { p, v, q } = this; this.air += dt; v.y -= G * dt; const dr = 1 - .0012 * v.length() * dt; v.x *= dr; v.z *= dr; if (this.bo > .05) { const sh = Math.hypot(v.x, v.z), k = 1 + this.bo * 5 * (1 - ss(30, 43, sh)) * dt / Math.max(sh, 4); v.x *= k; v.z *= k; } p.addScaledVector(v, dt);
    const h = this.d.sol(p.x, p.z), haut = p.y - h, tps = haut / Math.max(1.5, -v.y + 3); this.haut = haut; const upb = UP.clone().applyQuaternion(q), n = this.normale(V(), 1.5);
    if (this.tenuF && (Math.abs(e.av) < .3 || Math.sign(e.av) !== this.tenuF)) this.tenuF = 0; if (this.tenuS && (Math.abs(e.st) < .2 || Math.sign(e.st) !== this.tenuS)) this.tenuS = 0;
    // juste avant le sol, une rotation presque bouclee se termine toute seule
    const marge = .3 + .08 * this.tol, fx = V(0, 0, -1).applyQuaternion(q), axe = Math.abs(fx.x * v.x + fx.z * v.z) / Math.max(.01, Math.hypot(fx.x, fx.z) * Math.hypot(v.x, v.z)), finF = Math.abs(this.rx) > 3.6 && tps < marge + .12 && upb.y > .25, finS = Math.abs(this.ry) > 1 && tps < marge && axe > .62;
    const spin = Math.abs(e.st) > (this.tenuS ? .8 : .3) && (!this.tenuS || this.air > .3) && !finS, flip = !this.tenuF && Math.abs(e.av) > .3 && this.air > .06 && !finF; this.ch = 0; this.br = damp(this.br, 0, 8, dt); this.tuck = damp(this.tuck, flip ? .7 : 0, 6, dt); this.phi = damp(this.phi, 0, 5, dt);
    const lent = this.gr > .5 ? .82 : 1; this.wy = spin ? damp(this.wy, -e.st * 9.6 * lent, 6, dt) : damp(this.wy, 0, 5, dt);
    const retourne = Math.abs(this.rx) > .5 && upb.y < .55; if (flip) this.wx = damp(this.wx, -Math.sign(e.av) * 6.3 * lent, 6, dt); else if (retourne) this.wx = damp(this.wx, Math.sign(this.wx || 1) * 4.6, 3, dt); else this.wx = damp(this.wx, 0, 7, dt);
    q.multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), this.wx * dt)).multiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), this.wy * dt)).normalize(); this.rx += this.wx * dt; this.ry += this.wy * dt;
    if (!flip && !retourne) { // aide a la reception : corps d'aplomb, skis dans l'axe
      const f = V(0, 0, -1).applyQuaternion(q), d = V(v.x, 0, v.z).normalize(); const inv = f.x * d.x + f.z * d.z < 0; if (inv) d.negate(); const nt = UP.clone().lerp(n, clamp(1.3 - tps)).normalize(); let fw = d; if (spin) fw = V(f.x, 0, f.z).normalize(); fw.addScaledVector(nt, -fw.dot(nt)).normalize(); const r = V().crossVectors(fw, nt), c = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(r, nt, fw.clone().negate())); const y0 = Math.atan2(-f.x, -f.z); q.slerp(c, 1 - Math.exp(-(spin ? 2.6 : lerp(2.2, 6, clamp(1 - tps))) * dt)); if (!spin) { const f2 = V(0, 0, -1).applyQuaternion(q); this.ry += angle(Math.atan2(-f2.x, -f2.z) - y0); } }
    const veut = e.prise && this.air > .12; if (veut && this.gt < 0) this.gt = e.st < -.3 ? 1 : e.st > .3 ? 0 : e.av > .3 ? 4 : e.av < -.3 ? 3 : 2; this.gr = damp(this.gr, veut ? 1 : 0, veut ? 9 : 11, dt); if (veut) this.grT += dt; else if (this.gr < .1 && this.grT < .15) this.gt = -1;
    if (this.air > .02 && v.y < 2.5) for (const o of this.d.rails) { const X = p.x - o.x, Z = p.z - o.z, u = X * o.dx + Z * o.dz, w = -X * o.dz + Z * o.dx; if (u < -.6 || u > o.len - 1 || Math.abs(w) > .85) continue; const y = lerp(o.y1, o.y2, u / o.len); if (p.y < y + .25 && p.y > y - .55) { this.figure(1, true); const s = Math.max(6, v.x * o.dx + v.z * o.dz); this.etat = 'rail'; this.rail = o; this.ru = Math.max(0, u); this.rs = s; this.rt = 0; this.dire('rail'); return; } }
    if (p.y <= h) this.reception(h, n);
  }
  glisseRail(dt, e) { const o = this.rail, { p, v } = this; this.rt += dt; this.air = 0; this.ru += this.rs * dt; const u = this.ru, k = clamp(u / o.len), s = (o.y2 - o.y1) / o.len; this.rs += (-s * G - .4) * dt * .6; p.set(o.x + o.dx * u, lerp(o.y1, o.y2, k) + .03, o.z + o.dz * u); v.set(o.dx * this.rs, s * this.rs, o.dz * this.rs); const travers = PI * .42; this.yaw = o.yaw; this.nl.lerp(UP, .2).normalize(); this.orient(); this.phi = damp(this.phi, 0, 8, dt); this.railYaw = damp(this.railYaw || 0, travers, 9, dt); this.br = 0; this.tuck = 0; this.gr = damp(this.gr, 0, 9, dt);
    const sauter = this.ch > 0 && !e.saut; this.ch = e.saut ? Math.min(1, this.ch + dt * 2.1) : this.ch; if (u >= o.len || sauter) { const c = this.ch; this.ch = 0; this.rail = null; this.railYaw = 0; this.S.rails++; this.reussie('Slide', 150 + this.rt * 260, `${Math.round(o.len)} m de rail`); v.y += sauter ? 3.4 + 3 * c : 1.2; p.y += .05; this.decolle(sauter); } }

  reception(h, n) {
    const { p, v, q } = this; p.y = h; const upb = UP.clone().applyQuaternion(q), f = V(0, 0, -1).applyQuaternion(q), d = v.clone().addScaledVector(n, -v.dot(n)), sp = d.length(); f.addScaledVector(n, -f.dot(n)); const imp = -v.dot(n), aplomb = upb.dot(n); let a = 0; if (f.lengthSq() > .01 && sp > 2) { f.normalize(); a = Math.acos(clamp(f.dot(d) / sp, -1, 1)); } const sw = a > PI / 2, tra = sw ? PI - a : a;
    if (this.air > .3 && (aplomb < .42 - .06 * this.tol || (tra > 1.08 + .1 * this.tol && this.air > .5) || imp > 20 + this.tol)) { p.y = h; v.copy(d); this.tombe(aplomb < .42 - .06 * this.tol ? 'Pas à plat' : imp > 20 + this.tol ? 'Trop violent' : 'De travers'); return; }
    v.copy(d); this.etat = 'sol'; this.cv -= clamp(imp, 0, 11) * .42; this.nl.copy(n); this.yaw = Math.atan2(-d.x, -d.z); if (sp < 2) this.yaw = Math.atan2(-f.x, -f.z) + (sw ? PI : 0);
    this.sw = sw ? PI : 0; this.orient(); if (tra > .6 && this.air > .5) v.multiplyScalar(.72); this.airMax = Math.max(this.airMax, this.air); this.dire('pose', { i: imp, air: this.air }); if (this.air > .45) this.figure(aplomb > .94 && tra < .3 ? 1.25 : tra > .6 ? .6 : 1, false, sw, tra); this.gr *= .3; this.gt = -1;
  }
  figure(q, rail, sw, tra) {
    const tours = Math.floor(Math.abs(this.ry) / PI + .28) * 180, flips = Math.floor(Math.abs(this.rx) / (2 * PI) + .3), av = this.rx < 0, prise = this.gt >= 0 && this.grT > .22; let nom = [], pts = 0; const mot = ['', '', 'Double ', 'Triple ', 'Quadruple '][Math.min(4, flips)];
    if (flips) { pts += 450 * flips * flips ** .4; if (tours >= 360 && !av) nom.push(`${mot}Cork ${tours}`); else { nom.push(mot + (av ? 'Frontflip' : 'Backflip')); if (tours) nom.push(String(tours)); } } else if (tours) nom.push(String(tours)); if (tours) pts += 110 * (tours / 180) ** 1.45;
    if (prise) { nom.push(this.prises[this.gt].n); pts += 140 + this.grT * 160; } if (!nom.length) { if (this.air > 1.15) { nom.push('Gros saut'); } else return; } pts += 45 * this.air * this.air; if (sw) pts *= 1.15; const S = this.S; S.saltos += flips; S.flips = Math.max(S.flips, flips); S.vrille = Math.max(S.vrille, tours); if (prise) S.prises++;
    this.reussie(nom.join(' '), pts * q, `${this.air.toFixed(1).replace('.', ',')} s en l’air`, q > 1 ? 'Réception parfaite' : q < 1 ? 'Réception limite' : sw ? 'Posé en switch' : ''); void rail; void tra;
  }
  // une figure reussie relance : plus elle vaut, plus on repart vite
  reussie(nom, val, sous, note = '') { if (this.fini) return; this.figs++; this.serie++; this.S.serie = Math.max(this.S.serie, this.serie); this.charge(clamp(val / 1500, .1, .5) * (1 + .12 * Math.min(5, this.serie - 1))); if (!this.best || val > this.best.val) this.best = { nom, val }; const s = this.v.length(); if (s > 1 && s < 33) this.v.multiplyScalar(1 + clamp(val / 500, .4, 3.2) / Math.max(s, 8)); this.dire('figure', { nom, val, sous, note, serie: this.serie }); }
  tombe(why) { if (this.etat === 'chute') return; this.etat = 'chute'; this.tc = 0; this.chutes++; this.serie = 0; this.en *= .7; this.tb = false; this.ch = 0; this.gt = -1; this.rail = null; this.wx = (Math.random() < .5 ? -1 : 1) * clamp(this.v.length() * .45, 3, 9); this.wy = (Math.random() - .5) * 6; this.v.multiplyScalar(.62); this.dire('chute', { why, sp: this.v.length() }); }
  chute(dt) { const { p, v, q } = this; this.tc += dt; const n = this.normale(this.n, 1.5); v.y -= G * dt; p.addScaledVector(v, dt); const h = this.d.sol(p.x, p.z); if (p.y <= h) { p.y = h; const vn = v.dot(n); if (vn < 0) v.addScaledVector(n, -vn * 1.25); v.multiplyScalar(Math.exp(-1.5 * dt)); } const k = Math.exp(-1.1 * dt); this.wx *= k; this.wy *= k; q.multiply(new T.Quaternion().setFromAxisAngle(V(1, .1, .3).normalize(), this.wx * dt)).multiply(new T.Quaternion().setFromAxisAngle(UP, this.wy * dt)).normalize(); this.gr = 0; this.phi = damp(this.phi, 0, 6, dt); this.br = 0; this.tuck = 0;
    if (this.tc > 1.75) { this.etat = 'sol'; this.ch = 0; this.sw = 0; this.yaw = Math.atan2(-n.x, -n.z); const s = Math.min(v.length(), 4); v.copy(n).setY(0).normalize().multiplyScalar(s); p.y = this.d.sol(p.x, p.z); this.nl.copy(n); this.orient(); this.dire('releve'); } }

  obstacles(sp, x0, z0) {
    const { p, v } = this; if (this.etat === 'chute') return;
    this.f.autour(p.x, p.z, 4, i => { const P = this.f.P, dx = p.x - P[i * 4], dz = p.z - P[i * 4 + 2], d = Math.hypot(dx, dz), H = P[i * 4 + 3], r = .32 + H * .016; if (p.y > P[i * 4 + 1] + H * .8) return; if (d < r + .22) this.choc(dx / (d || 1), dz / (d || 1), sp, r + .22 - d, 'Sapin'); else if (d < 2.1 && sp > 13 && !this.vus.has(i) && this.etat !== 'chute') { this.vus.add(i); if (this.tFrole < 0) { this.tFrole = .35; this.S.froles++; this.charge(.08); this.dire('frole'); } } });
    this.r.autour(p.x, p.z, o => { const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz); if (d < o.r && p.y < o.y + o.h * .8 && o.h > .55) this.choc(dx / (d || 1), dz / (d || 1), sp, o.r - d, 'Rocher'); });
    for (const o of this.d.obst) { const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz); if (d < o.r && p.y < altitude(o.x, o.z) + o.h) this.choc(dx / (d || 1), dz / (d || 1), sp, o.r - d, 'Mur'); }
    if (this.etat !== 'chute') this.d.portes.forEach((o, i) => { if (this.portesOk.has(i)) return; const a = (x0 - o.x) * o.dx + (z0 - o.z) * o.dz, b = (p.x - o.x) * o.dx + (p.z - o.z) * o.dz; if (a <= 0 && b > 0 && b < 3 && Math.abs(-(p.x - o.x) * o.dz + (p.z - o.z) * o.dx) < 5.6) { this.portesOk.add(i); this.nPortes++; v.multiplyScalar(1 + clamp(2.2 / Math.max(sp, 6), 0, .2)); this.charge(.06); this.dire('porte'); } });
  }
  // contact avec un rival : on se repousse, sans tomber
  heurte(c) { const { p, v } = this; if (this.etat === 'chute') return; p.x += c.x * c.f * .6; p.z += c.z * c.f * .6; const vn = v.x * c.x + v.z * c.z; if (vn < 1.2) { v.x += c.x * (1.2 - vn) * .8; v.z += c.z * (1.2 - vn) * .8; } if ((this.tH || 0) < this.t - .5) { this.tH = this.t; this.dire('touche'); } }
  choc(nx, nz, sp, pen, why) { const { p, v } = this; const vn = v.x * nx + v.z * nz; p.x += nx * pen; p.z += nz * pen; if (vn < 0) { v.x -= nx * vn * 1.3; v.z -= nz * vn * 1.3; if (-vn > 4.2) this.tombe(why); } }

  secours(o) { this.serie = 0; if (o) return this.place(o.x, o.z, o.yaw); let b = null, m = 1e9; for (const k in paths) for (const q of paths[k]) { const d = Math.hypot(q[0] - this.p.x, q[1] - this.p.z) + (q[1] > this.p.z ? 0 : 60); if (d < m) { m = d; b = [k, q]; } } const P = paths[b[0]], i = P.indexOf(b[1]), c = P[Math.min(P.length - 1, i + 1)], a = P[Math.max(0, i - 1)]; this.place(b[1][0], b[1][1], Math.atan2(-(c[0] - a[0]), -(c[1] - a[1]))); }

  // pilote automatique : sert aux essais et a l'ecran d'accueil
  auto(nom = 'main') { const P = paths[nom]; let i = 0, m = 1e9; P.forEach((q, k) => { const d = Math.hypot(q[0] - this.p.x, q[1] - this.p.z); if (d < m) { m = d; i = k; } }); const s = this.v.length(), c = i > P.length - 4 && nom !== 'main' ? null : P[Math.min(P.length - 1, i + 1 + Math.round(s / 11))]; if (!c) return this.auto('main'); const a = angle(Math.atan2(-(c[0] - this.p.x), -(c[1] - this.p.z)) - this.yaw); const o = { st: clamp(-a * 2.4, -1, 1) , av: s < 8 ? 1 : s > 27 ? -.6 : 0, saut: false, prise: false }; if (this.etat === 'air') { o.st = 0; o.av = 0; o.prise = this.air > .3; } return o; }
}
