// Les 12 commerces (et les étages rares) vus de l'intérieur.
// Repère d'un côté : x de -3 à 3, le mur du fond est à z = 2, la vitre à z ≈ 4,9. Le couloir (z ≈ 3,4) reste libre.
import { INT as I, NEON as N, melange } from './geo.js';

const BOIS = 0xb9793f, BOISF = 0x7d4c2b, BLANC = 0xfaf6ee, NOIR = 0x2a2d3a, METAL = 0xb7c0cc, VERT = 0x4fa65a, VERTF = 0x2f7d46, OR = 0xffc531;

// Couleurs : bande (façade), mur, sol, accent, néon
export const TEINTES = {
  boulangerie: [0xf0a030, 0xffe9c9, 0xd09a5f, 0xc7672a, 0xffb347], cafe: [0x9a6238, 0xead6bb, 0x8a5a3a, 0x2f8f6b, 0xffa34d],
  restaurant: [0xe0483c, 0xf6dfd0, 0x9c5b3e, 0xc22f34, 0xff5a4a], boutique: [0xff78ac, 0xffeaf2, 0xf3d3c3, 0xb44fd0, 0xff5fb0],
  sport: [0xa4d629, 0xe7eef0, 0x4d5866, 0xff7a2e, 0xc6ff3d], bureaux: [0x4a7de0, 0xe9eef7, 0x8f9bb3, 0x2f4f9d, 0x5fa8ff],
  cinema: [0x8b3fd6, 0x4b2c66, 0x7a1f3d, 0xd62f4f, 0xd05cff], hotel: [0xb8863b, 0xf3e3cc, 0x8c2f45, 0x26566b, 0xffcf70],
  piscine: [0x1fc4d8, 0xdff7fa, 0xc9e8ea, 0xffb03b, 0x4df0ff], laboratoire: [0x35cf8d, 0xeaf6f2, 0xd2dde2, 0x3f77d9, 0x55ffb0],
  heliport: [0xff8a24, 0xdfe5ec, 0x5d6878, 0xf2c230, 0xffa640], station: [0xcfd8ee, 0x3a4470, 0x6c78a8, 0x8f7bff, 0x9d8bff],
  // Étages rares
  r_boulangerie: [0x33408f, 0x25305f, 0x5a4a86, 0xffd36b, 0xffe08a], r_cafe: [0xff9f7a, 0xffe3d6, 0xc99a72, 0x6b5bd0, 0xff9ad0],
  r_restaurant: [0x0e6fa8, 0x0f4f7d, 0x2a86a8, 0xff8a5c, 0x46e6ff], r_boutique: [0x7c3aed, 0x3b1f6b, 0x5a3a99, 0x40e0c0, 0xc58bff],
  r_sport: [0x13c4b0, 0x1f3b57, 0x2d5470, 0xff5fa2, 0x3dffe6], r_bureaux: [0x3c9a4b, 0xcfe8c5, 0x7da35e, 0x8a5a33, 0xb5ff6a],
  r_cinema: [0x1c2560, 0x141b45, 0x2b3470, 0xffd36b, 0x7fa8ff], r_hotel: [0x9fe3ff, 0xd8f4ff, 0xb5e2f5, 0x5fa8e0, 0x9fe9ff],
  r_piscine: [0xff5a2a, 0x4a2a2a, 0x5b3832, 0xffb03b, 0xff6a2a], r_laboratoire: [0x7cc142, 0xe9f3d8, 0xb9c79c, 0xd9793f, 0xa8ff4d],
  r_heliport: [0xc98a4b, 0xf2e2c4, 0x9a6b41, 0x8c3b2f, 0xffc070], r_station: [0x8dff5a, 0x24324a, 0x3a4c66, 0xd05cff, 0x9dff6a],
  v_paris: [0xc4172f, 0x5a1222, 0x7d1a2e, 0xffc531, 0xff3b4e], v_newyork: [0x2b2f66, 0x1d1f45, 0x5b3b2a, 0xffb347, 0x6aa0ff],
  v_tokyo: [0xe8738f, 0xf6ecd9, 0xcdbf95, 0xc23b2e, 0xffb3c8], v_dubai: [0xe9b44c, 0xfbe9c6, 0xe8c98f, 0x1f9a94, 0xffd87a],
  v_lune: [0x6fe0b5, 0xe8f2f7, 0x7ba06b, 0x9a7bff, 0x8dffd0], s_secret: [0xff9fd0, 0xeaf6dc, 0x86bd62, 0xffffff, 0xffb0e0],
};

// --- Petits meubles réutilisables ---------------------------------------------------
const plante = (g, x, z, h = 0.9, c = VERT) => { g.cyl(x, 0, z, 0.17, 0.22, 0.3, 0xd8794a, I, 6); g.boule(x, h * 0.62, z, h * 0.33, c, I); g.boule(x + 0.1, h * 0.95, z - 0.05, h * 0.24, melange(c, 0xffffff, 0.18), I); };
const chaise = (g, x, z, ry, c) => { g.boite(x, 0.32, z, 0.36, 0.07, 0.36, c, I, ry); g.boite(x, 0, z, 0.08, 0.32, 0.08, NOIR, I, ry); g.boite(x - Math.sin(ry) * 0.17, 0.36, z - Math.cos(ry) * 0.17, 0.36, 0.36, 0.05, c, I, ry); };
const table = (g, x, z, c, ch, nappe) => { g.cyl(x, 0, z, 0.06, 0.06, 0.55, NOIR, I, 5); g.cyl(x, 0.55, z, 0.4, 0.4, 0.07, c, I, 8, nappe ?? c); if (ch) { chaise(g, x - 0.58, z, 1.57, ch); chaise(g, x + 0.58, z, -1.57, ch); } };
const suspension = (g, x, z, c, y = 2.0) => { g.boite(x, y, z, 0.03, 2.65 - y, 0.03, NOIR, I); g.cyl(x, y - 0.18, z, 0.24, 0.07, 0.2, melange(c, NOIR, 0.35), I, 7); g.boule(x, y - 0.17, z, 0.1, melange(c, 0xffffff, 0.4), N); };
const etagere = (g, x, z, w, h, c, col, n = 3) => { g.boite(x, 0, z - 0.12, w, h, 0.08, c, I); for (let k = 0; k < n; k++) { const y = 0.25 + (k * (h - 0.25)) / n; g.boite(x, y, z + 0.05, w, 0.05, 0.36, c, I); let q = -w / 2 + 0.16, m = k; while (q < w / 2 - 0.08) { const t = 0.14 + ((m * 37) % 5) * 0.025; g.boite(x + q, y + 0.05, z + 0.05, t, 0.14 + ((m * 53) % 4) * 0.05, 0.2, col[m++ % col.length], I); q += t + 0.07; } } };
const cadre = (g, x, y, w, h, c, l = I) => { g.boite(x, y, 2.05, w + 0.1, h + 0.1, 0.05, BOISF, I); g.boite(x, y + 0.05, 2.09, w, h, 0.04, c, l); };
const canape = (g, x, z, w, ry, c) => { g.boite(x, 0.05, z, w, 0.32, 0.6, c, I, ry); g.boite(x - Math.sin(ry) * 0.25, 0.3, z - Math.cos(ry) * 0.25, w, 0.4, 0.16, melange(c, 0, 0.12), I, ry); for (const s of [-1, 1]) g.boite(x + Math.cos(ry) * s * w * 0.5, 0.05, z - Math.sin(ry) * s * w * 0.5, 0.14, 0.48, 0.62, melange(c, 0, 0.2), I, ry); };
const comptoir = (g, x, z, w, c, haut) => { g.boite(x, 0, z, w, 0.7, 0.5, c, I); g.boite(x, 0.7, z, w + 0.1, 0.07, 0.6, haut, I); };
const lit = (g, x, z, c, ry = 0) => { g.boite(x, 0, z, 1.15, 0.28, 1.5, BOIS, I, ry); g.boite(x, 0.28, z, 1.08, 0.16, 1.42, BLANC, I, ry); const s = Math.sin(ry), q = Math.cos(ry); g.boite(x + s * 0.22, 0.42, z + q * 0.22, 1.12, 0.06, 0.98, c, I, ry); g.boite(x - s * 0.52, 0.44, z - q * 0.52, 0.8, 0.12, 0.3, 0xffffff, I, ry); g.boite(x - s * 0.76, 0, z - q * 0.76, 1.25, 0.9, 0.08, melange(c, 0, 0.3), I, ry); };
const lustre = (g, x, z) => { g.boite(x, 2.1, z, 0.03, 0.6, 0.03, OR, I); g.cyl(x, 2.02, z, 0.05, 0.42, 0.1, OR, I, 8); for (let k = 0; k < 6; k++) g.boule(x + Math.cos(k) * 0.36, 2.2, z + Math.sin(k) * 0.36, 0.07, 0xfff0c0, N); };
const ecran = (g, x, y, z, w, h, c) => { g.boite(x, y, z, w, h, 0.05, NOIR, I); g.boite(x, y + 0.03, z + 0.03, w - 0.06, h - 0.06, 0.02, c, 0.72); };
const chat = (g, x, y, z, c, ry = 0) => { g.boite(x, y, z, 0.17, 0.17, 0.34, c, I, ry); const s = Math.sin(ry), q = Math.cos(ry); g.boite(x + s * 0.2, y + 0.12, z + q * 0.2, 0.19, 0.17, 0.16, c, I, ry); g.cyl(x + s * 0.2 + q * 0.06, y + 0.28, z + q * 0.2 - s * 0.06, 0.05, 0, 0.09, c, I, 4); g.cyl(x + s * 0.2 - q * 0.06, y + 0.28, z + q * 0.2 + s * 0.06, 0.05, 0, 0.09, c, I, 4); g.barre([x - s * 0.17, y + 0.1, z - q * 0.17], [x - s * 0.3, y + 0.42, z - q * 0.3], 0.05, c, I); };
const poisson = (g, x, y, z, c, r = 0.14) => { g.boule(x, y, z, r, c, 0.6, 0.7); g.cyl(x - r * 1.5, y - 0.02, z, r * 0.6, 0.02, 0.05, c, 0.6, 3); };
const palmier = (g, x, z, h = 1.7) => { g.cyl(x, 0, z, 0.1, 0.06, h, 0xa9774a, I, 5); for (let k = 0; k < 6; k++) g.barre([x, h, z], [x + Math.cos(k * 1.05) * 0.62, h - 0.12 + (k % 2) * 0.12, z + Math.sin(k * 1.05) * 0.62], 0.1, k % 2 ? VERT : VERTF, I); };

// --- Les 12 commerces -------------------------------------------------------------------
const PAINS = [0xd9964a, 0xe9b566, 0xb9702f, 0xf2cf8e];
export const DECORS = {
  boulangerie(g, k, p, al, T) {
    if (k % 2 === 0) {
      etagere(g, 0, 2.25, 3.4, 1.75, BOIS, PAINS, 4); comptoir(g, 0, 2.95, 2.6, T[3], BLANC);
      for (let i = 0; i < 6; i++) g.boule(-1 + i * 0.4, 0.86, 2.95, 0.13, PAINS[i % 4], I, 0.6);
      g.boite(-2.2, 0, 4.4, 0.7, 0.5, 0.5, BOIS, I); for (let i = 0; i < 4; i++) g.barre([-2.42 + i * 0.14, 0.4, 4.4], [-2.45 + i * 0.16, 1.1, 4.4], 0.1, PAINS[i], I);
      table(g, 1.7, 4.35, BLANC, p > 0 ? T[3] : BOIS);
    } else {
      g.boite(-1.1, 0, 2.4, 1.5, 1.7, 0.7, 0xc9705a, I); g.boite(-1.1, 0.55, 2.76, 0.9, 0.45, 0.04, 0xff8a2a, N); g.boite(-1.1, 1.7, 2.35, 0.5, 0.95, 0.4, 0xb5604c, I);
      g.boite(1.2, 0, 2.6, 1.8, 0.65, 0.7, BOIS, I); g.boule(0.9, 0.78, 2.6, 0.2, 0xf7e6c4, I, 0.6); g.boule(1.5, 0.75, 2.65, 0.16, 0xf7e6c4, I, 0.6);
      for (let i = 0; i < 3; i++) { g.cyl(-2 + i * 0.5, 0, 4.4, 0.2, 0.17, 0.45, BLANC, I, 7); }
      if (p > 1) { g.cyl(1.6, 0, 4.35, 0.32, 0.3, 0.6, BLANC, I, 8); for (let j = 0; j < 3; j++) g.cyl(1.6, 0.6 + j * 0.2, 4.35, 0.36 - j * 0.1, 0.36 - j * 0.1, 0.2, [0xffd0dc, BLANC, 0xffb0c4][j], I, 9); }
    }
  },
  cafe(g, k, p, al, T) {
    if (k === 0) {
      comptoir(g, 0, 2.95, 3.2, BOISF, 0xe9c79a); g.boite(-0.9, 0.77, 2.9, 0.7, 0.45, 0.4, METAL, I); g.boite(-0.9, 1.02, 3.12, 0.5, 0.1, 0.04, 0xff5a3a, N);
      for (let i = 0; i < 5; i++) g.cyl(0.1 + i * 0.25, 0.77, 3, 0.07, 0.09, 0.14, BLANC, I, 6);
      etagere(g, 0, 2.2, 3.2, 1.9, BOISF, [0x7b4a2e, BLANC, T[3], 0xd9b27a], 3);
      for (let i = 0; i < 3; i++) { g.cyl(-1 + i, 0, 3.75, 0.05, 0.05, 0.5, NOIR, I, 5); g.cyl(-1 + i, 0.5, 3.75, 0.2, 0.2, 0.08, T[3], I, 7); }
    } else {
      table(g, -1.7, 4.3, 0xe9c79a, T[3]); table(g, 1.5, 4.3, 0xe9c79a, T[3]); g.cyl(-1.6, 0.62, 4.25, 0.06, 0.08, 0.12, BLANC, I, 6); g.cyl(1.6, 0.62, 4.35, 0.06, 0.08, 0.12, BLANC, I, 6);
      if (k === 2) { canape(g, 0, 2.5, 2.2, 0, 0xc9793f); cadre(g, 0, 1.2, 1.1, 0.7, T[3]); } else { g.boite(0, 0.9, 2.08, 2.6, 1.3, 0.05, 0x2f4238, I); for (let i = 0; i < 4; i++) g.boite(-0.3 + (i % 2) * 0.2, 1.15 + i * 0.24, 2.13, 1.4 - i * 0.2, 0.05, 0.02, BLANC, 0.6); }
      if (p > 0) plante(g, 2.6, 2.5, 1.2);
    }
  },
  restaurant(g, k, p, al, T) {
    if (k === 0) {
      comptoir(g, 0, 2.95, 3.6, METAL, 0x8f9aa8); g.boite(-1, 0.77, 2.9, 0.8, 0.06, 0.4, NOIR, I); for (let i = 0; i < 3; i++) g.cyl(-1.2 + i * 0.75, 0.8, 2.9, 0.18, 0.2, 0.2, i % 2 ? 0xd98a4a : METAL, I, 7);
      g.boite(-0.4, 1.9, 2.5, 2.2, 0.7, 0.8, METAL, I); g.boite(1.5, 0.77, 2.9, 0.5, 0.3, 0.3, T[3], I);
    } else {
      for (const x of [-1.8, 0, 1.8]) { table(g, x, 4.25, BLANC, k % 2 ? T[3] : BOISF, k % 2 ? 0xffffff : T[3]); g.cyl(x, 0.62, 4.25, 0.03, 0.03, 0.2, p > 1 ? OR : METAL, I, 5); g.boule(x, 0.87, 4.25, 0.05, 0xffd890, N); }
      if (k === 1) etagere(g, 0, 2.25, 3.2, 1.9, BOISF, [0x6b1f2f, 0x2f5a35, 0x8a3a2a, 0xc9a04a], 4); else { canape(g, -1.2, 2.5, 1.8, 0, T[3]); canape(g, 1.2, 2.5, 1.8, 0, T[3]); cadre(g, 0, 1.3, 1.3, 0.7, 0xf2b25a); }
    }
  },
  boutique(g, k, p, al, T) {
    const V = [0xff6f91, 0x5ab0ff, 0xffc75f, 0x7bdc9b, 0xc58bff, BLANC];
    if (k % 2 === 0) {
      for (const x of [-1.7, 1.7]) { g.barre([x - 0.7, 1.35, 2.45], [x + 0.7, 1.35, 2.45], 0.05, OR, I); g.boite(x - 0.7, 0, 2.45, 0.05, 1.35, 0.3, OR, I); g.boite(x + 0.7, 0, 2.45, 0.05, 1.35, 0.3, OR, I); for (let i = 0; i < 6; i++) g.boite(x - 0.5 + i * 0.2, 0.6, 2.45, 0.1, 0.72, 0.42, V[(i + k) % 6], I); }
      cadre(g, 0, 0.5, 0.8, 1.6, 0xcfe6f2);
      for (const x of [-1.9, 0, 1.9]) { g.cyl(x, 0, 4.4, 0.4, 0.4, 0.14, BLANC, I, 9); g.cyl(x, 0.14, 4.4, 0.05, 0.05, 0.3, OR, I, 5); g.cyl(x, 0.4, 4.4, 0.3, 0.14, 0.5, V[Math.floor(al() * 5)], I, 7); g.boite(x, 0.88, 4.4, 0.32, 0.4, 0.2, V[Math.floor(al() * 5)], I); g.boule(x, 1.45, 4.4, 0.13, 0xf3dcc6, I); }
    } else {
      etagere(g, 0, 2.25, 4, 1.8, BLANC, V, 4); comptoir(g, 0.2, 4.4, 1.5, T[3], BLANC); g.boite(0.6, 0.77, 4.4, 0.3, 0.25, 0.25, NOIR, I);
      for (let i = 0; i < 3; i++) g.boite(-2.2 + i * 0.36, 0, 4.4, 0.28, 0.42 + i * 0.08, 0.2, V[i], I);
      if (p > 0) canape(g, 2.1, 4.3, 0.9, 3.14, 0xff9fc4);
    }
  },
  sport(g, k, p, al, T) {
    if (k % 2 === 0) {
      for (const x of [-1.9, 0, 1.9]) { g.boite(x, 0.05, 4.2, 0.7, 0.16, 1.1, NOIR, I); g.boite(x, 0.21, 4.2, 0.5, 0.02, 1.0, 0x6a7685, I); g.boite(x - 0.3, 0.2, 4.6, 0.06, 0.95, 0.06, T[3], I); g.boite(x + 0.3, 0.2, 4.6, 0.06, 0.95, 0.06, T[3], I); g.boite(x, 1.05, 4.6, 0.66, 0.26, 0.08, NOIR, I); g.boite(x, 1.09, 4.55, 0.4, 0.16, 0.02, T[4], N); }
      g.boite(0, 0.35, 2.12, 4.2, 1.7, 0.05, 0xbcd6e4, 0.42);
    } else {
      g.boite(0, 0, 2.4, 3, 0.75, 0.4, NOIR, I); for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) g.tube(-1.25 + i * 0.5, 0.42 + r * 0.4, 2.55, 0.12, 0.3, [T[3], T[0], METAL][i % 3], I);
      g.boite(-1.6, 0.25, 4.25, 0.4, 0.14, 1.1, T[3], I); g.boite(-1.6, 0, 4.25, 0.1, 0.25, 0.8, NOIR, I); g.barre([-2.3, 0.95, 4.5], [-0.9, 0.95, 4.5], 0.06, METAL, I); for (const x of [-2.25, -0.95]) g.tube(x, 0.95, 4.5, 0.27, 0.12, NOIR, I, 8);
      g.barre([1.7, 1.6, 4.2], [1.7, 2.65, 4.2], 0.05, NOIR, I); g.cyl(1.7, 0.7, 4.2, 0.24, 0.24, 0.95, T[3], I, 8);
      if (p > 0) { g.boule(0.5, 0.33, 4.4, 0.33, T[0], I, 1, 1); g.boite(0, 1.3, 2.1, 2.4, 0.5, 0.05, T[0], I); }
    }
  },
  bureaux(g, k, p, al, T) {
    if (k === 2) {
      g.boite(0, 0.55, 4.1, 3.2, 0.08, 0.9, BOIS, I); g.boite(-1.1, 0, 4.1, 0.1, 0.55, 0.6, NOIR, I); g.boite(1.1, 0, 4.1, 0.1, 0.55, 0.6, NOIR, I); for (let i = 0; i < 3; i++) { chaise(g, -1 + i, 3.5, 0, T[3]); }
      ecran(g, 0, 0.95, 2.1, 2.4, 1.2, 0x7fc4ff); g.boite(-0.5, 1.15, 2.16, 0.2, 0.4, 0.02, OR, N); g.boite(-0.1, 1.15, 2.16, 0.2, 0.65, 0.02, 0x6affb0, N); g.boite(0.3, 1.15, 2.16, 0.2, 0.85, 0.02, 0xff7a9a, N);
    } else {
      for (const x of [-1.8, 0, 1.8]) { g.boite(x, 0.52, 4.25, 1.3, 0.07, 0.65, p > 1 ? BOIS : BLANC, I); g.boite(x - 0.55, 0, 4.25, 0.06, 0.52, 0.55, METAL, I); g.boite(x + 0.55, 0, 4.25, 0.06, 0.52, 0.55, METAL, I); ecran(g, x, 0.72, 4.4, 0.6, 0.38, 0x9fd8ff); g.boite(x, 0.72, 4.45, 0.58, 0.36, 0.02, 0x9fd8ff, 0.72); g.boite(x, 0.59, 4.4, 0.08, 0.15, 0.08, NOIR, I); chaise(g, x, 3.78, 0, T[(k + 1) % 2 ? 3 : 0]); }
      etagere(g, k === 1 ? -1.4 : 1.4, 2.25, 1.9, 1.8, BLANC, [T[3], 0xffb347, 0xe0483c, 0x57b894], 4); g.boite(k === 1 ? 1.4 : -1.4, 0, 2.35, 0.7, 1.15, 0.5, METAL, I); g.boite(k === 1 ? 1.4 : -1.4, 1.15, 2.35, 0.5, 0.25, 0.35, 0x8ad4ff, 0.6);
      if (p > 0) plante(g, k === 1 ? 2.5 : -2.5, 2.6, 1.3);
    }
  },
  cinema(g, k, p, al, T) {
    if (k === 0 || k === 2) {
      g.boite(0, 0.55, 2.12, 4.4, 1.75, 0.06, NOIR, I); g.boite(0, 0.63, 2.17, 4.2, 1.6, 0.03, k ? 0x8fd0ff : 0xffcf8a, 0.78); g.boule(-0.7, 1.2, 2.25, 0.36, k ? 0xffe08a : 0xff6f5a, 0.8); g.boite(0.9, 0.63, 2.21, 1.3, 0.6, 0.03, k ? 0x3b6f5a : 0x7a3f6a, 0.65);
      for (const s of [-2.45, 2.45]) g.boite(s, 0, 2.3, 0.4, 2.4, 0.3, T[3], I);
      for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) { const x = -1.8 + i * 0.9, z = 3.95 + r * 0.6, y = r * 0.12; if (y) g.boite(x, 0, z, 0.9, y, 0.6, 0x4a1a30, I); g.boite(x, y + 0.12, z, 0.6, 0.2, 0.4, T[3], I); g.boite(x, y + 0.2, z + 0.2, 0.6, 0.5, 0.12, melange(T[3], 0, 0.18), I); }
    } else {
      comptoir(g, 0, 2.8, 2.6, T[3], OR); g.boite(-0.6, 0.77, 2.8, 0.7, 0.85, 0.45, 0xfff1c9, 0.7); g.boite(-0.6, 1.62, 2.8, 0.8, 0.14, 0.55, T[3], I); for (let i = 0; i < 4; i++) { g.cyl(0.3 + i * 0.24, 0.77, 2.85, 0.07, 0.1, 0.24, i % 2 ? T[3] : BLANC, I, 6); }
      for (const x of [-2.1, 2.1]) cadre(g, x, 0.8, 0.8, 1.2, x < 0 ? 0xffb347 : 0x57c7ff, 0.66);
      g.boite(0, 1.95, 2.15, 2.8, 0.5, 0.1, NOIR, I); for (let i = 0; i < 8; i++) g.boule(-1.22 + i * 0.35, 1.93, 2.24, 0.06, 0xffe39a, N);
      for (const x of [-1.7, 1.7]) { g.cyl(x, 0, 4.3, 0.12, 0.05, 0.65, OR, I, 6); } g.barre([-1.7, 0.6, 4.3], [1.7, 0.6, 4.3], 0.07, T[3], I);
    }
  },
  hotel(g, k, p, al, T) {
    if (k === 0) {
      comptoir(g, 0, 2.95, 2.4, BOISF, OR); g.cyl(0.8, 0.77, 2.95, 0.09, 0.03, 0.12, OR, I, 7); etagere(g, 0, 2.2, 2.4, 1.6, BOISF, [OR, 0xe9d8b0], 3);
      canape(g, -1.7, 4.3, 1.4, 3.14, T[3]); canape(g, 1.7, 4.3, 1.4, 3.14, T[3]); g.boite(0, 0, 4.3, 0.7, 0.3, 0.5, OR, I); for (let i = 0; i < 2; i++) g.boite(-0.15 + i * 0.35, 0.3, 4.3, 0.28, 0.25, 0.2, i ? 0xb5563b : 0x3d6f80, I);
    } else {
      lit(g, -1.55, 3.05, T[3]); lit(g, 1.55, 3.05, k === 2 ? 0x2f7d8a : 0xb8863b); g.boite(0, 0, 3.0, 0.1, 2.65, 1.9, T[1], I); g.boite(0, 0, 4.1, 0.1, 2.65, 0.3, T[1], I);
      for (const x of [-0.55, 0.55]) { g.boite(x, 0, 2.3, 0.4, 0.4, 0.36, BOISF, I); g.cyl(x, 0.42, 2.3, 0.05, 0.05, 0.2, OR, I, 5); g.cyl(x, 0.6, 2.3, 0.17, 0.11, 0.2, 0xffe2a8, N, 7); }
      cadre(g, -1.55, 1.3, 0.9, 0.55, 0x8fc9d9); cadre(g, 1.55, 1.3, 0.9, 0.55, 0xf0a67a); if (p > 0) { chaise(g, -2.2, 4.4, 2.6, T[3]); chaise(g, 2.2, 4.4, -2.6, T[3]); }
    }
  },
  piscine(g, k, p, al, T) {
    if (k % 2 === 0) {
      g.boite(0, 0, 3.0, 5.2, 0.45, 0.2, BLANC, I); g.boite(0, 0, 4.72, 5.2, 0.42, 0.16, BLANC, I); g.boite(-2.65, 0, 3.86, 0.16, 0.45, 1.9, BLANC, I); g.boite(2.65, 0, 3.86, 0.16, 0.45, 1.9, BLANC, I);
      g.boite(0, 0.02, 3.86, 5.1, 0.32, 1.6, T[4] === 0xff6a2a ? 0xff5a1f : 0x35c9e8, 0.62); for (let i = 0; i < 2; i++) for (let j = 0; j < 9; j++) g.boite(-2.3 + j * 0.57, 0.33, 3.6 + i * 0.55, 0.18, 0.07, 0.09, j % 2 ? 0xff5a4a : BLANC, I);
      if (k === 0) { g.boite(-2.1, 0.45, 2.75, 0.3, 1.1, 0.3, METAL, I); g.boite(-2.1, 1.5, 3.2, 0.45, 0.07, 1.4, T[3], I); }
      else { g.barre([2.0, 1.7, 2.4], [2.0, 0.45, 3.6], 0.45, 0xff6f91, I); g.boite(2.0, 0, 2.35, 0.55, 1.75, 0.3, 0xffd05a, I); }
      if (p > 0) { g.cyl(0.9, 0.32, 4.1, 0.34, 0.34, 0.12, 0xff7ab8, I, 9); g.cyl(0.9, 0.33, 4.1, 0.18, 0.18, 0.13, 0x35c9e8, 0.62, 9); }
    } else {
      for (const x of [-1.8, 0, 1.8]) { g.boite(x, 0.2, 4.25, 0.55, 0.1, 1.05, BLANC, I); g.boite(x, 0.26, 3.75, 0.55, 0.45, 0.1, x ? T[3] : 0x57b8ff, I); g.boite(x, 0.3, 4.3, 0.5, 0.03, 0.8, x ? T[3] : 0x57b8ff, I); }
      for (const x of [-0.9, 0.9]) { g.cyl(x, 0, 4.4, 0.04, 0.04, 1.5, METAL, I, 5); g.cyl(x, 1.45, 4.4, 0.7, 0.04, 0.32, x < 0 ? 0xff6f5a : 0x43c59e, I, 8); }
      comptoir(g, 0, 2.6, 2, 0xe3b778, 0x9a6b3a); for (let i = 0; i < 4; i++) g.cyl(-0.6 + i * 0.4, 0.77, 2.6, 0.05, 0.09, 0.2, [0xff8a5a, 0xffd05a, 0x7be0a0, 0xff7ab8][i], 0.6, 6);
      palmier(g, -2.5, 2.7); palmier(g, 2.5, 2.7);
    }
  },
  laboratoire(g, k, p, al, T) {
    if (k % 2 === 0) {
      for (const x of [-1.6, 0, 1.6]) { g.cyl(x, 0, 2.55, 0.45, 0.45, 0.25, NOIR, I, 9); g.cyl(x, 0.25, 2.55, 0.36, 0.36, 1.45, [0x55ffb0, 0x6ab8ff, 0xff8ad8][(x + 1.6) / 1.6 | 0], 0.68, 9); g.boule(x, 0.95, 2.6, 0.2, BLANC, 0.6); g.cyl(x, 1.7, 2.55, 0.45, 0.4, 0.25, METAL, I, 9); }
      for (const x of [-1.6, 1.3]) { g.boite(x, 0.6, 4.3, 1.9, 0.08, 0.65, BLANC, I); g.boite(x, 0, 4.3, 1.6, 0.6, 0.4, METAL, I); for (let i = 0; i < 4; i++) { const c = [0x55ffb0, 0xffc531, 0xff6f91, 0x6ab8ff][i]; g.cyl(x - 0.7 + i * 0.42, 0.68, 4.3, 0.12, 0.03, 0.26, c, 0.68, 7); } }
    } else {
      ecran(g, 0, 0.9, 2.1, 3.2, 1.3, 0x11384a); for (let i = 0; i < 9; i++) g.boite(-1.3 + i * 0.32, 1.35 + Math.sin(i * 1.1) * 0.28, 2.17, 0.24, 0.09, 0.02, 0x55ffb0, N);
      g.boite(0, 0, 4.25, 2.6, 0.62, 0.6, METAL, I); g.boite(-0.7, 0.62, 4.2, 0.1, 0.4, 0.1, NOIR, I); g.barre([-0.7, 1.0, 4.2], [-0.4, 0.8, 4.2], 0.1, NOIR, I); g.boite(0.5, 0.62, 4.25, 0.7, 0.32, 0.4, BLANC, I); g.boite(0.5, 0.7, 4.47, 0.5, 0.12, 0.02, T[3], N);
      if (p > 0) { g.cyl(2.3, 0, 4.2, 0.3, 0.3, 0.9, BLANC, I, 8); g.boule(2.3, 1.1, 4.2, 0.26, BLANC, I, 1, 1); g.boite(2.3, 1.08, 4.42, 0.3, 0.1, 0.08, 0x57c7ff, N); }
    }
  },
  heliport(g, k, p, al, T) {
    if (k === 0) { // petit hélicoptère garé
      g.boule(0, 0.75, 3.7, 0.62, T[0], I, 0.85, 1); g.boule(0.25, 0.85, 3.85, 0.48, 0x9fdcf5, 0.6, 0.8, 1); g.barre([-0.4, 0.9, 3.6], [-2.0, 1.15, 3.5], 0.2, T[0], I); g.boite(-2.0, 1.0, 3.5, 0.12, 0.6, 0.3, T[3], I); g.cyl(0, 1.25, 3.7, 0.05, 0.05, 0.25, NOIR, I, 5); g.boite(0, 1.5, 3.7, 3.4, 0.04, 0.16, NOIR, I, 0.35); g.boite(0, 1.5, 3.7, 0.16, 0.04, 2.2, NOIR, I, 0.35); g.barre([-0.6, 0.08, 4.1], [0.7, 0.08, 4.1], 0.08, METAL, I); g.barre([-0.6, 0.08, 3.3], [0.7, 0.08, 3.3], 0.08, METAL, I);
    } else if (k === 2) {
      g.boite(0, 0.8, 2.12, 3.8, 1.2, 0.08, NOIR, I); for (let r = 0; r < 4; r++) { g.boite(-0.9, 0.9 + r * 0.27, 2.18, 1.5, 0.12, 0.02, OR, N); g.boite(0.9, 0.9 + r * 0.27, 2.18, 0.9, 0.12, 0.02, r % 2 ? 0x6affa0 : 0xff6a5a, N); }
      for (const x of [-1.7, 0, 1.7]) { g.boite(x, 0.28, 4.3, 1.3, 0.1, 0.5, T[3], I); g.boite(x, 0.35, 4.06, 1.3, 0.45, 0.08, T[3], I); g.boite(x, 0, 4.3, 0.9, 0.28, 0.1, METAL, I); }
    } else {
      comptoir(g, 0, 2.8, 2.6, T[0], BLANC); g.boite(0, 1.6, 2.1, 2.2, 0.5, 0.06, T[0], I); for (let i = 0; i < 3; i++) g.boite(-0.8 + i * 0.8, 0.77, 2.75, 0.4, 0.3, 0.05, 0x9fd8ff, 0.7);
      g.boite(0, 0.35, 4.35, 3.6, 0.1, 0.6, NOIR, I); for (let i = 0; i < 4; i++) g.boite(-1.3 + i * 0.85, 0.45, 4.35, 0.5, 0.34 + (i % 2) * 0.1, 0.34, [0xe0483c, 0x3d8bff, 0xffc531, 0x43c59e][i], I);
    }
  },
  station(g, k, p, al, T) {
    if (k % 2 === 0) {
      g.boite(0, 0, 2.5, 3.6, 0.7, 0.5, 0xe8ecf7, I); g.boite(0, 0.7, 2.4, 3.4, 0.12, 0.4, 0x55607f, I); for (let i = 0; i < 9; i++) g.boite(-1.4 + i * 0.35, 0.82, 2.5, 0.16, 0.05, 0.12, [0xff5a6a, 0x55ffb0, 0xffc531][i % 3], N);
      ecran(g, 0, 1.15, 2.1, 3.4, 1.1, 0x131a40); g.boule(-0.6, 1.7, 2.2, 0.32, 0x4aa8ff, 0.75, 1, 1); g.boule(0.7, 1.8, 2.2, 0.15, 0xe5e0d0, 0.75); for (let i = 0; i < 8; i++) g.boite(-1.5 + ((i * 0.77) % 3), 1.25 + ((i * 0.37) % 0.9), 2.17, 0.04, 0.04, 0.02, 0xffffff, N);
      for (const x of [-1.6, 1.6]) { g.cyl(x, 0, 4.2, 0.5, 0.5, 0.2, 0x55607f, I, 10); g.cyl(x, 0.2, 4.2, 0.42, 0.42, 0.04, T[4], N, 10); g.cyl(x, 0.24, 4.2, 0.36, 0.36, 1.3, 0xa99bff, 0.56, 10); }
    } else {
      for (const x of [-1.9, 1.9]) { g.boite(x, 0.1, 2.5, 1.0, 1.9, 0.6, 0xe8ecf7, I); g.boite(x, 0.35, 2.82, 0.7, 1.35, 0.03, 0x8fd8ff, 0.7); }
      g.cyl(0, 0, 2.6, 0.55, 0.55, 0.2, 0x55607f, I, 10); for (let i = 0; i < 3; i++) g.boule(0, 0.75 + i * 0.4, 2.6, 0.25 - i * 0.05, T[4], N);
      g.boite(0, 0.55, 4.3, 3.4, 0.1, 0.6, 0xe8ecf7, I); g.boite(0, 0, 4.3, 0.3, 0.55, 0.4, 0x55607f, I); for (let i = 0; i < 5; i++) { g.cyl(-1.3 + i * 0.65, 0.65, 4.3, 0.16, 0.16, 0.12, 0x55607f, I, 7); g.boule(-1.3 + i * 0.65, 0.95, 4.3, 0.18, [VERT, 0x9affc0, 0xff9ad8][i % 3], 0.55); }
    }
  },
};

// --- Ce que les étages rares ajoutent en plus -----------------------------------------------
const etoiles = (g, al, c = 0xfff2b0, n = 9) => { for (let i = 0; i < n; i++) g.boule(-2.6 + al() * 5.2, 1.7 + al() * 0.85, 2.4 + al() * 2.1, 0.05 + al() * 0.05, c, N); };
const RARES = {
  r_boulangerie(g, k, al) { etoiles(g, al); if (k === 0) { g.boule(2, 2.1, 3.8, 0.35, 0xfff0b0, N, 1, 1); } },
  r_cafe(g, k, al) { for (let i = 0; i < 4; i++) chat(g, -2.4 + i * 1.5 + al() * 0.4, i % 2 ? 0 : 0.62, i % 2 ? 3.7 : 4.3, [0xf2a65a, 0x4a4a55, 0xf4efe6, 0xb5835a][(i + k) % 4], al() * 6); g.cyl(2.7, 0, 4.4, 0.14, 0.14, 1.7, 0xd9b27a, I, 7); g.cyl(2.7, 1.7, 4.4, 0.4, 0.4, 0.1, 0xff9ad0, I, 8); chat(g, 2.7, 1.8, 4.4, 0x4a4a55, 3); },
  r_restaurant(g, k, al) { for (let i = 0; i < 9; i++) poisson(g, -2.6 + al() * 5.2, 1.2 + al() * 1.3, 2.5 + al() * 2.1, [0xff8a3c, 0xffd23f, 0xff5f9e, 0xf4f7ff][i % 4], 0.11 + al() * 0.09); for (let i = 0; i < 4; i++) g.barre([-2.6 + i * 1.7, 0, 2.2], [-2.4 + i * 1.7, 1.2 + al(), 2.3], 0.12, i % 2 ? 0xff6f91 : 0x2fbf8a, I); },
  r_boutique(g, k, al) { etoiles(g, al, 0xc58bff, 8); g.cyl(2.4, 0, 3.0, 0.4, 0.45, 0.4, NOIR, I, 9); g.cyl(2.4, 0.38, 3.0, 0.36, 0.36, 0.06, 0x40e0c0, N, 9); for (let i = 0; i < 3; i++) g.boule(2.4 + al() * 0.3 - 0.15, 0.7 + i * 0.3, 3.0, 0.1, 0x7affe0, N); },
  r_sport(g, k, al) { for (let i = 0; i < 5; i++) g.boule(-2.4 + i * 1.2, 1.5 + al() * 0.8, 3 + al() * 1.4, 0.2, [0xff5fa2, 0x3dffe6, 0xffd23f][i % 3], 0.75, 1, 1); },
  r_bureaux(g, k, al) { for (let i = 0; i < 4; i++) plante(g, -2.6 + i * 1.7, k % 2 ? 2.6 : 4.6, 1 + al() * 0.7, i % 2 ? VERT : VERTF); for (let i = 0; i < 9; i++) g.barre([-2.7 + i * 0.66, 2.65, 4.5], [-2.7 + i * 0.66, 1.7 + al() * 0.7, 4.5], 0.1, i % 2 ? VERT : 0x7cc142, I); },
  r_cinema(g, k, al) { etoiles(g, al, 0xffffff, 14); },
  r_hotel(g, k, al) { for (let i = 0; i < 8; i++) { const h = 0.3 + al() * 0.6; g.cyl(-2.7 + i * 0.77, 2.65 - h, 4.4, 0, 0.12, h, 0xc9f1ff, 0.6, 5); } for (const x of [-2.6, 2.6]) { g.cyl(x, 0, 4.3, 0.3, 0.05, 1.2, 0xbfeaff, 0.6, 5); } if (k === 1) { g.boule(0, 0.3, 4.5, 0.3, 0xffffff, I, 1, 1); g.boule(0, 0.75, 4.5, 0.2, 0xffffff, I, 1, 1); g.cyl(0, 0.76, 4.68, 0.04, 0, 0.05, 0xff8a3c, I, 4); } },
  r_piscine(g, k, al) { g.cyl(0, 0, 2.35, 0.9, 0.3, 1.5, 0x5a3a33, I, 7); g.cyl(0, 1.45, 2.35, 0.3, 0.3, 0.1, 0xff6a2a, N, 7); for (let i = 0; i < 4; i++) g.boule(-0.4 + i * 0.25, 1.8 + al() * 0.5, 2.5, 0.08, 0xffb03b, N); },
  r_laboratoire(g, k, al) { const x = 1.9, c = [0x6fbf4a, 0xd9793f, 0x5aa9d6, 0xb58bd9][k]; g.boule(x, 0.75, 3.7, 0.4, c, I, 0.9, 1); g.barre([x + 0.2, 0.9, 3.7], [x + 0.55, 1.6, 3.7], 0.22, c, I); g.boule(x + 0.68, 1.7, 3.7, 0.22, c, I); g.barre([x - 0.3, 0.7, 3.7], [x - 1.1, 0.4, 3.7], 0.18, c, I); for (const q of [-0.2, 0.2]) for (const z of [3.5, 3.9]) g.boite(x + q, 0, z, 0.14, 0.5, 0.14, c, I); },
  r_heliport(g, k, al) { if (k % 2) return; g.boule(0, 1.9, 4.1, 0.55, 0xe0483c, I, 0.75, 1); g.boite(0, 1.25, 4.1, 0.6, 0.2, 0.3, BOIS, I); g.boite(-0.62, 1.8, 4.1, 0.3, 0.3, 0.05, 0xffc531, I); },
  r_station(g, k, al) { for (const x of [-1, 1.2]) { g.cyl(x, 0, 3.9, 0.2, 0.14, 0.55, 0x8dff5a, 0.55, 7); g.boule(x, 0.8, 3.9, 0.3, 0x8dff5a, 0.55, 0.85, 1); for (const e of [-0.12, 0.12]) g.boule(x + e, 0.84, 4.14, 0.08, 0x101820, I, 1.4); g.barre([x, 1, 3.9], [x + 0.12, 1.4, 3.9], 0.04, 0x8dff5a, I); g.boule(x + 0.12, 1.43, 3.9, 0.07, 0xff6af0, N); } },
  v_paris(g, k, al) { if (k % 2 === 0) { g.cyl(0, 0, 2.7, 0.75, 0.45, 1.5, 0xc4172f, I, 8); g.cyl(0, 1.5, 2.7, 0.5, 0.1, 0.4, NOIR, I, 8); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.5; g.barre([0, 1.4, 3.25], [Math.cos(a) * 1.15, 1.4 + Math.sin(a) * 1.1, 3.3], 0.16, 0xffe39a, N); } } for (const x of [-2.6, 2.6]) g.boite(x, 0, 2.6, 0.5, 2.6, 0.4, 0xa3122a, I); },
  v_newyork(g, k, al) { if (k % 2 === 0) { g.boite(0, 0, 3.0, 3.4, 0.2, 1.5, BOISF, I); g.boite(-0.9, 0.2, 2.9, 1.2, 0.75, 0.8, NOIR, I); g.boite(-0.9, 0.72, 3.4, 1.1, 0.06, 0.25, BLANC, I); g.boite(0.9, 0.3, 3.1, 0.4, 0.8, 0.2, 0xb5703a, I); g.boite(0.9, 1.1, 3.1, 0.08, 0.7, 0.06, BOISF, I); g.cyl(1.8, 0.2, 2.9, 0.35, 0.35, 0.4, 0xc4172f, I, 9); } g.boite(0, 1.9, 2.12, 2.4, 0.08, 0.05, 0xff5fa2, N); g.boite(0, 2.15, 2.12, 1.6, 0.08, 0.05, 0x6aa0ff, N); },
  v_tokyo(g, k, al) { if (k % 2 === 0) { g.boite(0, 0, 3.9, 5, 0.06, 1.5, 0xf3ead0, I); for (let i = 0; i < 5; i++) g.boite(0, 0.06, 3.35 + i * 0.28, 4.8, 0.03, 0.06, 0xd9ccaa, I); g.boule(-1.2, 0.2, 4.0, 0.35, 0x7d848c, I, 0.7); g.boule(1.5, 0.15, 4.2, 0.24, 0x8f969e, I, 0.7); g.barre([0.4, 0, 2.7], [0.7, 1.3, 2.8], 0.14, BOISF, I); for (let i = 0; i < 5; i++) g.boule(0.3 + al() * 1.1, 1.35 + al() * 0.6, 2.7 + al() * 0.4, 0.32, 0xffb7cc, I); } else { for (const x of [-1, 1]) g.boite(x, 0, 2.6, 0.22, 1.9, 0.22, 0xd8402f, I); g.boite(0, 1.9, 2.6, 2.9, 0.18, 0.28, 0xd8402f, I); g.boite(0, 1.5, 2.6, 2.2, 0.12, 0.18, 0xd8402f, I); for (const x of [-2.2, 2.2]) { g.boite(x, 0, 4.2, 0.4, 0.5, 0.4, 0x8f969e, I); g.boite(x, 0.5, 4.2, 0.34, 0.3, 0.34, 0xffd890, N); g.cyl(x, 0.8, 4.2, 0.36, 0.05, 0.2, 0x8f969e, I, 4); } } },
  v_dubai(g, k, al) { palmier(g, -1.9, 4.2, 1.8); palmier(g, 2.1, 4.1, 1.5); g.cyl(0, 0, 3.9, 0.9, 0.9, 0.18, 0xd9b06a, I, 10); g.cyl(0, 0.12, 3.9, 0.75, 0.75, 0.08, 0x35c9e8, 0.62, 10); if (k % 2) { g.boite(0, 0.35, 2.9, 1.0, 0.5, 0.4, 0xd19a5a, I); g.boule(0, 0.95, 2.9, 0.28, 0xd19a5a, I); g.barre([0.45, 0.7, 2.9], [0.75, 1.25, 2.9], 0.16, 0xd19a5a, I); g.boite(0.85, 1.2, 2.9, 0.3, 0.17, 0.18, 0xd19a5a, I); for (const x of [-0.38, 0.38]) g.boite(x, 0, 2.9, 0.12, 0.4, 0.3, 0xb8834a, I); } },
  v_lune(g, k, al) { for (let i = 0; i < 5; i++) { const x = -2.3 + i * 1.15; g.boite(x, 0, 4.3, 0.9, 0.3, 0.55, BLANC, I); plante(g, x, 4.3, 1.0 + al() * 0.5, i % 2 ? 0x57c785 : 0x9ad14b); g.boule(x + 0.2, 0.75, 4.5, 0.09, [0xff5a4a, 0xffc531][i % 2], 0.6); } g.boite(0, 2.3, 4.2, 5, 0.06, 0.2, 0xd68bff, N); },
  s_secret(g, k, al) { for (let i = 0; i < 6; i++) { const x = -2.6 + i * 1.04; g.boule(x, 0.2, 4.4, 0.3 + al() * 0.15, i % 2 ? VERT : 0x7cc142, I); g.boule(x + 0.1, 0.55, 4.5, 0.09, [0xff6f91, 0xffd23f, 0xffffff][i % 3], 0.65); } g.cyl(0, 0, 2.7, 0.2, 0.13, 1.3, 0x8a5a3a, I, 6); for (let i = 0; i < 6; i++) g.boule(-0.8 + al() * 1.6, 1.5 + al() * 0.7, 2.6 + al() * 0.5, 0.4, i % 2 ? 0xffb0d8 : 0xffd0e8, I); etoiles(g, al, 0xffb0e0, 6); },
};
const VIDE = { v_paris: 1, v_newyork: 1, v_tokyo: 1, v_dubai: 1, v_lune: 1, s_secret: 1 }; // ces étages rares remplacent tout le décor

// Dessine les 4 côtés. palier : 0 à 4.
export function meubler(g, type, rare, palier, al, y0) {
  const T = TEINTES[rare || type];
  for (let k = 0; k < 4; k++) {
    g.repere(k * Math.PI / 2, 0, 0, y0);
    if (!VIDE[rare]) DECORS[type](g, k, palier, al, T);
    if (rare) RARES[rare](g, k, al, T);
    if (type === 'piscine' && palier < 1) g.boite(0, 1.2, 2.06, 2.4, 0.5, 0.05, T[0], I);
    if (palier >= 1) { for (const x of [-1.5, 1.5]) suspension(g, x, 3.9, T[4], 2.15); }
    if (palier >= 2) { g.boite(0, 0.005, 3.45, 5.4, 0.02, 0.8, melange(T[3], T[2], 0.35), I); for (const x of [-2.75, 2.75]) plante(g, x, 2.35, 0.95, 0x5bb46a); }
    if (palier >= 3) { g.boite(0, 2.5, 2.08, 3.9, 0.07, 0.06, T[4], N); g.boite(0, 0.02, 2.06, 3.9, 0.07, 0.06, T[4], N); for (const x of [-1.96, 1.96]) g.boite(x, 0.1, 2.08, 0.07, 2.42, 0.06, T[4], N); }
    if (palier >= 4) { lustre(g, 0, 3.5); g.boite(0, 0.01, 4.75, 5.2, 0.08, 0.12, OR, 0.6); for (const x of [-2.95, 2.95]) { g.cyl(x, 0, 4.1, 0.16, 0.12, 0.3, OR, I, 7); g.boule(x, 0.5, 4.1, 0.2, OR, 0.58, 1, 1); } }
  }
  g.repere(0);
}

// Qui habite l'étage ? m : mouvement (ronde, poste, va, nage) — k : côté — a : animation (0 calme, 1 saute, 2 bras levés)
export const HABITANTS = {
  boulangerie: [['poste', 0, 0.3, 2.55, 0], ['poste', 1, 0.9, 3.1, 3.14], ['ronde'], ['ronde']],
  cafe: [['poste', 0, 0.4, 2.55, 0], ['poste', 1, -1.12, 4.3, -1.57], ['poste', 2, 0.92, 4.3, 1.57], ['ronde'], ['ronde']],
  restaurant: [['poste', 0, -0.4, 2.55, 0, 2], ['poste', 1, -1.22, 4.25, -1.57], ['poste', 2, 0.58, 4.25, -1.57], ['poste', 3, 1.2, 4.25, 1.57], ['ronde'], ['ronde']],
  boutique: [['poste', 1, 0.1, 3.9, 0], ['ronde'], ['ronde'], ['ronde']],
  sport: [['poste', 0, -1.9, 4.15, 0, 3], ['poste', 0, 1.9, 4.15, 0, 3], ['poste', 2, 0, 4.15, 0, 3], ['poste', 1, 0.6, 3.6, 0, 1], ['poste', 3, 0.4, 3.6, 0, 2], ['ronde']],
  bureaux: [['poste', 0, -1.8, 3.8, 0], ['poste', 0, 1.8, 3.8, 0], ['poste', 1, 0, 3.8, 0], ['poste', 3, 1.8, 3.8, 0], ['poste', 2, 0.9, 2.6, 0, 2], ['ronde'], ['ronde']],
  cinema: [['poste', 0, -0.9, 3.85, 3.14], ['poste', 0, 0.9, 3.85, 3.14], ['poste', 2, 0, 3.85, 3.14, 2], ['poste', 1, 0.3, 2.42, 0], ['ronde']],
  hotel: [['poste', 0, 0, 2.55, 0], ['poste', 0, -1.6, 4.2, 3.14], ['ronde'], ['ronde']],
  piscine: [['nage', 0, 0, 3.6], ['nage', 0, 0, 4.2], ['nage', 2, 0, 3.6], ['nage', 2, 0, 4.2], ['poste', 0, -2.1, 3.5, 0, 1, 1.55], ['va', 1, 0, 3.4]],
  laboratoire: [['poste', 0, -1.5, 3.85, 0], ['poste', 2, 1.3, 3.85, 0], ['poste', 1, -0.6, 3.75, 0, 2], ['ronde'], ['ronde']],
  heliport: [['poste', 1, 0, 2.42, 0], ['poste', 2, -1.7, 4.2, 0], ['poste', 0, 1.7, 3.9, -1.57, 2], ['ronde'], ['ronde']],
  station: [['poste', 0, 0, 3.0, 3.14], ['poste', 2, 0.8, 3.0, 3.14, 2], ['poste', 1, 0, 3.75, 0], ['ronde'], ['ronde']],
};
