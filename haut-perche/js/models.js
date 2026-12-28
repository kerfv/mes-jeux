// ===== Modèles 3D : tout est construit par code, un seul maillage par objet =====
const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: 0 });
const GLOW = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
const WATER = new THREE.MeshStandardMaterial({ color: '#3fc6dc', transparent: true, opacity: .72, roughness: .12 });
const GLASS = new THREE.MeshStandardMaterial({ color: '#bfeaf5', transparent: true, opacity: .32, roughness: .1 });
const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const gcache = {};
function rbox(w, h, d, r) {
  r = Math.min(r, w / 2, h / 2, d / 2);
  const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3).toNonIndexed(), P = g.attributes.position, N = g.attributes.normal, n = new THREE.Vector3(), hs = .5 / 3;
  const b = [w / 2 - r, h / 2 - r, d / 2 - r];
  for (let i = 0; i < P.count; i++) {
    n.fromBufferAttribute(P, i); const sg = [Math.sign(n.x), Math.sign(n.y), Math.sign(n.z)];
    n.x -= sg[0] * hs; n.y -= sg[1] * hs; n.z -= sg[2] * hs; n.normalize();
    P.setXYZ(i, b[0] * sg[0] + n.x * r, b[1] * sg[1] + n.y * r, b[2] * sg[2] + n.z * r); N.setXYZ(i, n.x, n.y, n.z);
  }
  return g;
}
const SHAPES = {
  heart: () => Array.from({ length: 24 }, (_, i) => { const a = i / 24 * 6.2832; return [Math.pow(Math.sin(a), 3), (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16]; }),
  star: () => Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 6.2832 + 1.5708, r = i % 2 ? .45 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; }),
  bolt: () => [[-.17, -1], [.66, .2], [.1, .2], [.33, 1], [-.6, -.13], [0, -.13]],
  moon: () => [...Array.from({ length: 14 }, (_, i) => { const a = 1.1 + i / 13 * 4.08; return [Math.cos(a), Math.sin(a)]; }), ...Array.from({ length: 12 }, (_, i) => { const a = -1.25 + (11 - i) / 11 * 2.5; return [.62 - Math.cos(a) * .85, Math.sin(a) * .9]; }).reverse()],
  tri: () => [[-1, .5], [1, .5], [0, -1]], leaf: () => [[0, -1], [.45, -.3], [.4, .35], [0, 1], [-.4, .35], [-.45, -.3]]
};
const geo = (k, f) => gcache[k] || (gcache[k] = f());
class Build {
  constructor() { this.a = { p: [], n: [], c: [] }; this.g = { p: [], n: [], c: [] }; this.w = []; this.l = []; }
  add(g, x, y, z, col, o = {}) {
    const t = o.glow ? this.g : this.a, P = g.attributes.position, N = g.attributes.normal;
    _e.set(o.rx || 0, o.ry || 0, o.rz || 0); _q.setFromEuler(_e); _s.set(o.sx || 1, o.sy || 1, o.sz || 1); _m.compose(_p.set(x, y, z), _q, _s); _c.set(col);
    const v = new THREE.Vector3(), I = g.index, k = I ? I.count : P.count;
    for (let j = 0; j < k; j++) {
      const i = I ? I.getX(j) : j;
      v.fromBufferAttribute(P, i).applyMatrix4(_m); t.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i).divide(_s).applyQuaternion(_q).normalize(); t.n.push(v.x, v.y, v.z); t.c.push(_c.r, _c.g, _c.b);
    }
    return this;
  }
  // y = bas de la forme
  box(x, y, z, w, h, d, col, o = {}) {
    const r = o.r === undefined ? Math.min(.04, w / 3, h / 3, d / 3) : o.r;
    return this.add(r ? geo(`b${w},${h},${d},${r}`, () => rbox(w, h, d, r)) : geo(`q${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), x, y + h / 2, z, col, o);
  }
  cyl(x, y, z, r1, r2, h, col, o = {}) { const s = o.seg || 14; return this.add(geo(`c${r1},${r2},${h},${s}`, () => new THREE.CylinderGeometry(r1, r2, h, s)), x, y + h / 2, z, col, o); }
  sph(x, y, z, r, col, o = {}) { const s = o.seg || 14; return this.add(geo(`s${s}`, () => new THREE.SphereGeometry(1, s, Math.max(6, s * .7 | 0))), x, y, z, col, { ...o, sx: r * (o.sx || 1), sy: r * (o.sy || 1), sz: r * (o.sz || 1) }); }
  tor(x, y, z, r, t, col, o = {}) { const a = o.arc || 6.2832; return this.add(geo(`t${r},${t},${a}`, () => new THREE.TorusGeometry(r, t, 8, 20, a)), x, y, z, col, o); }
  blob(x, y, z, r, col, o = {}) { return this.add(geo('ico', () => new THREE.IcosahedronGeometry(1, 1)), x, y, z, col, { ...o, sx: r * (o.sx || 1), sy: r * (o.sy || 1), sz: r * (o.sz || 1) }); }
  // silhouette plate centrée, tournée vers +z
  ext(k, x, y, z, s, depth, col, o = {}) { return this.add(geo(`e${k},${depth}`, () => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(SHAPES[k]().map(p => new THREE.Vector2(p[0], p[1]))), { depth, bevelEnabled: false, curveSegments: 4 }); return g; }), x, y, z, col, { ...o, sx: s * (o.sx || 1), sy: s * (o.sy || 1), sz: 1 }); }
  water(x, y, z, w, h, d, m = WATER) { this.w.push([x, y + h / 2, z, w, h, d, m]); return this; }
  legs(w, d, h, col, t = .035) { for (const i of [-1, 1]) for (const j of [-1, 1]) this.cyl(i * w / 2, 0, j * d / 2, t, t * .7, h, col, { seg: 8 }); return this; }
  static mesh(t, mat) {
    const g = new THREE.BufferGeometry();
    for (const [k, a] of [['position', t.p], ['normal', t.n], ['color', t.c]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3));
    const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = mat === MAT; return m;
  }
  done() {
    const G = new THREE.Group();
    if (this.a.p.length) G.add(Build.mesh(this.a, MAT));
    if (this.g.p.length) { const m = Build.mesh(this.g, GLOW); m.userData.glow = 1; G.add(m); }
    for (const [x, y, z, w, h, d, m] of this.w) { const k = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); k.position.set(x, y, z); k.receiveShadow = true; G.add(k); }
    return G;
  }
}
let WOOD = '#c98f5e'; // teinte du bois, changée le temps de construire un meuble
const DARK = '#33304a', WHITE = '#fbf8f3', STEEL = '#c9ced6', GOLD = '#e8b13c', LEAF = '#3fa65a';
const shade = (c, k) => '#' + _c.set(c).lerp(new THREE.Color(k < 0 ? '#1b1035' : '#ffffff'), Math.abs(k)).getHexString();
