// Le pilotage : simple au pouce, mais avec de vrais virages, des loopings et des tonneaux.
import * as T from 'three';
import { clamp, vers } from './outils.js';
const f = new T.Vector3(), r = new T.Vector3(), u = new T.Vector3(), Q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0), P = new T.Vector3();
export class Vol {
  constructor(spec, col) { this.spec = spec; this.col = col; this.p = new T.Vector3(); this.q = new T.Quaternion(); this.dir = new T.Vector3(0, 0, -1); this.vel = new T.Vector3(); this.fwd = new T.Vector3(0, 0, -1); this.reset([0, 300, 0], [0, 0, -1]); this.aide = true; }
  reset(p, d, v) { this.p.set(...p); const D = new T.Vector3(...d).normalize(); this.q.setFromRotationMatrix(new T.Matrix4().lookAt(new T.Vector3(), D, Y)); this.dir.copy(D); this.fwd.copy(D); this.v = v ?? this.spec.croisiere; this.vel.copy(D).multiplyScalar(this.v); this.sol = null; this.turbo = this.turbo ?? 0.6; this.actif = false; this.vrille = 0; this.sx = this.sy = 0; this.alt = 100; this.proche = 45; this.g = 0; this.freine = 0; this.dehors = false; }
  tourner(axe, a) { this.q.premultiply(Q.setFromAxisAngle(axe, a)); }
  // c = { x, y, turbo, frein } ; renvoie un événement ou null
  pas(dt, c, vent = 0) {
    const s = this.spec, q = this.q; this.sx = vers(this.sx, c.x, 9, dt); this.sy = vers(this.sy, c.y, 9, dt); f.set(0, 0, -1).applyQuaternion(q); r.set(1, 0, 0).applyQuaternion(q); u.set(0, 1, 0).applyQuaternion(q);
    const pente = Math.asin(clamp(f.y, -1, 1)), droit = Math.cos(pente), gite = Math.atan2(-r.y, u.y), surf = this.col.surface(this.p.x, this.p.z), piste = this.col.piste(this.p.x, this.p.z); this.alt = this.p.y - surf; this.gite = gite; this.pente = pente;
    // moteur
    this.actif = !!c.turbo && (this.turbo > 0.02 || !!this.sol) && !(this.vide > 0); if (this.actif && !this.sol) { this.turbo = Math.max(0, this.turbo - dt / 5.5); if (this.turbo <= 0.02) this.vide = 1; } else this.turbo = Math.min(1, this.turbo + dt / 26); this.vide = Math.max(0, (this.vide || 0) - dt);
    if (this.sol) return this.auSol(dt, c, piste);
    const cible = (c.vitesse || s.croisiere) * (c.frein ? 0.62 : 1), but = this.actif ? s.turbo : cible; this.v = vers(this.v, but, but > this.v ? (this.actif ? 1.5 : 0.7) : c.frein ? 1.1 : 0.55, dt) - Math.sin(pente) * 12 * dt;
    // tonneau en cours
    if (this.vrille) { const w = 6.8 * Math.sign(this.vrille), a = Math.min(Math.abs(this.vrille), Math.abs(w * dt)) * Math.sign(w); this.tourner(f, a); this.vrille -= a; if (Math.abs(this.vrille) < 1e-3) { this.vrille = 0; return this.fin('tonneau'); } }
    else { const but = this.sx * 1.28, rate = clamp((but - gite) * 3.6, -s.roulis, s.roulis) * (Math.abs(this.sy) > 0.75 && Math.abs(pente) > 0.9 ? 0.15 : clamp(droit * 1.6)); this.tourner(f, rate * dt); }
    // virage et tangage
    const k = clamp(this.v / s.croisiere, 0.6, 1.25), vir = Math.sin(clamp(gite, -1.5, 1.5)) * s.virage * (0.62 + 0.38 * Math.abs(this.sx)) * (this.vrille ? 0.3 : 1) / Math.sqrt(k); this.tourner(Y, -vir * dt); let tan = this.sy * s.tangage; if (Math.abs(this.sy) < 0.06 && !this.vrille) tan -= pente * 0.85 * Math.cos(gite); r.set(1, 0, 0).applyQuaternion(q); this.tourner(r, tan * dt);
    // plafond et bord du monde
    if (this.p.y > 1900 && f.y > 0) this.redresser(-0.1, 1.2, dt); const R = Math.hypot(this.p.x, this.p.z); this.dehors = R > 7600; if (this.dehors) { const cr = f.x * -this.p.z - f.z * -this.p.x; this.tourner(Y, -Math.sign(cr || 1) * clamp((R - 7600) / 900) * 1.5 * dt * (f.x * this.p.x + f.z * this.p.z > -R * 0.6 ? 1 : 0)); }
    // aide : on ne s'écrase pas bêtement au sol ou dans l'eau
    const bas = piste || (s.eau && surf === 0), garde = s.garde; if (this.aide && this.alt < 90) { const devant = this.col.surface(this.p.x + f.x * 130, this.p.z + f.z * 130), a = Math.min(this.alt, this.p.y - devant), max = bas ? Math.max(1.6, (this.alt - garde) * 0.75) : Math.max(0, (a - garde - 5) * 0.95), lim = bas || a > garde + 5 ? -Math.asin(clamp(max / this.v, 0, 1)) : clamp((garde + 5 - a) * 0.05, 0, 0.5); if (pente < lim) this.redresser(lim, 7, dt); }
    q.normalize(); f.set(0, 0, -1).applyQuaternion(q); this.fwd.copy(f); this.dir.lerp(f, 1 - Math.exp(-dt * 6)).normalize(); this.vel.copy(this.dir).multiplyScalar(this.v); if (vent) this.vel.x += vent; this.p.addScaledVector(this.vel, dt); this.g = 1 + Math.abs(vir) * this.v / 30 + Math.abs(tan) * this.v / 40;
    // contacts
    const h = this.p.y - this.col.surface(this.p.x, this.p.z) - garde; if (h <= 0.05) { if (bas && Math.abs(gite) < 0.75 && this.vel.y > -12) { this.sol = piste ? 'piste' : 'eau'; this.p.y -= h; const e = { type: 'pose', vz: -this.vel.y, piste, ou: this.sol }; this.dir.y = 0; this.dir.normalize(); return e; } return { type: 'choc' }; }
    let m = 45; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -0.6]]) { P.copy(this.p).addScaledVector(r, a * s.demi * 0.9).addScaledVector(f, b * s.demi * 1.05); const d = this.col.distance(P.x, P.y, P.z); if (d < 0.4) return { type: 'choc', p: P.clone() }; if (d < m) m = d; } this.proche = m; return null;
  }
  fin(type) { return { type }; }
  redresser(lim, k, dt) { const p = Math.asin(clamp(f.y, -1, 1)), h = P.crossVectors(f, Y); if (h.lengthSq() < 1e-4) return; h.normalize(); this.tourner(h, (lim - p) * Math.min(1, k * dt)); f.set(0, 0, -1).applyQuaternion(this.q); }
  auSol(dt, c, piste) {
    const s = this.spec, vd = s.croisiere * 0.52; this.v = Math.max(0, this.actif ? this.v + 26 * dt : this.v - (c.frein ? 30 : 11 + this.v * 0.05) * dt); f.y = 0; f.normalize(); const e = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(new T.Vector3(), f, Y)); this.q.slerp(e, 1 - Math.exp(-dt * (this.v > vd && c.y > 0.1 ? 0.5 : 5))); this.tourner(Y, -this.sx * dt * 0.55 * clamp(this.v / 20)); f.set(0, 0, -1).applyQuaternion(this.q); this.fwd.copy(f); this.dir.set(f.x, 0, f.z).normalize(); this.vel.copy(this.dir).multiplyScalar(this.v); this.p.addScaledVector(this.vel, dt); this.proche = 45; this.gite = 0;
    if (this.v > vd && c.y > 0.12) { r.set(1, 0, 0).applyQuaternion(this.q); this.tourner(r, 0.16); this.p.y += 0.6; this.sol = null; return { type: 'decolle' }; }
    if (this.sol === 'piste' ? !piste : this.col.surface(this.p.x + f.x * 14, this.p.z + f.z * 14) > 0) { if (this.v < 14) { this.v = 0; this.p.addScaledVector(f, -0.5); this.tourner(Y, dt); } else return { type: 'choc' }; } return null;
  }
  tonneau(d) { if (!this.vrille && !this.sol) { this.vrille = Math.PI * 2 * d; return true; } return false; }
}
// Place un objet sur une courbe, incliné comme un vrai avion en virage
export function surCourbe(c, s, p, q) { const a = c.a(s), b = c.a(Math.min(c.long, s + 14)), d = c.a(Math.min(c.long, s + 60)), e = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (e.lengthSq() < 0.01) return; e.normalize(); const g = new T.Vector3(d[0] - a[0], 0, d[2] - a[2]).normalize(), cr = clamp((e.x * g.z - e.z * g.x) * 3.4, -1.1, 1.1); q.setFromRotationMatrix(new T.Matrix4().lookAt(new T.Vector3(), e, Y)); q.premultiply(new T.Quaternion().setFromAxisAngle(e, cr)); p.set(...a); return e; }
