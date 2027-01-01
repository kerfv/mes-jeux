// Personnages : chaque partie du corps est un InstancedMesh, donc 60 personnes = une vingtaine d'appels de dessin.
import * as THREE from 'three';
import { geo } from './geo.js';
const PI = Math.PI, L = { lisse: true, j: 0 }, MAX = 72;
const M = () => new THREE.Matrix4();
const col = new THREE.Color();

const PARTIES = {
  jambe: [2, (g) => { g.cyl(0.085, 0.075, 0.5, '#ffffff', 0, -0.52, 0, { ...L, n: 8 }); g.sph(0.095, '#3a2f38', 0, -0.545, 0.045, { ...L, sy: 0.62, sz: 1.5, n: 8 }); }],
  torse: [1, (g) => g.tour([[0, 0], [0.165, 0.0], [0.2, 0.08], [0.205, 0.26], [0.165, 0.46], [0.07, 0.54], [0, 0.55]], '#ffffff', 0, 0, 0, { j: 0, n: 12, sz: 0.85 })],
  robe: [1, (g) => g.cyl(0.18, 0.31, 0.36, '#ffffff', 0, -0.26, 0, { ...L, n: 12 })],
  tete: [1, (g) => { g.sph(0.265, '#ffffff', 0, 0.24, 0, { ...L, sy: 0.96, n: 14 }); for (const s of [-1, 1]) g.sph(0.055, '#ffffff', s * 0.262, 0.22, 0, { ...L, n: 6 }); g.sph(0.038, '#f4d4c4', 0, 0.2, 0.262, { ...L, n: 6 }); }],
  visage: [1, (g) => { for (const s of [-1, 1]) { g.sph(0.036, '#2a1e22', s * 0.095, 0.262, 0.236, { ...L, sy: 1.35, sz: 0.5, n: 8, rug: 0.15 }); g.sph(0.012, '#ffffff', s * 0.095 + 0.012, 0.284, 0.255, { ...L, n: 5, lum: 0.4 }); g.sph(0.045, '#ff9a8a', s * 0.155, 0.17, 0.2, { ...L, sy: 0.6, sz: 0.4, n: 7 }); } }],
  sourire: [1, (g) => g.tore(0.06, 0.013, '#7a2a2a', 0, 0.165, 0.246, { arc: PI, rz: PI, n: 9, nr: 5, j: 0 })],
  rire: [1, (g) => { g.sph(0.062, '#7a2030', 0, 0.145, 0.232, { ...L, sy: 0.85, sz: 0.4, n: 9 }); g.sph(0.035, '#ff7a8a', 0, 0.12, 0.25, { ...L, sy: 0.5, sz: 0.3, n: 7 }); }],
  grimace: [1, (g) => { g.tore(0.055, 0.013, '#7a2a2a', 0, 0.115, 0.246, { arc: PI, n: 9, nr: 5, j: 0 }); for (const s of [-1, 1]) g.boite(0.09, 0.018, 0.02, '#3a2a2a', s * 0.095, 0.325, 0.236, { rz: s * 0.4, b: 0 }); }],
  bras: [2, (g) => g.cap(0.06, 0.25, '#ffffff', 0, -0.16, 0, { ...L, n: 8 })],
  main: [2, (g) => g.sph(0.066, '#ffffff', 0, -0.36, 0, { ...L, n: 7 })],
  // coiffures (couleur par personne)
  c0: [1, (g) => { g.sph(0.285, '#ffffff', 0, 0.27, -0.025, { ...L, demi: 1, sy: 0.95, n: 12 }); g.sph(0.27, '#ffffff', 0, 0.27, -0.06, { ...L, sz: 0.85, sy: 0.7, n: 10 }); }],
  c1: [1, (g) => { g.sph(0.29, '#ffffff', 0, 0.28, -0.03, { ...L, demi: 1, n: 12 }); g.cap(0.2, 0.22, '#ffffff', 0, 0.08, -0.13, { ...L, sx: 1.3, sz: 0.6, n: 9 }); for (const s of [-1, 1]) g.cap(0.06, 0.22, '#ffffff', s * 0.24, 0.12, 0.02, { ...L, n: 6 }); }],
  c2: [1, (g) => { g.sph(0.285, '#ffffff', 0, 0.28, -0.03, { ...L, demi: 1, n: 12 }); g.sph(0.26, '#ffffff', 0, 0.26, -0.07, { ...L, sz: 0.85, sy: 0.7, n: 10 }); g.sph(0.13, '#ffffff', 0, 0.56, -0.08, { ...L, n: 9 }); }],
  c3: [1, (g) => { for (let i = 0; i < 13; i++) { const a = i * 2.4, r = Math.sqrt(i / 13) * 0.25; g.ico(0.13, '#ffffff', Math.cos(a) * r, 0.47 - r * 0.55, Math.sin(a) * r - 0.05, { j: 0.06, det: 1, lisse: true }); } }],
  c4: [1, (g) => { for (let i = 0; i < 9; i++) { const a = i * 0.7 - 2.8; g.cone(0.085, 0.22, '#ffffff', Math.sin(a) * 0.16, 0.38, Math.cos(a) * 0.14 - 0.04, { rx: Math.cos(a) * 0.5, rz: -Math.sin(a) * 0.5, n: 5 }); } g.sph(0.275, '#ffffff', 0, 0.27, -0.045, { ...L, demi: 1, n: 10 }); }],
  c5: [1, (g) => { g.sph(0.285, '#ffffff', 0, 0.28, -0.03, { ...L, demi: 1, n: 12 }); for (const s of [-1, 1]) { g.sph(0.115, '#ffffff', s * 0.31, 0.24, -0.05, { ...L, n: 8 }); g.sph(0.09, '#ffffff', s * 0.34, 0.09, -0.04, { ...L, n: 7 }); } }],
  barbe: [1, (g) => g.sph(0.2, '#ffffff', 0, 0.09, 0.1, { ...L, sy: 0.75, sz: 0.75, n: 9 })],
  moustache: [1, (g) => { for (const s of [-1, 1]) g.sph(0.055, '#ffffff', s * 0.05, 0.185, 0.262, { ...L, sx: 1.5, sy: 0.6, sz: 0.5, rz: s * -0.25, n: 7 }); }],
  // accessoires
  toque: [1, (g) => { g.cyl(0.215, 0.2, 0.2, '#ffffff', 0, 0.42, -0.02, { n: 14, j: 0 }); for (let i = 0; i < 6; i++) g.sph(0.135, '#ffffff', Math.cos(i * 1.05) * 0.14, 0.66, Math.sin(i * 1.05) * 0.14 - 0.02, { ...L, n: 8 }); g.sph(0.17, '#ffffff', 0, 0.7, -0.02, { ...L, n: 9 }); }],
  casquette: [1, (g) => { g.sph(0.295, '#ffffff', 0, 0.3, -0.02, { ...L, demi: 1, sy: 0.85, n: 12 }); g.cyl(0.19, 0.19, 0.03, '#ffffff', 0, 0.31, 0.24, { n: 12, sz: 0.9, j: 0 }); }],
  tablier: [1, (g) => { g.boite(0.29, 0.52, 0.03, '#ffffff', 0, -0.2, 0.178, { b: 0.012, j: 0 }); g.boite(0.2, 0.2, 0.03, '#ffffff', 0, 0.26, 0.165, { b: 0.012, j: 0, rx: -0.12 }); g.boite(0.13, 0.08, 0.02, '#e8e0d4', 0, 0.02, 0.2, { b: 0, j: 0 }); }],
  noeud: [1, (g) => { for (const s of [-1, 1]) g.cone(0.045, 0.09, '#ffffff', s * 0.05, 0.42, 0.155, { rz: s * PI / 2, n: 4, j: 0 }); g.sph(0.024, '#ffffff', 0, 0.465, 0.165, { j: 0, n: 5 }); }],
  chapeau: [1, (g) => { g.cyl(0.4, 0.42, 0.035, '#ffffff', 0, 0.36, 0, { n: 16, j: 0 }); g.cyl(0.21, 0.26, 0.21, '#ffffff', 0, 0.38, 0, { n: 14, j: 0 }); g.cyl(0.266, 0.27, 0.05, '#8a2434', 0, 0.39, 0, { n: 14, j: 0 }); }],
  lunettes: [1, (g) => { for (const s of [-1, 1]) g.sph(0.085, '#17141c', s * 0.098, 0.262, 0.235, { ...L, sz: 0.4, sy: 0.85, n: 9, rug: 0.08 }); g.boite(0.1, 0.02, 0.02, '#17141c', 0, 0.265, 0.27, { b: 0 }); }],
  binocles: [1, (g) => { for (const s of [-1, 1]) g.tore(0.075, 0.012, '#2a2630', s * 0.098, 0.262, 0.265, { n: 12, nr: 4 }); }],
  couronne: [1, (g) => { g.cyl(0.2, 0.18, 0.09, '#ffcf4a', 0, 0.47, -0.01, { n: 12, met: 0.9, rug: 0.2, ouvert: 1 }); for (let i = 0; i < 6; i++) g.cone(0.05, 0.15, '#ffcf4a', Math.cos(i * 1.05) * 0.175, 0.54, Math.sin(i * 1.05) * 0.175, { n: 4, met: 0.9, rug: 0.2, lum: 0.15 }); }],
  cape: [1, (g) => g.boite(0.44, 0.8, 0.05, '#ffffff', 0, -0.32, -0.21, { b: 0.02, j: 0, rx: 0.1 })],
  casque: [1, (g) => { g.sph(0.32, '#ffffff', 0, 0.27, -0.02, { ...L, demi: 1, n: 14, rug: 0.2 }); g.sph(0.31, '#ffffff', 0, 0.27, -0.05, { ...L, sz: 0.9, sy: 0.75, n: 12, rug: 0.2 }); g.boite(0.4, 0.07, 0.05, '#2a2630', 0, 0.37, 0.25, { rug: 0.1 }); }],
  beret: [1, (g) => { g.sph(0.31, '#ffffff', 0.05, 0.43, -0.02, { ...L, sy: 0.32, n: 12 }); g.cyl(0.015, 0.02, 0.08, '#ffffff', 0.06, 0.51, -0.02, { n: 5 }); }],
  sombrero: [1, (g) => { g.cyl(0.55, 0.5, 0.05, '#ffffff', 0, 0.37, 0, { n: 18, j: 0 }); g.tore(0.53, 0.045, '#ffffff', 0, 0.42, 0, { rx: PI / 2, n: 18 }); g.cone(0.24, 0.36, '#ffffff', 0, 0.4, 0, { n: 12 }); g.cyl(0.235, 0.25, 0.05, '#e5432d', 0, 0.42, 0, { n: 12 }); }],
  bonnet: [1, (g) => { g.tore(0.255, 0.07, '#ffffff', 0, 0.36, -0.01, { rx: PI / 2, n: 14, j: 0 }); g.cone(0.27, 0.34, '#e0332d', 0, 0.38, -0.01, { n: 12, j: 0 }); g.cone(0.13, 0.26, '#e0332d', 0.12, 0.6, -0.02, { n: 8, rz: -1.15, j: 0 }); g.sph(0.075, '#ffffff', 0.27, 0.62, -0.02, { ...L, n: 8 }); }],
  sorcier: [1, (g) => { g.cyl(0.43, 0.45, 0.035, '#4a3a6a', 0, 0.36, 0, { n: 16, j: 0 }); g.cone(0.25, 0.55, '#4a3a6a', 0, 0.38, 0, { n: 12, j: 0 }); g.cyl(0.235, 0.25, 0.06, '#ff8a1f', 0, 0.39, 0, { n: 12, j: 0 }); }],
  kasa: [1, (g) => g.cone(0.48, 0.28, '#ffffff', 0, 0.36, 0, { n: 16 })],
  antennes: [1, (g) => { for (const s of [-1, 1]) { g.cyl(0.012, 0.018, 0.24, '#ffffff', s * 0.1, 0.46, 0, { rz: -s * 0.3, n: 5 }); g.sph(0.05, '#ffe14a', s * 0.17, 0.72, 0, { ...L, lum: 0.9, n: 7 }); } }],
  echarpe: [1, (g) => { g.tore(0.13, 0.055, '#ffffff', 0, 0.48, 0, { rx: PI / 2, n: 12 }); g.boite(0.1, 0.3, 0.05, '#ffffff', 0.08, 0.16, 0.18, { b: 0.015 }); }],
  sac: [1, (g) => { g.boite(0.32, 0.38, 0.16, '#ffffff', 0, 0.06, -0.25, { b: 0.05 }); g.boite(0.22, 0.13, 0.05, '#ffffff', 0, 0.1, -0.34, { b: 0.02, j: 0.2 }); }],
  carnet: [1, (g) => { g.boite(0.17, 0.22, 0.03, '#ffffff', -0.02, -0.46, 0.1, { rx: -0.7, b: 0 }); g.boite(0.17, 0.05, 0.035, '#8a2434', -0.02, -0.29, -0.04, { rx: -0.7, b: 0 }); }],
};
const PEAUX = ['#ffd9bd', '#f3bd94', '#d99a6c', '#a86f48', '#7a4a30', '#ffe4cf'];
const PEAUX_ESPACE = ['#9be07a', '#b79af0', '#7ad0e8', '#ffb07a'];
const HAUTS = ['#e5432d', '#ff8a2a', '#ffc93f', '#6fc24a', '#35b5ab', '#4a90e2', '#7a5af0', '#ff6fa0', '#fff3e0', '#3a4a6a', '#c98f5a'];
const BAS = ['#3a4a7a', '#5a4a44', '#2f3b52', '#8a6a4a', '#6a7a8a', '#3a3340'];
const CHEV = ['#2a1c18', '#5a3420', '#8a5228', '#d9a04a', '#e8d0a0', '#b8482a', '#8a8a94', '#3a3a46'];
const pick = (l, v) => l[Math.min(l.length - 1, Math.floor(v * l.length))];

const HABITUES = {
  lucette: { peau: '#ffe0c8', haut: '#c9a4e8', bas: '#8a5a9a', chev: '#e6e2ec', coupe: 2, acc: { binocles: 1, robe: '#c9a4e8' } },
  marcel: { peau: '#f3bd94', haut: '#3a6ab8', bas: '#2f3b6a', chev: '#6a4a34', coupe: 0, acc: { casquette: '#3a6ab8', sac: '#c98f4a', moustache: '#6a4a34' } },
  zoe: { peau: '#d99a6c', haut: '#ffc93f', bas: '#e5432d', chev: '#2a1c18', coupe: 5, acc: { robe: '#ff8a2a' } },
  enzo: { peau: '#d99a6c', haut: '#4a6a8a', bas: '#4a6a8a', chev: '#2a1c18', coupe: 4, acc: { barbe: '#2a1c18' } },
  yuki: { peau: '#ffe4cf', haut: '#26262e', bas: '#26262e', chev: '#17141c', coupe: 1, acc: { robe: '#26262e', noeud: '#ff6fa0' } },
  armand: { peau: '#f3bd94', haut: '#ffffff', bas: '#1f2f5a', chev: '#e8e4e0', coupe: 0, acc: { casquette: '#ffffff', barbe: '#f2eeea' } },
  diva: { peau: '#f3bd94', haut: '#c22a4a', bas: '#c22a4a', chev: '#c9702a', coupe: 3, acc: { robe: '#c22a4a', echarpe: '#ffcf4a' } },
  nils: { peau: '#ffd9bd', haut: '#f4f4f0', bas: '#5a5a66', chev: '#f0f0f4', coupe: 4, acc: { binocles: 1, noeud: '#35b5ab', cape: '#f4f4f0' } },
};
export const lookHabitue = (id) => HABITUES[id];

export function lookClient(c, pays) {
  if (c.type === 'habitue') return HABITUES[c.habitue.id];
  const l = c.look, esp = pays === 'espace';
  const r = { peau: esp && l.acc < 0.6 ? pick(PEAUX_ESPACE, l.peau) : pick(PEAUX, l.peau), haut: pick(HAUTS, l.haut), bas: pick(BAS, l.bas), chev: pick(CHEV, l.cheveux), coupe: Math.floor(l.coupe * 6), acc: {} };
  if (c.type === 'vip') { r.haut = '#ffcf4a'; r.bas = '#2a2630'; r.acc = { couronne: 1, lunettes: 1, cape: '#8a1a3a' }; return r; }
  if (c.type === 'critique') { r.haut = '#b89a6a'; r.bas = '#6a5a44'; r.acc = { chapeau: '#8a744e', lunettes: 1, robe: '#b89a6a', carnet: 1 }; return r; }
  const a = l.acc; if (r.coupe === 1 || r.coupe === 2 || r.coupe === 5) { if (l.bas > 0.4) r.acc.robe = r.haut; } else if (l.haut * 7 % 1 > 0.72) r.acc.barbe = r.chev;
  if (esp) { if (a < 0.6) { r.acc.antennes = r.peau; delete r.acc.barbe; } else if (a < 0.8) r.acc.casque = '#ffffff'; } else if (pays === 'france' && a < 0.35) r.acc.beret = pick(['#c22a38', '#2f3b6a', '#2a2630'], l.bas); else if (pays === 'mexique' && a < 0.4) r.acc.sombrero = pick(['#e8c274', '#d99a4a'], l.bas); else if (pays === 'japon' && a < 0.3) r.acc.kasa = '#e0bd7a';
  else if (a < 0.12) r.acc.casquette = pick(HAUTS, l.bas); else if (a < 0.22) r.acc.binocles = 1; else if (a < 0.34) r.acc.echarpe = pick(HAUTS, l.peau); else if (a < 0.5) r.acc.sac = pick(HAUTS, l.cheveux); else if (a < 0.56) r.acc.lunettes = 1; else if (a < 0.62) r.acc.chapeau = '#e8d2a0';
  return r;
}
export function lookEmploye(a, etape) {
  const peau = PEAUX[(a.id * 7) % 6], chev = CHEV[(a.id * 5) % 8], coupe = [0, 2, 4, 3, 1, 0][a.id % 6];
  const tenue = ['#fff3e0', '#ffffff', '#fff6e6', '#3a2a28', '#1f5142', '#26376e'][etape - 1];
  if (a.role === 'heros') return { peau: '#f3bd94', haut: '#e5432d', bas: '#3a4a6a', chev: '#5a3420', coupe: 0, acc: { toque: '#ffffff', tablier: '#ffffff', echarpe: '#ffc93f', moustache: '#5a3420' } };
  if (a.role === 'cuisinier') return { peau, haut: etape === 4 ? '#ffffff' : '#fffaf2', bas: '#4a4a58', chev, coupe: 0, acc: { toque: '#ffffff', tablier: ['#ff8a2a', '#e5432d', '#4c9a4a', '#c22f22', '#1f5142', '#e6b84a'][etape - 1] } };
  if (a.role === 'livreur') return { peau, haut: '#ffc93f', bas: '#3a4a6a', chev, coupe: 0, acc: { casque: '#e5432d', sac: '#e5432d' } };
  return { peau, haut: tenue, bas: '#2f2a38', chev, coupe, acc: { tablier: etape >= 5 ? '#ffffff' : '#e5432d', noeud: etape >= 5 ? '#c22a38' : '#2a2630' } };
}

export class Foule {
  constructor(scene, mat) {
    this.c = {};
    for (const k in PARTIES) { const [n, f] = PARTIES[k], im = new THREE.InstancedMesh(geo(f), mat, MAX * n); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * n * 3).fill(1), 3); im.frustumCulled = false; im.castShadow = !/visage|sourire|rire|grimace|noeud|moustache/.test(k); im.receiveShadow = true; im.count = 0; im.visible = false; scene.add(im); this.c[k] = im; }
    this.B = M(); this.T = M(); this.H = M(); this.X = M(); this.Y = M(); this.couleurs = new Map();
  }
  debut() { for (const k in this.c) this.c[k].count = 0; }
  met(k, m, c) { const im = this.c[k]; const i = im.count; if (i >= im.instanceMatrix.count) return; im.setMatrixAt(i, m); if (c) { let q = this.couleurs.get(c); if (!q) { q = new THREE.Color(c); this.couleurs.set(c, q); } im.setColorAt(i, q); } else im.setColorAt(i, col.setRGB(1, 1, 1)); im.count++; }
  // p : { x, y, z, dir, s, anim, ph, assis, porte, look, humeur }
  perso(p) {
    const { look: k, ph } = p, s = p.s || 1, an = p.anim; let y = p.y || 0, bob = 0, jg = 0, jd = 0, bg = 0.06, bd = 0.06, bgz = -0.12, bdz = 0.12, hx = 0, hy = 0, hz = 0, tx = 0;
    if (an === 'marche') { const w = Math.sin(ph * 9.5); jg = w * 0.62; jd = -w * 0.62; bg = -w * 0.55; bd = w * 0.55; bob = Math.abs(Math.cos(ph * 9.5)) * 0.045; tx = 0.06; hz = w * 0.03; }
    else if (an === 'attente') { bob = Math.sin(ph * 2.2) * 0.008; hy = Math.sin(ph * 0.7) * 0.4; if (Math.sin(ph * 0.45) > 0.8) { bd = -2.2; bdz = -0.25; } }
    else if (an === 'couper') { const w = Math.abs(Math.sin(ph * 13)); bd = -1.25 + w * 0.6; bg = -0.95; bgz = 0.2; tx = 0.12; hx = 0.28; }
    else if (an === 'cuire') { bd = -1.1 + Math.sin(ph * 7) * 0.12; bdz = -0.1 + Math.cos(ph * 7) * 0.2; bg = -0.8; tx = 0.06; hx = 0.2; }
    else if (an === 'dresser' || an === 'poser' || an === 'prendre') { bg = bd = -1.2; tx = 0.12; hx = 0.2; }
    else if (an === 'noter') { bg = -1.15; bd = -1.2 + Math.sin(ph * 16) * 0.1; bgz = 0.25; bdz = -0.25; hx = 0.2; }
    else if (an === 'joie') { const w = Math.abs(Math.sin(ph * 8)); y += w * 0.16; bg = -2.8 + w * 0.3; bd = -2.8 + w * 0.3; bgz = -0.35; bdz = 0.35; }
    else if (an === 'saluer') { bd = -2.7; bdz = 0.3 + Math.sin(ph * 9) * 0.35; hz = Math.sin(ph * 4) * 0.05; }
    else if (an === 'conduit') { bg = bd = -1.15; }
    else if (an === 'repos') { bob = Math.sin(ph * 2) * 0.01; hy = Math.sin(ph * 0.5) * 0.35; }
    if (p.assis) { jg = jd = -1.45; bob = Math.sin(ph * 2) * 0.006; if (an === 'mange') { const w = (ph * 0.85) % 1, m = Math.max(0, Math.sin(w * PI * 2)); bd = -0.95 - m * 1.15; bdz = -0.15 * m; bg = -0.75; hx = 0.18 - m * 0.18; } else { bg = bd = -0.6; hy = Math.sin(ph * 0.8) * 0.5; if (p.humeur === 'impatient') bd = -0.75 + Math.sin(ph * 14) * 0.18; } }
    if (p.porte && an !== 'couper' && an !== 'cuire') { bg = bd = -1.35; bgz = 0.12; bdz = -0.12; }
    if (p.humeur === 'fache' && an === 'marche') { bg = -0.3 + Math.sin(ph * 15) * 0.2; bd = -2.6 + Math.sin(ph * 20) * 0.3; hz = Math.sin(ph * 18) * 0.06; }
    const hanche = p.assis ? 0.5 : 0.6, { B, T, H, X, Y } = this, et = p.etire || 0;
    B.makeRotationY(p.dir); B.setPosition(p.x, y, p.z); B.multiply(X.makeScale(s * (1 - et * 0.5), s * (1 + et), s * (1 - et * 0.5)));
    for (const [sg, a] of [[-1, jg], [1, jd]]) { X.makeRotationX(a); X.setPosition(sg * 0.095, hanche + bob, p.assis ? 0.04 : 0); this.met('jambe', Y.multiplyMatrices(B, X), k.bas); }
    X.makeRotationX(tx); X.setPosition(0, hanche - 0.07 + bob, 0); T.multiplyMatrices(B, X); this.met('torse', T, k.haut);
    const acc = k.acc;
    if (acc.robe && !p.assis) this.met('robe', T, acc.robe); if (acc.tablier) this.met('tablier', T, acc.tablier); if (acc.noeud) this.met('noeud', T, acc.noeud); if (acc.cape) this.met('cape', T, acc.cape); if (acc.sac && !p.assis) this.met('sac', T, acc.sac); if (acc.echarpe) this.met('echarpe', T, acc.echarpe);
    for (const [sg, a, z] of [[-1, bg, bgz], [1, bd, bdz]]) { X.makeRotationX(a); Y.makeRotationZ(z); X.premultiply(Y); X.setPosition(sg * 0.215, 0.44, 0); Y.multiplyMatrices(T, X); this.met('bras', Y, k.haut); this.met('main', Y, k.peau); if (acc.carnet && sg < 0) this.met('carnet', Y); }
    X.makeRotationY(hy); Y.makeRotationX(hx - tx); X.multiply(Y); Y.makeRotationZ(hz); X.multiply(Y); X.setPosition(0, 0.51, 0); H.multiplyMatrices(T, X);
    this.met('tete', H, k.peau); this.met('visage', H); this.met(p.humeur === 'fache' ? 'grimace' : p.humeur === 'content' || an === 'joie' || (an === 'mange' && Math.sin(ph * 5.3) > 0) ? 'rire' : 'sourire', H);
    if (!acc.casque) this.met('c' + (k.coupe % 6), H, k.chev);
    for (const n of ['barbe', 'moustache', 'toque', 'casquette', 'chapeau', 'casque', 'beret', 'sombrero', 'kasa', 'antennes', 'bonnet', 'sorcier']) if (acc[n]) this.met(n, H, acc[n]);
    for (const n of ['lunettes', 'binocles', 'couronne']) if (acc[n]) this.met(n, H);
  }
  fin() { for (const k in this.c) { const im = this.c[k]; im.visible = im.count > 0; if (im.count) { im.instanceMatrix.clearUpdateRanges(); im.instanceMatrix.addUpdateRange(0, im.count * 16); im.instanceMatrix.needsUpdate = true; im.instanceColor.clearUpdateRanges(); im.instanceColor.addUpdateRange(0, im.count * 3); im.instanceColor.needsUpdate = true; } } }
}

// Moustache, le chat roux
export class Chat {
  constructor(scene, mat) {
    const R = '#f0913a', B = '#fff3e0', m = (f, p) => { const q = new THREE.Mesh(geo(f), mat); q.castShadow = true; (p || this.g).add(q); return q; };
    this.g = new THREE.Group(); scene.add(this.g); this.g.visible = false; this.g.scale.setScalar(1.25);
    this.corps = m((g) => { g.cap(0.11, 0.24, R, 0, 0.25, 0, { rx: PI / 2, ...L, n: 10 }); g.sph(0.09, B, 0, 0.23, 0.13, { ...L, sy: 1.1 }); for (const z of [-0.12, -0.03, 0.06]) g.tore(0.112, 0.012, '#c9661c', 0, 0.255, z, { arc: PI, n: 9, nr: 4 }); });
    this.tete = m((g) => { g.sph(0.125, R, 0, 0, 0, { ...L, sy: 0.92, n: 12 }); g.sph(0.06, B, 0, -0.035, 0.09, { ...L, sy: 0.75 }); g.sph(0.017, '#ff7a8a', 0, -0.01, 0.145, { n: 5 }); for (const s of [-1, 1]) { g.cone(0.05, 0.09, R, s * 0.07, 0.085, 0, { n: 4 }); g.cone(0.028, 0.055, '#ffb0a0', s * 0.07, 0.09, 0.018, { n: 4 }); g.sph(0.022, '#2a1e18', s * 0.05, 0.02, 0.108, { ...L, sy: 1.3, rug: 0.1 }); for (const a of [-0.2, 0.15]) g.cyl(0.004, 0.004, 0.13, '#fff', s * 0.1, -0.03, 0.09, { rz: PI / 2 + a * s, centre: 1, n: 3 }); } });
    this.pattes = [[-0.065, 0.12], [0.065, 0.12], [-0.065, -0.12], [0.065, -0.12]].map(([x, z]) => { const p = m((g) => { g.cap(0.032, 0.12, R, 0, -0.08, 0, { ...L, n: 6 }); g.sph(0.036, B, 0, -0.16, 0.012, { ...L, n: 6 }); }); p.position.set(x, 0.2, z); return p; });
    this.queue = m((g) => g.tube([[0, 0, 0], [0, 0.1, -0.1], [0, 0.24, -0.12], [0, 0.34, -0.06]], 0.028, R, { ...L, nr: 6 })); this.queue.position.set(0, 0.29, -0.2);
    this.cadeau = m((g) => { g.boite(0.18, 0.16, 0.18, '#7a5af0', 0, 0, 0); g.boite(0.19, 0.165, 0.04, '#ffcf4a', 0, 0, 0, { b: 0 }); g.boite(0.04, 0.165, 0.19, '#ffcf4a', 0, 0, 0, { b: 0 }); for (const s of [-1, 1]) g.sph(0.045, '#ffcf4a', s * 0.04, 0.18, 0, { n: 6, sy: 0.7 }); });
  }
  maj(c, t) {
    this.g.visible = !!c; if (!c) return; const as = c.anim === 'chatAssis', w = Math.sin(t * 11);
    this.g.position.set(c.x, 0.02, c.z); this.g.rotation.y = c.dir; this.corps.rotation.x = as ? -0.5 : 0; this.corps.position.y = as ? 0.03 : Math.abs(w) * 0.012;
    this.tete.position.set(0, as ? 0.46 : 0.37, as ? 0.14 : 0.24); this.tete.rotation.set(0, Math.sin(t * 0.9) * (as ? 0.5 : 0.12), c.calin > 4 ? Math.sin(t * 9) * 0.15 : 0);
    this.pattes.forEach((p, i) => { p.rotation.x = as ? (i > 1 ? -1.2 : 0) : (i === 0 || i === 3 ? w : -w) * 0.55; p.position.y = as && i < 2 ? 0.2 : as ? 0.08 : 0.2; });
    this.queue.rotation.set(as ? -0.7 : 0, 0, Math.sin(t * 2.6) * 0.45); this.queue.position.y = as ? 0.12 : 0.29; this.cadeau.visible = !!c.cadeau; this.cadeau.position.set(0, 0.68 + Math.sin(t * 3) * 0.04, 0.1); this.cadeau.rotation.y = t * 1.4;
  }
}
