// Le personnage : volumes sculptes par champs de distance, squelette de 16 os, cinematique inverse, materiel.
import { T, U, HEAD, LIGHT, clamp, lerp, ss } from './noyau.js';
import { mat } from './monde.js';

const V = (x, y, z) => new T.Vector3(x, y, z);
const J = { P: V(0, .96, 0), S: V(0, 1.14, .01), C: V(0, 1.34, .015), N: V(0, 1.5, 0), H: V(0, 1.68, -.02),
  sR: V(.185, 1.43, .01), eR: V(.36, 1.2, .02), wR: V(.5, .98, -.02), tR: V(.555, .895, -.035), hR: V(.095, .92, 0), kR: V(.125, .51, -.02), aR: V(.14, .12, .02), oR: V(.15, .06, -.16) };
for (const k of ['s', 'e', 'w', 't', 'h', 'k', 'a', 'o']) { const p = J[k + 'R']; J[k + 'L'] = V(-p.x, p.y, p.z); }
// os : [debut, fin, vecteur de reference au repos]
const F0 = V(0, 0, -1), B0 = V(0, 0, 1), U0 = V(0, 1, 0);
const OS = [['P', 'S', F0], ['S', 'C', F0], ['C', 'N', F0], ['N', 'H', F0], ['sR', 'eR', B0], ['eR', 'wR', B0], ['wR', 'tR', B0], ['sL', 'eL', B0], ['eL', 'wL', B0], ['wL', 'tL', B0], ['hR', 'kR', F0], ['kR', 'aR', F0], ['aR', 'oR', U0], ['hL', 'kL', F0], ['kL', 'aL', F0], ['aL', 'oL', U0]];
const _x = V(), _y = V(), _z = V();
function repere(m, a, b, ref) { _y.subVectors(b, a).normalize(); _x.crossVectors(_y, ref); if (_x.lengthSq() < 1e-6) _x.set(1, 0, 0); _x.normalize(); _z.crossVectors(_x, _y); return m.makeBasis(_x, _y, _z).setPosition(a); }
const REPOS = OS.map(([a, b, r]) => repere(new T.Matrix4(), J[a], J[b], r).invert());

// ---------- champs de distance ----------
const smin = (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k); return lerp(b, a, h) - k * h * (1 - h); };
const ell = (p, x, y, z, a, b, c) => { const X = (p.x - x) / a, Y = (p.y - y) / b, Z = (p.z - z) / c, k = Math.sqrt(X * X + Y * Y + Z * Z), q = Math.sqrt((X / a) ** 2 + (Y / b) ** 2 + (Z / c) ** 2); return k * (k - 1) / Math.max(q, 1e-5); };
let tCap = 0; const cap = (p, a, b, r0, r1) => { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy + (p.z - a.z) * dz) / (dx * dx + dy * dy + dz * dz)); tCap = t; return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t, p.z - a.z - dz * t) - lerp(r0, r1, t); };
const box = (p, x, y, z, a, b, c, r) => { const X = Math.abs(p.x - x) - a + r, Y = Math.abs(p.y - y) - b + r, Z = Math.abs(p.z - z) - c + r; return Math.hypot(Math.max(X, 0), Math.max(Y, 0), Math.max(Z, 0)) + Math.min(Math.max(X, Y, Z), 0) - r; };
const boudin = (t, n, a) => -a * Math.sqrt(Math.abs(Math.sin(t * Math.PI * n)) + .02);
const pli = (p, a) => a * Math.sin(p.y * 62 + 2.4 * Math.sin(p.x * 19 + p.y * 9) + 2 * Math.sin(p.z * 23));
const PARTS = [
  { id: 0, os: [0, 1, 2, 4, 5, 7, 8], b: [-.62, .8, -.24, .62, 1.62, .26], h: .0135, f: p => { // doudoune
    const q = { x: Math.abs(p.x), y: p.y, z: p.z }; let d = smin(ell(p, 0, 1.33, .005, .205, .175, .14), ell(p, 0, 1.12, 0, .185, .2, .132), .07); d = smin(d, ell(p, 0, .955, .003, .198, .13, .147), .06); d = smin(d, cap(q, V(0, 1.42, .008), J.sR, .078, .078), .05); d += boudin((p.y - .86) / .085, 1, .0115) * ss(.03, .1, 1.47 - p.y + .02);
    let a = cap(q, J.sR, J.eR, .085, .073); a += boudin(tCap * 3.4, 1, .010); let b = cap(q, J.eR, J.wR, .073, .06); b += boudin(tCap * 3.2, 1, .009); const w = tCap; const bras = Math.max(smin(a, b, .03), w >= 1 ? .02 : -1);
    d = smin(d, bras, .035); d = smin(d, ell(p, 0, 1.485, .095, .125, .07, .085), .03); d = smin(d, cap(p, V(0, 1.47, 0), V(0, 1.55, -.005), .098, .09), .03); return Math.max(d, .862 - p.y + .012 * Math.cos(p.x * 9), p.y - 1.572); } },
  { id: 1, os: [0, 10, 11, 13, 14], b: [-.3, .1, -.22, .3, 1.05, .22], h: .0145, f: p => { const q = { x: Math.abs(p.x), y: p.y, z: p.z }; let d = ell(p, 0, .93, 0, .168, .125, .13); let a = cap(q, J.hR, J.kR, .112, .094), b = cap(q, J.kR, V(.142, .13, .012), .094, .108); a = smin(a, b, .04); d = smin(d, a, .05); d += pli(p, .0055 * (.35 + Math.exp(-(((p.y - .5) / .12) ** 2)) + Math.exp(-(((p.y - .2) / .1) ** 2)))); return Math.max(d, .135 - p.y); } },
  { id: 2, os: [5, 6, 8, 9], b: [-.7, .76, -.16, .7, 1.1, .14], h: .0115, f: p => { const q = { x: Math.abs(p.x), y: p.y, z: p.z }; let d = cap(q, J.wR, J.tR, .046, .05); d = smin(d, cap(q, V(.49, .97, -.03), V(.51, .915, -.088), .024, .021), .015); d = smin(d, cap(q, V(.468, 1.03, -.012), J.wR, .062, .056), .02); return d; } },
  { id: 3, os: [11, 12, 14, 15], b: [-.26, .0, -.26, .26, .36, .16], h: .0125, f: p => { const q = { x: Math.abs(p.x), y: p.y, z: p.z }; let d = cap(q, V(.136, .31, .0), V(.142, .12, .018), .073, .07); d = smin(d, box(q, .147, .07, -.045, .054, .058, .155, .03), .035); d -= .006 * ss(.012, 0, Math.abs(((p.y - .1) % .06 + .06) % .06 - .03)) * ss(-.02, -.05, p.z) * (p.y > .1 ? 1 : 0); return Math.max(d, .014 - p.y); } },
  { id: 4, os: [3], b: [-.17, 1.52, -.22, .17, 1.88, .2], h: .0125, f: p => { let d = ell(p, 0, 1.725, .008, .124, .122, .148); d = smin(d, ell(p, 0, 1.655, .03, .121, .095, .1), .03); d = Math.max(d, -box(p, 0, 1.63, -.13, .3, .085, .115, .03)); d = smin(d, box(p, 0, 1.728, -.142, .082, .011, .026, .009), .02); d += .004 * ss(.01, 0, Math.abs(Math.abs(p.x) - .045)) * (p.y > 1.77 ? 1 : 0); return Math.max(d, 1.585 - p.y); } },
  { id: 5, os: [2, 3], b: [-.13, 1.42, -.17, .13, 1.76, .13], h: .012, f: p => { let d = ell(p, 0, 1.655, -.025, .086, .11, .1); d = smin(d, cap(p, V(0, 1.46, 0), V(0, 1.6, -.01), .076, .07), .04); return d + pli(p, .004) * ss(1.62, 1.55, p.y); } },
  { id: 7, os: [3], b: [-.13, 1.6, -.2, .13, 1.76, -.0], h: .0095, f: p => Math.max(ell(p, 0, 1.678, -.05, .1, .057, .092), -ell(p, 0, 1.678, -.09, .083, .043, .15), p.z + .03) },
  { id: 6, os: [3], b: [-.12, 1.62, -.19, .12, 1.74, -.03], h: .0095, f: p => Math.max(ell(p, 0, 1.678, -.05, .091, .05, .086), p.z + .06) },
  { id: 8, os: [1, 2], b: [-.18, .98, .08, .18, 1.5, .3], h: .0135, f: p => { let d = box(p, 0, 1.245, .185, .128, .19, .058, .045); d = smin(d, box(p, 0, 1.18, .235, .09, .1, .03, .028), .012); return d + .004 * Math.sin(p.y * 40) * ss(.05, .0, Math.abs(p.x)) * 0; } },
];
const sph = (p, x, y, z, r) => Math.hypot(p.x - x, p.y - y, p.z - z) - r, abx = p => ({ x: Math.abs(p.x), y: p.y, z: p.z });
const ACC = { // id : 12 fourrure blanche, 13 couleur du casque, 14 bois, 15 couleur de la veste, 16 or
  noel: [{ id: 13, os: [3], b: [-.2, 1.7, -.2, .3, 2.06, .34], h: .0135, f: p => { let d = ell(p, 0, 1.8, .012, .138, .1, .162); d = smin(d, cap(p, V(.0, 1.84, .02), V(.05, 1.965, .1), .105, .062), .05); d = smin(d, cap(p, V(.05, 1.965, .1), V(.15, 1.9, .215), .06, .034), .035); return Math.max(d, 1.755 - p.y) + pli(p, .003); } },
    { id: 12, os: [3], b: [-.2, 1.7, -.22, .3, 1.98, .34], h: .0135, f: p => { const q = Math.hypot(p.x / .92, (p.z - .008) / 1.1) - .132, a = Math.hypot(q, (p.y - 1.768) * .95) - .032; return Math.min(a, sph(p, .168, 1.868, .235, .05)) + .004 * Math.sin(p.x * 90) * Math.sin(p.y * 90 + p.z * 70); } }],
  renne: [{ id: 14, os: [3], b: [-.42, 1.78, -.14, .42, 2.22, .2], h: .013, f: p => { const q = abx(p); let d = cap(q, V(.07, 1.8, .02), V(.15, 1.98, .05), .021, .018); d = smin(d, cap(q, V(.15, 1.98, .05), V(.3, 2.15, .02), .018, .011), .012); d = smin(d, cap(q, V(.15, 1.98, .05), V(.12, 2.14, -.02), .015, .010), .012); return smin(d, cap(q, V(.225, 2.065, .035), V(.34, 2.05, -.04), .014, .009), .012); } }],
  oreilles: [{ id: 13, os: [3], b: [-.18, 1.76, -.08, .18, 2.02, .1], h: .0125, f: p => { const q = abx(p), t = clamp((q.y - 1.79) / .185), r = lerp(.058, .006, t); return Math.max(Math.hypot((q.x - .078 - t * .02) / 1.05, (q.z - .01) / .55) - r, q.y - 1.985, 1.77 - q.y) * .7; } },
    { id: 12, os: [3], b: [-.16, 1.9, -.07, .16, 2.03, .09], h: .012, f: p => { const q = abx(p), t = clamp((q.y - 1.79) / .185), r = lerp(.064, .012, t); return Math.max(Math.hypot((q.x - .078 - t * .02) / 1.05, (q.z - .01) / .6) - r, q.y - 1.995, 1.925 - q.y) * .7; } }],
  crete: [{ id: 15, os: [3], b: [-.05, 1.76, -.2, .05, 2.08, .24], h: .0125, f: p => { const a = Math.atan2(p.y - 1.72, p.z - .008), r = Math.hypot(p.y - 1.72, p.z - .008), e = .2 + .085 * Math.abs(Math.sin(a * 6.5)); return Math.max(Math.abs(p.x) - .017 * (1.5 - (r - .1) / .22), r - e - .02, .1 - r, .35 - a, a - 2.95) * .8; } }],
  aileron: [{ id: 15, os: [1, 2], b: [-.05, 1.05, .2, .05, 1.62, .66], h: .0145, f: p => { const u = clamp((p.y - 1.12) / .42), av = .22 + .30 * Math.sin(u * 1.75), ar = .2; return Math.max(Math.abs(p.x) - .022 * (1.25 - u * .7), p.z - av - .03, ar - p.z, p.y - 1.54, 1.12 - p.y + (p.z - .2) * .25) * .85; } }],
  queue: [{ id: 17, os: [0], b: [-.14, .74, .06, .18, 1.2, .86], h: .0145, f: p => { let d = cap(p, V(0, .97, .11), V(0, .86, .32), .04, .082); d = smin(d, cap(p, V(0, .86, .32), V(.03, .93, .56), .082, .072), .04); d = smin(d, cap(p, V(.03, .93, .56), V(.045, 1.07, .74), .072, .016), .03); return d + pli(p, .004); } }],
  couronne: [{ id: 16, os: [3], b: [-.18, 1.78, -.2, .18, 2.0, .22], h: .0115, f: p => { const a = Math.atan2(p.x, p.z - .008), r = Math.hypot(p.x / .96, (p.z - .008) / 1.1), haut = 1.868 + .075 * Math.abs(Math.cos(a * 3.5)) ** 1.5; return Math.max(Math.abs(r - .112 - (p.y - 1.8) * .12) - .0105, p.y - haut, 1.8 - p.y) * .85; } }],
};
function surfaceNets({ f, b, h }) {
  const nx = Math.ceil((b[3] - b[0]) / h) + 1, ny = Math.ceil((b[4] - b[1]) / h) + 1, nz = Math.ceil((b[5] - b[2]) / h) + 1, D = new Float32Array(nx * ny * nz), p = { x: 0, y: 0, z: 0 }, at = (i, j, k) => D[(k * ny + j) * nx + i];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { p.x = b[0] + i * h; p.y = b[1] + j * h; p.z = b[2] + k * h; D[(k * ny + j) * nx + i] = f(p); }
  const id = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const c = []; let m = 0; for (let q = 0; q < 8; q++) { c[q] = at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2)); if (c[q] < 0) m |= 1 << q; } if (m === 0 || m === 255) continue; let x = 0, y = 0, z = 0, n = 0; for (const [a, e] of E) { if ((c[a] < 0) === (c[e] < 0)) continue; const t = c[a] / (c[a] - c[e]); x += lerp(a & 1, e & 1, t); y += lerp(a >> 1 & 1, e >> 1 & 1, t); z += lerp(a >> 2, e >> 2, t); n++; } id[(k * ny + j) * nx + i] = P.length / 3; P.push(b[0] + (i + x / n) * h, b[1] + (j + y / n) * h, b[2] + (k + z / n) * h); }
  const g = (i, j, k) => id[(k * ny + j) * nx + i], quad = (a, b2, c, d, s) => { if (a < 0 || b2 < 0 || c < 0 || d < 0) return; s ? I.push(a, b2, c, a, c, d) : I.push(a, c, b2, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s = at(i, j, k) < 0; if (s !== at(i + 1, j, k) < 0) quad(g(i, j - 1, k - 1), g(i, j, k - 1), g(i, j, k), g(i, j - 1, k), s); if (s !== at(i, j + 1, k) < 0) quad(g(i - 1, j, k - 1), g(i - 1, j, k), g(i, j, k), g(i, j, k - 1), s); if (s !== at(i, j, k + 1) < 0) quad(g(i - 1, j - 1, k), g(i, j - 1, k), g(i, j, k), g(i - 1, j, k), s); }
  return [P, I];
}
function corps(parts = PARTS, gros = 1) {
  const P = [], Nn = [], M = [], SI = [], SW = [], I = [], seg = OS.map(([a, b]) => [J[a], J[b]]);
  for (const q of parts) {
    const [p, ix] = surfaceNets(gros === 1 ? q : { ...q, h: q.h * (q.id === 6 || q.id === 7 ? Math.min(gros, 1.45) : gros) }), o = P.length / 3; for (const i of ix) I.push(i + o);
    for (let i = 0; i < p.length; i += 3) { const v = { x: p[i], y: p[i + 1], z: p[i + 2] }, e = .006, g = [0, 0, 0]; ['x', 'y', 'z'].forEach((k, a) => { const s = v[k]; v[k] = s + e; g[a] = q.f(v); v[k] = s - e; g[a] -= q.f(v); v[k] = s; }); const l = Math.hypot(...g) || 1; P.push(v.x, v.y, v.z); Nn.push(g[0] / l, g[1] / l, g[2] / l); M.push(q.id);
      let w = q.os.filter(b => b < 4 || b > 15 || (Math.abs(v.x) < .02 && q.id === 1) || ((b >= 4 && b < 7) || (b >= 10 && b < 13)) === (v.x > 0)).map(b => [b, 1 / Math.pow(Math.max(cap(v, seg[b][0], seg[b][1], 0, 0), .004) + .012, q.id === 0 ? 6 : 5)]).sort((a, b) => b[1] - a[1]).slice(0, 4); while (w.length < 4) w.push([0, 0]); const s = w.reduce((a, b) => a + b[1], 0); SI.push(...w.map(a => a[0])); SW.push(...w.map(a => a[1] / s)); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); g.setAttribute('aM', new T.Float32BufferAttribute(M, 1)); g.setAttribute('aI', new T.Float32BufferAttribute(SI, 4)); g.setAttribute('aW', new T.Float32BufferAttribute(SW, 4)); g.setIndex(I); return g;
}

// ---------- skis, planche, batons ----------
function planche(L, wa, wt, tip, tail, th, tm) { // profil en long avec spatule, ligne de cotes
  const P = [], M = [], I = [], n = 46, m = 6; const row = i => { const t = i / n, s = t * 2 - 1, bout = Math.max(0, Math.abs(s) - .86) / .14, w = (lerp(wa, wt, Math.min(1, Math.abs(s) / .86) ** 2)) * Math.sqrt(Math.max(0, 1 - bout * bout)), z = -s * L / 2, k = s > 0 ? Math.max(0, (s - .72) / .28) ** 2 * tip : Math.max(0, (-s - .78) / .22) ** 2 * tail; return [w / 2, z, k + .004 * Math.cos(s * 1.57)]; };
  for (let i = 0; i <= n; i++) { const [w, z, y] = row(i); for (let j = 0; j <= m; j++) { const u = j / m * 2 - 1; P.push(u * w, y + th, z); M.push(tm); } for (let j = 0; j <= m; j++) { const u = j / m * 2 - 1; P.push(u * w, y, z); M.push(tm + .4); } }
  const R = (m + 1) * 2; for (let i = 0; i < n; i++) { const a = i * R, b = a + R; for (let j = 0; j < m; j++) { I.push(a + j, a + j + 1, b + j, b + j, a + j + 1, b + j + 1); const c = a + m + 1 + j, d = b + m + 1 + j; I.push(c, d, c + 1, d, d + 1, c + 1); } I.push(a, b, a + m + 1, b, b + m + 1, a + m + 1); I.push(a + m, a + 2 * m + 1, b + m, b + m, a + 2 * m + 1, b + 2 * m + 1); }
  return [P, M, I];
}
function geo(lots) { const P = [], M = [], I = []; for (const [p, m, i] of lots) { const o = P.length / 3; for (const v of p) P.push(v); for (const v of m) M.push(v); for (const v of i) I.push(v + o); } let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aM', new T.Float32BufferAttribute(M, 1)); g.setIndex(I); g = g.toNonIndexed(); g.computeVertexNormals(); return g; }
const bloc = (x, y, z, a, b, c, m) => { const g = new T.BoxGeometry(a, b, c); g.translate(x, y, z); return [[...g.attributes.position.array], Array(24).fill(m), [...g.index.array]]; };
const tube = (y0, y1, r0, r1, m, sg = 8) => { const g = new T.CylinderGeometry(r1, r0, y1 - y0, sg); g.translate(0, (y0 + y1) / 2, 0); return [[...g.attributes.position.array], Array(g.attributes.position.count).fill(m), [...g.index.array]]; };

export const TENUES = [
  { nom: 'Corail', c: ['#f2553d', '#f3ece0', '#23242b'], j2: '#f3ece0', helm: '#f3ece0', pack: '#2b3a4d', ski: '#f2553d', buff: '#1d2f45', lens: '#ff8a3c' },
  { nom: 'Glacier', c: ['#1f7fc4', '#101c2c', '#e9edf0'], j2: '#bfe6f5', helm: '#101c2c', pack: '#e8ecef', ski: '#35c3e8', buff: '#f1f4f6', lens: '#4fe0ff' },
  { nom: 'Mimosa', c: ['#f5b819', '#3b4a3f', '#1d211d'], j2: '#3b4a3f', helm: '#f5b819', pack: '#1d211d', ski: '#f5b819', buff: '#e9e2cf', lens: '#ff4f9a' },
  { nom: 'Prune', c: ['#54336b', '#e7b9c9', '#1f1626'], j2: '#e78fb0', helm: '#1f1626', pack: '#e7b9c9', ski: '#e78fb0', buff: '#e78fb0', lens: '#8dffcf' },
  { nom: 'Père Noël', prix: 300, noel: 1, mo: 1, acc: 'noel', c: ['#c8141e', '#f6f3ee', '#b8121b'], j2: '#c8141e', helm: '#c8141e', pack: '#5a3a22', ski: '#c8141e', buff: '#f6f3ee', lens: '#9fd8ff' },
  { nom: 'Renard', prix: 400, mo: 2, acc: 'oreilles queue', c: ['#e8691c', '#f6efe4', '#2a1a14'], j2: '#e8691c', helm: '#e8691c', pack: '#f3e7d8', ski: '#e8691c', buff: '#f6efe4', lens: '#ffd34d' },
  { nom: 'Renne', prix: 600, mo: 3, acc: 'renne', c: ['#7a4a2a', '#e9dcc6', '#4a2c1a'], j2: '#7a4a2a', helm: '#6b4026', pack: '#b3202a', ski: '#b3202a', buff: '#b3202a', lens: '#ffb03c' },
  { nom: 'Punk', prix: 800, mo: 4, acc: 'crete', c: ['#ff2f92', '#17151b', '#17151b'], j2: '#17151b', helm: '#17151b', pack: '#2a2730', ski: '#ff2f92', buff: '#ff2f92', lens: '#ff4fc0' },
  { nom: 'Requin', prix: 1000, mo: 5, acc: 'aileron', c: ['#4d6b83', '#eef3f6', '#3f5a70'], j2: '#4d6b83', helm: '#4d6b83', pack: '#4d6b83', ski: '#9fc4dc', buff: '#eef3f6', lens: '#ff3a3a' },
  { nom: 'Tigre', prix: 1300, mo: 6, acc: 'oreilles queue', c: ['#f08a1c', '#1a1410', '#f08a1c'], j2: '#f08a1c', helm: '#f08a1c', pack: '#1a1410', ski: '#f08a1c', buff: '#f7ecd9', lens: '#8dff5a' },
  { nom: 'Aurore', prix: 1800, mo: 7, c: ['#1d3a6b', '#12203a', '#101a30'], j2: '#1d3a6b', helm: '#dfe9f5', pack: '#12203a', ski: '#3ff0c0', buff: '#12203a', lens: '#7affd8' },
  { nom: 'Légende', prix: 3000, mo: 8, acc: 'couronne', c: ['#d99a1e', '#17130c', '#17130c'], j2: '#d99a1e', helm: '#17130c', pack: '#17130c', ski: '#e8b23a', buff: '#d99a1e', lens: '#ffe08a' },
];
const lin = h => new T.Color(h); // three convertit deja en lineaire

const FORMES = {}; // geometries partagees entre personnages
const forme = (n, f) => FORMES[n] ||= f();
export class Skieur {
  // gros : maille plus large pour les rivaux ; fantome : silhouette translucide, sans ombre
  constructor({ gros = 1, fantome = false } = {}) {
    this.root = new T.Group(); this.sh = new T.Group(); this.sh.matrixAutoUpdate = false; this.B = OS.map(() => new T.Matrix4()); this.uB = { value: this.B }; this.uC = { value: Array.from({ length: 12 }, () => new T.Color()) }; this.uV = { value: 0 }; this.uMo = { value: 0 }; this.uF = { value: 1 };
    const un = { uB: this.uB, uC: this.uC, uV: this.uV, uMo: this.uMo, uF: this.uF };
    const PV = `attribute float aM;varying vec3 vN,vW,vP;varying float vM;`, sk = `attribute vec4 aI,aW;uniform mat4 uB[16];uniform float uV;`;
    const vs = b => HEAD + PV + (b ? sk : '') + `void main(){vP=position;vM=aM;vec4 p=vec4(position,1.);vec3 n=normal;${b ? `mat4 B=uB[int(aI.x)]*aW.x+uB[int(aI.y)]*aW.y+uB[int(aI.z)]*aW.z+uB[int(aI.w)]*aW.w;
      if(aM<1.5){float k=uV*(aM<.5?smoothstep(1.15,.88,position.y)+.35:.8);p.xyz+=normal*k*.006*(sin(position.y*48.-uTime*37.+position.x*20.)+sin(position.x*39.+uTime*29.+position.z*31.));}if(aM>16.5)p.x+=sin(uTime*(3.+uV*9.)+p.z*6.)*.16*max(p.z-.12,0.);p=B*p;p.xyz/=p.w;n=mat3(B)*n;` : ''}vec4 w=modelMatrix*p;vW=w.xyz;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*w;}`;
    const fs = HEAD + LIGHT + `varying vec3 vN,vW,vP;varying float vM;uniform vec3 uC[12];uniform int uMo;
      void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 V=normalize(uCam-vW);int m=int(vM+.05);vec3 a=vec3(.5),p=vP;float g=0.,sheen=.25,em=0.;
        float gr=texture2D(tD,vP.xy*2.3+vP.z).x;
        if(m==0){a=uC[0];float s=abs(p.x);if(p.y>1.285&&s<.3)a=uC[1];if(s>.255&&s<.30)a=uC[1];
          if(p.z<-.03&&s<.0055&&p.y<1.55)a=vec3(.02);if(abs(s-.115)<.018&&p.z<.06&&p.y>1.06&&p.y<1.47)a=uC[8]*.6;if(abs(p.y-1.075)<.012&&s<.2&&p.z<.1)a=uC[8]*.6;
          if(p.z<-.05&&abs(p.x+.075)<.022&&abs(p.y-1.35)<.009)a=uC[0];if(p.y<.885)a*=.75;}
        else if(m==1){a=uC[2];if(p.y<.24)a=mix(a,uC[0],.85);if(p.z<-.07&&abs(p.x+.13)<.03&&abs(p.y-.72)<.012)a=uC[0];}
        else if(m==2){a=vec3(.03,.032,.038);if(p.y>.985)a=uC[0]*.8;g=.12;}
        else if(m==3){a=mix(vec3(.72,.73,.74),uC[9],step(.21,p.y)*.0);if(p.y<.035)a=vec3(.03);if(p.z<-.03&&fract(p.y*17.)<.28&&p.y>.09)a=vec3(.05);g=.45;sheen=.05;}
        else if(m==4){a=uC[4];if(abs(p.y-1.69)<.017&&p.z>-.1)a=vec3(.025);if(abs(p.x)<.012&&p.y>1.74)a=uC[0];g=.7;sheen=0.;}
        else if(m==5){a=uC[5];sheen=.4;if(fract(p.y*28.+sin(p.x*30.)*.2)<.16)a*=.6;}
        else if(m==6){g=2.;}
        else if(m==7){a=vec3(.02);g=.5;}
        else if(m==8){a=uC[8];if(abs(p.y-1.29)<.007||abs(abs(p.x)-.085)<.008)a*=.35;}
        else if(m==9){a=vec3(.035);g=.5;float s=p.z/.88;if(vM<9.2){a=uC[9];float d=abs(fract(s*2.2+p.x*3.)-.5);if(d<.09)a=vec3(.92);if(abs(s)<.32)a=vec3(.045);if(s<-.62)a=uC[1];}else a=mix(vec3(.02),uC[9],.5);}
        else if(m==10){a=vec3(.05,.052,.058);g=.35;}
        else if(m==11){a=vec3(.60,.62,.64);g=.8;}
        else if(m==12){a=vec3(.92,.93,.95)*(.86+.3*gr);sheen=.7;}
        else if(m==13){a=uC[4];sheen=.45;}
        else if(m==14){a=vec3(.33,.21,.12)*(.8+.5*gr);}
        else if(m==15){a=uC[0];g=.25;}
        else if(m==16){a=vec3(1.,.58,.13);g=1.25;}
        else if(m==17){a=p.z>.55?vec3(.95):uC[0];sheen=.6;}
        // motifs des tenues
        if(uMo==1){float s=abs(p.x);if(m==0){if(p.y<.925||(s>.44&&s<.50)||(s<.035&&p.z<0.&&p.y>1.06))a=vec3(.93,.94,.95)*(.88+.25*gr);if(p.y>.985&&p.y<1.045&&s<.24){a=vec3(.03);g=.3;if(s<.05&&(s>.026||abs(p.y-1.015)>.017))a=vec3(.95,.6,.15);}}else if(m==1&&p.y<.235)a=vec3(.93,.94,.95)*(.88+.25*gr);}
        else if(uMo==2){if(m==0&&p.z<-.02&&abs(p.x)<.115+.05*sin(p.y*7.)&&p.y<1.5)a=uC[5];if(m==0&&abs(p.x)>.40)a=uC[2];if(m==1&&p.y<.45)a=uC[2]*.8;if(m==1&&p.y>=.45)a=uC[0];}
        else if(uMo==3){if(m==0&&p.z<-.02&&abs(p.x)<.12&&p.y<1.45)a=vec3(.82,.72,.58);if(m==0&&p.z>0.&&length(fract(vec2(p.x,p.y)*11.+vec2(floor(p.y*11.)*.5,0.))-.5)<.16&&p.y>1.18)a=vec3(.9,.82,.7);if(m==1&&p.y<.4)a=vec3(.13,.08,.055);}
        else if(uMo==4){if(m==1){vec2 q=fract(vec2(p.x+p.z,p.y)*8.5);a=vec3(.05,.045,.055);float t=step(q.x,.36)+step(q.y,.36);a=mix(a,uC[0]*.55,t*.42);if(abs(q.x-.72)<.03||abs(q.y-.72)<.03)a=vec3(.9);}if(m==0){float z=abs(fract(p.x*4.+.5)-.5)*.5+p.y*1.;a=vec3(.035,.032,.042);if(fract(z*7.)<.32&&p.y>1.02&&p.y<1.46)a=uC[0];}}
        else if(uMo==5){if(m==0&&p.z<-.01&&abs(p.x)<.14&&p.y<1.42)a=uC[5];if(m==0&&p.z>0.&&abs(p.x)>.12&&abs(p.x)<.19&&abs(fract(p.y*16.)-.5)<.13&&p.y>1.12&&p.y<1.32)a*=.25;if(m==4&&p.y<1.70&&p.y>1.62+abs(fract((p.x+p.z)*18.)-.5)*.07)a=vec3(.95);if(m==8)a=uC[8]*(.85+.2*step(1.2,p.y));}
        else if(uMo==6){float t=sin(p.y*46.+2.2*sin(p.x*17.+p.z*13.)+1.3*sin(p.x*41.));if((m==0||m==1||m==4||m==17||m==13)&&t>.42)a=vec3(.035,.025,.02);if(m==0&&p.z<-.03&&abs(p.x)<.10&&p.y<1.44)a=mix(uC[5],a,step(.42,t)*.7);}
        else if(uMo==7){if(m==0||m==1||m==4||m==8){float w=sin(p.y*7.-uTime*1.6+2.*sin(p.x*5.+uTime*.7))*.5+.5,z=sin(p.y*11.+p.x*6.+uTime*1.1)*.5+.5;vec3 q=mix(vec3(.06,.95,.55),mix(vec3(.10,.45,1.),vec3(.62,.18,.95),z),w);float k=(m==4?.55:1.)*smoothstep(.2,.75,sin(p.y*4.2+p.x*3.-uTime*.8)*.5+.5);a=mix(a,q,k*.85);em=k*.34;}}
        else if(uMo==8){if(m==0){g=1.1;a=vec3(1.,.55,.12)*(.72+.3*step(.5,fract(p.y*11.8)));}if(m==1&&abs(abs(p.x)-.20)<.016)a=vec3(1.,.6,.15);if(m==4&&abs(p.x)<.03){a=vec3(1.,.6,.15);}}
        a*=.93+.14*gr;vec3 L=uSunDir;vec4 k=macro(vW.xz);float v=k.w*ombre(vW,n);float nl=dot(n,L);float dif=g>.3?clamp(nl,0.,1.):clamp(nl*.82+.18,0.,1.)*smoothstep(-.18,.1,nl);
        vec3 amb=mix(uGnd*1.35+uSunCol*k.w*.16,uAmb,.5+.5*n.y);float f=pow(1.-max(dot(n,V),0.),4.);
        vec3 c=a*(uSunCol*dif*v+amb)+a*lampe(vW,n)*.4;vec3 H=normalize(L+V);
        c+=a*em*(1.+1.4*uNight);c+=sheen*f*(amb*.8+uSunCol*v*.35)*(a*.6+.12);
        if(g>0.&&g<1.5)c+=(uSunCol*v*pow(max(dot(n,H),0.),mix(18.,130.,g))*g*.9+ciel(reflect(-V,n))*(.035+.5*f)*g);
        if(m==6){vec3 r=reflect(-V,n);vec3 s=r.y>0.?ciel(r):mix(uFog,uGnd*1.6+uSunCol*.35*k.w,smoothstep(0.,-.35,r.y));float q=clamp(n.y*.7+.5+n.x*.25,0.,1.);vec3 t=mix(uC[6],uC[6].gbr*.8+vec3(.1,.0,.2),q);c=t*(s*1.25+.04)+uSunCol*v*pow(max(dot(n,H),0.),260.)*3.;}
        gl_FragColor=vec4(brume(c,vW),1.);}`;
    const ff = HEAD + LIGHT + `varying vec3 vN,vW,vP;varying float vM;uniform float uF;void main(){vec3 n=normalize(vN),V=normalize(uCam-vW);float f=pow(1.-abs(dot(n,V)),1.5),d=length(uCam-vW);vec3 c=mix(vec3(.015,.20,.78),vec3(.22,.74,1.3),f)*(.45+.55*max(uSunCol.r*.5,.4));gl_FragColor=vec4(brume(c,vW),(.56+.38*f)*uF*smoothstep(1.8,6.,d));}`;
    const o0 = fantome ? { transparent: true } : {}, m0 = mat({ vertexShader: vs(1), fragmentShader: fantome ? ff : fs, uniforms: un, ...o0 }), m1 = mat({ vertexShader: vs(0), fragmentShader: fantome ? ff : fs, uniforms: un, side: T.DoubleSide, ...o0 }), d0 = mat({ vertexShader: vs(1), fragmentShader: 'void main(){gl_FragColor=vec4(1.);}', uniforms: un }), d1 = mat({ vertexShader: vs(0), fragmentShader: 'void main(){gl_FragColor=vec4(1.);}', uniforms: un, side: T.DoubleSide });
    this.pieces = []; const add = (g, sk) => { const o = new T.Mesh(g, sk ? m0 : m1), s = new T.Mesh(g, sk ? d0 : d1); o.frustumCulled = s.frustumCulled = false; s.matrixAutoUpdate = false; s.matrixWorldAutoUpdate = false; s.userData.cascade = gros > 1 ? 0 : 2; if (fantome) o.renderOrder = 3; else this.sh.add(s); this.root.add(o); this.pieces.push([o, s]); return o; }; this.add = add;
    this.gros = gros; this.body = add(forme('corps' + gros, () => corps(PARTS, gros)), true); this.acc = {};
    const fix = [bloc(0, .032, -.13, .075, .03, .07, 10), bloc(0, .032, .125, .075, .035, .075, 10), bloc(0, .055, .15, .05, .03, .04, 11)];
    const gs = forme('ski', () => geo([planche(1.76, .098, .128, .13, .075, .016, 9), ...fix])); this.skiR = add(gs); this.skiL = add(gs);
    const fx = []; for (const z of [-.25, .25]) fx.push(bloc(0, .03, z, .24, .02, .15, 10), bloc(-.12, .1, z, .03, .16, .13, 10), bloc(.045, .125, z, .07, .02, .15, 11)); this.board = add(forme('snow', () => geo([planche(1.56, .252, .3, .1, .1, .014, 9), ...fx])));
    const bp = forme('baton', () => geo([tube(-1.02, .02, .0055, .0075, 11), tube(-.02, .13, .015, .017, 10), tube(-.95, -.94, .045, .045, 10, 12), tube(-1.08, -1.0, .001, .006, 11)])); this.polR = add(bp); this.polL = add(bp);
    this.type = 'ski'; this.s = { c: .3, phi: 0, st: 0, tuck: 0, br: 0, air: 0, g: 0, gt: null, t: 0, sp: 0, yaw: 0, crash: 0, hR: V(.4, 1, -.3), hL: V(-.4, 1, -.3) }; this.j = {}; for (const k in J) this.j[k] = J[k].clone(); this.tenue(0); this.materiel('ski');
  }
  tenue(i) {
    const t = TENUES[i] || TENUES[0], c = this.uC.value; [t.c[0], t.j2, t.c[2], null, t.helm, t.buff, t.lens, null, t.pack, t.ski].forEach((h, n) => h && c[n].copy(lin(h))); this.uMo.value = t.mo || 0;
    const veut = t.acc ? t.acc.split(' ') : []; for (const n of veut) this.acc[n] ||= this.add(forme(n + this.gros, () => corps(ACC[n], this.gros > 1 ? 1.5 : 1)), true); for (const n in this.acc) { const on = veut.includes(n); this.acc[n].visible = on; this.pieces.find(p => p[0] === this.acc[n])[1].userData.on = on; }
  }
  materiel(t) { this.type = t; const s = t === 'ski'; for (const [o, on] of [[this.skiR, s], [this.skiL, s], [this.polR, s], [this.polL, s], [this.board, !s]]) { o.visible = on; this.pieces.find(p => p[0] === o)[1].userData.on = on; } }
  ik(a, t, l1, l2, pole, mid) { const d = V().subVectors(t, a); let L = d.length(); const M = (l1 + l2) * .9985; if (L > M) { t.copy(a).addScaledVector(d, M / L); L = M; } d.normalize(); const x = clamp((l1 * l1 - l2 * l2 + L * L) / (2 * L), -l1, l1), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)), p = pole.clone().addScaledVector(d, -pole.dot(d)); if (p.lengthSq() < 1e-6) p.set(0, 0, 1); p.normalize(); mid.copy(a).addScaledVector(d, x).addScaledVector(p, h); return p; }

  // s : parametres d'attitude, deja lisses par le jeu
  pose(dt) {
    const s = this.s, j = this.j, ski = this.type === 'ski', b = s.br, a = s.air, k = clamp(s.c + a * .32), T0 = s.t; const up = V(0, 1, 0);
    const F = ski ? V(Math.sin(-s.yaw * .55), 0, -Math.cos(s.yaw * .55)) : V(Math.cos(.45), 0, -Math.sin(.45)); if (ski) F.applyAxisAngle(up, -s.st * .18); const R = V().crossVectors(F, up).normalize();
    const phi = s.phi * (1 - a), g = s.g, G = s.gt;
    // pieds et planches
    const pied = (sd, o) => { const f = V(), q = new T.Quaternion(), e = new T.Euler(); if (ski) { const w = .135 + .03 * b + .05 * a * (1 - g), av = -sd * phi * .11; f.set(sd * w, 0, -av * 1); e.set(a * .12, 0, -phi * .82 - b * .32 * Math.sign(s.yaw || 1), 'YXZ'); if (g > 0 && G.ski) { const [ry, rx, dx, dy] = G.ski(sd); e.y += ry * g; e.x += rx * g; f.x += dx * g; f.y += dy * g; } else if (a) f.y += .06 * a * Math.sin(T0 * 2 + sd); } else { f.set(0, 0, sd * .25); e.set(0, 0, -phi * .72, 'YXZ'); } q.setFromEuler(e); return [f, q]; };
    const [fR, qR] = pied(1), [fL, qL] = pied(-1);
    if (ski) { this.skiR.position.copy(fR); this.skiR.quaternion.copy(qR); this.skiL.position.copy(fL); this.skiL.quaternion.copy(qL); this.skiR.position.add(V(0, 0, -.05).applyQuaternion(qR)); this.skiL.position.add(V(0, 0, -.05).applyQuaternion(qL)); }
    else { this.board.position.set(0, 0, 0); this.board.quaternion.copy(qR); if (g > 0 && G.bd) this.board.quaternion.multiply(new T.Quaternion().setFromEuler(new T.Euler(G.bd[0] * g, G.bd[1] * g, 0))); fR.set(0, 0, .25).applyQuaternion(this.board.quaternion); fL.set(0, 0, -.25).applyQuaternion(this.board.quaternion); }
    const haut = .125; if (ski) { j.aR.set(0, haut, .02).applyQuaternion(qR).add(fR); j.aL.set(0, haut, .02).applyQuaternion(qL).add(fL); j.oR.set(0, .06, -.16).applyQuaternion(qR).add(fR); j.oL.set(0, .06, -.16).applyQuaternion(qL).add(fL); }
    else { const q = this.board.quaternion; j.aR.set(-.02, haut + .012, 0).applyQuaternion(q).add(fR); j.aL.set(-.02, haut + .012, 0).applyQuaternion(q).add(fL); j.oR.set(.16, .072, .03).applyQuaternion(q).add(fR); j.oL.set(.16, .072, -.05).applyQuaternion(q).add(fL); }
    // bassin
    const h = lerp(.955, .56, k) - .06 * s.tuck, sph = Math.sin(phi * .92), cph = Math.cos(phi * .92); j.P.set(sph * h, cph * h, 0).addScaledVector(F, -.10 * k - .03 + .02 * s.tuck).addScaledVector(up, .012 * Math.sin(T0 * 1.7) * (1 - Math.min(1, s.sp / 6))); if (b) j.P.x += -Math.sign(s.yaw || 1) * .16 * b * (ski ? 1 : 0);
    const pit = lerp(.24, .8, k) + s.tuck * .52 + (ski ? 0 : -.12) + g * (G?.pit || 0), rol = phi * .30 + b * .1, tw = s.st * .28 + (ski ? 0 : .0) + g * (G?.tw || 0);
    const FT = F.clone().applyAxisAngle(up, -tw), RT = V().crossVectors(FT, up).normalize(); const dir = (p, r) => up.clone().multiplyScalar(Math.cos(p)).addScaledVector(FT, Math.sin(p)).addScaledVector(V(1, 0, 0), Math.sin(r)).normalize();
    for (let it = 0; it < 3; it++) { for (const sd of [1, -1]) { const hp = j.P.clone().addScaledVector(R, sd * .095).addScaledVector(up, -.035), an = sd > 0 ? j.aR : j.aL, v = V().subVectors(an, hp), L = v.length(); if (L > .795) j.P.addScaledVector(v, (L - .795) / L); } }
    j.S.copy(j.P).addScaledVector(dir(pit * .45, rol * .6), .18); j.C.copy(j.S).addScaledVector(dir(pit * .9, rol), .2); j.N.copy(j.C).addScaledVector(dir(pit * 1.02, rol * .9), .16);
    const regard = (ski ? V(0, 0, -1).lerp(F, .25) : V(.28, 0, -1)).applyAxisAngle(up, -s.st * .35 - (s.vue || 0)).normalize(); const hv = up.clone().multiplyScalar(Math.cos(pit * .32)).addScaledVector(regard, Math.sin(pit * .32) + .04).normalize(); j.H.copy(j.N).addScaledVector(hv, .175);
    const uC = V().subVectors(j.N, j.C).normalize(); j.sR.copy(j.C).addScaledVector(uC, .088).addScaledVector(RT, .185); j.sL.copy(j.C).addScaledVector(uC, .088).addScaledVector(RT, -.185);
    j.hR.copy(j.P).addScaledVector(R, .095).addScaledVector(up, -.035); j.hL.copy(j.P).addScaledVector(R, -.095).addScaledVector(up, -.035);
    // mains
    const cible = sd => { const p = V(), n1 = Math.sin(T0 * 2.1 + sd * 1.3) * .02 * (1 + s.sp * .04), ext = clamp(-sd * phi * 1.2), int = clamp(sd * phi * 1.2); let x = .36, z = .38, y = -.2; if (!ski) { x = .44; z = .13; y = -.16; } x += .1 * ext + .05 * int; y += .1 * ext - .34 * int * (ski ? 1 : .6); z += .06 * ext - .05 * int; x = lerp(x, .13, s.tuck); z = lerp(z, .43, s.tuck); y = lerp(y, .02, s.tuck); x += .16 * b; y += .16 * b; x = lerp(x, .52, a); z = lerp(z, .12, a); y = lerp(y, .02 + .1 * Math.sin(T0 * 5 + sd * 2) * (1 - g), a); if (s.saut) { z -= .5 * s.saut; y -= .1 * s.saut; } if (s.fete) { x = lerp(x, .3, s.fete); y = lerp(y, .55 + .05 * Math.sin(T0 * 7 + sd), s.fete); z = lerp(z, .05, s.fete); } return p.copy(j.C).addScaledVector(RT, sd * x).addScaledVector(FT, z).addScaledVector(up, y + n1); };
    for (const sd of [1, -1]) { const m = cible(sd), H = sd > 0 ? s.hR : s.hL, key = sd > 0 ? 'R' : 'L'; if (g > 0 && G[key]) { const [w, x, y, z] = G[key], base = ski ? (w > 0 ? this.skiR : this.skiL) : this.board; m.lerp(V(x, y, z).applyQuaternion(base.quaternion).add(base.position), g); } H.lerp(m, 1 - Math.exp(-dt * (a ? 14 : 11)));
      const sh = j['s' + key], el = j['e' + key], wr = j['w' + key]; wr.copy(H); const pole = up.clone().multiplyScalar(-.75).addScaledVector(RT, sd * (.75 + .3 * a)).addScaledVector(FT, -.35); j['pA' + key] = this.ik(sh, wr, .292, .268, pole, el); const da = V().subVectors(wr, el).normalize(); j['t' + key].copy(wr).addScaledVector(da, .06).addScaledVector(up, -.05).addScaledVector(FT, .03); }
    for (const [key, sd] of [['R', 1], ['L', -1]]) { const pole = F.clone().addScaledVector(R, sd * (ski ? .12 + .3 * a : .42)).addScaledVector(V(1, 0, 0), phi * .7).addScaledVector(up, .15); j['pL' + key] = this.ik(j['h' + key], j['a' + key], .418, .402, pole, j['k' + key]); }
    // matrices d'os
    const m = new T.Matrix4(), ref = [F, FT, FT, regard, null, null, null, null, null, null, 0, 0, 0, 0, 0, 0]; const qa = { R: j.pAR.clone(), L: j.pAL.clone() };
    OS.forEach(([p, q], i) => { let r = ref[i]; if (i >= 4 && i < 7) r = qa.R; else if (i >= 7 && i < 10) r = qa.L; else if (i === 10 || i === 11) r = j.pLR; else if (i === 13 || i === 14) r = j.pLL; else if (i === 12) r = V(0, 1, 0).applyQuaternion(ski ? qR : this.board.quaternion); else if (i === 15) r = V(0, 1, 0).applyQuaternion(ski ? qL : this.board.quaternion); repere(m, j[p], j[q], r); this.B[i].multiplyMatrices(m, REPOS[i]); });
    // batons
    if (ski) for (const [o, key, sd] of [[this.polR, 'R', 1], [this.polL, 'L', -1]]) { const t = j['t' + key], d = V(0, -.72, .7).addScaledVector(RT, sd * (.12 + .3 * a)); d.z += s.tuck * 1.1; d.y += s.tuck * .75 + clamp(s.sp / 30) * .2 + a * .35; if (s.crash) d.set(sd, .5 * Math.sin(T0 * 13 + sd), .4); if (s.fete) d.lerp(V(sd * .25, .95, .2), s.fete); d.normalize(); o.position.lerpVectors(j['w' + key], t, .75); o.quaternion.setFromUnitVectors(V(0, -1, 0), d); }
    this.uV.value = clamp((s.sp - 6) / 24) * .9 + .06;
  }
  synchro() { this.root.updateMatrixWorld(true); for (const [o, s] of this.pieces) s.matrixWorld.copy(o.matrixWorld); }
}

// prises : R/L = [ski droit(1) ou gauche(-1), x, y, z] ; ski(sd) = [lacet, tangage, dx, dy]
export const PRISES = {
  ski: [ { n: 'Safety', R: [1, .06, .03, -.12], tw: -.15, pit: .25, ski: sd => [sd * .05, .05, 0, .16] }, { n: 'Mute', R: [-1, -.06, .03, -.3], tw: .35, pit: .35, ski: sd => [sd * -.38, .1, sd * -.05, .2] }, { n: 'Japan', R: [-1, -.06, .03, -.05], tw: .6, pit: .1, ski: sd => [sd * -.15, -.45, sd * -.02, .16] }, { n: 'Tail', R: [1, .05, .03, .52], tw: -.55, pit: -.05, ski: sd => [sd * .12, sd > 0 ? -.65 : -.1, 0, .16] }, { n: 'Truck driver', R: [1, .05, .05, -.55], L: [-1, -.05, .05, -.55], pit: .5, ski: sd => [sd * .1, .55, sd * .04, .26] } ],
  snow: [ { n: 'Indy', R: [0, .15, .02, .02], pit: .45, tw: 0, bd: [0, .1] }, { n: 'Melon', L: [0, -.15, .02, -.05], pit: .15, tw: .2, bd: [.1, -.2] }, { n: 'Method', L: [0, -.15, .02, -.1], pit: -.35, tw: .3, bd: [0, .55] }, { n: 'Tail', R: [0, .02, .06, .7], pit: .1, tw: -.5, bd: [-.3, 0] }, { n: 'Nose', L: [0, .02, .06, -.7], pit: .2, tw: .5, bd: [.3, 0] } ],
};
