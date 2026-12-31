// Arbres, herbes, fleurs et rochers. Chaque plante est un petit modèle recopié partout avec sa taille et sa teinte.
import * as THREE from 'three';
import { graine, mix, doux, bruit, choix } from '../hasard.js';
import { brancheSapin, bouquet, palme, herbes } from './textures.js';
import { matiereFeuille, simple } from './matieres.js';
import { lin, fusion, membre } from './geo.js';

// Assemble des cartes (rectangles texturés) avec des normales « en boule » pour une lumière douce.
class Cartes {
  constructor() { this.p = []; this.n = []; this.t = []; this.c = []; }
  carte(o, dir, cote, long, larg, chute, seg, n0, n1, c0, c1, u = [0, 1]) { // o = départ, dir = sens de la branche, cote = largeur
    let a = o.clone(), d = dir.clone().normalize(); const q = cote.clone().normalize().multiplyScalar(larg / 2);
    for (let i = 0; i < seg; i++) {
      const b = a.clone().addScaledVector(d, long / seg), v0 = i / seg, v1 = (i + 1) / seg, na = n0.clone().lerp(n1, v0).normalize(), nb = n0.clone().lerp(n1, v1).normalize();
      const P = [a.clone().sub(q), a.clone().add(q), b.clone().add(q), b.clone().sub(q)], N = [na, na, nb, nb], U = [[u[0], v0], [u[1], v0], [u[1], v1], [u[0], v1]], C = [v0, v0, v1, v1];
      for (const k of [0, 1, 2, 0, 2, 3]) { this.p.push(P[k].x, P[k].y, P[k].z); this.n.push(N[k].x, N[k].y, N[k].z); this.t.push(...U[k]); for (let e = 0; e < 3; e++) this.c.push(mix(c0[e], c1[e], C[k])); }
      a = b; d.y -= chute / seg; d.normalize();
    }
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.computeBoundingSphere(); return g; }
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const ecorce = (a, b, c = 5, couls = ['#4b382a', '#8a6a4c']) => { const g = new THREE.CylinderGeometry(b, a, 1, c, 1, true); g.translate(0, 0.5, 0); const A = lin(couls[0]), B = lin(couls[1]); return [g, (x, y, z) => { const t = (Math.atan2(z, x) + 3.14) / 6.28; return [mix(A[0], B[0], t), mix(A[1], B[1], t), mix(A[2], B[2], t)]; }]; };

// Les arbres font 1 mètre de haut ; on les agrandit au moment de les planter.
function sapin(r, fin) {
  const k = new Cartes(), et = fin ? 19 : 11, nb = fin ? 6 : 5, maigre = 0.85 + r() * 0.35;
  for (let i = 0; i < et; i++) {
    const t = Math.pow((i + r() * 0.5) / et, 0.92), y = 0.13 + t * 0.83, lg = (0.2 * Math.pow(1 - t, 0.78) + 0.018) * maigre, dec = r() * 6.28;
    for (let j = 0; j < nb; j++) {
      if (r() < 0.12) continue; const a = dec + (j / nb) * 6.28 + (r() - 0.5) * 0.8, pente = mix(-0.12, 0.55, t) + (r() - 0.5) * 0.3, d = V(Math.cos(a), pente, Math.sin(a)), c = V(-Math.sin(a), (r() - 0.5) * 0.5, Math.cos(a)), n0 = V(d.x * 0.4, 0.8, d.z * 0.4), n1 = V(d.x * 0.9, 0.6, d.z * 0.9), s = 0.26 + 0.2 * r(), f = 0.72 + 0.55 * r();
      const l = lg * (0.55 + Math.pow(r(), 0.7) * 0.75), o = V(d.x * 0.006, y + (r() - 0.5) * 0.02, d.z * 0.006), ch = 0.5 + r() * 0.5;
      k.carte(o, d, c, l, l * 0.8, ch, fin ? 3 : 2, n0, n1, [s, s, s], [f, f * 1.02, f * 0.86]);
      if (fin) k.carte(o, d, V(c.x * 0.5, 0.85, c.z * 0.5), l * 0.94, l * 0.5, ch, 2, n0, n1, [s * 0.7, s * 0.7, s * 0.7], [f * 0.8, f * 0.82, f * 0.7]);
    }
  }
  for (let i = 0; i < 3; i++) k.carte(V(0, 0.9 + i * 0.02, 0), V(Math.cos(i * 2.1) * 0.3, 1, Math.sin(i * 2.1) * 0.3), V(Math.sin(i * 2.1), 0, -Math.cos(i * 2.1)), 0.075, 0.035, 0, 1, V(0, 1, 0), V(0, 1, 0), [0.7, 0.7, 0.7], [1, 1, 0.9]);
  // branches mortes au pied du tronc
  const mort = Array.from({ length: fin ? 7 : 0 }, () => { const a = r() * 6.28, y = 0.05 + r() * 0.14; return membre([0, y, 0], [Math.cos(a) * 0.05, y - 0.006, Math.sin(a) * 0.05], 0.0016, 0.0006, '#6b5846', 4); });
  return { feuilles: k.geo(), tronc: fusion([[...ecorce(0.0125, 0.002, 6)], ...mort]) };
}
function boule(r, fin, masses, tronc) { // masses : [x, y, z, rayon, écrasement]
  const k = new Cartes(), nb = fin ? 34 : 14;
  for (const [x, y, z, R, e = 0.8] of masses) for (let i = 0; i < nb; i++) {
    const w = r() * 6.28, u = r() * 1.75 - 0.75, q = Math.sqrt(Math.max(0, 1 - u * u)), n = V(Math.cos(w) * q, u, Math.sin(w) * q), l = R * (fin ? 0.95 : 1.35) * (0.8 + r() * 0.4);
    const a = V(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), c = V(0, 0, 0).crossVectors(n, a).normalize(), d = V(0, 0, 0).crossVectors(c, n).normalize().addScaledVector(n, 0.25), o = V(x + n.x * R * 0.72, y + n.y * R * e * 0.72, z + n.z * R * 0.72).addScaledVector(d, -l / 2), s = 0.42 + 0.62 * (0.5 + 0.5 * u) + r() * 0.12;
    k.carte(o, d, c, l, l, 0.1, 1, n.clone().add(V(0, 0.35, 0)), n.clone().add(V(0, 0.35, 0)), [s, s, s], [s, s, s]);
  }
  return { feuilles: k.geo(), tronc: fusion(tronc) };
}
const branches = (r, couls, masses, ep = 0.026) => [[...ecorce(ep, ep * 0.5, 6, couls), new THREE.Matrix4().makeScale(1, 0.55, 1)], ...masses.slice(0, 5).map(([x, y, z]) => membre([0, 0.26 + r() * 0.12, 0], [x * 0.8, y * 0.94, z * 0.8], ep * 0.5, ep * 0.18, couls[1], 5))];
const tasV = (r, n, h0, h1, larg, R) => Array.from({ length: n }, (_, i) => { const a = i * 2.4 + r(), q = larg * (0.35 + r() * 0.65); return [Math.cos(a) * q, mix(h0, h1, r()), Math.sin(a) * q, R * (0.75 + r() * 0.5), 0.75]; });

const MODELES = {
  sapin: { t: (p) => brancheSapin(p.sapin ? p.sapin[0] : p.feuille[0], p.sapin ? p.sapin[1] : p.feuille[1]), f: sapin, h: [11, 24], dense: 1.25, n: 2 },
  sapinneige: { t: (p) => brancheSapin(p.feuille[0], p.feuille[1], true), f: sapin, h: [9, 19], dense: 1, n: 2 },
  rond: { t: (p) => bouquet(p.feuille[0], p.feuille[1]), f: (r, fin) => { const m = tasV(r, 8, 0.5, 0.84, 0.26, 0.19); return boule(r, fin, m, branches(r, ['#4b382a', '#8a7456'], m)); }, h: [7, 13], dense: 0.7, n: 2 },
  erable: { t: (p) => bouquet(p.feuille[0], p.feuille[1]), f: (r, fin) => { const m = tasV(r, 9, 0.45, 0.88, 0.25, 0.19); return boule(r, fin, m, branches(r, ['#3f3029', '#7f6a56'], m)); }, h: [9, 17], dense: 0.85, n: 3, teintes: [[1, 1, 1], [1.05, 0.72, 0.6], [1.1, 1.15, 0.8]] },
  cerisier: { t: (p) => bouquet(p.feuille[0], p.feuille[1]), f: (r, fin) => { const m = tasV(r, 9, 0.52, 0.82, 0.38, 0.2); return boule(r, fin, m, branches(r, ['#3a2a28', '#6f5650'], m, 0.032)); }, h: [6, 11], dense: 0.7, n: 2 },
  olivier: { t: (p) => bouquet(p.feuille[0], p.feuille[1], 2), f: (r, fin) => { const m = tasV(r, 7, 0.5, 0.8, 0.34, 0.2); return boule(r, fin, m, branches(r, ['#5a4a3a', '#a08c70'], m, 0.05)); }, h: [4, 7.5], dense: 0.55, n: 2 },
  cypres: { t: () => bouquet('#2f4a2c', '#5f7a3c', 2), f: (r, fin) => boule(r, fin, [0.14, 0.26, 0.38, 0.5, 0.62, 0.73, 0.83, 0.92].map((y, i) => [0, y, 0, 0.075 * (1 - Math.pow(i / 8.4, 2.4)) + 0.012, 1.4]), [[...ecorce(0.014, 0.004)]]), h: [9, 17], dense: 0.55, n: 1 },
  bambou: { t: () => bouquet('#5a7f34', '#a9c85a', 2), f: (r, fin) => { const tr = [], m = []; for (let i = 0; i < 7; i++) { const x = (r() - 0.5) * 0.24, z = (r() - 0.5) * 0.24, a = r() * 6, h = 0.75 + r() * 0.25; tr.push(membre([x, 0, z], [x + Math.cos(a) * 0.07, h, z + Math.sin(a) * 0.07], 0.007, 0.004, '#8fae4c', 5)); m.push([x + Math.cos(a) * 0.07, h * 0.94, z + Math.sin(a) * 0.07, 0.1, 0.9], [x, h * 0.7, z, 0.085, 0.9]); } return boule(r, fin, m, tr); }, h: [8, 13], dense: 0.6, n: 2 },
  palmier: { t: () => palme('#3f5a2c', '#8f9448'), f: (r) => { const k = new Cartes(), o = V(0.05, 0.9, 0); for (let i = 0; i < 17; i++) { const a = i * 2.4, e = i < 7 ? 0.75 : 0.15, d = V(Math.cos(a), e, Math.sin(a)), c = V(-Math.sin(a), 0, Math.cos(a)), n = V(d.x * 0.5, 0.9, d.z * 0.5); k.carte(o, d, c, 0.36 + r() * 0.08, 0.13, 1.7, 4, n, n, [0.6, 0.6, 0.6], [0.95, 0.95, 0.85]); } return { feuilles: k.geo(), tronc: fusion([membre([0, 0, 0], [0.03, 0.45, 0], 0.024, 0.017, '#8a6a48', 7), membre([0.03, 0.45, 0], [0.05, 0.9, 0], 0.017, 0.015, '#9a7a56', 7), membre([0.05, 0.87, 0], [0.05, 0.91, 0], 0.03, 0.02, '#6f5636', 7)]) }; }, h: [8, 14], dense: 0.5, n: 2 },
  cactus: { f: () => ({ tronc: fusion([membre([0, 0, 0], [0, 0.95, 0], 0.075, 0.065, '#6d8a4a', 9), membre([0, 0.4, 0], [0.22, 0.45, 0], 0.045, 0.045, '#6d8a4a', 8), membre([0.22, 0.45, 0], [0.23, 0.75, 0], 0.045, 0.04, '#7d9a54', 8), membre([0, 0.55, 0], [-0.19, 0.6, 0], 0.04, 0.04, '#6d8a4a', 8), membre([-0.19, 0.6, 0], [-0.2, 0.86, 0], 0.04, 0.035, '#7d9a54', 8)]) }), h: [2.6, 5], dense: 0.4, n: 1 },
  cristal: { f: (r) => ({ tronc: fusion(Array.from({ length: 6 }, (_, i) => { const g = new THREE.ConeGeometry(0.07 + r() * 0.05, 0.5 + r() * 0.5, 5); g.translate(0, 0.25, 0); return [g, ['#7fe0e0', '#a78fff', '#6fb8ff'][i % 3], new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler((r() - 0.5) * 1.2, r() * 6, (r() - 0.5) * 1.2))]; })) }), h: [1.6, 4], dense: 0.35, n: 2, brille: 0.55 },
  cloche: { t: (p) => bouquet(p.feuille[0], p.feuille[1]), f: (r, fin) => { const m = tasV(r, 5, 0.42, 0.66, 0.16, 0.16); const o = boule(r, fin, m, [...branches(r, ['#5a4636', '#8a7456'], m, 0.024), [new THREE.CylinderGeometry(0.4, 0.46, 0.09, 18).translate(0, 0.045, 0), '#dfe3ee'], [new THREE.TorusGeometry(0.4, 0.018, 6, 24).rotateX(1.5708).translate(0, 0.1, 0), '#ff9a62']]); o.verre = new THREE.SphereGeometry(0.42, 18, 12, 0, 6.2832, 0, 1.9).translate(0, 0.24, 0); return o; }, h: [5, 9], dense: 0.4, n: 1 },
};

export function planter(scene, monde, route, qualite, jeter) {
  const r = graine(monde.graine * 3 + 5), P = monde.plantes, LC = route.LC, R = { p: [0, 0, 0], t: [0, 0, 0], u: [0, 0, 0], d: [0, 0, 0] };
  const abris = [0.46, 0.7].map((u) => u * LC), especes = Object.keys(P.arbres), poids = especes.map((e) => P.arbres[e]), total = poids.reduce((a, b) => a + b, 0);
  const lots = {}; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), qy = new THREE.Quaternion(), e = new THREE.Euler();
  const place = (s, x, h, w, l, incl = 0) => { // matrice d'un objet planté sur le ruban, toujours vertical
    route.repere(s, R); const y = route.sol(s, x); e.set((r() - 0.5) * incl, r() * 6.28, (r() - 0.5) * incl); q.setFromEuler(e); void qy;
    return new THREE.Matrix4().compose(V(R.p[0] + R.d[0] * x + R.u[0] * y, R.p[1] + R.d[1] * x + R.u[1] * y - 0.06, R.p[2] + R.d[2] * x + R.u[2] * y), q, V(w, h, l));
  };
  const range = (cle, s, m, c) => { const k = `${cle}|${Math.floor(s / 70)}`; (lots[k] = lots[k] || []).push([m, c]); };

  // ---------- Arbres ----------
  const plantes = [];
  for (let s = -26; s < LC - 16; s += 1.15) for (let essai = 0; essai < 3; essai++) {
    const cote = r() > 0.5 ? 1 : -1, x = cote * mix(3.4, 46, Math.pow(r(), 1.25)), c = route.centre(s), ecart = Math.abs(x - c), f = route.foret(s) * (0.35 + 1.1 * bruit(s / 24, x / 13 + 40));
    let t = r() * total, i = 0; while (t > poids[i]) t -= poids[i++];
    const esp = especes[i], mo = MODELES[esp];
    if (r() > f * 0.62 * mo.dense || ecart < 3.6 + r() * 1.6 || (s < 10 && ecart < 7) || abris.some((a) => Math.abs(a - s) < 15 && ecart < 24)) continue;
    const h = mix(mo.h[0], mo.h[1], Math.pow(r(), 1.3)) * (r() > 0.8 ? 0.4 : 1), esp2 = h * 0.16 + 1; if (plantes.some((p) => Math.abs(p[0] - s) < 9 && Math.hypot(p[0] - s, p[1] - x) < (p[2] + esp2) * 0.75)) continue;
    plantes.push([s, x, esp2]); const l = h * (0.85 + r() * 0.35), v = (r() * mo.n) | 0, te = mo.teintes ? choix(r, mo.teintes) : [1, 1, 1], b = 0.82 + r() * 0.36;
    range(`${esp}|${v}|${ecart < 24 ? 1 : 0}`, s, place(s, x, h, l, l, 0.07), [te[0] * b * (0.95 + r() * 0.1), te[1] * b, te[2] * b]);
  }
  const cache = {};
  const instance = (geo, mat, lot, ombre) => { const m = new THREE.InstancedMesh(geo, mat, lot.length); lot.forEach(([M, c], i) => { m.setMatrixAt(i, M); m.setColorAt(i, new THREE.Color(...c)); }); m.castShadow = !!ombre; m.receiveShadow = true; m.computeBoundingSphere(); m.matrixAutoUpdate = false; scene.add(m); jeter.push(m); return m; };
  const mBois = simple(), mVerre = new THREE.MeshLambertMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.16, depthWrite: false });
  jeter.push(mBois, mVerre);
  for (const k in lots) {
    const [esp, v, fin] = k.split('|'), mo = MODELES[esp], id = esp + v + fin;
    if (!cache[id]) { cache[id] = mo.f(graine(v * 31 + 7), fin === '1' && qualite > 0); if (mo.t && !cache[esp]) { cache[esp] = matiereFeuille(mo.t(P), { vent: 0.012 }); jeter.push(cache[esp].map, cache[esp]); } if (mo.brille && !cache[esp]) { cache[esp + 'b'] = simple({ emissive: '#6f9fff', emissiveIntensity: mo.brille }); } for (const g in cache[id]) jeter.push(cache[id][g]); }
    const c = cache[id]; if (c.feuilles) instance(c.feuilles, cache[esp], lots[k], true);
    instance(c.tronc, cache[esp + 'b'] || mBois, c.feuilles ? lots[k].map(([m]) => [m, [1, 1, 1]]) : lots[k], true); if (c.verre) instance(c.verre, mVerre, lots[k].map(([m]) => [m, [1, 1, 1]]), false);
    delete lots[k];
  }

  // ---------- Herbes et fleurs ----------
  const tex = herbes(), mat = matiereFeuille(tex, { vent: 0.09, herbe: true }); mat.alphaTest = 0.35; jeter.push(tex, mat);
  const touffe = (u0, u1, pans, larg) => { const k = new Cartes(); for (let i = 0; i < pans; i++) { const a = (i / pans) * 3.14 + 0.3, c = V(Math.cos(a), 0, Math.sin(a)); const n = V(0, 1, 0); const o = V(0, 0, 0); // v = 1 au sol
    const p0 = o.clone().addScaledVector(c, -larg / 2), p1 = o.clone().addScaledVector(c, larg / 2), h = V(0, 1, 0), Pn = [p0, p1, p1.clone().add(h), p0.clone().add(h)], U = [[u0, 1], [u1, 1], [u1, 0.01], [u0, 0.01]], C = [0.5, 0.5, 1.15, 1.15]; for (const j of [0, 1, 2, 0, 2, 3]) { k.p.push(Pn[j].x, Pn[j].y, Pn[j].z); k.n.push(n.x, n.y, n.z); k.t.push(...U[j]); k.c.push(C[j], C[j], C[j]); } } const g = k.geo(); jeter.push(g); return g; };
  const G = { herbe: touffe(0.012, 0.32, 3, 1.25), epi: touffe(0.345, 0.655, 2, 1.1), point: touffe(0.68, 0.99, 2, 1.1) }, A = lin(P.touffe[0]), Bb = lin(P.touffe[1]);
  const dens = (P.touffes === undefined ? 1 : P.touffes) * (qualite > 1 ? 34 : qualite > 0 ? 26 : 11);
  for (let s = 0; s < LC - 8; s += 0.5) {
    const c = route.centre(s), f = route.foret(s);
    for (let i = 0; i < dens * 0.5; i++) { if (r() < f * 0.35) continue; const x = c + (r() > 0.5 ? 1 : -1) * mix(1.15, 23, Math.pow(r(), 2)), d = Math.abs(x - c); if (bruit(s / 5, x / 5) < 0.36) continue; const h = (0.15 + Math.pow(r(), 2) * 0.5) * (d < 3 ? 0.65 : 1), t = r() * 0.6 + bruit(s / 9, x / 9) * 0.5, k = 0.9 + r() * 0.3; range('herbe', s, place(s, x, h, h * 1.5, h * 1.5, 0.3), [mix(A[0], Bb[0], t) * k, mix(A[1], Bb[1], t) * k, mix(A[2], Bb[2], t) * k]); }
    for (const [col, forme, nb] of P.fleurs) { const m = bruit(s / 11 + 60, col.charCodeAt(2) * 1.7 + col.charCodeAt(4)), n = nb * 0.55 * doux(0.5, 0.75, m) * (1 - f * 0.7); if (r() < n * 1.6) { const cx = c + (r() > 0.5 ? 1 : -1) * mix(3, 18, r()); const C = lin(col), k = forme === 'epi' ? 5 : 4; for (let j = 0; j < k; j++) { const h = forme === 'epi' ? 0.7 + r() * 0.65 : 0.3 + r() * 0.2, x = cx + (r() - 0.5) * 2.6, z = s + (r() - 0.5) * 2.6; if (Math.abs(x - route.centre(z)) < 2) continue; const b = 0.8 + r() * 0.45; range(forme, z, place(Math.max(0, z), x, h, h * (forme === 'epi' ? 0.8 : 1.3), h * (forme === 'epi' ? 0.8 : 1.3), 0.25), [C[0] * b, C[1] * b, C[2] * b]); } } }
  }
  const lotsH = []; for (const k in lots) { const [f] = k.split('|'); const m = instance(G[f], mat, lots[k], false); lotsH.push(m); delete lots[k]; }

  // ---------- Rochers, troncs couchés, souches ----------
  const roc = (g0) => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, rr = graine(g0), memo = {}; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(2)).join(); const f = memo[k] || (memo[k] = 0.72 + rr() * 0.42); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 0.72, p.getZ(i) * f); } g.computeVertexNormals(); const c = lin(monde.terre.roche), h = lin(monde.terre.herbe[0]); return fusion([[g, (x, y) => { const t = y > 0.42 ? 0.5 : 0, k = 0.55 + y * 0.6; return [mix(c[0], h[0], t) * k + 0.05, mix(c[1], h[1], t) * k + 0.05, mix(c[2], h[2], t) * k + 0.05]; }]]); };
  const gr = [roc(1), roc(2)]; jeter.push(...gr);
  for (let s = 0; s < LC - 10; s += 2.2) { if (r() > 0.42) continue; const c = route.centre(s), x = c + (r() > 0.5 ? 1 : -1) * mix(3.2, 34, Math.pow(r(), 1.3)), t = 0.18 + Math.pow(r(), 3) * 1.7, k = 0.8 + r() * 0.4; if (Math.abs(x - c) < 2.2 + t) continue; range('roc' + (r() > 0.5 ? 1 : 0), s, place(s, x, t, t * (0.9 + r() * 0.6), t, 0.5), [k, k, k]); }
  for (const k in lots) instance(gr[+k[3]], mBois, lots[k], true);
  return { lotsH };
}
