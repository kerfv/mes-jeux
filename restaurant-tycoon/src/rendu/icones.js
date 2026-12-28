// Photographie les modèles 3D du jeu pour en faire les icônes de l'interface et des bulles.
import * as THREE from 'three';
import { gCadeau } from './saison.js';
import { geo } from './geo.js';
import { gPlat, gIngredient, gAssiette } from './plats3d.js';
import { gFour, gPlan, gTable, gScooter, DECOS, gEmbleme } from './batiments.js';
import { creerPlan } from '../plan.js';
const PI = Math.PI, L = { lisse: true, j: 0 }, OR = { met: 0.8, rug: 0.25 };

const buste = (haut, chapeau, extra) => (g) => { g.sph(0.62, haut, 0, -0.42, 0, { ...L, sy: 0.75, demi: 1 }); g.sph(0.46, '#f6c7a0', 0, 0.42, 0, { ...L, n: 16 }); for (const s of [-1, 1]) { g.sph(0.06, '#2a1e22', s * 0.16, 0.47, 0.41, { ...L, sy: 1.35 }); g.sph(0.075, '#ff9a8a', s * 0.27, 0.32, 0.34, { ...L, sy: 0.6, sz: 0.5 }); } g.tore(0.1, 0.022, '#7a2a2a', 0, 0.3, 0.42, { arc: PI, rz: PI, n: 9 }); chapeau(g); extra?.(g); };
const toque = (g) => { g.cyl(0.36, 0.34, 0.36, '#ffffff', 0, 0.68, -0.03, { n: 14 }); for (let i = 0; i < 6; i++) g.sph(0.24, '#ffffff', Math.cos(i * 1.05) * 0.24, 1.12, Math.sin(i * 1.05) * 0.24 - 0.03, L); g.sph(0.3, '#ffffff', 0, 1.18, 0, L); };
const UI = {
  cadeau: (g) => gCadeau(g),
  cuisinier: buste('#ffffff', toque, (g) => g.tore(0.2, 0.09, '#e5432d', 0, 0.02, 0.05, { rx: PI / 2 })),
  serveur: buste('#2f3b52', (g) => g.sph(0.49, '#5a3420', 0, 0.48, -0.06, { ...L, demi: 1 }), (g) => { for (const s of [-1, 1]) g.cone(0.1, 0.2, '#e5432d', s * 0.1, -0.12, 0.5, { rz: s * PI / 2, n: 4 }); }),
  livreur: buste('#ffc93f', (g) => { g.sph(0.53, '#e5432d', 0, 0.48, -0.04, { ...L, demi: 1, rug: 0.2 }); g.boite(0.7, 0.12, 0.1, '#2a2630', 0, 0.66, 0.42, { rug: 0.1 }); }),
  boutique: (g) => { g.boite(1.4, 0.75, 0.9, '#e5432d', 0, 0, 0, { b: 0.1 }); g.boite(1.5, 0.14, 1, '#ffc93f', 0, 0.7, 0); g.boite(1.1, 0.5, 0.1, '#a8f0d0', 0, 0.95, -0.1, { rx: -0.4, lum: 0.3 }); for (let i = 0; i < 6; i++) g.boite(0.2, 0.08, 0.16, '#fff6e6', -0.3 + (i % 3) * 0.3, 0.83, 0.12 + Math.floor(i / 3) * 0.22); g.boite(1.1, 0.24, 0.06, '#8a2434', 0, 0.2, 0.45); g.cyl(0.16, 0.16, 0.05, '#ffcf4a', 0.5, 1.55, 0, { rx: 1.4, ...OR }); },
  carte: (g) => { g.cyl(1, 1, 0.1, '#7fb4cc', 0, 0, 0, { n: 24, met: 0.3, rug: 0.3 }); g.sph(0.82, '#a9d3e4', 0, 0.1, 0, { ...L, demi: 1, n: 24, met: 0.35, rug: 0.25 }); g.sph(0.13, '#ffcf4a', 0, 0.98, 0, OR); },
  livre: (g) => { g.boite(1.3, 0.12, 1.6, '#7a3fe0', 0, 0, 0, { b: 0.05 }); g.boite(1.18, 0.24, 1.46, '#fff6e6', 0.04, 0.1, 0, { b: 0.02 }); g.boite(1.3, 0.12, 1.6, '#8a5af0', 0, 0.32, 0, { b: 0.05 }); g.boite(0.16, 0.42, 1.6, '#7a3fe0', -0.62, 0.01, 0); g.cyl(0.34, 0.34, 0.03, '#ffcf4a', 0.05, 0.44, 0, { n: 5, ...OR }); g.boite(0.2, 0.02, 0.7, '#e5432d', 0.35, 0.3, 0.9); },
  missions: (g) => { g.boite(1.25, 1.6, 0.12, '#c98f5a', 0, 0, 0); g.boite(1.05, 1.35, 0.05, '#fffaf0', 0, 0.08, 0.08); g.boite(0.5, 0.2, 0.16, '#8d99a6', 0, 1.45, 0.05, { met: 0.6, rug: 0.3 }); for (const y of [1.05, 0.68, 0.31]) { g.boite(0.2, 0.2, 0.04, y > 0.4 ? '#4fb84a' : '#e0d6c6', -0.32, y, 0.11); g.boite(0.5, 0.08, 0.03, '#b8a890', 0.15, y + 0.06, 0.11); } },
  empire: (g) => { g.cyl(0.5, 0.2, 0.7, '#ffcf4a', 0, 0.75, 0, { n: 16, ...OR }); g.tore(0.5, 0.05, '#ffe28a', 0, 1.45, 0, { rx: PI / 2, ...OR }); for (const s of [-1, 1]) g.tore(0.24, 0.06, '#ffcf4a', s * 0.55, 1.18, 0, OR); g.cyl(0.1, 0.13, 0.35, '#ffcf4a', 0, 0.42, 0, OR); g.boite(0.8, 0.4, 0.6, '#8a2434', 0, 0, 0); g.boite(0.44, 0.16, 0.03, '#ffcf4a', 0, 0.12, 0.3, OR); },
  etoile: (g) => { const p = []; for (let i = 0; i < 10; i++) { const a = i * PI / 5 + PI / 2, r = i % 2 ? 0.46 : 1; p.push([Math.cos(a) * r, Math.sin(a) * r]); } g.forme(p, 0.32, '#ffc62e', 0, 0.9, -0.16, { met: 0.35, rug: 0.3, lum: 0.25 }); },
  piece: (g) => { g.cyl(0.9, 0.9, 0.24, '#ffc02e', 0, 0.9, 0, { rx: PI / 2, centre: 1, n: 28, met: 0.45, rug: 0.3, lum: 0.2 }); g.cyl(0.66, 0.66, 0.28, '#ffdc6a', 0, 0.9, 0, { rx: PI / 2, centre: 1, n: 24, met: 0.45, rug: 0.3, lum: 0.2 }); },
  coeur: (g) => { for (const s of [-1, 1]) g.sph(0.52, '#ff4a6a', s * 0.36, 1.2, 0, { ...L, sz: 0.6, rug: 0.25, n: 14 }); g.cone(0.79, 1.05, '#ff4a6a', 0, 0.02, 0, { rx: PI, sz: 0.6, n: 20, lisse: true, rug: 0.25 }); },
  globe: (g) => { g.sph(0.85, '#4aa8e0', 0, 1, 0, { ...L, n: 20, rug: 0.3 }); for (const [a, b, r] of [[0.3, 0.3, 0.4], [1.3, -0.2, 0.32], [2.2, 0.5, 0.36], [-0.5, -0.4, 0.3], [0.6, -0.7, 0.25]]) g.sph(r, '#6fc24a', Math.sin(a) * Math.cos(b) * 0.62, 1 + Math.sin(b) * 0.62, Math.cos(a) * Math.cos(b) * 0.62, { n: 9 }); g.tore(1, 0.05, '#ffcf4a', 0, 1, 0, { rz: 0.4, n: 26, ...OR }); g.cyl(0.4, 0.5, 0.12, '#ffcf4a', 0, -0.12, 0, OR); },
  flamme: (g) => { const f = (k, y) => { const q = new THREE.Shape(); q.moveTo(0, y); q.bezierCurveTo(k * 0.75, y, k * 0.9, y + k * 0.7, k * 0.55, y + k * 1.15); q.bezierCurveTo(k * 0.5, y + k * 0.95, k * 0.35, y + k * 0.9, k * 0.28, y + k * 0.95); q.bezierCurveTo(k * 0.35, y + k * 1.4, k * 0.1, y + k * 1.75, -k * 0.2, y + k * 1.95); q.bezierCurveTo(-k * 0.1, y + k * 1.4, -k * 0.75, y + k * 1.1, -k * 0.72, y + k * 0.55); q.bezierCurveTo(-k * 0.7, y + k * 0.15, -k * 0.35, y, 0, y); return q; }; g.forme(f(1, 0), 0.3, '#ff5a1f', 0, 0, -0.15, { lum: 0.55 }); g.forme(f(0.62, 0.06), 0.16, '#ffb01f', 0, 0, 0.08, { lum: 0.7 }); g.forme(f(0.34, 0.1), 0.12, '#fff0a0', 0, 0, 0.18, { lum: 0.8 }); },
  chat: (g) => { const R = '#f0913a'; g.sph(0.72, R, 0, 0.75, 0, { ...L, sy: 0.9, n: 16 }); g.sph(0.34, '#fff3e0', 0, 0.58, 0.5, { ...L, sy: 0.7 }); g.sph(0.08, '#ff7a8a', 0, 0.7, 0.8); for (const s of [-1, 1]) { g.cone(0.28, 0.5, R, s * 0.42, 1.18, 0, { n: 4 }); g.cone(0.16, 0.3, '#ffb0a0', s * 0.42, 1.22, 0.12, { n: 4 }); g.sph(0.1, '#2a1e18', s * 0.28, 0.88, 0.6, { ...L, sy: 1.3 }); } },
  mystere: (g) => { g.cyl(0.95, 0.95, 0.06, '#4a3a5a', 0, 0, 0, { n: 20 }); g.sph(0.75, '#5a4870', 0, 0.06, 0, { ...L, demi: 1, n: 20 }); g.sph(0.12, '#7a689a', 0, 0.88, 0); },
};

export class Photographe {
  constructor(renderer, mat, env) {
    this.r = renderer; this.T = 176; this.rt = new THREE.WebGLRenderTarget(this.T, this.T, { samples: 4 }); this.s = new THREE.Scene(); this.s.environment = env; this.s.environmentIntensity = 0.55;
    const d = new THREE.DirectionalLight('#fff1dc', 2.9); d.position.set(2, 4, 3); this.s.add(d, new THREE.HemisphereLight('#ffffff', '#d8b898', 1.5)); this.mat = mat; this.c = new THREE.PerspectiveCamera(24, 1, 0.1, 50); this.m = new THREE.Mesh(new THREE.BufferGeometry(), mat); this.a = new THREE.Mesh(gAssiette(), mat); this.s.add(this.m, this.a);
    this.cache = {}; this.toile = {}; this.px = new Uint8Array(this.T * this.T * 4); this.lut = new Uint8Array(256); for (let i = 0; i < 256; i++) { const x = i / 255; this.lut[i] = Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - 0.055)); }
  }
  geometrie(id) {
    const [t, k, e, gr] = id.split(':');
    if (t === 'plat') return gPlat(k); if (t === 'ing') return gIngredient(k); if (t === 'embleme') return gEmbleme(+k);
    if (t === 'deco') { const i = +k, P = creerPlan(Math.floor(i / 5) + 1); return geo((g) => (DECOS[i].texte ? (DECOS[i].f(g, P), g.boite(1.4, 0.35, 0.06, '#ff5c8a', 0, -0.18, 0.04, { lum: 1.2 })) : DECOS[i].f(g, P))); }
    const E = +e || 1, G = +gr || 0; if (k === 'four') return gFour(E, G); if (k === 'plan') return gPlan(E, G); if (k === 'table') return gTable(E, G); if (k === 'scooter') return gScooter(); return geo(UI[k] || UI.mystere);
  }
  // Renvoie une toile 2D avec le modèle photographié.
  photo(id) {
    if (this.toile[id]) return this.toile[id];
    const g = this.geometrie(id), plat = id.startsWith('plat'); g.computeBoundingBox(); const b = g.boundingBox.clone(); if (plat) b.expandByPoint(new THREE.Vector3(0.24, 0, 0.24)).expandByPoint(new THREE.Vector3(-0.24, 0, -0.24)); const c = b.getCenter(new THREE.Vector3()), r = b.getSize(new THREE.Vector3()).length() / 2;
    this.m.geometry = g; this.a.visible = plat; const dir = plat ? new THREE.Vector3(0.45, 0.78, 1) : new THREE.Vector3(0.55, 0.5, 1); dir.normalize(); this.c.position.copy(c).addScaledVector(dir, r / Math.sin(PI * 12 / 180) * (plat ? 0.86 : 0.93)); this.c.near = r * 0.5; this.c.far = r * 20; this.c.updateProjectionMatrix(); this.c.lookAt(c);
    const R = this.r, av = R.getRenderTarget(), ca = new THREE.Color(); R.getClearColor(ca); const al = R.getClearAlpha(), om = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; R.setRenderTarget(this.rt); R.setClearColor(0, 0); R.clear(); R.render(this.s, this.c); R.readRenderTargetPixels(this.rt, 0, 0, this.T, this.T, this.px); R.setRenderTarget(av); R.setClearColor(ca, al); R.shadowMap.autoUpdate = om; g.dispose();
    const t = document.createElement('canvas'); t.width = t.height = this.T; const x = t.getContext('2d'), I = x.createImageData(this.T, this.T), D = I.data, P = this.px, n = this.T, U = this.lut;
    for (let y = 0; y < n; y++) for (let i = 0; i < n; i++) { const s = ((n - 1 - y) * n + i) * 4, d = (y * n + i) * 4, a = P[s + 3]; D[d + 3] = a; for (let q = 0; q < 3; q++) D[d + q] = U[a ? Math.min(255, P[s + q] * 255 / a) | 0 : 0]; }
    x.putImageData(I, 0, 0); return (this.toile[id] = t);
  }
  url(id) { return this.cache[id] || (this.cache[id] = this.photo(id).toDataURL()); }
}

// Atlas des bulles affichées au-dessus des têtes : 10 x 10 cases.
export class Atlas {
  constructor(photo) { this.ph = photo; this.c = document.createElement('canvas'); this.c.width = this.c.height = 1280; this.x = this.c.getContext('2d'); this.t = new THREE.CanvasTexture(this.c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.generateMipmaps = true; this.t.minFilter = THREE.LinearMipmapLinearFilter; this.n = 0; this.i = {}; }
  case(nom, dessin) { if (this.i[nom] !== undefined) return this.i[nom]; const i = this.n++; if (i > 99) return 0; const x = this.x; x.save(); x.translate((i % 10) * 128, Math.floor(i / 10) * 128); x.beginPath(); x.rect(0, 0, 128, 128); x.clip(); dessin(x); x.restore(); this.t.needsUpdate = true; return (this.i[nom] = i); }
  bulle(x, c = '#ffffff', b = '#e8dccb') { x.fillStyle = c; x.strokeStyle = b; x.lineWidth = 4; x.beginPath(); x.roundRect(10, 6, 108, 98, 34); x.moveTo(50, 102); x.lineTo(64, 122); x.lineTo(78, 102); x.fill(); x.beginPath(); x.roundRect(10, 6, 108, 98, 34); x.stroke(); x.fillRect(51, 98, 26, 8); }
  plat(id, genre = '') { return this.case('p' + genre + id, (x) => { this.bulle(x, genre === 'vip' ? '#ffd65a' : genre === 'cheri' ? '#ffd9e2' : '#ffffff', genre === 'vip' ? '#e09a1a' : '#e8dccb'); x.drawImage(this.ph.photo('plat:' + id), 14, 4, 100, 100); }); }
  icone(id, nu) { return this.case('i' + id + (nu ? 'n' : ''), (x) => { if (!nu) this.bulle(x); x.drawImage(this.ph.photo('ui:' + id), nu ? 4 : 20, nu ? 4 : 10, nu ? 120 : 88, nu ? 120 : 88); }); }
  signe(nom, texte, coul, fond) { return this.case('s' + nom, (x) => { this.bulle(x, fond || '#ffffff'); x.fillStyle = coul; x.font = '700 74px Fredoka, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(texte, 64, 60); }); }
  humeur(nom) { return this.case('h' + nom, (x) => { const f = nom === 'fache' ? '#ff6a4a' : nom === 'ravi' ? '#ffd23f' : '#ffe08a'; x.fillStyle = f; x.beginPath(); x.arc(64, 64, 54, 0, 7); x.fill(); x.strokeStyle = 'rgba(90,40,20,.35)'; x.lineWidth = 4; x.stroke(); x.fillStyle = x.strokeStyle = '#3a1f18'; x.lineWidth = 8; x.lineCap = 'round'; for (const s of [-1, 1]) { x.beginPath(); if (nom === 'ravi') { x.arc(64 + s * 20, 56, 10, Math.PI, 0); x.stroke(); } else { x.arc(64 + s * 19, 56, 7, 0, 7); x.fill(); x.beginPath(); x.moveTo(64 + s * 32, 34); x.lineTo(64 + s * 12, 44); x.stroke(); } } x.beginPath(); if (nom === 'ravi') { x.arc(64, 70, 24, 0.1, Math.PI - 0.1); x.closePath(); x.fill(); } else { x.arc(64, 98, 20, Math.PI + 0.3, -0.3); x.stroke(); } }); }
}
