// Petit atelier de modelage : on empile des formes colorées dans une seule géométrie.
import * as THREE from 'three';

const col = new THREE.Color(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3(), n3 = new THREE.Matrix3();
const cache = {};
const memo = (k, f) => cache[k] || (cache[k] = f());
export const alea = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

function boiteBiseau(w, h, d, c) {
  c = Math.min(c, w / 2.01, h / 2.01, d / 2.01); const p = [], X = w / 2, Y = h / 2, Z = d / 2;
  const quad = (a, b, e, f) => p.push(...a, ...b, ...e, ...a, ...e, ...f);
  const F = (s, ax) => { // face ax (0=x,1=y,2=z), signe s
    const P = (u, w2) => ax === 0 ? [s * X, u * (Y - c), w2 * (Z - c)] : ax === 1 ? [u * (X - c), s * Y, w2 * (Z - c)] : [u * (X - c), w2 * (Y - c), s * Z];
    const l = [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)]; const inv = (ax === 0 ? s > 0 : ax === 1 ? s < 0 : s > 0);
    if (inv) quad(l[0], l[1], l[2], l[3]); else quad(l[3], l[2], l[1], l[0]);
  };
  for (const ax of [0, 1, 2]) for (const s of [1, -1]) F(s, ax);
  const bord = (a, b, e, f, no) => { // oriente selon la normale voulue
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w2 = [e[0] - a[0], e[1] - a[1], e[2] - a[2]];
    const x = u[1] * w2[2] - u[2] * w2[1], y = u[2] * w2[0] - u[0] * w2[2], z = u[0] * w2[1] - u[1] * w2[0];
    if (x * no[0] + y * no[1] + z * no[2] > 0) f ? quad(a, b, e, f) : p.push(...a, ...b, ...e); else f ? quad(f, e, b, a) : p.push(...e, ...b, ...a);
  };
  for (const a of [1, -1]) for (const b of [1, -1]) {
    bord([a * (X - c), b * Y, -(Z - c)], [a * (X - c), b * Y, Z - c], [a * X, b * (Y - c), Z - c], [a * X, b * (Y - c), -(Z - c)], [a, b, 0]);
    bord([a * (X - c), Y - c, b * Z], [a * (X - c), -(Y - c), b * Z], [a * X, -(Y - c), b * (Z - c)], [a * X, Y - c, b * (Z - c)], [a, 0, b]);
    bord([-(X - c), a * Y, b * (Z - c)], [X - c, a * Y, b * (Z - c)], [X - c, a * (Y - c), b * Z], [-(X - c), a * (Y - c), b * Z], [0, a, b]);
    for (const e of [1, -1]) bord([a * (X - c), b * Y, e * (Z - c)], [a * X, b * (Y - c), e * (Z - c)], [a * (X - c), b * (Y - c), e * Z], null, [a, b, e]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}

export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.pile = [new THREE.Matrix4()]; this.i = 0; this.ao = 0; }
  // Dessine fn dans un repère déplacé.
  en(x, y, z, ry = 0, s = 1, fn) { const a = this.pile[this.pile.length - 1].clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s))); this.pile.push(a); fn(this); this.pile.pop(); return this; }
  add(g, couleur, x, y, z, o = {}) {
    if (g.index) g = memoNI(g);
    eu.set(o.rx || 0, o.ry || 0, o.rz || 0, o.ordre || 'XYZ'); q.setFromEuler(eu); const s = o.s || 1; sc.set((o.sx || 1) * s, (o.sy || 1) * s, (o.sz || 1) * s);
    m4.compose(v.set(x, y, z), q, sc); m4.premultiply(this.pile[this.pile.length - 1]); n3.getNormalMatrix(m4);
    const P = g.attributes.position, N = g.attributes.normal, nb = P.count, j = o.j ?? 0.035; this.i++;
    col.set(couleur); const r0 = col.r, g0 = col.g, b0 = col.b;
    const plat = !o.lisse; let nx, ny, nz; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let i = 0; i < nb; i += 3) {
      a.fromBufferAttribute(P, i).applyMatrix4(m4); b.fromBufferAttribute(P, i + 1).applyMatrix4(m4); c.fromBufferAttribute(P, i + 2).applyMatrix4(m4);
      this.p.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      const k = 1 + (alea(this.i * 13 + Math.floor(i / 6)) - 0.5) * 2 * j;
      if (plat) {
        const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, wx = c.x - a.x, wy = c.y - a.y, wz = c.z - a.z;
        nx = uy * wz - uz * wy; ny = uz * wx - ux * wz; nz = ux * wy - uy * wx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
        this.n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
      } else for (let t = 0; t < 3; t++) { v.fromBufferAttribute(N, i + t).applyMatrix3(n3).normalize(); this.n.push(v.x, v.y, v.z); }
      for (const p of [a, b, c]) { let f = k; if (this.ao) f *= 1 - this.ao * Math.max(0, 1 - p.y / 0.55); this.c.push(r0 * f, g0 * f, b0 * f); this.m.push(o.lum || 0, o.rug ?? 0.78, o.met || 0); }
    }
    return this;
  }
  boite(w, h, d, c, x = 0, y = 0, z = 0, o = {}) { const b = o.b ?? Math.min(0.05, w * 0.14, h * 0.14, d * 0.14); return this.add(b > 0 ? memo(`b${w},${h},${d},${b}`, () => boiteBiseau(w, h, d, b)) : memo(`B${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), c, x, y + h / 2, z, o); }
  cyl(r1, r2, h, c, x = 0, y = 0, z = 0, o = {}) { const n = o.n || 12; return this.add(memo(`c${r1},${r2},${h},${n},${o.ouvert},${o.arc}`, () => new THREE.CylinderGeometry(r1, r2, h, n, 1, !!o.ouvert, 0, o.arc || Math.PI * 2)), c, x, y + (o.centre ? 0 : h / 2), z, o); }
  cone(r, h, c, x, y, z, o = {}) { return this.cyl(0, r, h, c, x, y, z, o); }
  sph(r, c, x = 0, y = 0, z = 0, o = {}) { const n = o.n || 10; return this.add(memo(`s${r},${n},${o.demi}`, () => new THREE.SphereGeometry(r, n, Math.max(4, Math.round(n * 0.7)), 0, Math.PI * 2, 0, o.demi ? Math.PI / 2 : Math.PI)), c, x, y, z, o); }
  ico(r, c, x = 0, y = 0, z = 0, o = {}) { return this.add(memo(`i${r},${o.det || 0}`, () => new THREE.IcosahedronGeometry(r, o.det || 0)), c, x, y, z, o); }
  tore(R, r, c, x = 0, y = 0, z = 0, o = {}) { return this.add(memo(`t${R},${r},${o.arc},${o.n}`, () => new THREE.TorusGeometry(R, r, o.nr || 6, o.n || 16, o.arc || Math.PI * 2)), c, x, y, z, o); }
  cap(r, l, c, x = 0, y = 0, z = 0, o = {}) { return this.add(memo(`k${r},${l},${o.n}`, () => new THREE.CapsuleGeometry(r, l, 3, o.n || 8)), c, x, y, z, o); }
  tour(pts, c, x = 0, y = 0, z = 0, o = {}) { return this.add(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), o.n || 16), c, x, y, z, { lisse: true, ...o }); }
  tube(pts, r, c, o = {}) { const k = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), !!o.ferme); return this.add(new THREE.TubeGeometry(k, o.pas || pts.length * 3, r, o.nr || 5, !!o.ferme), c, 0, 0, 0, o); }
  forme(pts, ep, c, x = 0, y = 0, z = 0, o = {}) { const s = pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map((p) => new THREE.Vector2(p[0], p[1]))); return this.add(new THREE.ExtrudeGeometry(s, { depth: ep, bevelEnabled: false, curveSegments: o.n || 10 }), c, x, y, z, o); }
  plan(w, d, c, x, y, z, o = {}) { return this.add(memo(`p${w},${d}`, () => { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); return g; }), c, x, y, z, { j: 0, ...o }); }
  fin() {
    const g = new THREE.BufferGeometry(); const f = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('aMat', this.m, 3); g.computeBoundingSphere(); return g;
  }
}
const ni = new WeakMap();
function memoNI(g) { let r = ni.get(g); if (!r) { r = g.toNonIndexed(); ni.set(g, r); } return r; }
export const geo = (fn, ao = 0) => { const g = new Geo(); g.ao = ao; fn(g); return g.fin(); };

// Une seule matière pour presque tout le jeu : couleur, lueur, rugosité et métal sont portés par les sommets.
export const uniformes = { uNuit: { value: 0 }, uContour: { value: new THREE.Color('#ffd9a8') } };
export function matiere(opt = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, ...opt });
  m.onBeforeCompile = (s) => {
    s.uniforms.uNuit = uniformes.uNuit; s.uniforms.uContour = uniformes.uContour;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aMat; varying vec3 vMat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat = aMat;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMat; uniform float uNuit; uniform vec3 uContour;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vMat.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMat.z;')
      .replace('#include <emissivemap_fragment>', `float lueur = vMat.x > 0.0 ? vMat.x : -vMat.x * uNuit; totalEmissiveRadiance += vColor.rgb * lueur;
        totalEmissiveRadiance += uContour * diffuseColor.rgb * pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0) * 0.32;`);
  };
  m.customProgramCacheKey = () => 'rt' + (opt.cle || '');
  return m;
}
