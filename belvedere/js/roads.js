'use strict';
/* ───────── Réseau routier : types, courbes, carrefours, maillage, parcelles ───────── */
/* w largeur · sw trottoir · med terre-plein · nf/nb voies aller/retour · sp vitesse m/s · c coût/m · u entretien/100 m */
const RT = {
  dirt: { name: 'Chemin de terre', w: 8, sw: 0, med: 0, nf: 1, nb: 1, sp: 8, c: 4, u: 3, zone: 1, dirt: 1, lvl: 0, noise: 4, desc: 'Économique et champêtre. Lent.' },
  rue: { name: 'Rue', w: 16, sw: 3, med: 0, nf: 1, nb: 1, sp: 11, c: 10, u: 8, zone: 1, lamp: 1, lvl: 0, noise: 8, desc: 'La brique de base de tout quartier.' },
  rueA: { name: 'Rue arborée', w: 16, sw: 3.4, med: 0, nf: 1, nb: 1, sp: 11, c: 15, u: 11, zone: 1, lamp: 1, tree: 1, lvl: 1, noise: 4, lv: 6, desc: 'Moins de bruit, plus de valeur foncière.' },
  uni: { name: 'Rue à sens unique', w: 16, sw: 3, med: 0, nf: 2, nb: 0, sp: 12, c: 12, u: 9, zone: 1, lamp: 1, lvl: 1, noise: 8, desc: 'Deux voies dans le même sens. Cliquez deux fois pour l’inverser.' },
  velo: { name: 'Rue cyclable', w: 16, sw: 2.4, med: 0, bike: 1.9, nf: 1, nb: 1, sp: 10, c: 17, u: 12, zone: 1, lamp: 1, lvl: 2, noise: 4, lv: 4, desc: 'Pistes cyclables : une partie des habitants laisse la voiture.' },
  ped: { name: 'Voie piétonne', w: 8, sw: 0, med: 0, nf: 1, nb: 1, sp: 5, c: 12, u: 8, zone: 1, ped: 1, lamp: 1, lvl: 3, noise: 0, lv: 8, desc: 'Réservée aux piétons et aux services.' },
  ave: { name: 'Avenue', w: 24, sw: 3.2, med: 2.4, nf: 2, nb: 2, sp: 14, c: 24, u: 18, zone: 1, lamp: 1, big: 1, lvl: 2, noise: 18, desc: 'Quatre voies séparées par un terre-plein.' },
  aveA: { name: 'Avenue plantée', w: 24, sw: 3.4, med: 3, nf: 2, nb: 2, sp: 14, c: 32, u: 23, zone: 1, lamp: 1, tree: 1, medTree: 1, big: 1, lvl: 3, noise: 11, lv: 8, desc: 'Platanes sur les trottoirs et le terre-plein.' },
  aveB: { name: 'Avenue avec couloirs de bus', w: 32, sw: 4, med: 2.4, nf: 3, nb: 3, bus: 1, sp: 14, c: 40, u: 28, zone: 1, lamp: 1, tree: 1, big: 1, lvl: 4, noise: 15, lv: 4, desc: 'Voie extérieure réservée aux bus et aux secours.' },
  blvd: { name: 'Boulevard', w: 32, sw: 3.4, med: 4, nf: 3, nb: 3, sp: 16, c: 44, u: 32, zone: 1, lamp: 1, medTree: 1, big: 1, lvl: 4, noise: 26, desc: 'Six voies pour les grands flux.' },
  roc: { name: 'Voie rapide', w: 24, sw: 0, med: 1.6, nf: 2, nb: 2, sp: 22, c: 38, u: 30, zone: 0, lamp: 1, fast: 1, big: 1, lvl: 3, noise: 32, desc: 'Deux fois deux voies, sans accès riverain.' },
  hwy: { name: 'Autoroute', w: 16, sw: 0, med: 0, nf: 3, nb: 0, sp: 30, c: 42, u: 34, zone: 0, fast: 1, big: 1, lvl: 2, noise: 38, desc: 'Trois voies à sens unique, à très grande vitesse.' },
  ramp: { name: 'Bretelle', w: 8, sw: 0, med: 0, nf: 1, nb: 0, sp: 18, c: 18, u: 14, zone: 0, fast: 1, lvl: 2, noise: 20, desc: 'Raccorde autoroutes et avenues.' }
};
const RTK = Object.keys(RT); for (const k in RT) { const r = RT[k]; r.k = k; r.b = r.bike || 0; r.aw = r.w - 2 * r.sw - 2 * r.b; r.lw = (r.aw - r.med - (r.fast ? 1.6 : 0)) / (r.nf + r.nb); r.off0 = r.nb ? r.med / 2 : -r.lw * r.nf / 2; }
const laneOff = (rt, i) => rt.off0 + (i + .5) * rt.lw;
const MAXSEG = 96, LAMP = 32;
const NET = { hash: new Map(), cells: new Map(), chunks: [], dirtyChunks: new Set(), slots: [], ver: 0, props: null, propsDirty: false, covDirty: true };

/* ── index spatial ── */
const hk = (x, z, s) => (Math.floor(x / s) + 4096) * 8192 + Math.floor(z / s) + 4096;
function hashSeg(g, add) { if (add) { const S1 = new Set(); for (let s = 0; s <= g.len; s += 16) { const p = segAt(g, s); for (const [a, b] of [[0, 0], [20, 0], [-20, 0], [0, 20], [0, -20]]) S1.add(hk(p[0] + a, p[2] + b, 64)); } const p = segAt(g, g.len); S1.add(hk(p[0], p[2], 64)); g.hk = [...S1]; for (const k of g.hk) { let c = NET.hash.get(k); if (!c) NET.hash.set(k, c = new Set()); c.add(g); } } else for (const k of g.hk) NET.hash.get(k)?.delete(g); }
function segsNear(x, z, r) { const o = new Set(); for (let a = Math.floor((x - r) / 64); a <= Math.floor((x + r) / 64); a++) for (let b = Math.floor((z - r) / 64); b <= Math.floor((z + r) / 64); b++) { const c = NET.hash.get((a + 4096) * 8192 + b + 4096); if (c) for (const g of c) o.add(g); } return o; }

/* ── courbes ── */
const bez = (ax, az, cx, cz, bx, bz, t) => { const u = 1 - t; return [u * u * ax + 2 * u * t * cx + t * t * bx, u * u * az + 2 * u * t * cz + t * t * bz]; };
function lutOf(ax, az, cx, cz, bx, bz, ay, by) {
  const chord = hyp(bx - ax, bz - az), poly = hyp(cx - ax, cz - az) + hyp(bx - cx, bz - cz), straight = poly - chord < .02, n = straight ? Math.max(1, Math.ceil(chord / 24)) : Math.max(4, Math.ceil(poly / 4)), L = new Float32Array((n + 1) * 6); let s = 0, px = ax, pz = az;
  for (let i = 0; i <= n; i++) { const t = i / n, [x, z] = bez(ax, az, cx, cz, bx, bz, t); s += hyp(x - px, z - pz); px = x; pz = z; let tx = 2 * (1 - t) * (cx - ax) + 2 * t * (bx - cx), tz = 2 * (1 - t) * (cz - az) + 2 * t * (bz - cz); const l = hyp(tx, tz) || 1; L.set([x, 0, z, tx / l, tz / l, s], i * 6); }
  for (let i = 0; i <= n; i++) L[i * 6 + 1] = ay + (by - ay) * L[i * 6 + 5] / (s || 1); return { L, n, len: s, straight };
}
const _sa = [0, 0, 0, 0, 0];
function segAt(g, s, o = _sa) { const L = g.L, n = g.n; s = clamp(s, 0, g.len); let i = Math.min(n - 1, Math.floor(s / g.len * n)); while (i > 0 && L[i * 6 + 5] > s) i--; while (i < n - 1 && L[i * 6 + 11] < s) i++; const a = i * 6, d = L[a + 11] - L[a + 5] || 1, t = (s - L[a + 5]) / d; for (let k = 0; k < 5; k++) o[k] = L[a + k] + (L[a + 6 + k] - L[a + k]) * t; const l = Math.sqrt(o[3] * o[3] + o[4] * o[4]) || 1; o[3] /= l; o[4] /= l; return o; }
function nearOnSeg(g, x, z) { const L = g.L; let bd = 1e18, bs = 0, bx = 0, bz = 0, by = 0; for (let i = 0; i < g.n; i++) { const a = i * 6, ax = L[a], az = L[a + 2], dx = L[a + 6] - ax, dz = L[a + 8] - az, q = dx * dx + dz * dz || 1, t = clamp(((x - ax) * dx + (z - az) * dz) / q, 0, 1), px = ax + dx * t, pz = az + dz * t, d = (px - x) ** 2 + (pz - z) ** 2; if (d < bd) { bd = d; bs = L[a + 5] + (L[a + 11] - L[a + 5]) * t; bx = px; bz = pz; by = L[a + 1] + (L[a + 7] - L[a + 1]) * t; } } return { d: Math.sqrt(bd), s: bs, x: bx, z: bz, y: by, g }; }
function nearestSeg(x, z, r, f) { let b = null; for (const g of segsNear(x, z, r + 20)) { if (f && !f(g)) continue; const q = nearOnSeg(g, x, z); if (q.d < r && (!b || q.d < b.d)) b = q; } return b; }
function nearestNode(x, z, r) { let b = null, bd = r; for (const g of segsNear(x, z, r + 20)) for (const id of [g.a, g.b]) { const n = S.nodes.get(id), d = hyp(n.x - x, n.z - z); if (d < bd) { bd = d; b = n; } } return b; }

/* ── nœuds et tronçons ── */
const groundAvg = (x, z) => (groundH(x, z) * 2 + groundH(x + 9, z) + groundH(x - 9, z) + groundH(x, z + 9) + groundH(x, z - 9)) / 6;
function nodeY(x, z, elev) { const h = groundAvg(x, z), m = groundH(x, z); if (Math.min(h, m) < 1.4) return { y: Math.max(8.5, 8.5 + elev * .5), br: 1 }; return { y: Math.max(h, 2) + .1 + elev, br: elev > 1 ? 1 : 0 }; }
function mkNode(x, z, y, br = 0) { const n = { id: S.nid++, x, y, z, br, s: [] }; S.nodes.set(n.id, n); return n; }
function allocSlot() { let i = 0; while (NET.slots[i]) i++; NET.slots[i] = 1; return i; }
function mkSeg(a, b, cx, cz, type, o = {}) {
  const g = { id: S.sid++, a: a.id, b: b.id, cx, cz, type, slot: allocSlot(), cong: 0, flow: 0, noflat: o.noflat, name: o.name }; const q = lutOf(a.x, a.z, cx, cz, b.x, b.z, a.y, b.y); g.L = q.L; g.n = q.n; g.len = q.len; g.straight = q.straight;
  let br = a.br || b.br; if (!br) for (let s = 8; s < g.len; s += 8) { const p = segAt(g, s); if (groundH(p[0], p[2]) < .4) { br = 1; break; } } g.br = o.br ?? (br ? 1 : 0);
  S.segs.set(g.id, g); a.s.push(g.id); b.s.push(g.id); hashSeg(g, true); resetQueues(g);
  if (!g.br && !g.noflat) { const pts = []; for (let i = 0; i <= g.n; i++) pts.push([g.L[i * 6], g.L[i * 6 + 1], g.L[i * 6 + 2]]); flattenAlong(pts, RT[type].w / 2); }
  genCells(g); touchNode(a); touchNode(b); NET.ver++; NET.covDirty = true; return g;
}
function resetQueues(g) { const r = RT[g.type]; g.q = [Array.from({ length: r.nf }, () => []), Array.from({ length: r.nb }, () => [])]; }
function rmSeg(g, keep) { // keep : on garde bâtiments et zones pour transfert
  S.segs.delete(g.id); hashSeg(g, false); NET.slots[g.slot] = 0; if (typeof dropVehicles === 'function') dropVehicles(g); dirtyChunk(g.chunk); unmesh(g); const old = g.cells; for (const c of old) unhashCell(c);
  for (const id of [g.a, g.b]) { const n = S.nodes.get(id); n.s = n.s.filter(q => q !== g.id); if (!n.s.length && !keep) { S.nodes.delete(id); unmesh(n); dirtyChunk(n.chunk); } else touchNode(n); }
  NET.ver++; NET.covDirty = true; return old;
}
function splitSeg(g, s) { // renvoie le nœud créé
  const L = g.L; let t = 0; { let lo = 0, hi2 = 1; const A = S.nodes.get(g.a), B = S.nodes.get(g.b); const p = segAt(g, s).slice(); let bd = 1e9; for (let i = 0; i <= 200; i++) { const q = bez(A.x, A.z, g.cx, g.cz, B.x, B.z, i / 200), d = hyp(q[0] - p[0], q[1] - p[2]); if (d < bd) { bd = d; t = i / 200; } } lo = Math.max(0, t - .006); hi2 = Math.min(1, t + .006); for (let i = 0; i < 20; i++) { const a = lerp(lo, hi2, .33), b = lerp(lo, hi2, .67), q = bez(A.x, A.z, g.cx, g.cz, B.x, B.z, a), r = bez(A.x, A.z, g.cx, g.cz, B.x, B.z, b); if (hyp(q[0] - p[0], q[1] - p[2]) < hyp(r[0] - p[0], r[1] - p[2])) hi2 = b; else lo = a; } t = (lo + hi2) / 2;
    const m = bez(A.x, A.z, g.cx, g.cz, B.x, B.z, t), y = segAt(g, s)[1], n = mkNode(m[0], m[1], y, g.br && y - groundH(m[0], m[1]) > 2 ? 1 : 0), old = rmSeg(g, true); const o = { noflat: true, name: g.name, br: g.br };
    const g1 = mkSeg(A, n, lerp(A.x, g.cx, t), lerp(A.z, g.cz, t), g.type, o), g2 = mkSeg(n, B, lerp(g.cx, B.x, t), lerp(g.cz, B.z, t), g.type, o); g1.cov = g.cov; g2.cov = g.cov; transferCells(old, [g1, g2]); return n; }
}
function transferCells(old, segs) {
  const bl = new Set(); for (const g of segs) for (const c of g.cells) { let best = null, bd = 5; for (const o of old) { if (!o.zone && !o.b) continue; const d = hyp(o.x - c.x, o.z - c.z); if (d < bd) { bd = d; best = o; } } if (best) { c.zone = best.zone; } }
  for (const o of old) if (o.b) bl.add(o.b); for (const b of bl) relinkBuilding(b); refreshCells(segs);
}
function relinkBuilding(b) { // rattache un bâtiment aux cellules et au tronçon les plus proches
  if (b.cells) for (const c of b.cells) if (c.b === b) c.b = null; b.cells = []; const cs = Math.cos(b.rot), sn = Math.sin(b.rot), W = b.w * 4 + .5, D = b.d * 4 + .5; const R = hyp(W, D) + 4; for (const c of cellsNear(b.x, b.z, R)) { const dx = c.x - b.x, dz = c.z - b.z, lx = dx * cs - dz * sn, lz = dx * sn + dz * cs; if (Math.abs(lx) < W && Math.abs(lz) < D) { c.b = b; b.cells.push(c); } }
  const fx = b.x + sn * (b.d * 4 + 1), fz = b.z + cs * (b.d * 4 + 1); let q = nearestSeg(fx, fz, 26, g => !RT[g.type].fast && nearOnSeg(g, fx, fz).d < RT[g.type].w / 2 + 9); if (!q && b.plop) q = nearestSeg(b.x, b.z, R + 44, g => !RT[g.type].fast && !g.br); if (q) { b.seg = q.g.id; b.s = q.s; } else b.seg = 0; return !!q;
}
function touchNode(n) { NET.touch ||= new Set(); NET.touch.add(n); }

/* ── parcelles ── */
const cellKey = (x, z) => hk(x, z, 16);
function unhashCell(c) { const a = NET.cells.get(cellKey(c.x, c.z)); if (a) { const i = a.indexOf(c); if (i >= 0) a.splice(i, 1); } }
function* cellsNear(x, z, r) { for (let a = Math.floor((x - r) / 16); a <= Math.floor((x + r) / 16); a++) for (let b = Math.floor((z - r) / 16); b <= Math.floor((z + r) / 16); b++) { const l = NET.cells.get((a + 4096) * 8192 + b + 4096); if (l) yield* l; } }
function genCells(g) {
  g.cells = []; const rt = RT[g.type]; g.nc = 0; if (!rt.zone || g.br) return; const n = g.nc = Math.floor(g.len / 8 + .02), o = (g.len - n * 8) / 2;
  for (const side of [1, -1]) for (let i = 0; i < n; i++) { const p = segAt(g, o + (i + .5) * 8), rx = -p[4] * side, rz = p[3] * side, ang = Math.atan2(-rx, -rz), px = p[0], pz = p[2], py = p[1]; for (let j = 0; j < 4; j++) { const d = rt.w / 2 + j * 8 + 4, c = { g, side, i, j, x: px + rx * d, z: pz + rz * d, y: py, ang, ok: false, zone: 0, b: null }; g.cells.push(c); const k = cellKey(c.x, c.z); let l = NET.cells.get(k); if (!l) NET.cells.set(k, l = []); l.push(c); } }
  NET.cellDirty ||= new Set(); NET.cellDirty.add(g);
}
const cellAt = (g, side, i, j) => g.cells[(side > 0 ? 0 : g.nc * 4) + i * 4 + j];
function sqOverlap(a, b, ha = 3.55, hb = 3.55) { const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz; if (d2 > 2.01 * (ha + hb) ** 2) return false; if (d2 < 36) return true; const c = Math.cos(a.ang - b.ang), s = Math.sin(a.ang - b.ang), ext = Math.abs(c) + Math.abs(s); for (const [q, h1, h2] of [[a, ha, hb], [b, hb, ha]]) { const ca = Math.cos(q.ang), sa = Math.sin(q.ang), u = Math.abs(dx * ca - dz * sa), v = Math.abs(dx * sa + dz * ca); if (u > h1 + h2 * ext || v > h1 + h2 * ext) return false; } return true; }
function inRect(x, z, b, m = 0) { const c = Math.cos(b.rot), s = Math.sin(b.rot), dx = x - b.x, dz = z - b.z; return Math.abs(dx * c - dz * s) < b.w * 4 + m && Math.abs(dx * s + dz * c) < b.d * 4 + m; }
function baseOk(c) {
  if (!owned(c.x, c.z)) return false; if (S.isles) for (const i of S.isles) if (hyp(c.x - i[0], c.z - i[2]) < i[3]) return false; const h = groundH(c.x, c.z); if (h < 1.1 || Math.abs(h - c.y) > 9) return false;
  for (const g of segsNear(c.x, c.z, 12)) { if (g === c.g) continue; const q = nearOnSeg(g, c.x, c.z); if (q.d < RT[g.type].w / 2 + 3.3 && Math.abs(q.y - c.y) < 7) return false; }
  if (c.b) return true; for (const b of bldsNear(c.x, c.z, 12)) if (b.plop && inRect(c.x, c.z, b, 3.2)) return false; return true;
}
function refreshCells(segs) {
  const set = new Set(segs); for (const g of segs) for (const c of g.cells) { } const L = []; for (const g of set) for (const c of g.cells) { c.ok = false; if (baseOk(c)) L.push(c); }
  L.sort((a, b) => (b.b ? 1 : 0) - (a.b ? 1 : 0) || a.j - b.j || a.g.id - b.g.id); for (const c of L) { let ok = true; for (const o of cellsNear(c.x, c.z, 11)) if (o !== c && o.ok && !(o.b && o.b === c.b) && sqOverlap(c, o)) { ok = false; break; } c.ok = ok; if (!ok && !c.b) c.zone = c.zone; }
  EV.emit('cells');
}
function refreshCellsAround(x, z, r) { const s = new Set(); for (const c of cellsNear(x, z, r)) s.add(c.g); if (s.size) refreshCells([...s]); }

/* ── mise à jour différée du réseau ── */
function flushNet() {
  if (NET.touch?.size) {
    const nodes = [...NET.touch].filter(n => S.nodes.has(n.id)); NET.touch.clear(); const segs = new Set(); for (const n of nodes) { calcNode(n); for (const id of n.s) segs.add(S.segs.get(id)); }
    for (const g of segs) { meshSeg(g); g.cells.length && (NET.cellDirty ||= new Set()).add(g); } for (const n of nodes) meshNode(n); NET.propsDirty = true;
  }
  if (NET.cellDirty?.size) { const s = new Set(); for (const g of NET.cellDirty) { if (!S.segs.has(g.id)) continue; s.add(g); for (let q = 0; q <= g.len; q += 24) { const p = segAt(g, q); for (const o of segsNear(p[0], p[2], 48)) if (o.cells.length) s.add(o); } } NET.cellDirty.clear(); refreshCells([...s]); }
  flushChunks();
}
/* géométrie des carrefours : recul de chaque branche */
function legsOf(n) {
  const L = []; for (const id of n.s) { const g = S.segs.get(id), st = g.a === n.id, k = st ? 0 : g.n * 6, s = st ? 1 : -1, dx = g.L[k + 3] * s, dz = g.L[k + 4] * s; L.push({ g, st, dx, dz, a: Math.atan2(dz, dx), h: RT[g.type].w / 2, t: 0 }); }
  return L.sort((p, q) => p.a - q.a);
}
function calcNode(n) {
  const L = n.legs = legsOf(n), m = L.length; n.kind = m === 1 ? 'end' : 'junc'; n.miter = null;
  if (m === 2) { const dot = L[0].dx * L[1].dx + L[0].dz * L[1].dz, r0 = RT[L[0].g.type], r1 = RT[L[1].g.type]; if (r0 === r1 && dot < -.78 && (r0.nb || L[0].st !== L[1].st)) { n.kind = 'thru'; let tx = L[0].dx - L[1].dx, tz = L[0].dz - L[1].dz; const l = hyp(tx, tz); n.miter = [tx / l, tz / l, 1 / Math.max(.6, Math.abs((tx * L[0].dx + tz * L[0].dz) / l))]; } }
  if (n.out) n.kind = 'thru';
  if (n.kind === 'junc') for (let i = 0; i < m; i++) { const A = L[i], B = L[(i + 1) % m]; if (A === B) continue; let th = B.a - A.a; if (th <= 0) th += TAU; let ta, tb; const rad = (RT[A.g.type].sw && RT[B.g.type].sw) ? 4 : 2; if (th < Math.PI - .12) { const s = Math.sin(th), c = Math.cos(th); ta = (B.h + A.h * c) / s + rad; tb = (A.h + B.h * c) / s + rad; } else if (th < Math.PI + .12) { ta = tb = Math.abs(A.h - B.h) * .8 + (m === 2 ? 2 : 1); } else { ta = tb = m === 2 ? Math.min(A.h, B.h) * .6 : 1; } A.t = Math.max(A.t, Math.min(ta, 48)); B.t = Math.max(B.t, Math.min(tb, 48)); }
  for (const l of L) { l.t = Math.min(l.t, l.g.len * .46); if (l.st) l.g.ta = l.t; else l.g.tb = l.t; } n.y0 = n.y;
  const heavy = L.filter(l => RT[l.g.type].big && !RT[l.g.type].fast).length; n.sig = m >= 3 && (heavy >= 1) && L.filter(l => RT[l.g.type].nb || !l.st).length >= 3 && !n.round; if (n.sig) { const a0 = (L.find(l => RT[l.g.type].big) || L[0]).a; for (const l of L) { const d = Math.abs(Math.cos(l.a - a0)); l.ph = d > .7 ? 0 : 1; } } n.jq = n.jq || [];
}

/* ── maillage ── */
const RK = { ASPH: 0, WALK: 1, GRASS: 2, DIRT: 3, CONC: 4, BIKE: 5, BUS: 6, PED: 7 };
class RB { constructor() { this.p = []; this.n = []; this.r = []; this.e = []; this.i = []; }
  v(x, y, z, nx, ny, nz, r0, r1, r2, r3, e0, e1, e2, e3) { const i = this.p.length / 3; this.p.push(x, y, z); this.n.push(nx, ny, nz); this.r.push(r0, r1, r2, r3); this.e.push(e0, e1, e2, e3); return i; }
  q(a, b, c, d) { this.i.push(a, b, c, a, c, d); } }
function sections(rt, br) { // bandes transversales
  if (rt._s?.[br]) return rt._s[br]; const o = [], H = rt.w / 2, A = rt.aw / 2, sw = rt.sw, y = .17, st = (x0, x1, y0, y1, k, u0 = 0, u1 = 0, n = 0, f = 0) => o.push({ x0, x1, y0, y1, k, u0, u1, n, f });
  if (rt.ped) st(-H, H, .05, .05, RK.PED); else if (rt.dirt) st(-H + .6, H - .6, 0, 0, RK.DIRT, 0, 2, 2, 0);
  else { const e = rt.fast ? .8 : 0, N = rt.nf + rt.nb, edge = rt.fast ? 10 : 0;
    if (!rt.med) st(-A, A, 0, 0, RK.ASPH, -e / rt.lw, N + e / rt.lw, N, (rt.nb ? rt.nb : 0) + edge);
    else { const m = rt.med / 2, W = A - m, bl = rt.bus ? rt.lw : 0; st(-A + bl, -m, 0, 0, RK.ASPH, bl ? 1 : -e / rt.lw, rt.nb, rt.nb, edge); st(m, A - bl, 0, 0, RK.ASPH, 0, bl ? rt.nf - 1 : rt.nf + e / rt.lw, rt.nf, edge); if (bl) { st(-A, -A + bl, 0, 0, RK.BUS, 0, 1, 1, 0); st(A - bl, A, 0, 0, RK.BUS, 0, 1, 1, 0); } const mk = rt.fast ? RK.CONC : RK.GRASS, my = rt.fast ? .8 : .2, mx = rt.fast ? .3 : m; st(-mx, -mx, 0, my, RK.CONC); st(-mx, mx, my, my, mk); st(mx, mx, my, 0, RK.CONC); if (rt.fast) { st(-m, -mx, 0, 0, RK.ASPH); st(mx, m, 0, 0, RK.ASPH); } }
    if (rt.b) { st(-A - rt.b, -A, .03, .03, RK.BIKE, 0, 1, 1); st(A, A + rt.b, .03, .03, RK.BIKE, 0, 1, 1); }
    if (sw) { const q = A + rt.b; st(-q, -q, y, 0, RK.CONC); st(-H, -q, y, y, RK.WALK); st(q, q, 0, y, RK.CONC); st(q, H, y, y, RK.WALK); } }
  if (br) { const b = -1.3; for (const s of [-1, 1]) { st(s * H, s * H, -1.3, 1, RK.CONC); st(s * (H - .3), s * (H - .3), .1, 1, RK.CONC); st(s > 0 ? H - .3 : -H, s > 0 ? H : -H + .3, 1, 1, RK.CONC); } st(H * .98, -H * .98, b, b, RK.CONC); } else { const t = sw ? y : rt.dirt ? -.02 : 0, X = rt.dirt ? H - .6 : H; st(-X, -X - .5, t, -2.2, rt.dirt || rt.fast ? RK.DIRT : RK.CONC); st(X, X + .5, t, -2.2, rt.dirt || rt.fast ? RK.DIRT : RK.CONC); }
  (rt._s ||= [])[br] = o; return o;
}
function cut(g, st) { // point et vecteur droite à l’extrémité rognée, sens a→b
  const s = st ? g.ta : g.len - g.tb, p = segAt(g, s).slice(), n = S.nodes.get(st ? g.a : g.b); let rx = -p[4], rz = p[3]; if (n.kind === 'thru' && n.miter && s < .01 + (st ? 0 : 1e9)) { let [mx, mz, k] = n.miter; if (mx * p[3] + mz * p[4] < 0) { mx = -mx; mz = -mz; } rx = -mz * k; rz = mx * k; } return { p, rx, rz };
}
function meshSeg(g) {
  const b = new RB(), rt = RT[g.type], sec = sections(rt, g.br), s0 = g.ta || 0, s1 = g.len - (g.tb || 0), n = g.straight ? Math.max(1, Math.ceil((s1 - s0) / 48)) : Math.max(2, Math.ceil((s1 - s0) / 4)); const A = S.nodes.get(g.a), B = S.nodes.get(g.b), fr = [];
  const cw = (nd, st) => nd.kind === 'junc' && nd.legs.length >= 3 && rt.sw && !nd.round && nd.legs.some(l => l.g !== g && !RT[l.g.type].fast) ? 1 : 0, c0 = cw(A, 1), c1 = cw(B, 0), fl2 = 100 * c0 + 200 * c1 + (rt.lamp ? 1000 : 0) + (rt.nb ? 0 : 2000);
  for (let i = 0; i <= n; i++) { const s = lerp(s0, s1, i / n); if (i === 0 || i === n) { const c = cut(g, i === 0); fr.push([c.p[0], c.p[1], c.p[2], c.rx, c.rz, s]); } else { const p = segAt(g, s); fr.push([p[0], p[1], p[2], -p[4], p[3], s]); } }
  for (const t of sec) { const vert = t.x0 === t.x1; let pa = -1, pb = -1; for (const f of fr) { const nx = vert ? -f[3] * Math.sign(t.x0 || 1) : 0, nz = vert ? -f[4] * Math.sign(t.x0 || 1) : 0, ny = vert ? 0 : 1; const e0 = f[5] - s0, e1 = s1 - f[5], a = b.v(f[0] + f[3] * t.x0, f[1] + t.y0, f[2] + f[4] * t.x0, nx, ny, nz, t.u0, t.n, t.k, t.f + fl2, e0, e1, g.slot, t.x0), c = b.v(f[0] + f[3] * t.x1, f[1] + t.y1, f[2] + f[4] * t.x1, nx, ny, nz, t.u1, t.n, t.k, t.f + fl2, e0, e1, g.slot, t.x1); if (pa >= 0) b.q(pa, pb, c, a); pa = a; pb = c; } }
  if (rt.med && !rt.fast) for (const f of [fr[0], fr[n]]) { const m = rt.med / 2, v = (x, y) => b.v(f[0] + f[3] * x, f[1] + y, f[2] + f[4] * x, f[4], 0, -f[3], 0, 0, RK.CONC, 0, 9, 9, g.slot, x); b.q(v(-m, 0), v(m, 0), v(m, .2), v(-m, .2)); }
  // piles de pont
  if (g.br) { const np = Math.max(1, Math.round(g.len / 34)); for (let i = 0; i < np; i++) { const p = segAt(g, (i + .5) / np * g.len), h = groundH(p[0], p[2]), top = p[1] - 1.2; if (top - h < 2) continue; for (const o of rt.w > 20 ? [-rt.w * .28, rt.w * .28] : [0]) pillar(b, p[0] - p[4] * o, p[2] + p[3] * o, h - 2, top, p[3], p[4], rt.w > 20 ? 1.2 : Math.min(2.6, rt.w * .2), 1.1, g.slot); pillar(b, p[0], p[2], top - 1.4, top, p[3], p[4], rt.w * .42, 1.3, g.slot); } }
  // mobilier
  g.props = []; const add = (k, s, x, dy = 0, ry = 0, sc = 1) => { const p = segAt(g, s); g.props.push([k, p[0] - p[4] * x, p[1] + dy, p[2] + p[3] * x, Math.atan2(-p[3], -p[4]) + ry, sc, g.slot]); };
  if (rt.lamp && s1 - s0 > 14) { const m = Math.max(1, Math.round((s1 - s0) / LAMP)); for (let i = 0; i < m; i++) { const s = s0 + (i + .5) * (s1 - s0) / m; if (rt.med && !rt.medTree) add('lamp2', s, 0, .2, 0); else for (const sd of rt.w > 20 ? [1, -1] : [i % 2 ? 1 : -1]) add('lamp', s, sd * (rt.sw ? rt.aw / 2 + rt.b + .5 : rt.w / 2 - .4), rt.sw ? .17 : 0, sd > 0 ? 0 : Math.PI, rt.ped ? .6 : 1); } g.lampN = m; }
  if (rt.tree || rt.medTree) for (let s = s0 + 7; s < s1 - 5; s += 9) { if (rt.tree) for (const sd of [1, -1]) add('tree', s, sd * (rt.w / 2 - .9), .1, s, .62 + ((s * 7 + sd) % 3) * .05); if (rt.medTree) add('tree', s + 4, 0, .1, s * 2, .72); }
  g.mesh = b; const mid = segAt(g, g.len / 2); setChunk(g, mid[0], mid[2]);
}
function pillar(b, x, z, y0, y1, tx, tz, hw, hl, slot) { const rx = -tz, rz = tx, c = [[-hw, -hl], [hw, -hl], [hw, hl], [-hw, hl]].map(([a, l]) => [x + rx * a + tx * l, z + rz * a + tz * l]); for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4], nx = (p[0] + q[0]) / 2 - x, nz = (p[1] + q[1]) / 2 - z, l = hyp(nx, nz) || 1, v = (o, y) => b.v(o[0], y, o[1], nx / l, 0, nz / l, 0, 0, RK.CONC, 0, 9, 9, slot, 0); b.q(v(p, y0), v(q, y0), v(q, y1), v(p, y1)); } }
function meshNode(n) {
  const L = n.legs; n.mesh = null; n.props = []; if (!L || n.kind === 'thru' && L.length) { setChunk(n, n.x, n.z); return; } const b = new RB();
  const slot = L.length ? L[0].g.slot : 0, lamp = L.some(l => RT[l.g.type].lamp) ? 1000 : 0; const V = (x, y, z, k = RK.ASPH, nx = 0, ny = 1, nz = 0) => b.v(x, y, z, nx, ny, nz, 0, 0, k, lamp, 9, 9, slot, 0);
  if (n.kind === 'end') { const l = L[0], rt = RT[l.g.type], c = cut(l.g, l.st), sg = l.st ? 1 : -1, rx = c.rx * sg, rz = c.rz * sg, dx = -l.dx, dz = -l.dz, H = rt.w / 2 - (rt.dirt ? .6 : 0), A = rt.ped || rt.dirt ? H : rt.aw / 2 + rt.b, N = 10, k = rt.dirt ? RK.DIRT : rt.ped ? RK.PED : RK.ASPH, y = c.p[1] + (rt.ped ? .05 : 0), arc = (r, i) => { const a = i / N * Math.PI, ca = Math.cos(a), sa = Math.sin(a); return [n.x + (rx * ca + dx * sa) * r, n.z + (rz * ca + dz * sa) * r, rx * ca + dx * sa, rz * ca + dz * sa]; }; const ct = V(n.x, y, n.z, k); for (let i = 0; i < N; i++) { const p = arc(A, i), q = arc(A, i + 1); b.i.push(ct, V(q[0], y, q[1], k), V(p[0], y, p[1], k)); const yo = y + (rt.sw ? .17 : 0); if (rt.sw) { const P = arc(H, i), Q = arc(H, i + 1); b.q(V(p[0], yo, p[1], RK.WALK), V(P[0], yo, P[1], RK.WALK), V(Q[0], yo, Q[1], RK.WALK), V(q[0], yo, q[1], RK.WALK)); b.q(V(p[0], y, p[1], RK.CONC, -p[2], 0, -p[3]), V(p[0], yo, p[1], RK.CONC, -p[2], 0, -p[3]), V(q[0], yo, q[1], RK.CONC, -q[2], 0, -q[3]), V(q[0], y, q[1], RK.CONC, -q[2], 0, -q[3])); } const P = arc(H, i), Q = arc(H, i + 1), e = n.br ? -1.3 : -2.2, tp = n.br ? 1 : 0; b.q(V(P[0], yo + tp, P[1], RK.CONC, P[2], 0, P[3]), V(P[0], y + e, P[1], RK.CONC, P[2], 0, P[3]), V(Q[0], y + e, Q[1], RK.CONC, Q[2], 0, Q[3]), V(Q[0], yo + tp, Q[1], RK.CONC, Q[2], 0, Q[3])); } }
  else { const C = V(n.x, n.y, n.z), pts = [], m = L.length;
    for (const l of L) { const rt = RT[l.g.type], c = cut(l.g, l.st), sg = l.st ? 1 : -1; l.c = [c.p[0], c.p[1], c.p[2]]; const p = c.p, tx = p[3] * sg, tz = p[4] * sg; l.tx = tx; l.tz = tz; l.nx = -tz; l.nz = tx; l.A = rt.dirt ? rt.w / 2 - .6 : rt.ped ? rt.w / 2 : rt.aw / 2 + rt.b; l.H = rt.dirt ? rt.w / 2 - .6 : rt.w / 2; }
    const edge = (l, s, h) => [l.c[0] + l.nx * s * h, l.c[2] + l.nz * s * h];
    const corner = (A, B, ha, hb) => { const p = edge(A, 1, ha), q = edge(B, -1, hb); const d = A.tx * B.tz - A.tz * B.tx; let c; if (Math.abs(d) > .12) { const t = ((q[0] - p[0]) * B.tz - (q[1] - p[1]) * B.tx) / d; const u = ((q[0] - p[0]) * A.tz - (q[1] - p[1]) * A.tx) / d; if (t < .5 && u < .5) c = [p[0] + A.tx * Math.max(t, -60), p[1] + A.tz * Math.max(t, -60)]; } c ||= [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; const N = 6, o = []; for (let i = 0; i <= N; i++) { const b2 = bez(p[0], p[1], c[0], c[1], q[0], q[1], i / N); o.push([b2[0], lerp(A.c[1], B.c[1], i / N), b2[1]]); } return o; };
    for (let i = 0; i < m; i++) { const A = L[i], B = L[(i + 1) % m], ra = RT[A.g.type], rb = RT[B.g.type]; const pl = edge(A, -1, A.A), pr = edge(A, 1, A.A), ka = ra.dirt && m === L.filter(l => RT[l.g.type].dirt).length ? RK.DIRT : ra.ped && L.every(l => RT[l.g.type].ped) ? RK.PED : RK.ASPH; const cc = ka ? V(n.x, n.y, n.z, ka) : C; b.i.push(cc, V(pr[0], A.c[1], pr[1], ka), V(pl[0], A.c[1], pl[1], ka));
      const I = corner(A, B, A.A, B.A), O = corner(A, B, A.H, B.H), sw = ra.sw || rb.sw, yo = sw ? .17 : 0; for (let k = 0; k < I.length - 1; k++) { const p = I[k], q = I[k + 1], P = O[k], Q = O[k + 1]; b.i.push(cc, V(q[0], q[1], q[2], ka), V(p[0], p[1], p[2], ka)); if (sw || A.A !== A.H) { const nx = n.x - p[0], nz = n.z - p[2], l = hyp(nx, nz) || 1; b.q(V(p[0], p[1] + yo, p[2], RK.WALK), V(P[0], P[1] + yo, P[2], RK.WALK), V(Q[0], Q[1] + yo, Q[2], RK.WALK), V(q[0], q[1] + yo, q[2], RK.WALK)); b.q(V(p[0], p[1], p[2], RK.CONC, nx / l, 0, nz / l), V(p[0], p[1] + yo, p[2], RK.CONC, nx / l, 0, nz / l), V(q[0], q[1] + yo, q[2], RK.CONC, nx / l, 0, nz / l), V(q[0], q[1], q[2], RK.CONC, nx / l, 0, nz / l)); }
        const nx = P[0] - n.x, nz = P[2] - n.z, l = hyp(nx, nz) || 1, e = n.br ? -1.3 : -2.2, tp = n.br ? 1 : 0; b.q(V(P[0], P[1] + yo + tp, P[2], RK.CONC, nx / l, 0, nz / l), V(P[0], P[1] + e, P[2], RK.CONC, nx / l, 0, nz / l), V(Q[0], Q[1] + e, Q[2], RK.CONC, nx / l, 0, nz / l), V(Q[0], Q[1] + yo + tp, Q[2], RK.CONC, nx / l, 0, nz / l)); } }
    if (n.sig) L.forEach((l, i) => { const rt = RT[l.g.type]; if (!rt.nb && l.st) return; const e = edge(l, -1, l.A + .6); n.props.push(['tl', e[0] + l.tx * 1.2, l.c[1] + .17, e[1] + l.tz * 1.2, Math.atan2(l.tx, l.tz), 1, n, l]); });
  }
  if (n.br) { const h = groundH(n.x, n.z); if (n.y - h > 4) pillar(b, n.x, n.z, h - 2, n.y - .3, 1, 0, 1.8, 1.8, slot); }
  n.mesh = b; setChunk(n, n.x, n.z);
}
const chunkOf = (x, z) => { const t = tileOf(x, z); return t < 0 ? 25 : t; };
function setChunk(o, x, z) { const c = chunkOf(x, z); if (o.chunk != null && o.chunk !== c) { NET.chunks[o.chunk]?.set.delete(o); dirtyChunk(o.chunk); } o.chunk = c; (NET.chunks[c] ||= { set: new Set() }).set.add(o); dirtyChunk(c); }
function unmesh(o) { if (o.chunk != null) NET.chunks[o.chunk]?.set.delete(o); }
function dirtyChunk(c) { if (c != null) NET.dirtyChunks.add(c); }
let roadMat, roadGroup;
function geoFromRB(list) {
  let nv = 0, ni = 0; for (const b of list) { nv += b.p.length / 3; ni += b.i.length; } const P2 = new Float32Array(nv * 3), N2 = new Float32Array(nv * 3), R2 = new Float32Array(nv * 4), E2 = new Float32Array(nv * 4), I2 = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, k = 0; for (const b of list) { P2.set(b.p, v * 3); N2.set(b.n, v * 3); R2.set(b.r, v * 4); E2.set(b.e, v * 4); for (let i = 0; i < b.i.length; i++) I2[k++] = b.i[i] + v; v += b.p.length / 3; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P2, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N2, 3)); g.setAttribute('aR', new THREE.BufferAttribute(R2, 4)); g.setAttribute('aE', new THREE.BufferAttribute(E2, 4)); g.setIndex(new THREE.BufferAttribute(I2, 1)); return g;
}
function flushChunks() {
  if (!NET.dirtyChunks.size) return; for (const c of NET.dirtyChunks) { const ch = NET.chunks[c]; if (!ch) continue; if (ch.mesh) { roadGroup.remove(ch.mesh); ch.mesh.geometry.dispose(); ch.mesh = null; } const l = []; for (const o of ch.set) if (o.mesh) l.push(o.mesh); if (!l.length) continue; const m = new THREE.Mesh(geoFromRB(l), roadMat); m.receiveShadow = true; m.castShadow = true; ch.mesh = m; roadGroup.add(m); }
  NET.dirtyChunks.clear();
}
const ROADTEX = 64; const roadOv = new Uint8Array(ROADTEX * ROADTEX * 4);
function makeRoadMat() {
  const t = new THREE.DataTexture(roadOv, ROADTEX, ROADTEX, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.NearestFilter; t.needsUpdate = true; U.uRoadOv.value = t;
  roadMat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); roadMat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aR,aE; varying vec4 vR,vE; varying vec3 vW,vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=aR; vE=aE; vW=position; vNw=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vR,vE; varying vec3 vW,vNw; uniform float uOverlay,uWet,uUnder,uRoadOvOn,uLamp; uniform sampler2D uRoadOv;${GLSL_SKY}${GLSL_N}${GLSL_CLOUD}
float ln(float x,float w){ float f=fwidth(x); float k=clamp(w/max(f*.75,.0001),0.,1.); return (1.-smoothstep(w*.5,w*.5+max(f*.75,.001),abs(x)))*max(k,.35); }`).replace('#include <color_fragment>', `
float k=floor(vR.z+.5),n=floor(vR.y+.5),F=floor(vR.w+.5); float ow=step(1999.,F); F-=ow*2000.; float lp=step(999.,F); F-=lp*1000.; float cw=floor(F/100.); F-=cw*100.; float ed=floor(F/10.); float ci=F-ed*10.; float u=vR.x,v=vE.x,x=vE.w; vec2 p=vW.xz; float g1=vn(p*.35),g2=vn(p*2.6); vec3 c; float wm=0.; float detail=1.-smoothstep(60.,420.,length(cameraPosition-vW));
if(k<.5){ c=vec3(.088,.091,.098)*(.86+.2*g1+.16*g2*detail); if(n>0.){ float lf=fract(u); c*=1.-.13*exp(-pow((abs(lf-.5)-.24)*8.,2.))*detail; 
   float len=vE.x+vE.y; float c0=step(.5,mod(cw,2.)),c1=step(1.5,cw); float zS=c0*step(vE.x,5.),zE=c1*step(vE.y,5.); float zone=max(zS,zE);
   float lw=.045; float iu=floor(u+.5); float isC=step(.5,ci)*(1.-step(.5,abs(iu-ci))); float inn=step(.5,iu)*step(iu,n-.5); float dash=step(fract(v/6.),.5); 
   if(isC>.5){ wm=max(wm,n>2.5?max(ln(u-iu-.05,lw),ln(u-iu+.05,lw)):ln(u-iu,lw)*dash); } else wm=max(wm,ln(u-iu,lw)*inn*dash);
   if(ed>.5) wm=max(wm,max(ln(u-.0,lw*1.2),ln(u-n,lw*1.2)));
   wm*=1.-zone; float d0=c0>.5?vE.x:99.,d1=c1>.5?vE.y:99.; float dd=min(d0,d1); float zb=step(.7,dd)*step(dd,3.4)*step(.5,fract(x*.95)); 
   float sl=(step(4.1,d1)*step(d1,4.6)*step(ow>.5?-99.:0.,x))+(1.-ow)*(step(4.1,d0)*step(d0,4.6)*step(x,0.)); wm=max(wm,max(zb,sl)); } }
else if(k<1.5){ vec2 q=p*.7; vec2 f=fract(q); float j=smoothstep(.0,.06,min(f.x,f.y)); c=vec3(.42,.40,.365)*(.88+.14*g1+.1*h21(floor(q))*detail)*mix(1.,.82+.18*j,detail); }
else if(k<2.5) c=vec3(.15,.24,.065)*(.75+.5*g2);
else if(k<3.5){ c=vec3(.30,.225,.145)*(.8+.35*g1+.2*g2*detail); if(n>0.) c*=1.-.2*exp(-pow((abs(fract(u)-.5)-.25)*7.,2.)); }
else if(k<4.5) c=vec3(.40,.385,.36)*(.85+.2*g1);
else if(k<5.5){ c=vec3(.10,.25,.17)*(.85+.25*g1); wm=max(ln(u-.03,.06),ln(u-.97,.06)); }
else if(k<6.5){ c=vec3(.23,.075,.055)*(.85+.25*g1); wm=max(ln(u-.02,.04),ln(u-.98,.04)); }
else { vec2 q=p*.9; vec2 f=fract(q+vec2(step(.5,fract(q.y*.5))*.5,0.)); float j=smoothstep(.0,.08,min(f.x,f.y)); c=vec3(.47,.40,.32)*(.85+.2*g1)*mix(1.,.75+.25*j,detail); }
c=mix(c,vec3(.72,.72,.69),wm*(.78-.25*g1)); vec3 V=normalize(cameraPosition-vW); c=mix(c,c*.55,uWet); 
diffuseColor.rgb=c*cloudSh(p); float tot=vE.x+vE.y; float m=max(1.,floor(tot/32.+.5)); float sp=tot/m; float dl=(fract(v/sp)-.5)*sp; float pool=(n>0.||k>.5)&&tot<17.9?.75:.28+.9*exp(-dl*dl/95.); vec3 em=c*vec3(1.,.66,.34)*uNight*lp*pool*1.9*uLamp*(1.-uOverlay);
em+=skyCol(reflect(-V,vec3(0.,1.,0.)))*uWet*(.06+.5*pow(1.-max(V.y,0.),4.))*step(k,.5);
if(uOverlay>.01){ vec3 b=vec3(.30,.32,.34)*(k<.5?.85:1.15); if(uRoadOvOn>.5){ float id=floor(vE.z+.5); vec4 o=texture2D(uRoadOv,(vec2(mod(id,64.),floor(id/64.))+.5)/64.); b=mix(b,o.rgb,o.a); } diffuseColor.rgb=mix(diffuseColor.rgb,b+wm*.1,uOverlay); em+=diffuseColor.rgb*uOverlay*uNight*.35; } if(uUnder>.01) diffuseColor.rgb*=1.-uUnder*.45;
`).replace('#include <normal_fragment_begin>', 'float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=em;');
  };
}

/* ── projet de route (aperçu et construction) ── */
function curvePts(P0, C, P1) { const cx = C ? C.x : (P0.x + P1.x) / 2, cz = C ? C.z : (P0.z + P1.z) / 2; const len = hyp(P1.x - cx, P1.z - cz) + hyp(cx - P0.x, cz - P0.z), n = Math.max(2, Math.ceil(len / 5)), o = []; let s = 0, px = P0.x, pz = P0.z; for (let i = 0; i <= n; i++) { const [x, z] = bez(P0.x, P0.z, cx, cz, P1.x, P1.z, i / n); s += hyp(x - px, z - pz); px = x; pz = z; o.push([x, z, s, i / n]); } return { o, len: s, cx, cz }; }
const segX = (a, b, c, d) => { const r0 = b[0] - a[0], r1 = b[1] - a[1], s0 = d[0] - c[0], s1 = d[1] - c[1], q = r0 * s1 - r1 * s0; if (Math.abs(q) < 1e-6) return null; const t = ((c[0] - a[0]) * s1 - (c[1] - a[1]) * s0) / q, u = ((c[0] - a[0]) * r1 - (c[1] - a[1]) * r0) / q; return t >= -.001 && t <= 1.001 && u >= -.001 && u <= 1.001 ? [t, u] : null; };
function planRoad(type, P0, C, P1, elev = 0) {
  const rt = RT[type], cv = curvePts(P0, C, P1), Q = cv.o, R = { type, ok: true, err: '', len: cv.len, cost: 0, P0, P1, cv, elev, ev: [], kill: new Set() }; const fail = m => { if (R.ok) { R.ok = false; R.err = m; } };
  if (cv.len < 14) fail('Trop court'); const near = new Set(); for (let i = 0; i < Q.length; i += 4) for (const g of segsNear(Q[i][0], Q[i][1], 30)) near.add(g); for (const g of segsNear(P1.x, P1.z, 30)) near.add(g);
  const yAt = (x, z) => { const n = nodeY(x, z, elev); return n.y; }; const ends = [P0, P1];
  for (const g of near) for (let k = 0; k < g.n; k++) { const c = [g.L[k * 6], g.L[k * 6 + 2]], d = [g.L[k * 6 + 6], g.L[k * 6 + 8]]; for (let i = 0; i < Q.length - 1; i++) { const h = segX(Q[i], Q[i + 1], c, d); if (!h) continue; const x = lerp(Q[i][0], Q[i + 1][0], h[0]), z = lerp(Q[i][1], Q[i + 1][1], h[0]), s = lerp(Q[i][2], Q[i + 1][2], h[0]), t = lerp(Q[i][3], Q[i + 1][3], h[0]), gy = lerp(g.L[k * 6 + 1], g.L[k * 6 + 7], h[1]); if (s < 7 || cv.len - s < 7) continue; if (elev > 1 && Math.abs(yAt(x, z) - gy) > 4.6 || g.br && gy - groundH(x, z) > 5.5 && elev < 4) continue; if (!R.ev.some(e => Math.abs(e.s - s) < 9)) R.ev.push({ s, t, x, z }); } }
  R.ev.sort((a, b) => a.s - b.s); const evp = [...ends, ...R.ev]; let water = 0;
  for (const q of Q) { const own = owned(q[0], q[1]); if (!own && !S.sandboxFree) fail('Hors de vos terrains'); const h = groundH(q[0], q[1]); if (h < 1) water++; for (const g of near) { const w = (rt.w + RT[g.type].w) / 2, fast = rt.fast || RT[g.type].fast, r = fast ? 62 : w + 10; if (evp.some(e => hyp(e.x - q[0], e.z - q[1]) < r)) continue; const m = nearOnSeg(g, q[0], q[1]); if (m.d < w - 2.2 && Math.abs(m.y - yAt(q[0], q[1])) < 4.6) fail('Trop près d’une route existante'); } }
  for (let i = 0; i < Q.length; i++) { const q = Q[i]; for (const b of bldsNear(q[0], q[1], rt.w / 2 + 2)) { const a = Math.abs(inRectDist(q[0], q[1], b)); if (rectDist(q[0], q[1], b) < rt.w / 2 - .6) { if (elev > 7 && b.h < elev - 2) continue; if (b.plop) fail('Un bâtiment public gêne'); else R.kill.add(b); } } }
  // découpe et profil
  const cuts = [0, ...R.ev.map(e => e.s), cv.len], st = [0]; for (let i = 0; i < cuts.length - 1; i++) { const L = cuts[i + 1] - cuts[i], n = Math.ceil(L / MAXSEG - .03); if (n > 1) { let p = Math.ceil(L / n / 8 - .01) * 8; if (L - p * (n - 1) < 24) p = L / n; for (let k = 1; k < n; k++) st.push(cuts[i] + p * k); } st.push(cuts[i + 1]); }
  R.st = st.map(s => { let i = 0; while (i < Q.length - 2 && Q[i + 1][2] < s) i++; const a = Q[i], b = Q[i + 1], u = clamp((s - a[2]) / (b[2] - a[2] || 1), 0, 1), t = lerp(a[3], b[3], u), [x, z] = bez(P0.x, P0.z, cv.cx, cv.cz, P1.x, P1.z, t); const m = R.ev.find(e => Math.abs(e.s - s) < .5); let y, br = 0, fix = 0; const ex = m || s === 0 && (P0.node || P0.seg) || s === cv.len && (P1.node || P1.seg); if (ex) { const n = nearestNode(x, z, 7); if (n) { y = n.y; br = n.br; } else { const q = nearestSeg(x, z, 6); if (q) y = q.y; } fix = y != null; } if (y == null) { const q = nodeY(x, z, elev); y = q.y; br = q.br; } return { s, t, x, z, y, br, fix }; });
  const mx = rt.fast ? .1 : .13; for (let it = 0; it < 6; it++) for (let d = 0; d < 2; d++) for (let q = 1; q < R.st.length; q++) { const i = d ? R.st.length - 1 - q : q, a = R.st[d ? i + 1 : i - 1], b = R.st[i]; if (b.fix) continue; const L = Math.abs(a.s - b.s) * mx; b.y = clamp(b.y, a.y - L, a.y + L); }
  let br = 0; for (let i = 0; i < R.st.length - 1; i++) { const a = R.st[i], b = R.st[i + 1], L = b.s - a.s; if (Math.abs(a.y - b.y) / L > .24) fail('Pente trop forte'); if (a.br || b.br) br += L; for (const q of [a, b]) if (!q.fix && !q.br && q.y - groundH(q.x, q.z) > 5) { q.br = 1; } } br = Math.max(br, water * 5);
  R.cost = Math.round((cv.len * rt.c + br * rt.w * 2.4) / 10) * 10; for (const b of R.kill) R.cost += 50; if (!S.sandbox && R.cost > S.money) fail('Fonds insuffisants'); return R;
}
const rectDist = (x, z, b) => { const c = Math.cos(b.rot), s = Math.sin(b.rot), dx = x - b.x, dz = z - b.z, u = Math.max(0, Math.abs(dx * c - dz * s) - b.w * 4), v = Math.max(0, Math.abs(dx * s + dz * c) - b.d * 4); return hyp(u, v); }; const inRectDist = rectDist;
function nodeFor(q) { const n = nearestNode(q.x, q.z, 7); if (n) return n; const m = nearestSeg(q.x, q.z, 6, g => Math.abs(nearOnSeg(g, q.x, q.z).y - q.y) < 4.6); if (m) { if (m.s < 10) return S.nodes.get(m.g.a); if (m.g.len - m.s < 10) return S.nodes.get(m.g.b); return splitSeg(m.g, m.s); } return mkNode(q.x, q.z, q.y, q.br); }
function commitRoad(R, free) {
  if (!R.ok) return null; for (const b of R.kill) removeBuilding(b, true); const { cx, cz } = R.cv, P0 = R.P0, P1 = R.P1, made = []; const ns = R.st.map(q => q.fix || q.s === 0 || q.s === R.cv.len ? nodeFor(q) : mkNode(q.x, q.z, q.y, q.br));
  for (let i = 0; i < ns.length - 1; i++) { const a = ns[i], b = ns[i + 1]; if (a === b) continue; if (a.s.some(id => { const g = S.segs.get(id); return (g.a === b.id || g.b === b.id) && g.len < hyp(a.x - b.x, a.z - b.z) * 1.05; })) continue; const t0 = R.st[i].t, t1 = R.st[i + 1].t; let c; { const f = (p, q, r, t, u) => (1 - t) * (1 - u) * p + ((1 - t) * u + t * (1 - u)) * q + t * u * r; c = [f(P0.x, cx, P1.x, t0, t1), f(P0.z, cz, P1.z, t0, t1)]; } const st = Math.abs((c[0] - a.x) * (b.z - a.z) - (c[1] - a.z) * (b.x - a.x)) / (hyp(b.x - a.x, b.z - a.z) || 1) < .4; if (st) c = [(a.x + b.x) / 2, (a.z + b.z) / 2]; const g = mkSeg(a, b, c[0], c[1], R.type); clearTreesAlong(g); made.push(g.id); }
  if (!free) spend(R.cost, 'roads'); flushNet(); flushTerrain(); return made;
}
function setSegType(g, type, free) {
  if (g.type === type) { if (RT[type].nb === 0) { const n = { a: g.b, b: g.a }; const A = S.nodes.get(g.a), B = S.nodes.get(g.b), old = rmSeg(g, true); const h = mkSeg(B, A, g.cx, g.cz, type, { noflat: 1 }); transferCells(old, [h]); flushNet(); return h; } return null; }
  const A = S.nodes.get(g.a), B = S.nodes.get(g.b), rt = RT[type]; if (rt.w > RT[g.type].w) { for (let s = 0; s <= g.len; s += 6) { const p = segAt(g, s).slice(); for (const b of [...bldsNear(p[0], p[2], rt.w / 2 + 2)]) if (rectDist(p[0], p[2], b) < rt.w / 2 - .6) { if (b.plop) return { err: 'Un bâtiment public gêne' }; removeBuilding(b, true); } } }
  const cost = Math.max(20, Math.round(g.len * (rt.c - RT[g.type].c * .6))); if (!free && !canPay(cost)) return { err: 'Fonds insuffisants' }; if (!free) spend(cost, 'roads'); const zz = g.cells.map(c => [c.side, c.i, c.j, c.zone, c.b]), old = rmSeg(g, true), h = mkSeg(A, B, g.cx, g.cz, type, { name: g.name }); for (const [sd, i, j, z, b] of zz) if (h.nc > i) { const c = cellAt(h, sd, i, j); if (c) c.zone = z; } const bs = new Set(zz.map(q => q[4]).filter(Boolean)); for (const b of bs) if (S.blds.has(b.id)) { if (!relinkBuilding(b) && !b.plop) removeBuilding(b, true); } clearTreesAlong(h); flushNet(); flushTerrain(); return h;
}
function bulldozeSeg(g) { if (g.lockd) return false; const old = rmSeg(g), bl = new Set(old.map(c => c.b).filter(Boolean)); for (const b of S.blds.values()) if (b.seg === g.id) bl.add(b); for (const b of bl) if (S.blds.has(b.id) && !relinkBuilding(b) && !b.plop) removeBuilding(b, true); flushNet(); return true; }
/* giratoire sur un carrefour */
function mergeThru(n) { // fusionne deux tronçons droits de même type de part et d’autre d’un nœud
  if (n.s.length !== 2 || n.out) return null; const [g, h] = n.s.map(id => S.segs.get(id)); if (g.type !== h.type || !g.straight || !h.straight || g.lockd || h.lockd || g.br !== h.br || g.len + h.len > 200) return null; const L = legsOf(n); if (L[0].dx * L[1].dx + L[0].dz * L[1].dz > -.9995) return null; if (!RT[g.type].nb && (g.b === n.id) === (h.b === n.id)) return null;
  const f = g.b === n.id || RT[g.type].nb ? g : h, o = f === g ? h : g, a = f.b === n.id ? f.a : f.b, b = o.a === n.id ? o.b : o.a, A = S.nodes.get(a), B = S.nodes.get(b), old = [...rmSeg(g, true), ...rmSeg(h, true)]; S.nodes.delete(n.id); unmesh(n); dirtyChunk(n.chunk); const q = mkSeg(A, B, (A.x + B.x) / 2, (A.z + B.z) / 2, g.type, { noflat: 1, name: g.name, br: g.br }); q.cov = g.cov; transferCells(old, [q]); return q;
}
function makeRoundabout(n, r) {
  for (let i = 0; i < 6; i++) { const l = legsOf(n).find(l => l.g.len < r + 12); if (!l || !mergeThru(S.nodes.get(l.st ? l.g.b : l.g.a))) break; } const L = legsOf(n); if (L.length < 3) return { err: 'Visez un carrefour à trois branches ou plus' }; if (L.some(l => l.g.len < r + 12)) return { err: 'Branches trop courtes' }; const cost = Math.round(TAU * r * 16); if (!canPay(cost)) return { err: 'Fonds insuffisants' }; const c = { x: n.x, y: n.y, z: n.z }; const ent = [];
  for (const b of [...bldsNear(c.x, c.z, r + 12)]) if (hyp(b.x - c.x, b.z - c.z) < r + 10 + hyp(b.w, b.d) * 4 && rectDist(c.x, c.z, b) < r + 8) { if (b.plop) return { err: 'Un bâtiment public gêne' }; removeBuilding(b, true); } spend(cost, 'roads');
  for (const l of L) { const s = l.st ? r : l.g.len - r, m = splitSeg(l.g, s); const inner = m.s.map(id => S.segs.get(id)).find(g => g.a === n.id || g.b === n.id); rmSeg(inner); m.y = lerp(m.y, c.y, .7); m.round = 1; ent.push(m); } ent.sort((a, b) => Math.atan2(b.z - c.z, b.x - c.x) - Math.atan2(a.z - c.z, a.x - c.x));
  const N = ent.length; for (let i = 0; i < N; i++) { const a = ent[i], b = ent[(i + 1) % N]; let a0 = Math.atan2(a.z - c.z, a.x - c.x), a1 = Math.atan2(b.z - c.z, b.x - c.x); while (a1 >= a0) a1 -= TAU; const k = Math.ceil((a0 - a1) / 1.1); let p = a; for (let q = 1; q <= k; q++) { const an = lerp(a0, a1, q / k), am = lerp(a0, a1, (q - .5) / k), rr = r / Math.cos((a0 - a1) / k / 2); const nx = q === k ? b : mkNode(c.x + Math.cos(an) * r, c.z + Math.sin(an) * r, lerp(a.y, b.y, q / k)); mkSeg(p, nx, c.x + Math.cos(am) * rr, c.z + Math.sin(am) * rr, 'uni', {}).ring = 1; p = nx; } } S.isles = S.isles || []; S.isles.push([c.x, c.y, c.z, r]); NET.propsDirty = true; flushNet(); flushTerrain(); return { ok: 1 };
}
