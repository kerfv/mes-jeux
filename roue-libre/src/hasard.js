// Hasard reproductible et bruits doux : la même graine redonne toujours le même monde.
export function graine(s) {
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const h2 = (x, y) => {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
export function bruit(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
  const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (h2(i, j) * (1 - a) + h2(i + 1, j) * a) * (1 - b) + (h2(i, j + 1) * (1 - a) + h2(i + 1, j + 1) * a) * b;
}
export const fbm = (x, y) => bruit(x, y) * 0.55 + bruit(x * 2.1 + 7, y * 2.1 + 3) * 0.3 + bruit(x * 4.3 + 1, y * 4.3 + 9) * 0.15;
export const borne = (x, a, b) => (x < a ? a : x > b ? b : x);
export const mix = (a, b, t) => a + (b - a) * t;
export const doux = (a, b, x) => { const t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const choix = (r, liste) => liste[(r() * liste.length) | 0];
// Tirage pondéré : { pignon: 6, plat: 1 } -> 'pignon' six fois sur sept.
export function tirage(r, poids) {
  let t = 0; for (const k in poids) t += poids[k];
  t *= r(); for (const k in poids) { t -= poids[k]; if (t <= 0) return k; }
}
