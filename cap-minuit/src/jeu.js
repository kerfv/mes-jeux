// Les règles : vol libre, courses, frôlements, atterrissage, pièces et médailles.
import * as T from 'three';
import { AVIONS, LIVREES, GAINS, FROLEMENT, ALLURES } from './config.js';
import { partie, garder, garderBientot } from './sauvegarde.js';
import { Plan } from './monde/plan.js';
import { creerAvion } from './rendu/avion.js';
import { creerAnneau, creerEtoile, creerPorte, Trainee, Etincelles } from './rendu/effets.js';
import { Vol, surCourbe } from './vol.js';
import { Collisions } from './collisions.js';
import { Camera, VUES } from './camera.js';
import { clamp, courbe, vers, duree } from './outils.js';
import { son, moteurMaj } from './sons.js';
import { VILLES } from './monde/villes.js';
const V = (p) => new T.Vector3(...p), NEUTRE = { x: 0, y: 0, turbo: false, frein: false };

export class Jeu {
  constructor(monde, ui) {
    this.m = monde; this.ui = ui; this.t = 0; this.cam = new Camera(monde.cam); this.etat = 'accueil'; this.vue = 'poursuite'; this.tr = [new Trainee(), new Trainee()]; this.et = new Etincelles(); for (const q of this.tr) monde.scene.add(q.o); monde.scene.add(this.et.o); this.scene = new T.Group(); monde.scene.add(this.scene); this.boost = 0; this.temps = 1; monde.surEclair = () => son('tonnerre');
  }
  get spec() { return AVIONS.find((a) => a.id === this.idAvion); }
  charger(id) { const d = VILLES.find((v) => v.id === id) || VILLES[0]; this.def = d; const p = (this.plan = new Plan(d)); this.col = new Collisions(p); this.m.charger(p, d.extra); this.m.ambiance(partie.ciel); this.balade = courbe(d.balade, 20, true); this.sBalade = 0; if (this.vol) this.vol.col = this.col; this.ui.carte(this.m, p); this.poserEtoiles(); }
  mettreAvion(id, l = partie.peintures[id] || 0) { this.idAvion = id; if (this.av) { this.m.scene.remove(this.av); this.av.userData.jeter(); } this.av = creerAvion(id, LIVREES[l]); this.m.scene.add(this.av); const v = new Vol(this.spec, this.col); if (this.vol) { v.p.copy(this.vol.p); v.q.copy(this.vol.q); v.fwd.copy(this.vol.fwd); } this.vol = v; for (const q of this.tr) q.vider(); }
  // --- étoiles cachées
  poserEtoiles() { this.etoiles?.forEach((e) => this.m.scene.remove(e.o)); const pris = partie.etoiles[this.def.id] || []; this.etoiles = this.def.etoiles.map((p, i) => ({ p: V(p), i, prise: pris.includes(i) })).filter((e) => !e.prise); for (const e of this.etoiles) { e.o = creerEtoile(); e.o.position.copy(e.p); e.o.visible = false; this.m.scene.add(e.o); } }
  get nbEtoiles() { return (partie.etoiles[this.def.id] || []).length; }

  // --- Écrans
  accueil() { this.nettoyer(); this.etat = 'accueil'; this.mode = null; this.cam.vue = 'cinema'; if (this.idAvion !== partie.avion || this.essai) this.mettreAvion(partie.avion); this.essai = false; this.ui.ecran('accueil'); this.temps = 1; }
  hangar() { this.nettoyer(); this.etat = 'hangar'; this.cam.vue = 'hangar'; this.ui.ecran('hangar'); }
  nettoyer() { this.scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); }); this.scene.clear(); this.anneaux = null; this.fantome = null; this.portes = null; this.combo = null; this.avantCrash = null; for (const q of this.tr) q.vider(); this.av && (this.av.visible = true); this.et.D.array.fill(-99); this.et.D.needsUpdate = true; this.m.post.u.noir.value = 0; }
  gagner(n) { n = Math.round(n); partie.pieces += n; this.gainVol = (this.gainVol || 0) + n; garderBientot(); }

  // --- Départ d'une partie
  lancer(type, i = 0) {
    this.nettoyer(); const d = this.def, v = this.vol, s = this.spec; this.mode = { type, i, t: 0, score: 0, rates: 0 }; this.gainVol = 0; this.etat = 'vol'; this.cam.vue = this.vue; this.hist = []; this.temps = 1; v.turbo = 0.6; v.aide = partie.reglages.aide;
    if (type === 'libre') v.reset(d.depart.p, d.depart.cap);
    if (type === 'frolement') { const p = d.frole || d.depart; v.reset(p.p, p.cap); this.mode.reste = FROLEMENT.duree; this.mode.compte = 3; }
    if (type === 'course') {
      const c = d.courses[i], tr = c.trace, R = [28, 25, 22][c.niveau - 1] + (s.demi > 15 ? 8 : 0); this.anneaux = c.anneaux.map((p, k) => { let b = 0, m = 1e9; for (let q = 0; q <= tr.long; q += 6) { const a = tr.a(q), e = Math.hypot(a[0] - p[0], a[1] - p[1], a[2] - p[2]); if (e < m) { m = e; b = q; } } const x = tr.a(Math.max(0, b - 12)), y = tr.a(Math.min(tr.long, b + 12)), dir = new T.Vector3(y[0] - x[0], y[1] - x[1], y[2] - x[2]).normalize(), o = creerAnneau(R); o.position.set(...p); o.lookAt(V(p).add(dir)); this.scene.add(o); return { p: V(p), dir, o, R, s: b, k }; });
      const a = this.anneaux[0], dp = a.p.clone().addScaledVector(a.dir, -s.croisiere * 3.25); dp.y = Math.max(dp.y, 40); v.reset(dp.toArray(), a.p.clone().sub(dp).toArray()); this.mode.suiv = 0; this.mode.compte = 3; this.mode.paliers = ALLURES.map((q) => tr.long / q); this.fantome = creerAvion(this.idAvion, LIVREES[0], true); this.fantome.visible = false; this.scene.add(this.fantome); this.majAnneaux();
    }
    if (type === 'atterrissage') { const a = d.aeroport, P = this.plan.aeroport.P, D = 3900, [x, z] = P(-a.long / 2 - D, 0), dir = [Math.cos(a.dir), -0.05, Math.sin(a.dir)]; v.reset([x, 225, z], dir, s.croisiere * 0.7); this.mode.compte = 2; this.portes = []; for (let k = 0; k < 7; k++) { const q = 400 + k * 500, [X, Z] = P(-a.long / 2 - q, 0), o = creerPorte(30 - k * 0 + s.demi * 0.4, 15 + s.demi * 0.3); o.position.set(X, 8 + s.garde + (q + 300) * 0.0505, Z); o.rotation.y = Math.PI / 2 - a.dir; this.scene.add(o); this.portes.push(o); } this.mode.vent = (Math.random() < 0.5 ? -1 : 1) * (this.m.orage ? 5 : 2.5); }
    this.cam.caler(v); if (this.cam.vue === 'cinema') this.cam.angle = Math.atan2(-v.fwd.z, -v.fwd.x) + 1.2; this.ui.ecran('vol', this.mode); this.guider(type);
  }
  guider(type) { const u = this.ui, tac = u.tactile; if (type === 'libre' && !partie.vus.libre) { partie.vus.libre = 1; garder(); [[tac ? 'Glisse ton pouce à gauche pour piloter' : 'Pilote avec les flèches ou en glissant la souris', 800], [tac ? 'Maintiens Turbo pour accélérer' : 'Espace : turbo. A et E : tonneau. C : caméra', 6500], ['Frôle les immeubles : ça rapporte des pièces et du turbo', 12500], ['12 étoiles sont cachées dans la ville. À toi de jouer !', 18500]].forEach(([m, t]) => u.plusTard(() => u.info(m, 5200), t)); } if (type === 'atterrissage') u.plusTard(() => u.info('Suis les portes vertes et pose-toi en douceur', 5000), 600); if (type === 'course' && !partie.vus.course) { partie.vus.course = 1; garder(); u.plusTard(() => u.info('Le jet doré vole au rythme de la médaille d’or', 5000), 3600); } }
  majAnneaux() { const n = this.mode.suiv; for (const a of this.anneaux) { const e = a.k - n, u = a.o.userData; a.o.visible = e >= 0 && e < 5; u.k.value = e === 0 ? 1.25 : 0.42 - e * 0.07; const der = a.k === this.anneaux.length - 1; if (der) u.col.value.set(1, 0.62, 0.12); else if (e === 0) u.col.value.set(0.1, 1, 0.82); else u.col.value.set(0.35, 0.6, 1); } }
  changerVue() { const i = VUES.findIndex((q) => q.id === this.vue); this.vue = VUES[(i + 1) % VUES.length].id; if (this.etat === 'vol') { this.cam.vue = this.vue; this.cam.caler(this.vol); if (this.vue === 'cinema') this.cam.angle = Math.atan2(-this.vol.fwd.z, -this.vol.fwd.x) + 1; this.ui.info('Caméra : ' + VUES.find((q) => q.id === this.vue).nom, 1200); } }
  tonneau(d) { if (this.etat === 'vol' && !this.mode.compte && this.vol.tonneau(d)) { son('tonneau'); this.ajouter(120, 'Tonneau'); } }
  pause() { if (this.etat !== 'vol') return; this.etat = 'pause'; this.ui.ecran('pause', this.mode); }
  reprendre() { this.etat = 'vol'; this.cam.vue = this.vue; this.ui.ecran('vol', this.mode); }
  photo() { this.etat = 'photo'; this.cam.vue = 'photo'; this.ui.ecran('photo'); }

  // --- Frôlements : plus on passe près, plus ça monte ; on encaisse en s'éloignant
  ajouter(pts, nom) { const c = (this.combo ||= { pts: 0, n: 0, t: 0, min: 45, nom }); c.pts += pts; c.t = 1.5; c.nom = nom; if (nom !== 'Frôlement') c.n++; }
  frolements(dt) {
    const v = this.vol, d = v.proche, S = 24, bonus = this.spec.bonus || 1; if (d < S && !v.sol && v.v > 55) { const c = (this.combo ||= { pts: 0, n: 0, t: 0, min: 45, nom: 'Frôlement' }); if (!this.pres) { c.n++; son('frole', 1 - d / S); } this.pres = 0.3; c.min = Math.min(c.min, d); c.pts += Math.pow(1 - d / S, 1.3) * 420 * dt * bonus * clamp(v.v / 110, 0.6, 1.8); c.t = 1.5; c.nom = 'Frôlement'; v.turbo = Math.min(1, v.turbo + dt * 0.3 * (1 - d / S)); } else this.pres = Math.max(0, (this.pres || 0) - dt) || 0;
    if (!v.sol && v.alt < 16 && v.v > 55 && !this.col.piste(v.p.x, v.p.z, 60)) { const c = (this.combo ||= { pts: 0, n: 1, t: 0, min: 45, nom: 'Rase-mottes' }); c.pts += 75 * dt * bonus; c.t = Math.max(c.t, 0.8); if (d >= S) c.nom = 'Rase-mottes'; v.turbo = Math.min(1, v.turbo + dt * 0.05); }
    const c = this.combo; if (c && (c.t -= dt) <= 0) { this.combo = null; const mult = Math.min(8, Math.max(1, c.n)), tot = Math.round((c.pts * mult) / 10) * 10; if (tot >= 30) { this.mode.score += tot; this.gagner(tot / GAINS.points); this.ui.gain(c.nom, tot, mult, c.min); son('banque'); } }
  }
  choc(p) {
    const v = this.vol; son('choc'); this.et.jet(this.t, p || v.p, 130, [1, 0.45, 0.12], 60, 5, 1.6, v.vel.clone().multiplyScalar(0.12)); this.et.jet(this.t, p || v.p, 60, [1, 0.85, 0.5], 28, 11, 0.9); this.et.jet(this.t, v.p, 40, [0.4, 0.45, 0.6], 18, 14, 2.2); this.av.visible = false; this.cam.choc = 1.4; this.m.post.u.choc.value = 0.9; this.combo = null; this.etat = 'choc'; this.tChoc = 0; this.temps = 0.35; this.ui.vibrer(120); this.ui.combo(null);
  }
  revenir() {
    const v = this.vol, m = this.mode; this.av.visible = true; this.temps = 1; this.etat = 'vol'; for (const q of this.tr) q.vider(); this.m.post.u.noir.value = 0;
    if (m.type === 'atterrissage') { v.reset([v.p.x, 320, v.p.z], [v.fwd.x, 0, v.fwd.z]); this.finir({ rate: true }); return; }
    if (m.type === 'course' && m.suiv > 0) { if (this.dernier === m.suiv && this.t - this.tDernier < 4 && m.suiv < this.anneaux.length - 1) { m.suiv++; m.rates++; m.t += 3; this.majAnneaux(); } this.dernier = m.suiv; this.tDernier = this.t; const a = this.anneaux[m.suiv - 1]; v.reset(a.p.toArray(), a.dir.toArray()); } else { let h = null; for (let i = this.hist.length - 1; i >= 0; i--) if (this.hist[i].d > 40 && this.t - this.hist[i].t > 2.5) { h = this.hist[i]; break; } if (h) v.reset([h.p.x, Math.max(h.p.y + 25, this.col.surface(h.p.x, h.p.z) + 60), h.p.z], [h.f.x, 0.02, h.f.z]); else if (m.type === 'course') { const a = this.anneaux[0], q = a.p.clone().addScaledVector(a.dir, -200); v.reset(q.toArray(), a.dir.toArray()); } else v.reset(this.def.depart.p, this.def.depart.cap); }
    this.hist.length = 0; this.cam.caler(v); this.ui.info('On repart !', 1200);
  }

  finir(r = {}) {
    const m = this.mode, d = this.def; let med = 0, cle, res = {};
    if (m.type === 'course') { const c = d.courses[m.i]; cle = d.id + ':c' + m.i; med = m.t <= m.paliers[0] ? 3 : m.t <= m.paliers[1] ? 2 : m.t <= m.paliers[2] ? 1 : 0; const av = partie.records[cle]; res = { titre: c.nom, valeur: duree(m.t), detail: m.rates ? `${m.rates} anneau${m.rates > 1 ? 'x' : ''} raté${m.rates > 1 ? 's' : ''} (+3 s chacun)` : 'Aucun anneau raté', record: !av || m.t < av }; if (res.record) partie.records[cle] = m.t; this.gagner(40); res.prochain = med < 3 ? `Médaille ${['de bronze', 'd’argent', 'd’or'][med]} : ${duree(m.paliers[2 - med])}` : ''; res.suite = m.i + 1 < d.courses.length ? ['course', m.i + 1] : null; }
    if (m.type === 'frolement') { cle = d.id + ':f'; const P = FROLEMENT.paliers; med = m.score >= P[2] ? 3 : m.score >= P[1] ? 2 : m.score >= P[0] ? 1 : 0; const av = partie.records[cle] || 0; res = { titre: 'Rase-façades', valeur: m.score.toLocaleString('fr-FR') + ' pts', detail: 'en 90 secondes', record: m.score > av }; if (res.record) partie.records[cle] = m.score; res.prochain = med < 3 ? `Médaille ${['de bronze', 'd’argent', 'd’or'][med]} : ${P[med].toLocaleString('fr-FR')} pts` : ''; }
    if (m.type === 'atterrissage') { cle = d.id + ':a'; if (r.rate) res = { titre: d.approche.nom, valeur: 'Raté', detail: r.motif || 'L’avion n’est pas arrivé entier', record: false }; else { const n = m.note; med = n >= 85 ? 3 : n >= 65 ? 2 : n >= 40 ? 1 : 0; const av = partie.records[cle] || 0; res = { titre: d.approche.nom, valeur: n + ' / 100', detail: m.bilan, record: n > av }; if (res.record) partie.records[cle] = n; res.prochain = med < 3 ? `Médaille ${['de bronze', 'd’argent', 'd’or'][med]} : ${[40, 65, 85][med]} / 100` : ''; } }
    const av = partie.medailles[cle] || 0; if (med > av) { let g = 0; for (let i = av + 1; i <= med; i++) g += GAINS.medaille[i]; this.gagner(g); partie.medailles[cle] = med; res.nouvelle = true; } if (med) son('medaille'); garder(); this.etat = 'resultat'; this.cam.vue = 'cinema'; this.cam.angle = Math.atan2(-this.vol.fwd.z, -this.vol.fwd.x) + 0.8; this.pilote = { ...NEUTRE }; this.ui.combo(null); this.ui.ecran('resultat', { ...res, med, gain: this.gainVol, mode: m });
  }

  // --- À chaque image
  image(dt, cmd) {
    this.temps = vers(this.temps, this.etat === 'choc' ? 0.35 : 1, 3, dt); const d = Math.min(dt, 0.05) * (this.etat === 'choc' ? this.temps : 1); const v = this.vol, e = this.etat; if (e !== 'photo' && e !== 'pause') this.t += d;
    if (e === 'accueil' || e === 'hangar') { this.sBalade = (this.sBalade + d * (e === 'hangar' ? 60 : 88)) % this.balade.long; const f = surCourbe(this.balade, this.sBalade, v.p, v.q); if (f) v.fwd.copy(f); v.v = 100; v.proche = 45; v.sol = null; v.actif = false; }
    else if (e === 'vol') this.jouer(d, cmd);
    else if (e === 'resultat') { if (v.sol) v.pas(d, { ...NEUTRE, frein: true }); else { const n = Math.max(1, Math.ceil(d / 0.016)); for (let i = 0; i < n; i++) { v.pas(d / n, { ...NEUTRE, y: v.p.y < 260 ? 0.35 : 0, x: 0.12 }); } v.sol = v.sol || null; if (v.proche < 1) v.p.y += 2; } }
    else if (e === 'choc') { this.tChoc += Math.min(dt, 0.05); v.p.addScaledVector(v.vel, d * 0.05); this.m.post.u.noir.value = clamp((this.tChoc - 1.1) * 3); if (this.tChoc > 1.5) this.revenir(); }
    this.boost = vers(this.boost, v.actif && e === 'vol' ? 1 : 0, 5, d);
    // affichage de l'avion
    const s = this.spec; this.av.position.copy(v.p); this.av.quaternion.copy(v.q); const pr = this.plan.aeroport, dp = pr ? Math.hypot(v.p.x - pr.x, v.p.z - pr.z) : 9e9; this.bas = vers(this.bas || 0, v.sol === 'piste' || (e === 'vol' && v.alt < 260 && dp < 5600 && v.v < s.croisiere * 0.82) ? 1 : 0, 2.2, d); this.av.userData.maj(this.t, { gaz: clamp(v.v / s.croisiere - 0.3), boost: this.boost, bas: this.bas }); this.av.userData.u.studio.value = vers(this.av.userData.u.studio.value, e === 'hangar' ? 1 : e === 'photo' ? 0.4 : 0.12, 4, dt); if (e === 'vol' || e === 'pause' || e === 'photo' || e === 'resultat' || e === 'hangar' || e === 'accueil') this.av.visible = !(this.cam.vue === 'nez' && e === 'vol');
    if (e !== 'pause' && e !== 'photo') { const f = clamp(Math.abs(v.sx || 0) * 0.55 + Math.abs(v.sy || 0) * 0.35 + this.boost * 0.9 + (e === 'accueil' || e === 'hangar' ? 0.22 : 0.05)) * (v.sol || e === 'choc' ? 0 : 1), a = new T.Vector3(); this.av.userData.bouts.forEach((b, i) => { a.set(...b).applyQuaternion(v.q).add(v.p); this.tr[i].maj(a, f, d, this.m.cam.position); }); }
    this.cam.maj(v, s, e === 'photo' || e === 'pause' ? 0 : dt, this.boost); for (const q of this.etoiles) { const D = q.p.distanceTo(v.p); q.o.visible = D < 2600; q.o.rotation.y = this.t * 1.6; }
    const u = this.m.post.u, vit = clamp((v.v - s.croisiere * 1.12) / 80) * 0.9 + this.boost * 0.35; u.vit.value = vers(u.vit.value, e === 'vol' && this.cam.vue !== 'cinema' ? vit : 0, 5, dt); u.choc.value = Math.max(0, u.choc.value - dt * 2.4); u.flou.value = vers(u.flou.value, 0, 6, dt); this.m.pluie.material.uniforms.uVit.value.copy(v.vel).multiplyScalar(e === 'vol' ? 1 : 0.2);
    moteurMaj({ v: v.v, turbo: this.boost, proche: v.proche, helice: !!this.av.userData.helices, muet: e === 'pause' || e === 'photo' || e === 'choc' || (e === 'accueil' && !this.ui.lance) }); this.ui.hud(this, dt);
  }
  jouer(dt, cmd) {
    const m = this.mode, v = this.vol, d = this.def; let c = cmd;
    if (m.compte > 0) { const a = Math.ceil(m.compte); m.compte -= dt; const b = Math.ceil(m.compte); if (m.type !== 'atterrissage') { if (m.vu !== a) { m.vu = a; this.ui.gros(String(a)); son('bip'); } if (b <= 0) { this.ui.gros('Go !'); son('bip', 1); } } if (m.compte <= 0) m.compte = 0; c = m.type === 'atterrissage' ? { ...cmd } : { ...NEUTRE, turbo: false }; } else m.t += dt;
    if (m.type === 'atterrissage') c = { ...c, vitesse: this.spec.croisiere * (v.sol ? 0.7 : 0.7) };
    const n = Math.max(1, Math.ceil(dt / 0.0125)); const avant = v.p.clone(); let ev = null; for (let i = 0; i < n && !ev; i++) ev = v.pas(dt / n, c, m.vent && !v.sol ? m.vent * (0.6 + 0.4 * Math.sin(this.t * 0.9)) : 0); if (v.actif && !this.etaitActif) son('turbo'); this.etaitActif = v.actif;
    if (ev?.type === 'choc') { this.choc(ev.p); return; }
    if (ev?.type === 'pose') { son(ev.ou === 'eau' ? 'eau' : 'pose'); this.cam.choc = Math.min(0.7, 0.12 + ev.vz * 0.07); const vz = ev.vz * 60 | 0; if (ev.ou === 'eau') this.et.jet(this.t, v.p, 50, [0.5, 0.6, 0.75], 16, 3, 1.2, v.vel.clone().multiplyScalar(0.4)); if (m.type === 'atterrissage' && !m.note) { const L = this.def.aeroport.long / 2, axe = Math.abs(ev.piste?.v ?? 99), dist = Math.abs((ev.piste?.u ?? 0) + L - 320), n1 = clamp(1 - (ev.vz - 1) / 5) * 50, n2 = clamp(1 - (axe - 1.5) / 22) * 25, n3 = clamp(1 - (dist - 60) / 900) * 25; m.note = Math.max(1, Math.round(n1 + n2 + n3)); m.bilan = `${ev.vz < 1.6 ? 'Toucher tout doux' : ev.vz < 3 ? 'Bon contact' : ev.vz < 5 ? 'Un peu ferme' : 'Aïe, les passagers !'}, à ${Math.round(axe)} m de l’axe`; m.fini = 2.6; } else if (m.type === 'libre') { const dx = ev.vz < 2 ? 'Atterrissage en douceur' : 'Posé !'; this.ui.info(dx + ' Turbo puis monte pour redécoller', 4500); if (!m.pose || this.t - m.pose > 40) { this.gagner(ev.vz < 2 ? 60 : 30); m.pose = this.t; } } }
    if (ev?.type === 'decolle') this.ui.info('Décollage !', 1200);
    if (m.fini && (m.fini -= dt) <= 0) { this.finir(); return; }
    if (m.type === 'atterrissage' && !m.note) { const p = this.plan.aeroport, cs = Math.cos(p.dir), sn = Math.sin(p.dir), u = (v.p.x - p.x) * cs + (v.p.z - p.z) * sn; if (u > p.long / 2 + 300) { this.finir({ rate: true, motif: 'La piste est déjà derrière toi' }); return; } for (const o of this.portes) if (o.visible && (v.p.x - o.position.x) * cs + (v.p.z - o.position.z) * sn > 0) { o.visible = false; if (Math.hypot(v.p.x - o.position.x, v.p.y - o.position.y, v.p.z - o.position.z) < 45) { son('anneau', this.portes.indexOf(o)); } } }
    this.frolements(dt); if (!this.hist.length || this.t - this.hist[this.hist.length - 1].t > 0.4) { this.hist.push({ p: v.p.clone(), f: v.fwd.clone(), d: v.proche, t: this.t }); if (this.hist.length > 40) this.hist.shift(); }
    if (v.sol === 'eau' && v.v > 12) this.et.jet(this.t, v.p, 2, [0.35, 0.42, 0.5], 7, 2.2, 0.8, v.vel.clone().multiplyScalar(0.3)); else if (!v.sol && v.alt < 14 && this.col.surface(v.p.x, v.p.z) === 0) this.et.jet(this.t, new T.Vector3(v.p.x - v.fwd.x * 8, 1, v.p.z - v.fwd.z * 8), 2, [0.3, 0.36, 0.44], 10, 2.6, 0.9, v.vel.clone().multiplyScalar(0.25));
    for (const e of this.etoiles) if (e.p.distanceTo(v.p) < 20 + this.spec.demi) { this.m.scene.remove(e.o); this.etoiles.splice(this.etoiles.indexOf(e), 1); (partie.etoiles[d.id] ||= []).push(e.i); this.gagner(GAINS.etoile); garder(); son('etoile'); this.et.jet(this.t, e.p, 90, [1, 0.65, 0.15], 50, 5, 1.6, v.vel.clone().multiplyScalar(0.5)); v.turbo = 1; this.ui.info(`Étoile ${this.nbEtoiles} sur ${d.etoiles.length}. +${GAINS.etoile} pièces`, 3000); break; }
    if (m.type === 'course' && !m.compte) {
      const a = this.anneaux[m.suiv], x = avant.sub(a.p).dot(a.dir), y = v.p.clone().sub(a.p).dot(a.dir); if (x <= 0 && y > 0 || y > a.R * 2.2) { const r = v.p.clone().sub(a.p); r.addScaledVector(a.dir, -y); const L = r.length(); if (L < a.R + this.spec.demi * 0.35 || L < 220 || y > a.R * 2.2) { const ok = L < a.R + this.spec.demi * 0.35 && y < a.R * 2.2; if (ok) { son('anneau', m.suiv); this.gagner(GAINS.anneau); this.et.jet(this.t, a.p, 60, [0.2, 1, 0.85], 42, 4, 0.9, v.vel.clone().multiplyScalar(0.55)); v.turbo = Math.min(1, v.turbo + 0.13); } else { m.rates++; m.t += 3; son('rate'); this.ui.info('Raté ! +3 secondes', 1600); } m.suiv++; if (m.suiv >= this.anneaux.length) { this.finir(); return; } this.majAnneaux(); } }
      const f = this.fantome, tr = d.courses[m.i].trace, s0 = this.anneaux[0].s; if (f) { const s = s0 + (tr.long - s0) * clamp(m.t / m.paliers[0]); surCourbe(tr, Math.min(tr.long - 20, s), f.position, f.quaternion); f.visible = f.position.distanceTo(v.p) > this.spec.demi * 2.2 && s < tr.long - 30 && f.position.distanceTo(this.m.cam.position) > this.spec.recul * 0.8; }
    }
    if (m.type === 'frolement' && !m.compte) { m.reste -= dt; if (m.reste <= 0 && !this.combo) { this.finir(); return; } }
  }
  // Où aller ? (flèche à l'écran et mini-carte)
  get but() { const m = this.mode; if (!m || this.etat !== 'vol') return null; if (m.type === 'course') return this.anneaux[m.suiv]?.p; if (m.type === 'atterrissage' && !this.vol.sol) { const p = this.portes.find((o) => o.visible); return p ? p.position : null; } return null; }
}
