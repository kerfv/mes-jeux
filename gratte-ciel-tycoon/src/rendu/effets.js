// Poussière, pièces, confettis, étincelles et feux d'artifice : 3 InstancedMesh recyclés.
import * as THREE from 'three';
import { Forme, matiere, NEON } from './geo.js';

class Reserve {
  constructor(R, geo, n, ombre) { this.n = n; this.m = new THREE.InstancedMesh(geo, matiere(), n); this.m.frustumCulled = false; this.m.castShadow = ombre; this.p = []; this.i = 0; const c = new THREE.Color(1, 1, 1), z = new THREE.Matrix4().makeScale(0, 0, 0); for (let k = 0; k < n; k++) { this.m.setMatrixAt(k, z); this.m.setColorAt(k, c); this.p.push({ v: 0 }); } this.m.count = 0; R.scene.add(this.m); this.mat = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.c = new THREE.Color(); }
  jet(o) { const k = this.i; this.i = (this.i + 1) % this.n; this.p[k] = { g: 0, f: 0, r: 0, rv: 0, croit: 0, t: 0, ...o }; this.m.setColorAt(k, this.c.set(o.c ?? 0xffffff)); this.m.instanceColor.needsUpdate = true; this.actif = true; }
  maj(dt) {
    if (!this.actif) return; let vie = 0;
    for (let k = 0; k < this.n; k++) {
      const p = this.p[k]; if (!p.v) continue; p.t += dt; const q = p.t / p.v; if (q >= 1) { p.v = 0; this.m.setMatrixAt(k, this.mat.makeScale(0, 0, 0)); continue; } if (q < 0) { vie++; continue; } vie++;
      p.vy -= p.g * dt; const f = Math.exp(-p.f * dt); p.vx *= f; p.vy *= f; p.vz *= f; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.rv * dt;
      const s = p.s * (p.croit ? Math.min(1, q * 5) * (1 - q) ** 0.7 * (1 + q * p.croit) : q > 0.7 ? (1 - q) / 0.3 : 1); this.e.set(p.r, p.r * 1.3, p.r * 0.7); this.m.setMatrixAt(k, this.mat.compose({ x: p.x, y: p.y, z: p.z }, this.q.setFromEuler(this.e), { x: s, y: s, z: s }));
    }
    this.m.count = vie ? this.n : 0; this.m.instanceMatrix.needsUpdate = true; if (!vie) this.actif = false;
  }
}
const R2 = (a) => (Math.random() - 0.5) * 2 * a;
export class Effets {
  constructor(R) {
    this.R = R; this.fumee = new Reserve(R, new Forme().boule(0, 0, 0, 1, 0xffffff, 0.12, 1, 0).finir(), 130); this.piece = new Reserve(R, new Forme().tube(0, 0, 0, 1, 0.3, 0xffc531, 0.62, 8).finir(), 150); this.conf = new Reserve(R, new Forme().boite(0, -0.02, 0, 1, 0.12, 0.6, 0xffffff, 0.25).finir(), 160); this.feu = new Reserve(R, new Forme().boule(0, 0, 0, 1, 0xffffff, NEON).finir(), 220); this.fus = [];
  }
  poussiere(y, r, n = 26, c = 0xe9dcc6) { for (let i = 0; i < n * this.R.q.effets; i++) { const a = Math.random() * 6.28, v = 4 + Math.random() * 6; this.fumee.jet({ x: Math.cos(a) * r, y: y + Math.random() * 0.5, z: Math.sin(a) * r, vx: Math.cos(a) * v, vy: 0.6 + Math.random() * 1.6, vz: Math.sin(a) * v, f: 2.6, s: 0.5 + Math.random() * 0.8, v: 0.7 + Math.random() * 0.6, croit: 1.4, rv: R2(2), c }); } }
  pieces(x, y, z, n = 6, f = 1) { for (let i = 0; i < n * this.R.q.effets; i++) this.piece.jet({ x, y, z, vx: R2(3.4) * f + (x ? Math.sign(x) * 1.6 : 0), vy: 4 + Math.random() * 4, vz: R2(3.4) * f + (z ? Math.sign(z) * 1.6 : 0), g: 15, s: 0.24 + Math.random() * 0.08, v: 0.8 + Math.random() * 0.4, r: Math.random() * 6, rv: 9 + R2(5) }); }
  confettis(y, r, n = 60) { const C = [0xff6f61, 0xffc531, 0x43c59e, 0x4aa8ff, 0xb57bee, 0xff8fb8]; for (let i = 0; i < n * this.R.q.effets; i++) { const a = Math.random() * 6.28, v = 3 + Math.random() * 7; this.conf.jet({ x: Math.cos(a) * r, y, z: Math.sin(a) * r, vx: Math.cos(a) * v, vy: 6 + Math.random() * 9, vz: Math.sin(a) * v, g: 7, f: 1.1, s: 0.24 + Math.random() * 0.2, v: 2 + Math.random() * 1.4, r: Math.random() * 6, rv: R2(9), c: C[i % 6] }); } }
  etincelles(x, y, z, n = 10, c = 0xffe06a) { for (let i = 0; i < n * this.R.q.effets; i++) this.feu.jet({ x, y, z, vx: R2(5), vy: R2(4) + 2, vz: R2(5), g: 9, f: 1, s: 0.07 + Math.random() * 0.08, v: 0.4 + Math.random() * 0.4, c }); }
  etoiles(y, r, n = 26, c = 0xffd23f) { for (let i = 0; i < n * this.R.q.effets; i++) { const a = (i / n) * 6.28; this.feu.jet({ x: Math.cos(a) * r, y, z: Math.sin(a) * r, vx: Math.cos(a) * 5, vy: 1 + Math.random() * 5, vz: Math.sin(a) * 5, g: 3, f: 1.6, s: 0.16 + Math.random() * 0.1, v: 0.8 + Math.random() * 0.5, c }); } }
  artifice(n = 1) { for (let i = 0; i < n; i++) this.fus.push({ t: -i * 0.45 - Math.random() * 0.3 }); }
  eclat(x, y, z) { const C = [0xff6f91, 0xffd23f, 0x5fe0ff, 0x8dff9a, 0xd08bff, 0xffffff], c = C[Math.floor(Math.random() * 6)]; for (let i = 0; i < 38 * this.R.q.effets; i++) { const u = R2(1), a = Math.random() * 6.28, s = Math.sqrt(1 - u * u), v = 9 + Math.random() * 3; this.feu.jet({ x, y, z, vx: Math.cos(a) * s * v, vy: u * v, vz: Math.sin(a) * s * v, g: 3.5, f: 1.3, s: 0.24, v: 1.1 + Math.random() * 0.6, c }); } this.R.son?.('artifice'); }
  // Ambiance de la fête locale, tant qu'elle dure
  ambiance(dt) {
    const T = this.R.fete; if (!T) return; const y = this.R.cam.cible.y, q = this.R.q.effets, cad = { artifice: 0.9, parade: 26, petales: 24, sable: 34, etoiles: 2.6 }[T] * (T === 'artifice' ? 1 : q); this.tf = (this.tf || 0) + dt * cad;
    while (this.tf >= 1) {
      this.tf--; const a = Math.random() * 6.28, r = this.R.tour.rMax + 1.5 + Math.random() * 12, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (T === 'artifice') this.artifice(1);
      else if (T === 'sable') { const c = this.R.cam.vAz, px = Math.cos(c), pz = -Math.sin(c), d = -26 + Math.random() * 10, e = R2(13); this.fumee.jet({ x: px * d + Math.sin(c) * e, y: y + R2(13), z: pz * d + Math.cos(c) * e, vx: px * (15 + Math.random() * 9), vy: R2(1.5), vz: pz * (15 + Math.random() * 9), s: 0.25 + Math.random() * 0.75, v: 2 + Math.random() * 0.8, croit: 1.2, rv: R2(3), c: [0xe9c484, 0xd9a65c, 0xf2d8a4][Math.floor(Math.random() * 3)] }); }
      else if (T === 'etoiles') { const c = this.R.cam.vAz, px = Math.cos(c), pz = -Math.sin(c), d = -30 + Math.random() * 34, e = -8 - Math.random() * 10, h = y + 12 + Math.random() * 10; for (let k = 0; k < 7; k++) this.feu.jet({ x: px * (d - k * 0.75) + Math.sin(c) * e, y: h + k * 0.42, z: pz * (d - k * 0.75) + Math.cos(c) * e, vx: px * 25, vy: -14, vz: pz * 25, s: 0.34 * (1 - k * 0.12), v: 1.15, c: k ? 0xbfe3ff : 0xfff3b0 }); }
      else { const C = T === 'petales' ? [0xffb3cd, 0xffd3e2, 0xff8fb8] : [0xff6f61, 0xffc531, 0x43c59e, 0x4aa8ff, 0xb57bee]; this.conf.jet({ x, y: y + 9 + Math.random() * 5, z, vx: 1.4 + R2(1.2), vy: -2.4 - Math.random() * 1.6, vz: R2(1.2), s: 0.24 + Math.random() * 0.18, v: 4.5 + Math.random(), r: Math.random() * 6, rv: R2(4), c: C[Math.floor(Math.random() * C.length)] }); }
    }
  }
  maj(dt) { this.ambiance(dt); for (const f of this.fus) { f.t += dt; if (f.t > 0 && !f.ok) { f.ok = true; const a = Math.random() * 6.28, r = 13 + Math.random() * 14; this.eclat(Math.cos(a) * r, this.R.cam.cible.y + 4 + R2(9), Math.sin(a) * r); } } this.fus = this.fus.filter((f) => !f.ok); this.fumee.maj(dt); this.piece.maj(dt); this.conf.maj(dt); this.feu.maj(dt); }
}
