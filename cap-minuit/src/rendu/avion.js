// Les avions, fabriqués par calcul : fuselage, ailes, moteurs et peinture.
import * as T from 'three';
import { mat } from './commun.js';
import { points } from './objets.js';
import { TAU, lerp, clamp } from '../outils.js';

class Piece { // une grille de points déformée, comme une feuille qu'on plie
  constructor() { this.p = []; this.c = []; this.t = []; this.i = []; }
  grille(nu, nv, f, col, uv) { const k = this.p.length / 3; for (let a = 0; a <= nu; a++) for (let b = 0; b <= nv; b++) { const u = a / nu, v = b / nv; this.p.push(...f(u, v)); const c = typeof col === 'function' ? col(u, v) : col; this.c.push(c[0], c[1], c[2], c[3] || 0); this.t.push(...(uv ? uv(u, v) : [-1, -1])); } for (let a = 0; a < nu; a++) for (let b = 0; b < nv; b++) { const q = k + a * (nv + 1) + b; this.i.push(q, q + 1, q + nv + 1, q + 1, q + nv + 2, q + nv + 1); } }
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('aCol', new T.Float32BufferAttribute(this.c, 4)); g.setAttribute('uv', new T.Float32BufferAttribute(this.t, 2)); g.setIndex(this.i); g.computeVertexNormals(); return g; }
  // solide allongé d'avant en arrière ; pr = [[t, demi-hauteur, demi-largeur, hauteur du centre], …]
  corps(x, y, z, L, pr, col, uv, n = 40, m = 24, bas = 0) { const S = (t) => { let i = 0; while (i < pr.length - 2 && pr[i + 1][0] < t) i++; const a = pr[i], b = pr[i + 1], k = clamp((t - a[0]) / (b[0] - a[0] || 1)), p0 = pr[Math.max(0, i - 1)], p3 = pr[Math.min(pr.length - 1, i + 2)]; return [1, 2, 3].map((q) => { const m1 = ((b[q] - p0[q]) / (b[0] - p0[0] || 1)) * (b[0] - a[0]), m2 = ((p3[q] - a[q]) / (p3[0] - a[0] || 1)) * (b[0] - a[0]), k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * a[q] + (k3 - 2 * k2 + k) * m1 + (3 * k2 - 2 * k3) * b[q] + (k3 - k2) * m2; }); }; this.grille(n, m, (u, v) => { const [h, w, c] = S(u), a = v * TAU; let Y = -Math.cos(a); if (bas && Y < 0) Y *= 1 + bas * (1 - Math.abs(Math.sin(a))); return [x + Math.sin(a) * Math.max(w, 0.005), y + c + Y * Math.max(h, 0.005), z + u * L]; }, col, uv); }
  // aile : du pied vers le bout. dir = 1 droite, -1 gauche, 0 = dérive verticale
  aile({ x = 0, y, z, env, c0, c1, fl, di = 0, ep = 0.11, col, n = 8, dir = 1, v = 0, bout = 1, raies = 0 }) { const W = 14; this.grille(n, W, (u, q) => { const c = lerp(c0, c1, u), a = q * TAU, s = 0.5 - 0.5 * Math.cos(a), e = ep * c * Math.sin(a) * (1.4845 * Math.sqrt(s) - 0.63 * s - 1.758 * s * s + 1.4215 * s ** 3 - 0.518 * s ** 4) * 1.9 * (q <= 0.5 ? 1 : 0.8) * Math.sign(Math.sin(a) || 1) * (u > 0.999 ? 0.05 * bout : 1), Z = z + fl * u + s * c; const E = q <= 0.5 ? Math.abs(e) : -Math.abs(e); return dir ? [dir * (x + env * u), y + di * u + E, Z] : [x + E + v * u, y + env * u, Z]; }, (u, q) => col(u, 0.5 - 0.5 * Math.cos(q * TAU), q <= 0.5), raies ? (u, q) => [-raies - 0.5 + 0.5 * Math.cos(q * TAU), u] : null); }
}
const BLANC = [0.78, 0.8, 0.84], METAL = [0.42, 0.44, 0.48], NOIR = [0.02, 0.022, 0.028];
const reacteur = (P, x, y, z, r, L, c, lueur = 0.6) => { P.corps(x, y, z, L, [[0, r * 0.9, r * 0.9, 0], [0.04, r, r, 0], [0.3, r * 1.06, r * 1.06, 0], [0.7, r * 0.9, r * 0.9, 0], [1, r * 0.55, r * 0.55, 0]], (u) => (u < 0.06 ? [0.75, 0.77, 0.8] : u > 0.86 ? METAL : c), null, 14, 16); P.grille(3, 16, (u, v) => [x + Math.sin(v * TAU) * r * 0.86 * (1 - u), y + Math.cos(v * TAU) * r * 0.86 * (1 - u), z + 0.12 + u * 0.25], (u) => (u > 0.6 ? METAL : NOIR)); P.grille(2, 16, (u, v) => [x + Math.sin(v * TAU) * r * 0.5 * (1 - u), y + Math.cos(v * TAU) * r * 0.5 * (1 - u), z + L - 0.05], () => [1, 0.4, 0.12, lueur]); };
const moteurHelice = (P, x, y, z, r, L, c) => P.corps(x, y, z, L, [[0, 0.02, 0.02, 0], [0.09, r * 0.42, r * 0.42, 0], [0.11, r * 0.85, r * 0.85, 0], [0.3, r, r, 0], [0.7, r * 0.9, r * 0.8, 0], [1, r * 0.2, r * 0.2, 0.05]], (u) => (u < 0.1 ? [0.7, 0.72, 0.75] : c), null, 16, 14);

// l = livrée {a: principale, b: bande, c: accent}
const FORMES = {
  flamant(P, l) {
    P.corps(0, 0, -11, 22, [[0, 0.02, 0.02, -0.42], [0.025, 0.3, 0.33, -0.38], [0.07, 0.62, 0.68, -0.26], [0.13, 0.98, 0.98, -0.06], [0.2, 1.2, 1.15, 0.05], [0.3, 1.25, 1.2, 0.06], [0.6, 1.25, 1.2, 0.06], [0.74, 1.08, 1, 0.18], [0.88, 0.6, 0.56, 0.5], [1, 0.12, 0.12, 0.85]], BLANC, (u, v) => [u, v], 60, 28);
    for (const d of [-1, 1]) { P.aile({ x: 0.7, y: -0.82, z: -1.6, env: 9.6, c0: 5.2, c1: 1.5, fl: 5.4, di: 0.62, dir: d, col: (u, s) => (s < 0.07 ? METAL : u > 0.93 ? l.b : BLANC) }); P.aile({ x: d * 10.28, y: -0.22, z: 3.8, env: 1.7, c0: 1.5, c1: 0.6, fl: 1.2, dir: 0, v: d * 0.45, ep: 0.08, n: 4, col: () => [...l.b, 0.12] }); reacteur(P, d * 2.05, 0.62, 3.6, 0.76, 4.1, BLANC); P.aile({ x: 0.75, y: 0.62, z: 4.5, env: 0.75, c0: 2, c1: 2, fl: 0, dir: d, n: 2, col: () => BLANC }); P.aile({ y: 4.62, z: 9.6, env: 3.9, c0: 2.1, c1: 1, fl: 1.7, di: -0.1, dir: d, ep: 0.09, col: (u, s) => (s < 0.08 ? METAL : [...l.b, 0.1]) }); }
    P.aile({ y: 0.9, z: 5.6, env: 3.8, c0: 5, c1: 2.5, fl: 3.9, dir: 0, ep: 0.09, n: 10, raies: 2, col: () => [...l.b, 0.42] });
    return { bouts: [[-10.6, 1.4, 5.6], [10.6, 1.4, 5.6]], moteurs: [[-2.05, 0.62, 7.7, 0.55], [2.05, 0.62, 7.7, 0.55]], train: [[0, -1.2, -7], [-1.8, -1.3, 1.2], [1.8, -1.3, 1.2]], strobe: [0, 4.9, 11.4], ventre: -2.35 };
  },
  libellule(P, l) {
    P.corps(0, 0, -3.6, 8, [[0, 0.3, 0.3, -0.05], [0.03, 0.62, 0.6, -0.05], [0.18, 0.72, 0.62, -0.05], [0.4, 0.74, 0.58, 0], [0.7, 0.42, 0.34, 0.1], [1, 0.12, 0.06, 0.25]], BLANC, (u, v) => [u, v], 40, 22); P.corps(0, 0, -4.35, 0.85, [[0, 0.02, 0.02, -0.05], [0.5, 0.26, 0.26, -0.05], [1, 0.34, 0.34, -0.05]], [0.8, 0.8, 0.84], null, 6, 14);
    P.corps(0, 0.42, -1.5, 3, [[0, 0.02, 0.05, 0.08], [0.25, 0.42, 0.36, 0.12], [0.55, 0.5, 0.38, 0.12], [1, 0.02, 0.05, 0.0]], [0.03, 0.05, 0.08, 0.25], null, 14, 14);
    for (const d of [-1, 1]) { P.aile({ x: 0.3, y: -0.2, z: -1.75, env: 4.6, c0: 1.75, c1: 1.05, fl: 0.35, di: 0.12, dir: d, ep: 0.15, n: 12, col: (u, s) => (Math.floor(u * 8 + s * 1.6) % 2 && u > 0.35 ? [...l.b, 0.06] : BLANC) }); P.aile({ x: 0.1, y: 0.25, z: 3, env: 1.75, c0: 1.05, c1: 0.6, fl: 0.35, dir: d, col: () => l.b }); P.corps(d * 1.15, -1.45, -2.1, 1.3, [[0, 0.05, 0.03, 0], [0.4, 0.27, 0.15, 0], [1, 0.03, 0.02, 0.05]], l.b, null, 10, 10); P.grille(1, 6, (u, v) => [d * lerp(0.45, 1.15, u) + Math.cos(v * TAU) * 0.05, lerp(-0.5, -1.3, u), -1.4 + Math.sin(v * TAU) * 0.14], BLANC); }
    P.aile({ y: 0.25, z: 2.9, env: 1.5, c0: 1.5, c1: 0.8, fl: 0.6, dir: 0, ep: 0.1, raies: 4, col: () => [...l.b, 0.35] }); return { helices: [[0, -0.05, -3.95, 1.55]], bouts: [[-4.9, -0.08, -0.4], [4.9, -0.08, -0.4]], moteurs: [], strobe: [0, 1.8, 4.2], ventre: -1.75 };
  },
  pelican(P, l) {
    P.corps(0, 0, -7, 15.5, [[0, 0.1, 0.1, 0.1], [0.03, 0.55, 0.45, 0.1], [0.12, 1.05, 0.95, 0.2], [0.22, 1.3, 1.15, 0.35], [0.5, 1.28, 1.15, 0.35], [0.72, 0.85, 0.75, 0.7], [1, 0.2, 0.12, 1.45]], BLANC, (u, v) => [u, v], 50, 26, 0.35);
    for (const d of [-1, 1]) { P.aile({ x: 0, y: 2.25, z: -2.3, env: 10.2, c0: 2.7, c1: 1.7, fl: 0.6, di: 0.25, dir: d, ep: 0.13, col: (u, s) => (u > 0.86 ? l.b : s < 0.07 ? METAL : BLANC) }); moteurHelice(P, d * 3.3, 2.5, -4.1, 0.72, 4.2, l.b); P.corps(d * 7.6, -0.35, -2.4, 4, [[0, 0.03, 0.03, 0.1], [0.25, 0.42, 0.36, 0], [0.6, 0.42, 0.36, 0], [1, 0.04, 0.04, 0.2]], l.b, null, 14, 12); P.grille(1, 6, (u, v) => [d * 7.6 + Math.cos(v * TAU) * 0.07, lerp(0, 2.4, u), -0.7 + Math.sin(v * TAU) * 0.3], BLANC); P.aile({ y: 2.6, z: 6.6, env: 4, c0: 1.9, c1: 1.2, fl: 0.5, dir: d, col: () => BLANC }); }
    P.aile({ y: 1.2, z: 5.2, env: 3.2, c0: 3.3, c1: 1.7, fl: 1.9, dir: 0, ep: 0.1, n: 10, raies: 4, col: () => [...l.b, 0.35] }); return { helices: [[-3.3, 2.5, -4, 1.9], [3.3, 2.5, -4, 1.9]], bouts: [[-10.3, 2.5, -1], [10.3, 2.5, -1]], moteurs: [], strobe: [0, 4.6, 8.4], ventre: -1.2, eau: true };
  },
  espadon(P, l) {
    P.corps(0, 0, -10, 19, [[0, 0.02, 0.02, -0.1], [0.06, 0.26, 0.26, -0.06], [0.16, 0.55, 0.52, 0.02], [0.3, 0.85, 0.9, 0.1], [0.5, 0.82, 1.5, 0], [0.8, 0.72, 1.7, 0], [1, 0.45, 1.35, 0]], [0.2, 0.21, 0.24], (u, v) => [u, v], 50, 26); P.corps(0, 0.55, -6.6, 5.4, [[0, 0.02, 0.05, 0], [0.3, 0.5, 0.42, 0.15], [0.55, 0.52, 0.44, 0.15], [1, 0.05, 0.1, 0.05]], [0.05, 0.035, 0.012, 0.5], null, 16, 14);
    const g = [0.17, 0.18, 0.21]; for (const d of [-1, 1]) { P.aile({ x: 0.8, y: 0, z: -4.4, env: 6.4, c0: 11.4, c1: 1.8, fl: 8.4, di: -0.05, dir: d, ep: 0.045, n: 10, col: (u, s) => (s < 0.035 || u > 0.94 ? [...l.b, 0.35] : u > 0.55 && u < 0.72 ? l.b : g) }); P.corps(d * 1.55, -0.35, -3.6, 8, [[0, 0.62, 0.52, 0], [0.02, 0.66, 0.56, 0], [0.5, 0.66, 0.62, 0.1], [1, 0.5, 0.5, 0.3]], (u) => (u < 0.015 ? [...l.b, 0.4] : g), null, 14, 14); P.grille(1, 14, (u, v) => [d * 1.55 + Math.sin(v * TAU) * 0.5 * (1 - u), -0.35 + Math.cos(v * TAU) * 0.6 * (1 - u), -3.5], NOIR); P.aile({ x: d * 1.7, y: 0.3, z: 3.9, env: 3, c0: 3.7, c1: 1.5, fl: 2.8, dir: 0, v: d * 1.05, ep: 0.06, col: (u, s) => (u > 0.75 ? [...l.b, 0.5] : g) }); P.corps(d * 0.8, 0, 7.6, 2.2, [[0, 0.66, 0.66, 0], [1, 0.52, 0.52, 0]], METAL, null, 6, 18); P.grille(2, 18, (u, v) => [d * 0.8 + Math.sin(v * TAU) * 0.5 * (1 - u), Math.cos(v * TAU) * 0.5 * (1 - u), 9.6 - u * 0.4], () => [1, 0.38, 0.1, 2.4]); }
    return { bouts: [[-7.2, 0, 5], [7.2, 0, 5]], moteurs: [[-0.8, 0, 9.8, 0.52], [0.8, 0, 9.8, 0.52]], train: [[0, -0.8, -6], [-1.9, -0.8, 2], [1.9, -0.8, 2]], strobe: [0, 1.1, 1], ventre: -1.9, chaud: true };
  },
  imperial(P, l) {
    P.corps(0, 0, -23, 46, [[0, 0.05, 0.05, -0.6], [0.02, 0.9, 0.95, -0.5], [0.06, 1.9, 1.8, 0], [0.12, 2.75, 2.2, 0.55], [0.2, 2.95, 2.3, 0.65], [0.34, 2.7, 2.3, 0.45], [0.42, 2.35, 2.3, 0.1], [0.7, 2.35, 2.3, 0.1], [0.86, 1.5, 1.4, 0.8], [1, 0.25, 0.25, 1.6]], BLANC, (u, v) => [u, v], 70, 30);
    for (const d of [-1, 1]) { P.aile({ x: 1.4, y: -1.25, z: -6.2, env: 18.6, c0: 10.5, c1: 2.4, fl: 12.6, di: 1.9, dir: d, col: (u, s) => (s < 0.06 ? METAL : BLANC) }); P.aile({ x: d * 19.95, y: 0.6, z: 6.4, env: 2.6, c0: 2.4, c1: 0.8, fl: 2, dir: 0, v: d * 0.6, ep: 0.08, n: 4, col: () => [...l.b, 0.15] }); for (const [x, z, y] of [[7, -3.2, -1.75], [13, 1.2, -1.1]]) { reacteur(P, d * x, y, z, 1.25, 5, l.b, 0.8); P.aile({ x: d * x, y: y + 0.9, z: z + 1, env: 0.8, c0: 4, c1: 4, fl: 0.6, dir: 0, n: 2, col: () => BLANC }); } P.aile({ x: 0.5, y: 1.6, z: 17, env: 7, c0: 4.6, c1: 1.8, fl: 4.6, di: 0.5, dir: d, col: (u, s) => (s < 0.07 ? METAL : BLANC) }); }
    P.aile({ y: 2, z: 13, env: 7.6, c0: 8.6, c1: 3.4, fl: 6.8, dir: 0, ep: 0.09, n: 12, raies: 2, col: () => [...l.b, 0.42] }); return { bouts: [[-20.4, 3.2, 8.6], [20.4, 3.2, 8.6]], moteurs: [[-7, -1.75, 1.8, 0.8], [7, -1.75, 1.8, 0.8], [-13, -1.1, 6.2, 0.8], [13, -1.1, 6.2, 0.8]], train: [[0, -2, -16], [-3, -2.2, 1], [3, -2.2, 1]], strobe: [0, 9.8, 23], ventre: -4.4 };
  },
};
// Peinture du fuselage : hublots, bandes, immatriculation
function peinture(forme, l) {
  const W = 1024, H = 512, cv = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }, A = cv(), E = cv(), a = A.getContext('2d'), e = E.getContext('2d'), css = (c) => `rgb(${c.map((v) => Math.round(255 * Math.pow(v, 1 / 2.2))).join(',')})`; const sombre = forme === 'espadon'; a.fillStyle = sombre ? css([0.17, 0.18, 0.21]) : css([0.82, 0.84, 0.88]); a.fillRect(0, 0, W, H); e.fillStyle = '#000'; e.fillRect(0, 0, W, H); const b = css(l.b), c = css(l.c);
  for (const cote of [0, 1]) for (const g of [a, e]) { // y : 256 = dos, 512 = ventre
    g.save(); if (cote) { g.translate(W, H); g.rotate(Math.PI); } const X = (u) => (cote ? W - u * W : u * W), R = (u0, u1, y, h) => g.fillRect(Math.min(X(u0), X(u1)), y, Math.abs(u1 - u0) * W, h), poly = (p) => { g.beginPath(); p.forEach(([u, y], i) => (i ? g.lineTo(X(u), y) : g.moveTo(X(u), y))); g.closePath(); g.fill(); }, ho = (u, y, w, h) => { g.beginPath(); g.roundRect ? g.roundRect(X(u) - w / 2, y - h / 2, w, h, w * 0.4) : g.rect(X(u) - w / 2, y - h / 2, w, h); g.fill(); };
    if (g === a) {
      if (forme === 'flamant' || forme === 'imperial') { const y = forme === 'flamant' ? 392 : 400; g.fillStyle = b; poly([[0, y + 26], [0.1, y - 4], [0.3, y], [0.72, y], [0.86, y - 60], [1, y - 136], [1, y - 60], [0.88, y + 4], [0.74, y + 34], [0.3, y + 34], [0.12, y + 40], [0, y + 60]]); g.fillStyle = c; poly([[0.02, y + 66], [0.12, y + 46], [0.3, y + 42], [0.74, y + 42], [0.88, y + 14], [1, y - 46], [1, y - 34], [0.88, y + 26], [0.74, y + 53], [0.3, y + 53], [0.12, y + 56]]); }
      if (forme === 'libellule') { g.fillStyle = b; poly([[0, 330], [0.3, 350], [1, 300], [1, 512], [0.5, 440], [0, 420]]); g.fillStyle = c; poly([[0, 428], [0.5, 448], [1, 512], [0.6, 512], [0.3, 470], [0, 450]]); }
      if (forme === 'pelican') { g.fillStyle = b; R(0, 1, 418, 94); g.fillStyle = c; R(0, 1, 404, 9); }
      if (sombre) { g.fillStyle = b; poly([[0.08, 372], [0.4, 350], [0.42, 362], [0.08, 384]]); }
      g.fillStyle = sombre ? '#6f7580' : '#3a4150'; g.font = "600 24px 'Barlow Condensed', sans-serif"; g.textAlign = 'center'; if (forme !== 'libellule') g.fillText('F-NUIT', X(forme === 'imperial' ? 0.8 : 0.705), forme === 'pelican' ? 350 : 336);
      g.strokeStyle = 'rgba(40,45,60,.4)'; g.lineWidth = 2; if (forme === 'flamant') g.strokeRect(Math.min(X(0.2), X(0.235)), 330, 0.035 * W, 84);
    }
    // vitres du poste de pilotage et hublots
    const v = g === a ? '#0a0d14' : '#000'; if (forme === 'flamant') { g.fillStyle = v; poly([[0.098, 300], [0.128, 262], [0.15, 262], [0.158, 322], [0.112, 326]]); for (let i = 0; i < 8; i++) { g.fillStyle = g === a ? '#141008' : i === 5 ? '#2a2014' : '#ffd9a0'; ho(0.29 + i * 0.047, 352, 24, 28); } }
    if (forme === 'imperial') { g.fillStyle = v; poly([[0.05, 296], [0.063, 266], [0.078, 266], [0.08, 308], [0.056, 312]]); for (let i = 0; i < 44; i++) { g.fillStyle = g === a ? '#141008' : (i * 7) % 5 ? '#ffd9a0' : '#1a140c'; ho(0.12 + i * 0.0158, 372, 7, 12); if (i < 13) ho(0.13 + i * 0.0158, 322, 7, 12); } }
    if (forme === 'pelican') { g.fillStyle = v; poly([[0.105, 306], [0.14, 268], [0.2, 266], [0.205, 330], [0.12, 334]]); for (let i = 0; i < 5; i++) { g.fillStyle = g === a ? '#141008' : '#ffd9a0'; ho(0.27 + i * 0.062, 350, 34, 34); } }
    g.restore();
  }
  const t = [A, E].map((k) => { const x = new T.CanvasTexture(k); x.flipY = false; x.anisotropy = 8; x.colorSpace = T.NoColorSpace; return x; }); return t;
}
const VS = 'attribute vec4 aCol;varying vec3 vP,vN;varying vec4 vC;varying vec2 vU;void main(){vC=aCol;vU=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}';
const FS = /* glsl */`varying vec3 vP,vN;varying vec4 vC;varying vec2 vU;uniform sampler2D tA,tE;uniform float studio,fantome;
void main(){
  if(fantome>.5){vec3 V=normalize(cameraPosition-vP);float f=pow(1.-abs(dot(normalize(vN),V)),1.5);gl_FragColor=vec4(vec3(1.,.72,.25)*(.12+f*1.1),0.);return;}
  vec3 V=normalize(vP-cameraPosition),N=faceforward(normalize(vN),V,normalize(vN));vec3 a=vC.rgb,e=a*vC.a;
  if(vU.x<-1.5){float k;vec2 f;if(vU.x>-3.5){float q=-2.-vU.x,w=fwidth(q)*5.;k=smoothstep(.5-w,.5+w,abs(fract(q*5.2+.12)-.5)*2.)*smoothstep(.17,.19,q)*smoothstep(.95,.93,q)*smoothstep(.1,.13,vU.y);}else{float w=fwidth(vU.y)*4.;k=smoothstep(.5-w,.5+w,abs(fract(vU.y*4.)-.5)*2.)*smoothstep(.2,.24,vU.y);}a=mix(a,vec3(.86,.87,.92),k);e=a*vC.a;}
  else if(vU.x>-.5){a=texture2D(tA,vU).rgb;a*=a;e=texture2D(tE,vU).rgb;e*=e*2.2;}
  vec3 R=reflect(V,N);float fr=.045+.955*pow(1.-max(dot(-V,N),0.),5.);vec3 r;
  float hsol=max(vP.y,12.);
  if(R.y>0.)r=ciel(R);else{vec2 q=vP.xz+R.xz/max(-R.y,.06)*hsol;r=mix(ville(q,1.)*1.6,uHorizon,smoothstep(.25,.0,-R.y));}
  // lumière : ville en dessous (chaude), ciel au-dessus (bleu), lune, et un léger contre-jour pour bien voir l'avion
  vec3 bas=ville(vP.xz+N.xz*hsol*.7,4.)*(1.4+80./(hsol+60.));
  vec3 d=mix(uAmbiant*3.4,bas*1.5+uAmbiant,.5-.5*N.y)+uAstreCol*max(dot(N,uAstre),0.)*.75+vec3(.05,.055,.07);
  d+=studio*(vec3(1.,.93,.85)*max(dot(N,normalize(vec3(.6,.7,.5))),0.)*.75+vec3(.3,.45,.9)*max(dot(N,normalize(vec3(-.8,.1,-.4))),0.)*.6);
  vec3 c=a*d+e*mix(.6,1.,uNuit)+r*fr*1.35+mix(uHorizon,vec3(.5,.6,.9),.3)*pow(1.-max(dot(-V,N),0.),3.)*.42;
  vec3 H=normalize(uAstre-V);c+=uAstreCol*pow(max(dot(N,H),0.),90.)*1.4;c+=uEclair*a;
  gl_FragColor=vec4(brume(c,vP),1.);
}`;
const FLAMME = 'varying vec2 vU;uniform float force;uniform vec3 col;void main(){float x=vU.y;float n=texture2D(uBruit,vec2(vU.x*.5,x*.35+uT*2.3)).r;float a=pow(1.-x,1.7)*(.55+n)*force;gl_FragColor=vec4(mix(col,vec3(1.,.95,.9),pow(1.-x,5.))*a*2.4,0.);}';
const ADD = { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, transparent: true, depthWrite: false, side: T.DoubleSide };

export function creerAvion(forme, livree, fantome = false) {
  const G = new T.Group(), P = new Piece(), d = FORMES[forme](P, livree), [tA, tE] = fantome ? [null, null] : peinture(forme, livree), u = { tA: { value: tA }, tE: { value: tE }, studio: { value: 0 }, fantome: { value: fantome ? 1 : 0 } };
  const m = mat(VS, FS, u, { side: T.DoubleSide, ...(fantome ? ADD : {}) }), corps = new T.Mesh(P.geo(), m); corps.frustumCulled = false; if (fantome) corps.renderOrder = 6; G.add(corps); G.userData = { ...d, u, maj() {} }; if (fantome) return G;
  G.traverse((o) => o.layers.enable(1));
  const helices = (d.helices || []).map(([x, y, z, r]) => { const h = new T.Group(); h.position.set(x, y, z); const Q = new Piece(); for (let i = 0; i < 3; i++) Q.grille(4, 1, (a, b) => { const t = (i / 3) * TAU + (b - 0.5) * 0.16 * (1.4 - a), R = a * r; return [Math.cos(t) * R, Math.sin(t) * R, (b - 0.5) * 0.18]; }, [0.03, 0.03, 0.035]); const pa = new T.Mesh(Q.geo(), m); const dis = new T.Mesh(new T.CircleGeometry(r, 40), mat('varying vec2 vU;void main(){vU=position.xy;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}', 'varying vec2 vU;uniform float r;void main(){float q=length(vU)/r,a=atan(vU.y,vU.x);float s=.5+.5*sin(a*3.+uT*9.);gl_FragColor=vec4(vec3(.5,.55,.65)*(.035+.05*s*s+.18*smoothstep(.9,1.,q)),.12);}', { r: { value: r } }, { ...ADD, blendDst: T.OneMinusSrcAlphaFactor })); dis.renderOrder = 6; h.add(pa, dis); G.add(h); return pa; });
  const flammes = d.moteurs.map(([x, y, z, r]) => { const g = new T.CylinderGeometry(r, r * 0.15, 1, 16, 6, true); g.rotateX(-Math.PI / 2); g.translate(0, 0, 0.5); const f = new T.Mesh(g, mat('varying vec2 vU;void main(){vU=vec2(uv.x,position.z);gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}', FLAMME, { force: { value: 0 }, col: { value: new T.Vector3(...(d.chaud ? [0.45, 0.4, 1] : [1, 0.5, 0.2])) } }, ADD)); f.position.set(x, y, z); f.renderOrder = 6; f.frustumCulled = false; G.add(f); return f; });
  const [g, dr] = d.bouts; G.add(points([[...g, 1, 0.05, 0.03, 0.9, 0], [...dr, 0.05, 1, 0.25, 0.9, 0]])); const st = points([[...d.strobe, 0.8, 0.8, 0.8, 1.7, 0], [...g, 0.8, 0.8, 0.8, 1.5, 0], [...dr, 0.8, 0.8, 0.8, 1.5, 0]]); G.add(st); const bal = points([[0, d.ventre + 1.2, 0, 1, 0.08, 0.04, 1.6, 0]]); G.add(bal);
  let train = null; if (d.train) { const Q = new Piece(), k = forme === 'imperial' ? 2 : 1; for (const [x, y, z] of d.train) { Q.grille(1, 6, (a, b) => [x + Math.cos(b * TAU) * 0.07 * k, lerp(y + 0.4, d.ventre + 0.3 * k, a), z + Math.sin(b * TAU) * 0.07 * k], METAL); Q.grille(3, 14, (a, b) => [x + (a - 0.5) * 0.36 * k, d.ventre + 0.33 * k + Math.cos(b * TAU) * 0.33 * k * (a === 0 || a === 1 ? 0.6 : 1), z + Math.sin(b * TAU) * 0.33 * k * (a === 0 || a === 1 ? 0.6 : 1)], NOIR); } train = new T.Mesh(Q.geo(), m); G.add(train); }
  G.userData.maj = (t, { gaz = 0.6, boost = 0, bas = 0 } = {}) => { for (const h of helices) h.rotation.z = t * 38; for (const f of flammes) { const q = d.chaud ? 0.35 + gaz * 0.4 + boost * 1.3 : boost * 0.9 + 0.12; f.material.uniforms.force.value = q; f.scale.set(1, 1, (d.chaud ? 2.5 : 1.4) + boost * (d.chaud ? 8 : 5) + Math.random() * 0.3); } st.visible = t % 1.15 < 0.06 || (t % 1.15 > 0.14 && t % 1.15 < 0.19); bal.visible = t % 1.4 < 0.12; if (train) { train.visible = bas > 0.02; train.position.y = (1 - bas) * 1.2; } };
  G.userData.jeter = () => { G.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); }); tA.dispose(); tE.dispose(); }; return G;
}
