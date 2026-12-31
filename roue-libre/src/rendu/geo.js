// Petit atelier de géométrie : on empile des faces, on obtient un seul gros objet rapide à dessiner.
import * as THREE from 'three';
import { ECH, M } from './textures.js';

const memo = new Map();
export function lin(hex) { // couleur « écran » -> couleur « lumière »
  let c = memo.get(hex); if (!c) { const k = new THREE.Color(hex); memo.set(hex, (c = [k.r, k.g, k.b])); } return c;
}
export const ton = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
export const fondu = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const v = new THREE.Vector3(), tmp = new THREE.Matrix4(), tmp2 = new THREE.Matrix4();

export class Bati {
  constructor() { this.p = []; this.n = []; this.t = []; this.c = []; this.l = []; this.m = new THREE.Matrix4(); this.pile = []; this.au = 0; this.av = 0; }
  entre(mat) { this.pile.push(this.m.clone()); this.m.multiply(mat); return this; }
  pose(x, y, z, ry = 0) { return this.entre(tmp.makeTranslation(x, y, z).multiply(tmp2.makeRotationY(ry))); }
  sort() { this.m.copy(this.pile.pop()); return this; }
  // Face a-b-c-d dans le sens inverse des aiguilles vue de dehors. uv en mètres : [u0,v0,u1,v1].
  quad(a, b, c, d, col, lay = 0, uv = null, haut = null, brut = false) {
    const e = this.m.elements, q = [a, b, c, a, c, d], w = [];
    for (const s of [a, b, c, d]) w.push([e[0] * s[0] + e[4] * s[1] + e[8] * s[2] + e[12], e[1] * s[0] + e[5] * s[1] + e[9] * s[2] + e[13], e[2] * s[0] + e[6] * s[1] + e[10] * s[2] + e[14]]);
    const A = w[0], C = w[2], B = w[1], D = w[3];
    const x1 = C[0] - A[0], y1 = C[1] - A[1], z1 = C[2] - A[2], x2 = D[0] - B[0], y2 = D[1] - B[1], z2 = D[2] - B[2];
    let nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2; const m = 1 / (Math.hypot(nx, ny, nz) || 1); nx *= m; ny *= m; nz *= m;
    const [tw, th] = ECH[lay]; let u0, v0, u1, v1;
    if (uv) [u0, v0, u1, v1] = uv; else { u0 = 0; v0 = 0; u1 = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); v1 = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]); }
    if (!brut) { u0 /= tw; u1 /= tw; v0 /= th; v1 /= th; }
    u0 += this.au; u1 += this.au; v0 += this.av; v1 += this.av;
    const U = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], ch = haut || col, K = [col, col, ch, ch];
    for (const i of [0, 1, 2, 0, 2, 3]) { this.p.push(w[i][0], w[i][1], w[i][2]); this.n.push(nx, ny, nz); this.t.push(U[i][0], U[i][1]); this.c.push(K[i][0], K[i][1], K[i][2]); this.l.push(lay); }
    void q; return this;
  }
  tri(a, b, c, col, lay = 0, uv) { // triangle : un quad replié
    const e = this.m.elements, w = [a, b, c].map((s) => [e[0] * s[0] + e[4] * s[1] + e[8] * s[2] + e[12], e[1] * s[0] + e[5] * s[1] + e[9] * s[2] + e[13], e[2] * s[0] + e[6] * s[1] + e[10] * s[2] + e[14]]);
    const [A, B, C] = w, x1 = B[0] - A[0], y1 = B[1] - A[1], z1 = B[2] - A[2], x2 = C[0] - A[0], y2 = C[1] - A[1], z2 = C[2] - A[2];
    let nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2; const m = 1 / (Math.hypot(nx, ny, nz) || 1);
    const l = Math.hypot(x1, y1, z1), h = Math.hypot((A[0] + B[0]) / 2 - C[0], (A[1] + B[1]) / 2 - C[1], (A[2] + B[2]) / 2 - C[2]), [tw, th] = ECH[lay];
    const U = uv || [[0, 0], [l / tw, 0], [l / 2 / tw, h / th]];
    for (let i = 0; i < 3; i++) { this.p.push(...w[i]); this.n.push(nx * m, ny * m, nz * m); this.t.push(U[i][0] + this.au, U[i][1] + this.av); this.c.push(...col); this.l.push(lay); }
    return this;
  }
  // Boîte. l = matière des côtés, lt = matière du dessus, bas = assombrissement au pied.
  boite(x0, y0, z0, x1, y1, z1, col, o = {}) {
    const l = o.l || 0, lt = o.lt === undefined ? 0 : o.lt, ct = o.ct || col, cb = ton(col, o.bas === undefined ? 0.72 : o.bas);
    const pas = l === M.fenetre ? 3 : l === M.grande ? 3 : l === M.arcade ? 7 : 0, et = l === M.fenetre ? 3.2 : l === M.grande ? 3.2 : 0;
    const uv = (w, h) => [0, 0, pas ? Math.max(1, Math.round(w / pas)) * pas : w, et ? Math.max(1, Math.round(h / et)) * et : l === M.arcade ? 24 * Math.max(1, Math.round(h / 24)) : h];
    const h = y1 - y0, a = uv(x1 - x0, h), b = uv(z1 - z0, h), f = o.faces || 'avdg';
    if (f.includes('v')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], cb, l, a, col);
    if (f.includes('a')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], cb, l, a, col);
    if (f.includes('d')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], cb, l, b, col);
    if (f.includes('g')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], cb, l, b, col);
    if (o.dessus !== false) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], ct, lt);
    if (o.dessous) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], cb, 0);
    return this;
  }
  // Solide tourné : profil = [[rayon, hauteur], …] du bas vers le haut.
  tour(x, y, z, profil, cotes, col, l = 0, o = {}) {
    const n = cotes, dec = o.angle || 0, per = o.uvTour;
    for (let k = 0; k < profil.length - 1; k++) {
      const [r0, h0] = profil[k], [r1, h1] = profil[k + 1], c = o.cols ? o.cols[k] : col, lay = o.lays ? o.lays[k] : l;
      const H = Math.hypot(h1 - h0, r1 - r0), pas = (2 * Math.PI * Math.max(r0, r1)) / n, pu = per ? per / n : pas;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.28318 + dec, b = ((i + 1) / n) * 6.28318 + dec, sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b);
        const uv = [i * pu, h0, (i + 1) * pu, h0 + H];
        if (r1 < 0.01) this.tri([x + sa * r0, y + h0, z + ca * r0], [x + sb * r0, y + h0, z + cb * r0], [x, y + h1, z], c, lay);
        else if (r0 < 0.01) this.tri([x + sb * r1, y + h1, z + cb * r1], [x + sa * r1, y + h1, z + ca * r1], [x, y + h0, z], c, lay);
        else this.quad([x + sa * r0, y + h0, z + ca * r0], [x + sb * r0, y + h0, z + cb * r0], [x + sb * r1, y + h1, z + cb * r1], [x + sa * r1, y + h1, z + ca * r1], c, lay, uv);
      }
    }
    return this;
  }
  geometrie() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.n.map((x) => x * 127)), 3, true));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Uint16Array(this.c.map((x) => Math.min(1, x) * 65535)), 3, true));
    g.setAttribute('couche', new THREE.BufferAttribute(new Uint8Array(this.l), 1, false));
    g.computeBoundingSphere(); g.computeBoundingBox();
    this.p = this.n = this.t = this.c = this.l = null;
    return g;
  }
}
// Fusionne des géométries three.js classiques en les colorant : [[geo, couleur, matrice?], …]
export function fusion(liste) {
  const P = [], N = [], C = [], I = []; let o = 0; const nm = new THREE.Matrix3();
  for (const [g0, coul, mat] of liste) {
    const g = g0, p = g.attributes.position, n = g.attributes.normal, c = typeof coul === 'string' ? lin(coul) : coul;
    if (mat) nm.getNormalMatrix(mat);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); const y = v.y; if (mat) v.applyMatrix4(mat); P.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i); if (mat) v.applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z);
      const k = typeof c === 'function' ? c(P[P.length - 3], P[P.length - 2], P[P.length - 1], y) : c; C.push(k[0], k[1], k[2]);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) I.push(g.index.getX(i) + o); else for (let i = 0; i < p.count; i++) I.push(i + o);
    o += p.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I); g.computeBoundingSphere(); return g;
}
export const mat4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
// Capsule entre deux points
export function membre(a, b, ra, rb = ra, col = '#ffffff', seg = 8) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), l = A.distanceTo(B);
  const pts = []; for (let i = 0; i <= 3; i++) { const w = -Math.PI / 2 + (i / 3) * (Math.PI / 2); pts.push(new THREE.Vector2(Math.max(0.0001, Math.cos(w) * ra), Math.sin(w) * ra)); }
  for (let i = 0; i <= 3; i++) { const w = (i / 3) * (Math.PI / 2); pts.push(new THREE.Vector2(Math.max(0.0001, Math.cos(w) * rb), l + Math.sin(w) * rb)); }
  const g = new THREE.LatheGeometry(pts, seg), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  return [g, col, new THREE.Matrix4().compose(A, q, new THREE.Vector3(1, 1, 1))];
}
