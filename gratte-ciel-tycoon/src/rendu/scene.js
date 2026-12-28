// Chef d'orchestre de la 3D. main.js lui parle, il ne connaît pas les prix.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Tour, definirPalier } from './tour.js';
import { definirTypes, H } from './etage.js';
import { Ciel } from './ciel.js';
import { Ville } from './ville.js';
import { Foule } from './gens.js';
import { Effets } from './effets.js';
import { Camera } from './camera.js';
import { TEINTES } from './interieurs.js';

export const QUALITES = {
  basse: { nom: 'Basse', dpr: 1, ombre: 0, bloom: false, gens: 3, rue: 14, voitures: 16, rayon: 150, effets: 0.5 },
  moyenne: { nom: 'Moyenne', dpr: 1.5, ombre: 1024, bloom: false, gens: 5, rue: 34, voitures: 30, rayon: 205, effets: 0.8 },
  haute: { nom: 'Haute', dpr: 2, ombre: 2048, bloom: true, gens: 7, rue: 60, voitures: 44, rayon: 250, effets: 1 },
};

export class Scene {
  constructor(canvas, { types, rares, palier, lien, son, qualite }) {
    definirTypes(types.map((t) => t.id)); definirPalier(palier); this.lien = lien; this.son = son; this.temps = 0; this.auto = true; this.fenetre = 0.17; this.dureePose = 1.5; this.canvas = canvas; this.projets = [];
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene(); this.qn = qualite; this.q = { ...QUALITES[qualite] }; this.cam = new Camera(this, canvas); this.lignes = {}; this.atlas = this.enseignes(types, rares);
    this.ville = new Ville(this); this.tour = new Tour(this); this.foule = new Foule(this, 190); this.ciel = new Ciel(this); this.fx = new Effets(this); this.ray = new THREE.Raycaster(); this.v2 = new THREE.Vector2(); this.v3 = new THREE.Vector3();
    this.w = this.h = 1; this.reglerQualite(qualite, true);
  }
  get portrait() { return this.h > this.w; }
  reglerQualite(n, debut) {
    this.qn = n; this.q = { ...QUALITES[n] }; const r = this.r, q = this.q; r.shadowMap.enabled = q.ombre > 0; this.ciel.soleil.castShadow = q.ombre > 0; if (q.ombre) { const s = this.ciel.soleil.shadow; s.mapSize.set(q.ombre, q.ombre); s.map?.dispose(); s.map = null; }
    this.comp?.dispose(); this.comp = null; if (q.bloom) { const t = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); this.comp = new EffectComposer(r, t); this.comp.addPass(new RenderPass(this.scene, this.cam.c)); this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.55, 1.0); this.comp.addPass(this.bloom); this.comp.addPass(new OutputPass()); }
    this.scene.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); this.taille(true); if (!debut && this.villeI !== undefined) this.chargerVille(this.villeI, this.souv);
  }
  taille(force) {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight; if (!force && w === this.w && h === this.h) return; this.w = w; this.h = h; this.dpr = Math.min(devicePixelRatio || 1, this.q.dpr) * (this.reduc || 1); this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); if (this.comp) { this.comp.setPixelRatio(this.dpr); this.comp.setSize(w, h); this.bloom.setSize(w * this.dpr * 0.5, h * this.dpr * 0.5); }
  }
  // Textes des enseignes dans une seule texture
  enseignes(types, rares) {
    const L = [...types.map((t) => [t.id, t.nom]), ...rares.map((r) => [r.id, r.nom])], c = document.createElement('canvas'), lh = 64; c.width = 512; c.height = 2048; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle';
    L.forEach(([id, nom], k) => { const y = k * lh, T = TEINTES[id], hex = '#' + T[4].toString(16).padStart(6, '0'); let s = 46; const txt = nom.toUpperCase(); do { x.font = `${s}px "Lilita One", "Arial Black", sans-serif`; s -= 2; } while (x.measureText(txt).width > 480 && s > 16); x.shadowColor = hex; x.shadowBlur = 14; x.fillStyle = hex; x.fillText(txt, 256, y + lh / 2 + 3); x.shadowBlur = 0; x.fillStyle = '#fffdf5'; x.globalAlpha = 0.82; x.fillText(txt, 256, y + lh / 2 + 3); x.globalAlpha = 1; this.lignes[id] = [1 - (y + lh) / 2048, 1 - y / 2048]; });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; this.ids = types.map((q) => q.id); return t;
  }
  ligneEnseigne(f) { return this.lignes[f.r || this.ids[f.t]]; }
  textePanneau(a, b) { const c = document.createElement('canvas'); c.width = 512; c.height = 182; const x = c.getContext('2d'); x.fillStyle = '#2f3442'; x.fillRect(0, 0, 512, 182); x.textAlign = 'center'; x.fillStyle = '#ffc531'; x.font = '50px "Lilita One", sans-serif'; x.fillText(a, 256, 76); x.fillStyle = '#fff'; x.font = '46px "Lilita One", sans-serif'; x.fillText(b, 256, 138); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

  chargerVille(i, souv) { this.villeI = i; this.souv = souv; this.ville.charger(i, souv); this.foule.peuplerRue(this.q.rue, this.ville.blocs.filter(([x, z]) => Math.hypot(x, z) < 70)); }
  redecorer(e, toit) { this.tour.charger(e.graine, e.ville, e.etages, this.atlas, e.deco); if (toit) this.cam.aller(this.tour.sommet - 1); this.fx.confettis(this.cam.cible.y + 3, this.tour.rMax, 70); }
  charger(e) { this.chargerVille(e.ville, e.souvenirs); this.fete = null; this.tour.charger(e.graine, e.ville, e.etages, this.atlas, e.deco); this.cam.vol = null; this.cam.y = this.cam.vY = Math.max(4, this.tour.sommet - 3); this.cam.dist = this.vueNormale; this.cam.vDist = this.cam.dist * 1.8; }
  get vueNormale() { return this.portrait ? 37 : 41; }

  // --- Ce que main.js demande -----------------------------------------------------------
  poserEtage(r, prec, fin) {
    this.tour.poser(r.i, r.f, prec, (p) => {
      const y = this.tour.yDe(r.i), R = this.tour.rMax; this.fx.poussiere(y + 0.1, R * 0.92, p.rapide ? 14 : 30); this.cam.secouer(p.rapide ? 0.45 : 0.85); this.son?.('pose', r.i); if (p.essai === 'parfait') { this.fx.etoiles(y + 1, R + 0.4, 34); this.fx.confettis(y + 2, R, 24); } if (r.rare) { this.fx.confettis(y + 3, R, 80); this.fx.etoiles(y + 2, R + 0.6, 40, 0xff9ff0); } fin?.(p);
    });
    this.cam.aller(this.tour.yDe(r.i) + 2.2, Math.min(this.cam.dist, this.vueNormale + 6)); this.cam.vol = null;
  }
  niveau(i, palier) { const e = this.tour.etages[i]; if (!e) return; this.tour.majDecor(i); const y = this.tour.yDe(i); if (palier) { this.fx.etoiles(y + 1.5, this.tour.rMax + 0.4, 30, palier >= 4 ? 0xffc531 : 0xffffff); this.fx.confettis(y + 1.5, this.tour.rMax, palier >= 3 ? 60 : 30); } }
  piecesEtage(i, n = 6) { const a = this.cam.vAz + (Math.random() - 0.5) * 1.1, r = this.tour.rMax * 0.95; this.fx.pieces(Math.sin(a) * r, this.tour.yDe(Math.max(0, i)) + 1.4, Math.cos(a) * r, n); }
  toucher(cx, cy) {
    const b = this.canvas.getBoundingClientRect(); this.v2.set(((cx - b.left) / b.width) * 2 - 1, -((cy - b.top) / b.height) * 2 + 1); this.ray.setFromCamera(this.v2, this.cam.c); const h = this.tour.viser(this.ray.ray); let p = h?.p, i = h ? h.i : -1; if (!h || !h.tour) { p = null; i = -1; const d = this.ray.ray.direction, o = this.ray.ray.origin; if (d.y < -0.01) { const t = -o.y / d.y, q = o.clone().addScaledVector(d, t); if (Math.hypot(q.x, q.z) < 19) p = q; } }
    this.surToucher?.({ i, x: cx, y: cy, tour: !!h?.tour || !!p }); if (p) this.fx.pieces(p.x, p.y + 0.2, p.z, 3, 0.7);
  }
  // Position écran d'un point de la tour (pour les bulles HTML)
  ecran(x, y, z) { const v = this.v3.set(x, y, z).project(this.cam.c); return { x: ((v.x + 1) / 2) * this.w, y: ((1 - v.y) / 2) * this.h, ok: v.z < 1 && v.x > -1.1 && v.x < 1.1 && v.y > -1.1 && v.y < 1.1 }; }
  ecranEtage(i, da = 0, dy = 1.5, plus = 0.4) { const a = this.cam.vAz + da, r = this.tour.rMax + plus; return this.ecran(Math.sin(a) * r, this.tour.yDe(i) + dy, Math.cos(a) * r); }
  ecranDrone() { const p = this.ville.drone.position; return this.ecran(p.x, p.y, p.z); }
  survolFinal() { const s = this.tour.sommet; this.cam.az = this.cam.az % 6.283; this.cam.survol([{ y: 5, dist: 30, s: 1.4, pi: 0.12 }, { y: s, dist: 34, s: 7, az: 3.2, pi: 0.16 }, { y: s * 0.55, dist: Math.min(225, s * 0.8), s: 3, az: 0.6, pi: 0.3 }]); }

  image(dt, heure) {
    this.temps += dt; this.taille(); this.cam.maj(dt); this.tour.maj(dt); this.foule.maj(dt); this.ciel.maj(dt, heure); this.ville.maj(dt); this.fx.maj(dt);
    if (this.q.ombre) { this.n = (this.n || 0) + 1; this.r.shadowMap.autoUpdate = this.qn === 'haute' || this.n % 2 === 0; }
    if (this.comp) { this.bloom.strength = 0.28 + this.ciel.nuit * 0.34 + this.ciel.esp * 0.12; this.comp.render(); } else this.r.render(this.scene, this.cam.c);
  }
}
export { H };
