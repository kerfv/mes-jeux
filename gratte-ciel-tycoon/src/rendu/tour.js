// La tour : pose des étages à la grue, décor, ascenseur, sélection.
import * as THREE from 'three';
import { Forme, matiere, matiereVerre, melange, NEON as N } from './geo.js';
import { creerStyle, contour, angle, rayonMax, echelle } from './style.js';
import { coque, vitres, interieur, placesEnseignes, typeId, H } from './etage.js';
import { toit, segmentMat, fleche, crochet, rails, cabine } from './toits.js';
import { TEINTES } from './interieurs.js';

const amorti = (t) => 1 - (1 - t) ** 3;
const rebond = (t) => 1 - Math.exp(-6.5 * t) * Math.cos(17 * t);

export class Tour {
  constructor(R) {
    this.R = R; this.g = new THREE.Group(); R.scene.add(this.g);
    this.mCoque = matiere(); this.mInter = matiere(); this.mPanne = matiere({ sorte: 'panne', eteint: 0.06, extraF: 'diffuseColor.rgb *= .35;' }); this.mVerre = matiereVerre();
    this.mEns = new THREE.MeshBasicMaterial({ map: null, transparent: true, color: 0xffffff }); this.geoEns = new Map();
    this.etages = []; this.file = []; this.pose = null; this.toitEch = 1; this.ascPos = 0; this.ascBut = 0; this.ascExp = null; this.base = 0.2;
    this.mMat = new THREE.InstancedMesh(segmentMat(), this.mCoque, 118); this.mRail = new THREE.InstancedMesh(rails(), this.mCoque, 104);
    for (const m of [this.mMat, this.mRail]) { m.frustumCulled = false; m.count = 0; m.castShadow = true; this.g.add(m); }
    this.fl = new THREE.Mesh(new THREE.BufferGeometry(), this.mCoque); this.fl.castShadow = true; this.g.add(this.fl);
    this.cable = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1, 0.1).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0x2f3442 })); this.cable.visible = false; this.g.add(this.cable);
    this.croc = new THREE.Mesh(new THREE.BufferGeometry(), this.mCoque); this.croc.visible = false; this.g.add(this.croc);
    this.cab = new THREE.Mesh(cabine(), this.mCoque); this.g.add(this.cab);
    this.toit = new THREE.Mesh(new THREE.BufferGeometry(), this.mCoque); this.toit.castShadow = this.toit.receiveShadow = true; this.g.add(this.toit);
    this.anneau = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false })); this.anneau.visible = false; this.g.add(this.anneau);
    this.sel = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })); this.sel.visible = false; this.g.add(this.sel); this.selI = -1;
    this.hMat = 9; this.flA = 0.6; this.pannes = new Set();
  }
  yDe(i) { return this.base + i * H; }
  get n() { return this.etages.length; }
  get sommet() { return this.yDe(this.n); }

  vider() { for (const e of this.etages) this.jeter(e); this.etages = []; this.file = []; this.pose = null; this.croc.visible = this.cable.visible = this.anneau.visible = false; this.selection(-1); }
  jeter(e) { this.g.remove(e.grp); for (const m of [e.coque, e.verre, e.inter]) if (m) m.geometry.dispose(); }

  charger(graine, ville, etages, textures, deco) {
    this.vider(); const s = (this.style = creerStyle(graine, ville, deco)); this.mEns.map = textures; this.mEns.needsUpdate = true;
    this.rMax = rayonMax(s); const d = this.rMax + 2.6; this.matX = -Math.SQRT1_2 * d; this.matZ = -Math.SQRT1_2 * d; this.L = d + 3.2;
    this.fl.geometry.dispose(); this.fl.geometry = fleche(this.L); this.croc.geometry.dispose(); this.croc.geometry = crochet(4 * 1);
    this.ascR = this.rMax + 0.75; this.ascA = 0.785; const an = this.ascA;
    this.cab.position.set(Math.sin(an) * this.ascR, this.base, Math.cos(an) * this.ascR); this.cab.rotation.y = an;
    etages.forEach((f, i) => this.creer(i, f, etages[i - 1]));
    this.majToit(); this.toitEch = 1; this.hMat = this.hautMat(); this.ascPos = this.ascBut = 0; this.majRails();
  }
  hautMat() { return this.sommet + (this.n ? 13 : 9); }

  creer(i, f, prec) {
    const s = this.style, p = palier(f.n), e = { i, f, p, grp: new THREE.Group(), pulse: 0, rebond: 9, onde: 9 };
    e.lie = prec ? this.R.lien(f.t, prec.t) : false;
    e.coque = new THREE.Mesh(coque(s, i, f, p, e.lie), this.mCoque); e.coque.castShadow = e.coque.receiveShadow = true;
    e.verre = new THREE.Mesh(vitres(s, i, f), this.mVerre); e.verre.renderOrder = 5;
    e.ens = new THREE.Mesh(this.enseigne(i, f), this.mEns);
    e.grp.add(e.coque, e.verre, e.ens); e.grp.position.y = this.yDe(i); e.grp.rotation.y = angle(s, i); this.g.add(e.grp); this.etages[i] = e; return e;
  }
  enseigne(i, f) { // 1 plan de texte par enseigne, posé devant le support
    const g = new THREE.BufferGeometry(), p = [], uv = [], ix = [], [v0, v1] = this.R.ligneEnseigne(f); let k = 0;
    for (const [a, d] of placesEnseignes(this.style, i)) {
      const c = Math.cos(a), s = Math.sin(a), D = d + 0.335; for (const [x, y] of [[-1.82, 2.4], [1.82, 2.4], [1.82, 3.08], [-1.82, 3.08]]) p.push(x * c + s * D, y, -x * s + c * D);
      uv.push(0, v0, 1, v0, 1, v1, 0, v1); ix.push(k, k + 1, k + 2, k, k + 2, k + 3); k += 4;
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
  }
  majDecor(i) { // le niveau a passé un palier : nouveau décor avec un petit « pop »
    const e = this.etages[i]; if (!e) return; const p = palier(e.f.n); if (p === e.p) { e.pulse = Math.max(e.pulse, 0.5); return; }
    e.p = p; e.coque.geometry.dispose(); e.coque.geometry = coque(this.style, i, e.f, p, e.lie); e.lo = null;
    if (e.inter) { e.grp.remove(e.inter); e.inter.geometry.dispose(); e.inter = null; } e.pulse = 1.6;
  }
  majToit() {
    this.toit.geometry.dispose(); if (!this.n) { this.toit.visible = false; return; }
    this.toit.visible = true; this.toit.geometry = toit(this.style, this.n - 1, this.n >= 100); this.toit.position.y = this.sommet; this.toit.rotation.y = angle(this.style, this.n - 1);
  }
  majRails() {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.ascA), u = new THREE.Vector3(1, 1, 1);
    this.mRail.count = this.n; for (let k = 0; k < this.n; k++) this.mRail.setMatrixAt(k, m.compose(new THREE.Vector3(Math.sin(this.ascA) * (this.ascR - 0.95), this.yDe(k), Math.cos(this.ascA) * (this.ascR - 0.95)), q, u)); this.mRail.instanceMatrix.needsUpdate = true;
    this.cab.visible = this.n > 0;
  }
  selection(i) {
    this.selI = i; const e = this.etages[i]; this.sel.visible = !!e; if (!e) return;
    const g = new Forme(), P = contour(this.style, i, 0.5); for (let k = 0; k < P.length; k++) { const p = P[k], q = P[(k + 1) % P.length]; for (const y of [0.05, 3.0]) g.barre([p[0], y, p[1]], [q[0], y, q[1]], 0.12, 0xffffff); }
    this.sel.geometry.dispose(); this.sel.geometry = g.finir(); this.sel.position.y = this.yDe(i); this.sel.rotation.y = angle(this.style, i);
  }
  // --- Pose d'un étage ---------------------------------------------------------------
  poser(i, f, prec, fin) { this.file.push({ i, f, prec, fin }); }
  get enPose() { return !!this.pose; }
  // 0 = trop tôt, 1 = parfait. Le bon moment est juste avant et juste après le contact.
  tenter(fenetre) {
    const p = this.pose; if (!p || p.essai || p.rapide) return null; const q = p.t / p.d; if (q < 0.4) return null;
    p.essai = q >= 1 - fenetre ? 'parfait' : 'rate'; return p.essai;
  }
  debuterPose() {
    const o = this.file.shift(), e = this.creer(o.i, o.f, o.prec), reste = this.file.length;
    this.pose = { ...o, e, t: 0, rapide: reste > 0, d: reste > 2 ? 0.28 : reste > 0 ? 0.5 : this.R.dureePose, sens: Math.random() < 0.5 ? -1 : 1 };
    const g = new Forme(), P = contour(this.style, o.i, 0.55), I = P.map(([x, z]) => [x * 0.955, z * 0.955]);
    for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], c = I[(k + 1) % P.length], d = I[k]; g.quad([a[0], 0, a[1]], [d[0], 0, d[1]], [c[0], 0, c[1]], [b[0], 0, b[1]], 0, 1, 0, 0xffffff); }
    this.anneau.geometry.dispose(); this.anneau.geometry = g.finir(); this.anneau.position.y = this.yDe(o.i) + 0.35; this.anneau.rotation.y = angle(this.style, o.i); this.anneau.visible = !this.pose.rapide;
    e.grp.position.y = this.yDe(o.i) + 13; this.croc.visible = this.cable.visible = true; const k = echelle(this.style, o.i); this.croc.scale.set(k, 1, k); this.R.son?.('grue');
  }
  majPose(dt) {
    const p = this.pose; p.t += dt; const q = Math.min(1, p.t / p.d), i = p.i, y0 = this.yDe(i);
    const c = q < 0.55 ? 1 - 0.55 * amorti(q / 0.55) : 0.45 * (1 - ((q - 0.55) / 0.45) ** 1.8), bal = Math.sin(q * 9) * (1 - q) ** 1.3 * 1.5 * p.sens;
    p.e.grp.position.set(bal, y0 + c * 13, bal * 0.6); p.e.grp.rotation.set(bal * 0.03, angle(this.style, i) + bal * 0.12, -bal * 0.05);
    this.croc.position.copy(p.e.grp.position); this.croc.position.y += H; this.croc.rotation.copy(p.e.grp.rotation);
    this.toitEch = Math.max(0, this.toitEch - dt * 7);
    if (this.anneau.visible) { const f = this.R.fenetre, bon = q >= 1 - f, k = 1 + (1 - q) * 1.5; this.anneau.scale.set(k, 1, k); this.anneau.material.color.set(p.essai === 'rate' ? 0xff5a4a : bon ? 0xffd23f : 0xffffff).multiplyScalar(bon ? 1.6 : 1); this.anneau.material.opacity = Math.min(1, q * 3) * (p.essai === 'rate' ? 0.35 : 0.95); }
    if (q >= 1) {
      const e = p.e; e.grp.position.set(0, y0, 0); e.grp.rotation.set(0, angle(this.style, i), 0); e.rebond = 0; for (let k = 1; k < 9; k++) if (this.etages[i - k]) this.etages[i - k].onde = -k * 0.03;
      this.anneau.visible = this.croc.visible = this.cable.visible = false; this.pose = null; this.toitT = 0; this.majToit(); this.toitEch = 0; this.majRails(); p.fin?.(p);
    }
  }
  // --- Ascenseur musical -------------------------------------------------------------------
  express(surEtage, fin) { this.ascExp = { t: 0, n: this.n, vu: -1, surEtage, fin, d: Math.min(7, 0.9 + this.n * 0.11) }; }

  maj(dt, cam) {
    const R = this.R; if (!this.pose && this.file.length) this.debuterPose(); if (this.pose) this.majPose(dt);
    // Étages : rebond, onde, décor intérieur chargé seulement de près
    let quota = 2; const cy = R.cam.cible.y, camD = R.cam.dist;
    for (const e of this.etages) {
      if (!e) continue; e.rebond += dt; e.onde += dt; e.pulse = Math.max(0, e.pulse - dt * 3.2);
      let sy = 1, sx = 1; if (e.rebond < 1.2) { sy = 0.72 + 0.28 * rebond(e.rebond); sx = 1 + (1 - sy) * 0.45; } if (e.onde > 0 && e.onde < 0.7) sy *= 1 - 0.07 * Math.exp(-5 * e.onde) * Math.cos(16 * e.onde);
      if (e.pulse > 0) { const k = Math.sin(Math.min(1, e.pulse) * Math.PI) * 0.055 * Math.max(1, e.pulse); sx += k; sy += k * 0.5; }
      e.grp.scale.set(sx, sy, sx);
      const d = Math.abs(this.yDe(e.i) - cy), pres = camD < 105 && d < 26 + camD * 0.55 && !(this.pose && this.pose.e !== e && false);
      if (pres && !e.inter && quota > 0) { quota--; e.inter = new THREE.Mesh(interieur(this.style, e.i, e.f, e.p), this.mInter); e.grp.add(e.inter); }
      if (e.inter) { e.inter.visible = pres; e.inter.material = this.pannes.has(e.i) ? this.mPanne : this.mInter; if (d > 130) { e.grp.remove(e.inter); e.inter.geometry.dispose(); e.inter = null; } }
      const lo = Math.hypot(camD, d) > 95; if (lo !== e.lo) { e.lo = lo; const g = e.coque.geometry; g.setDrawRange(0, lo ? g.userData.loin ?? Infinity : Infinity); }
      e.coque.material = this.pannes.has(e.i) ? this.mPanne : this.mCoque; e.ens.visible = camD < 130 && !this.pannes.has(e.i);
    }
    // Toit
    if (!this.pose && this.toitEch < 1) { this.toitT = (this.toitT || 0) + dt; const t = this.toitT - 0.12; if (t > 0) { this.toitEch = t > 0.9 ? 1 : Math.max(0.01, rebond(t * 1.1)); } }
    this.toit.scale.set(Math.min(1, this.toitEch + 0.001), Math.max(0.001, this.toitEch), Math.min(1, this.toitEch + 0.001)); this.toit.visible = this.n > 0 && this.toitEch > 0.02;
    // Grue
    this.hMat += (this.hautMat() - this.hMat) * Math.min(1, dt * 5); const seg = Math.ceil(this.hMat / 3);
    if (seg !== this.seg) { this.seg = seg; const m = new THREE.Matrix4(); this.mMat.count = Math.min(118, seg); for (let k = 0; k < this.mMat.count; k++) this.mMat.setMatrixAt(k, m.makeTranslation(this.matX, this.hMat - (k + 1) * 3, this.matZ)); }
    { const m = new THREE.Matrix4(); for (let k = 0; k < this.mMat.count; k++) this.mMat.setMatrixAt(k, m.makeTranslation(this.matX, this.hMat - (k + 1) * 3, this.matZ)); this.mMat.instanceMatrix.needsUpdate = true; }
    const vers = 0.7854, but = this.pose || this.file.length ? vers : vers + 1.15 + Math.sin(R.temps * 0.13) * 0.55; this.flA += (but - this.flA) * Math.min(1, dt * (this.pose ? 14 : 1.4)); this.fl.position.set(this.matX, this.hMat, this.matZ); this.fl.rotation.y = this.flA;
    if (this.cable.visible) { const y = this.croc.position.y + 4.8; this.cable.position.set(this.croc.position.x * 0.5, y, this.croc.position.z * 0.5); this.cable.scale.y = Math.max(0.1, this.hMat + 0.7 - y); }
    if (this.sel.visible) this.sel.material.opacity = 0.55 + 0.35 * Math.sin(R.temps * 5);
    // Ascenseur
    const A = this.ascExp;
    if (A) {
      A.t += dt; const q = Math.min(1, A.t / A.d), k = Math.floor(q * A.n + 0.02); this.ascPos = Math.min(A.n - 0.8, q * A.n);
      while (A.vu < Math.min(k, A.n) - 1 + (q >= 1 ? 1 : 0) && A.vu < A.n - 1) { A.vu++; const e = this.etages[A.vu]; if (e) e.pulse = 1.1; A.surEtage(A.vu); }
      if (q >= 1) { this.ascExp = null; this.ascBut = this.n - 1; this.ascPause = 2.5; A.fin?.(); }
    } else if (this.n) {
      const d = this.ascBut - this.ascPos, v = 2.4 * dt; if (Math.abs(d) > v) this.ascPos += Math.sign(d) * v; else { this.ascPos = this.ascBut; this.ascPause = (this.ascPause ?? 1) - dt; if (this.ascPause < 0) { const c = Math.round(cy / H); this.ascBut = Math.max(0, Math.min(this.n - 1, c + Math.floor(Math.random() * 9) - 4)); if (Math.abs(this.ascBut - this.ascPos) > 25) this.ascPos = Math.max(0, Math.min(this.n - 1, this.ascBut - 8)); this.ascPause = 1 + Math.random() * 2; } }
    }
    this.cab.position.y = this.yDe(Math.max(0, this.ascPos)) + 0.2;
  }
  // Quel étage est touché ? Le rayon croise le cylindre de la tour.
  viser(ray) {
    const o = ray.origin, d = ray.direction, r = this.rMax ? this.rMax * 0.93 : 6, a = d.x * d.x + d.z * d.z, b = 2 * (o.x * d.x + o.z * d.z), c = o.x * o.x + o.z * o.z - r * r, D = b * b - 4 * a * c; if (D < 0) return null;
    const t = (-b - Math.sqrt(D)) / (2 * a); if (t < 0) return null; const y = o.y + d.y * t, i = Math.floor((y - this.base) / H), p = o.clone().addScaledVector(d, t);
    return { i: i >= 0 && i < this.n ? i : -1, p, tour: y > -1 && y < this.sommet + 8 };
  }
}
export let palier = () => 0; export const definirPalier = (f) => { palier = f; };

// Tour simplifiée (souvenirs des villes précédentes)
export function tourSimple(graine, ville, types, deco) {
  const s = creerStyle(graine, ville, deco), g = new Forme(), n = types.length, k = 0.5;
  for (let i = 0; i < n; i += 2) { const P = contour(s, i).map(([x, z]) => [x * k, z * k]), a = angle(s, i); g.repere(a, 0, 0); const T = TEINTES[typeId(types[i])]; g.prisme(P, i * H * k, H * k * 2 * 0.62, melange(s.verre, 0x33405c, 0.35), 0.62, s.toit, false); g.prisme(P.map(([x, z]) => [x * 1.05, z * 1.05]), (i + 1.24) * H * k, H * k * 2 * 0.38, T[0], 0.3); }
  g.repere(angle(s, n)); g.cyl(0, n * H * k, 0, 1.6, 0.05, 9, 0xffc531, N * 0.8, 6); return g.finir();
}
