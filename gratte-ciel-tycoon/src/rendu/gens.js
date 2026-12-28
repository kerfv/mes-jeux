// Les petits personnages : un seul InstancedMesh pour toute la foule (tour + rue).
import * as THREE from 'three';
import { Forme, matiere, hasard } from './geo.js';
import { HABITANTS } from './interieurs.js';
import { typeId, H } from './etage.js';
import { angle } from './style.js';

const PEAU = 0xff00ff, CHEV = 0x00ffff, BLANC = 0xffffff, PANT = 0x39415c;
function silhouette() {
  const g = new Forme();
  for (const s of [-1, 1]) { g.boite(s * 0.09, 0, 0, 0.14, 0.46, 0.17, PANT, 0.3); g.boite(s * 0.09, 0, 0.04, 0.15, 0.07, 0.25, 0xf4f1ea, 0.3); g.boite(s * 0.255, 0.5, 0, 0.1, 0.42, 0.13, BLANC, 0.3); g.boite(s * 0.255, 0.42, 0, 0.09, 0.09, 0.11, PEAU, 0.3); }
  g.boite(0, 0.44, 0, 0.38, 0.5, 0.24, BLANC, 0.3); g.boule(0, 1.14, 0, 0.225, PEAU, 0.3, 1.02, 1); g.boule(0, 1.24, -0.045, 0.235, CHEV, 0.3, 0.78);
  for (const s of [-1, 1]) g.boite(s * 0.08, 1.1, 0.205, 0.045, 0.07, 0.03, 0x20222c, 0); return g.finir();
}
const HABITS = [0xff6f61, 0x4aa8ff, 0xffc531, 0x43c59e, 0xb57bee, 0xff8fb8, 0xf4f1ea, 0xff9f43, 0x3d6f80, 0x7cc142].map((c) => new THREE.Color(c));

export class Foule {
  constructor(R, max) {
    this.R = R; this.max = max; const geo = silhouette(); this.anim = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.anim.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aAnim', this.anim);
    this.m = new THREE.InstancedMesh(geo, matiere({ sorte: 'perso' }), max); this.m.frustumCulled = false; this.m.castShadow = true; const c = new THREE.Color(1, 1, 1); for (let i = 0; i < max; i++) this.m.setColorAt(i, c); this.m.count = 0; R.scene.add(this.m);
    this.rue = []; this.mat = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3(); this.haut = new THREE.Vector3(0, 1, 0);
  }
  peuplerRue(n, blocs) { const al = hasard(77); this.rue = Array.from({ length: n }, () => { const b = blocs[Math.floor(al() * blocs.length)], c = Math.floor(al() * 4); return { x: b[0], z: b[1], t: al() * 4, v: (0.9 + al() * 0.7) * (al() < 0.5 ? -1 : 1), h: al(), r: b[2] - 0.9 - al() * 1.4, c }; }); }
  un(x, y, z, a, ph, amp, h, bras, e = 1) {
    const k = this.k; if (k >= this.max) return; this.k++; this.q.setFromAxisAngle(this.haut, a); this.m.setMatrixAt(k, this.mat.compose(this.v.set(x, y, z), this.q, this.s.set(e, e, e)));
    const A = this.anim.array, o = k * 4; A[o] = ph; A[o + 1] = amp; A[o + 2] = h; A[o + 3] = bras; this.m.setColorAt(k, HABITS[Math.floor(h * 997) % HABITS.length]);
  }
  maj(dt) {
    const R = this.R, T = R.tour, t = R.temps, cy = R.cam.cible.y, D = R.cam.dist; this.k = 0; const portee = D < 80 ? 14 + D * 0.32 : 0, dens = R.q.gens;
    if (portee) for (const e of T.etages) {
      if (!e || !e.inter || !e.inter.visible || Math.abs(T.yDe(e.i) + 1.5 - cy) > portee) continue;
      const L = HABITANTS[typeId(e.f.t)], rot = angle(T.style, e.i) + (e.grp.rotation.y - angle(T.style, e.i)), co = Math.cos(rot), si = Math.sin(rot), ox = e.grp.position.x, oz = e.grp.position.z, oy = e.grp.position.y + 0.3 * e.grp.scale.y, triste = T.pannes.has(e.i);
      const place = (x, y, z, a, ph, amp, h, br) => this.un(x * co + z * si + ox, oy + y, -x * si + z * co + oz, a + rot, ph, amp, h, br);
      for (let k = 0; k < Math.min(L.length, dens); k++) {
        const d = L[k], h = (((e.f.s * 0.137 + k * 0.417) % 1) + 1) % 1, sens = k % 2 ? 1 : -1;
        if (d[0] === 'ronde') { // tourne dans le couloir, avec des pauses
          const v = 0.16 + h * 0.1, u = t * v * sens + h * 6.28 + k, pause = Math.sin(t * 0.37 + h * 40) > 0.55, w = (e.w ||= {})[k] ??= { a: u }; if (!pause) w.a += dt * (0.28 + h * 0.16) * sens; const a = w.a, c = Math.cos(a), s = Math.sin(a), r = 3.42 / Math.pow(c ** 4 + s ** 4, 0.25);
          place(c * r, 0, s * r, pause ? Math.atan2(c, s) : Math.atan2(-s * sens, c * sens), t * 9 + h * 9, pause ? 0 : 0.55, h, triste ? 1 : 0);
        } else {
          const kk = d[1] * Math.PI / 2, ck = Math.cos(kk), sk = Math.sin(kk); let x = d[2], z = d[3], y = 0, a = d[4] || 0, amp = 0, ph = t * 2 + h * 9, br = 0; const an = d[5] || 0;
          if (d[0] === 'nage') { x = Math.sin(t * 0.45 + h * 9) * 1.9; a = Math.cos(t * 0.45 + h * 9) > 0 ? 1.57 : -1.57; y = -0.52 + Math.sin(t * 3 + h * 7) * 0.05; br = 0.5 + 0.5 * Math.sin(t * 5 + h * 5); }
          else if (d[0] === 'va') { x = Math.sin(t * 0.4 + h * 5) * 2.1; a = Math.cos(t * 0.4 + h * 5) > 0 ? 1.57 : -1.57; ph = t * 8; amp = 0.45; }
          else if (an === 1) { y = Math.max(0, Math.sin(t * 5.5 + h * 9)) * 0.34 + (d[6] || 0); br = y > 0.1 ? 1 : 0; } else if (an === 2) { br = 0.5 + 0.5 * Math.sin(t * 2.6 + h * 9); } else if (an === 3) { ph = t * 12 + h * 5; amp = 0.75; y = 0.22; } else { a += Math.sin(t * 0.7 + h * 20) * 0.35; }
          place(x * ck + z * sk, y, -x * sk + z * ck, a + kk, ph, amp, h, triste ? 1 : br);
        }
      }
    }
    if (cy < 75 && D < 150) for (const p of this.rue) { // passants autour des pâtés de maisons
      p.t = (((p.t + (p.v * dt) / (p.r * 2)) % 4) + 4) % 4; const c = Math.floor(p.t), f = (p.t - c) * 2 - 1, r = p.r, [x, z, a] = [[f * r, -r, 1.571], [r, f * r, 0], [-f * r, r, -1.571], [-r, -f * r, 3.1416]][c];
      this.un(p.x + x, 0.18, p.z + z, a + (p.v < 0 ? 3.1416 : 0), t * 8 + p.h * 9, 0.5, p.h, 0, 1.05);
    }
    this.m.count = this.k; this.m.instanceMatrix.needsUpdate = true; this.anim.needsUpdate = true; this.m.instanceColor.needsUpdate = true;
  }
}
export { H };
