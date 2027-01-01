// Fait rouler le pilote automatique dans tous les mondes et affiche un petit bilan : node outils/simuler.mjs
import { MONDES } from '../src/mondes.js';
import { creerRoute } from '../src/route.js';
import { Partie, pilote } from '../src/sim.js';
for (const [i, m] of MONDES.entries()) for (const ad of [1, 0.45]) {
  const r = creerRoute(m), p = new Partie(r, m, i / (MONDES.length - 1)), c = { dir: 0 }; let vm = 0, n = 0; const pause = {};
  while (!p.fini && p.t < 600) { pilote(p, c, ad); p.pas(1 / 60, c); vm += p.v; n++; for (const e of p.evts) pause[e.t] = (pause[e.t] || 0) + 1; p.evts.length = 0; if (!Number.isFinite(p.s + p.x + p.h)) throw new Error('Nombre cassé dans ' + m.id); }
  if (!p.fini) throw new Error(m.id + ' ne finit pas');
  console.log(`${m.id.padEnd(10)} ${ad === 1 ? 'habile ' : 'débute '} ${p.t.toFixed(0)} s, ${(vm / n * 3.6).toFixed(0)} km/h, ${r.longueur} m (crête ${r.LC}), grelots ${p.grelots}/${p.o.grelots.length}, doublés ${p.doubles}/6, chutes ${p.chutes}, figures ${p.figures}, score ${p.score} | ${Object.entries(pause).filter(([k]) => ['bete', 'passant', 'racle', 'frole', 'colle'].includes(k)).map(([k, v]) => k + ' ' + v).join(', ')}`);
}
