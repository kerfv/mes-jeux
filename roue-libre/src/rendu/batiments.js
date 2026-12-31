// Les maisons, les monuments et les grands morceaux de ville répétés dans le treillis.
import { M } from './textures.js';
import { lin, ton, fondu } from './geo.js';
import { choix, tirage, mix } from '../hasard.js';
import { L, H, B, E, RC } from '../route.js';

const nuance = (r, c, k = 0.16) => ton(c, 1 - k + r() * k * 2);
const cale = (b, r) => { b.au = (r() * 40) | 0; b.av = (r() * 40) | 0; };
const libere = (b) => { b.au = b.av = 0; };

function pignon(b, w, d, y, h, col, lay, deb = 0.5, mur = null) { // faîtage le long de w (x)
  const x = w / 2 + deb, z = d / 2 + deb, p = (h * deb) / (d / 2);
  b.quad([-x, y - p, z], [x, y - p, z], [x, y + h, 0], [-x, y + h, 0], col, lay);
  b.quad([x, y - p, -z], [-x, y - p, -z], [-x, y + h, 0], [x, y + h, 0], ton(col, 0.92), lay);
  if (mur) { b.tri([w / 2, y, d / 2], [w / 2, y, -d / 2], [w / 2, y + h, 0], mur, 0); b.tri([-w / 2, y, -d / 2], [-w / 2, y, d / 2], [-w / 2, y + h, 0], mur, 0); }
}
function croupe(b, w, d, y, h, col, lay, deb = 0.4, k = 0.5) {
  const x = w / 2 + deb, z = d / 2 + deb, f = Math.max(0, x - z * (k * 2));
  b.quad([-x, y, z], [x, y, z], [f, y + h, 0], [-f, y + h, 0], col, lay); b.quad([x, y, -z], [-x, y, -z], [-f, y + h, 0], [f, y + h, 0], ton(col, 0.92), lay);
  b.tri([x, y, z], [x, y, -z], [f, y + h, 0], ton(col, 0.96), lay); b.tri([-x, y, -z], [-x, y, z], [-f, y + h, 0], ton(col, 0.96), lay);
}
const pyramide = (b, w, y, h, col, lay = M.toit) => { const a = w / 2; b.tri([-a, y, a], [a, y, a], [0, y + h, 0], col, lay); b.tri([a, y, a], [a, y, -a], [0, y + h, 0], ton(col, 0.94), lay); b.tri([a, y, -a], [-a, y, -a], [0, y + h, 0], ton(col, 0.88), lay); b.tri([-a, y, -a], [-a, y, a], [0, y + h, 0], ton(col, 0.94), lay); };
const buisson = (b, r, x, y, z, t, v) => { const c = nuance(r, lin(choix(r, v.arbre)), 0.2); b.tour(x, y, z, [[t * 0.45, 0], [t * 0.95, t * 0.45], [t * 0.8, t * 1.15], [0, t * 1.6]], 6, c, M.jardin, { angle: r() * 3, cols: [ton(c, 0.6), c, ton(c, 1.15)] }); };

// Une maison centrée, façade vers +z. fin = 0 (loin), 1 (détails de toit), 2 (dans la rue : boutiques, balcons…)
export function maison(b, r, w, d, v, fin = 0, forme = null, et = null) {
  forme = forme || tirage(r, v.formes);
  const n = et || v.etages[0] + ((r() * (v.etages[1] - v.etages[0] + 1)) | 0), mur = nuance(r, lin(choix(r, v.murs)), 0.1), toit = nuance(r, lin(choix(r, v.toits)), 0.16);
  const rez = fin === 2 ? 3.6 : 0, grand = v.fenetre === 'haussmann' || v.fenetre === 'brique' || n > 5, lay = grand ? M.grande : M.fenetre;
  let h = n * 3.2 + rez, y0 = rez;
  cale(b, r);
  if (fin === 2) { // rez-de-chaussée : boutique sur la rue
    libere(b); const u = Math.max(1, Math.round(w / 6)) * 6, bt = r() > 0.3;
    b.quad([-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2, rez, d / 2], [-w / 2, rez, d / 2], bt ? nuance(r, [0.85, 0.8, 0.75], 0.2) : ton(mur, 0.8), bt ? M.boutique : M.pierre, [0, 0, u, 3.6]);
    b.quad([w / 2, 0, d / 2], [w / 2, 0, -d / 2], [w / 2, rez, -d / 2], [w / 2, rez, d / 2], ton(mur, 0.6), 0, null, mur); b.quad([-w / 2, 0, -d / 2], [-w / 2, 0, d / 2], [-w / 2, rez, d / 2], [-w / 2, rez, -d / 2], ton(mur, 0.6), 0, null, mur);
    if (bt && r() > 0.35) { const c = nuance(r, lin(choix(r, ['#c9483c', '#e6d9bd', '#3f7f74', '#d9973a', '#6a5a92', '#e8e2d4']))), z = d / 2, q = w / 2 - 0.5; const nb = Math.round((q * 2) / 0.9), p = (q * 2) / nb; for (let i = 0; i < nb; i++) { const cc = i % 2 ? c : [0.86, 0.82, 0.74], x = -q + i * p; b.quad([x, 2.55, z + 1.5], [x + p, 2.55, z + 1.5], [x + p, 3.35, z], [x, 3.35, z], cc, 0); b.quad([x, 2.25, z + 1.5], [x + p, 2.25, z + 1.5], [x + p, 2.55, z + 1.5], [x, 2.55, z + 1.5], ton(cc, 0.85), 0); b.quad([x + p, 2.55, z + 1.48], [x, 2.55, z + 1.48], [x, 3.33, z], [x + p, 3.33, z], ton(cc, 0.4), 0); } }
    cale(b, r);
  }
  const corps = (W, D, a, c, l = lay) => b.boite(-W / 2, a, -D / 2, W / 2, c, D / 2, mur, { l, dessus: false, bas: a > 0.1 ? 0.86 : 0.68 });
  if (forme === 'pignon' || forme === 'croupe' || forme === 'pyramide') {
    corps(w, d, y0, h); const face = forme === 'pignon' && r() > 0.42 && w < d * 1.25, ht = (face ? w : d) * (0.42 + r() * 0.24);
    if (forme === 'pyramide') { const c = Math.min(w, d); b.boite(-c * 0.42, h, -c * 0.42, c * 0.42, h + 4, c * 0.42, mur, { l: lay, dessus: false }); b.boite(-w / 2, h - 0.1, -d / 2, w / 2, h, d / 2, toit, { l: 0, lt: M.toit }); pyramide(b, c * 0.95, h + 4, c * (1.1 + r() * 0.7), toit); }
    else if (forme === 'croupe') croupe(b, w, d, h, d * 0.42, toit, M.toit);
    else if (face) { b.pose(0, 0, 0, Math.PI / 2); pignon(b, d, w, h, ht, toit, M.toit, 0.35, mur); b.sort(); } else pignon(b, w, d, h, ht, toit, M.toit, 0.35, mur);
    libere(b);
    if (fin && !face && forme !== 'pyramide') { // lucarnes et cheminées
      const nb = Math.max(1, Math.round(w / 3.6)); for (let i = 0; i < nb; i++) if (r() > 0.25) { const x = (i + 0.5) * (w / nb) - w / 2, z = d * 0.27; b.pose(x, h + ht * 0.14, z); b.boite(-0.65, 0, -1.6, 0.65, 1.35, 0.5, mur, { l: 0, dessus: false, faces: 'dg' }); b.quad([-0.65, 0, 0.5], [0.65, 0, 0.5], [0.65, 1.35, 0.5], [-0.65, 1.35, 0.5], mur, M.fenetre, [0.4, 0.5, 2.7, 2.6]); b.pose(0, 0, -0.5, Math.PI / 2); pignon(b, 2.3, 1.3, 1.35, 0.7, toit, M.toit, 0.15, mur); b.sort(); b.sort(); }
    }
    if (fin && r() > 0.25) { const x = (r() - 0.5) * w * 0.6, z = -d * 0.15; b.boite(x - 0.45, h, z - 0.4, x + 0.45, h + ht + 1.1, z + 0.4, ton(mur, 0.72), { l: M.pierre, ct: ton(toit, 0.5) }); }
  } else if (forme === 'mansarde') {
    corps(w, d, y0, h); const a = 1.1, k = 3.4; b.boite(-w / 2 - 0.35, h, -d / 2 - 0.35, w / 2 + 0.35, h + 0.4, d / 2 + 0.35, ton(mur, 1.06), { l: 0 });
    const x = w / 2, z = d / 2, y = h + 0.4, X = x - a, Z = z - a, t2 = ton(toit, 0.9);
    b.quad([-x, y, z], [x, y, z], [X, y + k, Z], [-X, y + k, Z], toit, M.toit2); b.quad([x, y, -z], [-x, y, -z], [-X, y + k, -Z], [X, y + k, -Z], t2, M.toit2); b.quad([x, y, z], [x, y, -z], [X, y + k, -Z], [X, y + k, Z], t2, M.toit2); b.quad([-x, y, -z], [-x, y, z], [-X, y + k, Z], [-X, y + k, -Z], t2, M.toit2);
    b.pose(0, y + k, 0); croupe(b, w - a * 2, d - a * 2, 0, 1.5, ton(toit, 1.12), M.toit2, 0.12); b.sort(); libere(b);
    if (fin) { const nb = Math.max(1, Math.round(w / 3)); for (const s of [1, -1]) for (let i = 0; i < nb; i++) { b.pose(((i + 0.5) * w) / nb - w / 2, y + 0.3, 0, s > 0 ? 0 : Math.PI); b.boite(-0.62, 0, Z, 0.62, 2.1, z + 0.05, ton(mur, 1.05), { l: 0, ct: ton(toit, 0.8), faces: 'dg' }); b.quad([-0.62, 0, z + 0.05], [0.62, 0, z + 0.05], [0.62, 2.1, z + 0.05], [-0.62, 2.1, z + 0.05], mur, M.fenetre, [0.35, 0.2, 2.75, 2.9]); b.sort(); } for (const x2 of [-w / 2 + 0.5, w / 2 - 0.5]) if (r() > 0.4) { b.boite(x2 - 0.45, y, -d * 0.3, x2 + 0.45, y + k + 2.6, d * 0.12, ton(mur, 0.85), { l: M.pierre }); for (let i = 0; i < 4; i++) b.boite(x2 - 0.2, y + k + 2.6, -d * 0.27 + i * 0.9, x2 + 0.2, y + k + 3.4, -d * 0.27 + i * 0.9 + 0.4, lin('#b0583a')); } }
  } else if (forme === 'pagode') {
    const t = Math.max(1, n); let W = w * 0.86, D = d * 0.86, y = 0; if (fin === 2) y = rez;
    for (let i = 0; i < t; i++) { b.boite(-W / 2, y, -D / 2, W / 2, y + 3.2, D / 2, mur, { l: M.fenetre, dessus: false }); y += 3.1; const o = 1.35, X = W / 2 + o, Z = D / 2 + o, x = W / 2 - 0.9, z = D / 2 - 0.9, h1 = i === t - 1 ? 0.1 : 1.15, u = 0.42; const c2 = ton(toit, 0.86), hh = y + 1.25;
      b.quad([-X, y - u * 0, Z], [X, y, Z], [x, hh, z], [-x, hh, z], toit, M.toit2); b.quad([X, y, -Z], [-X, y, -Z], [-x, hh, -z], [x, hh, -z], c2, M.toit2); b.quad([X, y, Z], [X, y, -Z], [x, hh, -z], [x, hh, z], c2, M.toit2); b.quad([-X, y, -Z], [-X, y, Z], [-x, hh, z], [-x, hh, -z], c2, M.toit2);
      b.quad([-X, y - 0.02, -Z], [X, y - 0.02, -Z], [X, y - 0.02, Z], [-X, y - 0.02, Z], [0.09, 0.05, 0.03], M.bois);
      if (i === t - 1) { b.pose(0, hh, 0); pignon(b, x * 2 - 0.4, z * 2, 0, z * 0.85, toit, M.toit2, 0.55, mur); b.boite(-x, z * 0.85 - 0.1, -0.22, x, z * 0.85 + 0.35, 0.22, ton(toit, 0.6)); b.sort(); } y = hh - h1 * 0.6; W *= 0.88; D *= 0.88; }
    libere(b);
  } else if (forme === 'cube' || forme === 'coupole' || forme === 'voute') {
    corps(w, d, y0, h); libere(b); const c = forme === 'cube' ? ton(mur, 1.04) : mur;
    b.quad([-w / 2, h, d / 2], [w / 2, h, d / 2], [w / 2, h, -d / 2], [-w / 2, h, -d / 2], ton(c, 0.92), 0);
    for (const [x0, z0, x1, z1] of [[-w / 2, d / 2 - 0.35, w / 2, d / 2], [-w / 2, -d / 2, w / 2, -d / 2 + 0.35], [-w / 2, -d / 2, -w / 2 + 0.35, d / 2], [w / 2 - 0.35, -d / 2, w / 2, d / 2]]) b.boite(x0, h, z0, x1, h + 0.75, z1, c, { bas: 0.95 });
    if (forme === 'cube' && r() > 0.45) { const a = w * (0.3 + r() * 0.25), e = d * 0.4, x = (r() - 0.5) * (w - a), hh = 2.8 + r() * 2.5; b.boite(x - a / 2, h, -d / 2 + 0.1, x + a / 2, h + hh, -d / 2 + e, nuance(r, mur, 0.08), { l: M.fenetre, ct: ton(c, 0.95) }); }
    if (forme === 'cube' && fin && r() > 0.6) for (let i = 0; i < 3; i++) buisson(b, r, (r() - 0.5) * w * 0.7, h, d * 0.2 + r(), 0.7, v);
    if (forme === 'cube' && fin && v.fenetre === 'arabe') { for (let i = 0; i < Math.round(w / 1.4); i++) b.boite(-w / 2 + i * 1.4 + 0.1, h + 0.75, d / 2 - 0.35, -w / 2 + i * 1.4 + 0.8, h + 1.35, d / 2, c); }
    if (forme === 'coupole') { const R = Math.min(w, d) * 0.4, t = lin(choix(r, v.toits)); b.tour(0, h, 0, [[R * 1.05, 0], [R * 1.05, 1], [R, 1.1], [R * 0.93, R * 0.45 + 1], [R * 0.7, R * 0.8 + 1], [R * 0.36, R + 1], [0, R * 1.08 + 1]], 12, t, 0, { cols: [mur, mur, t, t, ton(t, 1.05), ton(t, 1.1)] }); }
    if (forme === 'voute') { const R = d / 2; let a0 = 0; for (let i = 1; i <= 7; i++) { const a1 = (i / 7) * Math.PI; b.quad([-w / 2, h + Math.sin(a0) * R * 0.7, Math.cos(a0) * R], [w / 2, h + Math.sin(a0) * R * 0.7, Math.cos(a0) * R], [w / 2, h + Math.sin(a1) * R * 0.7, Math.cos(a1) * R], [-w / 2, h + Math.sin(a1) * R * 0.7, Math.cos(a1) * R], toit, M.crepi); for (const s of [1, -1]) b.tri(...(s > 0 ? [[w / 2, h, 0], [w / 2, h + Math.sin(a0) * R * 0.7, Math.cos(a0) * R].reverse().reverse(), [w / 2, h + Math.sin(a1) * R * 0.7, Math.cos(a1) * R]] : [[-w / 2, h, 0], [-w / 2, h + Math.sin(a1) * R * 0.7, Math.cos(a1) * R], [-w / 2, h + Math.sin(a0) * R * 0.7, Math.cos(a0) * R]]), mur, 0); a0 = a1; } }
  } else { // plat, gradins : immeubles
    const et2 = forme === 'gradins' ? 3 : 1; let W = w, D = d, a = y0; const hh = forme === 'gradins' ? h * 1.6 : h;
    for (let i = 0; i < et2; i++) { const c = a + (hh - y0) / et2; corps(W, D, a, c); b.boite(-W / 2 - 0.3, c - 0.2, -D / 2 - 0.3, W / 2 + 0.3, c + 0.55, D / 2 + 0.3, ton(mur, 0.9), { ct: ton(toit, 0.8) }); a = c + 0.5; W *= 0.74; D *= 0.74; }
    libere(b); h = a;
    if (forme === 'plat') { if (r() > 0.55) { b.boite(-w * 0.38, h - 0.1, -d * 0.38, w * 0.38, h + 0.12, d * 0.38, [1, 1, 1], { l: M.jardin, lt: M.jardin }); if (fin) for (let i = 0; i < 4; i++) buisson(b, r, (r() - 0.5) * w * 0.6, h, (r() - 0.5) * d * 0.6, 0.6 + r() * 0.6, v); }
      if (v.fenetre === 'brique' && r() > 0.45) { const x = (r() - 0.5) * w * 0.4, c = lin('#7a4f36'); if (fin) for (const s of [-0.9, 0.9]) for (const q of [-0.9, 0.9]) b.boite(x + s - 0.1, h, q - 0.1, x + s + 0.1, h + 2.2, q + 0.1, [0.05, 0.05, 0.05]); b.tour(x, h + 2.1, 0, [[1.5, 0], [1.5, 2.8], [1.6, 2.8], [0, 4]], 9, c, M.bois, { cols: [c, c, ton(c, 0.6)] }); } else if (r() > 0.5) b.boite(-w * 0.2, h, -d * 0.25, w * 0.12, h + 2.4, d * 0.1, ton(mur, 0.8), { ct: ton(toit, 0.8) }); }
  }
  if (fin === 2) { // balcons fleuris, enseignes
    for (let e = 0; e < n && e < 4; e++) if (r() > 0.62 && forme !== 'pagode') { const x = (r() - 0.5) * (w - 3), y = rez + e * 3.2 + 0.25; b.boite(x - 1.2, y - 0.2, d / 2, x + 1.2, y, d / 2 + 0.9, ton(mur, 0.8), { dessous: true }); b.boite(x - 1.2, y, d / 2 + 0.78, x + 1.2, y + 0.45, d / 2 + 0.95, [1, 1, 1], { l: M.jardin, lt: M.jardin }); const c = lin(choix(r, ['#e0486a', '#f0a03a', '#f2efe4', '#a05ac0', '#e8593a'])); for (let i = 0; i < 6; i++) { const q = x - 1.1 + r() * 2.2; b.boite(q - 0.11, y + 0.42, d / 2 + 0.76, q + 0.11, y + 0.64, d / 2 + 0.98, c, { bas: 0.9 }); } }
    if (r() > 0.55) { const s = r() > 0.5 ? 1 : -1, x = s * (w / 2 - 0.6), c = nuance(r, lin(choix(r, ['#b8402f', '#2f6f78', '#d9a53a', '#5a4a86', '#3f7a4a']))); b.boite(x - 0.06, 4.1, d / 2, x + 0.06, 5.5, d / 2 + 1.1, c, { bas: 1, dessous: true }); b.boite(x - 0.08, 4.5, d / 2 + 0.25, x + 0.08, 5.1, d / 2 + 0.85, [0.9, 0.86, 0.75], { bas: 1 }); }
  }
  return h;
}

// ---------- Monuments ----------
const fleche = (b, x, y, z, w, h, hp, mur, toit, fin = 1) => { b.pose(x, y, z); b.boite(-w / 2, 0, -w / 2, w / 2, h, w / 2, mur, { l: M.arcade, dessus: false }); b.boite(-w / 2 - 0.4, h, -w / 2 - 0.4, w / 2 + 0.4, h + 0.7, w / 2 + 0.4, ton(mur, 1.08)); pyramide(b, w * 1.06, h + 0.7, hp, toit, M.toit2); if (fin) for (const s of [-1, 1]) for (const q of [-1, 1]) { b.pose((s * w) / 2, h + 0.7, (q * w) / 2); pyramide(b, w * 0.24, 0, hp * 0.32, toit, 0); b.sort(); } b.sort(); };
export const REPERES = {
  eglise(b, r, v) { const p = lin(v.pierre), t = nuance(r, lin(choix(r, v.toits))), c = lin(v.cuivre); b.boite(-7, 0, -18, 7, 15, 12, p, { l: M.arcade, dessus: false }); b.pose(0, 0, -3, Math.PI / 2); pignon(b, 30, 14, 15, 11, t, M.toit, 0.5, p); b.sort(); b.boite(-14, 0, -8, 14, 13, 1, p, { l: M.arcade, dessus: false }); b.pose(0, 0, -3.5); pignon(b, 28, 9, 13, 8, t, M.toit, 0.4, p); b.sort(); fleche(b, -6.5, 0, 14, 7, 27, 19, p, c); fleche(b, 6.5, 0, 14, 7, 30, 21, p, c); b.boite(-3.5, 0, 12, 3.5, 21, 16, p, { l: M.arcade }); },
  clocher(b, r, v) { const p = lin(v.pierre), c = lin(v.cuivre); fleche(b, 0, 0, 0, 8, 32, 7, p, c); b.pose(0, 32, 0); b.boite(-2.6, 0, -2.6, 2.6, 10, 2.6, p, { l: M.arcade, dessus: false }); pyramide(b, 6, 10, 20, c, M.toit2); b.sort(); for (let i = 0; i < 3; i++) { b.pose(-9 + i * 9, 0, 9); maison(b, r, 8, 8, v, 0); b.sort(); } },
  dome(b, r, v) { const p = lin(v.pierre), c = lin(v.cuivre); b.boite(-15, 0, -15, 15, 13, 15, p, { l: M.arcade, ct: ton(p, 0.9) }); for (const [x, z] of [[-12, -12], [12, -12], [-12, 12], [12, 12]]) b.tour(x, 13, z, [[2.4, 0], [2.4, 5], [2.6, 5], [2.2, 7], [1.2, 8.4], [0, 9.4]], 8, c, 0, { cols: [p, p, c, c, c] }); b.tour(0, 13, 0, [[11, 0], [11, 9], [11.8, 9], [11.8, 10], [11.2, 10], [10.4, 15], [8, 19.4], [4.4, 22.2], [2, 22.8], [2, 26], [2.4, 26], [0, 30]], 18, c, 0, { uvTour: 126, cols: [p, p, ton(p, 1.1), ton(p, 1.1), c, c, ton(c, 1.06), ton(c, 1.1), p, p, c], lays: [M.arcade, 0, 0, 0, M.toit2, M.toit2, M.toit2, 0, 0, 0, 0] }); },
  verriere(b, r, v) { const p = lin(v.pierre), g = lin('#9fc4cf'); b.boite(-10, 0, -20, 10, 7, 20, p, { l: M.arcade }); const R = 10; let a0 = 0; for (let i = 1; i <= 8; i++) { const a1 = (i / 8) * Math.PI, q = (a) => [Math.cos(a) * R, 7 + Math.sin(a) * R * 0.8]; const [x0, y0] = q(a0), [x1, y1] = q(a1); for (let z = -20; z < 20; z += 5) b.quad([x0, y0, z + 5], [x0, y0, z + 0.4], [x1, y1, z + 0.4], [x1, y1, z + 5], ton(g, 0.62 + ((i + z) % 3) * 0.14), M.crepi); b.quad([x0 * 1.01, y0 + 0.12, 20], [x0 * 1.01, y0 + 0.12, -20], [x0 * 1.01, y0 + 0.4, -20], [x0 * 1.01, y0 + 0.4, 20], [0.8, 0.78, 0.7], 0); a0 = a1; } for (const z of [20, -20]) for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI, c = ((i + 1) / 8) * Math.PI, A = [Math.cos(a) * R, 7 + Math.sin(a) * R * 0.8, z], C = [Math.cos(c) * R, 7 + Math.sin(c) * R * 0.8, z]; if (z > 0) b.tri([0, 7, z], A, C, ton(g, 0.7), 0); else b.tri([0, 7, z], C, A, ton(g, 0.7), 0); } },
  eiffel(b, r, v) { const f = lin('#6f5a4a'); const arete = (x, z) => [[13, 0], [8, 14], [4.4, 30], [2, 52], [0.9, 78]].map(([q, y]) => [x * q, y, z * q]); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const a = arete(x, z); for (let i = 0; i < 4; i++) { const [p, q] = [a[i], a[i + 1]], e = 2.4 * (1 - i * 0.21), e2 = 2.4 * (1 - (i + 1) * 0.21); const c = (o, k) => [[o[0] - k / 2, o[1], o[2] + k / 2], [o[0] + k / 2, o[1], o[2] + k / 2], [o[0] + k / 2, o[1], o[2] - k / 2], [o[0] - k / 2, o[1], o[2] - k / 2]]; const A = c(p, e), D = c(q, e2); for (let j = 0; j < 4; j++) b.quad(A[j], A[(j + 1) % 4], D[(j + 1) % 4], D[j], ton(f, 0.8 + (j % 2) * 0.25), M.paroi); } } b.boite(-10, 13, -10, 10, 15.5, 10, f); b.boite(-6, 29, -6, 6, 31, 6, f); b.boite(-1.6, 76, -1.6, 1.6, 80, 1.6, f); b.pose(0, 80, 0); pyramide(b, 1.6, 0, 14, f, 0); b.sort(); for (let i = 0; i < 10; i++) buisson(b, r, (r() - 0.5) * 34, 0, (r() - 0.5) * 34, 1.6 + r(), v); },
  pagode(b, r, v) { const t = lin(v.toits[0]), m = lin(v.cuivre); b.boite(-9, 0, -9, 9, 2, 9, lin(v.pierre), { l: M.pierre }); let W = 12, y = 2; for (let i = 0; i < 5; i++) { b.boite(-W / 2, y, -W / 2, W / 2, y + 4, W / 2, i ? m : lin('#7d4a34'), { l: M.fenetre, dessus: false }); y += 4; const X = W / 2 + 2.6, x = W / 2 - 0.8; b.quad([-X, y, X], [X, y, X], [x, y + 2, x], [-x, y + 2, x], t, M.toit2); b.quad([X, y, -X], [-X, y, -X], [-x, y + 2, -x], [x, y + 2, -x], t, M.toit2); b.quad([X, y, X], [X, y, -X], [x, y + 2, -x], [x, y + 2, x], t, M.toit2); b.quad([-X, y, -X], [-X, y, X], [-x, y + 2, x], [-x, y + 2, -x], t, M.toit2); b.quad([-X, y, -X], [X, y, -X], [X, y, X], [-X, y, X], [0.08, 0.04, 0.03], M.bois); y += 1.6; W *= 0.86; } b.pose(0, y, 0); pyramide(b, W * 1.6, 0, 5, t, M.toit2); b.tour(0, 4, 0, [[0.4, 0], [0.4, 3], [0.9, 3.4], [0.3, 4], [0.7, 5], [0, 9]], 6, lin('#c9a04a')); b.sort(); for (let i = 0; i < 6; i++) buisson(b, r, (r() - 0.5) * 24, 0, 11 + r() * 4, 1.6 + r(), v); },
  torii(b, r, v) { const m = lin('#d1432c'); for (const s of [-1, 1]) b.tour(s * 7, 0, 0, [[1, 0], [0.8, 15]], 8, m); b.boite(-10.5, 14.4, -0.9, 10.5, 16.2, 0.9, m, { bas: 0.9, ct: [0.05, 0.05, 0.06], dessous: true }); b.boite(-11.5, 16.2, -1.2, 11.5, 17, 1.2, [0.05, 0.05, 0.06]); b.boite(-8.5, 11, -0.5, 8.5, 12.2, 0.5, m, { dessous: true }); for (let i = 0; i < 12; i++) buisson(b, r, (r() - 0.5) * 26, 0, (r() - 0.5) * 26, 1.5 + r() * 1.4, v); },
  chateau(b, r, v) { const p = lin(v.pierre), m = lin(v.murs[0]); b.boite(-15, 0, -13, 15, 8, 13, p, { l: M.pierre }); if (v.fenetre === 'shoji') { let W = 24, y = 8; for (let i = 0; i < 4; i++) { b.pose(0, y, 0); maison(b, r, W, W * 0.8, { ...v, murs: ['#efe7d6'] }, 0, 'pagode', 1); b.sort(); y += 4.1; W *= 0.76; } } else { for (const [x, z] of [[-15, -13], [15, -13], [-15, 13], [15, 13]]) b.tour(x, 0, z, [[4, 0], [3.7, 15], [4.4, 15], [4.4, 17], [0, 18]], 10, m, 0, { cols: [m, m, ton(m, 1.06), m] }); for (let i = 0; i < 12; i++) b.boite(-14 + i * 2.4, 8, 12, -12.8 + i * 2.4, 9.6, 13, m); b.boite(-7, 8, -7, 7, 20, 7, m, { l: M.fenetre }); } },
  minaret(b, r, v) { const m = lin(v.murs[1]), c = lin(v.cuivre); b.boite(-4, 0, -4, 4, 34, 4, m, { l: M.arcade, ct: m }); b.boite(-4.5, 28, -4.5, 4.5, 30, 4.5, c); b.boite(-4.7, 34, -4.7, 4.7, 35, 4.7, ton(m, 1.08)); for (let i = 0; i < 5; i++) for (const s of [-4.2, 4.2]) { b.boite(-4.6 + i * 2.05, 35, s - 0.4, -3.6 + i * 2.05, 36.4, s + 0.4, m); b.boite(s - 0.4, 35, -4.6 + i * 2.05, s + 0.4, 36.4, -3.6 + i * 2.05, m); } b.boite(-1.9, 35, -1.9, 1.9, 42, 1.9, m, { l: M.fenetre }); b.tour(0, 42, 0, [[1.9, 0], [2.1, 1], [1.4, 2.4], [0, 3.4]], 10, c); b.tour(0, 45, 0, [[0.12, 0], [0.12, 3], [0.4, 3.3], [0, 4]], 6, lin('#e0b04a')); for (let i = 0; i < 4; i++) { b.pose(-12 + i * 8, 0, 11); maison(b, r, 7.4, 8, v, 0); b.sort(); } },
  gratteciel(b, r, v) { const m = nuance(r, lin(choix(r, v.murs)), 0.1), W = 17 + r() * 6; let y = 0, w = W; const c = lin(v.cuivre); cale(b, r); for (const [k, h] of [[1, 26 + r() * 12], [0.78, 16 + r() * 14], [0.56, 12 + r() * 9], [0.34, 7]]) { w = W * k; b.boite(-w / 2, y, -w / 2, w / 2, y + h, w / 2, m, { l: M.grande, ct: ton(m, 0.7), bas: 0.9 }); y += h; b.boite(-w / 2 - 0.4, y - 0.8, -w / 2 - 0.4, w / 2 + 0.4, y + 0.4, w / 2 + 0.4, ton(m, 1.15), { ct: ton(m, 0.7) }); } libere(b); b.pose(0, y, 0); pyramide(b, w, 0, 9, c, M.toit2); b.tour(0, 8, 0, [[0.3, 0], [0, 12]], 5, c); b.sort(); },
  chapelle(b, r, v) { const m = [0.97, 0.96, 0.92], c = lin(v.cuivre); b.boite(-6, 0, -9, 6, 8, 9, m, { l: M.crepi }); b.tour(0, 8, -1, [[4.6, 0], [4.6, 2.6], [4.8, 2.7], [4.4, 5], [3.2, 6.8], [1.5, 7.9], [0, 8.2]], 14, c, 0, { cols: [m, m, c, c, ton(c, 1.1), ton(c, 1.15)] }); b.boite(-3.4, 8, 7.6, 3.4, 13.4, 9, m); b.boite(-1, 13.4, 7.8, 1, 16, 8.8, m); b.boite(-0.7, 9.4, 9, 0.7, 12, 9.1, c); for (let i = 0; i < 5; i++) { b.pose(-13 + i * 6.5, 0, -14); maison(b, r, 6, 6.5, v, 0); b.sort(); } },
  moulin(b, r, v) { const m = [0.97, 0.96, 0.92]; b.tour(0, 0, 0, [[5, 0], [4.3, 11], [4.8, 11], [0, 16]], 12, m, 0, { cols: [m, m, lin('#8a6a48')], lays: [0, 0, M.bois] }); const p = lin('#7a5a3c'); b.pose(0, 11, 5); for (let i = 0; i < 6; i++) { const a = i * 1.0472 + 0.2, c = Math.cos(a), s = Math.sin(a); b.quad([c * 0.4 - s * 0.2, s * 0.4 + c * 0.2, 0], [c * 0.4 + s * 0.2, s * 0.4 - c * 0.2, 0], [c * 9 + s * 0.2, s * 9 - c * 0.2, 0], [c * 9 - s * 0.2, s * 9 + c * 0.2, 0], p); b.quad([c * 3, s * 3, 0.1], [c * 9, s * 9, 0.1], [c * 9 - s * 2, s * 9 + c * 2, 0.1], [c * 3 - s * 1.2, s * 3 + c * 1.2, 0.1], [0.92, 0.88, 0.78]); } b.sort(); for (let i = 0; i < 5; i++) buisson(b, r, (r() - 0.5) * 24, 0, (r() - 0.5) * 24, 1.2, v); },
  phare(b, r, v) { const R = lin('#c9402f'), W = [0.93, 0.93, 0.92]; b.tour(0, 0, 0, [[4.4, 0], [4, 7], [3.6, 14], [3.2, 21], [2.8, 28], [3.8, 28], [3.8, 29.4], [2, 29.4], [2, 33], [2.6, 33], [0, 36.5]], 14, W, 0, { cols: [W, R, W, R, W, W, W, lin('#ffd98a'), R, R] }); for (let i = 0; i < 4; i++) { b.pose(-11 + i * 7, 0, -10); maison(b, r, 6.4, 7, v, 0); b.sort(); } },
  fusee(b, r, v) { const W = [0.9, 0.9, 0.93], R = lin('#ff7a4a'); b.tour(0, 4, 0, [[2.6, 0], [4, 8], [4.2, 20], [3.2, 30], [1.4, 37], [0, 41]], 14, W, 0, { cols: [R, W, W, R, R] }); for (let i = 0; i < 3; i++) { b.pose(0, 0, 0, i * 2.094); b.quad([-0.3, 0, 7.5], [0.3, 0, 7.5], [0.3, 14, 3.6], [-0.3, 14, 3.6], R); b.quad([-0.3, 0, 7.5], [-0.3, 14, 3.6], [-0.3, 5, 3], [-0.3, 3, 4], R); b.quad([0.3, 3, 4], [0.3, 5, 3], [0.3, 14, 3.6], [0.3, 0, 7.5], R); b.sort(); } b.boite(-10, 0, -10, 10, 1, 10, lin(v.pierre)); },
};

// ---------- Morceaux de ville (repère local : x en travers, y vers le dehors, z le long) ----------
// Quartier posé sur le dessus d'une poutre — et, retourné, accroché dessous.
export function quartier(b, r, v, lg, fin, monuments) {
  const X = B / 2 - 5, places = [];
  b.quad([-B / 2, 0, lg / 2], [B / 2, 0, lg / 2], [B / 2, 0, -lg / 2], [-B / 2, 0, -lg / 2], ton(lin(v.pierre), 0.75), M.pave, [0, 0, B, lg]);
  for (const s of [-1, 1]) { b.boite(s < 0 ? -B / 2 - 1 : B / 2 - 0.8, -3, -lg / 2, s < 0 ? -B / 2 + 0.8 : B / 2 + 1, 1.3, lg / 2, ton(lin(v.pierre), 1.12), { l: 0 }); for (let z = -lg / 2 + 5; z < lg / 2; z += fin ? 9 : 15) buisson(b, r, s * (B / 2 - 3), 0, z + r() * 3, 1.5 + r() * 0.8, v); }
  for (let i = 0; i < monuments; i++) { const z = -lg / 2 + ((i + 0.5) * lg) / monuments + (r() - 0.5) * 24, x = (r() - 0.5) * 22; b.pose(x, 0, z, ((r() * 4) | 0) * 1.5708); REPERES[choix(r, v.reperes)](b, r, v); b.sort(); places.push([x, z, 23]); }
  for (let i = 0; i < 3; i++) { const z = (r() - 0.5) * lg * 0.9, x = (r() > 0.5 ? 1 : -1) * 18; if (places.some((p) => Math.hypot(p[0] - x, p[1] - z) < 34)) continue; places.push([x, z, 12]); b.boite(x - 11, 0, z - 11, x + 11, 0.4, z + 11, [1, 1, 1], { l: M.jardin, lt: M.jardin }); for (let k = 0; k < 9; k++) buisson(b, r, x + (r() - 0.5) * 18, 0.3, z + (r() - 0.5) * 18, 1.4 + r() * 1.6, v); }
  const rangs = [-29, -16, -3, 10, 23];
  for (const x0 of rangs) { let z = -lg / 2 + 1; const flip = r() > 0.5; while (z < lg / 2 - 7) { const w = 7 + r() * 7, d = 10.5 + r() * 2.5, zc = z + w / 2, x = x0 + 3 + (r() - 0.5) * 2; z += w + (r() > 0.86 ? 4 : 0.15); if (z > lg / 2 || places.some((p) => Math.abs(p[0] - x) < p[2] - 3 && Math.abs(p[1] - zc) < p[2] - 1)) continue; b.pose(Math.max(-X + 5, Math.min(X - 5, x)), 0, zc, flip ? 1.5708 : -1.5708); maison(b, r, w, d, v, fin); b.sort(); } }
}
// Flanc d'une poutre : grandes arcades, contreforts, petits balcons-jardins (y = vers le dehors, x = vers le haut)
export function flanc(b, r, v, lg) {
  const c = lin(v.cote), h = E / 2;
  b.pose(0, 0, 0); // face dans le plan y=0, hauteur le long de x : on dresse un mur
  const mur = (y, x0, x1, l, col, haut) => b.quad([x0, y, -lg / 2], [x0, y, lg / 2], [x1, y, lg / 2], [x1, y, -lg / 2], col, l, [0, 0, Math.round(lg / 14) * 14, haut]);
  mur(0, h - 24, h, M.arcade, c, 24); mur(0, -h, h - 24, M.arcade, ton(c, 0.8), 28);
  const barre = (x0, x1, y, z0, z1, col, l = 0) => { b.quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], col, l); b.quad([x1, 0, z0], [x1, y, z0], [x1, y, z1], [x1, 0, z1].slice(), ton(col, 1.1), l); b.quad([x0, y, z0], [x0, 0, z0], [x0, 0, z1], [x0, y, z1], ton(col, 0.5), l); b.quad([x0, 0, z1], [x1, 0, z1], [x1, y, z1], [x0, y, z1], ton(col, 0.8), l); b.quad([x0, y, z0], [x1, y, z0], [x1, 0, z0], [x0, 0, z0], ton(col, 0.8), l); };
  barre(h - 1.6, h + 0.2, 1.5, -lg / 2, lg / 2, ton(c, 1.25)); barre(h - 25, h - 23.6, 1.1, -lg / 2, lg / 2, ton(c, 1.1)); barre(-h, -h + 2, 1.3, -lg / 2, lg / 2, ton(c, 0.9));
  for (let z = -lg / 2; z <= lg / 2; z += 28) barre(-h, h - 1.6, 1.8, z - 1.4, z + 1.4, ton(c, 0.95), M.pierre);
  for (let i = 0; i < lg / 7; i++) { const w = 6 + r() * 9, hh = 5 + r() * 8, x = -h + 2 + r() * (h * 0.95), z = (r() - 0.5) * (lg - 16), d = 2 + r() * 3.4, m = nuance(r, lin(choix(r, v.murs)), 0.12); b.pose(0, 0, z); cale(b, r); const u = Math.max(1, Math.round(w / 3)) * 3, q = Math.max(1, Math.round(hh / 3.2)) * 3.2; b.quad([x, d, -w / 2], [x, d, w / 2], [x + hh, d, w / 2], [x + hh, d, -w / 2], m, M.fenetre, [0, 0, u, q]); libere(b); b.quad([x + hh, 0, -w / 2], [x + hh, d, -w / 2], [x + hh, d, w / 2], [x + hh, 0, w / 2], [1.2, 1.2, 1.2], M.jardin); b.quad([x, d, -w / 2], [x, 0, -w / 2], [x, 0, w / 2], [x, d, w / 2], ton(m, 0.3), 0); b.quad([x, 0, w / 2], [x + hh, 0, w / 2], [x + hh, d, w / 2], [x, d, w / 2], ton(m, 0.7), 0); b.quad([x, d, -w / 2], [x + hh, d, -w / 2], [x + hh, 0, -w / 2], [x, 0, -w / 2], ton(m, 0.7), 0); b.sort(); }
  b.sort();
}
// Façade d'une tour : z = la hauteur (vers le bas de la tour), x = la largeur, y = vers le dehors
export function facade(b, r, v, ht, sorte) {
  const c = lin(v.cote), W = B / 2;
  b.quad([-W, 0, ht / 2], [W, 0, ht / 2], [W, 0, -ht / 2], [-W, 0, -ht / 2], sorte ? ton(c, 0.8) : ton(c, 1.05), sorte ? M.arcade : M.paroi, [0, 0, sorte ? 70 : B, sorte ? Math.round(ht / 24) * 24 : ht]);
  const bloc = (x, z, w, h, d, m, lay = M.fenetre, jardin = r() > 0.35) => { cale(b, r); const u = Math.max(1, Math.round(w / 3)) * 3, q = Math.max(1, Math.round(h / 3.2)) * 3.2; b.quad([x - w / 2, d, z + h / 2], [x + w / 2, d, z + h / 2], [x + w / 2, d, z - h / 2], [x - w / 2, d, z - h / 2], m, lay, [0, 0, u, q]); libere(b); b.quad([x - w / 2, d, z - h / 2], [x + w / 2, d, z - h / 2], [x + w / 2, 0, z - h / 2], [x - w / 2, 0, z - h / 2], jardin ? [1.2, 1.2, 1.2] : ton(m, 0.95), jardin ? M.jardin : 0); b.quad([x - w / 2, 0, z + h / 2], [x + w / 2, 0, z + h / 2], [x + w / 2, d, z + h / 2], [x - w / 2, d, z + h / 2], ton(m, 0.3), 0); b.quad([x + w / 2, d, z + h / 2], [x + w / 2, 0, z + h / 2], [x + w / 2, 0, z - h / 2], [x + w / 2, d, z - h / 2], ton(m, 0.72), lay, [0, 0, 3, q]); b.quad([x - w / 2, 0, z + h / 2], [x - w / 2, d, z + h / 2], [x - w / 2, d, z - h / 2], [x - w / 2, 0, z - h / 2], ton(m, 0.72), lay, [0, 0, 3, q]); };
  const p = ton(c, 1.28);
  for (const x of sorte ? [-36, -13, 13, 36] : [-36.4, -9, 12, 36.4]) bloc(x, 0, x > -30 && x < 30 ? 3 : 4.4, ht, sorte ? 3.4 : 4.6, p, M.pierre, false);
  if (sorte) { for (let z = -ht / 2 + 24; z < ht / 2; z += 48) { bloc(0, z, B, 2.6, 4, p, 0, false); } for (let i = 0; i < 34; i++) bloc((r() - 0.5) * 66, (r() - 0.5) * (ht - 14), 5 + r() * 6, 5 + r() * 8, 1.5 + r() * 2, nuance(r, lin(choix(r, v.murs)), 0.15)); }
  else for (let i = 0; i < 125; i++) bloc((r() - 0.5) * 62, (r() - 0.5) * (ht - 18), 6 + r() * 11, 5 + r() * 12, 1.6 + r() * 6, nuance(r, lin(choix(r, v.murs)), 0.16));
}
// Congé : le quart de cercle habité qui relie une poutre à une tour (la rue qui « remonte »)
export function conge(b, r, v, M4) {
  const N = 7; for (let i = 0; i < N; i++) { const a = ((i + 0.5) / N) * (Math.PI / 2), t = (Math.PI / 2 / N) * RC; // position sur l'arc : z avance, y monte
    const z = -Math.sin(a) * RC, y = RC * (1 - Math.cos(a)); b.entre(M4(0, y, z, a)); b.quad([-B / 2, 0, t / 2 + 0.6], [B / 2, 0, t / 2 + 0.6], [B / 2, 0, -t / 2 - 0.6], [-B / 2, 0, -t / 2 - 0.6], ton(lin(v.pierre), 0.8), M.pave);
    for (let k = 0; k < 7; k++) { const x = -32 + k * 10.6; if (r() > 0.94) continue; b.pose(x, 0, 0, r() > 0.5 ? 1.5708 : -1.5708); maison(b, r, t * 0.94, 9.4 + r(), v, 0, null, Math.max(1, v.etages[0] + (r() > 0.6 ? 1 : 0) - (v.etages[0] > 3 ? 1 : 0))); b.sort(); } b.sort(); }
}
void L; void H; void fondu; void mix;
