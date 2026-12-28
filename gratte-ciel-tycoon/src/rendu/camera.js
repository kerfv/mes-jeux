// Caméra : tourner, zoomer, monter le long de la tour. Doigts, souris, molette et clavier.
import * as THREE from 'three';
const borne = (v, a, b) => Math.min(b, Math.max(a, v));
export class Camera {
  constructor(R, canvas) {
    this.R = R; this.c = new THREE.PerspectiveCamera(42, 1, 0.5, 1400); this.az = 0.62; this.pi = 0.2; this.dist = 36; this.y = 5; this.vAz = this.az; this.vPi = this.pi; this.vDist = 60; this.vY = 5; this.cible = new THREE.Vector3(0, 5, 0); this.pos = new THREE.Vector3(30, 20, 30); this.sec = 0; this.inertie = { a: 0, y: 0 }; this.repos = 0; this.min = 15; this.max = 235; this.marge = { d: 0, b: 0, h: 0 }; this.mg = { d: 0, b: 0, h: 0 };
    this.pts = new Map(); const el = canvas; el.style.touchAction = 'none';
    el.addEventListener('pointerdown', (e) => { el.setPointerCapture?.(e.pointerId); this.pts.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), b: e.button }); this.bouge = this.pts.size > 1; this.inertie.a = this.inertie.y = 0; this.repos = 0; this.vol = null; if (this.pts.size === 2) this.pince = this.ecart(); });
    el.addEventListener('pointermove', (e) => {
      const p = this.pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; this.repos = 0;
      if (this.pts.size >= 2) { const n = this.ecart(); this.dist = borne(this.dist * (this.pince.d / Math.max(20, n.d)), this.min, this.max); this.pi = borne(this.pi + (n.y - this.pince.y) * 0.004, -0.22, 1.25); this.az -= (n.x - this.pince.x) * 0.004; this.pince = n; return; }
      if (!this.bouge && Math.hypot(p.x - p.x0, p.y - p.y0) < 9) return; this.bouge = true;
      if (p.b === 2) { this.pi = borne(this.pi + dy * 0.005, -0.22, 1.25); this.az -= dx * 0.006; return; }
      const k = this.dist * 0.0021; this.az -= dx * 0.0062; this.monter(dy * k); this.inertie.a = -dx * 0.0062; this.inertie.y = dy * k; this.tLache = performance.now();
    });
    const fin = (e) => { const p = this.pts.get(e.pointerId); if (!p) return; this.pts.delete(e.pointerId); if (!this.bouge && e.type === 'pointerup' && performance.now() - p.t < 450) this.R.toucher(e.clientX, e.clientY); if (performance.now() - (this.tLache || 0) > 60) this.inertie.a = this.inertie.y = 0; if (this.pts.size === 1) this.bouge = true; };
    el.addEventListener('pointerup', fin); el.addEventListener('pointercancel', fin); el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('wheel', (e) => { e.preventDefault(); this.repos = 0; this.vol = null; if (e.shiftKey) this.monter(-e.deltaY * 0.02); else this.dist = borne(this.dist * Math.exp(borne(e.deltaY, -90, 90) * 0.0016), this.min, this.max); }, { passive: false });
  }
  ecart() { const [a, b] = [...this.pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  get plafond() { return this.R.tour.sommet + 5; }
  monter(d) { this.y = borne(this.y + d, 2.5, this.plafond); this.vol = null; }
  aller(y, dist) { this.y = borne(y, 2.5, this.plafond + 3); if (dist) this.dist = dist; this.repos = 0; }
  secouer(f) { this.sec = Math.min(1.2, this.sec + f); }
  survol(etapes) { this.vol = { e: etapes, t: 0, k: 0 }; }
  get large() { const { w, h } = this.R; return (w - this.mg.d) / Math.max(1, h - this.mg.b); }
  maj(dt) {
    const t = this.R.temps; this.repos += dt;
    if (!this.pts.size) { if (Math.abs(this.inertie.a) > 1e-4) { this.az += this.inertie.a; this.inertie.a *= Math.exp(-dt * 5); } if (Math.abs(this.inertie.y) > 1e-3) { this.monter(this.inertie.y); this.inertie.y *= Math.exp(-dt * 5); } if (this.repos > 14 && this.R.auto) this.az += dt * 0.05 * Math.min(1, (this.repos - 14) / 4); }
    if (this.vol) { const v = this.vol, a = v.e[v.k]; v.t += dt; if (!v.d) { v.d = { y: this.y, dist: this.dist, az: this.az, pi: this.pi }; } const q = Math.min(1, v.t / a.s), k = q * q * (3 - 2 * q); this.y = v.d.y + (a.y - v.d.y) * k; this.dist = v.d.dist + (a.dist - v.d.dist) * k; this.az = v.d.az + (a.az || 0) * k; this.pi = v.d.pi + ((a.pi ?? v.d.pi) - v.d.pi) * k; if (q >= 1) { v.k++; v.t = 0; v.d = null; if (v.k >= v.e.length) this.vol = null; } this.repos = 0; }
    const k = 1 - Math.exp(-dt * 7.5); this.vAz += (this.az - this.vAz) * k; this.vPi += (this.pi - this.vPi) * k; this.vDist += (this.dist - this.vDist) * (1 - Math.exp(-dt * 6)); this.vY += (this.y - this.vY) * k; for (const m of ['d', 'b', 'h']) this.mg[m] += (this.marge[m] - this.mg[m]) * k;
    this.sec = Math.max(0, this.sec - dt * 2.6); const s = this.R.q.secousse === false ? 0 : this.sec * this.sec * 0.55;
    const { w, h } = this.R, por = Math.min(1, this.large / 0.95), D = this.vDist / Math.max(0.5, por) ** 0.55; // en portrait, on recule un peu
    const cp = Math.cos(this.vPi); this.cible.set(Math.sin(t * 71) * s, this.vY + Math.sin(t * 93) * s, 0); this.pos.set(Math.sin(this.vAz) * cp * D, Math.max(1.6, this.vY + Math.sin(this.vPi) * D), Math.cos(this.vAz) * cp * D);
    const c = this.c; c.position.copy(this.pos); c.lookAt(this.cible); const f = this.sec * 0.6; c.fov = 42 - f; c.aspect = w / h;
    // La tour reste au centre de la zone libre (sans les panneaux)
    c.setViewOffset(w, h, this.mg.d / 2, (this.mg.b - this.mg.h) / 2, w, h); c.updateProjectionMatrix(); c.updateMatrixWorld();
  }
}
