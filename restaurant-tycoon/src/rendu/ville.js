// Le quartier : sol, rue, immeubles, monument de chaque pays, arbres, ciel, météo et voitures.
import * as THREE from 'three';
import { geo, alea } from './geo.js';
const PI = Math.PI;

export const PAYS = {
  ville: { sol: '#8fc06a', trot: '#d8d0c4', rue: '#5b5a68', murs: ['#e8a27a', '#f2cf9a', '#c9d8e0', '#e0b0a0', '#a8c8b8', '#f0e0c0'], toits: ['#8a5a4a', '#6a6a78', '#a8604a'], arbre: 'rond', ciel: ['#3f97e6', '#cfeaff'], h: [5, 11] },
  france: { sol: '#a5c878', trot: '#e2d9c6', rue: '#66646e', murs: ['#f3e7cf', '#eeddc0', '#f7efdd', '#e6d6ba'], toits: ['#6a7f98', '#5d7088', '#7a8ea6'], arbre: 'rond', ciel: ['#5aa5e2', '#e4eef8'], h: [7, 9.5] },
  italie: { sol: '#c2bd6a', trot: '#e6cda2', rue: '#8a7464', murs: ['#eeb064', '#e08a52', '#f3cf8e', '#d9764a', '#f0dcb0'], toits: ['#c0603c', '#a9502f'], arbre: 'cypres', ciel: ['#3e9be0', '#ffe9c8'], h: [5, 8.5] },
  japon: { sol: '#94bf74', trot: '#cfd2cc', rue: '#565b66', murs: ['#f4ead6', '#6a4a3a', '#e6ddc8', '#8a5a44', '#d8dfe0'], toits: ['#3d4a5a', '#4a3a3a', '#2f5a5a'], arbre: 'cerisier', ciel: ['#6ab0e8', '#ffe4ea'], h: [4, 8] },
  mexique: { sol: '#dcb06a', trot: '#efd2a0', rue: '#a07a5a', murs: ['#ff7a9a', '#ffc13a', '#3ac0c0', '#ff8a4a', '#9a7af0', '#8ad05a'], toits: ['#d9a05a', '#c97a4a'], arbre: 'cactus', ciel: ['#2fa0e8', '#ffe2b0'], h: [3.4, 6] },
  espace: { sol: '#a79fc4', trot: '#c9c4e0', rue: '#5a5478', murs: ['#e8e6f6', '#c4d8f0', '#d8c4f0'], toits: ['#7a6ad0', '#5ac0e0'], arbre: 'cristal', ciel: ['#0d0b2a', '#4a3a8a'], h: [3, 6] },
};

function immeuble(g, x, z, w, d, h, P, pays, i, face = 1) {
  const c = P.murs[i % P.murs.length], t = P.toits[i % P.toits.length], a = alea(i * 9.1);
  if (pays === 'espace') { // dômes habités
    const r = w * 0.52; g.cyl(r, r * 1.05, h * 0.45, c, x, 0, z, { n: 14 }); g.sph(r, '#9fe0f5', x, h * 0.45, z, { demi: 1, n: 14, rug: 0.08, lum: -0.35 }); g.tore(r, 0.12, t, x, h * 0.45, z, { rx: PI / 2, n: 16 }); for (let k = 0; k < 5; k++) { const b = 0.6 + k * 0.55; g.boite(0.5, 0.7, 0.1, '#ffe3a0', x + Math.cos(b) * r, h * 0.15, z + Math.sin(b) * r, { ry: PI / 2 - b, b: 0, lum: -1.4 }); } return;
  }
  g.boite(w, h, d, c, x, 0, z, { b: 0.05 }); const ne = Math.max(1, Math.floor((h - 1.2) / 1.65)), nf = Math.max(2, Math.floor(w / 1.35));
  if (pays === 'france') { g.boite(w + 0.1, 1.5, d + 0.1, t, x, h, z, { b: 0.55 }); for (let k = 0; k < nf; k += 1) g.boite(0.55, 0.7, 0.2, '#f7efdd', x - w / 2 + (k + 0.5) * w / nf, h + 0.25, z + d / 2 + 0.02, { b: 0.02 }); for (let k = 0; k < 2; k++) g.boite(0.7, 0.9, 0.4, '#c97a5a', x - w * 0.3 + k * w * 0.6, h + 1.3, z); }
  else if (pays === 'italie') { g.cyl(0.01, w * 0.76, 1.1, t, x, h, z, { n: 4, ry: PI / 4, sz: d / w }); }
  else if (pays === 'japon') { for (const k of ne > 2 ? [0.5, 1] : [1]) { g.cyl(w * 0.45, w * 0.86, 0.75, t, x, h * k - (k < 1 ? 0.3 : 0), z, { n: 4, ry: PI / 4, sz: d / w }); } g.boite(w * 0.6, 0.2, 0.3, t, x, h + 0.72, z); }
  else if (pays === 'mexique') { for (let k = 0; k < 5; k++) g.boite(w / 7, 0.4, 0.4, c, x - w / 2 + (k + 0.5) * w / 5, h, z + d / 2 - 0.2); }
  else if (a > 0.5) g.cyl(0.01, w * 0.74, 1.6, t, x, h, z, { n: 4, ry: PI / 4, sz: d / w }); else { g.boite(w + 0.25, 0.28, d + 0.25, t, x, h, z); g.boite(w * 0.3, 0.7, d * 0.3, t, x + w * 0.2, h + 0.2, z); if (a < 0.2) { g.cyl(0.6, 0.6, 1, '#a5673a', x - w * 0.2, h + 0.9, z, { n: 10 }); g.cone(0.7, 0.5, '#7a4a2c', x - w * 0.2, h + 1.9, z, { n: 10 }); } }
  for (let e = 0; e < ne; e++) for (let k = 0; k < nf; k++) {
    const y = 1.5 + e * 1.65, on = alea(i * 31 + e * 7 + k * 3) > 0.42, X = x - w / 2 + (k + 0.5) * w / nf; if (y + 0.9 > h) continue;
    g.boite(0.62, 0.95, 0.06, on ? '#ffe0a0' : '#8fb0c8', X, y, z + face * (d / 2 + 0.01), { b: 0, lum: on ? -1.3 : 0, rug: 0.2 }); g.boite(0.78, 0.09, 0.16, '#fff6e6', X, y - 0.09, z + face * (d / 2 + 0.04), { b: 0 });
    if (pays === 'france') g.boite(0.8, 0.28, 0.04, '#3a3f4a', X, y, z + face * (d / 2 + 0.14), { b: 0 }); if (pays === 'italie') for (const s of [-1, 1]) g.boite(0.24, 0.98, 0.04, '#4c8a5a', X + s * 0.45, y, z + face * (d / 2 + 0.04), { b: 0 });
  }
  if (face > 0) { g.boite(w * 0.72, 0.12, 0.8, P.toits[(i + 1) % P.toits.length], x, 1.3, z + d / 2 + 0.35, { rx: 0.25, b: 0.02 }); g.boite(w * 0.6, 0.95, 0.05, '#ffdca0', x, 0.25, z + d / 2 + 0.02, { b: 0, lum: -0.9 }); }
}
const MONUMENTS = {
  ville: (g) => { g.en(-15, 0, -14, 0.35, 1.25, () => { const y = 6.6; g.tore(5.4, 0.16, '#ff6fa0', 0, y, 0, { n: 36 }); g.tore(4.7, 0.09, '#fff6e6', 0, y, 0, { n: 36 }); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2, X = Math.cos(a) * 5.4, Y = y + Math.sin(a) * 5.4; g.cyl(0.05, 0.05, 5.4, '#fff6e6', X / 2, y + (Y - y) / 2, 0, { rz: a - PI / 2, centre: 1, n: 4 }); g.boite(0.95, 0.85, 0.9, ['#e5432d', '#ffc93f', '#35b5ab', '#7a5af0'][i % 4], X, Y - 0.9, 0, { b: 0.15 }); g.sph(0.14, '#fff1cc', X, Y, 0.2, { lum: -2, n: 6 }); } for (const s of [-1, 1]) for (const t of [-1, 1]) g.cyl(0.14, 0.2, y + 0.4, '#c9d8e0', s * 1.4, 0, t * 0.9, { rz: s * 0.21, n: 7 }); g.sph(0.5, '#ffc93f', 0, y, 0.2); }); },
  france: (g) => { g.en(-15, 0, -17, 0.5, 1.5, () => { const c = '#9a7a5a'; const lv = [[0, 3.6], [4, 2.1], [7.6, 1.15], [17, 0.18]]; for (let i = 0; i < 3; i++) for (const s of [-1, 1]) for (const t of [-1, 1]) { const [y1, a] = lv[i], [y2, b] = lv[i + 1]; g.tube([[s * a, y1, t * a], [s * (a * 0.42 + b * 0.58), y1 + (y2 - y1) * 0.5, t * (a * 0.42 + b * 0.58)], [s * b, y2, t * b]], [0.42, 0.3, 0.2][i], c, { nr: 4 }); } for (let k = 0; k < 14; k++) { const y = 0.8 + k * 1.05, f = y < 4 ? 3.6 - (y / 4) * 1.5 : y < 7.6 ? 2.1 - (y - 4) / 3.6 * 0.95 : 1.15 - (y - 7.6) / 9.4 * 0.97; for (const s of [-1, 1]) { g.boite(f * 1.85, 0.09, 0.09, c, 0, y, s * f * 0.93, { b: 0 }); g.boite(0.09, 0.09, f * 1.85, c, s * f * 0.93, y, 0, { b: 0 }); } } g.boite(5.2, 0.45, 5.2, c, 0, 3.8, 0); g.boite(3, 0.35, 3, c, 0, 7.4, 0); g.boite(0.9, 0.7, 0.9, c, 0, 16.4, 0); g.cyl(0.04, 0.09, 1.8, c, 0, 17, 0, { n: 5 }); for (const s of [-1, 1]) g.tore(2.5, 0.16, c, 0, 1.1, s * 3.1, { arc: PI, n: 16 }); for (let k = 0; k < 40; k++) { const y = alea(k) * 16, f = y < 4 ? 3.4 - y * 0.35 : y < 7.6 ? 2 - (y - 4) * 0.26 : 1.05 - (y - 7.6) * 0.1; g.sph(0.1, '#ffe08a', (alea(k + 9) > 0.5 ? 1 : -1) * f, y, f, { lum: -2.4, n: 4 }); } }); },
  italie: (g) => { g.en(-14, 0, -13, 0, 1.35, () => { g.pile.push(g.pile[g.pile.length - 1].clone().multiply(new THREE.Matrix4().makeRotationZ(-0.1))); const c = '#fdf4e0'; g.cyl(2, 2.1, 1.8, c, 0, 0, 0, { n: 18 }); for (let e = 0; e < 7; e++) { const y = 1.8 + e * 1.5, r = e === 6 ? 1.25 : 1.75; g.cyl(r - 0.3, r - 0.3, 1.5, '#e6d6b4', 0, y, 0, { n: 16 }); g.cyl(r + 0.1, r + 0.1, 0.2, c, 0, y + 1.3, 0, { n: 18 }); for (let i = 0; i < 14; i++) g.cyl(0.09, 0.09, 1.3, c, Math.cos(i * 0.449) * r, y, Math.sin(i * 0.449) * r, { n: 6 }); } g.pile.pop(); }); g.en(-26, 0, -17, 0.6, 1, () => { g.sph(6, '#7f9a4a', 0, -2.5, 0, { n: 12 }); }); },
  japon: (g) => { g.en(-20, 0, -40, 0, 1, () => { g.cyl(3.2, 19, 17, '#6a86b0', 0, 0, 0, { n: 14, j: 0.02 }); g.cyl(3.3, 8.2, 5.6, '#ffffff', 0, 11.5, 0, { n: 14, j: 0.02 }); for (let i = 0; i < 14; i++) g.cone(1.5, 3, '#ffffff', Math.cos(i * 0.449) * 7.4, 9.4, Math.sin(i * 0.449) * 7.4, { rx: PI, n: 5 }); }); g.en(-9.5, 0, -11.5, 0.2, 1.25, () => { let y = 0; for (let e = 0; e < 5; e++) { const w = 3.2 - e * 0.42; g.boite(w, 1.25, w, '#c22f22', 0, y, 0); g.boite(w * 0.6, 0.6, w + 0.05, '#ffe3a0', 0, y + 0.3, 0, { b: 0, lum: -1.1 }); g.cyl(w * 0.5, w * 1.02, 0.55, '#3d4a5a', 0, y + 1.15, 0, { n: 4, ry: PI / 4 }); y += 1.6; } g.cyl(0.05, 0.08, 1.7, '#ffcf4a', 0, y, 0, { n: 5, met: 0.8, rug: 0.3 }); }); },
  mexique: (g) => { g.en(-16, 0, -19, 0.35, 1.25, () => { for (let i = 0; i < 7; i++) { const w = 14 - i * 1.75; g.boite(w, 1.25, w, i % 2 ? '#d9b27a' : '#e4c08a', 0, i * 1.22, 0, { b: 0.08 }); } g.boite(2.4, 1.7, 2.2, '#e4c08a', 0, 8.5, 0); g.boite(3, 0.35, 2.8, '#c97a4a', 0, 10.1, 0); g.boite(0.8, 1.1, 0.1, '#5a3a28', 0, 8.6, 1.12, { b: 0 }); for (let i = 0; i < 20; i++) g.boite(1.9, 0.32, 0.4, '#f3dcb0', 0, i * 0.43, 7.2 - i * 0.3, { b: 0 }); }); },
  espace: (g) => { g.en(-13, 0, -13, 0, 1.3, () => { g.cyl(1.4, 1.4, 6, '#ffffff', 0, 1.2, 0, { n: 14, rug: 0.3 }); g.cone(1.4, 2.6, '#e5432d', 0, 7.2, 0, { n: 14, rug: 0.3 }); g.cyl(1.43, 1.43, 0.6, '#e5432d', 0, 2.4, 0, { n: 14 }); for (const y of [4.2, 5.8]) { g.cyl(0.5, 0.5, 0.1, '#9fe0f5', 0, y, 1.38, { rx: PI / 2, centre: 1, n: 12, lum: 0.3 }); g.tore(0.52, 0.1, '#ffc93f', 0, y, 1.42, { n: 12 }); } for (let i = 0; i < 4; i++) g.forme([[1.2, 0], [2.7, -1], [2.7, 0.4], [1.2, 2.6]], 0.2, '#e5432d', 0, 1, 0, { ry: i * PI / 2 + PI / 4 }); g.cyl(0.8, 1.1, 0.9, '#4a4458', 0, 0.35, 0, { n: 12 }); }); for (const [x, z, r] of [[-26, -8, 2.2], [18, -12, 3], [-9, 27, 1.6], [26, 33, 2]]) { g.tore(r, 0.45, '#8f86b0', x, 0.02, z, { rx: PI / 2, n: 16, sz: 0.7 }); g.cyl(r * 0.9, r * 0.9, 0.04, '#7d749e', x, 0.01, z, { n: 16 }); } },
};
const ARBRES = {
  rond: (g) => { g.cyl(0.13, 0.2, 1.5, '#7a5236', 0, 0, 0, { n: 7 }); for (const [x, y, z, r, c] of [[0, 2.3, 0, 0.95, '#5fae4a'], [0.55, 2, 0.2, 0.62, '#6fbf55'], [-0.5, 2.05, -0.2, 0.65, '#4f9c42'], [0.1, 2.95, 0.1, 0.6, '#7cc95f']]) g.ico(r, c, x, y, z, { det: 1, j: 0.06 }); },
  cypres: (g) => { g.cyl(0.1, 0.14, 0.5, '#6a4a30', 0, 0, 0, { n: 6 }); g.cap(0.42, 2.2, '#3f7a42', 0, 2, 0, { n: 8, j: 0.07 }); g.cone(0.4, 1.1, '#4a8a4a', 0, 3.1, 0, { n: 8 }); },
  cerisier: (g) => { g.tube([[0, 0, 0], [0.1, 0.8, 0], [-0.1, 1.6, 0.05]], 0.13, '#5a3a30'); for (const [x, y, z, r, c] of [[0, 2.3, 0, 0.95, '#ffb3cc'], [0.7, 2, 0.2, 0.6, '#ff9cbc'], [-0.65, 2.1, -0.2, 0.66, '#ffcadb'], [0.1, 2.9, 0.1, 0.55, '#ffdfe9']]) g.ico(r, c, x, y, z, { det: 1, j: 0.06 }); },
  cactus: (g) => { g.cap(0.26, 1.7, '#4f9a55', 0, 1.1, 0, { n: 9, j: 0.06 }); g.tube([[0.2, 1, 0], [0.7, 1, 0], [0.75, 1.7, 0]], 0.17, '#57a45c', { nr: 7 }); g.tube([[-0.2, 1.3, 0], [-0.6, 1.3, 0], [-0.65, 1.9, 0]], 0.15, '#57a45c', { nr: 7 }); g.sph(0.12, '#ff5c9a', 0, 2.25, 0, { n: 6 }); g.sph(0.09, '#ff5c9a', 0.76, 1.95, 0, { n: 6 }); },
  cristal: (g) => { for (const [x, h, a, c] of [[0, 2.2, 0, '#8a6aff'], [0.4, 1.4, -0.35, '#5ad0ff'], [-0.35, 1.6, 0.3, '#ff7ad0']]) g.cyl(0.02, 0.28, h, c, x, 0, 0, { rz: a, n: 5, rug: 0.08, lum: 0.35 }); },
};
const gVoiture = (esp) => geo((g) => { if (esp) { g.sph(0.8, '#ffffff', 0, 0.6, 0, { sx: 0.8, sy: 0.35, sz: 1.5, lisse: true }); g.sph(0.5, '#9fe0f5', 0, 0.72, 0.1, { demi: 1, rug: 0.05, lum: 0.2 }); g.cyl(0.5, 0.35, 0.08, '#5ad0ff', 0, 0.2, 0, { lum: 1.2, sz: 1.5 }); return; } g.boite(1.35, 0.48, 3, '#ffffff', 0, 0.26, 0, { b: 0.13, rug: 0.25 }); g.boite(1.2, 0.48, 1.55, '#bfe0f0', 0, 0.7, -0.15, { b: 0.16, rug: 0.08 }); g.boite(1.16, 0.08, 1.3, '#ffffff', 0, 1.14, -0.15, { rug: 0.25 }); for (const s of [-1, 1]) { for (const z of [-0.95, 0.95]) g.cyl(0.27, 0.27, 0.18, '#2a2630', s * 0.62, 0.27, z, { rz: PI / 2, centre: 1, n: 12 }); g.sph(0.1, '#fff6d0', s * 0.45, 0.52, 1.5, { lum: -2.2, n: 6 }); g.boite(0.22, 0.1, 0.04, '#ff3a2a', s * 0.45, 0.48, -1.5, { lum: -1.5, b: 0 }); } }, 0.12);

export class Ville {
  constructor(scene, mat) {
    this.s = scene; this.mat = mat; this.g = new THREE.Group(); this.rue = new THREE.Group(); this.fond = new THREE.Group(); this.g.add(this.rue, this.fond); scene.add(this.g); this.t = 0;
    this.uCiel = { haut: { value: new THREE.Color() }, bas: { value: new THREE.Color() }, soleil: { value: new THREE.Vector3(0, 1, 0) }, cs: { value: new THREE.Color() }, nuit: { value: 0 } };
    const dome = new THREE.Mesh(new THREE.SphereGeometry(170, 24, 14), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.uCiel, vertexShader: 'varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `uniform vec3 haut,bas,soleil,cs; uniform float nuit; varying vec3 v; float h(vec3 p){ return fract(sin(dot(p,vec3(12.98,78.23,45.16)))*43758.5); }
        void main(){ vec3 d=normalize(v); float k=smoothstep(-0.05,0.55,d.y); vec3 c=mix(bas,haut,k); float s=max(dot(d,normalize(soleil)),0.0); c+=cs*(pow(s,350.0)*3.0+pow(s,14.0)*0.28); vec3 q=floor(d*95.0); float e=h(q); vec3 f=fract(d*95.0)-0.5; c+=vec3(1.0,0.95,0.85)*step(0.988,e)*smoothstep(0.32,0.05,length(f))*nuit*smoothstep(0.02,0.25,d.y); gl_FragColor=vec4(c,1.0);
        #include <colorspace_fragment>
        }` })); dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome); this.dome = dome;
    this.nuages = new THREE.InstancedMesh(geo((g) => { for (const [x, y, z, r] of [[0, 0, 0, 2], [2, -0.3, 0.3, 1.5], [-2, -0.3, 0, 1.4], [0.9, 0.9, 0, 1.3], [3.3, -0.6, 0, 0.9], [-3.1, -0.6, 0.2, 0.8]]) g.ico(r, '#ffffff', x, y, z, { det: 1, sy: 0.72, lum: 0.18, j: 0.01 }); }), mat, 9); this.nuages.frustumCulled = false; this.g.add(this.nuages);
    this.pluie = new THREE.InstancedMesh(new THREE.BoxGeometry(0.022, 0.55, 0.022), new THREE.MeshBasicMaterial({ color: '#bfe0ff', transparent: true, opacity: 0.55, depthWrite: false }), 420); this.pluie.frustumCulled = false; this.pluie.visible = false; scene.add(this.pluie);
    this.gouttes = Array.from({ length: 420 }, (_, i) => ({ x: alea(i), y: alea(i + 500) * 12, z: alea(i + 900), v: 0.8 + alea(i + 77) * 0.5 })); this.o = new THREE.Object3D(); this.force = 0;
  }
  construire(pays, P) {
    for (const g of [this.rue, this.fond]) { g.traverse((m) => { if (m.isMesh) m.geometry.dispose(); }); g.clear(); }
    const S = PAYS[pays]; this.pays = pays; this.S = S; const ajoute = (g, f, ombre = 0, recu = 1) => { const m = new THREE.Mesh(geo(f), this.mat); m.castShadow = !!ombre; m.receiveShadow = !!recu; g.add(m); return m; };
    ajoute(this.rue, (g) => { // repère : z = 0 à la façade
      g.plan(170, 170, S.sol, 0, -0.32, -10); g.boite(110, 0.26, 3.2, S.trot, 0, -0.31, 1.75, { b: 0.04 }); for (let x = -40; x < 40; x += 1.6) g.boite(0.03, 0.01, 3, '#a89f92', x, -0.05, 1.75, { b: 0 }); g.boite(110, 0.3, 0.22, '#f0e8da', 0, -0.34, 3.4, { b: 0.03 });
      g.plan(110, 5, S.rue, 0, -0.28, 6); for (let x = -50; x < 50; x += 3) g.plan(1.5, 0.14, '#fff3d6', x, -0.27, 6.1); for (let i = 0; i < 6; i++) g.plan(0.5, 4.4, '#fff3d6', -13 + i * 0.85, -0.268, 6); g.boite(110, 0.26, 3, S.trot, 0, -0.31, 10.1, { b: 0.04 });
      for (let i = 0; i < 70; i++) { const x = (alea(i) - 0.5) * 80, z = 12.5 + alea(i + 200) * 22; if (pays === 'espace') g.ico(0.1 + alea(i) * 0.35, '#8f86b0', x, -0.25, z); else if (pays === 'mexique') g.ico(0.12 + alea(i) * 0.25, '#c98f5a', x, -0.25, z); else { g.cone(0.06, 0.3, i % 2 ? '#7ab858' : '#6aa84a', x, -0.3, z, { n: 4 }); if (i % 3 === 0) g.sph(0.09, ['#ff6fa0', '#ffd21f', '#ffffff'][i % 3 + (i % 2)], x + 0.2, -0.12, z, { n: 5 }); } }
    });
    ajoute(this.rue, (g) => { // lampadaires, bancs
      for (const x of [-27, -18, 14, 23]) { const z = x < 0 ? 3 : 3; g.cyl(0.06, 0.09, 3.3, '#3a3f4a', x, 0, z, { n: 8 }); g.cyl(0.16, 0.2, 0.2, '#3a3f4a', x, -0.05, z, { n: 8 }); if (pays === 'japon') { g.sph(0.32, '#ff5a3a', x, 3.2, z, { lum: -1.8, n: 10 }); } else { g.sph(0.24, '#fff1cc', x, 3.45, z, { lum: -2, n: 10 }); g.cone(0.3, 0.2, '#3a3f4a', x, 3.62, z, { n: 8 }); } }
      for (const x of [-22, 18]) { g.boite(1.7, 0.08, 0.5, '#a5673a', x, 0.4, 1.1); g.boite(1.7, 0.5, 0.07, '#a5673a', x, 0.5, 0.85); for (const s of [-1, 1]) g.boite(0.08, 0.42, 0.45, '#3a3f4a', x + s * 0.7, 0, 1.1); }
      if (pays === 'mexique') for (let k = 0; k < 2; k++) for (let i = 0; i < 26; i++) { const t = i / 25; g.forme([[0, 0], [0.42, 0], [0.42, 0.5], [0.21, 0.38], [0, 0.5]], 0.01, S.murs[i % 6], -24 + t * 14 + k * 36, 4.2 - Math.sin(t * PI) * 0.8, 2.6, { rx: PI }); }
    }, 1);
    ajoute(this.fond, (g) => { // immeubles. repère : z = 0 au mur du fond
      let i = 1; for (let x = -38; x < 44;) { const w = 4 + alea(i * 3) * 2.6, h = S.h[0] + alea(i * 7) * (S.h[1] - S.h[0]); if (!(x < -7 && x > -21)) immeuble(g, x + w / 2, -8.5 - alea(i) * 1.2, w - 0.25, 4.5, h, S, pays, i); x += w; i++; }
      for (let x = -52; x < 56;) { const w = 5.5 + alea(i * 3) * 4, h = S.h[1] * (0.95 + alea(i * 5) * (pays === 'ville' ? 1.1 : 0.45)); if (!(x < -3 && x > -30)) immeuble(g, x + w / 2, -19 - alea(i) * 3, w - 0.4, 5.5, h, S, pays, i); x += w; i++; }
      for (let z = -3; z < 18;) { const w = 5 + alea(i) * 1.5; g.en(-P.W / 2 - 13.5, 0, z + w / 2, PI / 2, 1, () => immeuble(g, 0, 0, w - 0.3, 4.5, S.h[0] + alea(i * 7) * 2, S, pays, i)); z += w; i++; }
      MONUMENTS[pays](g);
    }, 0, 0);
    const arb = new THREE.InstancedMesh(geo(ARBRES[S.arbre], 0.1), this.mat, 26), o = this.o; let n = 0; const met = (x, z, s) => { o.position.set(x, -0.3, z); o.rotation.set(0, alea(n) * 6, 0); o.scale.setScalar(s); o.updateMatrix(); arb.setMatrixAt(n++, o.matrix); };
    const L = P.D; for (const x of [-31, -24, -15, 14.5, 21, 28]) met(x + alea(n), 3 - 2.4, 1 + alea(n) * 0.25); for (let i = 0; i < 6; i++) met(P.W / 2 + 7.5 + alea(i) * 3, -1.5 - i * 2.6, 0.95 + alea(i) * 0.35); for (let i = 0; i < 5; i++) met(-P.W / 2 - 4 - alea(i) * 3, -2 - i * 3, 0.9 + alea(i) * 0.4); for (let i = 0; i < 7; i++) met(-30 + i * 10 + alea(i) * 3, 14.5 + alea(i + 5) * 3, 0.75);
    arb.count = n; arb.castShadow = true; arb.frustumCulled = false; this.rue.add(arb);
    const nv = 7; this.voit = new THREE.InstancedMesh(gVoiture(pays === 'espace'), this.mat, nv); this.voit.frustumCulled = false; this.voit.castShadow = true; this.rue.add(this.voit); this.v = []; const C = ['#e5432d', '#4a90e2', '#ffc93f', '#ffffff', '#6fc24a', '#35b5ab', '#ff8fb0'], cc = new THREE.Color();
    for (let i = 0; i < nv; i++) { const d = i % 2 ? 1 : -1; this.v.push({ x: -40 + i * 12, d, v: 4 + alea(i) * 1.6, z: d > 0 ? 7.4 : 4.95 }); this.voit.setColorAt(i, cc.set(C[i])); }
    if (pays === 'espace') { const pl = ajoute(this.fond, (g) => { g.sph(9, '#e8a25a', 34, 26, -62, { n: 22, lisse: true, lum: 0.35 }); g.tore(13.5, 0.9, '#ffd9a0', 34, 26, -62, { rx: 1.25, ry: 0.3, n: 40, sz: 0.2, lum: 0.4 }); g.sph(4, '#6ac0e8', -38, 30, -60, { n: 16, lisse: true, lum: 0.4 }); }, 0, 0); pl.renderOrder = -5; }
    this.placer(P);
  }
  placer(P) { this.P = P; this.rue.position.z = P.zf; this.fond.position.z = P.zb - (P.etape === 6 ? 1.5 : 0); }
  maj(dt, meteo, leger, cam) {
    this.t += dt; const o = this.o, t = this.t;
    if (this.voit) { this.voit.visible = !leger; if (!leger) { this.v.forEach((v, i) => { let d = 99; for (const w of this.v) if (w !== v && w.d === v.d) { const e = (w.x - v.x) * v.d; if (e > 0 && e < d) d = e; } v.x += v.d * v.v * dt * (d < 5 ? 0.4 : 1); if (v.x * v.d > 46) v.x = -46 * v.d; o.position.set(v.x, -0.28, v.z); o.rotation.set(0, v.d > 0 ? PI / 2 : -PI / 2, 0); o.scale.setScalar(1); o.updateMatrix(); this.voit.setMatrixAt(i, o.matrix); }); this.voit.instanceMatrix.needsUpdate = true; } }
    const esp = this.pays === 'espace'; this.nuages.visible = !esp; if (!esp) { for (let i = 0; i < 9; i++) { const x = ((i * 23 + t * 0.55) % 150) - 75; o.position.set(x, 21 + alea(i) * 9, -34 - alea(i + 3) * 26); o.rotation.set(0, i, 0); o.scale.setScalar(1 + alea(i + 8) * 0.8); o.updateMatrix(); this.nuages.setMatrixAt(i, o.matrix); } this.nuages.instanceMatrix.needsUpdate = true; }
    const eau = meteo === 'pluie', nei = meteo === 'neige', but = eau || nei ? 1 : 0; this.force += (but - this.force) * Math.min(1, dt * 0.8); if (but) this.genre = meteo; this.pluie.visible = this.force > 0.03;
    if (this.pluie.visible) {
      const n = Math.floor((leger ? 160 : 420) * this.force), ne = this.genre === 'neige', P = this.P; this.pluie.material.color.set(ne ? '#ffffff' : esp ? '#ffd9ff' : '#bfe0ff'); this.pluie.material.opacity = ne ? 0.95 : 0.5; let k = 0;
      for (let i = 0; i < n; i++) { const g = this.gouttes[i]; g.y -= (ne ? 1.5 : 15) * g.v * dt; if (g.y < -0.2) { g.y = 12; g.x = Math.random(); g.z = Math.random(); } const x = (g.x - 0.5) * 46 + (ne ? Math.sin(t + i) * 0.4 : 0), z = P.zb - 9 + g.z * (P.D + 24); if (x > P.x0 - 0.3 && x < P.W / 2 + 0.3 && z > P.zb - 0.4 && z < P.zf + 0.3) continue; if (cam) { const dx = x - cam.x, dy = g.y - cam.y, dz = z - cam.z; if (dx * dx + dy * dy + dz * dz < 500) continue; } o.position.set(x, g.y, z); o.rotation.set(0, 0, ne ? i : 0.08); ne ? o.scale.set(3.6, 0.15, 3.6) : o.scale.set(1, 1, 1); o.updateMatrix(); this.pluie.setMatrixAt(k++, o.matrix); }
      this.pluie.count = k; this.pluie.instanceMatrix.needsUpdate = true;
    }
  }
}
