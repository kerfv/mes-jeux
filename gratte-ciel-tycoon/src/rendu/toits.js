// Toits générés : posés au sommet de la tour, ils montent avec elle.
import { Forme, hasard, melange, NEON as N } from './geo.js';
import { contour } from './style.js';
const OR = 0xffc531, BLANC = 0xf6f3ec, FER = 0x3a4050;
const mis = (pts, k) => pts.map(([x, z]) => [x * k, z * k]);
const arbre = (g, x, y, z, s, c) => { g.cyl(x, y, z, 0.1 * s, 0.07 * s, 0.6 * s, 0x8a5a3a, 0, 5); g.boule(x, y + 0.95 * s, z, 0.5 * s, c, 0, 1.1); g.boule(x + 0.2 * s, y + 1.35 * s, z, 0.32 * s, melange(c, 0xffffff, 0.15)); };

export function toit(style, i, fini) {
  const g = new Forme(), al = hasard(style.graine + 9), P = contour(style, i, 0.3), a = style.accent, z = style.toit, m = style.mur;
  g.prisme(P, 0, 0.22, z); const bord = contour(style, i, 0.22);
  for (let k = 0; k < bord.length; k++) { const p = bord[k], q = bord[(k + 1) % bord.length]; g.barre([p[0], 0.42, p[1]], [q[0], 0.42, q[1]], 0.22, m); g.barre([p[0], 0.56, p[1]], [q[0], 0.56, q[1]], 0.09, a, 0.75); }
  const T = {
    mansarde() {
      g.prisme(mis(P, 0.94), 0.22, 2.3, z, 0, melange(z, 0xffffff, 0.15), false, mis(P, 0.72)); g.prisme(mis(P, 0.74), 2.5, 0.14, m);
      for (let k = 0; k < 4; k++) { g.repere(k * 1.5708); for (const x of [-2, 0, 2]) { g.boite(x, 0.5, 4.35, 0.95, 1.25, 0.9, m); g.boite(x, 0.66, 4.81, 0.6, 0.85, 0.04, 0xffd890, 0.7); g.boite(x, 1.75, 4.4, 1.15, 0.14, 1.05, z); } }
      g.repere(0); for (const [x, y] of [[-2.4, -2], [2.5, 1.8], [1.8, -2.6]]) { g.boite(x, 2.6, y, 0.8, 1.2, 0.45, 0xb5654a); for (const q of [-0.2, 0.2]) g.cyl(x + q, 3.8, y, 0.09, 0.12, 0.3, 0xd98a5a, 0, 5); }
      g.cyl(0, 2.6, 0, 0.07, 0.05, 3.2, FER, 0, 5); g.boite(0.3, 5.0, 0, 0.5, 0.7, 0.04, 0x2f55c9); g.boite(0.8, 5.0, 0, 0.5, 0.7, 0.04, 0xffffff); g.boite(1.3, 5.0, 0, 0.5, 0.7, 0.04, 0xe0344a);
    },
    jardin() {
      g.prisme(mis(P, 0.9), 0.22, 0.08, 0x8ccf5e); for (let k = 0; k < 6; k++) { const t = k * 1.05 + 0.4, r = 2.9 + al() * 1.2; arbre(g, Math.cos(t) * r, 0.3, Math.sin(t) * r, 0.9 + al() * 0.5, [0x4fa65a, 0x7cc142, 0xffa9c6][k % 3]); }
      for (const [x, y] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) g.boite(x, 0.3, y, 0.14, 1.9, 0.14, BLANC); for (let k = 0; k < 6; k++) g.boite(0, 2.2, -1.5 + k * 0.6, 3.3, 0.1, 0.12, BLANC);
      for (let k = 0; k < 9; k++) g.boule(-1.4 + (k % 3) * 1.4, 2.05, -1.4 + Math.floor(k / 3) * 1.4, 0.11, 0xffe39a, N); g.boite(0, 0.3, 0, 1.6, 0.35, 0.8, a);
    },
    dome() {
      g.cyl(0, 0.22, 0, 4.3, 4.3, 0.7, m, 0, 14); for (let k = 0; k < 5; k++) { const t0 = (k / 5) * 1.5, t1 = ((k + 1) / 5) * 1.5; g.cyl(0, 0.92 + Math.sin(t0) * 3.6, 0, Math.cos(t0) * 4, Math.cos(t1) * 4, (Math.sin(t1) - Math.sin(t0)) * 3.6, k % 2 ? melange(a, 0xffffff, 0.25) : a, 0.08, 14); }
      for (let k = 0; k < 12; k++) { const t = k * 0.5236; g.boule(Math.cos(t) * 4.35, 1.0, Math.sin(t) * 4.35, 0.12, 0xffe9b0, N); } g.cyl(0, 4.4, 0, 0.5, 0.35, 0.9, BLANC, 0, 8); g.cyl(0, 5.3, 0, 0.12, 0.01, 1.8, OR, 0.6, 6);
    },
    fleche() {
      let y = 0.22; for (const [k, h] of [[0.78, 1.5], [0.58, 1.6], [0.38, 1.7], [0.2, 1.8]]) { g.prisme(mis(P, k), y, h, m); g.prisme(mis(P, k * 1.05), y + h, 0.14, a, 0.72); for (let q = 0; q < 4; q++) { g.repere(q * 1.5708); g.boite(0, y + 0.2, 5.3 * k + 0.02, 1.6 * k, h - 0.4, 0.06, 0xffd890, 0.68); } g.repere(0); y += h + 0.14; }
      g.cyl(0, y, 0, 0.3, 0.02, 6.5, melange(z, 0xffffff, 0.35), 0.1, 6); g.boule(0, y + 6.5, 0, 0.2, 0xff4a4a, N);
    },
    gradins() { let y = 0.22; for (let k = 0; k < 4; k++) { const e = 0.8 - k * 0.19; g.prisme(mis(P, e), y, 1, k % 2 ? a : m); g.prisme(mis(P, e * 1.03), y + 0.94, 0.12, OR, 0.8); y += 1.05; } g.cyl(0, y, 0, 0.16, 0.05, 3, FER, 0, 5); g.boule(0, y + 3.1, 0, 0.28, OR, N, 1, 1); },
    reservoir() {
      for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.boite(x - 1.2, 0.22, y - 1, 0.16, 1.7, 0.16, 0x7d4c2b); g.cyl(-1.2, 1.9, -1, 1.45, 1.45, 2, 0xa9683c, 0, 10); g.cyl(-1.2, 2.3, -1, 1.5, 1.5, 0.12, FER, 0, 10); g.cyl(-1.2, 3.1, -1, 1.5, 1.5, 0.12, FER, 0, 10); g.cyl(-1.2, 3.9, -1, 1.65, 0.05, 1, 0x6b4630, 0, 10);
      g.boite(2.6, 0.22, 2, 1.5, 0.9, 1.2, 0xb7c0cc); g.cyl(2.6, 1.12, 2, 0.45, 0.45, 0.1, FER, 0, 8); g.boite(-2.8, 0.22, 2.6, 1.2, 0.8, 1, 0xb7c0cc); g.boite(2.4, 0.22, -2.2, 2, 1.9, 2, m); g.boite(2.4, 0.3, -1.18, 0.7, 1.4, 0.05, a);
    },
    antenne() {
      g.cyl(0, 0.22, 0, 2.6, 2.2, 1.1, m, 0, 8); for (let k = 0; k < 6; k++) { const e = 0.9 - k * 0.12, e2 = e - 0.12, y = 1.3 + k * 1.5, c = k % 2 ? BLANC : 0xf0503c; for (let q = 0; q < 4; q++) { const t = q * 1.5708 + 0.785, u = t + 1.5708, A = [Math.cos(t) * e, y, Math.sin(t) * e], B = [Math.cos(t) * e2, y + 1.5, Math.sin(t) * e2], C = [Math.cos(u) * e2, y + 1.5, Math.sin(u) * e2]; g.barre(A, B, 0.13, c); g.barre(A, C, 0.07, c); g.barre(B, C, 0.07, c); } }
      g.boule(0, 10.5, 0, 0.26, 0xff3b3b, N); for (const [x, y, t] of [[3.1, 1.4, 0.4], [-2.8, 2.4, 3.5]]) { g.cyl(x, 0.22, y, 0.1, 0.1, 1, FER, 0, 5); g.cyl(x, 1.1, y, 0.15, 0.85, 0.45, BLANC, 0, 9); g.barre([x, 1.3, y], [x, 2, y], 0.08, a); }
    },
    pagode() { let y = 0.22; for (const k of [0.8, 0.56, 0.34]) { g.prisme(mis(P, k * 0.8), y, 1.2, BLANC, 0.2); g.prisme(mis(P, k * 1.25), y + 1.2, 0.75, a, 0, a, true, mis(P, k * 0.66)); g.prisme(mis(P, k * 1.27), y + 1.14, 0.1, OR, 0.7); y += 1.95; } g.cyl(0, y, 0, 0.12, 0.02, 2, OR, 0.6, 6); },
    voile() { for (let k = 0; k < 13; k++) { const e = Math.sin((k / 13) * 1.55 + 0.05), w = 7.2 * Math.cos((k / 13.5) * 1.5); g.boite(-3.6 + e * 3.4, 0.22 + k * 0.62, 0, 0.5 + (1 - k / 13) * 3.4, 0.62, w * 0.55, k % 3 === 2 ? a : BLANC, k % 3 === 2 ? 0.7 : 0.05); } g.cyl(0.4, 8.0, 0, 0.12, 0.02, 3.4, OR, 0.5, 5); },
    couronne() { const n = 12; for (let k = 0; k < n; k++) { const t = (k / n) * 6.28319, r = 4.3, h = 2.6 + (k % 2) * 1.6; g.boite(Math.cos(t) * r, 0.22, Math.sin(t) * r, 0.5, h, 1.1, k % 2 ? a : m, 0, -t); g.boite(Math.cos(t) * r, 0.22 + h, Math.sin(t) * r, 0.56, 0.18, 1.16, OR, 0.85, -t); } g.cyl(0, 0.22, 0, 2.6, 2.6, 1, z, 0, 12); g.cyl(0, 1.22, 0, 2.3, 2.3, 0.1, a, 0.8, 12); },
  };
  T[style.nomToit]();
  if (fini) { g.cyl(0, 0.3, 0, 0.35, 0.2, 13, OR, 0.6, 6); for (let k = 0; k < 5; k++) { const t = k * 1.2566 + 1.5708; g.barre([0, 14.3, 0], [Math.cos(t) * 1.9, 14.3 + Math.sin(t) * 1.9, 0], 0.55, OR, N); g.barre([0, 14.3, 0], [0, 14.3 + Math.sin(t) * 1.9, Math.cos(t) * 1.9], 0.55, OR, N); } g.boule(0, 14.3, 0, 0.8, OR, N, 1, 1); }
  return g.finir();
}

// Grue : mât en segments, flèche et cabine
export function segmentMat() { const g = new Forme(), c = 0xffb020; for (const [x, z] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) g.boite(x, 0, z, 0.16, 3, 0.16, c); for (let k = 0; k < 4; k++) { g.repere(k * 1.5708); g.barre([-0.6, 0.05, 0.6], [0.6, 1.5, 0.6], 0.09, c); g.barre([0.6, 1.5, 0.6], [-0.6, 2.95, 0.6], 0.09, c); g.boite(0, 2.94, 0.6, 1.2, 0.08, 0.08, c); } return g.finir(); }
export function fleche(L) {
  const g = new Forme(), c = 0xffb020; g.boite(0, 0, 0, 1.7, 0.4, 1.7, 0x5a6275); g.boite(1.15, 0.4, 0.2, 1.1, 1.5, 1.3, 0xf4f1ea); g.boite(1.15, 0.9, 0.87, 0.9, 0.7, 0.05, 0x8fd8ff, 0.4); g.boite(1.72, 0.9, 0.2, 0.05, 0.7, 1, 0x8fd8ff, 0.4);
  const n = Math.round(L / 1.5), pas = L / n; for (let k = 0; k < n; k++) { const z = k * pas; for (const x of [-0.5, 0.5]) { g.barre([x, 0.7, z], [x, 0.7, z + pas], 0.13, c); g.barre([x, 0.7, z], [0, 1.7, z + pas / 2], 0.08, c); g.barre([0, 1.7, z + pas / 2], [x, 0.7, z + pas], 0.08, c); } g.barre([0, 1.7, z - pas / 2 < 0 ? 0 : z - pas / 2], [0, 1.7, z + pas / 2], 0.12, c); }
  for (const x of [-0.5, 0.5]) g.barre([x, 0.7, 0], [x, 0.7, -6], 0.14, c); g.boite(0, -0.3, -5.4, 1.5, 1.6, 1.5, 0x8a909c); g.barre([0, 0.6, 0], [0, 4.2, 0], 0.24, c); g.barre([0, 4.2, 0], [0, 1.7, L * 0.75], 0.06, 0x3a4050); g.barre([0, 4.2, 0], [0, 0.9, -5], 0.06, 0x3a4050); g.boule(0, 4.35, 0, 0.18, 0xff3b3b, N); g.boule(0, 0.8, L, 0.15, 0xff3b3b, N);
  return g.finir();
}
export function crochet(R) { const g = new Forme(), y = 4.6; for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) g.barre([x * R, 0, z * R], [0, y, 0], 0.07, 0x3a4050); g.boite(0, y, 0, 0.7, 0.5, 0.5, 0xffb020); return g.finir(); }
export function rails() { const g = new Forme(), c = 0xc8d2e0; for (const x of [-0.95, 0.95]) g.boite(x, 0, 0, 0.14, 3, 0.22, c); g.boite(0, 0, 0, 1.9, 0.12, 0.14, c); g.boite(0, 1.45, 0, 1.9, 0.07, 0.1, c); g.boite(0, 0.1, -1.1, 0.7, 0.1, 2.0, c); for (const x of [-0.95, 0.95]) g.boite(x, 1.35, 0.13, 0.06, 0.5, 0.05, 0x7fe6ff, 0.85); return g.finir(); }
export function cabine() { const g = new Forme(); g.boite(0, 0, 0, 1.6, 0.16, 1.4, 0xffc531, 0.6); g.boite(0, 2.05, 0, 1.6, 0.2, 1.4, 0xffc531, 0.6); for (const [x, z] of [[-0.75, -0.65], [0.75, -0.65], [-0.75, 0.65], [0.75, 0.65]]) g.boite(x, 0.16, z, 0.1, 1.9, 0.1, 0xffffff, 0.5); g.boite(0, 0.16, -0.66, 1.5, 1.9, 0.05, 0xfff0c8, 0.62); g.boite(0, 1.95, 0, 1.2, 0.08, 1, 0xfff6da, N); return g.finir(); }
