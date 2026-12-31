// Fabrique de formes : on empile des volumes colorés, le tout finit dans un seul maillage.
// Chaque sommet porte une couleur et une « lumière propre » e (0 = éteint, 3 = néon).
const TAU = Math.PI * 2;
export class Modele {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.idx = []; this.pile = [[0, 0, 0, 1, 0, 1]]; }
  get n() { return this.pos.length / 3; }
  // Repère local : tout ce qui est créé dans f est déplacé, tourné et mis à l'échelle.
  dans(x, y, z, rot, f, k = 1) {
    const m = this.pile[this.pile.length - 1], [X, Y, Z] = this.pt(x, y, z), a = Math.atan2(m[4], m[3]) + rot;
    this.pile.push([X, Y, Z, Math.cos(a), Math.sin(a), m[5] * k]); f(this); this.pile.pop();
  }
  pt(x, y, z) { const m = this.pile[this.pile.length - 1], k = m[5]; return [m[0] + (x * m[3] - z * m[4]) * k, m[1] + y * k, m[2] + (x * m[4] + z * m[3]) * k]; }
  dir(x, y, z) { const m = this.pile[this.pile.length - 1]; return [x * m[3] - z * m[4], y, x * m[4] + z * m[3]]; }
  s(p, n, c, e) { this.pos.push(...this.pt(p[0], p[1], p[2])); this.nor.push(...this.dir(n[0], n[1], n[2])); this.col.push(c[0], c[1], c[2], e); }
  quad(a, b, c, d, col, e = 0, e2 = e) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1;
    n[0] /= l; n[1] /= l; n[2] /= l; const i = this.n; this.s(a, n, col, e); this.s(b, n, col, e); this.s(c, n, col, e2); this.s(d, n, col, e2); this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  boite(x, y, z, w, h, d, col, e = 0, rot = 0) { // y = bas de la boîte
    this.dans(x, y, z, rot, () => {
      const a = w / 2, b = d / 2;
      this.quad([-a, 0, b], [a, 0, b], [a, h, b], [-a, h, b], col, e); this.quad([a, 0, -b], [-a, 0, -b], [-a, h, -b], [a, h, -b], col, e);
      this.quad([a, 0, b], [a, 0, -b], [a, h, -b], [a, h, b], col, e); this.quad([-a, 0, -b], [-a, 0, b], [-a, h, b], [-a, h, -b], col, e);
      this.quad([-a, h, b], [a, h, b], [a, h, -b], [-a, h, -b], col, e); this.quad([-a, 0, -b], [a, 0, -b], [a, 0, b], [-a, 0, b], col, e);
    });
  }
  // Solide de révolution : profil = [[rayon, hauteur, couleur?, e?], …]
  tour(x, y, z, profil, n, col, e = 0) {
    for (let k = 0; k < profil.length - 1; k++) {
      const [r1, h1, c1 = col, e1 = e] = profil[k], [r2, h2] = profil[k + 1], dr = r1 - r2, dh = h2 - h1, l = Math.hypot(dr, dh) || 1, i = this.n;
      for (let j = 0; j <= n; j++) { const a = (j / n) * TAU, c = Math.cos(a), s = Math.sin(a), nn = [(c * dh) / l, dr / l, (s * dh) / l]; this.s([x + c * r1, y + h1, z + s * r1], nn, c1, e1); this.s([x + c * r2, y + h2, z + s * r2], nn, c1, e1); }
      for (let j = 0; j < n; j++) { const q = i + j * 2; this.idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    }
  }
  // Poutre entre deux points
  poutre(a, b, r, col, e = 0, n = 4) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1; d[0] /= l; d[1] /= l; d[2] /= l;
    let u = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], k = u[0] * d[0] + u[1] * d[1] + u[2] * d[2]; u = [u[0] - d[0] * k, u[1] - d[1] * k, u[2] - d[2] * k]; const m = Math.hypot(...u); u = u.map((v) => v / m);
    const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], i = this.n;
    for (let j = 0; j <= n; j++) { const t = ((j + 0.5) / n) * TAU, c = Math.cos(t), s = Math.sin(t), q = [0, 1, 2].map((o) => u[o] * c + v[o] * s); this.s([0, 1, 2].map((o) => a[o] + q[o] * r), q, col, e); this.s([0, 1, 2].map((o) => b[o] + q[o] * r), q, col, e); }
    for (let j = 0; j < n; j++) { const q = i + j * 2; this.idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  }
  // Anneau dans le plan vertical (axe z local) ou horizontal
  anneau(x, y, z, R, r, n, col, e = 0, plat = false) { let p = null; for (let j = 0; j <= n; j++) { const a = (j / n) * TAU, q = plat ? [x + Math.cos(a) * R, y, z + Math.sin(a) * R] : [x + Math.cos(a) * R, y + Math.sin(a) * R, z]; if (p) this.poutre(p, q, r, col, e); p = q; } }
  sphere(x, y, z, R, n, col, e = 0) { const p = []; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; p.push([Math.sin(a) * R + 0.001, -Math.cos(a) * R]); } this.tour(x, y, z, p, n * 2, col, e); }
  disque(x, y, z, R, n, col, e = 0) { this.tour(x, y, z, [[R, 0], [0.01, 0.01]], n, col, e); }
}
