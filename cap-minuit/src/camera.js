// Les caméras : poursuite, cinéma, nez, et mode photo.
import * as T from 'three';
import { clamp, vers } from './outils.js';
export const VUES = [{ id: 'poursuite', nom: 'Poursuite' }, { id: 'cinema', nom: 'Cinéma' }, { id: 'nez', nom: 'Cockpit' }];
const a = new T.Vector3(), b = new T.Vector3(), Y = new T.Vector3(0, 1, 0);
export class Camera {
  constructor(cam) { this.c = cam; this.vue = 'poursuite'; this.d = new T.Vector3(0, 0, -1); this.up = new T.Vector3(0, 1, 0); this.choc = 0; this.t = 0; this.fov = 62; this.orbite = { a: 0.8, h: 0.18, r: 1.5 }; this.angle = 2.4; }
  caler(v) { this.d.copy(v.fwd); this.up.set(0, 1, 0); this.saut = true; }
  maj(v, spec, dt, turbo) {
    const c = this.c, large = c.aspect > 1; this.t += dt; const base = large ? 60 : 78; let fov = base;
    if (this.vue === 'nez') { c.position.copy(v.p).addScaledVector(v.fwd, spec.demi * 0.9 + 3); a.set(0, 1, 0).applyQuaternion(v.q); c.position.addScaledVector(a, 1.2); c.up.copy(a); b.copy(c.position).addScaledVector(v.fwd, 50); c.lookAt(b); fov = base + 8 + turbo * 12; }
    else if (this.vue === 'cinema') { this.angle += dt * 0.07; const r = spec.recul * (large ? 1.5 : 2.5), h = Math.sin(this.t * 0.13) * 0.16 + 0.14; a.set(Math.cos(this.angle) * r, h * r, Math.sin(this.angle) * r); this.lisse ||= new T.Vector3().copy(v.p); this.lisse.copy(v.p); c.position.copy(this.lisse).add(a); c.up.copy(Y); b.copy(v.p).addScaledVector(v.fwd, spec.demi * 0.5); if (!large) b.y -= r * 0.14; c.lookAt(b); fov = large ? 46 : 62; const s = c.position.y; if (s < 6) c.position.y = 6; }
    else if (this.vue === 'photo') { const o = this.orbite, r = spec.recul * o.r; c.position.set(v.p.x + Math.cos(o.a) * Math.cos(o.h) * r, Math.max(4, v.p.y + Math.sin(o.h) * r), v.p.z + Math.sin(o.a) * Math.cos(o.h) * r); c.up.copy(Y); c.lookAt(v.p); fov = large ? 45 : 60; }
    else if (this.vue === 'hangar') { this.angle += dt * 0.22; const r = spec.recul * (large ? 1.25 : 2.3); c.position.set(v.p.x + Math.cos(this.angle) * r, v.p.y + r * 0.2, v.p.z + Math.sin(this.angle) * r); c.up.copy(Y); a.copy(v.p); a.y -= large ? 0 : r * 0.16; if (large) { b.set(Math.sin(this.angle), 0, -Math.cos(this.angle)).multiplyScalar(r * 0.26); a.add(b); } c.lookAt(a); fov = large ? 42 : 56; }
    else {
      const k = this.saut ? 1 : 1 - Math.exp(-dt * 4.2); this.d.lerp(v.fwd, k).normalize(); a.set(0, 1, 0).applyQuaternion(v.q); b.copy(Y).lerp(a, Math.abs(v.fwd.y) > 0.8 ? 0.9 : 0.42).normalize(); if (!v.vrille) this.up.lerp(b, this.saut ? 1 : 1 - Math.exp(-dt * 5)).normalize(); this.saut = false;
      const r = spec.recul * (1 + turbo * 0.22) * (large ? 1 : 1.5), h = spec.haut * (large ? 1 : 1.5); c.position.copy(v.p).addScaledVector(this.d, -r).addScaledVector(this.up, h); const m = 3 + (v.col?.surface(c.position.x, c.position.z) || 0); if (c.position.y < m) c.position.y = m; c.up.copy(this.up); b.copy(v.p).addScaledVector(v.fwd, 34).addScaledVector(this.up, h * 0.34); c.lookAt(b); fov = base + clamp((v.v - spec.croisiere) / 90, -0.2, 1) * 16 + turbo * 4;
    }
    this.fov = vers(this.fov, fov, this.vue === 'poursuite' ? 3 : 12, dt); if (Math.abs(this.fov - c.fov) > 0.01) { c.fov = this.fov; c.updateProjectionMatrix(); }
    this.choc = Math.max(0, this.choc - dt * 1.6); const s = this.choc * this.choc * 2.2 + (this.vue === 'poursuite' ? turbo * 0.06 : 0); if (s) { c.position.x += (Math.random() - 0.5) * s; c.position.y += (Math.random() - 0.5) * s; }
  }
}
