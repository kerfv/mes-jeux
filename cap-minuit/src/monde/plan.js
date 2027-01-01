// Le plan d'une ville : rues, immeubles, lampadaires, voitures. Que des nombres, pas de 3D.
import { hasard, courbe, clamp, bruit } from '../outils.js';
import { Modele } from './modele.js';
export const TAILLE = 16384, DEMI = TAILLE / 2;
const NO = 2048, PO = TAILLE / NO, NP = 1024, PP = TAILLE / NP;
// Couleurs de lumière
export const L = { sodium: [1, 0.5, 0.16], chaud: [1, 0.74, 0.45], blanc: [0.95, 0.95, 1], froid: [0.72, 0.88, 1], rouge: [1, 0.09, 0.04], vert: [0.15, 1, 0.45], bleu: [0.15, 0.35, 1], menthe: [0.4, 1, 0.8], violet: [0.6, 0.25, 1], rose: [1, 0.25, 0.6], cyan: [0.15, 0.9, 1], or: [1, 0.68, 0.2] };

export class Plan {
  constructor(def) {
    this.def = def; this.r = hasard(def.graine); this.occ = new Uint8Array(NO * NO); this.plaf = new Float32Array(NP * NP).fill(1e4);
    this.boites = []; this.rondes = []; this.lampes = []; this.autos = []; this.chemins = []; this.rues = []; this.rubans = []; this.arbres = []; this.palmiers = []; this.bateaux = []; this.animes = []; this.enseignes = []; this.faisceaux = []; this.solides = []; this.parcs = []; this.piscines = []; this.blocs = [];
    this.M = new Modele(); this.plat = new Modele(); // plat = tout ce qui est peint au sol this.etoiles = def.etoiles || [];
    this.generer();
  }
  terre(x, z) { return this.def.terre(x, z); }
  // Hauteur du sol, lue sur la même grille que le terrain affiché
  sol(x, z) {
    if (!this.def.relief) return 3; const n = 256, p = TAILLE / n; if (!this.hauteurs) { this.hauteurs = new Float32Array((n + 1) * (n + 1)); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) this.hauteurs[j * (n + 1) + i] = 3 + Math.max(0, this.def.relief(i * p - DEMI, j * p - DEMI)); }
    const a = clamp((x + DEMI) / p, 0, n - 0.001), b = clamp((z + DEMI) / p, 0, n - 0.001), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, H = this.hauteurs, k = j * (n + 1) + i, h00 = H[k], h10 = H[k + 1], h01 = H[k + n + 1], h11 = H[k + n + 2]; return u + v < 1 ? h00 + u * (h10 - h00) + v * (h01 - h00) : h11 + (1 - u) * (h01 - h11) + (1 - v) * (h10 - h11);
  }

  // --- Réservations : on interdit de construire à certains endroits
  reserver(x, z, rayon, code = 2) { const i0 = Math.floor((x - rayon + DEMI) / PO), i1 = Math.ceil((x + rayon + DEMI) / PO), j0 = Math.floor((z - rayon + DEMI) / PO), j1 = Math.ceil((z + rayon + DEMI) / PO); for (let j = Math.max(0, j0); j <= Math.min(NO - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(NO - 1, i1); i++) if (Math.hypot((i + 0.5) * PO - DEMI - x, (j + 0.5) * PO - DEMI - z) < rayon) this.occ[j * NO + i] = Math.max(this.occ[j * NO + i], code); }
  reserverBoite(x, z, hx, hz, rot = 0, code = 2) { const c = Math.cos(rot), s = Math.sin(rot); for (let a = -hx; a <= hx; a += PO * 0.7) for (let b = -hz; b <= hz; b += PO * 0.7) { const i = Math.floor((x + a * c - b * s + DEMI) / PO), j = Math.floor((z + a * s + b * c + DEMI) / PO); if (i >= 0 && j >= 0 && i < NO && j < NO) this.occ[j * NO + i] = Math.max(this.occ[j * NO + i], code); } }
  libre(x, z) { const i = Math.floor((x + DEMI) / PO), j = Math.floor((z + DEMI) / PO); return i < 0 || j < 0 || i >= NO || j >= NO ? 0 : this.occ[j * NO + i]; }
  // Hauteur maximale autorisée (couloirs des courses et approche de la piste)
  limiter(x, z, rayon, h) { for (let j = Math.floor((z - rayon + DEMI) / PP); j <= (z + rayon + DEMI) / PP; j++) for (let i = Math.floor((x - rayon + DEMI) / PP); i <= (x + rayon + DEMI) / PP; i++) if (i >= 0 && j >= 0 && i < NP && j < NP) this.plaf[j * NP + i] = Math.min(this.plaf[j * NP + i], h); }
  plafond(x, z, rayon) { let m = 1e4; for (let j = Math.floor((z - rayon + DEMI) / PP); j <= (z + rayon + DEMI) / PP; j++) for (let i = Math.floor((x - rayon + DEMI) / PP); i <= (x + rayon + DEMI) / PP; i++) if (i >= 0 && j >= 0 && i < NP && j < NP) m = Math.min(m, this.plaf[j * NP + i]); return m; }

  // --- Objets de base
  // o : s = style de façade, l = part de fenêtres allumées, c = couleur de couronne (0-7), m = effet de couronne, t = chaleur
  B(x, y, z, rot, w, h, d, o = {}) {
    const { s = 0, l = 0.5, c = 0, m = 0, t = 0.5, ronde = false, solide = true } = o;
    (ronde ? this.rondes : this.boites).push(x, y, z, rot, w, h, d, this.r() * 97, s, l, c + 8 * m, t);
    if (solide) this.solides.push(x, y, z, rot, w, h, d, ronde ? 1 : 0);
  }
  solide(x, y, z, rot, w, h, d, rond = 0) { this.solides.push(x, y, z, rot, w, h, d, rond); }
  lampe(x, y, z, c, taille = 7, phase = 0, k = 1) { this.lampes.push(x, y, z, c[0] * k, c[1] * k, c[2] * k, taille, phase); }

  surCourse(x, z, d) { return this.def.courses.some((c) => c.trace.pts.some((p) => Math.hypot(p[0] - x, p[2] - z) < d)); }
  // --- Autoroute ou grand boulevard : une courbe large, éclairée, pleine de voitures
  ruban(pts, { l = 26, type = 1, lampe = L.sodium, voitures = 1, pas = 36, reserve = 14, vide } = {}) {
    const c = courbe(pts, 24); this.rubans.push({ c, l, type }); const n = this.chemins.length; this.chemins.push(c.pts);
    for (const p of c.pts) this.reserver(p[0], p[2], l / 2 + reserve, 1);
    for (let s = 0; s < c.long; s += pas) { const a = c.a(s), b = c.a(Math.min(c.long, s + 2)), dx = b[0] - a[0], dz = b[2] - a[2], k = Math.hypot(dx, dz) || 1, nx = -dz / k, nz = dx / k; for (const q of [-1, 1]) this.lampe(a[0] + nx * q * (l / 2 + 1), a[1] + 10, a[2] + nz * q * (l / 2 + 1), lampe, 11, 0, 1.15); }
    for (let i = 1; i < c.pts.length; i++) { const a = c.pts[i - 1], b = c.pts[i], y = Math.min(a[1], b[1]), sol = this.terre(a[0], a[2]) > 0 ? this.sol(a[0], a[2]) : 0; if (y - sol < 8) continue; const x = (a[0] + b[0]) / 2, z = (a[2] + b[2]) / 2, rot = Math.atan2(b[2] - a[2], b[0] - a[0]); this.solide(x, y - 3, z, rot, c.pas + 1, 4, l); if (i % 3 === 0 && !vide?.(x, z) && !this.surCourse(x, z, 34)) { this.M.boite(x, sol - 6, z, 3.4, y - sol + 4, l * 0.5, [0.42, 0.42, 0.45], 0.1, rot); this.solide(x, sol, z, rot, 3.4, y - sol, l * 0.5); } }
    const nb = Math.floor((c.long / 26) * voitures), voies = l > 20 ? 3 : 2;
    for (let i = 0; i < nb; i++) { const sens = this.r() < 0.5 ? 1 : -1, voie = Math.floor(this.r() * voies); this.autos.push(n, sens * (l * 0.09 + voie * l * 0.125), 0, 0, 0, 0, this.r(), (sens * this.r.entre(22, 34)) / c.long, 1); }
    return c;
  }

  // --- Un quartier : quadrillage de rues et d'immeubles
  quartier(q) {
    const r = this.r, c = Math.cos(q.angle || 0), s = Math.sin(q.angle || 0), rue = q.rue || 16, px = q.bloc[0] + rue, pz = q.bloc[1] + rue, ni = Math.ceil(q.rayon[0] / px), nj = Math.ceil(q.rayon[1] / pz);
    const W = (a, b) => [q.cx + a * c - b * s, q.cz + a * s + b * c], ici = (x, z, m) => Math.abs(x) < DEMI && Math.abs(z) < DEMI && this.terre(x, z) > m && q.dedans(x, z) && this.quart(x, z) === q;
    const nd = new Map(), noeud = (i, j) => { const k = i * 10007 + j; let v = nd.get(k); if (v === undefined) { const [x, z] = W(i * px, j * pz); v = ici(x, z, 8) && this.libre(x, z) < 2; nd.set(k, v); } return v; };
    // rues
    const trace = (u, v, di, dj, N) => { let deb = null; for (let k = -N; k <= N + 1; k++) { const i = di ? k : u, j = dj ? k : v, ok = k <= N && noeud(i, j) && noeud(i + di, j + dj); if (ok && deb === null) deb = k; if (!ok && deb !== null) { const A = W(di ? deb * px : u * px, dj ? deb * pz : v * pz), B = W(di ? k * px : u * px, dj ? k * pz : v * pz); this.rue(A, B, rue, q); deb = null; } } };
    for (let j = -nj; j <= nj; j++) trace(0, j, 1, 0, ni);
    for (let i = -ni; i <= ni; i++) trace(i, 0, 0, 1, nj);
    // pâtés de maisons
    for (let j = -nj; j < nj; j++) for (let i = -ni; i < ni; i++) {
      const a = (i + 0.5) * px, b = (j + 0.5) * pz, [x, z] = W(a, b); if (!ici(x, z, 14)) continue;
      let ok = !this.libre(x, z); for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1], [1, 0], [-1, 0]]) { if (!ok) break; const [u, v] = W(a + (e * q.bloc[0]) / 2, b + (f * q.bloc[1]) / 2); ok = this.terre(u, v) > 8 && !this.libre(u, v) && this.quart(u, v) === q; }
      if (ok) { this.bloc(q, x, z, W, a, b); this.blocs.push([x, z, Math.max(...q.bloc) * 0.62]); }
    }
  }
  quart(x, z) { for (const q of this.def.quartiers) if (q.dedans(x, z)) return q; return null; }
  rue(A, B, l, q) {
    const r = this.r, long = Math.hypot(B[0] - A[0], B[1] - A[1]), dx = (B[0] - A[0]) / long, dz = (B[1] - A[1]) / long, nx = -dz, nz = dx, rel = !!this.def.relief, N = rel ? Math.max(1, Math.round(long / 32)) : 1;
    for (let k = 0; k < N; k++) { const a = (long * k) / N, b = (long * (k + 1)) / N, p = [A[0] + dx * a, A[1] + dz * a], e = [A[0] + dx * b, A[1] + dz * b]; this.rues.push(p[0], this.sol(...p), p[1], e[0], this.sol(...e), e[1], l, a, q.typeRue || 0); }
    const pas = q.pasLampe || 45, col = q.lampe || L.sodium; let cote = 1;
    for (let s = pas * 0.5; s < long; s += pas) { cote = -cote; const x = A[0] + dx * s + nx * cote * l * 0.42, z = A[1] + dz * s + nz * cote * l * 0.42; this.lampe(x, this.sol(x, z) + 8, z, r() < (q.melange || 0.12) ? L.blanc : col, q.tailleLampe || 8.5, 0, r.entre(0.7, 1.15)); if (q.palmiers && r.chance(q.palmiers)) this.palmiers.push(x + nx * cote * 2.5, this.sol(x, z), z + nz * cote * 2.5, r.entre(0.8, 1.25), r() * 6.3); }
    const nb = Math.round((long / 100) * (q.trafic ?? 1) + r());
    for (let k = 0; k < nb; k++) { const sens = r() < 0.5 ? 1 : -1, a = sens > 0 ? A : B, b = sens > 0 ? B : A, d = sens * l * 0.16; this.autos.push(a[0] + nx * d, this.sol(...a) + 1.2, a[1] + nz * d, b[0] + nx * d, this.sol(...b) + 1.2, b[1] + nz * d, r(), r.entre(9, 17) / long, 0); }
  }

  bloc(q, x, z, W, a, b) {
    const r = this.r, rot = q.angle || 0, [Lx, Lz] = q.bloc, H = q.hauteur(x, z, r);
    if (H <= 0 || r.chance(q.parc || 0)) { this.parc(x, z, rot, Lx, Lz); return; }
    const lot = (u, v, w, d, h) => { const [X, Z] = W(a + u, b + v); this.immeuble(q, X, Z, rot, w, d, h, r); };
    if (H > 70) {
      const n = H > 190 || r.chance(0.35) ? 1 : 2, sur = Lx >= Lz, pl = Math.min(H * 0.16, r.entre(9, 22));
      const [X, Z] = [x, z], lim = this.plafond(X, Z, Math.max(Lx, Lz) * 0.7);
      if (lim < 26) { this.parc(x, z, rot, Lx, Lz); return; }
      this.B(X, this.sol(X, Z) - (this.sol(X, Z) > 4 ? 9 : 0), Z, rot, Lx * 0.9, pl, Lz * 0.9, { s: 0, l: 0.75, t: 0.6, c: r.chance(0.3) ? 1 + Math.floor(r() * 6) : 0, m: 2 });
      for (let i = 0; i < n; i++) { const f = n === 1 ? 0 : i ? 0.24 : -0.24, w = (sur && n > 1 ? Lx * 0.4 : Lx * 0.62) * r.entre(0.78, 1), d = (!sur && n > 1 ? Lz * 0.4 : Lz * 0.62) * r.entre(0.78, 1); lot(sur ? f * Lx : 0, sur ? 0 : f * Lz, w, d, H * (i ? r.entre(0.6, 0.95) : 1)); }
    } else if (H > 16) {
      const nx = Math.max(1, Math.round(Lx / 42)), nz = Math.max(1, Math.round(Lz / 42));
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) if (r.chance(0.86)) lot(((i + 0.5) / nx - 0.5) * Lx * 0.96, ((j + 0.5) / nz - 0.5) * Lz * 0.96, (Lx / nx) * r.entre(0.7, 0.9), (Lz / nz) * r.entre(0.7, 0.9), H * r.entre(0.55, 1.3));
    } else {
      const n = Math.max(1, Math.round(Lz / (q.maison || 34))), pres = Math.hypot(x, z) < (q.detail || 5200);
      for (const e of [-1, 1]) for (let j = 0; j < n; j++) {
        if (r.chance(0.12)) continue; const u = e * Lx * 0.25 + r.entre(-4, 4), v = ((j + 0.5) / n - 0.5) * Lz, [X, Z] = W(a + u, b + v), h = H * r.entre(0.7, 1.3);
        if (pres) { this.B(X, this.sol(X, Z) - (this.sol(X, Z) > 4 ? 5 : 0), Z, rot, Lx * r.entre(0.22, 0.34), h + (this.sol(X, Z) > 4 ? 5 : 0), (Lz / n) * r.entre(0.45, 0.7), { s: 3, l: r.entre(0.15, 0.5), t: 0.85 }); if (q.piscines && r.chance(q.piscines)) { const [U, V] = W(a + e * Lx * 0.06, b + v); this.piscines.push(U, this.sol(U, V), V, rot, r.entre(5, 8), r.entre(9, 14)); } if (r.chance(0.35)) this.arbres.push(X + r.entre(-14, 14), this.sol(X, Z), Z + r.entre(-14, 14), r.entre(0.7, 1.4)); }
        if (r.chance(0.6)) this.lampe(X + r.entre(-9, 9), this.sol(X, Z) + r.entre(3, 7), Z + r.entre(-9, 9), r.chance(0.7) ? L.chaud : L.blanc, r.entre(2.5, 6), 0, r.entre(0.3, 0.9));
      }
    }
  }
  parc(x, z, rot, Lx, Lz) { const r = this.r; this.parcs.push(x, z, rot, Lx, Lz); for (let i = 0; i < (Lx * Lz) / 700; i++) { const u = r.entre(-0.48, 0.48) * Lx, v = r.entre(-0.48, 0.48) * Lz, X = x + u * Math.cos(rot) - v * Math.sin(rot), Z = z + u * Math.sin(rot) + v * Math.cos(rot); (this.def.palmeraie && r.chance(0.4) ? this.palmiers.push(X, this.sol(X, Z), Z, r.entre(0.8, 1.2), r() * 6) : this.arbres.push(X, this.sol(X, Z), Z, r.entre(0.8, 1.8))); if (i % 4 === 0) this.lampe(X, this.sol(X, Z) + 5, Z, L.blanc, 7, 0, 0.8); } }

  // --- Un immeuble, avec plusieurs silhouettes possibles
  immeuble(q, x, z, rot, w, d, H, r = this.r) {
    let y = this.sol(x, z); if (y > 4) { y -= 9; H += 9; } const lim = this.plafond(x, z, Math.max(w, d) * 0.7) - y; if (lim < H) { if (lim < 14) return; H = lim * r.entre(0.8, 1); }
    const s = q.styles[Math.floor(r() * q.styles.length)], c = q.couronnes ? q.couronnes[Math.floor(r() * q.couronnes.length)] : 0, grand = H > 90, mode = !c ? 0 : grand ? r.choix([1, 1, 2, 2, 3, 4, 5, 6]) : r.chance(0.35) ? 2 : 0;
    const o = { s, l: clamp(r.entre(0.18, 0.75) * (q.eclat || 1), 0.08, 0.95), c, m: mode, t: s === 3 ? r.entre(0.6, 1) : r.entre(0.08, 0.95) }, forme = r();
    if (!grand) { if (r.chance(0.12) && H > 24) { this.B(x, y, z, rot, w, H, Math.min(w, d), { ...o, ronde: true }); return; } this.B(x, y, z, rot, w, H, d, o); if (H > 22 && r.chance(0.5)) this.B(x + r.entre(-0.2, 0.2) * w, y + H, z + r.entre(-0.2, 0.2) * d, rot, w * 0.35, r.entre(3, 6), d * 0.35, { s: 6, l: 0 }); return; }
    const sommet = (h) => { this.lampe(x, y + h + 3, z, L.rouge, 14, 0.05 + r() * 0.9, 1.6); };
    if (forme < 0.24) { // gradins
      const a = H * r.entre(0.5, 0.66), b = H * r.entre(0.8, 0.88); this.B(x, y, z, rot, w, a, d, { ...o, m: 0 }); this.B(x, y + a, z, rot, w * 0.8, b - a, d * 0.8, { ...o, m: mode === 3 ? 3 : 0 }); this.B(x, y + b, z, rot, w * 0.58, H - b, d * 0.58, { ...o, m: mode || 1, c: c || 1 });
      if (H > 170) { this.M.poutre([x, y + H, z], [x, y + H * 1.17, z], 0.9, [0.5, 0.5, 0.55], 0.25); this.lampe(x, y + H * 1.17, z, L.rouge, 16, r(), 1.8); } else sommet(H);
    } else if (forme < 0.38) { // ronde
      const D = Math.min(w, d) * 1.05; this.B(x, y, z, rot, D, H, D, { ...o, ronde: true }); this.B(x, y + H, z, rot, D * 0.55, 8, D * 0.55, { s: 6, l: 0, c: c || 1, m: 1, ronde: true }); sommet(H + 8);
    } else if (forme < 0.52) { // deux corps décalés
      const k = r.entre(0.72, 0.9), u = Math.cos(rot) * w * 0.25, v = Math.sin(rot) * w * 0.25; this.B(x - u, y, z - v, rot, w * 0.5, H, d, o); this.B(x + u, y, z + v, rot, w * 0.5, H * k, d * 0.86, { ...o, m: mode === 4 ? 2 : mode }); sommet(H);
    } else if (forme < 0.6 && H > 120) { // vrille : des tranches qui tournent
      const n = Math.round(H / 9), D = Math.min(w, d) * 0.92; for (let i = 0; i < n; i++) this.B(x, y + (H * i) / n, z, rot + (i / n) * 1.5, D, H / n - 0.5, D, { ...o, m: i === n - 1 ? 1 : 0, c: c || 2, s: 1, l: o.l, solide: i % 3 === 1 }); this.solide(x, y, z, rot, D, H, D, 1); sommet(H);
    } else { // dalle avec couronne technique
      this.B(x, y, z, rot, w, H, d, o); const h = r.entre(5, 11); this.B(x, y + H, z, rot, w * r.entre(0.5, 0.8), h, d * r.entre(0.5, 0.8), { s: 6, l: 0, c, m: c ? 1 : 0 }); sommet(H + h);
    }
    if (c && mode) { const col = this.def.leds[c]; this.lampe(x, y + H * 0.985, z, col, Math.min(w, d) * 1.7, 0, 0.35); }
  }

  // Lampadaires et arbres le long de l'eau
  promenade() {
    const r = this.r, R = this.def.rive || 5600; for (let z = -R; z < R; z += 30) for (let x = -R; x < R; x += 30) { let t = this.terre(x, z); if (t < -14 || t > 32) continue; const gx = (this.terre(x + 4, z) - this.terre(x - 4, z)) / 8, gz = (this.terre(x, z + 4) - this.terre(x, z - 4)) / 8, n = gx * gx + gz * gz; if (n < 0.2) continue; const k = (8 - t) / n; if (Math.abs(k) > 19) continue; const X = x + gx * k, Z = z + gz * k; if (Math.abs(this.terre(X, Z) - 8) > 4 || this.libre(X, Z) > 1 || this.def.sable?.(X, Z) > 0.5) continue;
      this.lampe(X, this.sol(X, Z) + 7, Z, r.chance(0.8) ? L.blanc : L.menthe, 8.5, 0, 0.9); if (r.chance(0.7)) (this.def.palmeraie ? this.palmiers : this.arbres).push(X + gx * 9, this.sol(X, Z), Z + gz * 9, r.entre(0.8, 1.3), ...(this.def.palmeraie ? [r() * 6] : [])); }
  }

  // Tout terrain resté vide près du centre devient un jardin
  jardins() {
    const r = this.r, R = this.def.rive || 5600, n = this.rues.length; for (let i = 0; i < n; i += 9) { const a = this.rues[i], b = this.rues[i + 2], c = this.rues[i + 3], e = this.rues[i + 5], L = Math.hypot(c - a, e - b), k = Math.ceil(L / 24); for (let j = 0; j <= k; j++) this.reserver(a + ((c - a) * j) / k, b + ((e - b) * j) / k, 22, 4); }
    for (const [x, z, d] of this.blocs) this.reserver(x, z, d, 4); const pas = 30, P = this.def.jardin || ((x, z) => Math.hypot(x, z) < R * 0.6);
    for (let z = -R; z < R; z += pas) for (let x = -R; x < R; x += pas) { const X = x + r.entre(-9, 9), Z = z + r.entre(-9, 9); if (!P(x, z) || this.terre(X, Z) < 14 || this.libre(X, Z) || this.def.sable?.(X, Z) > 0.5) continue; this.parcs.push(x, z, 0, pas + 8, pas + 8); if (r.chance(0.55)) (this.def.palmeraie && r.chance(0.4) ? this.palmiers.push(X, this.sol(X, Z), Z, r.entre(0.8, 1.3), r() * 6) : this.arbres.push(X, this.sol(X, Z), Z, r.entre(0.9, 1.9))); else if (r.chance(0.4)) this.lampe(X, this.sol(X, Z) + 5, Z, r.chance(0.7) ? L.chaud : L.blanc, 8, 0, 0.8); }
  }

  // --- Aéroport : dir = sens d'atterrissage
  piste({ x, z, dir, long = 2600, larg = 60 }) {
    const c = Math.cos(dir), s = Math.sin(dir), P = (u, v) => [x + u * c - v * s, z + u * s + v * c]; this.aeroport = { x, z, dir, long, larg, P, y: this.sol(x, z) };
    this.reserverBoite(x, z, long / 2 + 160, 260, dir, 3); for (const e of [-1, 1]) for (let u = 0; u < 3400; u += 14) { const [X, Z] = P(e * (long / 2 + u), 0); this.limiter(X, Z, 60 + u * 0.05, 3 + 4 + u * 0.045); }
    for (let u = -long / 2; u <= long / 2 + 1; u += 50) for (const v of [-1, 1]) { const [X, Z] = P(u, (v * larg) / 2 + v * 2); this.lampe(X, 3.8, Z, u > long / 2 - 500 ? L.or : L.blanc, 5, 0, 1.3); }
    for (let u = -long / 2 + 40; u < long / 2; u += 30) { const [X, Z] = P(u, 0); this.lampe(X, 3.5, Z, L.blanc, 2.6, 0, 0.9); }
    for (let v = -larg / 2; v <= larg / 2; v += 6) { let [X, Z] = P(-long / 2 - 4, v); this.lampe(X, 3.8, Z, L.vert, 5, 0, 1.5);[X, Z] = P(long / 2 + 4, v); this.lampe(X, 3.8, Z, L.rouge, 5, 0, 1.5); }
    for (let k = 1; k <= 26; k++) { const u = -long / 2 - k * 30, l = k === 10 ? 5 : 2; for (let v = -l; v <= l; v++) { const [X, Z] = P(u, v * 5); this.lampe(X, 5, Z, L.blanc, 5, 0, 1.3); } const [X, Z] = P(u, 0); if (k > 3) this.lampe(X, 6, Z, L.blanc, 22, 1 + ((26 - k) / 26) * 0.99, 1.8); }
    for (let u = -long / 2; u <= long / 2; u += 45) for (const v of [120, 142]) { const [X, Z] = P(u, v); this.lampe(X, 3.5, Z, L.bleu, 5, 0, 1.3); }
    const q = this.plat, bl = [0.85, 0.85, 0.82]; q.dans(x, 0, z, dir, () => { const a = long / 2, rc = (u0, u1, v0, v1, c, e = 0, y = 3) => q.quad([u0, y, v1], [u1, y, v1], [u1, y, v0], [u0, y, v0], c, e);
      rc(-a - 130, a + 130, -larg / 2 - 7, larg / 2 + 7, [0.055, 0.057, 0.065]); rc(-a - 60, a + 60, 118, 144, [0.06, 0.062, 0.07]); rc(-700, 700, 150, 206, [0.14, 0.14, 0.15], 0.35); for (const u of [-a + 30, -a / 2, 0, a / 2, a - 30]) rc(u - 14, u + 14, larg / 2, 120, [0.06, 0.062, 0.07]);
      for (let u = -a + 90; u < a - 90; u += 50) rc(u, u + 30, -0.6, 0.6, bl, 0.5, 3.06); for (const e of [-1, 1]) { for (let i = -5; i <= 5; i++) if (i) rc(e * (a - 8), e * (a - 46), i * 4.6 - 1.3, i * 4.6 + 1.3, bl, 0.6, 3.06); for (const s of [-1, 1]) { rc(e * (a - 330), e * (a - 380), s * 13 - 4, s * 13 + 4, bl, 0.6, 3.06); for (let k = 1; k < 4; k++) for (let j = 0; j < 3; j++) rc(e * (a - 150 - k * 130), e * (a - 172 - k * 130), s * (11 + j * 3) - 0.9, s * (11 + j * 3) + 0.9, bl, 0.5, 3.06); rc(-a, a, s * (larg / 2 - 1) - 0.5, s * (larg / 2 - 1) + 0.5, bl, 0.4, 3.06); } } rc(-a - 40, a + 40, 130.6, 131.4, [0.9, 0.7, 0.1], 0.5, 3.06); });
    // aérogare, hangars et tour de contrôle
    const [tx, tz] = P(0, 225); this.B(tx, 3, tz, dir, 620, 20, 42, { s: 0, l: 0.95, t: 0.55, c: 1, m: 2 }); for (let i = -4; i <= 4; i++) { const [X, Z] = P(i * 68, 190); this.B(X, 3, Z, dir, 10, 9, 46, { s: 0, l: 0.9, t: 0.5 }); const [U, V] = P(i * 68 + 34, 178); this.avionGare(U, V, dir - Math.PI / 2); }
    const [cx, cz] = P(400, 235); this.B(cx, 3, cz, dir, 12, 52, 12, { s: 6, l: 0, ronde: true }); this.B(cx, 55, cz, dir, 24, 9, 24, { s: 0, l: 1, t: 0.3, c: 1, m: 2, ronde: true }); this.lampe(cx, 68, cz, L.vert, 26, 0.5, 2);
    for (let i = 0; i < 5; i++) { const [X, Z] = P(-520 - i * 95, 228); this.B(X, 3, Z, dir, 78, 24, 62, { s: 6, l: 0, c: i % 2 ? 1 : 7, m: 1 }); }
    for (let i = -12; i < 12; i++) { const [X, Z] = P(i * 52, 165); this.lampe(X, 24, Z, L.blanc, 15, 0, 1.1); }
  }
  avionGare(x, z, rot) { this.M.dans(x, 3, z, rot, (m) => { const b = [0.75, 0.78, 0.82], c = this.r.choix([[0.7, 0.1, 0.08], [0.05, 0.25, 0.6], [0.9, 0.5, 0.1], [0.1, 0.5, 0.45]]); m.poutre([-19, 4.4, 0], [17, 4.4, 0], 2.1, b, 0.14, 8); m.poutre([17, 4.4, 0], [21, 4, 0], 1.3, b, 0.1, 8); for (const s of [-1, 1]) { m.quad([4, 3.6, s * 2], [-3, 3.6, s * 2], [-9, 4.6, s * 19], [-6, 4.6, s * 19], b, 0.1); m.quad([-6, 4.6, s * 19], [-9, 4.6, s * 19], [-3, 3.6, s * 2], [4, 3.6, s * 2], b, 0.1); m.poutre([4, 2.6, s * 7], [-1, 2.6, s * 7], 1.2, c, 0.1, 8); } m.quad([-13, 6, 0], [-19, 6, 0], [-22, 14, 0], [-19, 14, 0], c, 0.3); m.quad([-19, 14, 0], [-22, 14, 0], [-19, 6, 0], [-13, 6, 0], c, 0.3); }); }

  generer() {
    const d = this.def, r = this.r;
    // les couloirs des courses d'abord : la ville se construit autour
    for (const c of d.courses) { c.trace = courbe(c.anneaux, 12, !!c.boucle); if (!c.haut) for (const p of c.trace.pts) this.limiter(p[0], p[2], c.couloir || 34, p[1] - 20); }
    for (const p of courbe(d.balade, 16, true).pts) this.limiter(p[0], p[2], 60, p[1] - 45);
    if (d.aeroport) this.piste(d.aeroport);
    d.monuments(this, this.M);
    for (const h of d.routes) this.ruban(h.p, h);
    for (const q of d.quartiers) if (q.bloc) this.quartier(q);
    this.promenade(); d.decor?.(this, r); this.jardins();
    // la banlieue lointaine : juste des points de lumière jusqu'à l'horizon
    const loin = d.loin || { n: 16000, r0: 5200, r1: 15500, c: [L.sodium, L.chaud, L.blanc], densite: () => 1 };
    for (let i = 0, k = 0; k < loin.n && i < loin.n * 4; i++) {
      const a = r() * 6.283, D = loin.r0 + (loin.r1 - loin.r0) * Math.pow(r(), 0.8); let x = Math.cos(a) * D, z = Math.sin(a) * D; const m = Math.sin(Math.floor(a * 9) * 1.7) * 0.4, g = 130; if (r.chance(0.6)) { if (r.chance(0.5)) x = Math.round(x / g / 3) * g * 3; else z = Math.round(z / g / 3) * g * 3; }
      if (this.terre(clamp(x, -DEMI, DEMI), clamp(z, -DEMI, DEMI)) < 20 || this.libre(x, z) || !r.chance(loin.densite(x, z)) || bruit(x / 900, z / 900) < 0.28) continue; k++;
      this.lampe(x, this.sol(clamp(x, -DEMI, DEMI), clamp(z, -DEMI, DEMI)) + 8, z, r.choix(loin.c), r.entre(9, 20), 0, r.entre(0.5, 1.3) + m * 0.2);
    }
    for (const k of ['boites', 'rondes', 'lampes', 'autos', 'rues', 'solides', 'arbres', 'palmiers', 'piscines', 'parcs']) this[k] = new Float32Array(this[k]);
    this.occ = null; this.r = null;
  }
}
