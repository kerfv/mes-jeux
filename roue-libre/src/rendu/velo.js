// Le petit vélo vu par celui qui le conduit : guidon, mains, câbles, sonnette, compteur et roue avant.
import * as THREE from 'three';
import { fusion, membre, mat4, lin } from './geo.js';
import { textureTexte } from './textures.js';

const V = (a) => new THREE.Vector3(...a);
const tube = (pts, r, col, n = 24, c = 8) => [new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V)), n, r, c), col];
const cyl = (r0, r1, l, col, m, n = 16) => [new THREE.CylinderGeometry(r1, r0, l, n), col, m];
export class Velo {
  constructor(scene, modele) { this.scene = scene; this.g = new THREE.Group(); this.tourne = new THREE.Group(); this.g.add(this.tourne); scene.add(this.g); this.kmh = -1; this.ding = 0; this.dirRoue = 0; this.habille(modele); }
  habille(v) {
    this.modele = v; for (const g of [this.tourne]) for (const c of [...g.children]) { g.remove(c); c.traverse((o) => o.geometry?.dispose()); }
    const mat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 28, specular: 0x2a2a2a }), metal = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0x9a9a9a }), chair = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 12, specular: 0x1c1410 });
    const pose = (l, m, p = this.tourne) => { const o = new THREE.Mesh(fusion(l), m); p.add(o); return o; }, G = v.guidon, noir = '#141416', gris = '#3a3c42', acier = '#a9adb4';
    // cintre, potence, commandes
    pose([tube([[-0.385, 0.004, 0.045], [-0.3, 0.004, 0.03], [-0.2, 0.002, 0.012], [-0.1, -0.012, 0], [0, -0.016, 0], [0.1, -0.012, 0], [0.2, 0.002, 0.012], [0.3, 0.004, 0.03], [0.385, 0.004, 0.045]], 0.0125, G, 60, 12), cyl(0.0165, 0.0165, 0.07, G, mat4(0, -0.016, 0, 0, 0, Math.PI / 2))], metal);
    pose([[new THREE.BoxGeometry(0.05, 0.046, 0.046), noir, mat4(0, -0.016, -0.004)], [new THREE.BoxGeometry(0.042, 0.034, 0.07), noir, mat4(0, -0.024, 0.048, 0.1)], cyl(0.024, 0.024, 0.044, noir, mat4(0, -0.03, 0.078)), cyl(0.0225, 0.0225, 0.007, gris, mat4(0, -0.005, 0.078)), cyl(0.007, 0.007, 0.01, acier, mat4(0, -0.003, 0.078), 6), ...[-1, 1].flatMap((s) => [-1, 1].map((q) => cyl(0.004, 0.004, 0.006, acier, mat4(s * 0.018, -0.016 + q * 0.016, -0.029, Math.PI / 2), 6)))], metal);
    for (const s of [-1, 1]) {
      const rot = mat4(s * 0.325, 0.004, 0.0345, 0, s * -0.17, Math.PI / 2), gr = [cyl(0.0172, 0.0172, 0.118, v.poignee, rot, 14)]; for (let i = 0; i < 9; i++) gr.push([new THREE.TorusGeometry(0.0174, 0.0016, 5, 14), v.poignee, mat4(s * (0.278 + i * 0.012), 0.004, 0.0268 + i * 0.002, 0, Math.PI / 2 - s * 0.17)]); for (const x of [0.262, 0.386]) gr.push(cyl(0.0205, 0.0205, 0.011, gris, mat4(s * x, 0.004, 0.0238 + (x - 0.262) * 0.17, 0, s * -0.17, Math.PI / 2), 14)); pose(gr, mat);
      pose([cyl(0.019, 0.019, 0.02, noir, mat4(s * 0.232, 0.004, 0.018, 0, s * -0.17, Math.PI / 2)), membre([s * 0.236, 0.006, -0.002], [s * 0.18, 0.012, -0.03], 0.0125, 0.0105, noir, 8), membre([s * 0.236, 0.004, 0.012], [s * 0.226, 0.006, -0.02], 0.011, 0.011, noir, 7), membre([s * 0.226, 0.008, -0.026], [s * 0.268, 0.006, -0.052], 0.006, 0.0055, acier, 7), membre([s * 0.268, 0.006, -0.052], [s * 0.356, 0.001, -0.04], 0.0055, 0.0045, acier, 7), membre([s * 0.196, -0.002, 0.012], [s * 0.176, -0.006, 0.05], 0.009, 0.007, gris, 7)], metal);
      pose([tube([[s * 0.18, 0.012, -0.03], [s * 0.135, 0.05, -0.075], [s * 0.075, 0.058, -0.13], [s * 0.022, -0.005, -0.15], [s * 0.012, -0.12, -0.11]], 0.0034, noir, 30, 6), tube([[s * 0.196, 0.0, -0.005], [s * 0.15, 0.022, -0.06], [s * 0.1, 0.012, -0.11], [s * 0.05, -0.04, -0.12], [s * 0.03, -0.14, -0.06]], 0.003, '#26262a', 26, 6)], mat);
    }
    // Mains et avant-bras
    const peau = lin('#c98d66'), clair = lin('#dba47e'), ongle = '#eec3a4', manche = v.cadre;
    for (const s of [-1, 1]) {
      const l = [], X = (x) => s * x; const o = (x, y, z, a, b, c, col = peau, rx = 0, ry = 0, rz = 0) => l.push([new THREE.SphereGeometry(1, 14, 10), col, mat4(X(x), y, z, rx, ry * s, rz * s, a, b, c)]);
      o(0.322, 0.03, 0.05, 0.047, 0.019, 0.036, peau, 0.5); o(0.322, 0.022, 0.07, 0.04, 0.021, 0.03, peau, 0.5); o(0.3, 0.018, 0.056, 0.024, 0.018, 0.034, peau, 0.4); // dos de la main
      for (let i = 0; i < 4; i++) { const x = 0.288 + i * 0.0215, z0 = 0.024 + i * 0.0035, r = 0.0104 - (i === 3 ? 0.0014 : 0); const K = [X(x), 0.0295 - i * 0.0015, z0 + 0.008]; o(x, 0.0315 - i * 0.0015, z0 + 0.007, 0.0112, 0.0098, 0.0118, clair);
        if (i === 0) { l.push(membre(K, [X(x - 0.004), 0.022, z0 - 0.03], r, r * 0.92, peau, 9), membre([X(x - 0.004), 0.022, z0 - 0.03], [X(x - 0.007), 0.011, -0.05], r * 0.92, r * 0.86, clair, 9), membre([X(x - 0.007), 0.011, -0.05], [X(x - 0.008), -0.006, -0.051], r * 0.86, r * 0.72, peau, 9)); }
        else l.push(membre(K, [X(x), 0.017, z0 - 0.021], r, r * 0.95, peau, 9), membre([X(x), 0.017, z0 - 0.021], [X(x), -0.013, z0 - 0.0215], r * 0.95, r * 0.9, clair, 9), membre([X(x), -0.013, z0 - 0.0215], [X(x), -0.024, z0 - 0.002], r * 0.9, r * 0.8, peau, 9)); }
      l.push(membre([X(0.288), 0.016, 0.052], [X(0.264), 0.004, 0.046], 0.0135, 0.0115, peau, 9), membre([X(0.264), 0.004, 0.046], [X(0.262), -0.013, 0.026], 0.0115, 0.0095, clair, 9)); o(0.2615, -0.004, 0.0405, 0.006, 0.0065, 0.003, ongle);
      l.push(membre([X(0.327), 0.022, 0.082], [X(0.342), 0.004, 0.15], 0.0245, 0.0265, peau, 14), membre([X(0.342), 0.004, 0.15], [X(0.385), -0.07, 0.32], 0.0265, 0.038, peau, 14)); pose(l, chair);
      pose([membre([X(0.375), -0.052, 0.28], [X(0.44), -0.17, 0.52], 0.042, 0.055, manche, 14), [new THREE.TorusGeometry(0.0415, 0.0055, 8, 20), '#efe9dc', new THREE.Matrix4().compose(V([X(0.374), -0.05, 0.276]), new THREE.Quaternion().setFromUnitVectors(V([0, 0, 1]), V([X(0.065), -0.118, 0.24]).normalize()), V([1, 1, 1]))], ...(s < 0 ? [cyl(0.0262, 0.0262, 0.016, '#26262a', new THREE.Matrix4().compose(V([X(0.337), 0.01, 0.13]), new THREE.Quaternion().setFromUnitVectors(V([0, 1, 0]), V([X(0.015), -0.018, 0.068]).normalize()), V([1, 1, 1]))), cyl(0.013, 0.013, 0.006, '#d9d4c6', mat4(X(0.337), 0.037, 0.128, 0.2))] : [])], mat);
    }
    // Sonnette à gauche, compteur au milieu
    this.sonnette = pose([[new THREE.SphereGeometry(0.0225, 20, 10, 0, 6.2832, 0, 1.5708), '#e3c274', mat4(0, 0, 0)], cyl(0.024, 0.0235, 0.004, '#c9a04a', mat4(0, 0, 0), 20), cyl(0.0035, 0.0035, 0.004, '#8a6a2a', mat4(0, 0.0235, 0), 8)], new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 140, specular: 0xffffff, emissive: 0x2a1c06 })); this.sonnette.position.set(-0.142, 0.022, 0.004); this.sonnette.rotation.x = 0.25; pose([cyl(0.0165, 0.0165, 0.018, gris, mat4(-0.142, 0.0, 0.004, 0, -0.1, Math.PI / 2)), cyl(0.006, 0.006, 0.014, gris, mat4(-0.142, 0.014, 0.004)), membre([-0.12, 0.018, 0.018], [-0.108, 0.02, 0.026], 0.0035, 0.005, acier, 6)], metal);
    pose([[new THREE.BoxGeometry(0.056, 0.011, 0.04), '#1b1c20', mat4(0, 0.022, 0.016, 0.42)], [new THREE.BoxGeometry(0.02, 0.022, 0.02), '#1b1c20', mat4(0, 0.008, 0.006)]], mat);
    this.ecran = this.ecran || textureTexte(128, 88, (c, w, h) => { c.fillStyle = '#b9c9a4'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d261a'; c.font = '700 60px "Overpass Variable", sans-serif'; c.textAlign = 'center'; c.fillText(Math.max(0, this.kmh), w / 2, 60); c.font = '600 19px "Overpass Variable", sans-serif'; c.fillText('km/h', w / 2, 81); });
    const e = new THREE.Mesh(new THREE.PlaneGeometry(0.047, 0.0325), new THREE.MeshBasicMaterial({ map: this.ecran })); e.rotation.x = -Math.PI / 2 + 0.42; e.position.set(0, 0.0283, 0.0185); this.tourne.add(e);
    // Fourche, tube de direction, roue
    const C = v.cadre; pose([cyl(0.021, 0.023, 0.13, C, mat4(0, -0.12, 0.05, -0.36)), membre([-0.048, -0.2, 0.0], [0.048, -0.2, 0.0], 0.02, 0.02, noir, 10), ...[-1, 1].flatMap((s) => [membre([s * 0.05, -0.19, 0.0], [s * 0.05, -0.42, -0.12], 0.0145, 0.0145, acier, 10), membre([s * 0.05, -0.42, -0.12], [s * 0.05, -0.72, -0.27], 0.02, 0.018, noir, 10)])], metal);
    this.cadre = this.cadre || new THREE.Group(); this.g.add(this.cadre); for (const c of [...this.cadre.children]) { this.cadre.remove(c); c.geometry.dispose(); } pose([membre([0, -0.12, 0.06], [0, -0.21, 0.62], 0.021, 0.021, C, 12), membre([0, -0.17, 0.05], [0, -0.7, 0.34], 0.026, 0.026, C, 12)], metal, this.cadre);
    this.roue = new THREE.Group(); this.roue.position.set(0, -0.68, -0.27); this.tourne.add(this.roue); const cr = [], ns = 54, rP = 0.335; for (let i = 0; i < ns; i++) { const a = (i / ns) * 6.283; for (const [x, ha] of i % 2 ? [[-0.012, 0], [0.012, 0]] : [[-0.0245, -0.006], [0.0245, -0.006], [0, 0.001]]) cr.push([new THREE.BoxGeometry(0.011, 0.012, 0.022), v.pneu, new THREE.Matrix4().makeRotationX(-a).multiply(mat4(x, rP + 0.0275 + ha, 0))]); }
    pose([[new THREE.TorusGeometry(rP, 0.029, 12, 56), v.pneu, mat4(0, 0, 0, 0, Math.PI / 2)], ...cr], mat, this.roue); const ray = [[new THREE.TorusGeometry(0.3, 0.012, 8, 48), '#26282d', mat4(0, 0, 0, 0, Math.PI / 2)], cyl(0.02, 0.02, 0.09, acier, mat4(0, 0, 0, 0, 0, Math.PI / 2))]; for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.283, s = i % 2 ? 0.022 : -0.022; ray.push(membre([s, 0, 0], [0, Math.sin(a) * 0.3, Math.cos(a) * 0.3], 0.0012, 0.0012, acier, 4)); } pose(ray, metal, this.roue);
    this.mats = [mat, metal, chair];
  }
  // p = la partie ; bas = décalage vertical de l'écran
  avance(dt, temps, p, portrait, ombre) {
    const k = Math.min(1, dt * 12), but = p.penche; this.dirRoue += (but - this.dirRoue) * k; const v = p.v, tremble = p.air ? 0 : Math.min(1, v / 18) * (p.herbe ? 1 + p.herbe * 2 : p.ville ? 0.55 : 0.8);
    const f = p.figure, tg = f && f.k === 'guidon' ? adoucit(f.t) * 6.2832 : 0; this.tourne.rotation.set(0, -this.dirRoue * 0.2 + tg, 0);
    this.saute = (this.saute || 0) + ((p.air ? 0.035 : -p.secousse * 0.05) - (this.saute || 0)) * Math.min(1, dt * 14);
    const y = portrait ? -0.5 : -0.27, z = portrait ? -0.69 : -0.68; this.g.position.set(-this.dirRoue * 0.02 + Math.sin(temps * 31) * 0.0011 * tremble, y + this.saute + Math.sin(temps * 43 + 1) * 0.0016 * tremble + Math.sin(temps * 5) * 0.0015, z); this.g.rotation.set(portrait ? 0.5 : 0.42, 0, -this.dirRoue * 0.13 + Math.sin(temps * 27) * 0.003 * tremble);
    this.roue.rotation.x -= (v * dt) / 0.36; if (p.etat === 'chute') { const t = Math.min(1, p.tEtat * 2.4); this.g.position.y -= t * 0.35; this.g.rotation.z += t * 0.9; }
    if (p.sonne > 0.45) this.ding = 1; this.ding *= Math.exp(-dt * 7); this.sonnette.rotation.z = Math.sin(temps * 90) * 0.12 * this.ding; this.sonnette.scale.setScalar(1 + this.ding * 0.12);
    const km = Math.round((v * 3.6) / 1); if (Math.abs(km - this.kmh) >= 1 && temps - (this.tE || 0) > 0.12) { this.tE = temps; this.kmh = km; this.ecran.redessine(); } this.ombre = ombre;
  }
}
const adoucit = (t) => t * t * (3 - 2 * t);
