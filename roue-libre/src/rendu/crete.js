// La crête : un ruban de montagne posé dans le vide, avec sa falaise dessous et son abri.
import * as THREE from 'three';
import { graine, bruit, fbm, doux, mix, choix } from '../hasard.js';
import { Bati, lin, ton } from './geo.js';
import { M } from './textures.js';
import { matiereCrete } from './matieres.js';

const COL = [0, 0.35, 0.7, 1.05, 1.4, 1.8, 2.3, 2.9, 3.6, 4.5, 5.6, 7, 8.8, 11, 13.6, 16.6, 20, 24, 29, 35, 42, 50, 60];
const COLS = [...COL.slice(1).reverse().map((x) => -x), ...COL];

export function creerCrete(scene, monde, route, texSol, jeter) {
  const LC = route.LC, pas = 1.25, S0 = -36, nl = Math.ceil((LC - S0) / pas), nc = COLS.length, R = { p: [0, 0, 0], t: [0, 0, 0], u: [0, 0, 0], d: [0, 0, 0] };
  const P = new Float32Array((nl + 1) * nc * 3), N = P.slice(), U = new Float32Array((nl + 1) * nc * 2), Me = new Float32Array((nl + 1) * nc * 4);
  for (let i = 0; i <= nl; i++) {
    const s = Math.min(LC, S0 + i * pas), c = route.centre(s), f = route.foret(s); route.repere(s, R);
    for (let j = 0; j < nc; j++) {
      const a = Math.abs(COLS[j]), x = COLS[j] + c * (1 - doux(5, 22, a)), y = route.sol(s, x), k = (i * nc + j) * 3;
      for (let e = 0; e < 3; e++) P[k + e] = R.p[e] + R.d[e] * x + R.u[e] * y;
      const u = (i * nc + j) * 2; U[u] = x; U[u + 1] = s;
      const m = (i * nc + j) * 4, d = Math.abs(x - c), dem = route.demi(s, x < 0 ? 0 : 1), pente = Math.max(0, Math.abs(x) - dem);
      Me[m] = d; Me[m + 1] = f * (0.5 + 0.7 * bruit(s / 12, x / 9)); Me[m + 2] = doux(4, 17, pente + (bruit(s / 6, x / 6) - 0.5) * 9) * 0.9; Me[m + 3] = (fbm(s / 30 + 8, x / 22) - 0.5) * 2.2;
    }
  }
  const at = (i, j, e) => P[(Math.max(0, Math.min(nl, i)) * nc + Math.max(0, Math.min(nc - 1, j))) * 3 + e];
  for (let i = 0; i <= nl; i++) for (let j = 0; j < nc; j++) {
    const ax = at(i, j + 1, 0) - at(i, j - 1, 0), ay = at(i, j + 1, 1) - at(i, j - 1, 1), az = at(i, j + 1, 2) - at(i, j - 1, 2), bx = at(i + 1, j, 0) - at(i - 1, j, 0), by = at(i + 1, j, 1) - at(i - 1, j, 1), bz = at(i + 1, j, 2) - at(i - 1, j, 2);
    const x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, m = 1 / (Math.hypot(x, y, z) || 1), k = (i * nc + j) * 3; N[k] = x * m; N[k + 1] = y * m; N[k + 2] = z * m;
  }
  const mat = matiereCrete(texSol, monde.terre), bloc = 40; jeter.push(mat);
  for (let a = 0; a < nl; a += bloc) {
    const b = Math.min(nl, a + bloc), g = new THREE.BufferGeometry(), I = [], o = a * nc, fin = (b + 1) * nc;
    g.setAttribute('position', new THREE.BufferAttribute(P.slice(o * 3, fin * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N.slice(o * 3, fin * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(U.slice(o * 2, fin * 2), 2)); g.setAttribute('melange', new THREE.BufferAttribute(Me.slice(o * 4, fin * 4), 4));
    for (let i = 0; i < b - a; i++) for (let j = 0; j < nc - 1; j++) { const q = i * nc + j; I.push(q, q + 1, q + nc, q + 1, q + nc + 1, q + nc); }
    g.setIndex(I); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = true; m.matrixAutoUpdate = false; scene.add(m); jeter.push(m, g);
  }
  // Dessous de la crête : une quille de roche suspendue dans le vide
  const b = new Bati(), roche = lin(monde.terre.roche), nq = Math.floor((LC - S0) / 9), an = [];
  for (let i = 0; i <= nq; i++) {
    const s = Math.min(LC, S0 + i * 9), l = []; route.repere(s, R); const serre = 1 - 0.75 * (1 - doux(S0, 30, s)) ;
    for (const [x, y] of [[-60, null], [-63, -78], [-50, -104], [-30, -138], [-8, -170], [12, -164], [34, -132], [52, -100], [62, -76], [60, null]]) {
      const X = x * (y === null ? 1 : mix(0.8, 1.1, bruit(s / 14, x))) * (y === null ? 1 : serre), Y = y === null ? route.sol(s, x) + 0.4 : y * mix(0.7, 1.25, bruit(s / 20 + 5, x / 9)) * (0.35 + 0.65 * serre) - 10; l.push([R.p[0] + R.d[0] * X, R.p[1] + R.d[1] * X + Y, R.p[2] + R.d[2] * X]);
    } an.push(l);
  }
  for (let i = 0; i < nq; i++) for (let j = 0; j < 9; j++) { const k = 0.5 + 0.5 * bruit(i * 1.7, j * 3.1); b.quad(an[i][j], an[i + 1][j], an[i + 1][j + 1], an[i][j + 1], ton(roche, k * (j === 0 || j === 8 ? 1.1 : 0.62)), M.pierre, null); }
  for (let j = 1; j < 8; j++) b.tri(an[0][0], an[0][j], an[0][j + 1], ton(roche, 0.6), M.pierre);
  return b;
}

// Les abris au bord du chemin, un style par monde
export function creerAbris(b, monde, route) {
  const r = graine(monde.graine + 77), LC = route.LC, R = { p: [0, 0, 0], t: [0, 0, 0], u: [0, 0, 0], d: [0, 0, 0] }, m4 = (s, x, ry = 0) => { route.repere(s, R); const y = route.sol(s, x), t = [R.t[0], 0, R.t[2]], n = Math.hypot(t[0], t[2]); b.entre(new b.m.constructor().makeBasis(new THREE.Vector3(-t[2] / n, 0, t[0] / n), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-t[0] / n, 0, -t[2] / n)).setPosition(R.p[0] + R.d[0] * x + R.u[0] * y, R.p[1] + R.d[1] * x + R.u[1] * y, R.p[2] + R.d[2] * x + R.u[2] * y)); b.pose(0, 0, 0, ry); };
  const fin = () => { b.sort(); b.sort(); };
  [0.46, 0.7].forEach((u, i) => {
    const s = Math.round(u * LC), cote = i ? -1 : 1, x = route.centre(s) + cote * 10.5; m4(s, x, cote > 0 ? -1.25 : 1.25); ABRIS[monde.abri](b, r); fin();
    if (monde.abri === 'chalet' || monde.abri === 'mas') { m4(s - 8, x - cote * 1, 0.3); // tas de bois
      for (let y = 0; y < 5; y++) for (let k = 0; k < 7 - y; k++) buche(b, (k - (7 - y) / 2) * 0.5, 0.25 + y * 0.43, 0, 2.2, 0.25, r); fin(); }
  });
  // Clôture et panneaux de randonnée
  for (const [u0, u1, cote] of [[0.36, 0.44, 1], [0.6, 0.67, -1]]) for (let s = u0 * LC; s < u1 * LC; s += 3) {
    const x = route.centre(s) + cote * 5.2; if (monde.id === 'lune') continue; m4(s, x); b.boite(-0.09, -0.3, -0.09, 0.09, 1.25 + r() * 0.15, 0.09, lin('#8a6f50'), { l: M.bois }); fin();
    route.repere(s, R); const p = (q, h) => { route.repere(q, R); const X = route.centre(q) + cote * 5.2, y = route.sol(q, X) + h; return [0, 1, 2].map((e) => R.p[e] + R.d[e] * X + R.u[e] * y); };
    for (const h of [0.5, 0.95]) { const A = p(s, h), C = p(s + 3, h + (r() - 0.5) * 0.1), v = 0.07, up = [0, v * 2, 0], c = lin('#97795a'), A2 = A.map((q, e) => q + up[e]), C2 = C.map((q, e) => q + up[e]); b.quad(A, C, C2, A2, c, M.bois); b.quad(C, A, A2, C2, c, M.bois); }
  }
  for (const u of [0.05, 0.3, 0.56, 0.84]) { const s = u * LC, cote = r() > 0.5 ? 1 : -1; m4(s, route.centre(s) + cote * 2.9); b.boite(-0.06, -0.2, -0.06, 0.06, 1.9, 0.06, lin('#7a5f42'), { l: M.bois }); b.boite(-0.55, 1.5, -0.03, 0.4, 1.78, 0.03, lin('#f0c22e'), { bas: 1, dessous: true }); b.boite(-0.4, 1.15, -0.03, 0.5, 1.4, 0.03, lin('#efe9da'), { bas: 1, dessous: true }); b.boite(-0.45, 1.6, 0.031, 0.2, 1.68, 0.035, [0.03, 0.03, 0.03]); fin(); }
}
const buche = (b, x, y, z, l, R, r) => { const c = ton(lin('#6f5238'), 0.8 + r() * 0.5), n = 8; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, q = ((i + 1) / n) * 6.283, A = [x + Math.cos(a) * R, y + Math.sin(a) * R], C = [x + Math.cos(q) * R, y + Math.sin(q) * R]; b.quad([A[0], A[1], z + l / 2], [A[0], A[1], z - l / 2], [C[0], C[1], z - l / 2], [C[0], C[1], z + l / 2], c, M.bois); b.tri([x, y, z + l / 2], [A[0], A[1], z + l / 2], [C[0], C[1], z + l / 2], lin('#d9b483'), 0); b.tri([x, y, z - l / 2], [C[0], C[1], z - l / 2], [A[0], A[1], z - l / 2], lin('#c9a473'), 0); } };
const rondin = (b, x0, x1, y, z, R, c) => { const n = 7; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, q = ((i + 1) / n) * 6.283; b.quad([x0, y + Math.cos(a) * R, z + Math.sin(a) * R], [x1, y + Math.cos(a) * R, z + Math.sin(a) * R], [x1, y + Math.cos(q) * R, z + Math.sin(q) * R], [x0, y + Math.cos(q) * R, z + Math.sin(q) * R].slice(), ton(c, 0.75 + 0.35 * Math.max(0, Math.cos(a))), M.bois); b.tri([x1, y, z], [x1, y + Math.cos(q) * R, z + Math.sin(q) * R].slice(), [x1, y + Math.cos(a) * R, z + Math.sin(a) * R], lin('#d9b483')); b.tri([x0, y, z], [x0, y + Math.cos(a) * R, z + Math.sin(a) * R], [x0, y + Math.cos(q) * R, z + Math.sin(q) * R], lin('#c9a473')); } };
const fenetre = (b, x, y, z, w, h) => { b.boite(x - w / 2 - 0.1, y - 0.1, z, x + w / 2 + 0.1, y + h + 0.1, z + 0.08, lin('#e6d3ae')); b.boite(x - w / 2, y, z + 0.05, x + w / 2, y + h, z + 0.1, [0.1, 0.11, 0.12]); b.boite(x - 0.04, y, z + 0.1, x + 0.04, y + h, z + 0.14, lin('#e6d3ae')); b.boite(x - w / 2, y + h * 0.5 - 0.04, z + 0.1, x + w / 2, y + h * 0.5 + 0.04, z + 0.14, lin('#e6d3ae')); for (const s of [-1, 1]) b.boite(x + s * (w / 2 + 0.35) - 0.24, y - 0.05, z, x + s * (w / 2 + 0.35) + 0.24, y + h + 0.05, z + 0.09, lin('#c9ab7c'), { l: M.bois }); };
const pan = (b, W, D, y, h, col, l, deb = 0.9) => { const x = W / 2 + deb, z = D / 2 + deb, p = (h * deb) / (D / 2); for (const s of [1, -1]) { const A = [-x * s, y - p, z * s], B = [x * s, y - p, z * s], C = [x * s, y + h, 0], E = [-x * s, y + h, 0]; b.quad(A, B, C, E, col, l); const u = 0.18, f = (q) => [q[0], q[1] - u, q[2]]; b.quad(f(B), f(A), f(E), f(C), ton(col, 0.3), l); b.quad(f(A), f(B), B, A, ton(col, 0.55), 0); b.quad(f(B), f(C), C, B, ton(col, 0.6), 0); b.quad(f(E), f(A), A, E, ton(col, 0.6), 0); } };
const ABRIS = {
  chalet(b, r) {
    const c = lin('#a5743f'), W = 7, D = 5.6; b.boite(-W / 2 - 0.1, -1.2, -D / 2 - 0.1, W / 2 + 0.1, 0.55, D / 2 + 0.1, lin('#9a9184'), { l: M.pierre });
    for (let i = 0; i < 8; i++) { const y = 0.75 + i * 0.36; for (const z of [-D / 2, D / 2]) rondin(b, -W / 2 - 0.35, W / 2 + 0.35, y, z, 0.2, ton(c, 0.85 + r() * 0.3)); b.pose(0, 0, 0, Math.PI / 2); for (const z of [-W / 2, W / 2]) rondin(b, -D / 2 - 0.35, D / 2 + 0.35, y + 0.18, z, 0.2, ton(c, 0.85 + r() * 0.3)); b.sort(); }
    for (let i = 0; i < 6; i++) { const y = 3.8 + i * 0.36, l = D / 2 * (1 - i / 6.6); b.pose(0, 0, 0, Math.PI / 2); for (const z of [-W / 2, W / 2]) rondin(b, -l, l, y, z, 0.2, ton(c, 0.8 + r() * 0.3)); b.sort(); }
    const g = lin('#8f8474'), h = 2.5; pan(b, W, D, 3.7, h, g, M.bois, 1);
    for (const s of [1, -1]) for (let i = 0; i < 11; i++) for (const t of [0.12, 0.5, 0.9]) if (r() > 0.32) { const z = (D / 2 + 0.9) * (1 - t) * s, y = 3.7 + h * (1 - Math.abs(z) / (D / 2)) + 0.12, x = -4 + i * 0.8 + r() * 0.3, q = 0.13 + r() * 0.13; b.boite(x - q, y - 0.1, z - q, x + q, y + q * 1.3, z + q, ton(lin('#c9bfae'), 0.7 + r() * 0.5), { l: M.pierre }); }
    b.pose(0, 0, 0); fenetre(b, -1.6, 1.5, D / 2 + 0.16, 1.1, 1); b.boite(0.9, 0.5, D / 2 + 0.1, 2.1, 2.7, D / 2 + 0.3, lin('#c79a5c'), { l: M.bois }); b.sort(); b.boite(1.2, 5, -1, 1.9, 7, -0.4, lin('#8f8678'), { l: M.pierre });
    for (const x of [-4.1, 4.1]) b.boite(x - 0.12, -0.8, D / 2 + 0.7, x + 0.12, 3, D / 2 + 0.94, ton(c, 0.8), { l: M.bois });
  },
  mas(b, r) { const c = lin('#d9c19a'); b.boite(-5, -1.2, -3, 5, 3.8, 3, c, { l: M.pierre }); pan(b, 10, 6, 3.8, 1.9, lin('#c98a5c'), M.toit, 0.5); fenetre(b, -2.6, 1.3, 3, 1, 1.3); fenetre(b, 2.8, 1.3, 3, 1, 1.3); b.boite(-0.6, 0, 3, 0.6, 2.3, 3.1, lin('#7f98a8'), { l: M.bois }); b.boite(5, -1.2, -2, 8, 2.6, 2, ton(c, 0.95), { l: M.pierre, lt: M.toit, ct: lin('#c98a5c') }); void r; },
  the(b) { const p = lin('#7a4a30'); b.boite(-4, -1, -3, 4, 0.4, 3, lin('#8f8a82'), { l: M.pierre }); for (const x of [-3.4, 3.4]) for (const z of [-2.4, 2.4]) b.boite(x - 0.15, 0.4, z - 0.15, x + 0.15, 3.4, z + 0.15, p, { l: M.bois }); b.boite(-3.3, 0.4, -2.3, 3.3, 3.2, 0.4, lin('#efe3c8'), { l: M.fenetre }); const X = 5.2, Z = 4.2, t = lin('#465560'); for (const s of [1, -1]) { b.quad([-X * s, 3.2, Z * s], [X * s, 3.2, Z * s], [2.4 * s, 5.2, 0.5 * s], [-2.4 * s, 5.2, 0.5 * s], t, M.toit2); b.tri([X * s, 3.2, Z * s], [X * s, 3.2, -Z * s], [2.4 * s, 5.2, 0], ton(t, 0.85), M.toit2); } b.quad([-X, 3.18, -Z], [X, 3.18, -Z], [X, 3.18, Z], [-X, 3.18, Z], [0.1, 0.06, 0.04], M.bois); b.boite(-2.8, 5, -0.6, 2.8, 5.6, 0.6, ton(t, 0.7)); for (const x of [-3, 0, 3]) { b.boite(x - 0.28, 2.2, 3.4, x + 0.28, 2.9, 3.9, lin('#e2492f'), { bas: 1 }); } },
  tente(b, r) { const cs = ['#e2c59a', '#b5482f', '#e2c59a', '#2f7f78']; for (let i = 0; i < 4; i++) { const x0 = -4 + i * 2, x1 = x0 + 2, c = lin(cs[i]); for (const s of [1, -1]) { b.quad([x0 * s, 0.3, 3.4 * s], [x1 * s, 0.3, 3.4 * s], [x1 * s, 3, 1.6 * s], [x0 * s, 3, 1.6 * s], c); b.quad([x0 * s, 3, 1.6 * s], [x1 * s, 3, 1.6 * s], [x1 * s, 3.9, 0], [x0 * s, 3.9, 0], ton(c, 1.05)); } } b.tri([4, 0.3, 3.4], [4, 0.3, -3.4], [4, 3.9, 0], lin('#c9a878')); b.tri([-4, 0.3, -3.4], [-4, 0.3, 3.4], [-4, 3.9, 0], lin('#c9a878')); b.boite(-1, 0, 3.5, 1, 0.05, 6, lin('#a83a34')); for (let i = 0; i < 4; i++) b.tour(-3 + i * 2, 0, 5 + r(), [[0.2, 0], [0.42, 0.35], [0.36, 0.7], [0.16, 0.85], [0.22, 1]], 9, lin(choix(r, ['#c4683c', '#d98a4a', '#2f7f78']))); },
  chapelle(b) { const m = [0.96, 0.95, 0.91], c = lin('#2468b8'); b.boite(-2.6, -1, -3.6, 2.6, 3.4, 3.6, m); b.tour(0, 3.4, -0.6, [[2.1, 0], [2.1, 0.9], [2, 1], [1.8, 2], [1.1, 2.9], [0, 3.2]], 14, c, 0, { cols: [m, m, c, c, ton(c, 1.1)] }); b.boite(-1.4, 3.4, 3, 1.4, 5.6, 3.6, m); b.boite(-0.4, 5.6, 3.1, 0.4, 6.7, 3.5, m); b.boite(-0.6, 0, 3.6, 0.6, 2.2, 3.68, c, { l: M.bois }); b.boite(-0.05, 6.7, 3.25, 0.05, 7.7, 3.35, m); b.boite(-0.3, 7.2, 3.25, 0.3, 7.32, 3.35, m); b.boite(2.6, -1, -3.6, 4.4, 0.8, 3.6, m); },
  capsule(b) { const w = [0.88, 0.89, 0.93], o = lin('#ff8a52'); b.tour(0, 0.9, 0, [[2.6, 0], [3.1, 0.8], [3.2, 1.8], [2.7, 3], [1.6, 3.9], [0, 4.2]], 16, w, 0, { cols: [w, w, w, lin('#9fdcec'), lin('#9fdcec')] }); b.tour(0, 1.7, 0, [[3.24, 0], [3.3, 0.35]], 16, o); for (let i = 0; i < 4; i++) { b.pose(0, 0, 0, i * 1.571 + 0.78); b.boite(2.2, -0.5, -0.12, 3.2, 1.2, 0.12, ton(w, 0.6)); b.boite(2.8, -0.5, -0.5, 3.6, 0.1, 0.5, ton(w, 0.8)); b.sort(); } b.boite(-0.8, 0.6, 2.6, 0.8, 2.8, 3.5, ton(w, 0.9)); b.boite(-0.55, 0.7, 3.5, 0.55, 2.5, 3.56, o); b.boite(1, 4, -0.2, 1.1, 7, -0.1, w); b.tour(1.05, 7, -0.15, [[0.1, 0], [0.9, 0.5]], 10, w); },
};
export { rondin, buche };
