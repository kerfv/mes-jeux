// Assemble la ville et la dessine (y compris son reflet dans l'eau).
import * as T from 'three';
import { U, preparerTextures, appliquerAmbiance, AMBIANCES } from './commun.js';
import { creerBatiments } from './batiments.js';
import { cuireCartes, creerSol, creerEau } from './sol.js';
import { creerLumieres } from './lumieres.js';
import { creerObjets } from './objets.js';
import { creerCiel, creerNuages, creerPluie } from './ciel.js';
import { Post } from './post.js';
const jeter = (o) => o.traverse((q) => { q.geometry?.dispose(); const m = q.material; if (m) { for (const u of Object.values(m.uniforms || {})) if (u.value?.isTexture && u !== U.uBruit && u !== U.uVagues && u !== U.uCarte && u !== U.uLumieres) u.value.dispose(); m.dispose(); } });

export class Monde {
  constructor(toile, qualite) {
    this.q = qualite; const r = (this.r = new T.WebGLRenderer({ canvas: toile, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false })); r.autoClear = false; r.info.autoReset = false; r.setClearColor(0, 0); r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping;
    this.scene = new T.Scene(); this.scene.matrixWorldAutoUpdate = true; this.cam = new T.PerspectiveCamera(62, 1, 1.8, 42000); this.cam.rotation.order = 'YXZ'; this.post = new Post(r); preparerTextures();
    this.vc = new T.PerspectiveCamera(); this.vc.layers.set(1); this.uR = { uReflet: { value: null }, uProjReflet: { value: new T.Matrix4() }, uAvecReflet: { value: 1 } };
    this.scene.add(creerCiel(), creerEau(this.uR)); this.pluie = creerPluie(); this.scene.add(this.pluie); this.eclair = 6; this.dpr = 1; this.ville = null; this.taille(innerWidth, innerHeight, 1);
  }
  charger(plan, creerExtra) {
    if (this.ville) { this.scene.remove(this.ville); jeter(this.ville); } this.plan = plan; plan.def.leds.forEach((c, i) => U.uLeds.value[i].set(...c)); this.cartes = cuireCartes(plan);
    const G = (this.ville = new T.Group()); G.add(creerSol(plan), creerBatiments(plan, this.q), creerLumieres(plan, this.q > 0 ? 1 : 0.6)); this.obj = creerObjets(plan, creerExtra); G.add(this.obj, creerNuages(plan.def.graine, this.q > 0 ? 46 : 28)); this.scene.add(G);
  }
  ambiance(id) { appliquerAmbiance(AMBIANCES[id]); this.pluie.visible = AMBIANCES[id].pluie > 0; this.orage = id === 'orage'; }
  taille(w, h, dpr) { this.w = w; this.h = h; this.dpr = dpr; const r = this.r; r.setPixelRatio(1); const W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(h * dpr)); r.setSize(W, H, false); this.W = W; this.H = H; this.post.taille(W, H, this.q > 0 ? 4 : 2); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.uR.uReflet.value?.dispose?.(); this.rt?.dispose(); const k = this.q > 1 ? 0.5 : 0.36; this.kR = k; this.rt = new T.WebGLRenderTarget(Math.round(W * k), Math.round(H * k), { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); this.uR.uReflet.value = this.rt.texture; }
  reflet() {
    const c = this.cam, v = this.vc; c.updateMatrixWorld(); const e = c.matrixWorld.elements, p = new T.Vector3(e[12], -e[13], e[14]), d = new T.Vector3(-e[8], e[9], -e[10]), u = new T.Vector3(e[4], -e[5], e[6]).negate(); v.position.copy(p); v.up.copy(u); v.lookAt(p.clone().add(d)); v.projectionMatrix.copy(c.projectionMatrix); v.projectionMatrixInverse.copy(c.projectionMatrixInverse); v.updateMatrixWorld();
    this.uR.uProjReflet.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    const a = U.uEchelle.value, b = U.uMini.value; U.uEchelle.value = a * this.kR; U.uMini.value = Math.max(1, b * 0.7); U.uMiroir.value = 1; this.r.setRenderTarget(this.rt); this.r.clear(); this.r.render(this.scene, v); U.uEchelle.value = a; U.uMini.value = b; U.uMiroir.value = 0;
  }
  rendre(t, dt) {
    U.uT.value = t; const c = this.cam; U.uEchelle.value = this.H / (2 * Math.tan((c.fov * Math.PI) / 360)); U.uMini.value = 1.05 + 0.55 * this.dpr;
    if (this.orage) { this.eclair -= dt; U.uEclair.value = Math.max(0, U.uEclair.value - dt * 3.5); if (this.eclair < 0) { U.uEclair.value = 0.5 + Math.random() * 0.8; this.eclair = Math.random() < 0.4 ? 0.16 : 4 + Math.random() * 9; if (this.eclair > 1) this.surEclair?.(); } }
    this.obj?.userData.maj(t, c.position); this.r.info.reset(); if (c.position.y < 1200) this.reflet(); this.post.rendre(this.scene, c, t);
  }
}
