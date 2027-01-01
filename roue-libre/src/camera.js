// La caméra est dans la tête du cycliste : elle suit le ruban, se penche dans les virages et encaisse les chocs.
import * as THREE from 'three';
import { nouveauRepere } from './route.js';
import { doux, mix } from './hasard.js';

export class Camera {
  constructor(moteur) { this.m = moteur; this.a = nouveauRepere(); this.b = nouveauRepere(); this.P = new THREE.Vector3(); this.F = new THREE.Vector3(); this.U = new THREE.Vector3(); this.X = new THREE.Vector3(); this.M = new THREE.Matrix4(); this.y = 0; this.vy = 0; this.roulis = 0; this.lacet = 0; this.q = new THREE.Quaternion(); this.doux = false; this.v2 = new THREE.Vector3(); }
  avance(dt, p, route) {
    const { m, a, b, P, F, U } = this; route.repere(p.s, a); const loin = 9 + p.v * 0.16; route.repere(p.s + loin, b);
    // hauteur de tête, avec un petit ressort
    const but = p.h; if (!Number.isFinite(this.y) || Math.abs(but - this.y) > 6) this.y = but; this.vy += ((but - this.y) * 260 - this.vy * 24) * dt; this.y += this.vy * dt; if (this.y < but - 0.35) this.y = but - 0.35;
    const chute = p.etat === 'chute' ? doux(0, 0.45, p.tEtat) * (1 - doux(1.2, 1.45, p.tEtat)) : 0, tete = mix(1.92, 0.55, chute), h = this.y + tete;
    P.set(a.p[0] + a.d[0] * p.x + a.u[0] * h, a.p[1] + a.d[1] * p.x + a.u[1] * h, a.p[2] + a.d[2] * p.x + a.u[2] * h);
    const x2 = mix(p.x, route.centre(p.s + loin), 0.55) + p.vx * 0.22, h2 = mix(route.sol(p.s + loin, route.centre(p.s + loin)), this.y, 0.5) + (route.section(p.s + 4).type === 'crete' ? 0.95 : 1.25);
    F.set(b.p[0] + b.d[0] * x2 + b.u[0] * h2, b.p[1] + b.d[1] * x2 + b.u[1] * h2, b.p[2] + b.d[2] * x2 + b.u[2] * h2).sub(P).normalize();
    U.fromArray(a.u); this.X.crossVectors(F, U).normalize(); U.crossVectors(this.X, F); this.M.makeBasis(this.X, U, this.v2.copy(F).negate()); this.q.setFromRotationMatrix(this.M);
    // Le regard rattrape la route en douceur
    if (!this.pret) { m.cam.quaternion.copy(this.q); this.pret = true; } this.base = this.base || this.q.clone(); this.base.slerp(this.q, 1 - Math.exp(-dt * 11)); m.cam.position.copy(P); m.cam.quaternion.copy(this.base);
    this.roulis += (-p.penche * 0.16 - this.roulis) * Math.min(1, dt * 7); const t = p.t, k = this.doux ? 0 : 1, vib = p.air ? 0 : (p.v / 20) * (0.0016 + 0.004 * (p.herbe || 0)) + p.secousse * 0.012;
    m.cam.rotateZ(this.roulis * (this.doux ? 0.5 : 1) + chute * 0.85 + Math.sin(t * 37) * vib * 0.6 * k); m.cam.rotateX(Math.sin(t * 29) * vib * k - p.secousse * 0.05 * k + chute * 0.25);
    if (p.figure && !this.doux) { const f = p.figure, e = f.t * f.t * (3 - 2 * f.t); if (f.k === 'salto') m.cam.rotateX(e * 6.2832); else if (f.k === 'vrille') { m.cam.rotateY(-e * 6.2832); } }
    const fov = m.w < m.h ? 76 : 64, g = fov + Math.min(9, Math.max(0, p.v - 13) * 0.8) * k; this.fov = (this.fov || fov) + (g - (this.fov || fov)) * Math.min(1, dt * 4); if (Math.abs(m.cam.fov - this.fov) > 0.02) { m.cam.fov = this.fov; m.cam.updateProjectionMatrix(); } m.cam.updateMatrixWorld();
    // point de fuite pour le flou de vitesse
    this.v2.set(a.t[0], a.t[1], a.t[2]).multiplyScalar(60).add(P).project(m.cam); if (this.v2.z < 1) m.mFin.uniforms.uFuite.value.set(Math.max(0.2, Math.min(0.8, this.v2.x * 0.5 + 0.5)), Math.max(0.3, Math.min(0.85, this.v2.y * 0.5 + 0.5)));
    // la lumière du vélo suit celle du monde
    const s = this.v2.copy(m.soleil.position).sub(m.soleil.target.position).normalize().transformDirection(m.cam.matrixWorldInverse); m.sVelo.position.copy(s); const om = p.s > route.LC ? 0.75 : 0.35 + 0.65 * doux(0.3, 0.6, 0.5 + 0.5 * Math.sin(p.s * 0.21) * Math.sin(p.s * 0.057 + 2)) * 1; const om2 = route.section(p.s).type === 'porte' ? 0.12 : a.u[1] < -0.3 ? 0.18 : p.s > route.LC ? 0.6 : mix(1, om, route.foret(p.s)); m.sVelo.intensity += (m.soleil.intensity * 0.72 * om2 - m.sVelo.intensity) * Math.min(1, dt * 6); m.cVelo.intensity = m.ciel.intensity * 0.95;
  }
}
