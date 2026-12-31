// Où sont les murs ? Et à quelle distance passe-t-on ?
const C = 128;
export class Collisions {
  constructor(plan) {
    this.s = plan.solides; this.g = new Map(); this.plan = plan; const s = this.s;
    for (let i = 0; i < s.length; i += 8) { const R = Math.hypot(s[i + 4], s[i + 6]) / 2 + 45; for (let a = Math.floor((s[i] - R) / C); a <= Math.floor((s[i] + R) / C); a++) for (let b = Math.floor((s[i + 2] - R) / C); b <= Math.floor((s[i + 2] + R) / C); b++) { const k = a * 4096 + b; let l = this.g.get(k); if (!l) this.g.set(k, (l = [])); l.push(i); } }
  }
  // Distance (négative si on est dedans) au solide le plus proche, limitée à 45 m
  distance(x, y, z) {
    const l = this.g.get(Math.floor(x / C) * 4096 + Math.floor(z / C)), s = this.s; let m = 45; if (!l) return m;
    for (const i of l) {
      const h = Math.max(s[i + 1] - y, y - s[i + 1] - s[i + 5]); if (h > m) continue; const dx = x - s[i], dz = z - s[i + 2]; let d;
      if (s[i + 7]) d = Math.max(Math.hypot(dx, dz) - s[i + 4] / 2, h); else { const c = Math.cos(s[i + 3]), n = Math.sin(s[i + 3]), u = Math.abs(dx * c + dz * n) - s[i + 4] / 2, v = Math.abs(-dx * n + dz * c) - s[i + 6] / 2; d = u < 0 && v < 0 ? Math.max(u, v, h) : h <= 0 ? Math.hypot(Math.max(u, 0), Math.max(v, 0)) : Math.hypot(Math.max(u, 0), Math.max(v, 0), h); }
      if (d < m) m = d;
    }
    return m;
  }
  surface(x, z) { const L = 8192, a = Math.max(-L, Math.min(L, x)), b = Math.max(-L, Math.min(L, z)); return this.plan.terre(a, b) > 0 ? this.plan.sol(a, b) : 0; }
  piste(x, z, marge = 0) { const a = this.plan.aeroport; if (!a) return null; const c = Math.cos(a.dir), s = Math.sin(a.dir), dx = x - a.x, dz = z - a.z, u = dx * c + dz * s, v = -dx * s + dz * c; return Math.abs(u) < a.long / 2 + 90 + marge && Math.abs(v) < a.larg / 2 + 8 + marge ? { u, v } : null; }
}
