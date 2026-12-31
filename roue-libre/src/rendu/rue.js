// La rue où l'on roule : pavés, maisons, lampadaires. Elle est accrochée au ruban, donc elle monte
// le long des tours et passe au plafond toute seule.
import * as THREE from 'three';
import { graine, choix, mix } from '../hasard.js';
import { Bati, lin, ton } from './geo.js';
import { M } from './textures.js';
import { maison } from './batiments.js';
import { RUE, B, H, E, L } from '../route.js';

export const nouvelEtat = () => ({ p: [0, 0, 0], t: [0, 0, 0], u: [0, 0, 0], d: [0, 0, 0] });
export function creerRue(monde, route, matiere, texteurs) {
  const v = monde.ville, r = graine(monde.graine * 11 + 3), R = nouvelEtat(), lots = [], lumieres = [], m = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
  const base = (s, x = 0, h = 0) => { route.repere(s, R); X.fromArray(R.d); Y.fromArray(R.u); Z.fromArray(R.t).negate(); return m.makeBasis(X, Y, Z).setPosition(R.p[0] + R.d[0] * x + R.u[0] * h, R.p[1] + R.d[1] * x + R.u[1] * h, R.p[2] + R.d[2] * x + R.u[2] * h); };
  const pt = (s, x, h) => { route.repere(s, R); return [0, 1, 2].map((e) => R.p[e] + R.d[e] * x + R.u[e] * h); };
  const p = lin(v.pierre), pave = ton(p, 0.92), fanions = ['#d9483b', '#f0c33c', '#3f8f86', '#f3ede0', '#6a5aa0'].map(lin);
  const lampe = (s, x, h) => { const q = pt(s, x, h); lumieres.push(q); };

  const sol = (b, s0, s1, x0, x1, h, col, lay) => { const n = Math.max(1, Math.round((s1 - s0) / 2.5)); for (let i = 0; i < n; i++) { const a = mix(s0, s1, i / n), c = mix(s0, s1, (i + 1) / n); b.quad(pt(a, x0, h), pt(a, x1, h), pt(c, x1, h), pt(c, x0, h), col, lay, [x0, a, x1, c]); } };
  const bordure = (b, s0, s1, x, sens, h0, h1, col) => { const n = Math.max(1, Math.round((s1 - s0) / 2.5)); for (let i = 0; i < n; i++) { const a = mix(s0, s1, i / n), c = mix(s0, s1, (i + 1) / n); if (sens > 0) b.quad(pt(a, x, h0), pt(c, x, h0), pt(c, x, h1), pt(a, x, h1), col, 0); else b.quad(pt(c, x, h0), pt(a, x, h0), pt(a, x, h1), pt(c, x, h1), col, 0); } };

  const troncon = (q, a, z) => { // un morceau de rue entre a et z
    const b = new Bati(), arc = q.type === 'courbe';
    sol(b, a, z, -RUE, RUE, 0, pave, M.pave);
    for (const c of [-1, 1]) {
      const x0 = c < 0 ? -9.3 : RUE, x1 = c < 0 ? -RUE : 9.3; sol(b, a, z, x0, x1, 0.16, ton(p, 1.12), M.pierre); bordure(b, a, z, c * RUE, -c, 0, 0.16, ton(p, 1.25));
      sol(b, a, z, c < 0 ? -B / 2 : 9.3, c < 0 ? -9.3 : B / 2, 0.1, ton(p, 0.7), M.pave); bordure(b, a, z, c * (B / 2), c, -2, 1.2, ton(p, 1.1)); bordure(b, a, z, c * (B / 2 - 0.8), -c, 0, 1.2, ton(p, 0.9)); sol(b, a, z, c < 0 ? -B / 2 : B / 2 - 0.8, c < 0 ? -B / 2 + 0.8 : B / 2, 1.2, ton(p, 1.2), 0);
      for (let s = a; s < z - 2;) {
        const reste = z - s; let w = arc ? Math.min(6.2, reste) : 7 + r() * 4.5; if (reste - w < 5) w = reste; const mi = s + w / 2;
        if (!arc && r() > 0.93) { // placette avec un arbre
          b.entre(base(mi, c * 13, 0.12)); for (let i = 0; i < 3; i++) { const cc = ton(lin(choix(r, v.arbre)), 0.9 + r() * 0.3), x = (r() - 0.5) * 6, zz = (r() - 0.5) * w * 0.7, t = 1.5 + r() * 0.9; b.boite(x - 0.14, 0, zz - 0.14, x + 0.14, 2.4, zz + 0.14, lin('#5a4332')); b.tour(x, 2, zz, [[t * 0.5, 0], [t, t * 0.6], [t * 0.85, t * 1.3], [t * 0.4, t * 1.8], [0, t * 2]], 8, cc, M.jardin, { cols: [ton(cc, 0.55), cc, ton(cc, 1.1), ton(cc, 1.25)] }); } b.boite(-1.4, 0, -w * 0.4, -1, 0.5, w * 0.4, lin('#8a6a48'), { l: M.bois }); b.sort();
        } else {
          b.entre(base(mi, c * (9.3 + 5.4), 0.1)); b.pose(0, 0, 0, c > 0 ? -Math.PI / 2 : Math.PI / 2); maison(b, r, w - 0.12, 10.8, v, 2, null, arc ? Math.max(1, Math.min(2, v.etages[0])) : Math.max(1, Math.min(5, v.etages[0] + ((r() * (v.etages[1] - v.etages[0] + 1)) | 0) - 1))); b.sort(); b.sort();
          if (!arc) { b.entre(base(mi, c * (9.3 + 18.5), 0.1)); b.pose(0, 0, 0, r() > 0.5 ? 1.5708 : 0); maison(b, r, w - 0.2, w > 10 ? 9.5 : 10.4, v, 0); b.sort(); b.sort(); }
        }
        s += w;
      }
    }
    // Lampadaires, guirlandes, étals
    for (let s = a + 3; s < z; s += 16) for (const c of [-1, 1]) {
      const q2 = s + (c > 0 ? 8 : 0); if (q2 > z) continue; const f = v.fenetre === 'shoji' ? '#d9402c' : '#22252a', col = lin(f); b.entre(base(q2, c * 6.6, 0.16));
      b.boite(-0.07, 0, -0.07, 0.07, 4, 0.07, col); b.boite(-0.17, 0, -0.17, 0.17, 0.5, 0.17, col); b.boite(-c * 0.9 - 0.04, 3.9, -0.04, 0.04, 4, 0.04, col); if (c > 0) b.boite(-0.9, 3.9, -0.04, 0, 4, 0.04, col); else b.boite(0, 3.9, -0.04, 0.9, 4, 0.04, col); b.boite(-c * 0.8 - 0.16, 3.4, -0.16, -c * 0.8 + 0.16, 3.85, 0.16, [1, 0.86, 0.55], { bas: 1 }); b.sort(); lampe(q2, c * 5.8, 3.75);
    }
    if (!arc) for (let s = a + 9; s < z - 4; s += 17 + r() * 14) { const n = 15, h0 = 7 + r() * 2.5; let av = null; for (let i = 0; i <= n; i++) { const t = i / n, x = mix(-9.2, 9.2, t), h = h0 - 1.6 * (1 - Math.pow(2 * t - 1, 2)); const P0 = [x, h]; if (av) { const A = pt(s, av[0], av[1]), C = pt(s, P0[0], P0[1]), D = pt(s, (av[0] + P0[0]) / 2, (av[1] + P0[1]) / 2 - 0.75), co = fanions[(i + (s | 0)) % 5]; b.tri(A, C, D, co, 0, [[0, 0], [0.1, 0], [0.05, 0.1]]); b.tri(C, A, D, ton(co, 0.7), 0, [[0, 0], [0.1, 0], [0.05, 0.1]]); } av = P0; } }
    lots.push([b, (a + z) / 2]);
  };

  // Le passage voûté sous les tours, avec sa façade percée
  const RA = 6.6, HA = 9.5, arcPts = []; for (let i = 0; i <= 12; i++) { const a = Math.PI * (1 - i / 12); arcPts.push([Math.cos(a) * RA, HA + Math.sin(a) * RA * 0.85]); }
  const profil = [[-RA, 0], ...arcPts, [RA, 0]];
  const passage = (q) => {
    const b = new Bati(), c = lin(v.cote);
    for (let s = q.s0; s < q.s1; s += 4) { const s1 = Math.min(q.s1, s + 4), cle = Math.round((s - q.s0) / 4) % 3 === 0; sol(b, s, s1, -RA, RA, 0, pave, M.pave); for (let i = 0; i < profil.length - 1; i++) { const [x0, y0] = profil[i], [x1, y1] = profil[i + 1], k = cle ? 0.93 : 1; b.quad(pt(s, x0 * k, y0 * (cle ? 0.97 : 1)), pt(s1, x0 * k, y0 * (cle ? 0.97 : 1)), pt(s1, x1 * k, y1 * (cle ? 0.97 : 1)), pt(s, x1 * k, y1 * (cle ? 0.97 : 1)), ton(c, cle ? 0.9 : 0.62), M.pierre); if (cle) for (const z of [s, s1]) { const P = [pt(z, x0, y0), pt(z, x1, y1), pt(z, x1 * 0.93, y1 * 0.97), pt(z, x0 * 0.93, y0 * 0.97)]; if (z === s1) P.reverse(); b.quad(...P, ton(c, 0.8), M.pierre); } }
      if (cle) for (const x of [-1, 1]) { b.entre(base(s + 2, x * 5.7, 4.2)); b.boite(-0.22, -0.4, -0.22, 0.22, 0.4, 0.22, [1, 0.82, 0.45], { bas: 1, dessous: true }); b.sort(); lampe(s + 2, x * 5.5, 4.2); } }
    lots.push([b, (q.s0 + q.s1) / 2]);
  };
  // Mur d'une tour percé d'une porte monumentale. c = matrice (x = largeur, y = hauteur, z = dehors)
  const murPerce = (b, mat, bas, haut) => {
    const c = lin(v.cote), W = B / 2, Ht = H - E, k = ton(c, 1.02); b.entre(mat);
    const pan = (x0, y0, x1, y1) => b.quad([x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0], k, M.paroi, [x0, y0, x1, y1]);
    const y0 = bas ? HA + RA : 0, y1 = haut ? Ht - HA - RA : Ht; pan(-W, y0, W, y1);
    const trou = (inv) => { const f = (y) => (inv ? Ht - y : y); if (!inv) { pan(-W, 0, -RA, HA + RA); pan(RA, 0, W, HA + RA); } else { pan(-W, Ht - HA - RA, -RA, Ht); pan(RA, Ht - HA - RA, W, Ht); }
      for (let i = 0; i < 12; i++) { const [xa, ya] = arcPts[i], [xb, yb] = arcPts[i + 1], t = HA + RA; if (!inv) b.quad([xa, ya, 0], [xb, yb, 0], [xb, t, 0], [xa, t, 0], k, M.pierre, [xa, ya, xb, t]); else b.quad([xa, f(t), 0], [xb, f(t), 0], [xb, f(yb), 0], [xa, f(ya), 0], k, M.pierre, [xa, 0, xb, 3]); }
      const cad = ton(c, 1.5), g = 1.5; for (let i = 0; i < profil.length - 1; i++) { const [xa, ya] = profil[i], [xb, yb] = profil[i + 1], e = (x, y) => { const q = y <= HA ? [x + Math.sign(x) * g, y] : [x * (1 + g / RA), HA + (y - HA) * (1 + g / RA)]; return q; }, A = e(xa, ya), C = e(xb, yb), d = 0.9; const quad = (p0, p1, p2, p3, co) => (inv ? b.quad([p3[0], f(p3[1]), p3[2]], [p2[0], f(p2[1]), p2[2]], [p1[0], f(p1[1]), p1[2]], [p0[0], f(p0[1]), p0[2]], co, M.pierre) : b.quad(p0, p1, p2, p3, co, M.pierre)); quad([xa, ya, d], [xb, yb, d], [C[0], C[1], d], [A[0], A[1], d], cad); quad([A[0], A[1], d], [C[0], C[1], d], [C[0], C[1], 0], [A[0], A[1], 0], ton(cad, 0.8)); quad([xb, yb, d], [xa, ya, d], [xa, ya, -1], [xb, yb, -1], ton(cad, 0.6)); } };
    if (bas) trou(false); if (haut) trou(true);
    for (const x of [-36.4, -15, 15, 36.4]) b.boite(x - 2, 0, 0, x + 2, Ht, 3.4, ton(c, 1.25), { l: M.pierre, bas: 1 });
    for (let i = 0; i < 90; i++) { const w = 6 + r() * 10, h = 5 + r() * 11, x = (r() - 0.5) * 60, y = 4 + r() * (Ht - 20); if (Math.abs(x) < w / 2 + 10 && ((bas && y < 24) || (haut && y > Ht - 24 - h))) continue; const col = ton(lin(choix(r, v.murs)), 0.85 + r() * 0.3); b.boite(x - w / 2, y, 0, x + w / 2, y + h, 1.6 + r() * 5, col, { l: M.fenetre, lt: M.jardin, ct: [1.2, 1.2, 1.2], dessous: true, bas: 0.9 }); }
    b.sort();
  };
  for (const [i, j, k, ] of uniques(route.percees)) { const bas = route.percees.some((q) => q[0] === i && q[1] === j && q[2] === k && q[3] === 'bas'), haut = route.percees.some((q) => q[0] === i && q[1] === j && q[2] === k && q[3] === 'haut'), b = new Bati(); for (const s of [1, -1]) murPerce(b, new THREE.Matrix4().makeRotationY(s > 0 ? 0 : Math.PI).setPosition(i * L, j * H, k * L + (s * B) / 2), bas, haut); lots.push([b, null]); }

  for (const q of route.sections) { if (q.type === 'crete') continue; if (q.type === 'porte') { passage(q); continue; } const n = Math.max(1, Math.round((q.s1 - q.s0) / 58)); for (let i = 0; i < n; i++) troncon(q, mix(q.s0, q.s1, i / n), mix(q.s0, q.s1, (i + 1) / n)); }
  // Au bout : la rue continue un peu derrière la porte d'arrivée
  const der = route.sections[route.sections.length - 1]; if (monde.trace === 'plafond' || monde.trace === 'plongeon') passage({ s0: route.longueur, s1: route.longueur + 70 }); else troncon(der, route.longueur, route.longueur + 58);
  void texteurs; void matiere;
  return { lots, lumieres };
}
const uniques = (l) => { const vu = new Set(), o = []; for (const q of l) { const k = q.slice(0, 3).join(); if (!vu.has(k)) { vu.add(k); o.push(q); } } return o; };
