/* ───────── 40 · VÉGÉTATION ET ROCHERS : modèles générés, instances, niveaux de détail, vent ───────── */

/* ── dessins des feuillages (canvas) ── */
const FEUILLES = {
  // deux rameaux de pin côte à côte, la tige part du bas
  pin(r, teinte = 88) { return dessin(1024, 1024, (x, W, H) => { for (let k = 0; k < 2; k++) { const cx = W * (.25 + .5 * k), w = W * .235; x.lineCap = 'round';
    const rameau = (x0, y0, a, L, ep, prof) => { let px = x0, py = y0; const n = Math.max(4, L / 9 | 0); const pts = []; for (let i = 0; i <= n; i++) { pts.push([px, py, a]); a += (r() - .5) * .09 - Math.cos(a) * .012; px += Math.cos(a) * L / n; py += Math.sin(a) * L / n; }
      x.strokeStyle = hsl(24, 26, 15 + r() * 8); x.lineWidth = ep; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke();
      for (let c = 0; c < 2; c++) for (let i = 1; i < pts.length; i++) for (let q = 0; q < 4; q++) { const p = pts[i], s = q % 2 ? 1 : -1, b = p[2] + s * (.30 + r() * .62), l = (20 + r() * 19) * (1 - .3 * i / n), cl = c * 9 + r() * 11 + 9 * i / n; x.strokeStyle = hsl(teinte + (r() - .5) * 26 - c * 6, 13 + r() * 17, 11 + cl); x.lineWidth = 1.7 + r() * 1.5; const ox = (r() - .5) * 6, oy = (r() - .5) * 6; x.beginPath(); x.moveTo(p[0] + ox, p[1] + oy); x.quadraticCurveTo(p[0] + ox + Math.cos(b) * l * .6, p[1] + oy + Math.sin(b) * l * .6, p[0] + ox + Math.cos(b - s * .15) * l, p[1] + oy + Math.sin(b - s * .15) * l); x.stroke(); } return pts; };
    const tige = rameau(cx, H - 4, -Math.PI / 2, H * .88, 7, 0); const m = 14; for (let i = 1; i < m; i++) for (const s of [-1, 1]) { if (r() < .10) continue; const t = (i + r() * .6) / m, p = tige[Math.min(tige.length - 1, Math.floor(t * tige.length))], L = w * (.42 + 1.05 * Math.sin(Math.min(1, t * 1.25 + .12) * Math.PI) ** .8 * (.72 + .4 * r())) * (1 - t * .35); const pts = rameau(p[0], p[1], -Math.PI / 2 + s * (1.0 + r() * .3 - t * .35), Math.min(L, w * 1.02), 3.2, 1); if (L > 90) for (const e of [.45, .72]) { const u = pts[Math.floor(e * pts.length)]; rameau(u[0], u[1], u[2] + (r() < .5 ? -1 : 1) * .7, L * .34, 2, 2); } } } }); },
  // bouquet de feuilles larges
  feuillu(r, { teinte = 95, n = 230, l = [46, 84], larg = .46, lum = 20 } = {}) { return dessin(1024, 1024, (x, W, H) => { for (let q = 0; q < 2; q++) { const ox = q * 512; x.strokeStyle = hsl(28, 25, 14); x.lineCap = 'round'; for (let i = 0; i < 16; i++) { x.lineWidth = 2 + r() * 4; x.beginPath(); x.moveTo(ox + 256, H - 6); const a = ox + 60 + r() * 390, b = 60 + r() * 800; x.quadraticCurveTo(ox + 256 + (r() - .5) * 90, H * .6, a, b); x.stroke(); }
    for (let i = 0; i < n; i++) { const u = r() * 6.28, d = Math.sqrt(r()), px = ox + 256 + Math.cos(u) * d * 205, py = H * .46 + Math.sin(u) * d * 420, L = l[0] + r() * (l[1] - l[0]), w = L * larg * (.8 + r() * .4), a = r() * 6.28, li = lum + 16 * i / n + r() * 9; x.save(); x.translate(px, py); x.rotate(a); x.scale(1, .55 + .45 * r()); const g = x.createLinearGradient(0, -w / 2, 0, w / 2); g.addColorStop(0, hsl(teinte + (r() - .5) * 26, 34 + r() * 16, li + 6)); g.addColorStop(.5, hsl(teinte + (r() - .5) * 20, 38, li - 4)); g.addColorStop(1, hsl(teinte, 34, li + 2)); x.fillStyle = g; x.beginPath(); x.moveTo(-L / 2, 0); x.bezierCurveTo(-L * .2, -w * .75, L * .25, -w * .55, L / 2, 0); x.bezierCurveTo(L * .25, w * .55, -L * .2, w * .75, -L / 2, 0); x.fill(); x.strokeStyle = hsl(teinte - 10, 30, li + 13); x.lineWidth = 1.4; x.beginPath(); x.moveTo(-L / 2, 0); x.lineTo(L * .45, 0); x.stroke(); x.restore(); } } }); },
  // palmes : à gauche une palme pennée, à droite une fougère
  palme(r, teinte = 92) { return dessin(1024, 1024, (x, W, H) => { x.lineCap = 'round'; for (let k = 0; k < 2; k++) { const cx = 256 + 512 * k, n = k ? 40 : 62; x.strokeStyle = hsl(70, 28, 24); x.lineWidth = k ? 5 : 9; x.beginPath(); x.moveTo(cx, H); x.lineTo(cx, 16); x.stroke();
    for (let c = 0; c < 2; c++) for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const t = (i + r() * .5) / n, y = H * (.985 - t * .955), L = 238 * Math.sin(Math.min(1, .16 + t * .92) * Math.PI) ** .55 * (.88 + r() * .2), a = s * (k ? 1.32 : 1.05 - t * .55), dx = Math.sin(a) * L, dy = -Math.cos(a) * L, li = 13 + r() * 12 + c * 8 + t * 4;
      if (k) { x.strokeStyle = hsl(teinte + (r() - .5) * 18, 38, li - 3); x.lineWidth = 2; x.beginPath(); x.moveTo(cx, y); x.lineTo(cx + dx, y + dy); x.stroke(); for (let j = 1; j < 13; j++) for (const e of [-1, 1]) { const u = j / 13, l = 17 * (1 - u * .75), qx = cx + dx * u, qy = y + dy * u; x.fillStyle = hsl(teinte + (r() - .5) * 22, 40, li + r() * 8); x.beginPath(); x.ellipse(qx, qy + e * l * .55, 4.6 * (1 - u * .4), l * .62, s * .35, 0, 6.3); x.fill(); } }
      else { x.fillStyle = hsl(teinte + (r() - .5) * 20, 36 + r() * 10, li); const w = 8.5 + r() * 3; x.beginPath(); x.moveTo(cx, y - w / 2); x.quadraticCurveTo(cx + dx * .55, y + dy * .45 - w, cx + dx, y + dy + 10); x.quadraticCurveTo(cx + dx * .5, y + dy * .4 + w, cx, y + w / 2); x.fill(); x.strokeStyle = hsl(teinte, 30, li + 10); x.lineWidth = 1; x.beginPath(); x.moveTo(cx, y); x.quadraticCurveTo(cx + dx * .52, y + dy * .42, cx + dx, y + dy + 10); x.stroke(); } } } }); },
  grande(r, teinte = 98) { return dessin(512, 1024, (x, W, H) => { const g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, hsl(teinte, 44, 17)); g.addColorStop(.49, hsl(teinte + 4, 42, 27)); g.addColorStop(.51, hsl(teinte, 44, 19)); g.addColorStop(1, hsl(teinte + 6, 42, 28)); x.fillStyle = g; x.beginPath(); x.moveTo(W / 2, H); x.bezierCurveTo(W * .42, H * .9, W * .02, H * .78, W * .06, H * .42); x.bezierCurveTo(W * .1, H * .16, W * .4, H * .06, W / 2, 6); x.bezierCurveTo(W * .6, H * .06, W * .9, H * .16, W * .94, H * .42); x.bezierCurveTo(W * .98, H * .78, W * .58, H * .9, W / 2, H); x.fill(); x.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 46; i++) { const y = H * (.95 - i * .0195); for (const s of [-1, 1]) { x.strokeStyle = i % 2 ? hsl(teinte + 8, 34, 34) : hsl(teinte - 4, 40, 14); x.lineWidth = i % 2 ? 2.2 : 5; x.beginPath(); x.moveTo(W / 2, y); x.quadraticCurveTo(W / 2 + s * W * .25, y - 30, W / 2 + s * W * .5, y - 95); x.stroke(); } } x.strokeStyle = hsl(68, 34, 46); x.lineWidth = 9; x.beginPath(); x.moveTo(W / 2, H); x.lineTo(W / 2, 20); x.stroke(); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 9; i++) { const y = H * (.2 + r() * .6), s = r() < .5 ? -1 : 1; x.beginPath(); x.moveTo(W / 2 + s * W * .52, y - 60); x.lineTo(W / 2 + s * W * (.14 + r() * .15), y); x.lineTo(W / 2 + s * W * .52, y - 48 + r() * 10); x.fill(); } }); },
  // quatre touffes d'herbe : brins verts, brins secs, graminées, tiges de broussaille
  herbes(r, pal) { return dessin(1024, 512, (x, W, H) => { x.lineCap = 'round'; for (let k = 0; k < 4; k++) { const cx = 128 + 256 * k, [t0, s0, l0] = pal[k]; for (let i = 0; i < 95; i++) { const bx = cx + (r() - .5) * 95, L = H * (.32 + .62 * r() ** .8) * (1 - Math.abs(bx - cx) / 190), a = (bx - cx) / 125 + (r() - .5) * .75, li = l0 - 9 + 17 * i / 95 + r() * 7, w = 3 + r() * 4.5; const tx = borne(bx + Math.sin(a) * L * .7, cx - 122, cx + 122), ty = H - Math.cos(a * .8) * L, mx = bx + Math.sin(a) * L * .18, my = H - L * .62; const g = x.createLinearGradient(0, H, 0, ty); g.addColorStop(0, hsl(t0 - 8, s0, li * .55)); g.addColorStop(1, hsl(t0 + (r() - .5) * 22, s0 + r() * 12, li + 6)); x.fillStyle = g; x.beginPath(); x.moveTo(bx - w / 2, H); x.quadraticCurveTo(mx - w / 2, my, tx, ty); x.quadraticCurveTo(mx + w / 2, my, bx + w / 2, H); x.fill(); if (k === 2 && i % 4 === 0) { x.fillStyle = hsl(42, 42, 50); for (let e = 0; e < 7; e++) { x.beginPath(); x.ellipse(tx + (bx - tx) * e * .035 + (r() - .5) * 6, ty + e * 8, 2.6, 6, a, 0, 6.3); x.fill(); } } } } }); },
  broussaille(r, teinte = 70, sat = 22, lum = 26) { return dessin(512, 512, (x, W, H) => { x.lineCap = 'round'; const br = (px, py, a, L, w, p) => { const ex = px + Math.cos(a) * L, ey = py + Math.sin(a) * L; x.strokeStyle = hsl(28, 20, 16 + r() * 16); x.lineWidth = w; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * L * .5 + (r() - .5) * 12, py + Math.sin(a) * L * .5, ex, ey); x.stroke(); if (p < 4) for (let i = 0; i < 3; i++) br(px + (ex - px) * (.45 + .28 * i), py + (ey - py) * (.45 + .28 * i), a + (r() - .5) * 1.5, L * (.52 + r() * .16), w * .62, p + 1); if (p > 1) for (let i = 0; i < 6; i++) { x.fillStyle = hsl(teinte + (r() - .5) * 26, sat + r() * 12, lum - 8 + r() * 18); x.beginPath(); x.ellipse(ex + (r() - .5) * 26, ey + (r() - .5) * 26, 2.6 + r() * 2.4, 5 + r() * 5, r() * 6.3, 0, 6.3); x.fill(); } }; for (let i = 0; i < 6; i++) br(W / 2 + (r() - .5) * 40, H, -1.57 + (i - 2.5) * .33, H * .36, 6, 0); }); },
};

/* ── petit atelier de géométrie ── */
class Geo {
  constructor() { this.p = []; this.n = []; this.u = []; this.a = []; this.i = []; }
  get nb() { return this.p.length / 3; }
  pt(p, n, u, v, flex = 0, ao = 1) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u, v); this.a.push(flex, ao); return this.nb - 1; }
  tube(pts, rayons, seg, vPas = 1, uTour = 1, flexF = () => 0) { const b = this.nb, T = new V3(), A = new V3(), B = new V3(), P = new V3(), N = new V3(); let l = 0; pts.forEach((c, k) => { T.subVectors(pts[Math.min(k + 1, pts.length - 1)], pts[Math.max(k - 1, 0)]).normalize(); A.set(1, 0, 0); if (Math.abs(T.x) > .9) A.set(0, 0, 1); B.crossVectors(T, A).normalize(); A.crossVectors(B, T); if (k) l += c.distanceTo(pts[k - 1]); for (let i = 0; i <= seg; i++) { const a = i / seg * 6.28318; N.copy(A).multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a)); P.copy(c).addScaledVector(N, rayons[k]); this.pt(P, N, i / seg * uTour, l * vPas, flexF(c), 1); } }); for (let k = 0; k < pts.length - 1; k++) for (let i = 0; i < seg; i++) { const a = b + k * (seg + 1) + i; this.i.push(a, a + seg + 1, a + 1, a + 1, a + seg + 1, a + seg + 2); } }
  /** Carte de feuillage courbée. c(t) = centre, larg = demi-largeur, normale sphérique donnée par nf. */
  carte(c, cote, larg, rows, u0, u1, nf, flex, ao) { const b = this.nb, P = new V3(); for (let k = 0; k <= rows; k++) { const t = k / rows, o = c(t); for (const s of [-1, 1]) { P.copy(o).addScaledVector(cote, s * (typeof larg === 'function' ? larg(t) : larg)); this.pt(P, nf(P), s < 0 ? u0 : u1, t, flex(t), ao(t)); } } for (let k = 0; k < rows; k++) { const a = b + k * 2; this.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  fin() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('aF', new THREE.Float32BufferAttribute(this.a, 2)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
}
const dirA = (a, p) => new V3(Math.cos(a) * Math.cos(p), Math.sin(p), Math.sin(a) * Math.cos(p));

const ESPECES = {
  /** Conifère : tronc, verticilles de rameaux qui retombent, branches mortes en bas. lod 0 = détaillé, 1 = allégé, 2 = ombre */
  sapin(graine, lod, { h = 20, R = 3.4, debut = .28, pas = .62, tombe = .3, forme = .85, rt = .24, jeune = false } = {}) {
    const r = hasard(graine), b = new Geo(), f = new Geo(), pli = (r() - .5) * .6, axe = t => new V3(Math.sin(t * 2.2 + graine) * pli * t, t * h, Math.cos(t * 1.7 + graine) * pli * t);
    const nt = lod ? 5 : 10, P = [], Ra = []; for (let k = 0; k <= nt; k++) { const t = k / nt; P.push(axe(t)); Ra.push(rt * ((1 - t) ** .8 * .97 + .03) * (1 + .5 * Math.exp(-t * 26))); } P[0].y = -.6; b.tube(P, Ra, lod ? 5 : 9, .55, 2);
    const flex = t => t * .9; const pasL = pas * [1, 1.9, 2.3][lod], el = [1, 1.55, 1.75][lod];
    if (!jeune && lod < 1) for (let y = h * .12; y < h * debut * 1.2; y += .45 + r() * .7) { const a = r() * 6.28, o = axe(y / h), L = .5 + r() * 1.3, d = dirA(a, -.1 - r() * .3); b.tube([o, o.clone().addScaledVector(d, L * .6), o.clone().addScaledVector(d, L).add(new V3(0, .12, 0))], [.035, .02, .006], 4, 1); }
    for (let y = h * debut; y < h * .985; y += pasL * (.75 + r() * .5) * (.55 + .6 * (1 - y / h))) {
      const t = (y - h * debut) / (h * (1 - debut)), n = lod ? 4 : 5 + (r() * 2 | 0), a0 = r() * 6.28, prof = R * (1 - t) ** forme * (.55 + .45 * Math.min(1, t * 7 + .15)) + .22;
      for (let i = 0; i < n; i++) {
        if (r() < (lod ? .05 : .16)) continue; const a = a0 + i / n * 6.28 + (r() - .5) * .7, L = prof * (.62 + r() * .55), pt = mel(-tombe, .75, t ** 2.2) + (r() - .5) * .25, d = dirA(a, pt), o = axe(y / h).add(new V3(0, (r() - .5) * .3, 0)), cote = new V3(-Math.sin(a), 0, Math.cos(a)), haut = new V3().crossVectors(cote, d).multiplyScalar(-1);
        const c = u => o.clone().addScaledVector(d, u * L).add(new V3(0, -u * u * L * tombe * .55 + u * u * u * L * .18, 0)), W = L * .40 * el + .12, u0 = r() < .5 ? 0 : .5; const nf = p => { const q = p.clone().sub(new V3(0, y - prof * .55, 0)); q.y = q.y * .9 + .25; return q.normalize(); };
        const roulis = (r() - .5) * .5, plis = lod === 2 ? [0] : lod ? [.12] : [.48, -.48]; for (const pl of plis) { const s = cote.clone().multiplyScalar(Math.cos(pl + roulis)).addScaledVector(haut, Math.sin(pl + roulis)); f.carte(c, s, W * (plis.length > 1 ? .92 : 1), lod === 2 ? 1 : 2, u0, u0 + .5, nf, u => .25 + u * .75, u => mel(.42, 1, u) * mel(.72, 1, t)); }
      }
    }
    // flèche
    for (const a of [0, 1.57]) f.carte(u => axe(.955).add(new V3(0, u * h * .075, 0)), dirA(a, 0), .32, 1, 0, .5, p => new V3(p.x, .6, p.z).normalize(), flex, () => 1);
    return { bois: b.fin(), feuilles: f.fin(), h: h * 1.03, r: R };
  },
  /** Grand arbre tropical : contreforts, tronc élancé, couronne étalée, lianes. */
  tropical(graine, lod, { h = 22, R = 6.5, rt = .5, masses = 26 } = {}) {
    const r = hasard(graine), b = new Geo(), f = new Geo(), cx = (r() - .5) * 3, cz = (r() - .5) * 3, axe = t => new V3(cx * t * t, t * h * .8, cz * t * t), n = lod ? 4 : 8, P = [], Ra = []; for (let k = 0; k <= n; k++) { const t = k / n; P.push(axe(t)); Ra.push(rt * (1 - t * .55) * (1 + 1.3 * Math.exp(-t * 14))); } P[0].y = -.8; b.tube(P, Ra, lod ? 6 : 10, .45, 3);
    if (!lod) for (let i = 0; i < 5; i++) { const a = i * 1.26 + r(), d = dirA(a, 0), c = new V3(-d.z, 0, d.x); b.tube([d.clone().multiplyScalar(rt * 3.4).setY(-.6), d.clone().multiplyScalar(rt * 1.9).setY(.7), d.clone().multiplyScalar(rt * .8).setY(3.4)], [.10, .16, .10], 5, .5); }
    const m = Math.round(masses * [1, .62, .5][lod]), el = [1, 1.35, 1.5][lod]; for (let i = 0; i < m; i++) { const a = i * 2.4 + r(), q = Math.sqrt((i + .5) / m), o = axe(.98).add(new V3(Math.cos(a) * q * R, (1 - q * q) * R * .52 + (r() - .5) * 1.6, Math.sin(a) * q * R)); if (lod < 2) { const s = axe(.72 + r() * .2); b.tube([s, s.clone().lerp(o, .55).add(new V3(0, -.4, 0)), o], [.14 - q * .04, .09, .03], lod ? 3 : 5, .6); }
      const cen = axe(.86), nf = p => p.clone().sub(cen).setY((p.y - cen.y) * 1.3 + .5).normalize(); const T = (1.55 + r() * .8) * el; for (let k = 0; k < (lod ? 2 : 4); k++) { const w = r() * 3.14, d = dirA(w, 0), up = dirA(w + 1.57, .5 + r() * .8), u0 = r() < .5 ? 0 : .5; f.carte(u => o.clone().addScaledVector(up, (u - .45) * T * 1.75), d, T * .92, 1, u0, u0 + .5, nf, () => .5, () => mel(.5, 1, borne((o.y - h * .72) / (R * .6), 0, 1))); } }
    if (!lod) for (let i = 0; i < 7; i++) { const a = r() * 6.28, q = R * (.2 + r() * .65), o = axe(.9).add(new V3(Math.cos(a) * q, 0, Math.sin(a) * q)), L = 4 + r() * 9; b.tube([o, o.clone().add(new V3(.25, -L * .5, .1)), o.clone().add(new V3(.1, -L, -.15))], [.03, .025, .015], 3, 1, 1, () => .6); }
    return { bois: b.fin(), feuilles: f.fin(), h: h * .8 + R * .9, r: R };
  },
  palmier(graine, lod, { h = 11, L = 4.6, n = 17, rt = .17 } = {}) {
    const r = hasard(graine), b = new Geo(), f = new Geo(), a0 = r() * 6.28, pen = 1.2 + r() * 2.2, axe = t => new V3(Math.cos(a0) * pen * t * t, t * h, Math.sin(a0) * pen * t * t), P = [], Ra = [], m = lod ? 4 : 11; for (let k = 0; k <= m; k++) { const t = k / m; P.push(axe(t)); Ra.push(rt * (1.05 - .35 * t) * (1 + .8 * Math.exp(-t * 18)) * (lod ? 1 : 1 + .06 * (k % 2))); } P[0].y = -.6; b.tube(P, Ra, lod ? 5 : 8, .9, 1.5, c => c.y / h * .5);
    const o = axe(1); for (let i = 0; i < n; i++) { const a = i * 2.4 + r() * .4, e = 1.05 - 1.35 * (i / n), l = L * (.82 + r() * .3), d = dirA(a, e), s = new V3(-Math.sin(a), 0, Math.cos(a)); const c = u => o.clone().addScaledVector(d, u * l).add(new V3(0, -u * u * l * (.52 + .2 * (1 - i / n)), 0)); const nf = p => p.clone().sub(o).setY(p.y - o.y + 1.6).normalize(); const pl = lod ? [0] : [.42, -.42], h2 = new V3().crossVectors(s, d).multiplyScalar(-1); for (const q of pl) f.carte(c, s.clone().multiplyScalar(Math.cos(q)).addScaledVector(h2, Math.sin(q)), l * .23 * (lod ? 1.2 : 1), lod === 2 ? 2 : 4, 0, .5, nf, u => .3 + u * .7, u => mel(.55, 1, Math.min(1, u * 2.5))); }
    return { bois: b.fin(), feuilles: f.fin(), h: h + 2.2, r: L * .85 };
  },
  /** Plantes basses : fougères, grandes feuilles, buissons (cartes en rosette). */
  rosette(graine, lod, { n = 9, L = 1.1, larg = .24, u0 = .5, u1 = 1, e = .75, tombe = .55 } = {}) { const r = hasard(graine), f = new Geo(); for (let i = 0; i < n * (lod ? .6 : 1); i++) { const a = i * 2.4 + r() * .6, l = L * (.65 + r() * .5), d = dirA(a, e * (.6 + r() * .6)), s = new V3(-Math.sin(a), 0, Math.cos(a)); f.carte(u => d.clone().multiplyScalar(u * l).add(new V3(0, -u * u * l * tombe, 0)), s, l * larg, lod ? 2 : 4, u0, u1, p => new V3(p.x, .5 + p.y, p.z).normalize(), u => u * .8, u => mel(.4, 1, Math.min(1, u * 1.6))); } return { feuilles: f.fin(), h: L, r: L * .8 }; },
  buisson(graine, lod, { n = 7, T = 1.0, H = .9, u = [0, 1] } = {}) { const r = hasard(graine), f = new Geo(); for (let i = 0; i < n; i++) { const a = i * 2.1 + r(), d = dirA(a, 0), o = dirA(r() * 6.28, 0).multiplyScalar(r() * T * .35), l = H * (.75 + r() * .5); f.carte(k => o.clone().add(new V3(0, k * l - .06, 0)).addScaledVector(dirA(a + 1.57, 0), (k - .3) * .25 * l), d, T * (.45 + r() * .2), 1, u[0], u[1], p => new V3(p.x, .55 + p.y * .8, p.z).normalize(), k => k * .6, k => mel(.42, 1, k)); } return { feuilles: f.fin(), h: H, r: T * .7 }; },
  /** Cactus candélabre : tiges cannelées. */
  cactus(graine, lod, { h = 5.5 } = {}) { const r = hasard(graine), b = new Geo(), rt = .27; const tige = (pts, ra) => { const c = new THREE.CatmullRomCurve3(pts), n = lod ? 7 : 18, P = c.getPoints(n), R = P.map((_, i) => { const t = i / n; return ra * Math.sqrt(Math.max(.02, 1 - Math.max(0, (t - .86) / .14) ** 2)) * (.86 + .14 * Math.min(1, t * 6)); }); b.tube(P, R, lod ? 7 : 22, .5, 1, p => p.y / h * .12); }; tige([new V3(0, -.4, 0), new V3(.05, h * .5, 0), new V3(0, h, .05)], rt); const n = 1 + (r() * 3.4 | 0); for (let i = 0; i < n; i++) { const a = i * 2.2 + r(), d = dirA(a, 0), y = h * (.32 + r() * .25), l = .75 + r() * .35, H = h * (.25 + r() * .3); tige([d.clone().multiplyScalar(.1).setY(y), d.clone().multiplyScalar(l * .75).setY(y + .05), d.clone().multiplyScalar(l).setY(y + .55), d.clone().multiplyScalar(l * 1.02).setY(y + H)], rt * .74); } return { bois: b.fin(), h: h, r: 1.2 }; },
  mort(graine, lod, { h = 6 } = {}) { const r = hasard(graine), b = new Geo(); const br = (o, d, L, ra, p) => { const P = [o], R = [ra]; let q = o.clone(), v = d.clone(); const n = lod ? 2 : 4; for (let i = 1; i <= n; i++) { v.add(new V3((r() - .5) * .55, (r() - .35) * .4, (r() - .5) * .55)).normalize(); q = q.clone().addScaledVector(v, L / n); P.push(q); R.push(ra * (1 - i / n * .62)); } b.tube(P, R, p ? 4 : 7, .6, p ? 1 : 2, c => c.y / h * .15); if (p < (lod ? 2 : 3)) for (let i = 0; i < 3 - (p > 1); i++) br(P[Math.min(n, 1 + i + (n > 2 ? 1 : 0))].clone(), dirA(r() * 6.28, .25 + r() * .7), L * (.5 + r() * .2), ra * .5, p + 1); }; br(new V3(0, -.4, 0), new V3((r() - .5) * .4, 1, (r() - .5) * .4), h * .62, h * .035, 0); return { bois: b.fin(), h, r: h * .35 }; },
  souche(graine) { const r = hasard(graine), b = new Geo(), L = 2.5 + r() * 4, ra = .16 + r() * .16; b.tube([new V3(-L / 2, ra * .55, 0), new V3(0, ra * .7 + r() * .1, (r() - .5) * .3), new V3(L / 2, ra * .5, 0)], [ra, ra * .92, ra * .7], 9, .55, 2); for (const s of [-1, 1]) { const c = new V3(s * L / 2, ra * .5, 0), k = b.pt(c, new V3(s, 0, 0), .5, .5); let p = -1; for (let i = 0; i <= 9; i++) { const a = i / 9 * 6.283, q = b.pt(new V3(s * L / 2, ra * .53 + Math.sin(a) * ra * (s < 0 ? 1 : .7), Math.cos(a) * ra * (s < 0 ? 1 : .7)), new V3(s, 0, 0), .5 + .1 * Math.cos(a), .5 + .1 * Math.sin(a)); if (p >= 0) s > 0 ? b.i.push(k, q, p) : b.i.push(k, p, q); p = q; } } for (let i = 0; i < 4; i++) { const a = r() * 6.28, o = new V3((r() - .5) * L * .8, ra * .7, 0), d = new V3((r() - .5) * .5, Math.abs(Math.cos(a)), Math.sin(a)); b.tube([o, o.clone().addScaledVector(d, .35 + r() * .5)], [.035, .015], 4); } return { bois: b.fin(), h: ra * 2, r: L / 2, L, ra }; },
};

/** Rocher : sphère déformée puis taillée par des plans de fracture. */
function rocher(graine, det, { plat = .72, tailles = 9, colonne = false } = {}) {
  if (colonne) return basalte(graine, det);
  const r = hasard(graine), n = new Bruit(graine + 3), g0 = new THREE.IcosahedronGeometry(1, det), p = g0.attributes.position, m = new Map(), P = [], I = [], pl = []; for (let i = 0; i < tailles; i++) { const d = dirA(r() * 6.28, (r() - .35) * 2.2); pl.push([d, .55 + r() * .36]); }
  const v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = Math.round(v.x * 5e3) + ',' + Math.round(v.y * 5e3) + ',' + Math.round(v.z * 5e3); let q = m.get(k); if (q === undefined) { q = P.length / 3; m.set(k, q); const e = 1 + .30 * n.f(v.x * 1.1 + v.y * .7 + 5, v.z * 1.1 - v.y * .8, 3) + .1 * n.g(v.x * 3.4 + v.y * 2, v.z * 3.4 + v.y); v.multiplyScalar(e); for (const [d, s] of pl) { const o = v.dot(d) - s; if (o > 0) v.addScaledVector(d, -o * .93); } v.multiplyScalar(1 + .035 * n.g(v.x * 7 + v.y * 5, v.z * 7 - v.y * 4)); P.push(v.x, v.y * plat, v.z); } I.push(q); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setAttribute('aF', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2).fill(1).map((x, i) => i % 2 ? 1 : 0), 2)); return g;
}
function basalte(graine, det) { // faisceau d'orgues basaltiques
  const r = hasard(graine), p = [], nn = [], id = []; const R = .145; for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const x = (i + (j & 1) * .5) * R * 1.74, z = j * R * 1.5, d = Math.hypot(x * .85, z * 1.12), g0 = Math.sin(x * 3.1 + graine) * Math.cos(z * 2.7 + graine * 1.7); if (d > .92 + g0 * .1) continue; const h = Math.max(.06, (1.02 - d * d * .62 + g0 * .22) * (.90 + r() * .16) - (r() < .12 ? r() * .45 : 0)), t = r() * .5, ca = []; for (let k = 0; k < 6; k++) { const a = (k + .5) / 6 * 6.28318 + (r() - .5) * .1; ca.push([x + Math.cos(a) * R * .985, z + Math.sin(a) * R * .985]); } const pe = [(r() - .5) * .12, (r() - .5) * .12]; for (let k = 0; k < 6; k++) { const a = ca[k], b = ca[(k + 1) % 6], b0 = p.length / 3, l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, ha = h + pe[0] * (a[0] - x) / R + pe[1] * (a[1] - z) / R, hb = h + pe[0] * (b[0] - x) / R + pe[1] * (b[1] - z) / R; p.push(a[0], -.5, a[1], b[0], -.5, b[1], b[0], hb, b[1], a[0], ha, a[1]); for (let q = 0; q < 4; q++) nn.push(nx, 0, nz); id.push(b0, b0 + 2, b0 + 1, b0, b0 + 3, b0 + 2); } const b0 = p.length / 3; p.push(x, h, z); nn.push(0, 1, 0); for (let k = 0; k < 6; k++) { const a = ca[k]; p.push(a[0], h + pe[0] * (a[0] - x) / R + pe[1] * (a[1] - z) / R, a[1]); nn.push(0, 1, 0); } for (let k = 0; k < 6; k++) id.push(b0, b0 + 1 + (k + 1) % 6, b0 + 1 + k); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setIndex(id); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setAttribute('aF', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2).fill(1).map((x, i) => i % 2 ? 1 : 0), 2)); g.computeBoundingSphere(); return g;
}

/* ── shaders ── */
const VS_PLANTE = /* glsl */`
uniform vec3 uCam;uniform float uT;uniform vec4 uVent,uLod;uniform float uHaut;in vec4 iX;in vec2 aF;out vec3 vP,vN,vC;out vec2 vU;out vec4 vX;
void main(){vec3 p=position;mat4 M=instanceMatrix;vec3 o=M[3].xyz;float d=distance(o.xz,uCam.xz);
 vec4 w=M*vec4(p,1.);float h=max(w.y-o.y,0.),ph=iX.x*6.28+dot(o.xz,vec2(.045,.031));
 float raf=.6+.4*sin(uT*.37+dot(o.xz,uVent.xy)*.02);float ba=(sin(uT*1.05+ph)+.45*sin(uT*2.3+ph*1.7))*raf;
 vec2 dep=uVent.xy*uVent.z*(ba*.00085*h*h*SOUPLE+.0009*h*h*SOUPLE);float fl=aF.x*uVent.w*(.6+.4*raf);dep+=vec2(sin(uT*3.1+w.x*1.7+w.y*2.1+ph),cos(uT*2.7+w.z*1.9+w.y*1.3+ph))*.045*fl;w.xz+=dep;w.y+=sin(uT*3.6+w.x*2.3+w.z*1.8+ph)*.04*fl-dot(dep,dep)*.05;
 vP=w.xyz;vN=normalize(mat3(M)*normal);vU=uv;vC=vec3(aF.y,h/max(uHaut*length(M[1].xyz),.1),0.);
 vX=vec4(iX.y,iX.z,smoothstep(uLod.x,uLod.y,d)*1.002-.001,1.001-smoothstep(uLod.z,uLod.w,d)*1.002);
 gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS_PLANTE_TETE = /* glsl */`in vec3 vP,vN,vC;in vec2 vU;in vec4 vX;
`;
const FS_FEUILLES = FS_PLANTE_TETE + /* glsl */`uniform sampler2D uTex;uniform vec4 uTon;uniform float uTrans;
void main(){float n=ign(gl_FragCoord.xy);if(1.-n>vX.z||n>vX.w)discard;
 vec4 t=texture(uTex,vU);vec2 z=vU*vec2(textureSize(uTex,0));float lod=.5*log2(max(dot(dFdx(z),dFdx(z)),dot(dFdy(z),dFdy(z))));float a=t.a*(1.+max(lod-.5,0.)*.19);
#if QUAL>0 && !defined(CUIT)
 a=clamp((a-.42)/max(fwidth(a)*.8,.02)+.5,0.,1.);if(a<.06)discard;
#else
 if(a<.42)discard;a=1.;
#endif
 vec3 alb=pow(t.rgb,vec3(2.2))*uTon.rgb;alb*=mix(.72,1.28,fract(vX.x*7.13));alb=mix(alb,alb*vec3(1.35,1.05,.55),fract(vX.x*3.7)*.5*uTon.w);
 vec3 N=normalize(vN);float ng=vX.y;float nei=smoothstep(.62,.18,1.-ng*(.62+.38*N.y)+(.5-t.g)*.4+(1.-vC.x)*.25)*step(.01,ng);alb=mix(alb,vec3(.80,.82,.86),nei);
#ifdef CUIT
 o=CUIT==1?vec4(sqrt(alb),1.):vec4(N*.5+.5,1.);return;
#else
 vec3 V=normalize(uCam-vP);vec3 sm=cartes(vP);float sun=ombre(vP,N,clamp(vC.y*1.4,0.,1.),sm),ao=vC.x*mix(mix(.62,1.,sm.b),1.,vC.y);
 float nl=clamp(dot(N,uSun)*.7+.3,0.,1.),tr=pow(max(dot(-V,uSun),0.),3.)*uTrans+uTrans*.22;
 vec3 c=alb/PI*uSunCol*sun*nl*mix(.55,1.,vC.x)+alb*uSunCol*sun*tr*vec3(1.1,1.15,.55)*(1.-nei)/PI*1.6+alb*irr(N)/PI*ao+uSunCol*sun*.018*pow(max(dot(N,normalize(V+uSun)),0.),12.)*vC.x;
 c+=envBRDF(vec3(.04),.6,.5)*reflet(N,.8)*ao*.35;
 o=vec4(brume(c,vP),a);
#endif
}`;
const FS_BOIS = FS_PLANTE_TETE + /* glsl */`uniform mediump sampler2DArray uTA,uTN;uniform vec4 uTon;uniform float uCouche,uEch;
void main(){float n=ign(gl_FragCoord.xy);if(1.-n>vX.z||n>vX.w)discard;vec3 u=vec3(vU*uEch,uCouche);vec4 a=texture(uTA,u),m=texture(uTN,u);vec3 alb=a.rgb*a.rgb*uTon.rgb*mix(.8,1.2,fract(vX.x*5.1));
 vec3 N=normalize(vN),T=normalize(vec3(-N.z,1e-3,N.x));N=normalize(N+(T*(m.x*2.-1.)+vec3(0,1,0)*(m.y*2.-1.))*uTon.w);
 float mou=smoothstep(.25,.75,bruitT(vP.xz*.31+vP.y*.13).g+.25*(1.-smoothstep(0.,.12,vC.y)));alb=mix(alb,vec3(.10,.115,.04),mou*.22);
 float nei=vX.y*smoothstep(.1,.6,N.y+bruitT(vec2(vP.x+vP.z,vP.y)*.35).g*.9-.35);alb=mix(alb,vec3(.8,.82,.86),nei);
#ifdef CACTUS
 float fr=vU.x*13.,rb=fract(fr)*2.-1.,cr=1.-rb*rb,net=smoothstep(.8,.25,fwidth(fr));vec3 g0=mix(vec3(.10,.135,.055),mix(vec3(.050,.075,.030),vec3(.175,.215,.090),smoothstep(0.,.9,cr)),net)*mix(.8,1.25,fract(vX.x*5.1));
 float ar=smoothstep(.26,.06,abs(rb))*smoothstep(.55,.2,abs(fract(vU.y*7.)*2.-1.))*net;alb=mix(g0,vec3(.52,.43,.28),ar*.65);alb=mix(alb,vec3(.20,.14,.085),smoothstep(.13,.0,vC.y+(a.g-.4)*.1));N=normalize(normalize(vN)+T*rb*.95*net);m.z=.72;m.w=mix(1.,mix(.5,1.,cr),net);
#endif
#ifdef CUIT
 o=CUIT==1?vec4(sqrt(alb),1.):vec4(N*.5+.5,1.);return;
#else
 vec3 V=normalize(uCam-vP);vec3 sm=cartes(vP);float sun=ombre(vP,N,clamp(vC.y*1.3,0.,1.),sm);o=vec4(brume(eclaire(vP,N,V,alb,mix(m.z,.55,uPluie*.7),0.,m.w*mix(mix(.6,1.,sm.b),1.,vC.y*.8)*mix(.6,1.,smoothstep(0.,.05,vC.y)),m.w*.7,sun,0.),vP),1.);
#endif
}`;
const FS_ROCHE = FS_PLANTE_TETE + /* glsl */`uniform mediump sampler2DArray uTA,uTN;uniform vec4 uTon;uniform vec3 uCov;uniform float uEch;in vec3 vL;in vec3 vLN;
void main(){float n=ign(gl_FragCoord.xy);if(1.-n>vX.z||n>vX.w)discard;vec3 N=normalize(vN),q=vL*uEch+vX.x*9.,f=pow(abs(normalize(vLN)),vec3(5.));f/=f.x+f.y+f.z;
 vec4 ax=texture(uTA,vec3(q.zy,3.)),ay=texture(uTA,vec3(q.xz,3.)),az=texture(uTA,vec3(q.xy,3.)),nx=texture(uTN,vec3(q.zy,3.)),ny=texture(uTN,vec3(q.xz,3.)),nz=texture(uTN,vec3(q.xy,3.));
 vec4 a=ax*f.x+ay*f.y+az*f.z;vec3 b=vec3(0.,nx.y*2.-1.,nx.x*2.-1.)*f.x+vec3(ny.x*2.-1.,0.,ny.y*2.-1.)*f.y+vec3(nz.x*2.-1.,nz.y*2.-1.,0.)*f.z;float rg=nx.z*f.x+ny.z*f.y+nz.z*f.z,ao=nx.w*f.x+ny.w*f.y+nz.w*f.z;
 vec3 alb=a.rgb*a.rgb*uTon.rgb*mix(.78,1.24,fract(vX.x*5.3));float bas=smoothstep(.0,.35,vC.y);N=normalize(N+b*1.25);vec4 bt=bruitT(vP.xz*.4+vP.y*.2);
 alb*=mix(.62,1.,bas);float cov=smoothstep(.35,.75,vX.y*1.1*smoothstep(-.1,.75,N.y+(bt.g-.5)*.9));alb=mix(alb,uCov*mix(.8,1.1,bt.r),cov);rg=mix(rg,.7,cov);float h=uPluie*.7;alb*=1.-.4*h*(1.-cov);rg=mix(rg,.3,h);
 vec3 V=normalize(uCam-vP);vec3 sm=cartes(vP);float sun=ombre(vP,N,clamp(vC.y*.6,0.,1.),sm);o=vec4(brume(eclaire(vP,N,V,alb,rg,0.,ao*mix(.66,1.,sm.b)*mix(.45,1.,bas),ao*mix(.4,1.,bas)*.85,sun,0.),vP),1.);}`;
const VS_ROCHE = VS_PLANTE.replace('out vec4 vX;', 'out vec4 vX;out vec3 vL,vLN;').replace('vN=normalize', 'vL=position*vec3(length(M[0].xyz),length(M[1].xyz),length(M[2].xyz));vLN=normal;vN=normalize').replace('mat3(M)*normal', 'mat3(M)*(normal/vec3(dot(M[0].xyz,M[0].xyz),dot(M[1].xyz,M[1].xyz),dot(M[2].xyz,M[2].xyz)))');
const FS_OMBRE = 'in vec2 vU;in vec4 vX;uniform sampler2D uTex;uniform float uPlein;void main(){if(uPlein<.5&&texture(uTex,vU).a<.45)discard;o=vec4(1.);}';
// arbres lointains : panneau tourné vers la caméra, couleur et normale précalculées
const VS_PANNEAU = /* glsl */`uniform vec3 uCam;uniform vec4 uLod;uniform float uNb;in vec4 iX;out vec3 vP,vC,vD,vE;out vec2 vU;out vec4 vX;
void main(){vec3 o=instanceMatrix[3].xyz;float s=length(instanceMatrix[1].xyz);vec2 d=uCam.xz-o.xz;float L=length(d);d/=max(L,.01);vec3 r=vec3(d.y,0.,-d.x);vec4 q=vec4(instanceMatrix[0].w,0.,0.,0.);float w=iX.w;vec3 p=o+r*position.x*w*s*DEMIL+vec3(0,1,0)*(position.y*HAUTP-BASP)*s;p.xz-=0.*d;
 vP=p;vD=r;vE=vec3(d.x,0.,d.y);vU=vec2((position.x*.5*(fract(iX.x*3.3)>.5?1.:-1.)+.5+floor(iX.x*uNb*.9999))/uNb,position.y);vC=vec3(1.,position.y,fract(iX.x*3.3)>.5?1.:-1.);vX=vec4(iX.y,iX.z,smoothstep(uLod.x,uLod.y,L)*1.002-.001,1.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const FS_PANNEAU = /* glsl */`in vec3 vP,vC,vD,vE;in vec2 vU;in vec4 vX;uniform sampler2D uTex,uNor;uniform float uTrans;void main(){float n=ign(gl_FragCoord.xy);if(1.-n>vX.z)discard;vec4 t=texture(uTex,vU);t.rgb/=max(t.a,.04);vec2 z=vU*vec2(textureSize(uTex,0));float lod=.5*log2(max(dot(dFdx(z),dFdx(z)),dot(dFdy(z),dFdy(z))));float a=t.a*(1.+max(lod,0.)*.14);
#if QUAL>0
 a=clamp((a-.45)/max(fwidth(a),.25)+.5,0.,1.);if(a<.06)discard;
#else
 if(a<.42)discard;a=1.;
#endif
 vec4 m4=texture(uNor,vU);vec3 m=m4.xyz/max(m4.a,.04)*2.-1.;m.x*=vC.z;vec3 N=normalize(vD*m.x+vec3(0,1,0)*m.y+vE*m.z);vec3 alb=t.rgb*t.rgb*mix(.75,1.25,fract(vX.x*7.13));float nei=smoothstep(.70,.25,1.-vX.y*(.62+.38*N.y)+(.45-t.g)*.5)*step(.01,vX.y);alb=mix(alb,vec3(.8,.82,.86),nei);
 vec3 V=normalize(uCam-vP);vec3 sm=cartes(vP);float sun=mix(sm.r,sm.g,clamp(vC.y*1.3,0.,1.)),nl=clamp(dot(N,uSun)*.7+.3,0.,1.),tr=pow(max(dot(-V,uSun),0.),3.)*uTrans+uTrans*.2;
 vec3 c=alb/PI*uSunCol*sun*(nl+tr*vec3(1.6,1.7,.8)*(1.-nei))+alb*irr(N)/PI*mix(.55,1.,vC.y);o=vec4(brume(c,vP),a);}`;

/* ── groupe d'instances avec niveaux de détail ── */
class Groupe {
  /** niveaux : [{ mailles:[{geo,mat}], de, a }], ombre : [{geo, mat}] */
  constructor(scene, semis, niveaux, ombre, ombres, rayon = 6) {
    this.n = semis.length; this.s = semis; this.niv = niveaux; this.scene = scene; this.objets = []; const M = this.M = new Float32Array(this.n * 16), X = this.X = new Float32Array(this.n * 4), C = 40, cel = new Map(), m = new M4(), q = new Quat(), e = new THREE.Euler(), p = new V3(), sc = new V3();
    semis.sort((a, b) => (Math.floor(a.x / C) - Math.floor(b.x / C)) || (Math.floor(a.z / C) - Math.floor(b.z / C)));
    semis.forEach((t, i) => { e.set(t.ix || 0, t.rot, t.iz || 0, 'YXZ'); q.setFromEuler(e); sc.set(t.s * (t.sx || 1), t.s * (t.sy || 1), t.s * (t.sz || t.sx || 1)); m.compose(p.set(t.x, t.y, t.z), q, sc); m.toArray(M, i * 16); X.set([t.v ?? 0, t.t ?? 0, t.n ?? 0, t.w ?? 1], i * 4); const k = Math.floor(t.x / C) + ',' + Math.floor(t.z / C); let c = cel.get(k); if (!c) cel.set(k, c = { d: i, f: i, x: 0, y: 0, z: 0, lo: 1e9, hi: -1e9, cx: (Math.floor(t.x / C) + .5) * C, cz: (Math.floor(t.z / C) + .5) * C }); c.f = i + 1; c.lo = Math.min(c.lo, t.y); c.hi = Math.max(c.hi, t.y + (t.h || 2)); });
    this.cel = [...cel.values()]; this.cel.forEach(c => { c.r = Math.hypot(C * .71 + rayon, (c.hi - c.lo) / 2); c.cy = (c.lo + c.hi) / 2; }); this.C = C;
    const fab = (l, nmax, couche) => { const im = new THREE.InstancedBufferAttribute(new Float32Array(nmax * 16), 16), ix = new THREE.InstancedBufferAttribute(new Float32Array(nmax * 4), 4); im.setUsage(THREE.DynamicDrawUsage); ix.setUsage(THREE.DynamicDrawUsage); const r = { im, ix, nmax, n: 0, ob: [] }; for (const o of l) { const g = o.geo.clone(); g.setAttribute('iX', ix); const me = new THREE.InstancedMesh(g, o.mat, 1); me.instanceMatrix = im; me.frustumCulled = false; me.count = 0; me.layers.set(couche); me.renderOrder = o.ordre ?? 20; if (couche === 1) { ombres.ajouter(me, o.mat); me.layers.set(1); } scene.add(me); r.ob.push(me); this.objets.push(me); } return r; };
    this.niv.forEach(v => { const cap = Math.min(this.n, v.cap || 1e9); v.lot = fab(v.mailles, cap, 0); }); if (ombre) this.omb = fab(ombre, Math.min(this.n, 2600), 1); this.sph = new THREE.Sphere(new V3(), 1);
  }
  maj(cam, frustum, centre) {
    const { M, X } = this, px = cam.x, pz = cam.z; this.niv.forEach(v => v.lot.n = 0);
    const met = (l, i) => { if (l.n >= l.nmax) return; const o = l.n++, a = l.im.array, b = l.ix.array, u = i * 16, w = o * 16; for (let k = 0; k < 16; k++) a[w + k] = M[u + k]; const x = i * 4, y = o * 4; b[y] = X[x]; b[y + 1] = X[x + 1]; b[y + 2] = X[x + 2]; b[y + 3] = X[x + 3]; };
    for (const c of this.cel) { this.sph.center.set(c.cx, c.cy, c.cz); this.sph.radius = c.r + 3; const d = Math.hypot(c.cx - px, c.cz - pz), D = this.C * .71; if (!frustum.intersectsSphere(this.sph)) continue; for (const v of this.niv) { if (d - D > v.a || d + D < v.de) continue; const tout = d + D < v.a && d - D > v.de; for (let i = c.d; i < c.f; i++) { if (!tout) { const e = Math.hypot(M[i * 16 + 12] - px, M[i * 16 + 14] - pz); if (e > v.a || e < v.de) continue; } met(v.lot, i); } } }
    if (this.omb) { this.omb.n = 0; const P = Q.ombreP * 1.15, s = U.uSun.value, k = 1 / Math.max(.2, s.y); for (const c of this.cel) { const d = Math.hypot(c.cx - centre.x, c.cz - centre.z); if (d > P + 60) continue; for (let i = c.d; i < c.f; i++) { const x = M[i * 16 + 12] - centre.x, z = M[i * 16 + 14] - centre.z, h = (this.s[i].h || 1) * k, av = x * s.x + z * s.z; if (Math.hypot(x, z) < P || (av > 0 && av < P + h && Math.abs(x * s.z - z * s.x) < P)) met(this.omb, i); } } }
    for (const l of [...this.niv.map(v => v.lot), this.omb]) if (l) { l.im.clearUpdateRanges(); l.im.addUpdateRange(0, l.n * 16); l.im.needsUpdate = true; l.ix.clearUpdateRanges(); l.ix.addUpdateRange(0, l.n * 4); l.ix.needsUpdate = true; for (const o of l.ob) o.count = l.n; }
  }
  liberer() { for (const o of this.objets) { o.geometry.dispose(); this.scene.remove(o); } }
}

/** Cuit les arbres dans un atlas (couleur + normale) pour les afficher de très loin. */
function cuireArbres(variantes, fabMat) {
  const n = variantes.length, W = 256, H = 512, demi = Math.max(...variantes.map(v => v.r)) * 1.18, ht = Math.max(...variantes.map(v => v.h)) + 1; const opt = { type: THREE.UnsignedByteType, depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 2 }, rts = [cible(W * n, H, opt), cible(W * n, H, opt)], cam = new THREE.OrthographicCamera(-demi, demi, ht - .5, -.5, .1, 200); cam.position.set(0, 0, 100); cam.updateMatrixWorld();
  const coul = moteur.getClearColor(new Color()), al = moteur.getClearAlpha(); rts.forEach((rt, k) => { moteur.setRenderTarget(rt); moteur.setClearColor(0x000000, 0); moteur.clear(true, true, false); variantes.forEach((v, i) => { const sc = new THREE.Scene(); for (const [g, t] of [[v.bois, 'bois'], [v.feuilles, 'feuilles']]) if (g) { const g2 = g.clone(); g2.setAttribute('iX', new THREE.InstancedBufferAttribute(new Float32Array([.1, .06, 0, 1]), 4)); const m = new THREE.InstancedMesh(g2, fabMat(t, k + 1), 1); m.setMatrixAt(0, new M4()); m.frustumCulled = false; sc.add(m); } rt.viewport.set(W * i, 0, W, H); moteur.setRenderTarget(rt); moteur.render(sc, cam); sc.children.forEach(m => { m.material.dispose(); m.geometry.dispose(); }); }); rt.viewport.set(0, 0, W * n, H); });
  moteur.setClearColor(coul, al); moteur.setRenderTarget(null); return { t: rts[0], n: rts[1], demi, ht };
}

/* ── herbe : un tapis d'instances qui se replace sans cesse autour de la caméra ── */
class Herbe {
  constructor(scene, c, tex) {
    const N = Math.round(c.n * Q.herbe), R = this.R = c.rayon * (Q.niveau ? 1 : .7), g = new Geo(), r = hasard(77), L = c.larg ?? .34, H = c.haut ?? .42; for (let k = 0; k < (Q.niveau ? 3 : 2); k++) { const d = dirA(k * 1.05, 0), n = dirA(k * 1.05 + 1.57, 0); g.carte(t => new V3(0, t * H, 0).addScaledVector(n, t * t * .07), d, L, Q.niveau ? 2 : 1, 0, .25, p => new V3(p.x * .8, 1, p.z * .8).normalize(), t => t * t, t => mel(.38, 1, t)); }
    const geo = g.fin(), m = this.maille = new THREE.InstancedMesh(geo, null, N), a = m.instanceMatrix.array, q = new M4(), T = R * 2; for (let i = 0; i < N; i++) { const s = .65 + r() * .75; q.makeRotationY(r() * 6.28).scale(new V3(s, s * (.75 + r() * .6), s)); q.setPosition(r() * T, r(), r() * T); q.toArray(a, i * 16); }
    this.u = { uC: val(new V2()), uR: val(R), uTex: val(tex), uHV: val(new V4(...(c.regle || [.5, .1, .35, 1]))), uTonA: val(new V3(...c.tonA)), uTonB: val(new V3(...c.tonB)), uEauN: val(c.eau ?? -999), uSolH: val(new V3(...(c.fond || [.2, .16, .08]))), uMelH: val(new V4(...c.melange)) };
    m.material = materiau(GLSL_RELIEF + `uniform sampler2D uBruit;uniform vec3 uCam;uniform float uT,uR,uEauN;uniform vec2 uC;uniform vec4 uVent,uHV,uMelH,uVeh,uVehD;uniform vec3 uTonA,uTonB;uniform mat4 uShM;in vec2 aF;out vec3 vP,vN,vT;out vec2 vU;out float vA;
      void main(){vec2 b=instanceMatrix[3].xz;float T=uR*2.,h0=instanceMatrix[3].y;vec2 p=b+T*floor((uC-b)/T+.5);float d=distance(p,uC),dc=distance(p,uCam.xz);vec2 w=p/${MONDE}.+.5;vec4 m=textureLod(uMask,w,0.),mn=textureLod(uMN,w,0.);vec4 b1=textureLod(uBruit,p/61.,0.),b2=textureLod(uBruit,p/13.,0.);
       float vb=smoothstep(uMelH.x-uMelH.y,uMelH.x+uMelH.y,b1.r*.65+b2.g*.35+uMelH.z),dens=mix(uHV.x,uHV.w,vb)*smoothstep(.25,.6,b2.r+.18);float ny=1.-dot(mn.rg*2.-1.,mn.rg*2.-1.);
       float y=relief(p);float k=step(h0,dens)*(1.-smoothstep(.10,.38,m.r))*(1.-smoothstep(uHV.y,uHV.y+.4,m.a)*uMelH.w)*smoothstep(.62,.8,ny)*(1.-smoothstep(.75,1.,d/uR))*step(uEauN+.12,y)*(1.-step(.2,mn.a));
       vec2 vd=p-uVeh.xz;vec2 vl=vec2(dot(vd,uVehD.xy),dot(vd,vec2(uVehD.y,-uVehD.x)));float ec=1.-smoothstep(0.,.35,max(abs(vl.x)-uVehD.z,abs(vl.y)-uVehD.w*.9));k*=mix(1.,.25,ec*step(abs(uVeh.y-y),1.6));
       if(k<.03||h0>uHV.z+dens){gl_Position=vec4(0.,0.,-2.,1.);return;}
       vec3 q=mat3(instanceMatrix)*position*vec3(1.,mix(1.,k,.8),1.)*mix(1.,.86,m.a);float s=sin(uT*1.9+p.x*.35+p.y*.27)+.6*sin(uT*3.3+p.x*.8);q.xz+=uVent.xy*uVent.w*(s*.055+.06)*aF.x*(q.y*2.);
       vP=vec3(p.x,y-.03,p.y)+q;vN=normalize(vec3(mn.r*2.-1.,.9,mn.g*2.-1.)+.45*mat3(instanceMatrix)*normal);float ty=vb>h0*1.1?0.:(fract(h0*31.)>.35?1.:2.);if(fract(h0*57.)<uMelH.w*.1)ty=3.;vU=vec2(uv.x+.25*ty,uv.y*.98);vT=mix(uTonB,uTonA,step(ty,.5))*mix(.75,1.25,fract(h0*91.));vA=aF.y;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      `in vec3 vP,vN,vT;in vec2 vU;in float vA;uniform sampler2D uTex;uniform vec3 uSolH;void main(){vec4 t=texture(uTex,vU);float a=t.a*1.25;
#if QUAL>0
       a=clamp((a-.4)/max(fwidth(a),.1)+.5,0.,1.);if(a<.08)discard;
#else
       if(a<.4)discard;a=1.;
#endif
       vec3 alb=pow(t.rgb,vec3(2.2))*vT;alb=mix(alb,uSolH*vT,.30);vec3 N=normalize(vN),V=normalize(uCam-vP),sm=cartes(vP);float sun=ombre(vP,N,0.,sm),nl=clamp(dot(N,uSun)*.8+.2,0.,1.),tr=pow(max(dot(-V,uSun),0.),3.)*.9+.18;
       vec3 c=alb/PI*uSunCol*sun*(nl+tr*vec3(1.2,1.15,.6))*mix(.5,1.,vA)+alb*irr(N)/PI*vA*mix(.6,1.,sm.b)+uSunCol*sun*.03*uPluie*pow(max(dot(N,normalize(V+uSun)),0.),20.);o=vec4(brume(c,vP),a);}`, this.u, { side: THREE.DoubleSide, alphaToCoverage: Q.msaa > 0 });
    m.frustumCulled = false; m.renderOrder = 15; scene.add(m); this.scene = scene;
  }
  maj(cam, dir) { const l = Math.hypot(dir.x, dir.z) || 1; this.u.uC.value.set(cam.x + dir.x / l * this.R * .72, cam.z + dir.z / l * this.R * .72); }
  liberer() { this.scene.remove(this.maille); this.maille.geometry.dispose(); this.maille.material.dispose(); }
}
