// Petits outils de calcul partagés (aucune 3D ici).
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, t) => a + (b - a) * t;
export const doux = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const vers = (a, b, vitesse, dt) => lerp(a, b, 1 - Math.exp(-vitesse * dt));
export const TAU = Math.PI * 2;

// Hasard reproductible : la même graine redonne toujours la même ville.
export function hasard(graine) {
  let a = graine >>> 0;
  const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.entre = (a, b) => a + (b - a) * r();
  r.choix = (l) => l[Math.floor(r() * l.length)];
  r.chance = (p) => r() < p;
  return r;
}
const h2 = (i, j) => { let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function bruit(x, y) {
  const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v);
}
export const fbm = (x, y, n = 4) => { let s = 0, a = 0.5; for (let i = 0; i < n; i++) { s += a * bruit(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= 0.5; } return s; };

// Distances signées, positives À L'INTÉRIEUR de la forme (utile pour dessiner les côtes).
export const cercle = (x, z, cx, cz, r) => r - Math.hypot(x - cx, z - cz);
export function boite(x, z, cx, cz, hx, hz, rayon = 0, rot = 0) {
  const c = Math.cos(rot), s = Math.sin(rot), a = x - cx, b = z - cz, u = Math.abs(a * c + b * s) - hx + rayon, v = Math.abs(-a * s + b * c) - hz + rayon;
  return rayon - Math.min(Math.max(u, v), 0) - Math.hypot(Math.max(u, 0), Math.max(v, 0));
}
export function segment(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
}
export const capsule = (x, z, ax, az, bx, bz, r) => r - segment(x, z, ax, az, bx, bz);
export const ligne = (x, z, pts, r) => { let m = 1e9; for (let i = 1; i < pts.length; i++) m = Math.min(m, segment(x, z, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1])); return r - m; };
export const ellipse = (x, z, cx, cz, rx, rz, rot = 0) => { const c = Math.cos(rot), s = Math.sin(rot), a = x - cx, b = z - cz, u = (a * c + b * s) / rx, v = (-a * s + b * c) / rz, k = Math.hypot(u, v); return (1 - k) * Math.min(rx, rz); };

// Courbe lisse passant par des points, recoupée tous les « pas » mètres.
export function courbe(pts, pas = 30, boucle = false) {
  const n = pts.length, P = (i) => (boucle ? pts[((i % n) + n) % n] : pts[clamp(i, 0, n - 1)]), brut = [], K = 24;
  for (let i = 0; i < (boucle ? n : n - 1); i++) for (let k = 0; k < K; k++) {
    const t = k / K, a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), t2 = t * t, t3 = t2 * t;
    brut.push([0, 1, 2].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3)));
  }
  brut.push(boucle ? [...pts[0]] : [...pts[n - 1]]);
  const cum = [0]; for (let i = 1; i < brut.length; i++) cum.push(cum[i - 1] + Math.hypot(brut[i][0] - brut[i - 1][0], brut[i][1] - brut[i - 1][1], brut[i][2] - brut[i - 1][2]));
  const long = cum[cum.length - 1], N = Math.max(2, Math.round(long / pas) + 1), sortie = []; let j = 0;
  for (let i = 0; i < N; i++) { const s = (long * i) / (N - 1); while (j < cum.length - 2 && cum[j + 1] < s) j++; const f = (s - cum[j]) / (cum[j + 1] - cum[j] || 1); sortie.push([0, 1, 2].map((q) => lerp(brut[j][q], brut[j + 1][q], f))); }
  return { pts: sortie, long, pas: long / (N - 1), a(s) { const f = clamp(s / long, 0, 1) * (N - 1), i = Math.min(N - 2, Math.floor(f)); return [0, 1, 2].map((q) => lerp(sortie[i][q], sortie[i + 1][q], f - i)); } };
}
export const duree = (s) => { const m = Math.floor(s / 60), r = s - m * 60; return (m ? m + ':' + String(Math.floor(r)).padStart(2, '0') : String(Math.floor(r))) + ',' + Math.floor((r % 1) * 10); };
