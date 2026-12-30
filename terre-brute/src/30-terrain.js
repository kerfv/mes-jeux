/* ───────── 30 · TERRAIN : relief, piste, flaques, maillage adaptatif et matériau multi-couches ───────── */
const GLSL_RELIEF = /* glsl */`
uniform highp sampler2D uH,uHF;uniform sampler2D uMN,uNF,uMask;
float hD(vec2 p){vec2 g=p/${TX}+${RES / 2}.;ivec2 i=ivec2(floor(g));vec2 f=g-floor(g);ivec2 m=ivec2(${RES - 1});
 return mix(mix(texelFetch(uH,clamp(i,ivec2(0),m),0).r,texelFetch(uH,clamp(i+ivec2(1,0),ivec2(0),m),0).r,f.x),mix(texelFetch(uH,clamp(i+ivec2(0,1),ivec2(0),m),0).r,texelFetch(uH,clamp(i+1,ivec2(0),m),0).r,f.x),f.y);}
float hL(vec2 p){vec2 g=p/${TXL}.+${RESL / 2}.;ivec2 i=ivec2(floor(g));vec2 f=g-floor(g);ivec2 m=ivec2(${RESL - 1});
 return mix(mix(texelFetch(uHF,clamp(i,ivec2(0),m),0).r,texelFetch(uHF,clamp(i+ivec2(1,0),ivec2(0),m),0).r,f.x),mix(texelFetch(uHF,clamp(i+ivec2(0,1),ivec2(0),m),0).r,texelFetch(uHF,clamp(i+1,ivec2(0),m),0).r,f.x),f.y);}
float relief(vec2 p){vec2 a=abs(p);return max(a.x,a.y)<${MONDE / 2 - 1}.?hD(p):hL(p);}
`;

class Terrain {
  constructor(carte) { this.carte = carte; this.n = new Bruit(carte.graine); }

  async generer(etape) {
    const c = this.carte, n = this.n, H = this.H = new Float32Array(RES * RES);
    /* 1 · grandes formes, sur une grille de 4 m */
    const P = 4, M = MONDE / P + 9, G = new Float32Array(M * M); this.pg = { P, M, G };
    for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) G[j * M + i] = c.base((i - 4) * P - MONDE / 2, (j - 4) * P - MONDE / 2, n);
    etape(.05); await souffle();
    const F = this.F = new Float32Array(RESL * RESL);
    for (let j = 0; j < RESL; j++) for (let i = 0; i < RESL; i++) { const x = (i - RESL / 2) * TXL, z = (j - RESL / 2) * TXL, r = Math.max(Math.abs(x), Math.abs(z)); F[j * RESL + i] = r < MONDE / 2 + 8 ? this.grossier(x, z) : c.base(x, z, n) + (c.horizon ? c.horizon(x, z, n) * lisse(MONDE / 2, 1300, r) : 0); }
    etape(.1); await souffle();
    this.tracerPiste();
    etape(.13); await souffle();
    /* 2 · relief fin à 50 cm : interpolation B-spline des grandes formes + détails + piste */
    const K = P / TX, W = []; for (let k = 0; k < K; k++) { const t = k / K; W.push([(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6]); }
    const { idx, dist } = this.champ, pi = this.piste, pc = c.piste, L = pi.n, masque = this.masque = new Uint8Array(RES * RES * 4), alt = this.alt = new Uint8Array(RES * RES), ligne = new Float32Array(M);
    const dF = c.fin, larg = pc.largeur, ep = pc.epaule, am = c.rugosite ?? 1;
    for (let j = 0; j < RES; j++) {
      const z = (j - RES / 2) * TX, gj = Math.floor(j / K) + 3, wj = W[j % K];
      for (let i = 0; i < M; i++) ligne[i] = G[gj * M + i] * wj[0] + G[(gj + 1) * M + i] * wj[1] + G[(gj + 2) * M + i] * wj[2] + G[(gj + 3) * M + i] * wj[3];
      for (let i = 0; i < RES; i++) {
        const q = j * RES + i, x = (i - RES / 2) * TX, gi = Math.floor(i / K) + 3, wi = W[i % K];
        let h = ligne[gi] * wi[0] + ligne[gi + 1] * wi[1] + ligne[gi + 2] * wi[2] + ligne[gi + 3] * wi[3], b = 0, d = 99;
        const k = idx[q], bord = Math.max(Math.abs(x), Math.abs(z));
        if (k >= 0) d = Math.sqrt(dist[q]);
        if (dF) h = dF(x, z, h, n, d, this);
        const g1 = n.g(x * .16, z * .16), g2 = n.g(x * .47 + 40, z * .47);
        const det = (g1 * .34 + g2 * .11) * am;
        if (k >= 0) {
          const dx = x - pi.x[k], dz = z - pi.z[k], t = dx * pi.tx[k] + dz * pi.tz[k], lat = dx * pi.tz[k] - dz * pi.tx[k];
          const k2 = t > 0 ? (k + 1) % L : (k + L - 1) % L, u = Math.min(1, Math.abs(t)), y = mel(pi.y[k], pi.y[k2], u), a = Math.abs(lat), w = larg * mel(pi.l[k], pi.l[k2], u), dur = mel(pi.alt[k], pi.alt[k2], u);
          const blend = 1 - lisse(w * .92, w + ep, a + g1 * .7), tend = 1 - dur;
          // profil : deux ornières, bourrelet central, talus de boue sur les bords
          const or = pc.ornieres * tend * (.55 + .45 * g1), pr = -or * (Math.exp(-(((a - .92) / .34) ** 2)) - .28 * Math.exp(-((a / .45) ** 2))) + .10 * tend * Math.exp(-(((a - w - .3) / .55) ** 2));
          const bosse = pc.bosses * tend * (n.g(x * .24 + 9, z * .24) * .16 + g2 * .07);
          h = mel(h + det, y + pr + bosse - dur * a * a * .006, blend); b = blend;
          const m = q * 4; masque[m] = 255 * (1 - lisse(w * .75, w + 1.1, a + g2 * .55)); masque[m + 1] = borne(128 + lat * 15.9, 0, 255); masque[m + 2] = 255 * borne(pc.humide * (.75 + g1 * .5) * tend, 0, 1); alt[q] = 255 * dur * (1 - lisse(w - .35, w + .25, a + g2 * .25));
        } else { h += det; masque[q * 4 + 1] = 128; }
        if (bord > MONDE / 2 - 44) h = mel(h, this.lointain(x, z), lisse(MONDE / 2 - 44, MONDE / 2 - 4, bord));
        H[q] = h;
      }
      if (j % 256 === 255) { etape(.13 + .3 * j / RES); await souffle(); }
    }
    /* 3 · flaques creusées dans la piste, avec leur rebord */
    this.flaques = []; this.poserFlaques();
    for (const f of this.flaques) {
      const R = f.r * 1.7, i0 = Math.max(0, Math.floor((f.x - R) / TX + RES / 2)), i1 = Math.min(RES - 1, Math.ceil((f.x + R) / TX + RES / 2)), j0 = Math.max(0, Math.floor((f.z - R) / TX + RES / 2)), j1 = Math.min(RES - 1, Math.ceil((f.z + R) / TX + RES / 2));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = (i - RES / 2) * TX, z = (j - RES / 2) * TX, dx = x - f.x, dz = z - f.z, u = dx * f.tx + dz * f.tz, v = -dx * f.tz + dz * f.tx, r = Math.hypot(u / f.a, v / f.b) * (1 + .28 * n.g(x * .35 + 5, z * .35) + .12 * n.g(x * .9, z * .9)), q = j * RES + i;
        if (r > 1.6) continue; const rd = 1 - lisse(1.05, 1.6, r);
        H[q] = Math.max(H[q], mel(H[q], f.niveau + .05, rd * lisse(.85, 1.1, r))) ; H[q] = mel(H[q], Math.min(H[q], f.niveau - f.prof * (1 - r * r * .85) + .10 * n.g(x * .6, z * .6)), 1 - lisse(.8, 1.05, r));
        masque[q * 4 + 2] = Math.max(masque[q * 4 + 2], 255 * (1 - lisse(.9, 1.5, r)));
      }
    }
    etape(.45); await souffle();
    /* 4 · normales, couverture (neige, sable, mousse) et couvert forestier */
    const MN = this.MN = new Uint8Array(RES * RES * 4), cov = (...a) => c.couverture(...a);
    for (let j = 0; j < RES; j++) {
      const jm = Math.max(0, j - 1) * RES, jp = Math.min(RES - 1, j + 1) * RES, z = (j - RES / 2) * TX;
      for (let i = 0; i < RES; i++) {
        const q = j * RES + i, sx = H[j * RES + Math.max(0, i - 1)] - H[j * RES + Math.min(RES - 1, i + 1)], sz = H[jm + i] - H[jp + i], l = 1 / Math.sqrt(sx * sx + sz * sz + 1), x = (i - RES / 2) * TX, m = q * 4;
        MN[m] = 127.5 + 127.5 * sx * l; MN[m + 1] = 127.5 + 127.5 * sz * l; MN[m + 2] = 255; MN[m + 3] = alt[q];
        masque[m + 3] = 255 * borne(cov(x, z, H[q], l, n), 0, 1);
      }
      if (j % 256 === 255) { etape(.45 + .15 * j / RES); await souffle(); }
    }
    const NF = new Uint8Array(RESL * RESL * 4); for (let j = 0; j < RESL; j++) for (let i = 0; i < RESL; i++) { const f = (a, b) => F[borne(b, 0, RESL - 1) * RESL + borne(a, 0, RESL - 1)], sx = (f(i - 1, j) - f(i + 1, j)) / 16, sz = (f(i, j - 1) - f(i, j + 1)) / 16, l = 1 / Math.sqrt(sx * sx + sz * sz + 1), m = (j * RESL + i) * 4; NF[m] = 127.5 + 127.5 * sx * l; NF[m + 1] = 127.5 + 127.5 * sz * l; NF[m + 2] = 255 * borne(cov((i - RESL / 2) * TXL, (j - RESL / 2) * TXL, f(i, j), l, n), 0, 1); NF[m + 3] = 255; }
    const nn = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }, mm = { minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4 };
    this.tex = [texture(H, RES, RES, THREE.RedFormat, THREE.FloatType, nn), texture(F, RESL, RESL, THREE.RedFormat, THREE.FloatType, nn), texture(MN, RES, RES, THREE.RGBAFormat, THREE.UnsignedByteType, mm), texture(NF, RESL, RESL, THREE.RGBAFormat, THREE.UnsignedByteType, mm), texture(masque, RES, RES, THREE.RGBAFormat, THREE.UnsignedByteType, mm)];
    [U.uH.value, U.uHF.value, U.uMN.value, U.uNF.value, U.uMask.value] = this.tex;
    /* min / max par dalle de 16 m, pour n'afficher que ce qui est visible */
    this.mm = [];
    { const D = 64, a = new Float32Array(D * D * 2), pas = RES / D; for (let j = 0; j < D; j++) for (let i = 0; i < D; i++) { let lo = 1e9, hi = -1e9; for (let y = 0; y <= pas; y += 2) for (let x = 0; x <= pas; x += 2) { const h = H[Math.min(RES - 1, j * pas + y) * RES + Math.min(RES - 1, i * pas + x)]; if (h < lo) lo = h; if (h > hi) hi = h; } a[(j * D + i) * 2] = lo; a[(j * D + i) * 2 + 1] = hi; } this.mm.push([D, a]); for (let d = 32; d >= 1; d /= 2) { const [pd, pa] = this.mm.at(-1), b = new Float32Array(d * d * 2); for (let j = 0; j < d; j++) for (let i = 0; i < d; i++) { let lo = 1e9, hi = -1e9; for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const k = ((j * 2 + v) * pd + i * 2 + u) * 2; lo = Math.min(lo, pa[k]); hi = Math.max(hi, pa[k + 1]); } b[(j * d + i) * 2] = lo; b[(j * d + i) * 2 + 1] = hi; } this.mm.push([d, b]); } let lo = 1e9, hi = -1e9; for (const h of F) { if (h < lo) lo = h; if (h > hi) hi = h; } this.lim = [lo, hi]; }
    this.champG = this.champ; this.champ = null; etape(.62); await souffle();
  }

  grossier(x, z) { const { P, M, G } = this.pg, a = borne((x + MONDE / 2) / P + 4, 0, M - 1.001), b = borne((z + MONDE / 2) / P + 4, 0, M - 1.001), i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * M + i; return mel(mel(G[k], G[k + 1], u), mel(G[k + M], G[k + M + 1], u), v); }
  lointain(x, z) { const a = borne(x / TXL + RESL / 2, 0, RESL - 1.001), b = borne(z / TXL + RESL / 2, 0, RESL - 1.001), i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * RESL + i, F = this.F; return mel(mel(F[k], F[k + 1], u), mel(F[k + RESL], F[k + RESL + 1], u), v); }

  /** Piste : boucle fermée lissée, échantillonnée tous les mètres. */
  tracerPiste() {
    const c = this.carte, p = c.piste, courbe = new THREE.CatmullRomCurve3(p.points.map(q => new V3(q[0], 0, q[1])), true, 'centripetal'); courbe.arcLengthDivisions = 1200;
    const n = Math.round(courbe.getLength()), T = this.piste = { n, x: new Float32Array(n), z: new Float32Array(n), y: new Float32Array(n), tx: new Float32Array(n), tz: new Float32Array(n), l: new Float32Array(n), alt: new Float32Array(n), courbure: new Float32Array(n) };
    const pts = courbe.getSpacedPoints(n); let y = new Float32Array(n);
    for (let i = 0; i < n; i++) { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], l = Math.hypot(b.x - a.x, b.z - a.z); T.x[i] = pts[i].x; T.z[i] = pts[i].z; T.tx[i] = (b.x - a.x) / l; T.tz[i] = (b.z - a.z) / l; let h = this.grossier(pts[i].x, pts[i].z); if (p.plancher != null) h = Math.max(h, p.plancher); y[i] = h; T.l[i] = 1 + .22 * this.n.g(i * .021, 3.3); T.alt[i] = p.dur ? lisse(-.05, .1, p.dur(i / n, this.n)) : 0; }
    for (let i = 0; i < n; i++) { const j = (i + 6) % n, k = (i + n - 6) % n; T.courbure[i] = Math.atan2(T.tx[k] * T.tz[j] - T.tz[k] * T.tx[j], T.tx[k] * T.tx[j] + T.tz[k] * T.tz[j]) / 12; }
    const w = p.adoucir ?? 14; for (let r = 0; r < 3; r++) { const s = new Float32Array(n); let a = 0; for (let k = -w; k <= w; k++) a += y[(k + n) % n]; for (let i = 0; i < n; i++) { s[i] = a / (2 * w + 1); a += y[(i + w + 1) % n] - y[(i - w + n) % n]; } y = s; }
    for (let i = 0; i < n; i++) T.y[i] = y[i] + p.bosses * (this.n.g(i * .055, 7.7) * .32 + this.n.g(i * .13, 2.2) * .10) + (p.modif ? p.modif(i / n, i, y[i], T, this.n) : 0);
    if (p.plancher != null && p.gues) for (let i = 0; i < n; i++) { const b = this.grossier(T.x[i], T.z[i]); T.gue = T.gue || new Uint8Array(n); if (b < p.plancher - .3) T.gue[i] = 1; }
    this.choisirFlaques();
    const idx = new Int16Array(RES * RES).fill(-1), dist = new Float32Array(RES * RES).fill(1e9), R = p.largeur * 1.25 + p.epaule + 2, m = Math.ceil(R / TX);
    for (let k = 0; k < n; k++) { const ci = Math.round(T.x[k] / TX + RES / 2), cj = Math.round(T.z[k] / TX + RES / 2); for (let j = Math.max(0, cj - m); j <= Math.min(RES - 1, cj + m); j++) { const dz = (j - RES / 2) * TX - T.z[k], o = j * RES; for (let i = Math.max(0, ci - m); i <= Math.min(RES - 1, ci + m); i++) { const dx = (i - RES / 2) * TX - T.x[k], d = dx * dx + dz * dz; if (d < dist[o + i] && d < R * R) { dist[o + i] = d; idx[o + i] = k; } } } }
    this.champ = { idx, dist };
  }
  /** Emplacements des flaques : endroits plats de la piste ; le sol y est aplani. */
  choisirFlaques() {
    const T = this.piste, p = this.carte.piste, r = hasard(this.carte.graine + 5); this.semis = [];
    const pose = (s, a, b, lat, prof) => { s = Math.round(s); const pente = Math.abs(T.y[(s + 8) % T.n] - T.y[(s + T.n - 8) % T.n]); if (pente > 1.1) return false; if (T.alt[s % T.n] > .3) return false; const y0 = T.y[s % T.n], L = Math.ceil(a * 1.6 + 5); for (let k = -L; k <= L; k++) { const i = (s + k + T.n) % T.n; T.y[i] = mel(T.y[i], y0, 1 - lisse(a * 1.1, L, Math.abs(k))); } this.semis.push({ s: s % T.n, a, b, lat, prof }); return true; };
    for (const f of p.flaques || []) pose(...f);
    for (let s = 60, k = 0; k < (p.nbFlaques || 0) && s < T.n - 30; s += 14 + r() * 2 * T.n / p.nbFlaques, k++) pose(s, 2.2 + r() * 4.5, 1.3 + r() * 1.7, (r() - .5) * 2.6, .16 + r() * .24);
  }
  poserFlaques() { const T = this.piste; for (const f of this.semis) { const s = f.s, x = T.x[s] + T.tz[s] * f.lat, z = T.z[s] - T.tx[s] * f.lat; this.flaques.push({ x, z, a: f.a, b: f.b, r: Math.max(f.a, f.b), tx: T.tx[s], tz: T.tz[s], niveau: T.y[s] - .05, prof: f.prof, s }); } this.grF = new Map(); for (const f of this.flaques) for (let j = Math.floor((f.z - f.r * 1.4) / 16); j <= Math.floor((f.z + f.r * 1.4) / 16); j++) for (let i = Math.floor((f.x - f.r * 1.4) / 16); i <= Math.floor((f.x + f.r * 1.4) / 16); i++) { const k = i * 1000 + j; (this.grF.get(k) || this.grF.set(k, []).get(k)).push(f); } }

  /* ── lectures pour la physique ── */
  hauteur(x, z) {
    const a = x / TX + RES / 2, b = z / TX + RES / 2; if (a < 1 || b < 1 || a >= RES - 2 || b >= RES - 2) return this.lointain(x, z);
    const i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * RES + i, H = this.H, h0 = H[k], h3 = H[k + RES + 1]; return (h0 + (H[k + 1] - h0) * u) * (1 - v) + (H[k + RES] + (h3 - H[k + RES]) * u) * v;
  }
  normale(x, z, o) { const e = .45, a = this.hauteur(x - e, z) - this.hauteur(x + e, z), b = this.hauteur(x, z - e) - this.hauteur(x, z + e); return o.set(a, 2 * e, b).normalize(); }
  eau(x, z) { let n = this.carte.eau ? this.carte.eau.niveau : -1e9; const l = this.grF.get(Math.floor(x / 16) * 1000 + Math.floor(z / 16)); if (l) for (const f of l) if (f.niveau > n && Math.hypot(x - f.x, z - f.z) < f.r * 1.4) n = f.niveau; return n; }
  /** Nature du sol sous un point : proportions de chaque matière. */
  matiere(x, z, o) {
    const i = borne(Math.round(x / TX + RES / 2), 0, RES - 1), j = borne(Math.round(z / TX + RES / 2), 0, RES - 1), q = j * RES + i, m = q * 4, M = this.masque;
    o.piste = M[m] / 255; o.lat = (M[m + 1] - 128) / 15.9; o.humide = M[m + 2] / 255; o.cov = M[m + 3] / 255; o.dur = this.alt[q] / 255; const nx = this.MN[m] / 127.5 - 1, nz = this.MN[m + 1] / 127.5 - 1; o.pente = 1 - Math.sqrt(Math.max(0, 1 - nx * nx - nz * nz)); return o;
  }
  progression(x, z, pres) { const T = this.piste; let b = 0, d = 1e9; const f = pres == null ? 0 : pres - 60, n = pres == null ? T.n : 120; for (let k = 0; k < n; k++) { const i = (f + k + T.n * 2) % T.n, e = (T.x[i] - x) ** 2 + (T.z[i] - z) ** 2; if (e < d) { d = e; b = i; } } return { s: b, d: Math.sqrt(d) }; }

  /* ── affichage : dalles en arbre quaternaire (CDLOD) ── */
  construire(tex) {
    const c = this.carte, G = Q.grille, pos = new Float32Array((G + 1) ** 2 * 3), ind = [];
    for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) { pos[(j * (G + 1) + i) * 3] = i; pos[(j * (G + 1) + i) * 3 + 2] = j; }
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const a = j * (G + 1) + i, b = a + 1, d = a + G + 1, e = d + 1; if ((i + j) & 1) ind.push(a, d, b, b, d, e); else ind.push(a, d, e, a, e, b); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(ind); this.inst = new THREE.InstancedBufferAttribute(new Float32Array(600 * 4), 4); this.inst.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iD', this.inst);
    this.portee = [44, 92, 190, 390, 800, 1700, 3600];
    const k = c.sols, moy = tex.moyenne;
    this.mat = materiau(GLSL_RELIEF + `uniform vec3 uCam;uniform float uPortee[7];in vec4 iD;out vec3 vP;
      void main(){float s=iD.z/${G}.;vec2 p=iD.xy+position.xz*s;int l=int(iD.w);float d=distance(p,uCam.xz),r=uPortee[l],m=clamp((d/r-.72)/.24,0.,1.);vec2 f=mod(position.xz,2.);p-=f*s*m;vP=vec3(p.x,relief(p),p.y);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      GLSL_RELIEF.replace('uniform sampler2D uMN', 'uniform sampler2D uMN') + GLSL_TERRAIN, {
      uPortee: val(this.portee), uTA: val(tex.A), uTN: val(tex.N), uTile: val(k.tuiles.map(t => 1 / t)), uTeinte: val(k.teintes.map(h => { const q = lin(h[0]); return new V3(q.r, q.g, q.b).multiplyScalar(h[1] ?? 1); })), uMel: val(new V4(k.melange?.[0] ?? .5, k.melange?.[1] ?? .2, k.melange?.[2] ?? .02, k.melange?.[3] ?? 0)), uRoc: val(new V4(...k.roche)), uStrate: val(new V4(...(k.strates || [0, 1, 0, 0]))), uRel: val(k.relief || [1, 1, 1.2, 1.5, .7, .8]),
      uCovP: val(new V4(...(k.couv || [1.5, 1.2, .5, .25]))), uTrk: U.uTrk, uTrkP: U.uTrkP, uVeh: U.uVeh, uVehD: U.uVehD, uSec: val(k.sec ?? 0), uEauN: val(c.eau ? c.eau.niveau : -999),
    });
    this.maille = new THREE.Mesh(g, this.mat); this.maille.frustumCulled = false; this.maille.renderOrder = 10; this.maille.layers.set(0);
    this.moyennes = moy; return this.maille;
  }
  maj(cam, frustum) {
    const cx = cam.x, cz = cam.z, a = this.inst.array, R = this.portee; let n = 0; const bo = this._b || (this._b = new THREE.Box3());
    const visite = (x, z, t, l) => { // coin, taille, niveau
      const dx = Math.max(x - cx, 0, cx - x - t), dz = Math.max(z - cz, 0, cz - z - t), d = Math.hypot(dx, dz); let lo, hi; const dedans = x >= -MONDE / 2 && z >= -MONDE / 2 && x + t <= MONDE / 2 && z + t <= MONDE / 2;
      if (dedans) { const [D, m] = this.mm[l] || this.mm.at(-1), k = (Math.floor((z + MONDE / 2) / t) * D + Math.floor((x + MONDE / 2) / t)) * 2; lo = m[k]; hi = m[k + 1]; } else [lo, hi] = this.lim;
      bo.min.set(x, lo - 1, z); bo.max.set(x + t, hi + 1, z + t); if (!frustum.intersectsBox(bo)) return;
      if (l > 0 && d < R[l - 1]) { const h = t / 2; visite(x, z, h, l - 1); visite(x + h, z, h, l - 1); visite(x, z + h, h, l - 1); visite(x + h, z + h, h, l - 1); return; }
      if (n < 600) { a[n * 4] = x; a[n * 4 + 1] = z; a[n * 4 + 2] = t; a[n * 4 + 3] = l; n++; }
    };
    for (let j = -2; j < 2; j++) for (let i = -2; i < 2; i++) visite(i * 1024, j * 1024, 1024, 6);
    this.inst.clearUpdateRanges(); this.inst.addUpdateRange(0, n * 4); this.inst.needsUpdate = true; this.maille.geometry.instanceCount = n; this.nb = n;
  }
  liberer() { this.tex.forEach(t => t.dispose()); this.maille.geometry.dispose(); this.mat.dispose(); this.rtSoleil?.dispose(); }
}

/* couches : 0 sol A · 1 sol B · 2 piste · 3 roche · 4 couverture · 5 piste dure */
const GLSL_TERRAIN = /* glsl */`
in vec3 vP;
uniform mediump sampler2DArray uTA,uTN;uniform float uTile[6],uRel[6],uSec,uEauN;uniform vec3 uTeinte[6];uniform vec4 uMel,uRoc,uStrate,uCovP,uTrkP,uVeh,uVehD;uniform sampler2D uTrk;
vec2 gX,gY;float gK;
void lire(int l,vec2 q,vec2 dx,vec2 dy,out vec4 a,out vec4 n){float s=uTile[l];vec3 u=vec3(q*s,float(l));a=textureGrad(uTA,u,dx*s,dy*s);n=textureGrad(uTN,u,dx*s,dy*s);
#if QUAL>0
 const mat2 r=mat2(.8,.6,-.6,.8);float s2=s*.41;vec3 u2=vec3(r*q*s2+.37,float(l));vec4 a2=textureGrad(uTA,u2,r*dx*s2,r*dy*s2),n2=textureGrad(uTN,u2,r*dx*s2,r*dy*s2);n2.xy=(n2.xy-.5)*r+.5;float k=smoothstep(-.2,.2,gK+a2.a-a.a);a=mix(a,a2,k);n=mix(n,n2,k);
#endif
 a.rgb*=a.rgb;a.rgb*=uTeinte[l];}
void main(){
 vec2 p=vP.xz,w=p/MONDE+.5;vec3 V=uCam-vP;float dist=length(V);V/=dist;float hors=step(${MONDE / 2 - 1}.,max(abs(p.x),abs(p.y)));
 vec4 mn=texture(uMN,w),nf=texture(uNF,p/${LOIN}.+.5),m=texture(uMask,w);mn.rgb=mix(mn.rgb,vec3(nf.rg,1.),hors);m=mix(m,vec4(0.,.5,0.,nf.b),hors);float dur=mn.a*(1.-hors);
 vec3 N;N.xz=mn.rg*2.-1.;N.y=sqrt(max(.02,1.-dot(N.xz,N.xz)));N=normalize(N);
 gX=dFdx(p);gY=dFdy(p);vec4 b1=bruitT(p/61.),b2=bruitT(p/13.),b3=bruitT(p/291.);gK=(b2.g-.5)*2.2;
 float loinD=smoothstep(60.,260.,dist);
 // poids des couches
 float pente=1.-N.y,roc=smoothstep(uRoc.x,uRoc.y,pente+(b2.r-.5)*uRoc.z+(b1.g-.5)*uRoc.z);
 if(uStrate.z>0.)roc=max(roc,(1.-hors)*smoothstep(uStrate.z,uStrate.z+4.,vP.y+(b2.r-.5)*3.)*smoothstep(20.,90.,p.x+260.*smoothstep(14.,22.,vP.y)));
 float pis=smoothstep(.3,.7,m.r+(b2.b-.5)*.35);float solB=smoothstep(uMel.x-uMel.y,uMel.x+uMel.y,b1.r*.65+b2.g*.35+uMel.z);
 vec4 a,n;vec4 A=vec4(0.),T=vec4(0.);float S=0.,h;
 vec4 ca,cn;lire(0,p,gX,gY,A,T);float rel=uRel[0];
 if(solB>.01){lire(1,p,gX,gY,ca,cn);float k=smoothstep(-.12,.12,solB*1.4-.7+(ca.a-A.a)*.6);A=mix(A,ca,k);T=mix(T,cn,k);rel=mix(rel,uRel[1],k);}
 // piste
 float lat=(m.g-.5)*16.06,orn=exp(-carre((abs(lat)-.92)/.42));
 if(pis>.01){lire(2,p,gX,gY,ca,cn);float k=smoothstep(-.10,.14,pis*1.3-.65+(ca.a-A.a)*.45);A=mix(A,ca,k);T=mix(T,cn,k);rel=mix(rel,uRel[2],k);pis=k;}
 if(dur>.01){lire(5,p,gX,gY,ca,cn);float k=smoothstep(.35,.65,dur+(b2.b-.5)*.35-(A.a-.5)*.3);A=mix(A,ca,k);T=mix(T,cn,k);rel=mix(rel,uRel[5],k);dur=k;pis*=1.-k;}
 vec3 P3=vec3(T.x*2.-1.,0.,T.y*2.-1.)*rel;
 // roche plaquée sur les pentes (projection sur deux faces)
 if(roc>.01){vec3 q=vP,f=abs(N);f.xz=pow(f.xz,vec2(4.));float k2=f.x/(f.x+f.z+1e-4);vec4 a1,n1,a2,n2;vec3 dx=dFdx(vP),dy=dFdy(vP);
  lire(3,q.zy,dx.zy,dy.zy,a1,n1);lire(3,q.xy,dx.xy,dy.xy,a2,n2);vec4 ra=mix(a2,a1,k2),rn=mix(n2,n1,k2);vec3 r3=mix(vec3(n2.x*2.-1.,n2.y*2.-1.,0.),vec3(0.,n1.y*2.-1.,n1.x*2.-1.),k2);
  if(uStrate.x>0.){float y=vP.y+(b2.r-.5)*2.2+(b1.r-.5)*7.;float s1=bruitT(vec2(y*uStrate.y*.011,.37)).r,s2=bruitT(vec2(y*uStrate.y*.043,.71)).g;ra.rgb*=mix(vec3(1.),mix(vec3(.62,.46,.42),vec3(1.32,1.16,1.),smoothstep(.36,.62,s1*.6+s2*.4)),uStrate.x);r3.y+=(s2-.5)*1.6*uStrate.x;}
  float k=smoothstep(-.12,.12,roc*1.4-.7+(ra.a-A.a)*.7);A=mix(A,ra,k);T=mix(T,rn,k);P3=mix(P3,r3*uRel[3],k);pis*=1.-k;dur*=1.-k;roc=k;}
 // couverture : neige, sable soufflé, mousse
 float cov=0.;if(m.a>.01){lire(4,p,gX,gY,ca,cn);cov=smoothstep(0.,uCovP.w,m.a*uCovP.x-pente*uCovP.y-(A.a-.5)*uCovP.z-pis*(uMel.w+.55*orn)-dur*uMel.w*1.05+(b2.g-.5)*.5-.35);A=mix(A,ca,cov);T=mix(T,cn,cov);P3=mix(P3,vec3(cn.x*2.-1.,0.,cn.y*2.-1.)*uRel[4],cov);}
 float rug=T.z,ao=T.w;vec3 alb=A.rgb;h=A.a;
 // variations à grande échelle
 alb*=mix(.80,1.22,b3.r*.6+b1.g*.4);alb=mix(alb,alb*vec3(1.08,1.,.90),(b1.b-.5)*1.4*(1.-cov));
 float dq=clamp(dist/90.,0.,1.);
 // traces de pneus laissées en direct
 float hum=m.b*(1.-roc)*(1.-uSec);vec2 dt=p-uTrkP.xy;float zt=max(abs(dt.x),abs(dt.y));vec4 tr=vec4(0.);
 if(zt<uTrkP.z*.48){vec2 tu=p/uTrkP.z;float e=1./uTrkP.w;tr=texture(uTrk,tu);float f=(1.-smoothstep(uTrkP.z*.42,uTrkP.z*.48,zt))*(1.-dur)*(1.-.8*roc);tr*=f;
  if(tr.r>.004||texture(uTrk,tu,3.).r>.004){float x=texture(uTrk,tu+vec2(e,0)).r+.8*texture(uTrk,tu+vec2(e,0)).g-texture(uTrk,tu-vec2(e,0)).r-.8*texture(uTrk,tu-vec2(e,0)).g,y=texture(uTrk,tu+vec2(0,e)).r+.8*texture(uTrk,tu+vec2(0,e)).g-texture(uTrk,tu-vec2(0,e)).r-.8*texture(uTrk,tu-vec2(0,e)).g;
   P3.xz=mix(P3.xz,P3.xz*.35,tr.r*.8)+vec2(x,y)*1.5*f;h=mix(h,h*.55+.1,tr.r*.7);alb=mix(alb,alb*mix(vec3(.62),vec3(.70,.76,.86),cov),tr.r*.75);alb*=1.-.22*tr.g;rug=mix(rug,rug*.72,tr.r*(1.-uSec));ao*=1.-.3*tr.r;hum=min(1.,hum+.18*tr.r*(1.-cov)*(1.-uSec));}}
 // humidité : sol assombri, creux remplis d'eau qui reflètent le ciel
 hum=max(hum*(pis+.35*(1.-pis)),uPluie*.62*(1.-roc*.4))*(1.-cov*.85)*(1.-dur*.55);
 float rive=uEauN>-900.?1.-smoothstep(.0,.9,vP.y-uEauN+(b2.g-.5)*.5):0.;hum=max(hum,rive);
 hum=clamp(hum+pis*orn*.22*(1.-uSec)*(1.-cov),0.,1.);alb*=mix(1.,.66,hum);rug=mix(rug,max(.17,rug*.42),hum);
 float film=smoothstep(.0,.16,hum*1.02-h-.10*(1.-pis)+(b2.r-.5)*.4)*smoothstep(.12,.02,pente)*step(.02,hum);P3=mix(P3,vec3(0.),film*.93);rug=mix(rug,.07,film);alb*=mix(1.,.7,film);ao=mix(ao,1.,film*.7);
 N=normalize(N+P3*mix(1.,.35,loinD));
 // lumière
 vec3 sm=mn.b<1.||true?cartes(vP):vec3(1.);float sun=ombre(vP,vec3(mn.r*2.-1.,1.,mn.g*2.-1.),0.,sm);
 vec2 vd=p-uVeh.xz;vec2 vl=vec2(dot(vd,uVehD.xy),dot(vd,vec2(uVehD.y,-uVehD.x)));vec2 ve=max(abs(vl)-vec2(uVehD.z,uVehD.w)*.72,0.);float bas=1.-.80*exp(-dot(ve,ve)*3.2)*smoothstep(1.6,.35,uVeh.y-vP.y);
 float aoS=mix(1.,ao,.75*(1.-film))*mix(.72,1.,sm.b)*mix(1.,bas,.8);ao*=mix(.58,1.,sm.b)*bas;sun*=mix(1.,bas,.35);
 vec3 c=eclaire(vP,N,V,alb,rug,0.,ao,aoS,sun,0.);
 if(cov>.2){float sp=bruitT(p*3.1).a*bruitT(p*2.3+V.xz*3.).a;c+=uSunCol*sun*smoothstep(.42,.5,sp)*cov*.35*(1.-dq);}
 o=vec4(brume(c,vP),1.);
}`;
