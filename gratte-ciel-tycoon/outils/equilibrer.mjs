// Cherche des prix qui collent au rythme voulu (minutes pour atteindre chaque étage).
// Usage : node outils/equilibrer.mjs — 4 recherches en parallèle, environ 50 secondes.
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { CONFIG as C } from '../src/config.js';
import { calculerHauteurs } from '../src/sim.js';
import { jouer } from './simuler.mjs';
const VOULU = { 5: 0.5, 10: 1.6, 15: 4, 20: 7.5, 25: 12, 30: 17.5, 35: 24, 40: 31, 45: 38, 50: 46, 60: 63, 70: 82, 80: 103, 90: 126, 100: 150 };
const appliquer = ([d, f, v, vue, am, ra]) => {
  Object.assign(C.construction.croissance, { debut: d, fin: f, vitesse: v }); C.gain.vueParEtage = vue;
  C.amelioration.croissance = am; C.amelioration.ratio = ra; calculerHauteurs();
};
const note = (x) => {
  appliquer(x); let s = 0; const T = [];
  for (const g of [1, 2]) {
    const { temps } = jouer({ minutes: 210, arret: 100, graine: g, dt: 0.3 });
    let pire = 0; for (let k = 2; k <= 100; k++) pire = Math.max(pire, ((temps[k] ?? 20000) - (temps[k - 1] ?? 15000)) / 60);
    for (const [n, m] of Object.entries(VOULU)) s += Math.log((temps[n] ?? 20000) / 60 / m) ** 2;
    s += Math.max(0, pire - 4) * 0.2; T.push(temps);
  }
  return [s, T];
};
if (!isMainThread) {
  let g = workerData.g * 7919; const al = () => ((g = (g * 16807) % 2147483647) / 2147483647);
  const min = [1.7, 1.2, 3, 1.18, 1.13, 0.5], max = [2.8, 1.38, 16, 1.34, 1.18, 1], K = C.construction.croissance, depart = [K.debut, K.fin, K.vitesse, C.gain.vueParEtage, C.amelioration.croissance, C.amelioration.ratio];
  let x = depart, [s, T] = note(x), pas = 0.25; const fin = Date.now() + 48000;
  while (Date.now() < fin) {
    const y = x.map((v, i) => Math.min(max[i], Math.max(min[i], al() < 0.5 ? v + (al() + al() - 1) * pas * (max[i] - min[i]) : v)));
    const [s2, T2] = note(y); if (s2 < s) { x = y; s = s2; T = T2; } else pas = Math.max(0.03, pas * 0.985);
  }
  parentPort.postMessage({ s, x: x.map((v) => +v.toFixed(4)), t: Object.keys(VOULU).map((n) => `${n}:${((T[0][n] ?? 0) / 60).toFixed(1)}`).join(' ') });
} else {
  const r = await Promise.all([0, 1, 2, 3].map((g) => new Promise((ok) => new Worker(new URL(import.meta.url), { workerData: { g } }).on('message', ok))));
  for (const q of r.sort((a, b) => a.s - b.s)) console.log(q.s.toFixed(2), JSON.stringify(q.x), q.t);
}
