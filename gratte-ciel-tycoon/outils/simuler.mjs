// Joue tout seul pour vérifier le rythme : node outils/simuler.mjs [minutes] [profil] [villes]
import { CONFIG as C } from '../src/config.js';
import { Jeu, etatNeuf, format, duree } from '../src/sim.js';
const PROFILS = {
  // clics/s au début, clics/s ensuite, secondes entre deux actions, événements attrapés, poses parfaites
  normal: { c0: 3, c1: 0.4, pas: 1.2, evt: 0.6, parfait: 0.35 },
  tranquille: { c0: 2, c1: 0.05, pas: 5, evt: 0.25, parfait: 0.1 },
  expert: { c0: 6, c1: 2, pas: 0.6, evt: 1, parfait: 0.8 },
};
export function jouer({ minutes = 60, profil = 'normal', nbVilles = 1, arret = Infinity, graine = 12345, dt = 0.2 } = {}) {
const P = PROFILS[profil], temps = [];
const j = new Jeu(etatNeuf(graine)); const jalons = [], file = [];
let t = 0, act = 0, clic = 0, dernier = 0, pire = { d: 0 }, dernierAchat = 0, pireAchat = { d: 0 }, premiereAm = 0, debut = 0, villes = 0;
const plusTard = (d, f) => file.push([t + d, f]);
j.on('evt', (v) => { if (j.alea() < P.evt) plusTard(4, () => { if (v.id === 'tempete') for (const i of [...(j.e.evt?.pannes || [])]) j.reparerEtage(i); else if (v.id === 'fete') for (const x of [...(j.e.evt?.pts || [])]) j.toucherFete(x.k); else j.attraper(); }); });
j.on('niveau', (r) => { if (!premiereAm) premiereAm = t; if (!r.silencieux) achat('amélioration'); });
function achat(q) { const d = t - dernierAchat; if (d > pireAchat.d) pireAchat = { d, t, q, nb: j.nb }; dernierAchat = t; }
const REPERES = [1, 2, 3, 5, 7, 10, 15, 20, 25, 30, 35, 40, 45, 50, 56, 60, 67, 70, 78, 80, 89, 95, 100];
while (t < minutes * 60) {
  t += dt; j.avancer(dt);
  for (let k = file.length - 1; k >= 0; k--) if (file[k][0] <= t) file.splice(k, 1)[0][1]();
  clic += dt * (t - debut < 300 ? P.c0 : P.c1); while (clic >= 1) { clic--; j.cliquer(j.nb ? Math.floor(j.alea() * j.nb) : -1); }
  act += dt; if (act < P.pas) continue; act = 0;
  if (j.alea() < 0.3) j.toutEncaisser();
  if (j.objectif().pret) { j.reclamerObjectif(); continue; }
  for (let k = 0; k < 3; k++) if (j.missionInfo(j.e.missions[k]).pret) { j.reclamerMission(k); break; }
  const a = C.atelier.filter((x) => j.e.etoiles >= j.prixAtelier(x)).sort((x, y) => j.prixAtelier(x) - j.prixAtelier(y))[0]; if (a) j.acheterAtelier(a.id);
  if (j.nb >= 4 && j.e.ascenseur <= 0) { const p = j.lancerAscenseur(); if (p) j.gagner(p.reduce((s, x) => s + x, 0)); }
  if (j.fini) {
    jalons.push(`>>> ${j.ville.nom} terminée en ${duree(t - debut)} (total ${duree(t)}) étoiles gagnées, atelier ${JSON.stringify(j.e.atelier)}`);
    if (++villes >= nbVilles) break; j.partir(); debut = t; dernier = dernierAchat = t; continue;
  }
  let fait = false;
  for (let k = 0; k < 12; k++) {
    const p = j.prixManager(k), g = j.e.managers[k];
    if (p <= j.e.argent && j.e.etages.some((f) => f.t === k) && (g === 0 || p < j.revenu * 90)) { j.engager(k); achat('manager'); fait = true; break; }
  }
  if (fait) continue;
  const o = j.objectif().but; if (o?.niveau && j.nb && o.niveau <= 3 && j.ameliorer(0, 1)) continue;
  const type = j.conseil(), prix = j.prixEtage(type), attente = prix / Math.max(j.revenu, 1);
  if (prix <= j.e.argent) {
    const r = j.construire(type); achat('étage'); const d = t - dernier;
    if (d > pire.d) pire = { d, nb: j.nb, t }; dernier = t; temps[j.nb] = t - debut; if (j.nb >= arret) break;
    if (j.alea() < P.parfait) j.poseParfaite(r.i); else j.poseRatee();
    if (REPERES.includes(j.nb)) jalons.push(`${String(j.nb).padStart(3)} étages à ${duree(t - debut).padEnd(12)} revenu ${format(j.revenu)}/s, suivant ${format(j.prixEtage(j.conseil()))} (${Math.round(j.prixEtage(j.conseil()) / j.revenu)} s), niv. max ${Math.max(...j.e.etages.map((f) => f.n))}, managers ${j.e.managers.join('')}`);
    continue;
  }
  for (let k = 0; k < (P.pas >= 1 ? 5 : 2); k++) { // améliore si ça se rembourse plus vite que l'attente
    const x = j.meilleur(); if (x.payable && x.score * Math.max(attente, 25) > 0.55) j.ameliorer(x.i, 1); else break;
  }
}
return { jalons, premiereAm, pire, pireAchat, j, temps, t };
}
if (process.argv[1].endsWith('simuler.mjs')) {
  const [m = 60, profil = 'normal', nbVilles = 1] = process.argv.slice(2);
  const { jalons, premiereAm, pire, pireAchat, j } = jouer({ minutes: +m, profil, nbVilles: +nbVilles });
  console.log(jalons.join('\n'));
  console.log(`Première amélioration : ${premiereAm.toFixed(1)} s`);
  console.log(`Plus longue attente entre 2 étages : ${duree(pire.d)} (étage ${pire.nb}, à ${duree(pire.t || 0)})`);
  console.log(`Plus longue attente entre 2 achats : ${duree(pireAchat.d)} (${pireAchat.q}, étage ${pireAchat.nb}, à ${duree(pireAchat.t || 0)})`);
  console.log(`Fin : ${j.nb} étages à ${j.ville.nom}, ${Object.keys(j.e.succes).length} succès, ${Object.keys(j.e.collection).length} rares, objectif n°${j.e.objectif}`);
}
