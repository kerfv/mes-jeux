// Carte : relief dessine une fois, puis mini-carte tournee vers l'avant et plan complet des pistes.
import { HA, N, CA, forest, piste, champ, clamp, lerp, ss } from './noyau.js';
import { PISTES, trace, lisse, projete } from './decors.js';

const X1 = 2420, Z1 = 3020, LX = 4840, LZ = 6040, PAS = 5; // zone couverte (m) et finesse du dessin (m par pixel)
export const CHEMIN = '#ef4b36', OR = '#ffc531', GLACE = '#58dcff';
const NOMS = { main: [0, 0, -11], coul: [1050, -34, 4], foret: [0, 0, -11], est: [0, 0, -11], glacier: [0, 0, -11] }; // distance sur la piste, decalage en pixels
const U = x => (X1 - x) / PAS, W = z => (Z1 - z) / PAS;    // sommet en haut, village en bas

export class Carte {
  constructor(cv, decors) { this.cv = cv; this.c = cv.getContext('2d'); this.d = decors; this.ech = 0; this.traits = {}; this.relief(); for (const k in PISTES) { const p = new Path2D(), L = trace(k).fin; for (let d = 0; d <= L; d += 10) { const o = lisse(k, d); d ? p.lineTo(U(o.x), W(o.z)) : p.moveTo(U(o.x), W(o.z)); } this.traits[k] = p; } }
  relief() {
    const w = Math.ceil(LX / PAS), h = Math.ceil(LZ / PAS), o = this.fond = document.createElement('canvas'); o.width = w; o.height = h; const c = o.getContext('2d'), im = c.createImageData(w, h), D = im.data, H = new Float32Array((w + 2) * (h + 2));
    for (let j = 0; j < h + 2; j++) for (let i = 0; i < w + 2; i++) H[j * (w + 2) + i] = champ(HA, X1 - (i - .5) * PAS, Z1 - (j - .5) * PAS);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const q = (j + 1) * (w + 2) + i + 1, gx = (H[q + 1] - H[q - 1]) / (2 * PAS), gy = (H[q + w + 2] - H[q - w - 2]) / (2 * PAS), p = Math.hypot(gx, gy), n = 1 / Math.sqrt(1 + p * p), l = clamp((.62 * gx + .5 * gy) * n * -1 + .62 * n, 0, 1); // eclaire du haut a gauche, comme un plan de station
      const x = X1 - (i + .5) * PAS, z = Z1 - (j + .5) * PAS, f = clamp(champ(forest, x, z) / 255 * 1.15), d = champ(piste, x, z) / 255, roc = ss(.95, 1.45, p) * (1 - d);
      let r = lerp(118, 250, l), g = lerp(146, 252, l), b = lerp(190, 255, l); r = lerp(r, lerp(66, 128, l), roc); g = lerp(g, lerp(74, 130, l), roc); b = lerp(b, lerp(92, 138, l), roc);
      const fo = f * (1 - d * .9) * .86; r = lerp(r, lerp(30, 96, l), fo); g = lerp(g, lerp(66, 140, l), fo); b = lerp(b, lerp(78, 128, l), fo);
      const a = H[q], cb = Math.abs(((a / 50) % 1 + 1) % 1 - .5) * 50 / Math.max(p, .04), t = 1 - .13 * clamp(1.6 - (25 / Math.max(p, .04) - cb) / PAS * 1.1) * (1 - ss(.55, .95, p)); const e = (j * w + i) * 4; D[e] = r * t; D[e + 1] = g * t; D[e + 2] = b * t; D[e + 3] = 255;
    }
    c.putImageData(im, 0, 0);
    c.fillStyle = '#5b4436'; for (const [x, z] of this.d.pris) c.fillRect(U(x) - 1.6, W(z) - 1.6, 3.2, 3.2); const { A, B } = this.d.cab; c.strokeStyle = '#33415299'; c.lineWidth = 1; c.beginPath(); c.moveTo(U(A[0]), W(A[1])); c.lineTo(U(B[0]), W(B[1])); c.stroke();
  }
  taille(cv, w, h) { const r = Math.min(2, devicePixelRatio || 1), W0 = Math.round(w * r), H0 = Math.round(h * r); if (cv.width !== W0 || cv.height !== H0) { cv.width = W0; cv.height = H0; } return r; }

  // e : { k piste, s avancee, x, z, cap (sens du regard), sp vitesse, bonus, rivaux, fantome, front }
  mini(e, dt) {
    const cv = this.cv, w = cv.clientWidth; if (!w) return; const r = this.taille(cv, w, w), c = this.c, T0 = cv.width, R = T0 / 2, vue = lerp(230, 400, clamp((e.sp - 8) / 26)) * (e.rivaux ? .48 : 1); // plus serree en course, pour situer les adversaires
    this.ech = this.ech ? lerp(this.ech, vue, 1 - Math.exp(-1.6 * dt)) : vue;
    const k = R * 1.24 / (this.ech / PAS), px = r / k, cx = R, cy = T0 * .67, dx = Math.sin(e.cap), dz = Math.cos(e.cap), rot = -Math.PI / 2 - Math.atan2(dz, dx); // cap 0 : vers -z
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, T0, T0); c.save(); c.beginPath(); c.arc(R, R, R - r, 0, 7); c.clip(); c.fillStyle = '#93abc6'; c.fillRect(0, 0, T0, T0);
    c.translate(cx, cy); c.rotate(rot); c.scale(k, k); c.translate(-U(e.x), -W(e.z)); c.imageSmoothingEnabled = true; c.drawImage(this.fond, 0, 0); c.lineJoin = c.lineCap = 'round';
    for (const n in PISTES) if (n !== e.k) { c.lineWidth = 3.4 * px; c.strokeStyle = '#ffffffb0'; c.stroke(this.traits[n]); c.lineWidth = 1.8 * px; c.strokeStyle = PISTES[n].col; c.stroke(this.traits[n]); }
    const L = trace(e.k).fin, tr = (a, b, l, col) => { c.beginPath(); for (let d = a, i = 0; ; d += 10, i++) { const f = d >= b, o = lisse(e.k, f ? b : d, 0, this.o ||= {}); i ? c.lineTo(U(o.x), W(o.z)) : c.moveTo(U(o.x), W(o.z)); if (f) break; } c.lineWidth = l * px; c.strokeStyle = col; c.stroke(); }, s1 = Math.min(L, e.s + this.ech * 2.4);
    tr(Math.max(0, e.s - this.ech), Math.max(1, e.s), 5, '#ffffffc4'); if (s1 > e.s) { tr(e.s, s1, 8.2, '#ffffff'); tr(e.s, s1, 5, CHEMIN); }
    c.fillStyle = '#1f5fd0'; for (const t of this.d.tremplins) { if (t.W < 3 || Math.abs(t.x - e.x) > this.ech * 1.6 || Math.abs(t.z - e.z) > this.ech * 1.6) continue; const x = U(t.x), y = W(t.z), a = Math.atan2(-t.dz, -t.dx); c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(4.6 * px, 0); c.lineTo(-3 * px, -3.8 * px); c.lineTo(-3 * px, 3.8 * px); c.closePath(); c.lineWidth = 2 * px; c.strokeStyle = '#fff'; c.stroke(); c.fill(); c.restore(); }
    const rond = (x, z, t, col, bord) => { c.beginPath(); c.arc(U(x), W(z), t * px, 0, 7); if (bord) { c.fillStyle = bord; c.fill(); c.beginPath(); c.arc(U(x), W(z), (t - 1.3) * px, 0, 7); } c.fillStyle = col; c.fill(); };
    if (e.bonus) e.bonus.visibles(e.x, e.z, this.ech * 1.5, (x, z, cris) => cris ? this.losange(c, U(x), W(z), 5.2 * px) : rond(x, z, 1.7, OR));
    if (e.front > -1e3) { // avalanche : tout ce qui est derriere le front est englouti
      c.beginPath(); const pts = [], a = Math.max(-300, e.front - this.ech * 1.6); for (let d = e.front; d > a; d -= 20) pts.push(d); for (const sd of [1, -1]) for (const d of sd > 0 ? pts : pts.slice().reverse()) { const o = lisse(e.k, Math.max(0, d), sd * 62, {}), rec = Math.min(0, d); c.lineTo(U(o.x + o.dx * rec), W(o.z + o.dz * rec)); } c.closePath(); c.fillStyle = '#ffffffd9'; c.fill(); const g = lisse(e.k, Math.max(0, e.front), 62), h = lisse(e.k, Math.max(0, e.front), -62), rc = Math.min(0, e.front); c.beginPath(); c.moveTo(U(g.x + g.dx * rc), W(g.z + g.dz * rc)); c.lineTo(U(h.x + h.dx * rc), W(h.z + h.dz * rc)); c.lineWidth = 3.4 * px; c.strokeStyle = '#b3122b'; c.stroke(); }
    const f = lisse(e.k, L); this.arrivee(c, U(f.x), W(f.z), px, -rot); if (e.fantome) rond(e.fantome.x, e.fantome.z, 4.6, '#2a3d55', '#fff'); if (e.rivaux) for (const v of e.rivaux) rond(v.x, v.z, 5, v.col, '#fff');
    c.restore(); // le skieur, toujours tourne vers le haut
    c.save(); c.translate(cx, cy); c.beginPath(); c.moveTo(0, -9.5 * r); c.lineTo(7 * r, 7.5 * r); c.lineTo(0, 3.8 * r); c.lineTo(-7 * r, 7.5 * r); c.closePath(); c.lineJoin = 'round'; c.lineWidth = 3.4 * r; c.strokeStyle = '#fff'; c.stroke(); c.fillStyle = '#0d1b2e'; c.fill(); c.restore();
    c.beginPath(); c.arc(R, R, R - 1.6 * r, 0, 7); c.lineWidth = 3 * r; c.strokeStyle = '#fff'; c.stroke();
  }
  losange(c, x, y, t) { c.beginPath(); c.moveTo(x, y - t); c.lineTo(x + t * .72, y); c.lineTo(x, y + t); c.lineTo(x - t * .72, y); c.closePath(); c.lineWidth = t * .5; c.strokeStyle = '#fff'; c.stroke(); c.fillStyle = '#0a9fd0'; c.fill(); }
  arrivee(c, x, y, px, rot) { c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = '#fff'; c.fillRect(-1 * px, -17 * px, 2.4 * px, 18 * px); c.fillRect(-1 * px, -18 * px, 16 * px, 11.5 * px); c.fillStyle = '#0d1b2e'; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2 === 0) c.fillRect((1.4 + i * 3.1) * px, (-17 + j * 3.2) * px, 3.1 * px, 3.2 * px); c.restore(); }

  // piste la plus proche d'un point touche sur le plan ; sur le troncon commun, on garde celle deja choisie
  toucher(cv, px, py, choisie) { const v = cv.vue; if (!v) return null; const x = X1 - (px * v.r - v.ox) / v.k * PAS, z = Z1 - (py * v.r - v.oy) / v.k * PAS; let m = 1e9, q = null; for (const n in PISTES) { const d = projete(n, x, z).d - (n === choisie ? 8 : 0); if (d < m) { m = d; q = n; } } return m < 420 ? q : null; }
  // plan complet. o : { k piste mise en avant, joueur, cristaux:[trouves], noms }
  plan(cv, o) {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; const r = this.taille(cv, w, h), c = cv.getContext('2d'), pol = (t, g = 700) => `italic ${g} ${t * r}px "Barlow Condensed","Arial Narrow",sans-serif`;
    const BX = [U(1960), U(-2240)], BY = [W(2960), W(o.noms ? -3010 : -2930)], k = Math.min(cv.width / (BX[1] - BX[0]), cv.height / (BY[1] - BY[0])) , ox = cv.width / 2 - (BX[0] + BX[1]) / 2 * k, oy = cv.height / 2 - (BY[0] + BY[1]) / 2 * k; cv.vue = { k, ox, oy, r };
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#a9bdd4'; c.fillRect(0, 0, cv.width, cv.height); c.save(); c.translate(ox, oy); c.scale(k, k); c.drawImage(this.fond, 0, 0); c.lineCap = c.lineJoin = 'round'; const px = r / k;
    const ordre = Object.keys(PISTES).filter(n => n !== o.k).concat(PISTES[o.k] ? [o.k] : []); for (const n of ordre) { const v = n === o.k; c.lineWidth = (v ? 8.4 : 4.4) * px; c.strokeStyle = v ? '#fff' : '#ffffffb8'; c.stroke(this.traits[n]); c.lineWidth = (v ? 5 : 2.4) * px; c.strokeStyle = v ? CHEMIN : PISTES[n].col; c.stroke(this.traits[n]); }
    if (o.k) { const L = trace(o.k).fin, f = lisse(o.k, L); this.arrivee(c, U(f.x), W(f.z), px, 0); const a = lisse(o.k, 0); c.beginPath(); c.arc(U(a.x), W(a.z), 5.4 * px, 0, 7); c.fillStyle = '#fff'; c.fill(); c.beginPath(); c.arc(U(a.x), W(a.z), 3 * px, 0, 7); c.fillStyle = CHEMIN; c.fill(); }
    if (o.cristaux) for (const q of o.cristaux) if (q.pris || o.joueur) { c.globalAlpha = q.pris ? 1 : .55; this.losange(c, U(q.x), W(q.z), 6 * px); c.globalAlpha = 1; }
    if (o.joueur) { const j = o.joueur, a = Math.atan2(Math.cos(j.cap), Math.sin(j.cap)); c.save(); c.translate(U(j.x), W(j.z)); c.rotate(a + Math.PI / 2); c.beginPath(); c.moveTo(0, -11 * px); c.lineTo(8 * px, 8 * px); c.lineTo(0, 4 * px); c.lineTo(-8 * px, 8 * px); c.closePath(); c.lineWidth = 4 * px; c.strokeStyle = '#fff'; c.stroke(); c.fillStyle = '#0d1b2e'; c.fill(); c.restore(); }
    c.restore(); if (o.noms) { c.font = pol(o.noms, 700); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; for (const n of ordre) { const [d, ex, ey] = NOMS[n], a = lisse(n, d), t = PISTES[n].nom, l = c.measureText(t).width / 2 + 5 * r, x = clamp(U(a.x) * k + ox + ex * r, l, cv.width - l), y = Math.max(W(a.z) * k + oy + ey * r, 16 * r); c.globalAlpha = o.k && n !== o.k ? .82 : 1; c.lineWidth = 4 * r; c.strokeStyle = '#fff'; c.strokeText(t, x, y); c.fillStyle = '#0d1b2e'; c.fillText(t, x, y); } c.globalAlpha = 1; const v = lisse('main', trace('main').fin), x = U(v.x) * k + ox - 16 * r - c.measureText('Village').width / 2, y = W(v.z) * k + oy + 2 * r; c.strokeText('Village', x, y); c.fillText('Village', x, y); }
  }
}
