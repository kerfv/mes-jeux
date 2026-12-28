// Joue une partie toute seule, sans 3D, pour vérifier le rythme : node outils/simuler.mjs [minutes] [graine]
import { CONFIG as C } from '../src/config.js';
import { Jeu } from '../src/jeu.js';
import * as eco from '../src/economie.js';
const MIN = +process.argv[2] || 60; let g = +process.argv[3] || 1; const bref = process.argv[4] === 'bref';
Math.random = () => { g |= 0; g = (g + 0x6d2b79f5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const j = new Jeu(null), log = [], mn = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
let pire1 = 0, pire1A = 0, t = 0, dernier = 0, pire = 0, pireA = 0, tapT = 0.8, achT = 0, premier = null, ch = 0, paires = 0, coince = 0; const attentes = [];
const vus = new Map(); let voyages = 0; const debut = {};
while (t < MIN * 60) {
  j.avancer(0.05); t += 0.05; const s = j.s;
  for (const e of j.ev) {
    if (e.type === 'etape') { log.push(`${mn(t)}  étape ${e.etape} (${C.etapes[e.etape - 1].court})  revenu ${eco.format(s.taux * 60)}/min  étoiles ${s.etoiles}  x${eco.multVentes(s).toFixed(1)}`); }
    if (e.type === 'voyage') log.push(`${mn(t)}  VOYAGE vers ${C.pays[e.pays].nom}`);
    if (e.type === 'flambeePrete' && Math.random() < 0.5) j.flamber(e.o);
    if (e.type === 'offre') j.accepterGeante();
    if (e.type === 'chatCadeau') j.caresser();
  }
  j.ev.length = 0;
  tapT -= 0.05; if (tapT <= 0) { const k = j.actionPossible(); if (!j.auto() || Math.random() < 0.1) j.agir(); tapT = k ? 0.45 : 0.3; }
  achT -= 0.05;
  if (achT <= 0) {
    achT = 0.7; [0, 1, 2].forEach((i) => j.reclamer(i)); if (j.peutDefier() && Math.random() < 0.02) j.defier();
    if (s.etape >= 1 && Math.random() < 0.002) { const r = C.secrets.find((q) => !s.secrets.includes(q.id) && q.combo.every((x) => j.ingredientsDispo().some((d) => d.id === x))); if (r) j.essayer(r.combo); }
    let a = null; const l = j.achats();
    if (j.peutAgrandir()) a = { t: 'etape' };
    else if (s.etape === 6 && eco.paysSuivants(s).some((p) => j.peutVoyager(p))) { j.voyager(eco.paysSuivants(s)[0]); voyages++; dernier = t; }
    else {
      const but = s.etape < 6 ? eco.coutEtape(s, s.etape + 1) : eco.coutVoyage(s, eco.paysSuivants(s)[0]); const manque = j.platsManquants().length;
      const eta = (but - s.argent) / Math.max(0.1, s.taux);
      const o = j.objectif(); if (o && j.peut(o.cout) && o.t !== 'etape') a = o;
      else a = l.find((q) => j.peut(q.cout) && (manque || q.cout < but * 0.06 || (eta > 240 && q.cout < but * 0.35)) && q.cout < (o?.cout ?? 1e99) * 0.5) || null;
    }
    if (a && j.acheter(a)) { if (premier === null) premier = t; attentes.push(t - dernier); if (t < 3600 && t - dernier > pire1) { pire1 = t - dernier; pire1A = t; } if (t - dernier > pire) { pire = t - dernier; pireA = t; } dernier = t; }
  }
  if (++ch % 10 === 0) {
    const M = j.tousMobiles().filter((a) => !a.assis && !a.cache && !a.roule);
    for (let i = 0; i < M.length; i++) for (let k = i + 1; k < M.length; k++) if (Math.hypot(M[i].x - M[k].x, M[i].z - M[k].z) < 0.25) paires++;
    for (const c of j.clients) { const v = vus.get(c.id); const cle = c.etat + c.x.toFixed(1) + c.z.toFixed(1); if (!v || v.cle !== cle) vus.set(c.id, { cle, t }); else if (t - v.t > 150) { coince++; if (coince < 5) console.log('COINCÉ', c.etat, mn(t), c.commande?.etat); vus.set(c.id, { cle, t }); } }
    for (const a of j.equipe) if (a.etapes.length) { const v = vus.get(a.id), cle = a.etapes.length + a.x.toFixed(1); if (!v || v.cle !== cle) vus.set(a.id, { cle, t }); else if (t - v.t > 60) { coince++; if (coince < 5) console.log('EMPLOYÉ BLOQUÉ', a.role, mn(t), a.etapes.length); vus.set(a.id, { cle, t }); } }
  }
  if (!bref && t % 300 < 0.05) log.push(`   ${mn(t)} argent ${eco.format(s.argent)}  ${eco.format(s.taux * 60)}/min  servis ${s.stats.servis}  clients ${j.clients.length} file ${j.file.length}  mécontents ${s.stats.mecontents} série ${s.serie}`);
}
const s = j.s; console.log(log.join('\n'));
console.log(`\n1er achat : ${premier?.toFixed(1)} s | plus longue attente entre 2 achats : ${pire.toFixed(0)} s (à ${mn(pireA)}) | première heure : ${pire1.toFixed(0)} s (à ${mn(pire1A)}) | achats : ${attentes.length}`);
console.log(`servis ${s.stats.servis}, livrés ${s.stats.livres}, mécontents ${s.stats.mecontents}, étoiles ${s.etoiles}, ligue ${s.ligue}, missions ${s.missionsFaites}, succès ${Object.keys(s.succes).length}, duels ${s.stats.duels}, géantes ${s.stats.geantes}, cœurs ${s.stats.coeurs}`);
console.log(`blocages : ${coince} | superpositions (<25 cm) : ${(paires / (ch / 10)).toFixed(3)} paire en moyenne par image`);
if (coince) process.exitCode = 1;
