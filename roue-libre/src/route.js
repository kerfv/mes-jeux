// Le ruban : une ligne dans l'espace avec, à chaque mètre, un « devant », un « haut » et une « droite ».
// Tout le jeu vit en coordonnées de ruban (s = distance, x = côté, h = hauteur) : on peut donc rouler
// sur une crête, une façade verticale ou un plafond avec exactement les mêmes règles.
import { graine, bruit, fbm, doux, borne, mix } from './hasard.js';

// Le treillis de la ville : rues tous les L mètres, étages tous les H mètres, poutres de B sur E mètres.
export const L = 480, H = 460, B = 76, E = 56, RC = 34, RP = 16;
export const RUE = 6; // demi-largeur de la chaussée

export function creerRoute(monde) {
  const r = graine(monde.graine), pts = [], sections = [], sautees = new Set(), percees = [];
  const ajoute = (p, t, u) => pts.push([p, t, u]);

  // ---------- 1. La crête : une courbe au-dessus du vide, qui finit pile à la porte de la ville ----------
  const LR = monde.crete, D = monde.chute, cote = monde.miroir ? -1 : 1, ph = r() * 6.28, ph2 = r() * 6.28;
  const courbe = (u) => {
    const e = doux(0, 0.3, u);
    return [
      cote * e * (62 * Math.sin(u * 7.2 + 0.4) + 24 * Math.sin(u * 15 + ph)),
      D * (0.25 * u + 0.75 * u * u * (1.6 - 0.6 * u)) + e * 1.5 * Math.sin(u * 46 + ph2) + e * 0.8 * Math.sin(u * 71),
      B / 2 + u * LR,
    ];
  };
  const brut = []; const N = 1600;
  for (let i = 0; i <= N; i++) brut.push(courbe(1 - i / N));
  const lg = [0];
  for (let i = 1; i <= N; i++) lg.push(lg[i - 1] + Math.hypot(brut[i][0] - brut[i - 1][0], brut[i][1] - brut[i - 1][1], brut[i][2] - brut[i - 1][2]));
  const LC = Math.floor(lg[N]); // longueur de la crête, en mètres entiers
  const ech = []; let k = 0;
  for (let s = 0; s <= LC; s++) {
    const c = (s / LC) * lg[N];
    while (k < N - 1 && lg[k + 1] < c) k++;
    const f = (c - lg[k]) / (lg[k + 1] - lg[k]);
    ech.push([0, 1, 2].map((a) => mix(brut[k][a], brut[k + 1][a], f)));
  }
  for (let s = 0; s <= LC; s++) {
    const a = ech[Math.max(0, s - 2)], b = ech[Math.min(LC, s + 2)], fin = doux(LC - 24, LC, s);
    let t = norme([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    t = norme([t[0] * (1 - fin), t[1] * (1 - fin), t[2] * (1 - fin) - fin]);
    const d = t[1]; let u = norme([-t[0] * d, 1 - t[1] * d, -t[2] * d]);
    ajoute(ech[s], t, u);
  }
  sections.push({ type: 'crete', s0: 0, s1: LC });

  // ---------- 2. La ville : lignes droites et virages verticaux qui suivent le treillis ----------
  let p = [0, 0, B / 2], t = [0, 0, -1], u = [0, 1, 0], s = LC;
  const droit = (type, n, plus = {}) => {
    n = Math.round(n);
    for (let i = 1; i <= n; i++) ajoute(p.map((v, a) => v + t[a] * i), t, u);
    p = p.map((v, a) => v + t[a] * n); sections.push({ type, s0: s, s1: s + n, ...plus }); s += n;
  };
  const plie = (sens, rayon) => { // sens = 1 : ça remonte devant toi (creux) ; -1 : ça plonge (bosse)
    const n = Math.round((rayon * Math.PI) / 2), p0 = p, t0 = t, u0 = u;
    for (let i = 1; i <= n; i++) {
      const a = (i / n) * Math.PI / 2, c = Math.cos(a), q = Math.sin(a);
      ajoute(p0.map((v, j) => v + t0[j] * rayon * q + sens * u0[j] * rayon * (1 - c)),
        t0.map((v, j) => v * c + sens * u0[j] * q), u0.map((v, j) => v * c - sens * t0[j] * q));
    }
    [p, t, u] = pts[pts.length - 1]; sections.push({ type: 'courbe', sens, s0: s, s1: s + n }); s += n;
  };
  const libre = L - B;
  droit('porte', B, { entree: true }); percees.push([0, 0, 0, 'bas']);
  if (monde.trace === 'plafond' || monde.trace === 'grand') {
    // Rue, façade de la tour qu'on grimpe, puis la ville du dessus, tête en bas.
    droit('rue', libre - RC); sautees.add('z,0,0,-1,haut');
    plie(1, RC); droit('facade', H - E - 2 * RC); sautees.add('t,0,0,-1,z+');
    plie(1, RC); droit('plafond', libre - RC); sautees.add('z,0,1,-1,bas'); percees.push([0, 0, 0, 'haut']);
    if (monde.trace === 'grand') { droit('porte', B); droit('plafond', 190); sautees.add('z,0,1,0,bas'); }
  } else {
    // Rue, passage sous la tour, plongeon le long de la façade, puis la ville du dessous.
    droit('rue', libre); sautees.add('z,0,0,-1,haut');
    droit('porte', B); percees.push([0, 0, -1, 'bas']); sautees.add('z,0,0,-2,tout');
    plie(-1, RP); droit('plongeon', H - RP - RC); sautees.add('t,0,-1,-1,z-'); sautees.add('n,0,0,-1,z-');
    plie(1, RC); droit('rue', libre - RC); sautees.add('z,0,-1,-2,haut');
    if (monde.trace === 'montagnes') { plie(1, RC); droit('facade', 170); sautees.add('t,0,-1,-2,z+'); } else percees.push([0, -1, -2, 'bas']);
  }
  const longueur = s, n = pts.length;
  // On prolonge le ruban pour que la caméra puisse toujours regarder devant elle.
  for (let i = 1; i <= 90; i++) ajoute(p.map((v, a) => v + t[a] * i), t, u);
  const P = new Float32Array(pts.length * 3), T = P.slice(), U = P.slice();
  pts.forEach((q, i) => { for (let a = 0; a < 3; a++) { P[i * 3 + a] = q[0][a]; T[i * 3 + a] = q[1][a]; U[i * 3 + a] = q[2][a]; } });
  lisse(T, 3); lisse(U, 3);

  const der = pts.length - 2;
  const repere = (s, o) => { // o = { p, t, u, d } ; d = droite
    const c = borne(s, 0, der), i = Math.floor(c), f = c - i, a = i * 3, b = a + 3, av = s - c;
    for (let k = 0; k < 3; k++) {
      o.t[k] = T[a + k] + (T[b + k] - T[a + k]) * f; o.u[k] = U[a + k] + (U[b + k] - U[a + k]) * f;
      o.p[k] = P[a + k] + (P[b + k] - P[a + k]) * f + o.t[k] * av;
    }
    const e = o.t, h = o.u, g = o.d;
    g[0] = e[1] * h[2] - e[2] * h[1]; g[1] = e[2] * h[0] - e[0] * h[2]; g[2] = e[0] * h[1] - e[1] * h[0];
    const m = 1 / Math.hypot(g[0], g[1], g[2]); g[0] *= m; g[1] *= m; g[2] *= m;
    h[0] = g[1] * e[2] - g[2] * e[1]; h[1] = g[2] * e[0] - g[0] * e[2]; h[2] = g[0] * e[1] - g[1] * e[0];
    return o;
  };
  const section = (s) => { for (const q of sections) if (s < q.s1) return q; return sections[sections.length - 1]; };

  // ---------- 3. Le sentier et le relief autour du ruban ----------
  const g = monde.graine % 97;
  const centre = (s) => { // où passe le sentier, à gauche ou à droite du ruban
    const c = 5.4 * Math.sin(s / 21 + g) * Math.sin(s / 57 + 1 + g) + 2.2 * Math.sin(s / 13.5 + g);
    const v = 2.4 * Math.sin(s / 17 + g);
    return mix(c * doux(0, 40, s), v * doux(LC + 30, LC + 90, s), doux(LC - 45, LC - 8, s));
  };
  const foret = (s) => { const u = s / LC; return borne(monde.foret[0] * (1 - doux(0.12, 0.34, u)) + monde.foret[1] + 0.75 * doux(0.55, 0.66, u) * (1 - doux(0.74, 0.82, u)) * monde.foret[0], 0, 1); };
  const demi = (s, c) => (12 + 9 * bruit(s / 38, c * 50 + g)) * (1 - 0.25 * doux(LC - 60, LC, s));
  const sol = (s, x) => {
    if (s >= LC) return 0;
    const d = Math.abs(x - centre(s)), c = x < 0 ? 0 : 1, a = demi(s, c), bord = Math.max(0, Math.abs(x) - a);
    const loin = doux(1.5, 8, d), fin = 1 - doux(LC - 30, LC - 2, s);
    const butte = 5.5 * Math.max(0, bruit(s / 52, c * 31 + g + 9) - 0.42) * 1.7 * doux(4, 15, d) * (1 - doux(16, 30, d));
    const bosses = (fbm(s / 17, x / 15 + g) - 0.5) * 3.2 * loin + (bruit(s / 2.6, x / 2.6) - 0.5) * 0.34 * doux(1.2, 3, d);
    const orniere = -0.2 * (1 - doux(0.2, 1.1, d)) + 0.09 * doux(0.7, 1.2, d) * (1 - doux(1.3, 2.4, d));
    return (butte + bosses) * fin + orniere * fin - Math.pow(bord, 1.62) * 0.105;
  };
  // Jusqu'où on a le droit de rouler, de chaque côté.
  const limite = (s) => (s < LC - 6 ? mix(11.5, 5.5, doux(LC - 40, LC - 6, s)) : 5.4);
  return { longueur, n, sections, section, repere, centre, sol, limite, foret, demi, LC, sautees, percees, graine: monde.graine };
}
function norme(v) { const m = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / m, v[1] / m, v[2] / m]; }
function lisse(A, tours) {
  for (let k = 0; k < tours; k++) {
    const C = A.slice();
    for (let i = 3; i < A.length - 3; i++) A[i] = (C[i - 3] + 2 * C[i] + C[i + 3]) / 4;
  }
}
export const nouveauRepere = () => ({ p: [0, 0, 0], t: [0, 0, -1], u: [0, 1, 0], d: [1, 0, 0] });
