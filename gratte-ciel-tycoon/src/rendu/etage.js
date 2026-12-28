// Construit un étage : coque (façade), intérieur, vitres. Tout dépend du style de la tour, du type et du niveau.
import { Forme, hasard, melange, INT as I, NEON as N } from './geo.js';
import { contour } from './style.js';
import { meubler, TEINTES } from './interieurs.js';

export const H = 3; // hauteur d'un étage
const OR = 0xffc531, FER = 0x2f3442;

function cotes(pts) {
  return pts.map((p, k) => {
    const q = pts[(k + 1) % pts.length], tx = q[0] - p[0], tz = q[1] - p[1], L = Math.hypot(tx, tz);
    return { L, a: Math.atan2(tz / L, -tx / L), mx: (p[0] + q[0]) / 2, mz: (p[1] + q[1]) / 2, p, q };
  });
}
// Directions où l'on accroche une enseigne : [angle, distance au centre]
export function placesEnseignes(style, i) {
  const pts = contour(style, i), dirs = style.forme === 'hexa' ? [1.5708, 3.6652, 5.7596] : [0, 1.5708, 3.1416, 4.7124];
  return dirs.map((t) => { const c = Math.cos(t), s = Math.sin(t); let d = 0; for (const [x, z] of pts) d = Math.max(d, x * c + z * s); return [Math.atan2(c, s), d]; });
}
const auvent = (g, w, c1, c2) => {
  const n = Math.round(w / 0.42);
  for (let j = 0; j < n; j++) {
    const x0 = -w / 2 + (j * w) / n, x1 = x0 + w / n, c = j % 2 ? c1 : c2, a = [x0, 2.42, 0.16], b = [x1, 2.42, 0.16], e = [x1, 2.0, 1.02], f = [x0, 2.0, 1.02];
    g.quad(a, f, e, b, 0, 0.9, 0.44, c, 0.12); g.quad(a, b, e, f, 0, -0.9, -0.44, melange(c, 0, 0.2), 0.25);
    g.quad(f, [x0, 1.86, 1.02], [x1, 1.86, 1.02], e, 0, 0, 1, c, 0.12);
  }
};
const bac = (g, x, y, z, w, al) => {
  g.boite(x, y, z, w, 0.22, 0.26, 0xc9764a); const n = Math.max(2, Math.round(w / 0.4));
  for (let j = 0; j < n; j++) g.boule(x - w / 2 + ((j + 0.5) * w) / n, y + 0.3, z, 0.15 + al() * 0.06, [0x58a84f, 0x7cc142, 0xff6f91, 0xffd23f][Math.floor(al() * 4)], 0.05);
};

export function coque(style, i, f, palier, lie) {
  const g = new Forme(), al = hasard(f.s + i * 13), T = TEINTES[f.r || typeId(f.t)], pts = contour(style, i), dehors = contour(style, i, 0.16), or = palier >= 4;
  const fac = f.r ? 1 : i % style.alterne === style.alterne - 1 ? style.facade2 : style.facade, haus = fac === 2;
  const trim = or ? OR : f.r ? T[4] : style.toit, mur = i % 2 ? style.mur : melange(style.mur, 0xffffff, 0.12);
  // Dalle, bandeau coloré du commerce, corniche
  g.prisme(contour(style, i, haus ? 0.42 : 0.26), 0, 0.26, trim, or ? 0.12 : f.r ? 0.3 : 0);
  g.prisme(dehors, 2.55, 0.42, T[0], 0.1);
  g.prisme(contour(style, i, 0.3), 2.93, 0.07, melange(trim, 0xffffff, 0.25), or ? 0.12 : 0);
  if (lie) g.prisme(contour(style, i, 0.34), -0.05, 0.1, 0xff8fb8, 0.8, 0xff8fb8, true); // bon voisinage : liseré rose lumineux
  const S = cotes(pts), rond = S.length > 8 || style.forme === 'octo' || style.forme === 'hexa';
  let kk = 0;
  for (const s of S) {
    g.repere(s.a, s.mx, s.mz); const L = s.L, plein = !rond && L < 3.6;
    if (plein) { g.boite(0, 0.26, -0.06, L + 0.12, 2.3, 0.24, mur); if (haus) for (let k = 0; k < 5; k++) g.boite(0, 0.36 + k * 0.45, 0.02, L + 0.2, 0.32, 0.2, melange(mur, 0xffffff, 0.2)); else g.boite(0, 0.6, 0.05, L * 0.35, 1.6, 0.12, style.accent); continue; }
    kk++;
    const n = Math.max(1, Math.round(L / (fac === 3 ? 1.35 : haus ? 1.75 : 2))), w = L / n;
    if (fac === 0) { g.boite(0, 0.26, 0, L, 0.22, 0.16, mur); for (let j = 0; j <= n; j++) g.boite(-L / 2 + j * w, 0.26, 0, 0.14, 2.3, 0.2, mur); }
    else if (fac === 1) { g.boite(0, 0.26, 0.02, L, 0.3, 0.2, mur); g.boite(0, 2.35, 0.02, L, 0.2, 0.2, mur); for (let j = 1; j < n; j++) g.boite(-L / 2 + j * w, 0.5, 0, 0.05, 1.9, 0.06, FER); }
    else if (haus) {
      for (let j = 0; j <= n; j++) { g.boite(-L / 2 + j * w, 0.26, 0, 0.46, 2.3, 0.26, mur); }
      g.boite(0, 2.2, 0, L, 0.35, 0.2, mur);
      for (let j = 0; j < n; j++) { const x = -L / 2 + (j + 0.5) * w; for (const q of [-1, 1]) { g.boite(x + q * (w / 2 - 0.32), 1.95, 0, 0.2, 0.3, 0.2, mur); } g.boite(x, 2.25, 0.14, 0.22, 0.34, 0.08, melange(mur, 0xffffff, 0.35)); }
      g.boite(0, 0.72, 0.36, L, 0.05, 0.05, FER); g.fin(1); const b = Math.round(L / 0.28); for (let j = 0; j <= b; j++) g.boite(-L / 2 + (j * L) / b, 0.26, 0.36, 0.035, 0.48, 0.035, FER); g.fin(0);
    } else if (fac === 3) { for (let j = 0; j <= n; j++) g.boite(-L / 2 + j * w, 0.26, 0.02, 0.1, 2.3, 0.18, style.accent); g.boite(0, 0.26, 0, L, 0.12, 0.14, mur); g.boite(0, 1.85, 0.02, L, 0.08, 0.14, style.accent); }
    else { g.boite(0, 0.26, 0, L, 0.14, 0.16, mur); for (let j = 0; j <= n; j++) g.boite(-L / 2 + j * w, 0.1, 0.22, 0.09, 2.9, 0.56, j % 2 ? mur : style.accent); }
    // Décor des paliers
    const grand = L > 3.6;
    g.fin(1); if (palier >= 1 && !haus) { if (grand) bac(g, 0, 0.26, 0.34, Math.min(L - 1.4, 3), al); else if (kk % 3 === 0) bac(g, 0, 0.26, 0.32, L * 0.7, al); }
    if (palier >= 1 && haus) for (let j = 0; j < n; j += 2) bac(g, -L / 2 + (j + 0.5) * w, 0.3, 0.2, w * 0.55, al); g.fin(0);
    if (palier >= 2 && (grand ? kk % 2 === 0 || al() < style.balcons : kk % 4 === 1)) {
      const W = grand ? L * 0.62 : L * 0.95; g.boite(0, 0.08, 0.78, W, 0.16, 1.1, trim, or ? 0.12 : 0); g.boite(0, 0.24, 1.3, W, 0.42, 0.04, melange(style.verre, 0xffffff, 0.3), 0.1); g.boite(0, 0.66, 1.3, W, 0.06, 0.08, or ? OR : BLANC);
      g.fin(1); for (const q of [-1, 1]) g.boite(q * W / 2, 0.24, 0.8, 0.05, 0.46, 1.04, or ? OR : BLANC);
      g.cyl(-W * 0.36, 0.24, 1.05, 0.16, 0.2, 0.28, 0xc9764a, 0, 6); g.boule(-W * 0.36, 0.72, 1.05, 0.27, 0x58a84f); if (grand) { g.cyl(W * 0.25, 0.24, 0.95, 0.04, 0.04, 1.2, BLANC, 0, 5); g.cyl(W * 0.25, 1.35, 0.95, 0.55, 0.04, 0.26, T[0], 0.1, 8); } g.fin(0);
    }
    if (palier >= 3) { g.boite(0, 2.47, 0.2, L, 0.07, 0.07, T[4], N); g.boite(0, 0.2, haus ? 0.44 : 0.29, L, 0.06, 0.05, T[4], N); }
  }
  g.repere(0);
  if (rond && (style.colonnes || or || S.length > 8)) for (const [x, z] of pts) g.cyl(x, 0.26, z, S.length > 8 ? 0.09 : 0.17, S.length > 8 ? 0.09 : 0.17, 2.3, or ? OR : S.length > 8 ? style.accent : mur, or ? 0.12 : 0, 6);
  if (palier >= 3 && !rond) for (const [x, z] of dehors) g.boite(x, 0.26, z, 0.08, 2.3, 0.08, T[4], N);
  // Enseignes : support, auvent, étoiles dorées
  const E = placesEnseignes(style, i);
  E.forEach(([a, d], k) => {
    g.repere(a, Math.sin(a) * d, Math.cos(a) * d);
    g.boite(0, 2.36, 0.26, 3.7, 0.76, 0.12, melange(T[0], 0x101428, 0.72)); g.boite(0, 2.3, 0.27, 3.8, 0.06, 0.16, or ? OR : T[4], palier >= 1 ? N : 0.4); g.boite(0, 3.12, 0.27, 3.8, 0.06, 0.16, or ? OR : T[4], palier >= 1 ? N : 0.4);
    if (palier >= 1 && k % 2 === 0) auvent(g, 3.4, T[0], 0xffffff);
    g.fin(1); if (or || f.r) for (const x of [-1.95, 1.95]) { g.boule(x, 2.75, 0.4, 0.24, OR, 0.75); }
    if (palier >= 2) for (let q = 0; q < 7; q++) g.boule(-1.65 + q * 0.55, 3.2, 0.34, 0.06, 0xffe9a8, N); g.fin(0);
  });
  return g.repere(0).finir();
}
const BLANC = 0xf6f3ec;

export function vitres(style, i, f) {
  const g = new Forme(), T = TEINTES[f.r || typeId(f.t)], pts = contour(style, i, -0.1), c = f.r ? melange(T[4], style.verre, 0.35) : style.verre, l = (i % 200) / 255;
  for (const s of cotes(pts)) { if (s.L < 3.4 && (style.forme === 'carre' || style.forme === 'biseau')) continue; g.repere(s.a, s.mx, s.mz); const w = s.L / 2; g.quad([-w, 0.3, 0], [w, 0.3, 0], [w, 2.58, 0], [-w, 2.58, 0], 0, 0, 1, c, l); }
  return g.finir();
}

export function interieur(style, i, f, palier) {
  const g = new Forme(), al = hasard(f.s + 77), id = typeId(f.t), T = TEINTES[f.r || id], sol = contour(style, i, -0.2);
  g.prisme(sol, 0.24, 0.05, T[2], I, T[2], false);
  for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if ((x + z) % 2 === 0 && Math.hypot(x, z) < 3.7 && (Math.abs(x) > 1 || Math.abs(z) > 1)) g.boite(x * 1.25, 0.285, z * 1.25, 1.25, 0.012, 1.25, melange(T[2], 0xffffff, 0.16), I);
  const pl = sol.slice().reverse(); g.prisme(pl.map(([x, z]) => [x, z]).reverse(), 2.9, 0.03, melange(T[1], 0xffffff, 0.3), 0.42);
  g.boite(0, 0.28, 0, 4.0, 2.64, 4.0, T[1], I); g.boite(0, 0.28, 0, 4.06, 0.5, 4.06, melange(T[1], T[3], 0.45), I);
  for (let k = 0; k < 4; k++) { const a = k * 1.5708 + 0.785; g.boite(Math.sin(a) * 4.3, 2.84, Math.cos(a) * 4.3, 0.9, 0.05, 0.9, 0xfff3d6, 0.62, a); }
  meubler(g, id, f.r || null, palier, al, 0.29);
  return g.finir();
}

let IDS = []; export const definirTypes = (l) => { IDS = l; };
export const typeId = (t) => IDS[t];
