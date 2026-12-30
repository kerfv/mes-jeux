/* ───────── 45 · DÉCOR : place arbres, plantes, rochers et obstacles sur la carte ───────── */
const ton = (hex, f = 1, w = 0) => { const c = lin(hex); return new V4(c.r * f, c.g * f, c.b * f, w); };
class Decor {
  constructor(scene, carte, terrain, tex, ombres) { Object.assign(this, { scene, carte, terrain, tex, ombres }); this.groupes = []; this.jeter = []; this.grille = new Map(); this.arbres = []; this.nbInst = 0; }

  distPiste(x, z) { const i = Math.round(x / TX + RES / 2), j = Math.round(z / TX + RES / 2); if (i < 0 || j < 0 || i >= RES || j >= RES) return 99; const { idx, dist } = this.dist, k = j * RES + i; return idx[k] < 0 ? 99 : Math.sqrt(dist[k]); }
  obstacle(o) { const R = o.r + .1; for (let j = Math.floor((o.z - R) / 8); j <= Math.floor((o.z + R) / 8); j++) for (let i = Math.floor((o.x - R) / 8); i <= Math.floor((o.x + R) / 8); i++) { const k = i * 4096 + j; let l = this.grille.get(k); if (!l) this.grille.set(k, l = []); l.push(o); } }
  proches(x, z) { return this.grille.get(Math.floor(x / 8) * 4096 + Math.floor(z / 8)); }

  matFeuilles(tx, e) { const f = (cuit = 0) => materiau(VS_PLANTE, FS_FEUILLES, { uTex: val(tx), uTon: val(new V4(...(e.ton || [1, 1, 1]), e.vari ?? 1)), uTrans: val(cuit ? 0 : e.trans ?? .8), uLod: val(new V4(-2, -1, 1e5, 2e5)), uHaut: val(e.haut || 1) }, { defines: { SOUPLE: (e.souple ?? 1).toFixed(2), ...(cuit ? { CUIT: cuit } : {}) }, side: THREE.DoubleSide, alphaToCoverage: !cuit && Q.msaa > 0 }); return f; }
  matBois(e) { return (cuit = 0) => materiau(VS_PLANTE, FS_BOIS, { uTA: val(this.tex.A), uTN: val(this.tex.N), uTon: val(new V4(...(e.tonBois || [1, 1, 1]), e.reliefBois ?? .9)), uCouche: val(e.couche ?? this.ecorce), uEch: val(e.ech ?? 1), uLod: val(new V4(-2, -1, 1e5, 2e5)), uHaut: val(e.haut || 1) }, { defines: { SOUPLE: (e.souple ?? 1).toFixed(2), ...(e.type === 'cactus' ? { CACTUS: 1 } : {}), ...(cuit ? { CUIT: cuit } : {}) } }); }
  matOmbre(tx, e) { return materiau(VS_PLANTE.replace('out vec3 vP,vN,vC;', 'vec3 vP,vN,vC;'), FS_OMBRE, { uTex: val(tx), uPlein: val(tx ? 0 : 1), uLod: val(new V4(-2, -1, 1e5, 2e5)), uHaut: val(1) }, { defines: { SOUPLE: (e.souple ?? 1).toFixed(2) }, side: THREE.DoubleSide }); }
  lod(m, a, b, c, d) { m.uniforms.uLod = val(new V4(a, b, c, d)); return m; }

  /** Tirage régulier perturbé : un essai par case de « pas » mètres. */
  semer(pas, graine, fn, demi = MONDE / 2 - 12) { const r = hasard(graine), n = Math.floor(demi * 2 / pas); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = -demi + (i + .1 + r() * .8) * pas, z = -demi + (j + .1 + r() * .8) * pas; fn(x, z, r); } }

  async construire(etape) {
    const c = this.carte, T = this.terrain, v = c.vegetation, L = Q.lod; this.dist = T.champG; this.ecorce = c.sols.noms.length - 1; let k = 0;
    /* arbres */
    for (const e of v.arbres) {
      const nv = e.variantes || 2, sem = Array.from({ length: nv }, () => []), larg = c.piste.largeur; e.fait = 0;
      this.semer(e.pas / Math.sqrt(Q.arbres), c.graine * 7 + (++k) * 131, (x, z, r) => { const a = r(), b = r(), s = mel(e.echelle[0], e.echelle[1], r()), q = r(), d = this.distPiste(x, z); if (d < larg + (e.marge ?? 1.7)) return; const h = T.hauteur(x, z); if (T.eau(x, z) > h - (e.eau ?? -.3)) return; const ny = T.normale(x, z, this._n || (this._n = new V3())).y, dn = e.densite(x, z, h, ny, T.n, d); if (a > dn) return; const i = b * nv | 0; sem[i].push({ x, y: h - .1, z, s, rot: q * 6.28, v: (i + .02 + r() * .96) / nv, t: 0, n: c.matieres.cov !== 'neige' ? 0 : borne(c.couverture(x, z, h, 1, T.n) * (e.neige ?? 1), 0, 1) }); });
      const horiz = Array.from({ length: nv }, () => []);
      if (e.loin) this.semer(e.loin / Math.sqrt(Q.arbres), c.graine * 11 + k, (x, z, r) => { if (Math.max(Math.abs(x), Math.abs(z)) < MONDE / 2 - 4) return; const h = T.lointain(x, z); if (c.eau && h < c.eau.niveau + 1) return; if (r() > e.densite(x, z, h, .97, T.n, 99) * 1.3) return; const i = r() * nv | 0; horiz[i].push({ x, y: h - .5, z, s: mel(e.echelle[0], e.echelle[1], r()) * 1.1, rot: 0, v: (i + .02 + r() * .96) / nv, n: c.matieres.cov !== 'neige' ? 0 : borne(c.couverture(x, z, h, 1, T.n), 0, 1), h: 20 }); }, 1250);
      if (e.fixes) e.fixes.forEach(([x, z, s, i], j) => { const h = T.hauteur(x, z); sem[i ?? 0].push({ x, y: h - .1, z, s, rot: j * 2.1, v: ((i ?? 0) + .5) / nv, n: c.matieres.cov !== 'neige' ? 0 : borne(c.couverture(x, z, h, 1, T.n), 0, 1) }); });
      const tx = e.feuille ? e.feuille(hasard(c.graine + k)) : null; if (tx) this.jeter.push(tx);
      const mods = []; for (let i = 0; i < nv; i++) { const o = { ...e.modele, ...(e.modeles?.[i] || {}) }; mods.push([0, 1, 2].map(l => ESPECES[e.type](c.graine * 3 + i * 17 + k, l, o))); }
      e.haut = mods[0][0].h; const fF = tx && this.matFeuilles(tx, e), fB = this.matBois(e), oF = tx && this.matOmbre(tx, e), oB = this.matOmbre(null, e), ech = e.lod ?? 1, d0 = L[0] * ech, d1 = L[1] * ech;
      const pan = e.panneau === false ? null : cuireArbres(mods.map(m => m[0]), (t, q) => t === 'bois' ? fB(q) : fF(q)); if (pan) this.jeter.push(pan.t, pan.n);
      const gp = new THREE.PlaneGeometry(2, 1); gp.translate(0, .5, 0); const fin = e.portee ?? 1e5;
      const mPan = pan && materiau(VS_PANNEAU, FS_PANNEAU, { uTex: val(pan.t.texture), uNor: val(pan.n.texture), uNb: val(nv), uTrans: val(e.trans ?? .8), uLod: val(new V4(d1 - 3, d1 + 3, 1e5, 2e5)) }, { defines: { DEMIL: pan.demi.toFixed(3), HAUTP: pan.ht.toFixed(3), BASP: '.5' }, alphaToCoverage: Q.msaa > 0, side: THREE.DoubleSide });
      const mF = tx && [this.lod(fF(), -2, -1, d0 - 1.6, d0 + 1.6), this.lod(fF(), d0 - 1.6, d0 + 1.6, pan ? d1 - 3 : fin * .85, pan ? d1 + 3 : fin)], mB = [this.lod(fB(), -2, -1, d0 - 1.6, d0 + 1.6), this.lod(fB(), d0 - 1.6, d0 + 1.6, pan ? d1 - 3 : fin * .85, pan ? d1 + 3 : fin)];
      for (let i = 0; i < nv; i++) {
        const [a, b, o] = mods[i], ml = (m, l) => [m.bois && { geo: m.bois, mat: mB[l], ordre: 20 }, m.feuilles && { geo: m.feuilles, mat: mF[l], ordre: 24 }].filter(Boolean);
        sem[i].forEach(t => { t.h = a.h * t.s; const R = (e.tronc ?? .24) * t.s; if (R > .06) this.obstacle({ x: t.x, z: t.z, r: R, y: t.y, h: t.h * .6, t: 0 }); this.arbres.push({ x: t.x, z: t.z, h: t.h, r: a.r * t.s * (e.ombrage ?? 1) }); });
        const g = new Groupe(this.scene, sem[i], [{ mailles: ml(a, 0), de: 0, a: d0 + 1.6 }, { mailles: ml(b, 1), de: d0 - 1.6, a: pan ? d1 + 3 : fin }, ...(pan ? [{ mailles: [{ geo: gp, mat: mPan, ordre: 26 }], de: d1 - 3, a: 1e5 }] : [])], [o.bois && { geo: o.bois, mat: oB }, o.feuilles && { geo: o.feuilles, mat: oF }].filter(Boolean), this.ombres, a.r * 1.3); this.groupes.push(g); this.nbInst += sem[i].length;
        if (pan && horiz[i].length) { const g2 = new Groupe(this.scene, horiz[i], [{ mailles: [{ geo: gp, mat: mPan, ordre: 27 }], de: 0, a: 1e5 }], null, this.ombres, a.r * 1.3); this.groupes.push(g2); this.nbInst += horiz[i].length; }
        [a, b, o].forEach(m => { m.bois?.dispose(); m.feuilles?.dispose(); });
      }
      this.jeter.push(...[...(mF || []), ...mB, mPan, oF, oB].filter(Boolean)); await souffle(); etape(k / 9);
    }
    /* plantes basses et bois mort */
    for (const e of v.bas || []) {
      const tx = e.feuille ? e.feuille(hasard(c.graine + 50 + k)) : null; if (tx) this.jeter.push(tx); k++; const nv = e.variantes || 2, fin = (e.portee ?? 70) * mel(.6, 1, Q.detail);
      for (let i = 0; i < nv; i++) {
        const s = [], pas = e.pas / Math.sqrt(Q.detail) * Math.sqrt(nv); const m0 = ESPECES[e.type](c.graine + i * 31 + k, 0, e.modele || {}), m1 = ESPECES[e.type](c.graine + i * 31 + k, 1, e.modele || {});
        this.semer(pas, c.graine * 13 + k * 77 + i * 7, (x, z, r) => { const a = r(), q = r(), t = mel(e.echelle[0], e.echelle[1], r()), w = r(), d = this.distPiste(x, z); if (d < c.piste.largeur + (e.marge ?? .7) + (e.type === 'souche' ? 2.4 : 0)) return; const h = T.hauteur(x, z); if (T.eau(x, z) > h - (e.eau ?? -.1)) return; const n = T.normale(x, z, this._n || (this._n = new V3())); if (n.y < .74 || a > e.densite(x, z, h, n.y, T.n, d)) return; const o = { x, y: h - (e.enfonce ?? .04), z, s: t, rot: q * 6.28, v: w, n: c.matieres.cov !== 'neige' ? 0 : borne(c.couverture(x, z, h, 1, T.n) * (e.neige ?? .8), 0, 1), h: m0.h * t }; if (e.type === 'souche') { const ca = Math.cos(o.rot), sa = Math.sin(o.rot), l = m0.L * t * .45, ya = T.hauteur(x + ca * l, z - sa * l), yb = T.hauteur(x - ca * l, z + sa * l); o.iz = Math.atan2(ya - yb, 2 * l); o.y = (ya + yb) / 2 - .05; for (let u = -2; u <= 2; u++) this.obstacle({ x: x + ca * l * u / 2, z: z - sa * l * u / 2, r: m0.ra * t * 1.15, y: mel(yb, ya, .5 + u / 4) - .05, h: m0.ra * 2 * t, t: 2 }); } s.push(o); });
        const M = tx ? this.matFeuilles(tx, { ...e, haut: m0.h }) : this.matBois({ ...e, haut: m0.h }), a = this.lod(M(), -2, -1, fin * .38 - 2, fin * .38 + 2), b = this.lod(M(), fin * .38 - 2, fin * .38 + 2, fin * .8, fin), g = m => [m.bois && { geo: m.bois, mat: a, ordre: 18 }, m.feuilles && { geo: m.feuilles, mat: a, ordre: 22 }].filter(Boolean), g2 = m => g(m).map(q => ({ ...q, mat: b })), ob = this.matOmbre(tx, e);
        this.groupes.push(new Groupe(this.scene, s, [{ mailles: g(m0), de: 0, a: fin * .38 + 2 }, { mailles: g2(m1), de: fin * .38 - 2, a: fin }], e.ombre === false ? null : [{ geo: m1.bois || m1.feuilles, mat: ob }], this.ombres, 2)); this.jeter.push(a, b, ob); this.nbInst += s.length; [m0, m1].forEach(m => { m.bois?.dispose(); m.feuilles?.dispose(); });
      } await souffle(); etape(Math.min(.8, k / 9));
    }
    /* rochers */
    for (const e of v.rochers || []) {
      k++; const nv = e.variantes || 4, mo = []; for (let i = 0; i < nv; i++) mo.push([Q.niveau ? 11 : 7, 4].map(d => rocher(c.graine * 5 + i * 13 + k, d, e.forme || {})));
      const u = () => ({ uTA: val(this.tex.A), uTN: val(this.tex.N), uTon: val(new V4(...(e.ton || [1, 1, 1]), 0)), uCov: val(new V3(...(e.cov || [.8, .82, .86]))), uEch: val(e.ech ?? .3), uLod: val(new V4(-2, -1, 1e5, 2e5)), uHaut: val(1) }), fin = e.portee ?? 420, dm = 38 * mel(.6, 1, Q.detail);
      const a = this.lod(materiau(VS_ROCHE, FS_ROCHE, u(), { defines: { SOUPLE: '0.' } }), -2, -1, dm - 3, dm + 3), b = this.lod(materiau(VS_ROCHE, FS_ROCHE, u(), { defines: { SOUPLE: '0.' } }), dm - 3, dm + 3, fin * .8, fin), om = this.matOmbre(null, { souple: 0 }); this.jeter.push(a, b, om);
      const sem = Array.from({ length: nv }, () => []); const pose = (x, z, s, i, r, d, enf) => { const h = T.hauteur(x, z), g = mo[i][0]; g.computeBoundingBox(); const bb = g.boundingBox, sx = mel(.8, 1.25, r()), sy = mel(e.elance?.[0] ?? .75, e.elance?.[1] ?? 1.15, r()), sz = mel(.8, 1.25, r()), H = bb.max.y * s * sy, y = h + H * (enf ?? e.enfonce ?? .12), rot = r() * 6.28; sem[i].push({ x, y, z, s, sx, sy, sz, rot, ix: (r() - .5) * .25, iz: (r() - .5) * .25, v: r(), n: borne(c.couverture(x, z, h, 1, T.n) * (e.neige ?? 1) + (e.mousse ?? 0) * (.5 + r() * .7), 0, 1), h: H * 1.2 }); this.obstacle({ x, z, r: s * .92 * (bb.max.x - bb.min.x) / 2 * (sx + sz) / 2, y, h: H * .93, t: 1, rot, ax: s * sx * .9 * (bb.max.x - bb.min.x) / 2, az: s * sz * .9 * (bb.max.z - bb.min.z) / 2 }); };
      this.semer(e.pas, c.graine * 17 + k * 7, (x, z, r) => { const a = r(), s = mel(e.taille[0], e.taille[1], r() ** (e.expo ?? 2.4)), i = r() * nv | 0, d = this.distPiste(x, z); if (d < c.piste.largeur + (e.marge ?? .4) + s * 1.05) return; const h = T.hauteur(x, z); if (c.eau && h < c.eau.niveau - (e.eau ?? .2)) return; const ny = T.normale(x, z, this._n || (this._n = new V3())).y; if (ny < (e.pente ?? .80) || a > e.densite(x, z, h, ny, T.n, d)) return; pose(x, z, s, i, r, d); if (e.grappe) { const n = r() * e.grappe | 0; for (let q = 0; q < n; q++) { const w = r() * 6.28, l = s * (1 + r() * 1.3), s2 = s * (.18 + r() * .38), X = x + Math.cos(w) * l, Z = z + Math.sin(w) * l; if (T.normale(X, Z, this._n).y < (e.pente ?? .80) || this.distPiste(X, Z) < c.piste.largeur + (e.marge ?? .3) + s2) continue; pose(X, Z, s2, r() * nv | 0, r, d); } } });
      const rf = hasard(5); (e.fixes || []).forEach(([x, z, s, i, enf]) => pose(x, z, s, i % nv, rf, 9, enf));
      for (let i = 0; i < nv; i++) { this.groupes.push(new Groupe(this.scene, sem[i], [{ mailles: [{ geo: mo[i][0], mat: a, ordre: 12 }], de: 0, a: dm + 3 }, { mailles: [{ geo: mo[i][1], mat: b, ordre: 13 }], de: dm - 3, a: fin }], [{ geo: mo[i][1], mat: om }], this.ombres, e.taille[1] * 1.3)); this.nbInst += sem[i].length; mo[i].forEach(g => g.dispose()); }
      await souffle(); etape(Math.min(.95, k / 9));
    }
    if (v.herbe) { const tx = FEUILLES.herbes(hasard(c.graine + 9), v.herbe.palette); this.jeter.push(tx); this.herbe = new Herbe(this.scene, { melange: [...c.sols.melange.slice(0, 3), 1], eau: c.eau?.niveau, ...v.herbe }, tx); }
    this.dist = null;
  }
  /** Répartit les instances visibles ; inutile de le refaire si la caméra a peu bougé. */
  maj(cam, frustum, centre, force) { const d = cam.getWorldDirection(this._d || (this._d = new V3())), p = cam.position, l = this.dern || (this.dern = { p: new V3(1e9), d: new V3() }); this.herbe?.maj(p, d); if (!force && l.p.distanceToSquared(p) < 2.2 && l.d.dot(d) > .9985) return; l.p.copy(p); l.d.copy(d); for (const g of this.groupes) g.maj(p, frustum, centre); }
  liberer() { this.groupes.forEach(g => g.liberer()); this.jeter.forEach(o => o.dispose()); this.herbe?.liberer(); }
}
