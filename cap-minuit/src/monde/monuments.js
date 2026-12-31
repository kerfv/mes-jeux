// Les lieux remarquables, réutilisables d'une ville à l'autre.
import { L } from './plan.js';
import { TAU, courbe } from '../outils.js';
const GRIS = [0.3, 0.32, 0.36], CLAIR = [0.72, 0.75, 0.8], SOMBRE = [0.07, 0.075, 0.09], ACIER = [0.45, 0.48, 0.54];
const loc = (x, z, rot) => (u, v) => [x + u * Math.cos(rot) - v * Math.sin(rot), z + u * Math.sin(rot) + v * Math.cos(rot)];

export function grandeRoue(p, M, x, z, rot, R = 62, col = [0.85, 0.92, 1]) {
  const y = p.sol(x, z), h = y + R + 12; p.reserver(x, z, R * 0.9); M.boite(x, y - 2, z, 70, 4.5, 46, GRIS, 0.15, rot);
  M.dans(x, 0, z, rot, () => { for (const s of [-1, 1]) for (const e of [-1, 1]) M.poutre([e * R * 0.42, y, s * 13], [0, h, s * 6], 1.3, CLAIR, 0.5); M.poutre([0, h, -7], [0, h, 7], 3, CLAIR, 0.8, 8); });
  p.animes.push({ type: 'roue', x, y: h, z, rot, R, col }); p.solide(x, y, z, rot, R * 1.9, R * 2 + 12, 10);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; p.lampe(x + Math.cos(a) * 34, y + 6, z + Math.sin(a) * 26, L.menthe, 14, 0, 0.8); }
}
function cuve(M, x, z, rot, profil, rx, rz, n, y0) {
  M.dans(x, y0, z, rot, () => { for (let k = 0; k < profil.length - 1; k++) { const [a, h, c, e = 0] = profil[k], [b, g] = profil[k + 1]; for (let i = 0; i < n; i++) { const t = (i / n) * TAU, u = ((i + 1) / n) * TAU, q = (r, ang, hh) => [Math.cos(ang) * (rx + r), hh, Math.sin(ang) * (rz + r)]; M.quad(q(a, u, h), q(a, t, h), q(b, t, g), q(b, u, g), c, e); } } });
}
export function stade(p, M, x, z, rot, col = [0.2, 0.5, 1]) {
  const y = p.sol(x, z), P = loc(x, z, rot); p.reserver(x, z, 190); p.limiter(x, z, 150, 60);
  cuve(M, x, z, rot, [[62, 0, SOMBRE, 0.02], [66, 26, col, 1.6], [66, 30, CLAIR, 0.3], [70, 44, [0.8, 0.85, 0.9], 0.5], [30, 50, [0.6, 0.65, 0.7], 0.15], [30, 47, CLAIR, 1.2], [32, 46, SOMBRE, 0.02]], 70, 48, 48, y);
  cuve(M, x, z, rot, [[62, 32, [0.35, 0.4, 0.55], 0.5], [38, 17, col, 1.8], [38, 15.5, [0.32, 0.35, 0.5], 0.55], [10, 2, col, 1], [9, 1, [0.1, 0.35, 0.12], 0.9]], 70, 48, 48, y);
  M.dans(x, y + 1.2, z, rot, () => { for (let i = -5; i < 5; i++) M.quad([i * 11, 0, 34], [i * 11 + 11, 0, 34], [i * 11 + 11, 0, -34], [i * 11, 0, -34], i % 2 ? [0.12, 0.5, 0.14] : [0.16, 0.62, 0.2], 1.1); const b = [1, 1, 1], t = (a, c, d, e) => M.quad([a, 0.1, e], [c, 0.1, e], [c, 0.1, d], [a, 0.1, d], b, 1.4); t(-52, 52, -32, -31.4); t(-52, 52, 31.4, 32); t(-52, -51.4, -32, 32); t(51.4, 52, -32, 32); t(-0.3, 0.3, -32, 32); M.anneau(0, 0.1, 0, 9, 0.3, 20, b, 1.4, true); });
  for (let i = 0; i < 36; i++) { const t = (i / 36) * TAU, [X, Z] = P(Math.cos(t) * 100, Math.sin(t) * 78); p.lampe(X, y + 48, Z, L.froid, 13, 0, 1.6); }
  for (let i = 0; i < 26; i++) { const [X, Z] = P(p.r.entre(-150, 150), p.r.entre(145, 180) * (i % 2 ? 1 : -1)); p.lampe(X, y + 9, Z, L.blanc, 11); }
  for (let i = 0; i < 24; i++) { const t = (i / 24) * TAU, [X, Z] = P(Math.cos(t) * 122, Math.sin(t) * 100), a = Math.atan2(Math.cos(t) * 100, -Math.sin(t) * 122); p.solide(X, y, Z, rot + a, 36, 46, 38); }
}
export function arene(p, M, x, z, rot, c1 = [1, 0.35, 0.12], c2 = [0.1, 0.8, 1]) {
  const y = p.sol(x, z), R = 72; p.reserver(x, z, 105); M.tour(x, y, z, [[R * 0.92, 0, SOMBRE, 0.05], [R, 24, [0.6, 0.65, 0.72], 0.25], [R * 1.03, 28, CLAIR, 0.5], [R * 0.7, 37, [0.4, 0.42, 0.5], 0.12], [0.1, 41, GRIS, 0.1]], 40, GRIS);
  M.dans(x, y, z, rot, () => { const n = 22; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, b = ((i + 0.5) / n) * TAU, c = ((i + 1) / n) * TAU, q = (r, t, h) => [Math.cos(t) * r, h, Math.sin(t) * r], k = i % 2 ? c1 : c2; M.poutre(q(R * 0.98, a, 3), q(R * 1.04, b, 26), 0.8, k, 4); M.poutre(q(R * 1.04, b, 26), q(R * 0.98, c, 3), 0.8, k, 4); M.poutre(q(R * 0.98, a, 31), q(R * 0.55, b, 40), 0.7, c1, 3.4); M.poutre(q(R * 0.55, b, 40), q(R * 0.98, c, 31), 0.7, c1, 3.4); } M.anneau(0, 40.2, 0, R * 0.55, 0.9, 30, c2, 4, true); });
  p.solide(x, y, z, 0, R * 2, 41, R * 2, 1); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; p.lampe(x + Math.cos(a) * 96, y + 7, z + Math.sin(a) * 96, L.rose, 12, 2 + p.r() * 0.9); }
}
// Deux tours reliées par une passerelle : on peut passer dessous.
export function jumelles(p, M, x, z, rot, H = 300, ecart = 120, c = 3, col = [0.6, 0.25, 1]) {
  const y = p.sol(x, z), P = loc(x, z, rot); p.reserverBoite(x, z, ecart / 2 + 45, 55, rot);
  for (const s of [-1, 1]) { const [X, Z] = P((s * ecart) / 2, 0); p.B(X, y, Z, rot, 58, 18, 74, { s: 0, l: 0.9, c, m: 2 }); p.B(X, y, Z, rot, 40, H, 48, { s: 4, l: 0.55, c, m: 5, t: 0.2 }); p.B(X, y + H, Z, rot, 26, 14, 30, { s: 6, c, m: 1 }); p.lampe(X, y + H + 20, Z, L.rouge, 18, 0.3, 2); p.lampe(X, y + H, Z, col, 90, 0, 0.3); }
  const [a] = [H * 0.68]; p.B(...((q) => [q[0], y + a, q[1]])(P(0, 0)), rot, ecart - 38, 13, 20, { s: 0, l: 1, t: 0.3, c, m: 2 }); M.dans(x, y + a, z, rot, () => { for (const s of [-1, 1]) for (const e of [-1, 1]) M.poutre([e * (ecart / 2 - 20), -34, s * 8], [0, 0, s * 8], 1, col, 3); });
}
// Un immeuble troué : le rêve de tout pilote.
export function arche(p, M, x, z, rot, H = 190, trou = 74, c = 2, col = [0.3, 1, 0.8]) {
  const y = p.sol(x, z), P = loc(x, z, rot), w = trou + 76; p.reserverBoite(x, z, w / 2 + 15, 45, rot); const bas = H * 0.3, haut = bas + trou * 0.95;
  p.B(x, y, z, rot, w, bas, 38, { s: 4, l: 0.7, t: 0.35, c, m: 0 }); for (const s of [-1, 1]) { const [X, Z] = P(s * (trou / 2 + 19), 0); p.B(X, y + bas, Z, rot, 38, haut - bas, 38, { s: 4, l: 0.7, t: 0.35 }); }
  p.B(x, y + haut, z, rot, w, H - haut, 38, { s: 4, l: 0.7, t: 0.35, c, m: 1 });
  M.dans(x, y, z, rot, () => { for (const s of [-19.4, 19.4]) { const q = [[-trou / 2, bas], [trou / 2, bas], [trou / 2, haut], [-trou / 2, haut]]; q.forEach((a, i) => { const b = q[(i + 1) % 4]; M.poutre([a[0], a[1], s], [b[0], b[1], s], 0.9, col, 5); }); } });
  p.lampe(x, y + (bas + haut) / 2, z, col, 110, 0, 0.22); p.lampe(x, y + H + 6, z, L.rouge, 16, 0.6, 2); return [x, y + (bas + haut) / 2, z];
}
export function aiguille(p, M, x, z, H = 400, c = 1, col = [0.95, 0.95, 1]) {
  const y = p.sol(x, z); p.reserver(x, z, 60); let w = 66, h = 0; const n = 7; p.B(x, y, z, 0, 92, 20, 92, { s: 0, l: 0.95, c, m: 2 });
  for (let i = 0; i < n; i++) { const k = (H * 0.8 * (n - i)) / ((n * (n + 1)) / 2) * 1.0; p.B(x, y + h, z, (i * Math.PI) / 8, w, k, w, { s: i % 2 ? 0 : 2, l: 0.6, t: 0.25, c, m: 1 }); h += k; w *= 0.8; }
  M.tour(x, y + h, z, [[w * 0.5, 0, ACIER, 0.5], [2.4, H * 0.07, CLAIR, 1], [0.8, H * 0.2, col, 2]], 8, ACIER, 0.5); p.solide(x, y + h, z, 0, 8, H * 0.2, 8); p.lampe(x, y + H, z, L.rouge, 24, 0.2, 2.2); p.lampe(x, y + H * 0.9, z, col, 60, 0, 0.35);
}
export function port(p, M, x, z, rot, nx, nz) {
  const y = p.sol(x, z), r = p.r, P = loc(x, z, rot), cs = [[0.55, 0.12, 0.08], [0.08, 0.22, 0.45], [0.7, 0.4, 0.08], [0.1, 0.38, 0.3], [0.6, 0.6, 0.62], [0.35, 0.1, 0.3]]; p.reserverBoite(x, z, nx * 9 + 40, nz * 24 + 40, rot);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { if (i % 6 === 5) continue; const h = Math.floor(r.entre(0, 5)), [X, Z] = P((i - nx / 2) * 17, (j - nz / 2) * 20); for (let k = 0; k < h; k++) M.boite(X, y + k * 3, Z, 14, 2.8, 6 + (j % 2) * 5, r.choix(cs), 0.12, rot); if (h) p.solide(X, y, Z, rot, 14, h * 3, 12); if ((i + j) % 5 === 0) p.lampe(X, y + 24, Z, L.sodium, 22, 0, 1.1); }
}
export function portique(p, M, x, z, rot) {
  const y = p.sol(x, z), b = [0.75, 0.3, 0.08], e = 0.35; M.dans(x, y, z, rot, () => { for (const u of [-10, 10]) { for (const v of [-9, 14]) M.poutre([u, 0, v], [u, 44, v], 1, b, e); M.poutre([u, 44, -48], [u, 44, 26], 1.1, b, e); M.poutre([u, 62, 4], [u, 44, -46], 0.5, b, e); M.poutre([u, 44, 14], [u, 62, 4], 0.8, b, e); M.poutre([u, 44, -9], [u, 62, 4], 0.8, b, e); M.poutre([u, 20, -9], [u, 20, 14], 0.8, b, e); } M.poutre([-10, 62, 4], [10, 62, 4], 0.8, b, e); M.boite(0, 41, -20, 8, 4, 6, CLAIR, 1); });
  const P = loc(x, z, rot); for (const v of [-46, -20, 6]) { const [X, Z] = P(0, v); p.lampe(X, y + 40, Z, L.blanc, 18, 0, 1.2); } const [X, Z] = P(0, 4); p.lampe(X, y + 66, Z, L.rouge, 14, p.r(), 1.6); p.solide(x, y, z, rot, 22, 62, 26);
}
export function paquebot(p, M, x, z, rot, k = 1) {
  const P = loc(x, z, rot), LL = 290 * k; p.reserver(x, z, 60);
  M.dans(x, 0, z, rot, () => { const c = [0.88, 0.9, 0.94], pts = [[-LL / 2, -16], [LL * 0.36, -16], [LL / 2, 0], [LL * 0.36, 16], [-LL / 2, 16]]; pts.forEach((a, i) => { const b = pts[(i + 1) % 5]; M.quad([b[0], -1, b[1] * 0.85], [a[0], -1, a[1] * 0.85], [a[0], 13, a[1]], [b[0], 13, b[1]], c, 0.22, 0.4); }); M.quad([-LL / 2, 13, 16], [LL * 0.36, 13, 16], [LL * 0.36, 13, -16], [-LL / 2, 13, -16], [0.5, 0.42, 0.34], 0.6); M.quad([LL * 0.36, 13, 16], [LL / 2, 13, 0], [LL / 2, 13, 0], [LL * 0.36, 13, -16], [0.5, 0.42, 0.34], 0.5); M.boite(-LL * 0.3, 40, 0, 26, 16, 12, [0.8, 0.12, 0.08], 0.8); M.quad([-LL * 0.1, 36.2, 7], [LL * 0.08, 36.2, 7], [LL * 0.08, 36.2, -7], [-LL * 0.1, 36.2, -7], [0.1, 0.9, 1], 1.8); });
  for (const [u, w, h, d, yy] of [[-0.04, 0.78, 14, 28, 13], [-0.06, 0.66, 9, 25, 27]]) { const [X, Z] = P(u * LL, 0); p.B(X, yy, Z, rot, w * LL, h, d, { s: 1, l: 0.92, t: 0.7, c: 1, m: 2 }); }
  p.solide(x, 0, z, rot, LL, 30, 32); for (let i = 0; i <= 26; i++) { const u = (i / 26 - 0.5) * LL * 0.9, h = 38 + 22 * (1 - Math.abs(i / 13 - 1)), [X, Z] = P(u, 0); p.lampe(X, h, Z, L.chaud, 5, 0, 1.2); }
}
export function phare(p, M, x, z) { const y = p.sol(x, z); p.reserver(x, z, 30); M.tour(x, y, z, [[6, 0, CLAIR, 0.25], [5.2, 14, [0.8, 0.1, 0.06], 0.4], [4.6, 27, CLAIR, 0.3], [4, 40, [0.8, 0.1, 0.06], 0.4], [3.6, 48, CLAIR, 0.5], [5.4, 48.5, GRIS, 0.2], [5.4, 50, GRIS, 0.2], [2.6, 50.2, [1, 0.95, 0.8], 5], [2.6, 55, [1, 0.95, 0.8], 5], [3.4, 55.2, SOMBRE, 0], [0.1, 60, SOMBRE, 0]], 16, CLAIR); p.animes.push({ type: 'phare', x, y: y + 53, z }); p.lampe(x, y + 53, z, [1, 0.95, 0.8], 60, 0, 1.4); p.solide(x, y, z, 0, 13, 60, 13, 1); }
export function marina(p, M, x, z, rot, n = 5, long = 170) {
  const P = loc(x, z, rot), r = p.r; for (let i = 0; i < n; i++) { const v = (i - (n - 1) / 2) * 48; M.dans(x, 0, z, rot, () => M.boite(0, 1.2, v, long, 1, 4, [0.4, 0.34, 0.28], 0.18)); for (let u = -long / 2 + 8; u < long / 2; u += 11) for (const s of [-1, 1]) { if (r.chance(0.16)) continue; const [X, Z] = P(u, v + s * 11); p.bateaux.push([X, Z, rot + (s * Math.PI) / 2, r.entre(0.7, 1.3), r.chance(0.35) ? 1 : 0]); } for (let u = -long / 2; u <= long / 2; u += 22) { const [X, Z] = P(u, v); p.lampe(X, 5, Z, r.chance(0.7) ? L.blanc : L.menthe, 6, 0, 0.9); } }
}
// Abscisse du point d'une courbe le plus proche de (x, z)
export function proche(c, x, z) { let m = 1e9, r = 0; for (let s = 0; s < c.long; s += 8) { const q = c.a(s), d = Math.hypot(q[0] - x, q[2] - z); if (d < m) { m = d; r = s; } } return r; }
// Pont à haubans posé sur une route : c = courbe du ruban, s0 = abscisse du milieu
export function haubans(p, M, c, s0, portee = 260, H = 110, col = [0.35, 0.75, 1]) {
  for (const e of [-1, 1]) { const m = c.a(s0 + (e * portee) / 2), b = c.a(s0 + (e * portee) / 2 + 2), a = Math.atan2(b[2] - m[2], b[0] - m[0]); M.dans(m[0], 0, m[2], a, () => { for (const s of [-1, 1]) { M.poutre([0, -2, s * 19], [0, m[1] + 8, s * 20], 2.6, CLAIR, 0.3, 6); M.poutre([0, m[1] + 8, s * 20], [0, H, 0], 2.2, col, 1.1, 6); } M.poutre([0, m[1] - 3, -20], [0, m[1] - 3, 20], 2, CLAIR, 0.4); for (let i = 1; i <= 9; i++) for (const s of [-1, 1]) for (const q of [-1, 1]) M.poutre([0, H - i * 4.5, 0], [(q * portee * i) / 19, m[1], s * 15], 0.28, col, 1.6, 3); }); p.solide(m[0], 0, m[2], a, 6, H, 40); p.lampe(m[0], H + 3, m[2], L.rouge, 16, 0.4 + e * 0.1, 2); p.lampe(m[0], H * 0.8, m[2], col, 60, 0, 0.35); for (let y = m[1] + 10; y < H; y += 12) p.lampe(m[0], y, m[2], col, 9, 0, 0.8); }
}
export const enseigne = (p, x, y, z, rot, w, h, texte, col, vertical = false) => p.enseignes.push({ x, y, z, rot, w, h, texte, col, vertical });
export const ecran = (p, x, y, z, rot, w, h, motif = 0) => p.enseignes.push({ x, y, z, rot, w, h, motif, ecran: true });
export const projecteur = (p, x, y, z, col, phase = 0, long = 900, amp = 1, large = 1) => p.faisceaux.push({ x, y, z, col, phase, long, amp, large });
export const dirigeable = (p, pts, texte) => p.animes.push({ type: 'dirigeable', c: courbe(pts, 40, true), texte });
export function amphi(p, M, x, z, rot) { const y = p.sol(x, z); p.reserver(x, z, 85); M.dans(x, y, z, rot, () => { for (let k = 0; k < 9; k++) for (let i = 0; i < 18; i++) { const a = Math.PI * (i / 18), b = Math.PI * ((i + 1) / 18), R = 28 + k * 5, q = (r, t, h) => [Math.cos(t) * r, h, Math.sin(t) * r]; M.quad(q(R + 5, a, k * 1.2 + 0.4), q(R + 5, b, k * 1.2 + 0.4), q(R, b, k * 1.2), q(R, a, k * 1.2), k % 2 ? GRIS : [0.4, 0.42, 0.48], 0.12); } M.boite(0, 0, -4, 46, 1.6, 18, SOMBRE, 0.2); for (const s of [-1, 1]) M.poutre([s * 26, 0, -14], [0, 24, 0], 1, [1, 0.4, 0.8], 3); M.quad([-20, 2, -12], [20, 2, -12], [20, 15, -12], [-20, 15, -12], [0.7, 0.2, 1], 2.4); }); for (let i = 0; i <= 14; i++) { const a = rot + Math.PI * (i / 14); p.lampe(x + Math.cos(a) * 77, y + 6, z + Math.sin(a) * 77, L.blanc, 8); } }

// Grande tour en treillis, rouge et blanche
export function treillis(p, M, x, z, H = 330, c1 = [1, 0.2, 0.05], c2 = [1, 0.82, 0.62]) {
  const y = p.sol(x, z), W = (h) => 44 * Math.pow(1 - h / (H * 1.02), 1.9) + 2.2; p.reserver(x, z, 75); M.dans(x, y, z, 0.4, () => { const n = 15; for (let i = 0; i < n; i++) { const a = (H * 0.86 * i) / n, b = (H * 0.86 * (i + 1)) / n, wa = W(a), wb = W(b), c = Math.floor(i / 2) % 2 ? c2 : c1, e = 1.15; const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; q.forEach((u, k) => { const v = q[(k + 1) % 4]; M.poutre([u[0] * wa, a, u[1] * wa], [u[0] * wb, b, u[1] * wb], 1.5 - i * 0.07, c, e); M.poutre([u[0] * wa, a, u[1] * wa], [v[0] * wb, b, v[1] * wb], 0.55, c, e); M.poutre([v[0] * wa, a, v[1] * wa], [u[0] * wb, b, u[1] * wb], 0.55, c, e); M.poutre([u[0] * wb, b, u[1] * wb], [v[0] * wb, b, v[1] * wb], 0.7, c, e); }); } M.poutre([0, H * 0.86, 0], [0, H, 0], 1, c2, 2); for (const [h, w, e] of [[0.4, 17, 9], [0.68, 8.5, 6]]) M.tour(0, H * h, 0, [[w * 0.8, 0], [w, 1.5], [w, e], [w * 0.7, e + 2], [0.1, e + 2.2]], 8, [1, 0.9, 0.7], 1.5); });
  for (let h = 12; h < H * 0.86; h += 17) for (const [a, b] of [[-1, -1], [1, 1], [1, -1], [-1, 1]]) { const w = W(h), c = Math.cos(0.4), s = Math.sin(0.4); p.lampe(x + a * w * c - b * w * s, y + h, z + a * w * s + b * w * c, c1, 9, 0, 0.9); } p.lampe(x, y + H, z, L.rouge, 22, 0.3, 2); p.lampe(x, y + H * 0.45, z, c1, 120, 0, 0.28);
  for (let i = 0; i < 9; i++) { const h = (H * 0.86 * i) / 9; p.solide(x, y + h, z, 0.4, W(h) * 1.8, H * 0.1, W(h) * 1.8); } p.solide(x, y + H * 0.86, z, 0, 5, H * 0.14, 5);
}
// Pont suspendu : deux grands pylônes et des câbles pleins d'ampoules
export function suspendu(p, M, c, s0, portee = 700, H = 170, col = [1, 0.3, 0.6], col2 = [0.4, 0.7, 1]) {
  const P = [-1, 1].map((e) => s0 + (e * portee) / 2), cab = (s) => { const t = (s - s0) / (portee / 2), q = Math.abs(t); return q <= 1 ? 0.12 + 0.88 * q * q : Math.max(0, 1 - (q - 1) * 1.6); };
  for (const s of P) { const a = c.a(s), b = c.a(s + 2), r = Math.atan2(b[2] - a[2], b[0] - a[0]); M.dans(a[0], 0, a[2], r, () => { for (const v of [-1, 1]) M.poutre([0, -4, v * 21], [0, H, v * 17], 4, CLAIR, 0.45, 6); for (const h of [a[1] - 5, (a[1] + H) / 2, H - 4]) M.poutre([0, h, -20], [0, h, 20], 2.6, col, 1.4); }); p.solide(a[0], 0, a[2], r, 9, H, 46); p.lampe(a[0], H + 4, a[2], L.rouge, 18, 0.5, 2); p.lampe(a[0], H * 0.75, a[2], col, 90, 0, 0.35); }
  const pas = 22; for (const v of [-1, 1]) { let av = null; for (let s = Math.max(0, s0 - portee * 0.8); s <= Math.min(c.long, s0 + portee * 0.8); s += pas) { const a = c.a(s), b = c.a(s + 2), L2 = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = -(b[2] - a[2]) / L2, nz = (b[0] - a[0]) / L2, q = [a[0] + nx * v * 17, a[1] + 3 + (H - a[1] - 6) * cab(s), a[2] + nz * v * 17]; if (av) M.poutre(av, q, 0.9, col2, 1.2); M.poutre([q[0], a[1], q[2]], q, 0.22, col2, 0.7, 3); p.lampe(...q, v > 0 ? col : col2, 11, 0, 1); av = q; } }
}
export function pyramide(p, M, x, z, C = 150, H = 105) {
  const y = p.sol(x, z); p.reserver(x, z, C * 0.75); const v = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [(a * C) / 2, 0, (b * C) / 2]); M.dans(x, y, z, 0.3, () => { v.forEach((a, i) => { const b = v[(i + 1) % 4]; M.quad(b, a, [0, H, 0], [0, H, 0], [0.03, 0.035, 0.05], 0.2); M.poutre(a, [0, H, 0], 1, [1, 0.75, 0.3], 3.4); for (let k = 1; k < 16; k++) { const t = k / 16, l = (q) => [q[0] * (1 - t) * 1.004, t * H, q[2] * (1 - t) * 1.004]; const A = l(a), B = l(b), n = Math.round(26 * (1 - t)); for (let j = 0; j < n; j++) { if (p.r.chance(0.45)) continue; const m = (f) => [A[0] + (B[0] - A[0]) * f, A[1], A[2] + (B[2] - A[2]) * f]; M.poutre(m((j + 0.2) / n), m((j + 0.8) / n), 0.6, [1, 0.72, 0.4], 1.1, 3); } } }); M.tour(0, H - 9, 0, [[7.2, 0], [0.1, 9.5]], 4, [1, 0.95, 0.85], 6); });
  for (let i = 0; i < 8; i++) p.solide(x, y + (H * i) / 8, z, 0.3, C * (1 - i / 8), H / 8, C * (1 - i / 8)); projecteur(p, x, y + H, z, [0.85, 0.9, 1], 0, 1700, 0, 0.4); p.lampe(x, y + H, z, [1, 0.95, 0.85], 80, 0, 1);
}
// Grand cadre doré : une porte pour les avions
export function cadre(p, M, x, z, rot, l = 100, H = 150, col = [1, 0.68, 0.2]) { const y = p.sol(x, z), P = loc(x, z, rot); p.reserverBoite(x, z, l / 2 + 20, 20, rot); M.dans(x, y, z, rot, () => { for (const s of [-1, 1]) { M.boite((s * l) / 2, 0, 0, 16, H, 16, col, 0.55); for (const q of [-8.3, 8.3]) M.poutre([(s * l) / 2 - s * 8, 0, q], [(s * l) / 2 - s * 8, H - 16, q], 0.7, [1, 0.9, 0.6], 4); } M.boite(0, H - 16, 0, l + 16, 16, 16, col, 0.55); for (const q of [-8.3, 8.3]) M.poutre([-l / 2 + 8, H - 16, q], [l / 2 - 8, H - 16, q], 0.7, [1, 0.9, 0.6], 4); }); for (const s of [-1, 1]) { const [X, Z] = P((s * l) / 2, 0); p.solide(X, y, Z, rot, 16, H, 16); for (let h = 10; h < H; h += 14) p.lampe(X, y + h, Z, col, 13, 0, 0.7); } p.solide(x, y + H - 16, z, rot, l + 16, 16, 16); return [x, y + H * 0.45, z]; }
export const sphere = (p, x, z, R = 82) => { const y = p.sol(x, z); p.reserver(x, z, R + 25); p.animes.push({ type: 'sphere', x, y: y + R * 0.72, z, R }); for (let i = 0; i < 6; i++) { const h = (i / 6) * R * 1.72, q = Math.sqrt(Math.max(0, R * R - (h + R * 0.14 - R * 0.72) ** 2)); p.solide(x, y + h, z, 0, q * 2, R * 0.29, q * 2, 1); } p.lampe(x, y + R * 0.7, z, [0.6, 0.6, 1], R * 3.4, 0, 0.2); for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU; p.lampe(x + Math.cos(a) * (R + 14), y + 6, z + Math.sin(a) * (R + 14), i % 2 ? L.violet : L.cyan, 10); } };
export const fontaines = (p, x, z, l = 260, rot = 0) => p.animes.push({ type: 'fontaines', x, y: 0.3, z, l, rot });
export function jonque(M, x, z, rot, k = 1) { const r = [0.75, 0.09, 0.05], b = [0.32, 0.17, 0.08]; M.dans(x, 0, z, rot, () => { M.boite(0, -0.5, 0, 22, 3.4, 6, b, 0.35); M.boite(-8, 2.9, 0, 6, 2.6, 5.4, b, 0.4); M.boite(-7.6, 3.4, 0, 6.2, 1.1, 5.6, [1, 0.7, 0.3], 1.8); for (const [u, h, w] of [[4, 17, 8], [-3, 21, 10]]) { M.poutre([u, 2, 0], [u, h, 0], 0.25, b, 0.3); for (let i = 0; i < 5; i++) { const a = 5 + ((h - 6) * i) / 5, c = 5 + ((h - 6) * (i + 0.94)) / 5, wa = w * (1 - i * 0.09), wb = w * (1 - (i + 1) * 0.09); M.quad([u - wa * 0.7, a, 0.4], [u + wa * 0.35, a, 0.4], [u + wb * 0.35, c, 0.4], [u - wb * 0.7, c, 0.4], r, 0.95); } } }, k); }
