// La ville géante : un treillis infini de poutres et de tours habitées. Chaque morceau n'est construit
// qu'une fois puis recopié des centaines de fois ; on ne dessine que ceux qui sont devant la caméra.
import * as THREE from 'three';
import { Bati } from './geo.js';
import { quartier, flanc, facade, conge } from './batiments.js';
import { graine } from '../hasard.js';
import { L, H, B, E, RC } from '../route.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), nx = V(-1, 0, 0), ny = V(0, -1, 0), nz = V(0, 0, -1);
// Repère d'une face : normale (y local) et direction « le long » (z local)
const face = (c, n, z) => { const x = new THREE.Vector3().crossVectors(n, z); return new THREE.Matrix4().makeBasis(x, n, z).setPosition(c); };

export class Treillis {
  constructor(scene, monde, route, matiere, qualite) {
    this.scene = scene; this.objets = []; this.types = {}; this.tab = []; this.qualite = qualite;
    const v = monde.ville, r = graine(monde.graine * 7 + 1), lq = L - B - 2 * RC, ht = H - E - 2 * RC;
    const fab = (f) => { const b = new Bati(); f(b); return b.geometrie(); };
    const incl = (x, y, z, a) => new THREE.Matrix4().makeRotationX(a).setPosition(x, y, z);
    // [près, loin]
    this.fabrique = {
      haut0: [() => fab((b) => quartier(b, graine(monde.graine + 1), v, lq, 1, 2)), () => fab((b) => quartier(b, graine(monde.graine + 1), v, lq, 0, 2))],
      haut1: [() => fab((b) => quartier(b, graine(monde.graine + 2), v, lq, 1, 3)), () => fab((b) => quartier(b, graine(monde.graine + 2), v, lq, 0, 3))],
      flanc: [() => fab((b) => flanc(b, graine(monde.graine + 3), v, L - B))],
      noeud: [() => fab((b) => flanc(b, graine(monde.graine + 4), v, B))],
      tour0: [() => fab((b) => facade(b, graine(monde.graine + 5), v, H - E, 0))],
      tour1: [() => fab((b) => facade(b, graine(monde.graine + 6), v, H - E, 1))],
      conge: [() => fab((b) => conge(b, graine(monde.graine + 8), v, incl))],
    };
    this.matiere = matiere;
    const saute = (cle) => route.sautees.has(cle), perce = (i, j, k, ou) => route.percees.some((p) => p[0] === i && p[1] === j && p[2] === k && p[3] === ou);
    const vide = (i, k) => i === 0 && k >= 1 && k <= 3; // le grand vide où flotte la crête
    const pose = (type, m, n, tall) => { const c = V(0, 0, 0).setFromMatrixPosition(m); this.tab.push({ type, m, n, c, R: tall || 180 }); };
    // Une ville percée de grands trous : on garde l'horizon et les nuages visibles du côté du soleil.
    const m1 = monde.miroir ? -1 : 1, h = (a, b, c, d) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7 + d * 19.3 + monde.graine) * 43758.5; return x - Math.floor(x); };
    const sacre = (i, k) => i === 0 && k <= 1 && k >= -2; // là où l'on roule, tout reste en place
    const dehors = (i, j, k) => { const q = i * m1; return !sacre(i, k) && !(j === 1 && Math.abs(i) <= 1 && k >= 0) && (q <= -3 || (q === -2 && (j >= 0 || h(i, j, k, 1) > 0.5)) || (q === -1 && j === 1 && k < 0) || (q === -1 && k < -2) || (j === 2 && q < 1)); };
    const absT = (i, j, k) => dehors(i, j, k) || (!sacre(i, k) && h(i, j, k, 2) > 0.74), absP = (ax, i, j, k) => { const a = ax === 'x' ? i + 1 : i, b = ax === 'z' ? k + 1 : k; return !(sacre(i, k) && sacre(a, b)) && !(j === 1 && Math.abs(i) <= 1 && Math.abs(a) <= 1 && k >= 0) && (dehors(i, j, k) || dehors(a, j, b) || h(i, j, k, ax === 'x' ? 3 : 4) > 0.8); };
    const sansTour = (i, j, k) => ((j === 0 || j === -1) && vide(i, k)) || absT(i, j, k);
    const I = 4, k0 = -6, k1 = 5, j0 = -2, j1 = qualite > 0 ? 2 : 1;
    for (let j = j0; j <= j1; j++) for (let i = -I; i <= I; i++) for (let k = k0; k <= k1; k++) {
      const x = i * L, y = j * H, z = k * L, bas = y - E, trou = j === 0 && vide(i, k);
      // nœud : le bloc au croisement
      if (!trou && !dehors(i, j, k)) for (const [n, nom] of [[X, 'x+'], [nx, 'x-'], [Z, 'z+'], [nz, 'z-']]) { if (saute(`n,${i},${j},${k},${nom}`)) continue; const lg = n === X || n === nx ? Z.clone() : X.clone(), m = new THREE.Matrix4(); const c = V(x, y - E / 2, z).addScaledVector(n, B / 2); // hauteur le long de x local
        m.makeBasis(Y, n, new THREE.Vector3().crossVectors(Y, n)).setPosition(c); void lg; pose('noeud', m, n, 60); }
      // tour au-dessus du nœud, jusqu'à l'étage suivant
      const pasTour = ((j === 0 || j === -1) && vide(i, k)) || absT(i, j, k);
      if (!pasTour) for (const [n, nom] of [[X, 'x+'], [nx, 'x-'], [Z, 'z+'], [nz, 'z-']]) { if (saute(`t,${i},${j},${k},${nom}`)) continue; if ((perce(i, j, k, 'bas') || perce(i, j, k, 'haut')) && (n === Z || n === nz)) { this.trouees = this.trouees || []; this.trouees.push([i, j, k, nom]); continue; }
        const c = V(x, y + (H - E) / 2, z).addScaledVector(n, B / 2); pose((i * 3 + k * 5 + j) % 2 ? 'tour1' : 'tour0', face(c, n, ny), n, 190); }
      // poutres le long de z (vers k+1) et le long de x (vers i+1)
      for (const ax of ['z', 'x']) {
        if (ax === 'z' ? k === k1 : i === I) continue;
        if (j === 0 && (ax === 'z' ? i === 0 && k >= 0 && k <= 3 : k >= 1 && k <= 3 && (i === 0 || i === -1))) continue;
        const cle = `${ax},${i},${j},${k}`; if (saute(cle + ',tout') || absP(ax, i, j, k)) continue;
        const D = ax === 'z' ? Z : X, S = ax === 'z' ? X : nz, c = V(x, y, z).addScaledVector(D, L / 2);
        const va = (i * 7 + k * 3 + j * 5 + (ax === 'x' ? 1 : 0)) & 1, sens = (i + k) & 1 ? D : D.clone().negate();
        if (!saute(cle + ',haut')) { pose('haut' + va, face(c, Y, sens), Y); if (!pasTour) pose('conge', face(c.clone().addScaledVector(D, -(L - B) / 2 + RC), Y, D), Y, 60); if (!sansTour(ax === 'x' ? i + 1 : i, j, ax === 'z' ? k + 1 : k)) pose('conge', face(c.clone().addScaledVector(D, (L - B) / 2 - RC), Y, D.clone().negate()), Y, 60); }
        const d = c.clone().setY(bas);
        if (!saute(cle + ',bas')) { pose('haut' + (1 - va), face(d, ny, sens), ny); const sansBas = (a, q) => sansTour(a, j - 1, q); if (!sansBas(i, k)) pose('conge', face(d.clone().addScaledVector(D, -(L - B) / 2 + RC), ny, D), ny, 60); if (!sansBas(ax === 'x' ? i + 1 : i, ax === 'z' ? k + 1 : k)) pose('conge', face(d.clone().addScaledVector(D, (L - B) / 2 - RC), ny, D.clone().negate()), ny, 60); }
        for (const s of [S, S.clone().negate()]) { const m = new THREE.Matrix4().makeBasis(Y, s, new THREE.Vector3().crossVectors(Y, s)).setPosition(c.clone().setY(y - E / 2).addScaledVector(s, B / 2)); pose('flanc', m, s); }
      }
    }
    // Un InstancedMesh par type et par niveau de détail
    const nb = {}; for (const t of this.tab) nb[t.type] = (nb[t.type] || 0) + 1;
    this.aFaire = [];
    for (const type in this.fabrique) this.fabrique[type].forEach((f, k) => this.aFaire.push(() => {
      const m = new THREE.InstancedMesh(f(), matiere, k === 0 && this.fabrique[type].length > 1 ? 24 : nb[type] || 1);
      m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, new THREE.Color(1, 1, 1)); m.matrixAutoUpdate = false;
      scene.add(m); this.objets.push(m); (this.types[type] = this.types[type] || [])[k] = m;
    }));
    this.fr = new THREE.Frustum(); this.pm = new THREE.Matrix4(); this.sp = new THREE.Sphere(); this.col = new THREE.Color();
    void r;
  }
  trie(cam, portee) { // choisit ce qui est visible
    this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.fr.setFromProjectionMatrix(this.pm);
    for (const t in this.types) for (const m of this.types[t]) m.count = 0;
    const p = cam.position;
    for (const t of this.tab) {
      const dx = p.x - t.c.x, dy = p.y - t.c.y, dz = p.z - t.c.z, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > portee * portee) continue;
      const cote = dx * t.n.x + dy * t.n.y + dz * t.n.z, relief = t.type.startsWith('haut') ? -48 : t.type === 'conge' ? -55 : -7;
      if (cote < relief) continue; // vu de dos
      this.sp.center.copy(t.c); this.sp.radius = t.R; if (!this.fr.intersectsSphere(this.sp)) continue;
      const lod = this.types[t.type]; if (!lod) continue;
      const pres = d2 < (this.qualite > 0 ? 330 * 330 : 200 * 200), m = lod.length > 1 && (!pres || lod[0].count >= 24) ? lod[1] : lod[0];
      if (t.type === 'conge' && d2 > 1500 * 1500) continue;
      const i = m.count++; m.setMatrixAt(i, t.m);
      const h = ((t.c.x * 0.013 + t.c.y * 0.021 + t.c.z * 0.017) % 1 + 1) % 1, g = 0.88 + h * 0.24; m.setColorAt(i, this.col.setRGB(g * (1 + (h - 0.5) * 0.12), g, g * (1 - (h - 0.5) * 0.12)));
    }
    for (const t in this.types) for (const m of this.types[t]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.visible = m.count > 0; }
  }
  jette() { for (const m of this.objets) { this.scene.remove(m); m.geometry.dispose(); m.dispose(); } }
}
