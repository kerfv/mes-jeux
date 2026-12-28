// Chaque tour a sa propre architecture, tirée au sort à partir de sa graine et de sa ville.
import { hasard, choix } from './geo.js';
import { CONFIG } from '../config.js';

const PALETTES = [
  // Paris
  [[0xf3e6cc, 0xd9c49c, 0x6d8096, 0xbfe3ee], [0xf6ead8, 0xc98f6b, 0x4f6d7a, 0xcfeaf0], [0xefe3d8, 0xb9a3c0, 0x5b5d80, 0xcfdcf2], [0xfbf1dc, 0x9db58c, 0x4c6b5a, 0xcdeee0]],
  // New York
  [[0xc7694a, 0xeed9b8, 0x3d4a5c, 0xbcdcea], [0x8f5b46, 0xe7b96b, 0x2d3a4a, 0xd0e4ea], [0xd8cbb2, 0xa2773f, 0x37474f, 0xb8dfe0], [0x5c6f86, 0xf0d9a0, 0x26323f, 0xc3e6f5]],
  // Tokyo
  [[0xf4f4f6, 0xff5c7a, 0x2c2f45, 0xc9e2ff], [0x3b3f5c, 0x57e0d8, 0x20233a, 0xc4d4ff], [0xffdbe4, 0xe85d8a, 0x4a3560, 0xe5dcff], [0xe9eef2, 0x3d8bff, 0x222c45, 0xcff1ff]],
  // Dubaï
  [[0xf7ecd4, 0xe0a83c, 0x1f7f86, 0xa6ecec], [0xfdf6ea, 0x23a6a6, 0xb98a3a, 0xb4f0f2], [0xe9cfa6, 0xc9702f, 0x3d6f80, 0xa9e2ea], [0xffffff, 0xd6a94e, 0x2c4d6b, 0x9fdcf5]],
  // Lune
  [[0xf2f4fa, 0xff8a3c, 0x5a6282, 0xbfd3ff], [0xdfe5f2, 0x57d7c4, 0x4b5275, 0xc9f5f0], [0xffffff, 0x9a7bff, 0x5b5780, 0xded6ff], [0xeef0f4, 0xffc531, 0x596173, 0xd4e6ff]],
];
const FORMES = [['carre', 'biseau', 'octo', 'ecusson'], ['carre', 'carre', 'biseau', 'hexa'], ['rond', 'carre', 'hexa', 'ecusson'], ['etoile', 'rond', 'octo', 'ecusson'], ['rond', 'octo', 'hexa', 'rond']];
const TOITS = [['mansarde', 'jardin', 'dome'], ['fleche', 'gradins', 'reservoir'], ['antenne', 'pagode', 'jardin'], ['voile', 'couronne', 'fleche'], ['dome', 'antenne', 'couronne']];
const FACADES = [[2, 2, 0], [0, 3, 2], [1, 3, 4], [4, 1, 0], [1, 4, 3]];

export function creerStyle(graine, ville, deco) {
  const al = hasard(graine * 31 + ville * 977 + 5), [mur, accent, toit, verre] = choix(al, PALETTES[ville]);
  const forme = choix(al, FORMES[ville]);
  const libre = forme === 'carre' || forme === 'biseau' ? 0.55 : 0.75;
  const torsion = al() < libre * [0.35, 0.3, 0.7, 1, 0.6][ville] ? (al() < 0.5 ? -1 : 1) * (0.012 + al() * 0.035) : 0;
  const M = 1.12 + al() * 0.16, profil = choix(al, [
    [[0, M], [22, 1 + (M - 1) * 0.66], [48, 1 + (M - 1) * 0.33], [74, 1]], [[0, M], [34, 1 + (M - 1) * 0.5], [68, 1]], [[0, M]],
    [[0, 1.02], [12, M], [60, 1.06], [82, 1]],
  ]);
  const st = { graine, ville, mur, accent, toit, verre, forme, torsion, profil, facade: choix(al, FACADES[ville]), facade2: Math.floor(al() * 5), alterne: 4 + Math.floor(al() * 7), nomToit: choix(al, TOITS[ville]), balcons: 0.25 + al() * 0.5, colonnes: al() < 0.6 };
  // Décoration choisie par le joueur
  const c = deco && CONFIG.decor.couleurs.find((x) => x.id === deco.c); if (c) [st.mur, st.accent, st.toit, st.verre] = c.tons;
  if (deco && CONFIG.decor.toits.some((x) => x.id === deco.t)) st.nomToit = deco.t;
  return st;
}
export const echelle = (s, i) => { let k = 1; for (const [n, e] of s.profil) if (i >= n) k = e; return k; };
export const angle = (s, i) => s.torsion * i;

const poly = (n, R, dec = 0) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 6.28319 + dec) * R, Math.sin((i / n) * 6.28319 + dec) * R]);
export function contour(s, i, plus = 0) {
  const k = echelle(s, i), a = 5.25 * k + plus;
  if (s.forme === 'carre' || s.forme === 'biseau') {
    const c = (s.forme === 'carre' ? 0.85 : 2) * k;
    return [[a, -a + c], [a, a - c], [a - c, a], [-a + c, a], [-a, a - c], [-a, -a + c], [-a + c, -a], [a - c, -a]];
  }
  if (s.forme === 'octo') return poly(8, a / Math.cos(Math.PI / 8), Math.PI / 8);
  if (s.forme === 'hexa') return poly(6, a / Math.cos(Math.PI / 6), 0);
  if (s.forme === 'rond') return poly(16, (a + 0.25) / Math.cos(Math.PI / 16), Math.PI / 16);
  if (s.forme === 'etoile') return Array.from({ length: 16 }, (_, q) => { const r = q % 2 ? a + 0.1 : a * 1.22, t = (q / 16) * 6.28319; return [Math.cos(t) * r, Math.sin(t) * r]; });
  return Array.from({ length: 12 }, (_, q) => { // écusson : carré très arrondi
    const t = ((q + 0.5) / 12) * 6.28319, c = Math.cos(t), z = Math.sin(t), r = (a + 0.1) / Math.pow(Math.pow(Math.abs(c), 4) + Math.pow(Math.abs(z), 4), 0.25); return [c * r, z * r];
  });
}
export function rayonMax(s) { let m = 0; for (const [n] of s.profil) for (const [x, z] of contour(s, n)) m = Math.max(m, Math.hypot(x, z)); return m; }
