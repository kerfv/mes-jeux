// Petits décors selon la date (Noël, Halloween, printemps, été) et drapeau du pays.
import { CONFIG as C } from '../config.js';
import { alea } from './geo.js';
const PI = Math.PI, L = { lisse: true, j: 0 };
// Les dates sont dans config.js, au format mois x 100 + jour (25 décembre = 1225).
export function saisonDuJour(d = new Date()) { const n = (d.getMonth() + 1) * 100 + d.getDate(); return C.saisons.find((s) => (s.de <= s.a ? n >= s.de && n <= s.a : n >= s.de || n <= s.a))?.id || null; }
export const GSAISON = {
  noel: (g) => {
    g.cyl(0.13, 0.16, 0.4, '#7a4a2e', 0, 0, 0, { n: 7 }); for (let i = 0; i < 4; i++) g.cone(0.98 - i * 0.2, 0.95 - i * 0.08, i % 2 ? '#2f8a4e' : '#277a44', 0, 0.35 + i * 0.52, 0, { n: 9 });
    const B = ['#ff4a3a', '#ffd23f', '#5ab8ff', '#ff8ac0']; for (let i = 0; i < 22; i++) { const h = i / 22, a = i * 2.4, r = 0.88 * (1 - h * 0.86); g.sph(0.075, B[i % 4], Math.cos(a) * r, 0.55 + h * 1.95, Math.sin(a) * r, { ...L, n: 7, lum: 0.75 }); }
    g.en(0, 2.95, 0, 0.5, 1, () => { for (let i = 0; i < 5; i++) g.cone(0.07, 0.24, '#ffe14a', Math.sin(i * PI * 0.4) * 0.1, 0.02 + Math.cos(i * PI * 0.4) * 0.1, 0, { rz: -i * PI * 0.4, n: 4, lum: 0.9 }); });
    g.boite(0.4, 0.32, 0.4, '#4a90e2', -0.62, 0, 0.6, { ry: 0.4 }); g.boite(0.42, 0.33, 0.08, '#ffffff', -0.62, 0, 0.6, { ry: 0.4 });
  },
  halloween: (g) => {
    const citr = (x, z, s, r) => g.en(x, 0, z, r, s, () => { for (let i = 0; i < 8; i++) g.sph(0.3, i % 2 ? '#ff8a1f' : '#f27a12', Math.cos(i * PI / 4) * 0.2, 0.3, Math.sin(i * PI / 4) * 0.2, { ...L, sy: 0.95, n: 8 }); g.cyl(0.04, 0.07, 0.2, '#5a7a3a', 0, 0.55, 0, { n: 5, rz: 0.2 }); for (const q of [-1, 1]) g.forme([[-0.08, 0], [0.08, 0], [0, 0.13]], 0.03, '#ffe14a', q * 0.14, 0.34, 0.48, { lum: 1.2 }); g.forme([[-0.2, 0.08], [-0.1, 0], [0.1, 0], [0.2, 0.08], [0.08, 0.05], [-0.08, 0.05]], 0.03, '#ffe14a', 0, 0.16, 0.49, { lum: 1.2 }); });
    citr(0, 0, 1.6, 0.5); citr(-0.95, 0.45, 0.95, 0.2); citr(0.8, 0.55, 0.75, 0.9);
  },
  printemps: (g) => {
    g.cyl(0.55, 0.4, 0.4, '#c98f5a', 0, 0, 0, { n: 12 }); g.tore(0.55, 0.06, '#a8703a', 0, 0.4, 0, { rx: PI / 2, n: 14 }); g.tore(0.5, 0.04, '#a8703a', 0, 0.4, 0, { arc: PI, n: 14 }); const O = ['#ff8ac0', '#7ad0ff', '#ffe14a', '#a8e07a', '#c9a4ff', '#ffb07a'];
    for (let i = 0; i < 7; i++) { const a = i * 1.05, r = i === 6 ? 0 : 0.3; g.sph(0.19, O[i % 6], Math.cos(a) * r, 0.5 + (i === 6 ? 0.12 : 0), Math.sin(a) * r, { ...L, sy: 1.3, n: 10 }); }
    for (let i = 0; i < 9; i++) { const a = i * 0.7, r = 0.85 + alea(i) * 0.25, x = Math.cos(a) * r, z = Math.sin(a) * r; g.cyl(0.02, 0.02, 0.3, '#5a9a3a', x, 0, z, { n: 4 }); g.sph(0.1, O[(i + 2) % 6], x, 0.33, z, { ...L, n: 7 }); }
  },
  ete: (g) => {
    g.en(0, 0, 0, 0, 1, () => { g.cyl(0.35, 0.42, 0.75, '#fff3df', 0, 0, 0, { n: 14 }); for (let i = 0; i < 3; i++) g.cyl(0.4 - i * 0.02, 0.42 - i * 0.02, 0.1, '#ff6fa0', 0, 0.08 + i * 0.25, 0, { n: 14 }); }); g.cone(0.34, 0.9, '#e8a45a', 0, 0.85, 0, { n: 12, rx: PI, centre: 1 }); g.sph(0.4, '#ff9ac0', 0, 1.45, 0, { ...L, n: 12 }); g.sph(0.33, '#fff3df', 0, 1.85, 0, { ...L, n: 12 }); g.sph(0.27, '#8a5a3a', 0, 2.18, 0, { ...L, n: 12 }); g.sph(0.1, '#e5432d', 0.04, 2.48, 0, { ...L, n: 8 });
    g.sph(0.3, '#ffffff', 0.85, 0.28, 0.5, { ...L, n: 12 }); for (let i = 0; i < 3; i++) g.sph(0.305, ['#e5432d', '#4a90e2', '#ffc93f'][i], 0.85, 0.28, 0.5, { ...L, n: 12, sx: 0.32, ry: i * 1.05 });
  },
};
export const gCadeau = (g) => { g.boite(0.62, 0.5, 0.62, '#e5432d', 0, 0, 0); g.boite(0.68, 0.14, 0.68, '#f2604a', 0, 0.46, 0); g.boite(0.15, 0.61, 0.7, '#ffd23f', 0, 0, 0, { b: 0.01 }); g.boite(0.7, 0.61, 0.15, '#ffd23f', 0, 0, 0, { b: 0.01 }); for (const s of [-1, 1]) g.tore(0.13, 0.05, '#ffd23f', s * 0.13, 0.7, 0, { rz: s * 0.5, n: 10 }); };
const BANDES = { france: ['#2a4a9a', '#ffffff', '#e0383a'], italie: ['#2a8a4a', '#ffffff', '#d83a3a'], mexique: ['#1f7a4a', '#ffffff', '#d0303a'], japon: ['#ffffff', '#ffffff', '#ffffff'], espace: ['#4a3aa0', '#5a4ab8', '#4a3aa0'] };
export const gMat = (g) => { g.cyl(0.05, 0.07, 4.4, '#e8e2d6', 0, 0, 0, { n: 8 }); g.sph(0.11, '#ffcf4a', 0, 4.45, 0, { ...L, n: 8, met: 0.8, rug: 0.25 }); g.cyl(0.2, 0.26, 0.16, '#b8ae9e', 0, 0, 0, { n: 10 }); };
export const gDrapeau = (pays) => (g) => { // l'étoffe ondule : neuf petites lamelles
  const c = BANDES[pays]; for (let i = 0; i < 9; i++) g.boite(0.2, 1.05, 0.035, c[Math.floor(i / 3)], 0.14 + i * 0.19, 0, Math.sin(i * 0.8) * 0.07, { b: 0, j: 0.01, ry: -Math.cos(i * 0.8) * 0.28 });
  const rond = (r, k) => { for (const s of [-1, 1]) g.cyl(r, r, 0.02, k, 0.9, 0.52, s * 0.085, { rx: PI / 2, centre: 1, n: 16, j: 0 }); }; if (pays === 'japon') rond(0.3, '#d8303a'); if (pays === 'mexique') rond(0.12, '#8a6a3a'); if (pays === 'espace') rond(0.26, '#ffe14a');
};
