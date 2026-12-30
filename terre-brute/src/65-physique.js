/* ───────── 65 · PHYSIQUE : corps rigide, suspension par roue, pneus, moteur, chocs, eau (240 calculs par seconde) ───────── */
// mu : adhérence · sp : glissement au pic · roul : résistance · mou : profondeur d'enfoncement · jet : ce que la roue projette
const SURFACES = {
  asphalte: { nom: 'Route', mu: 1.02, sp: .10, roul: .012, mou: 0, jet: null, son: 'route' },
  gravier: { nom: 'Gravier', mu: .80, sp: .17, roul: .022, mou: .15, jet: 'poussiere', son: 'gravier' },
  terre: { nom: 'Terre', mu: .80, sp: .18, roul: .028, mou: .3, jet: 'poussiere', son: 'gravier' },
  herbe: { nom: 'Herbe', mu: .68, sp: .19, roul: .045, mou: .4, jet: 'terre', son: 'herbe' },
  boue: { nom: 'Boue', mu: .60, sp: .27, roul: .070, mou: 1, jet: 'boue', son: 'boue' },
  neige: { nom: 'Neige', mu: .53, sp: .22, roul: .048, mou: .8, jet: 'neige', son: 'neige' },
  sable: { nom: 'Sable', mu: .64, sp: .32, roul: .085, mou: .9, jet: 'sable', son: 'sable' },
  roche: { nom: 'Roche', mu: .95, sp: .13, roul: .018, mou: 0, jet: null, son: 'route' },
};
const GRAV = 9.81, PAS = 1 / 240, ANGLES = [-1.12, -.62, -.24, .10, .44, .82, 1.22].map(a => [Math.sin(a), Math.cos(a)]);

class Vehicule {
  constructor(id, terrain, decor) {
    const d = this.d = VEHICULES[id], f = this.f = d.phys; this.id = id; this.T = terrain; this.D = decor; this.p = new V3(); this.q = new Quat(); this.v = new V3(); this.w = new V3(); this.pp = new V3(); this.pq = new Quat(); this.rp = new V3(); this.rq = new Quat();
    this.M = new Float64Array(9); this.F = [0, 0, 0]; this.C = [0, 0, 0]; this.reste = 0; this.dir = 0; this.dirV = 0; this.gaz = 0; this.frein = 0; this.rapport = 1; this.regime = f.regimes[0]; this.tPassage = 0; this.marche = 1; this.choc = 0; this.chocs = []; this.sol = null;
    const N = d.roues.length, z0 = f.cg[1]; const av = d.roues.filter(r => r.z > z0), ar = d.roues.filter(r => r.z <= z0), za = av.reduce((s, r) => s + r.z, 0) / av.length - z0, zr = z0 - ar.reduce((s, r) => s + r.z, 0) / ar.length; const mot = d.roues.reduce((s, r) => s + (r.mot || 0), 0);
    this.roues = d.roues.map((r, i) => { const o = { ...d.roue, ...(r.roue || {}) }, avant = r.z > z0, F0 = f.m * GRAV * (avant ? zr / (za + zr) / av.length : za / (za + zr) / ar.length), x0 = Math.min(f.course * .55, F0 / f.k); return { i, cote: Math.sign(r.x), x: r.x, y: r.y - x0 - f.cg[0], z: r.z - z0, ym: r.y - x0, R: o.R, L: o.L, F0, k: F0 / x0, x0, dir: r.dir || 0, mot: (r.mot || 0) / mot, main: !!r.frein, avant, rot: Math.random() * 6, om: 0, c: x0, cp: x0, cv: 0, N: 0, touche: false, px: 0, py: 0, pz: 0, nx: 0, ny: 1, nz: 0, vl: 0, vs: 0, gl: 0, eau: 0, prof: 0, s: null, m: { piste: 0, lat: 0, humide: 0, cov: 0, dur: 0, pente: 0 }, ang: 0, sPar: 0, vis: x0 }; });
    this.nR = N; this.paires = []; for (let i = 0; i < N; i += 2) this.paires.push([this.roues[i], this.roues[i + 1]]);
    // points durs de la caisse : dessous, pare-chocs, toit
    const X = d.demi[0] * .80, Zv = d.centre[2] + d.demi[2] * .95, Za = d.centre[2] - d.demi[2] * .95, b = d.roue.R * 1.05, H = d.haut; this.pts = [[X * .8, b + .12, Zv], [-X * .8, b + .12, Zv], [X * .8, b + .12, Za], [-X * .8, b + .12, Za], [X * .55, b * .82, 0], [-X * .55, b * .82, 0], [X, H * .55, Zv * .93], [-X, H * .55, Zv * .93], [X, H * .55, Za * .95], [-X, H * .55, Za * .95], [X, H * .6, 0], [-X, H * .6, 0], [X * .72, H, Zv * .16], [-X * .72, H, Zv * .16], [X * .72, H, Za * .62], [-X * .72, H, Za * .62]].map(q => [q[0], q[1] - f.cg[0], q[2] - z0]);
    this.boite = { x: d.demi[0] * .84, z0: Za - z0, z1: Zv - z0, y0: d.roue.R * .9 - f.cg[0], y1: H - f.cg[0] }; this.rayon = Math.hypot(this.boite.x, Math.max(-this.boite.z0, this.boite.z1)); const M = terrain.carte.matieres; this.S = { base: SURFACES[M.base], piste: SURFACES[M.piste], cov: SURFACES[M.cov], dur: SURFACES[M.dur], roche: SURFACES.roche, lit: SURFACES.gravier };
  }

  /* ── pose et repères ── */
  placer(x, z, cap, haut = 0) { const T = this.T, n = T.normale(x, z, new V3()), Y = n.clone().lerp(new V3(0, 1, 0), .15).normalize(), Z = new V3(Math.sin(cap), 0, Math.cos(cap)); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); const X = new V3().crossVectors(Y, Z); this.q.setFromRotationMatrix(new M4().makeBasis(X, Y, Z)); let h = -1e9; for (const r of this.roues) { const a = X.x * r.x + Z.x * r.z, b = X.z * r.x + Z.z * r.z, c = X.y * r.x + Z.y * r.z; h = Math.max(h, this.relief(x + a, z + b) - c); } this.p.set(x, h + this.f.cg[0] + .06 + haut, z); this.v.set(0, 0, 0); this.w.set(0, 0, 0); for (const r of this.roues) { r.om = 0; r.c = r.cp = r.vis = r.x0; r.cv = 0; } this.pp.copy(this.p); this.pq.copy(this.q); this.rp.copy(this.p); this.rq.copy(this.q); this.dir = this.dirV = 0; this.rapport = 1; this.marche = 1; this.regime = this.f.regimes[0]; this.reste = 0; this.immerge = 0; this.axes(); }
  axes() { const { x, y, z, w } = this.q, M = this.M; M[0] = 1 - 2 * (y * y + z * z); M[3] = 2 * (x * y + z * w); M[6] = 2 * (x * z - y * w); M[1] = 2 * (x * y - z * w); M[4] = 1 - 2 * (x * x + z * z); M[7] = 2 * (y * z + x * w); M[2] = 2 * (x * z + y * w); M[5] = 2 * (y * z - x * w); M[8] = 1 - 2 * (x * x + y * y); }
  get vitesse() { const M = this.M; return this.v.x * M[2] + this.v.y * M[5] + this.v.z * M[8]; }
  get debout() { return this.M[4]; }
  get cap() { return Math.atan2(this.M[2], this.M[8]); }

  /** Hauteur du sol, petits rochers et troncs compris (les gros sont traités comme des chocs). */
  relief(x, z) { let h = this.T.hauteur(x, z); const l = this.D?.proches(x, z); if (l) for (const o of l) { if (!o.t || !this.franchit(o)) continue; const dx = x - o.x, dz = z - o.z; let r; if (o.t === 1) { const c = Math.cos(o.rot), s = Math.sin(o.rot), u = (dx * c - dz * s) / o.ax, w = (dx * s + dz * c) / o.az; r = u * u + w * w; } else r = (dx * dx + dz * dz) / (o.r * o.r); if (r < 1) { const t = o.y + o.h * Math.sqrt(1 - r); if (t > h) h = t; } } return h; }
  franchit(o) { if (o.haut === undefined) o.haut = o.y + o.h - this.T.hauteur(o.x, o.z); return o.haut < this.d.roue.R * 1.02; }

  force(fx, fy, fz, rx, ry, rz) { const F = this.F, C = this.C; F[0] += fx; F[1] += fy; F[2] += fz; C[0] += ry * fz - rz * fy; C[1] += rz * fx - rx * fz; C[2] += rx * fy - ry * fx; }

  /** Avance la simulation de dt secondes. cmd : { gaz, frein, dir (−1 droite … 1 gauche), main, fige } */
  avancer(dt, cmd) {
    this.reste = Math.min(this.reste + dt, .1); let n = 0; this.commandes(dt, cmd); while (this.reste >= PAS) { this.pp.copy(this.p); this.pq.copy(this.q); this.pas(PAS, cmd); this.reste -= PAS; n++; }
    const a = this.reste / PAS; this.rp.lerpVectors(this.pp, this.p, a); this.rq.slerpQuaternions(this.pq, this.q, a); this.choc *= Math.exp(-dt * 6); return n;
  }

  commandes(dt, cmd) {
    const f = this.f, vl = this.vitesse, av = Math.abs(vl); let gaz = cmd.gaz, fr = cmd.frein;
    // marche avant / arrière automatique
    if (this.marche > 0 && fr > .1 && gaz < .1 && vl < .6 && !cmd.fige) this.marche = -1; else if (this.marche < 0 && gaz > .1 && vl > -.8) this.marche = 1; if (this.marche < 0) [gaz, fr] = [fr, gaz];
    if (cmd.fige) { gaz = cmd.gaz; fr = 1; } this.gaz = vers(this.gaz, gaz, gaz > this.gaz ? 9 : 14, dt); this.freinP = vers(this.freinP || 0, fr, 14, dt); this.main = cmd.main ? 1 : 0; this.fige = cmd.fige;
    // braquage : réduit avec la vitesse, aide au contre-braquage
    const lim = f.braquage / (1 + (av / 13.5) ** 1.55), M = this.M, lat = this.v.x * M[0] + this.v.y * M[3] + this.v.z * M[6] + this.w.y * this.roues[0].z, der = av > 3 && vl > 0 ? Math.atan2(lat, Math.max(av, 4)) : 0; this.derive = der; const but = borne(cmd.dir * lim + borne(der, -.5, .5) * .72 * lisse(3, 8, av), -f.braquage, f.braquage); this.dir = vers(this.dir, but, 11, dt);
  }

  moteur(dt) {
    const f = this.f, [ral, max] = f.regimes, vl = Math.abs(this.vitesse), g = this.marche < 0 ? 0 : this.rapport - 1, rap = f.rapports[g] * f.pont * (this.marche < 0 ? .95 : 1); let om = 0, tot = 0; for (const r of this.roues) { om += r.om * r.mot; tot += r.mot; } om /= tot;
    const R = this.roues[0].R, rm = om * rap * 9.549 * this.marche, rv = vl / R * rap * 9.549; const emb = ral + this.gaz * (max - ral) * .34; const but = this.fige ? ral + this.gaz * (max - ral) * .8 : Math.max(emb * (rm < emb ? 1 : 0), rm, ral); this.regime += (Math.min(but, max * 1.03) - this.regime) * Math.min(1, dt * (this.tPassage > 0 ? 9 : 22));
    this.tPassage -= dt; this.tAtt = (this.tAtt || 0) - dt; if (this.marche > 0 && this.tPassage <= 0 && this.tAtt <= 0) { const n = f.rapports.length, haut = max * mel(.62, .90, this.gaz); if (this.rapport < n && rm > haut && rv > haut * .72) { this.rapport++; this.tPassage = .20; this.tAtt = .7; this.passe = 1; } else if (this.rapport > 1) { const rb = rv * f.rapports[this.rapport - 2] / f.rapports[this.rapport - 1]; if (rb < max * mel(.46, .74, this.gaz) ) { this.rapport--; this.tPassage = .12; this.tAtt = .45; this.passe = -1; } } }
    if (this.fige) { for (const r of this.roues) r.couple = 0; return; }
    const x = this.regime / max, courbe = borne(.62 + 1.35 * x - 1.12 * x * x, .25, 1.03) * (x > 1 ? 0 : 1); let c = f.couple * courbe * this.gaz; if (this.tPassage > 0) c *= .15; if (vl > f.vmax * (this.marche < 0 ? .24 : 1)) c *= Math.max(0, 1 - (vl - f.vmax * (this.marche < 0 ? .24 : 1)) / 1.5); let pat = 0, np = 0; for (const r of this.roues) if (r.mot) { pat += Math.abs(r.om * r.R - r.vl); np++; } pat /= np; this.patine = pat; c *= 1 - .72 * lisse(4.5, 11, pat);
    const fm = (1 - this.gaz) * f.couple * .10 * x * (rm > ral ? 1 : 0), total = (c * this.marche * .88 - fm * Math.sign(om)) * rap; this.effort = c / f.couple;
    for (const r of this.roues) r.couple = total * r.mot; // différentiels à glissement limité : les roues d'un même pont, puis les ponts entre eux, s'entraînent
    const ko = f.inertieR / PAS * .16; for (const [a, b] of this.paires) { const d = borne((a.om - b.om) * ko, -900, 900); a.couple -= d; b.couple += d; } if (tot > 0) for (const r of this.roues) if (r.mot) r.couple += borne((om - r.om) * ko * .7, -1200, 1200);
  }

  pas(dt, cmd) {
    const { f, M, F, C, p, v, w, T } = this; this.axes(); F[0] = F[2] = 0; F[1] = -f.m * GRAV; C[0] = C[1] = C[2] = 0; this.moteur(dt); const Xx = M[0], Xy = M[3], Xz = M[6], Yx = M[1], Yy = M[4], Yz = M[7], Zx = M[2], Zy = M[5], Zz = M[8]; const wx = Xx * w.x + Yx * w.y + Zx * w.z, wy = Xy * w.x + Yy * w.y + Zy * w.z, wz = Xz * w.x + Yz * w.y + Zz * w.z;
    const vlC = v.x * Zx + v.y * Zy + v.z * Zz; let nt = 0;
    /* 1 · contact de chaque roue avec le relief */
    for (const r of this.roues) {
      const de = r.dir * this.dir; r.ang = de; const cs = Math.cos(de), sn = Math.sin(de), fx = Xx * sn + Zx * cs, fy = Xy * sn + Zy * cs, fz = Xz * sn + Zz * cs, hx = p.x + Xx * r.x + Yx * r.y + Zx * r.z, hy = p.y + Xy * r.x + Yy * r.y + Zy * r.z, hz = p.z + Xz * r.x + Yz * r.y + Zz * r.z; let best = -9, bx = hx, bz = hz, som = 0, sw = 0;
      if (Yy > .12) for (let k = 0; k < 7; k++) { const [s, c] = ANGLES[k], e = (k & 1 ? .3 : -.3) * r.L * r.cote, x = hx + (fx * s - Yx * c) * r.R + Xx * e, y = hy + (fy * s - Yy * c) * r.R + Xy * e, z = hz + (fz * s - Yz * c) * r.R + Xz * e, l = (this.relief(x, z) - y) / Math.max(.4, Yy); if (l > best) { best = l; bx = x; bz = z; } }
      r.touche = best > 0 && best < f.course + 1.2; const c0 = r.c; if (!r.touche) { r.N = 0; r.c = Math.max(0, r.c - 2.6 * dt); r.cv = 0; r.cp = r.c; r.vis = r.c; r.gl *= .98; continue; }
      nt++; r.c = best; const cv = borne((best - r.cp) / dt, -5, 5); r.cp = best; r.cv += (cv - r.cv) * .35; r.vis = Math.min(best, f.course + .02);
      const e = .22, a = this.relief(bx - e, bz) - this.relief(bx + e, bz), b = this.relief(bx, bz - e) - this.relief(bx, bz + e), l = 1 / Math.hypot(a, 2 * e, b); r.nx = a * l; r.ny = 2 * e * l; r.nz = b * l; r.px = bx; r.pz = bz; r.py = hy + (best - r.R) * Yy; r.hx = hx; r.hy = hy; r.hz = hz; r.fx = fx; r.fy = fy; r.fz = fz;
    }
    /* 2 · efforts de suspension */
    for (const [a, b] of this.paires) { const d = (Math.min(a.touche ? a.c : 0, f.course) - Math.min(b.touche ? b.c : 0, f.course)) * f.barre; a.anti = d; b.anti = -d; }
    for (const r of this.roues) if (r.touche) { const but = r.c - f.course; let N = r.k * Math.min(r.c, f.course) + r.anti + borne(r.cv * f.c * (r.cv > 0 ? .85 : 1.15), -r.F0 * 1.6, r.F0 * 2.6); if (but > 0) N += but * r.k * 5; r.N = borne(N, 0, r.F0 * 6.5); } else r.N = 0;
    /* 3 · pneus : glissement combiné, sol par sol */
    for (const r of this.roues) {
      const iner = f.inertieR; if (!r.touche || r.N <= 0) { let o = r.om + r.couple / iner * dt; const fr = (this.freinP * f.freins / this.nR * r.R * .8 + (this.main && r.main ? f.freins * .6 : 0)) / iner * dt; r.om = Math.abs(o) < fr ? 0 : o - Math.sign(o) * fr; r.om *= 1 - .25 * dt; r.rot += r.om * dt; r.gl = 0; continue; }
      const S = this.sousRoue(r), n = [r.nx, r.ny, r.nz], rx = r.px - p.x, ry = r.py - p.y, rz = r.pz - p.z; let k = r.fx * r.nx + r.fy * r.ny + r.fz * r.nz, ax = r.fx - n[0] * k, ay = r.fy - n[1] * k, az = r.fz - n[2] * k, l = 1 / Math.hypot(ax, ay, az); ax *= l; ay *= l; az *= l; const sx = n[1] * az - n[2] * ay, sy = n[2] * ax - n[0] * az, sz = n[0] * ay - n[1] * ax; // sx,sy,sz pointe vers la gauche
      const ux = v.x + wy * rz - wz * ry, uy = v.y + wz * rx - wx * rz, uz = v.z + wx * ry - wy * rx, vl = ux * ax + uy * ay + uz * az, vs = ux * sx + uy * sy + uz * sz; r.vl = vl; r.vs = vs;
      const ref = Math.max(Math.abs(vl), Math.abs(r.om * r.R) * .85, .7), mu = r.mu * f.mu * (1 - .07 * borne(r.N / r.F0 - 1, -1, 3)) * (r.avant ? 1.0 : (f.arriere ?? 1.03)), gx = (r.om * r.R - vl) / ref, gy = -vs / ref, g = Math.hypot(gx, gy), t = g / r.sp, fg = t < 1 ? t * (2 - t) : f.glisse + (1 - f.glisse) * Math.exp(-(t - 1) * .55), Ks = mu * r.N * (g > 1e-5 ? fg / g : 2 / r.sp) / ref;
      // rotation de la roue, résolue avec l'adhérence pour rester stable
      const den = iner + dt * Ks * r.R * r.R; let om = (iner * r.om + dt * (r.couple + Ks * vl * r.R)) / den; const fr = (this.freinP * f.freins * (r.avant ? 1.15 : .85) / this.nR * r.R * 1.8 + (this.main && r.main ? f.freins * .75 : 0)) * dt / den; om = Math.abs(om) < fr ? 0 : om - Math.sign(om) * fr; r.om = om; r.rot += om * dt;
      let Fl = Ks * (om * r.R - vl), Fs = -Ks * vs; const mx = mu * r.N, q = Math.hypot(Fl, Fs); if (q > mx) { Fl *= mx / q; Fs *= mx / q; } Fl -= borne(r.roul * r.N * (1 + Math.abs(vl) * .025), 0, Math.abs(vl) * f.m / this.nR / dt * .5) * Math.sign(vl) ; r.gl = Math.hypot(om * r.R - vl, vs); r.Fl = Fl;
      this.force(n[0] * r.N, n[1] * r.N, n[2] * r.N, rx, ry, rz); const hl = ry * .72, hs = ry * (1 - f.roulis); this.force(ax * Fl, ay * Fl, az * Fl, rx, hl, rz); this.force(sx * Fs, sy * Fs, sz * Fs, rx, hs, rz); r.sPar += Math.abs(vl) * dt;
    }
    /* 4 · air, eau, appui */
    const sp = v.length(), Ka = .6 * f.aero * sp; F[0] -= Ka * v.x; F[1] -= Ka * v.y * .6; F[2] -= Ka * v.z; if (f.appui && nt) { const a = f.appui * sp * sp; F[0] -= Yx * a; F[1] -= Yy * a; F[2] -= Yz * a; }
    const ne = T.eau(p.x, p.z), bas = p.y - f.cg[0], pr = ne - bas; this.prof = pr; if (pr > 0) { const H = this.d.haut, fr = borne(pr / H, 0, 1), kx = 520 * fr * this.d.demi[0] * 2 * H * .5 * Math.max(sp, .8) + f.m * fr * .5; F[0] -= kx * v.x; F[1] += f.m * GRAV * .42 * fr - f.m * fr * 1.2 * v.y; F[2] -= kx * v.z; C[0] -= wx * f.I[0] * fr * 2; C[1] -= wy * f.I[1] * fr * 1.4; C[2] -= wz * f.I[2] * fr * 2; }
    /* 5 · caisse contre le sol */
    let racle = 0; const Kp = f.m * 95, Cp = f.m * 7; for (const q of this.pts) { const rx = Xx * q[0] + Yx * q[1] + Zx * q[2], ry = Xy * q[0] + Yy * q[1] + Zy * q[2], rz = Xz * q[0] + Yz * q[1] + Zz * q[2], e = this.relief(p.x + rx, p.z + rz) - (p.y + ry); if (e <= 0) continue; const n = this._n || (this._n = new V3()); T.normale(p.x + rx, p.z + rz, n); const ux = v.x + wy * rz - wz * ry, uy = v.y + wz * rx - wx * rz, uz = v.z + wx * ry - wy * rx, vn = ux * n.x + uy * n.y + uz * n.z, N = borne(e * n.y * Kp - vn * Cp, 0, f.m * 60); let tx = ux - n.x * vn, ty = uy - n.y * vn, tz = uz - n.z * vn; const vt = Math.hypot(tx, ty, tz), fr = Math.min(.42 * N, vt * f.m * 8) / Math.max(vt, 1e-3); this.force(n.x * N - tx * fr, n.y * N - ty * fr, n.z * N - tz * fr, rx, ry, rz); racle = Math.max(racle, vt * Math.min(1, N / (f.m * 4))); if (vn < -2.2) this.heurt(-vn * .7, p.x + rx, p.y + ry, p.z + rz, 'sol'); } this.racle = racle;
    /* 6 · bords du monde */
    const B = MONDE / 2 - 34; for (const [k, i] of [['x', 0], ['z', 2]]) { const e = Math.abs(p[k]) - B; if (e > 0) F[i] -= Math.sign(p[k]) * f.m * (e * 6 + Math.max(0, v[k] * Math.sign(p[k])) * 3); }
    /* 7 · intégration */
    v.x += F[0] / f.m * dt; v.y += F[1] / f.m * dt; v.z += F[2] / f.m * dt; const cx = Xx * C[0] + Xy * C[1] + Xz * C[2], cy = Yx * C[0] + Yy * C[1] + Yz * C[2], cz = Zx * C[0] + Zy * C[1] + Zz * C[2], [I0, I1, I2] = f.I; w.x += (cx - (I2 - I1) * w.y * w.z) / I0 * dt; w.y += (cy - (I0 - I2) * w.z * w.x) / I1 * dt; w.z += (cz - (I1 - I0) * w.x * w.y) / I2 * dt;
    const am = nt ? 1 - .35 * dt : 1 - .9 * dt; w.multiplyScalar(am); const wl = w.length(); if (wl > 7) w.multiplyScalar(7 / wl); p.x += v.x * dt; p.y += v.y * dt; p.z += v.z * dt;
    const q = this.q, h = dt * .5, a = w.x * h, b = w.y * h, c = w.z * h, { x, y, z, w: s } = q; q.set(x + s * a + y * c - z * b, y + s * b + z * a - x * c, z + s * c + x * b - y * a, s - x * a - y * b - z * c).normalize(); this.nt = nt; this.air = nt ? 0 : (this.air || 0) + dt;
    // à l'arrêt sans gaz : le véhicule reste immobile
    if (nt > 2 && sp < .35 && this.gaz < .04 && wl < .25) { const e = Math.exp(-dt * 26); v.x *= e; v.z *= e; w.y *= e; }
    this.obstacles(dt);
  }

  /** Mélange les matières présentes sous la roue. */
  sousRoue(r) {
    const m = this.T.matiere(r.px, r.pz, r.m), S = this.S; let mu = S.base.mu, sp = S.base.sp, ro = S.base.roul, dom = S.base, dt = .5, mou = S.base.mou; const mix = (s, k) => { if (k <= 0) return; mu = mel(mu, s.mu, k); sp = mel(sp, s.sp, k); ro = mel(ro, s.roul, k); mou = mel(mou, s.mou, k); if (k > .45) dom = s; };
    mix(S.piste, m.piste); mix(S.dur, m.dur); const t = this.T.carte.sols.roche; mix(S.roche, lisse(t[0], t[1], m.pente) * (1 - m.dur)); mix(S.cov, m.cov * (this.T.carte.couvPhys ?? 1) * (1 - .55 * m.piste) * (1 - .4 * m.dur)); const he = this.T.eau(r.px, r.pz) - r.py; r.prof = Math.max(0, he); if (he > .02) { mix(S.lit, .5 * lisse(.02, .3, he)); mu *= 1 - .10 * lisse(.02, .35, he); ro += .05 * lisse(.0, .35, he); }
    mu *= 1 - .10 * m.humide * (dom === S.dur ? 1 : .6); const tt = this.f.toutTerrain ?? 1; mu = mel(mu, Math.max(mu, .78), (tt - 1)); r.mu = mu; r.sp = sp; r.roul = ro; r.mou = mou; r.s = dom; return dom;
  }

  heurt(f, x, y, z, type) { if (f < 1) return; this.choc = Math.min(1.6, this.choc + f * .07); if (this.chocs.length < 6) this.chocs.push({ f, x, y, z, type }); }

  /** Arbres, gros rochers et troncs : la caisse est un rectangle orienté, l'obstacle un disque ou une ellipse. */
  obstacles() {
    const { p, v, w, M, f, boite: B } = this, D = this.D; if (!D) return; const Zx = M[2], Zz = M[8], Xx = M[0], Xz = M[6], lz = Math.hypot(Zx, Zz) || 1, lx = Math.hypot(Xx, Xz) || 1, zx = Zx / lz, zz = Zz / lz, xx = zz, xz = -zx, vus = this._vus || (this._vus = new Set()); vus.clear(); const zMoy = (B.z0 + B.z1) / 2, demi = (B.z1 - B.z0) / 2;
    for (let j = Math.floor((p.z - this.rayon) / 8); j <= Math.floor((p.z + this.rayon) / 8); j++) for (let i = Math.floor((p.x - this.rayon) / 8); i <= Math.floor((p.x + this.rayon) / 8); i++) { const l = D.grille.get(i * 4096 + j); if (!l) continue; for (const o of l) {
      if (vus.has(o)) continue; vus.add(o); if (o.t && this.franchit(o)) continue; const dx = o.x - p.x, dz = o.z - p.z; if (dx * dx + dz * dz > (this.rayon + o.r) ** 2) continue; if (p.y + B.y0 > o.y + o.h || p.y + B.y1 < o.y) continue;
      const u = dx * xx + dz * xz, k = dx * zx + dz * zz - zMoy, cu = borne(u, -B.x, B.x), ck = borne(k, -demi, demi); let nx, nz, e, eu = u - cu, ek = k - ck, d = Math.hypot(eu, ek); let R = o.r; if (o.t === 1 && d > 1e-4) { const a = (eu * xx + ek * zx) / d, b = (eu * xz + ek * zz) / d, c = Math.cos(o.rot), s = Math.sin(o.rot), q = a * c - b * s, t = a * s + b * c; R = 1 / Math.sqrt((q / o.ax) ** 2 + (t / o.az) ** 2); }
      if (d > R) continue; if (d < 1e-4) { const a = B.x - Math.abs(u), b = demi - Math.abs(k); if (a < b) { eu = Math.sign(u) || 1; ek = 0; e = R + a; } else { eu = 0; ek = Math.sign(k) || 1; e = R + b; } } else { eu /= d; ek /= d; e = R - d; } nx = -(eu * xx + ek * zx); nz = -(eu * xz + ek * zz);
      if (o.t === 0 && o.r < .1) { const s = Math.exp(-.02 * 1200 / f.m); v.x *= s; v.z *= s; if (!o.vu) { o.vu = 1; this.heurt(2.5, o.x, p.y, o.z, 'branche'); } continue; } // jeune arbre : il plie
      const ry = borne((Math.max(o.y, p.y + B.y0) + Math.min(o.y + o.h, p.y + B.y1)) / 2 - p.y, -.35, .35), rx = cu * xx + (ck + zMoy) * zx, rz = cu * xz + (ck + zMoy) * zz; const wx = M[0] * w.x + M[1] * w.y + M[2] * w.z, wy = M[3] * w.x + M[4] * w.y + M[5] * w.z, wz = M[6] * w.x + M[7] * w.y + M[8] * w.z, ux = v.x + wy * rz - wz * ry, uz = v.z + wx * ry - wy * rx, vn = ux * nx + uz * nz; p.x += nx * e * .35; p.z += nz * e * .35; if (vn >= 0) continue;
      const cy = rz * nx - rx * nz, im = 1 / f.m + cy * cy / f.I[1], J = -vn * 1.12 / im, tx = -nz, tz = nx, vt = ux * tx + uz * tz, ct = rz * tx - rx * tz, Jt = borne(-vt / (1 / f.m + ct * ct / f.I[1]), -.28 * J, .28 * J), jx = nx * J + tx * Jt, jz = nz * J + tz * Jt; v.x += jx / f.m; v.z += jz / f.m; const ay = (rz * jx - rx * jz) / f.I[1], ax = ry * jz, az = -ry * jx; w.y += ay * M[4]; w.x += (M[0] * ax + M[6] * az) / f.I[0] * .5; w.z += (M[2] * ax + M[8] * az) / f.I[2] * .35; this.heurt(-vn, p.x + rx, p.y + ry, p.z + rz, o.t === 1 ? 'roche' : 'bois');
    } }
  }
}
