// Vérifie que tout est faisable : courses dégagées, étoiles accessibles, départs et piste libres.
import { VILLES } from '../src/monde/villes.js';
import { Plan } from '../src/monde/plan.js';
import { Collisions } from '../src/collisions.js';
import { courbe } from '../src/outils.js';
let erreurs = 0; const dit = (ok, t) => { if (!ok) erreurs++; if (!ok || process.argv.includes('-v')) console.log(ok ? '  ok ' : '  NON', t); };
for (const d of VILLES) {
  const t0 = Date.now(), p = new Plan(d), c = new Collisions(p); console.log(`${d.nom} : ${(p.boites.length + p.rondes.length) / 12} immeubles, ${p.lampes.length / 8} lumières, ${p.autos.length / 9} voitures, ${p.M.idx.length / 3} triangles de décor, ${Date.now() - t0} ms`);
  const D = (q) => c.distance(q[0], q[1], q[2]), S = (q) => q[1] - c.surface(q[0], q[2]);
  for (const k of ['boites', 'rondes', 'lampes', 'solides', 'rues']) dit(!p[k].some(Number.isNaN), k + ' sans valeur vide');
  for (const k of d.courses) { let m = 99, ou = null, bas = 99; for (let s = 0; s < k.trace.long; s += 5) { const q = k.trace.a(s), e = D(q); if (e < m) { m = e; ou = q; } bas = Math.min(bas, S(q)); } dit(m > 13 && bas > 9, `${k.nom} : ${(k.trace.long / 1000).toFixed(1)} km, mur le plus proche ${m.toFixed(0)} m en ${ou?.map(Math.round)}, hauteur mini ${bas.toFixed(0)} m`); const a = k.trace.a(0), b = k.trace.a(20), l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); let mm = 99; for (let q = 0; q < 520; q += 8) mm = Math.min(mm, D([0, 1, 2].map((o) => a[o] - ((b[o] - a[o]) / l) * q))); dit(mm > 14, `${k.nom} : élan du départ, ${mm.toFixed(0)} m`); }
  d.etoiles.forEach((q, i) => dit(D(q) > 6 && S(q) > 8, `étoile ${i + 1} en ${q} : ${D(q).toFixed(0)} m, hauteur ${S(q).toFixed(0)} m`)); const b = courbe(d.balade, 20, true); let m = 99, ou; for (let s = 0; s < b.long; s += 10) { const q = b.a(s), e = Math.min(D(q), S(q)); if (e < m) { m = e; ou = q; } } dit(m > 25, `balade : ${m.toFixed(0)} m en ${ou?.map(Math.round)}`);
  for (const [n, f] of [['départ', d.depart], ['frôlement', d.frole || d.depart]]) { const l = Math.hypot(...f.cap); let q = 99; for (let s = 0; s < 420; s += 10) { const w = [0, 1, 2].map((o) => f.p[o] + (f.cap[o] / l) * s); q = Math.min(q, D(w), S(w)); } dit(q > 20, `${n} : ${q.toFixed(0)} m`); }
  const P = p.aeroport.P; let q = 99, u0; for (let u = 0; u < 4000; u += 20) { const [x, z] = P(-d.aeroport.long / 2 - u, 0), h = 6 + (u + 300) * 0.0505, e = Math.min(D([x, h, z]), S([x, h, z]) + (u < 300 ? 9 : 0)); if (e < q) { q = e; u0 = u; } } dit(q > 16, `approche : ${q.toFixed(0)} m à ${u0} m de la piste`); for (let u = -1300; u < 1300; u += 50) for (const v of [-25, 0, 25]) { const [x, z] = P(u, v); if (D([x, 5, z]) < 8 || p.terre(x, z) < 5) dit(false, `piste encombrée en ${[x, z].map(Math.round)}`); }
}
console.log(erreurs ? erreurs + ' problème(s)' : 'Tout est bon'); process.exit(erreurs ? 1 : 0);
