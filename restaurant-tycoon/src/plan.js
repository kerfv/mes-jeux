// Plan du restaurant (données pures) : positions des postes, tables, files et chemins.
// x va vers la droite, z vers la rue. Une unité = 1 mètre.
import { CONFIG } from './config.js';

const PAS_X = 3.1, PAS_Z = 2.5;

export function creerPlan(etape) {
  const E = CONFIG.etapes[etape - 1];
  const O = CONFIG.objets;
  const n = (k) => O[k].max[etape - 1];
  const W = 1.5 + E.colonnes * PAS_X + 2.45;
  const D = 6.35 + (E.rangees - 1) * PAS_Z + 1.9;
  const x0 = -W / 2, zf = D / 2, zb = -D / 2;
  const zA = zb + 0.65;            // fours contre le mur
  const zB = zb + 3.75;            // comptoir : préparation + passe
  const zC = (zA + zB) / 2;        // couloir de cuisine
  const zS = zB + 1.1;             // allée de service
  const xFile = W / 2 - 1.05;      // file d'attente
  const xCaisse = W / 2 - 1.0;
  const xPorte = xCaisse - 1.55;   // passage cuisine <-> salle
  // Le stand du début est regroupé à droite : trajets très courts.
  const kx = etape === 1 ? xPorte - 5.0 : x0 + 0.95;

  const P = { etape, W, D, x0, zf, zb, zA, zB, zC, zS, xFile, xCaisse, xPorte };
  P.frigos = [{ x: kx, z: zA }];
  if (etape >= 4) P.frigos.push({ x: W / 2 - 0.95, z: zA });
  P.fours = []; for (let i = 0; i < n('four'); i++) P.fours.push({ x: kx + 1.55 + i * 1.45, z: zA });
  P.plans = []; for (let i = 0; i < n('plan'); i++) P.plans.push({ x: kx + 0.35 + i * 1.3, z: zB });
  const pa = P.plans[P.plans.length - 1].x + 1.05, pb = xPorte - 0.75;
  P.passe = []; const np = E.passe, pas = Math.min(0.72, (pb - pa) / Math.max(1, np - 1));
  for (let i = 0; i < np; i++) P.passe.push({ x: pb - (np - 1 - i) * pas, z: zB });
  P.passeDe = P.passe[0].x - 0.5; P.passeA = pb + 0.4;

  // Tables
  P.tables = []; P.places = [];
  const v0 = x0 + 1.35;
  P.colX = []; for (let c = 0; c <= E.colonnes; c++) P.colX.push(v0 + c * PAS_X);
  P.ligZ = [zS]; for (let r = 1; r <= E.rangees; r++) P.ligZ.push(zS + 1.5 + (r - 1) * PAS_Z + 1.25);
  for (let r = 0; r < E.rangees; r++) for (let c = 0; c < E.colonnes; c++) {
    P.tables.push({ x: v0 + (c + 0.5) * PAS_X, z: zS + 1.55 + r * PAS_Z, c, r });
  }
  // Les tables proches de l'entrée d'abord, pour que la salle se remplisse joliment.
  P.tables.sort((a, b) => (a.r - b.r) || (b.c - a.c));
  P.tables.forEach((t, i) => {
    t.i = i;
    [-1, 1].forEach((s, k) => {
      P.places.push({
        i: P.places.length, table: i, x: t.x + s * 0.86, z: t.z, dir: s < 0 ? Math.PI / 2 : -Math.PI / 2,
        plat: { x: t.x + s * 0.27, z: t.z },
        via: { x: P.colX[t.c + (s > 0 ? 1 : 0)], z: t.z }, noeuds: [`${t.c + (s > 0 ? 1 : 0)},${t.r}`, `${t.c + (s > 0 ? 1 : 0)},${t.r + 1}`],
        serv: { x: t.x + s * 0.32, z: t.z - 0.82 }, servVia: { x: t.x + s * 0.32, z: P.ligZ[t.r] }, servNoeuds: [`${t.c},${t.r}`, `${t.c + 1},${t.r}`],
      });
    });
  });

  // Rue et trottoir
  P.zTrottoir = zf + 2.1; P.zRue = zf + 5.6; P.zScooter = zf + 3.9;
  P.entree = { x: xFile, z: zf }; P.sortie = { x: P.colX[0], z: zf };
  P.file = [];
  for (let i = 0, z = zS + 0.35; i < 40 && z < P.zTrottoir - 0.3; i++, z += 0.82) P.file.push({ x: xFile, z, dir: Math.PI });
  for (let k = 0; k < 14; k++) P.file.push({ x: xFile + 0.55 + k * 0.82, z: P.zTrottoir, dir: -Math.PI / 2 });
  P.file.length = E.file;
  P.caisseServ = { x: xFile - 0.95, z: zS - 0.12 };
  P.scooters = []; for (let i = 0; i < n('livreur'); i++) P.scooters.push({ x: P.colX[0] - 1.1 - i * 1.15, z: P.zScooter });
  P.rueG = -30; P.rueD = 30;

  // Graphe de la salle : croisements d'allées, portes, passage vers la cuisine.
  const N = {}, A = {};
  const noeud = (id, x, z) => { N[id] = { x, z }; A[id] = []; };
  const lien = (a, b) => { const d = Math.hypot(N[a].x - N[b].x, N[a].z - N[b].z); A[a].push([b, d]); A[b].push([a, d]); };
  const C = E.colonnes, R = E.rangees;
  for (let c = 0; c <= C; c++) for (let r = 0; r <= R; r++) noeud(`${c},${r}`, P.colX[c], P.ligZ[r]);
  noeud('gs', xPorte, zS); noeud('gk', xPorte, zC); noeud('out', P.sortie.x, zf + 0.9);
  for (let c = 0; c <= C; c++) for (let r = 0; r <= R; r++) {
    if (r < R) lien(`${c},${r}`, `${c},${r + 1}`);
    if (c < C) { if (r === 0 && c === C - 1) { lien(`${c},0`, 'gs'); lien('gs', `${C},0`); } else lien(`${c},${r}`, `${c + 1},${r}`); }
  }
  lien('gs', 'gk'); lien(`0,${R}`, 'out');
  P.N = N; P.A = A; P.cache = {};
  P.bout = `${C},0`; P.fond = `0,${R}`;
  return P;
}

// Plus court chemin entre deux nœuds (Dijkstra, mis en cache).
export function chemin(P, a, b) {
  const k = a + '>' + b;
  if (P.cache[k]) return P.cache[k];
  const dist = { [a]: 0 }, prec = {}, vus = new Set();
  for (;;) {
    let m = null;
    for (const id in dist) if (!vus.has(id) && (m === null || dist[id] < dist[m])) m = id;
    if (m === null || m === b) break;
    vus.add(m);
    for (const [v, d] of P.A[m]) if (dist[v] === undefined || dist[m] + d < dist[v]) { dist[v] = dist[m] + d; prec[v] = m; }
  }
  const l = [b]; let c = b; while (c !== a && prec[c]) { c = prec[c]; l.unshift(c); }
  return (P.cache[k] = { d: dist[b] ?? 999, l });
}

// Itinéraire entre deux lieux { x, z, via, noeuds }.
export function itineraire(P, de, vers) {
  if (!de.noeuds || !vers.noeuds) return [de, vers];
  let best = null, bd = 1e9;
  const a = de.via || de, b = vers.via || vers;
  // même tronçon d'allée : on y va directement
  if (de.noeuds.length > 1 && de.noeuds.join() === vers.noeuds.join()) return [de, a, b, vers];
  for (const na of de.noeuds) for (const nb of vers.noeuds) {
    const c = chemin(P, na, nb);
    const d = c.d + Math.hypot(P.N[na].x - a.x, P.N[na].z - a.z) + Math.hypot(P.N[nb].x - b.x, P.N[nb].z - b.z);
    if (d < bd) { bd = d; best = c.l; }
  }
  return [de, a, ...best.map((n) => P.N[n]), b, vers];
}

// Décale le chemin sur la droite : ceux qui se croisent ne se traversent pas.
export function decaler(pts, d) {
  const p = pts.filter((q, i) => i === 0 || Math.hypot(q.x - pts[i - 1].x, q.z - pts[i - 1].z) > 0.05);
  if (p.length < 2) return p.map((q) => ({ x: q.x, z: q.z }));
  return p.map((q, i) => {
    if (i === 0 || i === p.length - 1) return { x: q.x, z: q.z };
    let nx = 0, nz = 0;
    for (const [u, v] of [[p[i - 1], q], [q, p[i + 1]]]) {
      const l = Math.hypot(v.x - u.x, v.z - u.z) || 1; nx += -(v.z - u.z) / l; nz += (v.x - u.x) / l;
    }
    const m = Math.max(1, Math.hypot(nx, nz));
    return { x: q.x + (nx / m) * d * (m > 1.9 ? 1 : 1.2), z: q.z + (nz / m) * d * (m > 1.9 ? 1 : 1.2) };
  });
}
