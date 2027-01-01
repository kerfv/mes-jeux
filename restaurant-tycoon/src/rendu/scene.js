// Met tout en scène : lumière, caméra, restaurant, commandes en cours, effets.
import * as THREE from 'three';
import { GSAISON, gCadeau, gDrapeau, gMat, saisonDuJour } from './saison.js';
import { CONFIG as C, TOUS_PLATS } from '../config.js';
import { niveauAmitie } from '../economie.js';
import { geo, matiere, uniformes, alea } from './geo.js';
import * as B from './batiments.js';
import { gPlat, gAssiette, gMorceaux } from './plats3d.js';
import { Foule, Chat, lookClient, lookEmploye, lookHabitue } from './persos.js';
import { Effets } from './effets.js';
import { Ville, PAYS } from './ville.js';
import { Photographe, Atlas } from './icones.js';

const PI = Math.PI, V3 = THREE.Vector3, c1 = new THREE.Color(), c2 = new THREE.Color();
const rebond = (t) => t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(2, -9 * t) * Math.cos(t * PI * 4.2);
const borne = (v, a, b) => Math.min(b, Math.max(a, v));
// heure, haut du ciel, horizon, soleil, force soleil, ciel hémi, sol hémi, force hémi, nuit
const CIEL = [
  [0, '#0c1540', '#30356e', '#93a8ff', 0.75, '#5a6ac0', '#4a3a5a', 1.0, 1], [5, '#141d52', '#4a4680', '#93a8ff', 0.75, '#5a6ac0', '#4a3a5a', 1.0, 1], [6.6, '#5f7fd0', '#ffb890', '#ffb888', 1.9, '#ffd8c8', '#a88a78', 1.05, 0.4],
  [8.5, null, null, '#ffe9c8', 2.9, '#dcefff', '#c9a884', 1.25, 0], [13, null, null, '#fff4df', 3.2, '#e2f2ff', '#cfae8a', 1.3, 0], [17, null, '#ffe4b8', '#ffdca6', 3, '#ffe9d0', '#c99a78', 1.2, 0],
  [18.9, '#6a62b8', '#ff9e6c', '#ff9f5e', 2.1, '#ffc0a0', '#8a6a78', 1.05, 0.45], [20.3, '#1f2766', '#7a5296', '#a89aef', 0.9, '#7a74c8', '#5a4460', 1.0, 0.9], [24, '#0c1540', '#30356e', '#93a8ff', 0.75, '#5a6ac0', '#4a3a5a', 1.0, 1],
];
export const QUALITES = { basse: { px: 1, ombre: 0, dens: 0.45, leger: 1, lum: 1 }, moyenne: { px: 1.5, ombre: 1024, dens: 0.8, leger: 0, lum: 2 }, haute: { px: 2, ombre: 2048, dens: 1, leger: 0, lum: 3 } };

class Lot { // mobilier instancié avec apparition en rebond
  constructor(s, g, mat, max, ombre = true) { this.m = new THREE.InstancedMesh(g, mat, max); this.m.frustumCulled = false; this.m.castShadow = ombre; this.m.receiveShadow = true; this.m.count = 0; this.s = s; s.add(this.m); this.l = []; this.o = new THREE.Object3D(); }
  geometrie(g) { this.m.geometry.dispose(); this.m.geometry = g; }
  mettre(l, retard) { this.l = l.map((p, i) => ({ ...p, t: retard === undefined ? 9 : -retard - i * 0.09 })); this.maj(0, true); }
  ajouter(p) { this.l.push({ ...p, t: 0 }); }
  secouer() { this.l.forEach((p, i) => { p.k = -i * 0.05; }); }
  maj(dt, force) {
    let ch = force; const o = this.o;
    this.l.forEach((p, i) => { if (p.t < 1.2 || p.k !== undefined || force) { p.t += dt; let s = rebond(p.t / 0.75), y = p.y || 0, e = 1; if (p.t < 0.3) y += (0.3 - Math.max(0, p.t)) * 3; if (p.k !== undefined) { p.k += dt; const u = borne(p.k / 0.5, 0, 1); e = 1 + Math.sin(u * PI * 3) * (1 - u) * 0.22; if (u >= 1) delete p.k; } o.position.set(p.x, y, p.z); o.rotation.set(0, p.ry || 0, 0); o.scale.set(s * (2 - e), s * e, s * (2 - e)); if (s <= 0) o.scale.setScalar(0.0001); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); ch = true; } });
    this.m.count = this.l.length; if (ch) this.m.instanceMatrix.needsUpdate = true;
  }
  vider() { this.s.remove(this.m); this.m.geometry.dispose(); this.m.dispose(); }
}

export class Rendu {
  constructor(toile, jeu) {
    this.jeu = jeu; this.toile = toile; const r = this.r = new THREE.WebGLRenderer({ canvas: toile, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1; r.setClearColor('#bfe0f5');
    this.s = new THREE.Scene(); this.s.fog = new THREE.Fog('#cfeaff', 60, 150); this.cam = new THREE.PerspectiveCamera(27, 1, 1, 400); this.mat = matiere(); this.t = 0;
    const pm = new THREE.PMREMGenerator(r), es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(20, 16, 10), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }', fragmentShader: 'varying vec3 v; void main(){ vec3 d=normalize(v); vec3 c=mix(vec3(0.62,0.42,0.3),vec3(0.75,0.88,1.0),smoothstep(-0.3,0.4,d.y)); c+=vec3(3.4,2.9,2.2)*smoothstep(0.86,0.93,dot(d,normalize(vec3(0.6,0.7,0.5)))); c+=vec3(1.4,1.2,1.0)*smoothstep(0.88,0.95,dot(d,normalize(vec3(-0.8,0.35,0.4)))); gl_FragColor=vec4(c,1.0); }' })));
    this.env = pm.fromScene(es, 0.03).texture; this.s.environment = this.env; this.s.environmentIntensity = 0.4;
    this.soleil = new THREE.DirectionalLight('#fff', 3); this.soleil.castShadow = true; this.soleil.shadow.bias = -0.0005; this.soleil.shadow.normalBias = 0.035; this.soleil.shadow.radius = 3.5; this.s.add(this.soleil, this.soleil.target);
    this.hemi = new THREE.HemisphereLight('#fff', '#ccc', 1); this.s.add(this.hemi); this.lampes = [0, 1, 2].map(() => { const l = new THREE.PointLight('#ffb766', 0, 15, 1.4); this.s.add(l); return l; });
    this.photo = new Photographe(r, this.mat, this.env); this.atlas = new Atlas(this.photo); this.ville = new Ville(this.s, this.mat); this.foule = new Foule(this.s, this.mat); this.chat = new Chat(this.s, this.mat); this.fx = new Effets(this.s, this.mat, this.atlas.t);
    this.assiettes = new THREE.InstancedMesh(gAssiette(), this.mat, 60); this.morceaux = new THREE.InstancedMesh(gMorceaux(), this.mat, 60); this.morceaux.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(180).fill(1), 3); for (const m of [this.assiettes, this.morceaux]) { m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.count = 0; this.s.add(m); }
    this.plats = {}; this.o = new THREE.Object3D(); this.resto = new THREE.Group(); this.s.add(this.resto); this.pieces = []; this.decos = []; this.lots = {}; this.sc = new THREE.InstancedMesh(B.gScooter(), this.mat, 6); this.sc.frustumCulled = false; this.sc.castShadow = true; this.sc.count = 0; this.s.add(this.sc);
    this.camion = new THREE.Mesh(B.gCamion(), this.mat); this.camion.castShadow = true; this.camion.visible = false; this.s.add(this.camion); this.camionX = 40;
    this.vue = { az: 0.55, pi: 0.66, zoom: 1, x: 0, z: 0 }; this.v = { az: 0.95, pi: 0.5, d: 60, x: 0, y: 1, z: 0 }; this.marges = { h: 0, b: 0, g: 0, d: 0 }; this.touches = new Map(); this.secousse = 0; this.taille();
    this.saison = saisonDuJour(); this.qualite('haute'); this.commandes(); this.construire(false);
  }
  icone(id) { return this.photo.url(id); }
  qualite(nom) {
    const q = this.q = QUALITES[nom] || QUALITES.moyenne; this.nomQ = nom; this.r.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.px)); this.soleil.castShadow = !!q.ombre; if (q.ombre) { this.soleil.shadow.mapSize.set(q.ombre, q.ombre); this.soleil.shadow.map?.dispose(); this.soleil.shadow.map = null; }
    this.fx.densite = q.dens; this.lampes.forEach((l, i) => { l.visible = i < q.lum; }); this.s.traverse((m) => { if (m.material) m.material.needsUpdate = true; }); this.taille();
  }
  taille() { const w = this.toile.clientWidth || innerWidth, h = this.toile.clientHeight || innerHeight; if (w === this.w && h === this.h && this._px === this.r.getPixelRatio()) return; this.w = w; this.h = h; this._px = this.r.getPixelRatio(); this.r.setSize(w, h, false); }

  // ------------------------------------------------------------------ construction
  construire(anime) {
    const j = this.jeu, P = this.P = j.P, e = j.s.etape, pays = C.pays[j.s.pays].id; this.e = e;
    if (this.pays !== pays) { this.ville.construire(pays, P); this.pays = pays; } else this.ville.placer(P);
    this.resto.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); if (m.material !== this.mat) { m.material.map?.dispose(); m.material.dispose(); } } }); this.resto.clear(); this.pieces = []; this.decos = []; for (const k in this.lots) this.lots[k].vider(); this.enseignes = [];
    const met = (g, delai, genre = 'monte') => { const m = g.isObject3D ? g : new THREE.Mesh(g, this.mat); m.castShadow = true; m.receiveShadow = true; this.resto.add(m); this.pieces.push({ m, t: anime ? -delai * 1.6 - 0.25 : 9, genre }); return m; };
    met(B.sol(P, e), 0, 'sol'); for (const p of B.murs(P, e)) met(p.g, 0.35 + p.delai); for (const p of B.cuisine(P, e)) met(p.g, 0.45 + p.delai);
    const S = B.STYLES[e - 1], lw = Math.min(P.W * 0.62, 6.5), ens = B.panneau(S.nom, lw, lw * 0.2, { fond: ['#fff1d8', '#2b2630', '#3f7a3a', '#2b1c18', '#143629', '#26376e'][e - 1], bord: S.accent, couleur: ['#e5432d', '#ff7aa8', '#fff6e6', '#ffd98a', '#f0c25a', '#ffd76b'][e - 1], neon: e === 2, lum: 0.3, nuit: 0.9 });
    const cx = e === 1 ? (P.frigos[0].x - 1 + P.W / 2) / 2 : 0, hy = e === 1 ? 2.75 : S.h; ens.scale.setScalar(e === 1 ? 0.72 : 1); const G = new THREE.Group(); ens.position.set(cx, hy + lw * 0.13, P.zb + 0.22); G.add(ens); this.enseignes.push(ens);
    const em = new THREE.Mesh(B.gEmbleme(e), this.mat); em.castShadow = true; em.position.set(cx, hy + lw * (e === 1 ? 0.22 : 0.27), P.zb + 0.05); em.scale.setScalar(e === 1 ? 0.95 : 1.15); if (e === 3) { em.rotation.x = PI / 2.6; em.position.y += 0.75; } this.embleme = em; G.add(em); met(G, 1.5); this.coinDeRue(met);
    const L = this.lots = { four: new Lot(this.s, B.gFour(e, this.grade('four')), this.mat, 6), plan: new Lot(this.s, B.gPlan(e, this.grade('plan')), this.mat, 6), table: new Lot(this.s, B.gTable(e, this.grade('table')), this.mat, 16), chaise: new Lot(this.s, B.gChaise(e), this.mat, 32) };
    const o = j.s.objets, d = anime ? 1.9 : undefined; L.four.mettre(P.fours.slice(0, o.four.n), d); L.plan.mettre(P.plans.slice(0, o.plan.n), anime ? 2.1 : undefined); L.table.mettre(P.tables.slice(0, o.table.n), anime ? 2.3 : undefined); L.chaise.mettre(P.places.slice(0, o.table.n * 2).map((p) => ({ x: p.x, z: p.z, ry: p.dir })), anime ? 2.45 : undefined);
    for (let i = 5 * (e - 1); i < o.deco.n; i++) this.decorer(i, anime ? 2.6 + i * 0.05 : undefined); this.portraits(); this.cadres = o.deco.n;
    if (anime) { this.chantier = 3.4; this.fx.poussiere(0, 0.4, 0, 60, P.W, '#f0e4d0'); this.secousse = 0.5; this.orbite = 5; } this.placerSoleil(true); this.sol = P;
  }
  habiller(l, id, part) { // chapeaux de saison, seulement pour ceux qui n'ont rien sur la tête
    const c = { noel: 'bonnet', halloween: 'sorcier' }[this.saison]; if (!c || ((id * 0.618) % 1) > part) return l;
    for (const k of ['toque', 'casquette', 'chapeau', 'casque', 'beret', 'sombrero', 'kasa', 'antennes', 'couronne']) if (l.acc[k]) return l; return { ...l, acc: { ...l.acc, [c]: '#ffffff' } };
  }
  coinDeRue(met) { // décor de saison, cadeau du jour et drapeau du pays
    const P = this.P, X = P.W / 2; this.lieuCadeau = { x: X + 1.15, z: P.zf + 1.05 }; if (this.saison) { const m = met(geo(GSAISON[this.saison], 0.1), 2.7, 'pop'); m.position.set(X + 2.6, -0.05, P.zf + 0.72); }
    this.drapeau = null; if (this.pays !== 'ville') { const G = new THREE.Group(), d = new THREE.Mesh(geo(gDrapeau(this.pays)), this.mat); d.castShadow = true; d.position.set(0.05, 3.25, 0); G.add(new THREE.Mesh(geo(gMat), this.mat), d); this.drapeau = d; met(G, 2.4, 'pop').position.set(X + (this.e === 6 ? 4.4 : 0.55), 0, this.e === 6 ? P.zf + 0.6 : P.zb + 0.2); }
    const c = this.cadeau = met(geo(gCadeau, 0.1), 3, 'pop'); c.position.set(this.lieuCadeau.x, -0.05, this.lieuCadeau.z); c.visible = false;
  }
  grade(k) { return Math.min(6, Math.floor(this.jeu.s.objets[k].l / 5)); }
  decorer(i, retard) {
    const D = B.DECOS[i], P = this.P; if (Math.floor(i / 5) + 1 !== this.e) return; const m = new THREE.Mesh(geo((g) => D.f(g, P), 0.12), this.mat), p = D.p(P); m.castShadow = !(i === 0 || i === 15 || i === 20 || i === 25); m.receiveShadow = true;
    const G = new THREE.Group(); G.position.set(...p); G.rotation.y = D.ry || 0; G.add(m); if (D.texte) { const t = B.panneau(D.texte, 1.6, 0.52, { couleur: '#ff5c8a', neon: 1, lum: 1, nuit: 0.8 }); t.position.z = 0.05; G.add(t); this.enseignes.push(t); }
    if (D.poissons) { G.userData.poissons = [0, 1, 2, 3].map((k) => { const f = new THREE.Mesh(geo((g) => { const c = ['#ff7a2a', '#ffffff', '#ffc93f', '#ff5c5c'][k]; g.sph(0.14, c, 0, 0, 0, { sz: 1.9, sy: 0.7, lisse: true, n: 8 }); g.cone(0.11, 0.2, c, 0, -0.1, -0.33, { rx: PI / 2, n: 4 }); }), this.mat); G.add(f); return f; }); }
    this.resto.add(G); this.decos.push({ i, m: G, eau: D.eau, bassin: D.poissons }); this.pieces.push({ m: G, t: retard === undefined ? 9 : -retard, genre: 'pop' }); return G;
  }
  portraits() { // les habitués devenus amis ont leur photo au mur
    if (this.mur) { this.resto.remove(this.mur); this.mur.traverse((m) => m.geometry?.dispose()); this.pieces = this.pieces.filter((p) => p.m !== this.mur); } if (this.e === 1) return; const G = this.mur = new THREE.Group(), P = this.P, n = Math.max(1, Math.round((P.D + 0.1) / 3.1)), p = (P.D + 0.1) / n; let k = 0; const amis = C.habitues.filter((h) => niveauAmitie(this.jeu.s.coeurs[h.id] || 0) > 0);
    for (const h of amis) { const l = lookHabitue(h.id), m = new THREE.Mesh(B.gPortrait(l.peau, l.chev, l.haut, ['#a8dcd0', '#ffd98a', '#ffb3c8'][k % 3]), this.mat); const col = Math.floor(k / 2), z = -(P.D + 0.1) / 2 + (col + 1) * p; if (z > P.zf - 0.6) break; m.position.set(P.x0 + (this.e === 6 ? 0.36 : 0.16), k % 2 ? 1.25 : 2.1, Math.max(P.zB + 0.3, z)); m.rotation.y = PI / 2; G.add(m); k++; } this.resto.add(G);
  }
  // ------------------------------------------------------------------ réactions aux événements
  evenement(v) {
    const fx = this.fx, P = this.P, at = this.atlas;
    switch (v.type) {
      case 'vente': { const h = B.HAUT.table; fx.lancerPieces(v.x, h + 0.2, v.z, v.client.type === 'vip' ? 16 : 3 + Math.min(5, this.e)); fx.etincelles(v.x, h + 0.2, v.z, 6); break; }
      case 'livre': fx.lancerPieces(v.x, 1, v.z, 6); break;
      case 'content': fx.coeurs(v.x, 1.7, v.z, 2, at.icone('coeur', 1)); break;
      case 'mecontent': fx.coeurs(v.x, 1.7, v.z, 1, at.humeur('fache')); fx.poussiere(v.x, 1.6, v.z, 5, 0.3, '#8a7a8a'); break;
      case 'coupe': break;
      case 'flambee': fx.etincelles(v.x, 1.2, v.z, 40, '#ff9a3a', 3); for (let i = 0; i < 36; i++) fx.flamme(v.x, 1 + Math.random() * 0.8, v.z + 0.1, 2, 0.95, i % 3 ? '#ff7a1c' : '#ffd34a'); this.secousse = 0.18; break;
      case 'achat': this.achat(v); break;
      case 'plat': this.vueVite = v.plat; break; case 'cadeau': fx.confettis(v.x, 0.8, v.z, 50, 4.5); fx.lancerPieces(v.x, 0.8, v.z, 18); break;
      case 'etape': case 'voyage': this.construire(true); fx.confettis(0, 5, P.zf, 140, 7); break;
      case 'etoile': fx.etincelles(v.x, 2, v.z, 50, '#ffe07a', 4); fx.confettis(v.x, 2, v.z, 60); break;
      case 'coeur': fx.coeurs(v.x, 1.8, v.z, 3 + v.n * 2, at.icone('coeur', 1)); if (v.palier === 1) { this.portraits(); fx.confettis(P.x0 + 1, 2, 0, 40); } break;
      case 'chat': fx.coeurs(v.x, 0.8, v.z, 4, at.icone('coeur', 1)); if (v.montant) fx.lancerPieces(v.x, 0.6, v.z, 14); break;
      case 'geantePlat': { const m = new THREE.Mesh(gPlat(v.plat), this.mat); m.castShadow = true; this.s.add(m); fx.volPlat(m, new V3(v.x, 1.2, v.z), new V3(this.camion.position.x + 0.6, 1.6, this.camion.position.z - 0.7)); fx.lancerPieces(v.x, 1.3, v.z, 4); break; }
      case 'geanteFin': if (v.ok) { fx.confettis(this.camion.position.x, 2, this.camion.position.z, 90, 6); fx.lancerPieces(this.camion.position.x, 1.5, this.camion.position.z - 1, 26); } break;
      case 'secret': fx.confettis(0, 3, 0, 110, 6); break; case 'duelFin': case 'ligue': if (v.ok !== false) fx.confettis(0, 4, P.zf, 90, 6); break;
      case 'cheri': fx.coeurs(v.x, 1.7, v.z, 2, at.icone('coeur', 1)); break; case 'mission': fx.confettis(P.W / 4, 3, P.zf, 30, 4); break;
      case 'encourager': fx.etincelles(v.x, 1.8, v.z, 22, '#8affc0', 3); break; case 'scooter': fx.poussiere(v.x, 0.2, v.z, 4, 0.3, '#d8d0c8'); break;
    }
  }
  achat(v) {
    const L = this.lots, P = this.P, fx = this.fx, o = this.jeu.s.objets, k = v.quoi, pop = (p, h = 0.9) => { fx.poussiere(p.x, 0.15, p.z, 9, 0.7); fx.etincelles(p.x, h, p.z, 10); };
    if (v.unite) {
      if (k === 'four' || k === 'plan') { const p = P[k === 'four' ? 'fours' : 'plans'][v.i]; L[k].ajouter(p); pop(p); } else if (k === 'table') { const p = P.tables[v.i]; L.table.ajouter(p); P.places.slice(v.i * 2, v.i * 2 + 2).forEach((q) => L.chaise.ajouter({ x: q.x, z: q.z, ry: q.dir })); pop(p); }
      else if (k === 'deco') { const G = this.decorer(v.i, 0); if (G) { const c = new THREE.Box3().setFromObject(G).getCenter(new V3()); pop({ x: c.x, z: c.z }, Math.max(0.6, c.y)); fx.confettis(c.x, 1.5, c.z, 24, 4); } }
      else { const a = this.jeu.equipe.find((q) => q.role === k && q.i === v.i); if (a) { a.salut = 1.6; pop(a, 1.4); fx.confettis(a.x, 1.6, a.z, 24, 4); } }
    } else if (L[k]) { if (v.niveau % 5 === 0) L[k].geometrie({ four: B.gFour, plan: B.gPlan, table: B.gTable }[k](this.e, this.grade(k))); L[k].secouer(); L[k].l.forEach((p) => fx.etincelles(p.x, 1.1, p.z, v.niveau % 5 ? 4 : 12)); if (k === 'table') L.chaise.secouer(); }
    else if (k === 'deco') this.decos.forEach((d) => { this.pieces.push({ m: d.m, t: 0.2, genre: 'secoue' }); });
    else for (const a of this.jeu.equipe) if (a.role === k) { a.salut = 0.7; fx.etincelles(a.x, 1.7, a.z, 6, '#8affc0'); }
    if (k === 'plat') for (const p of P.passe.slice(0, 3)) fx.etincelles(p.x, 1.2, p.z, 5);
  }
  // ------------------------------------------------------------------ image par image
  ambiance(dt) {
    const h = this.jeu.s.heure; let i = 0; while (i < CIEL.length - 2 && CIEL[i + 1][0] <= h) i++; const a = CIEL[i], b = CIEL[i + 1], k = borne((h - a[0]) / (b[0] - a[0]), 0, 1), S = PAYS[this.pays].ciel, U = this.ville.uCiel, esp = this.pays === 'espace', m = this.jeu.s.meteo;
    const mix = (n, d, out) => out.copy(c1.set(a[n] || d)).lerp(c2.set(b[n] || d), k); mix(1, S[0], U.haut.value); mix(2, S[1], U.bas.value); const nuit = a[8] + (b[8] - a[8]) * k;
    if (esp) { U.haut.value.lerp(c1.set('#0a0826'), 0.8); U.bas.value.lerp(c1.set('#3a2f78'), 0.75); }
    const gris = m === 'pluie' ? 0.45 : m === 'neige' ? 0.3 : 0; this.gris = (this.gris || 0) + (gris - (this.gris || 0)) * Math.min(1, dt * 0.7); if (this.gris > 0.01 && !esp) { U.haut.value.lerp(c1.set('#8e9db0').multiplyScalar(1 - nuit * 0.75), this.gris); U.bas.value.lerp(c1.set('#c2ccd6').multiplyScalar(1 - nuit * 0.75), this.gris); }
    mix(3, '#fff', this.soleil.color); const chaud = m === 'canicule' ? 1.12 : 1; this.soleil.intensity = (a[4] + (b[4] - a[4]) * k) * (1 - this.gris * 0.5) * chaud; mix(5, '#fff', this.hemi.color); mix(6, '#fff', this.hemi.groundColor); this.hemi.intensity = (a[7] + (b[7] - a[7]) * k) * (0.62 + nuit * 0.38);
    U.nuit.value = esp ? 1 : nuit * (1 - this.gris); U.cs.value.copy(this.soleil.color).multiplyScalar(nuit > 0.8 ? 0.25 : 0.7 * (1 - this.gris)); uniformes.uNuit.value = nuit; this.nuit = nuit; uniformes.uContour.value.copy(U.bas.value).lerp(c1.set('#ffd9a8'), 0.35); this.s.fog.color.copy(U.bas.value); this.s.environmentIntensity = 0.3 - nuit * 0.08; this.r.toneMappingExposure = 0.8 + nuit * 0.2;
    this.lampes.forEach((l, q) => { l.intensity = nuit * [34, 40, 30][q] * (this.q.lum < 3 ? 1.25 : 1); }); for (const e of this.enseignes) e.material.emissiveIntensity = e.userData.base + e.userData.enseigne * nuit * (e.userData.enseigne > 0.85 ? 0.92 + Math.sin(this.t * 3) * 0.05 : 1); this.placerSoleil();
  }
  placerSoleil(fixe) {
    const h = this.jeu.s.heure, P = this.P, jour = h > 5.8 && h < 20.2, u = jour ? (h - 5.8) / 14.4 : 0.42, az = jour ? 0.12 + u * 1.25 : 0.7, el = jour ? 0.42 + Math.sin(u * PI) * 0.62 : 0.95, d = 40; const v = this.dirS = (this.dirS || new V3()).set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)); this.soleil.position.copy(v).multiplyScalar(d).add(this.soleil.target.position); this.ville.uCiel.soleil.value.set(-v.x * 0.9, v.y * 0.42, -v.z);
    if (fixe) { const c = this.soleil.shadow.camera, r = Math.max(P.W, P.D) * 0.5 + 7.5; c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = 5; c.far = 85; c.updateProjectionMatrix(); this.soleil.target.position.set(1, 0, 1); this.lampes[0].position.set(0, 2.7, P.zC + 0.4); this.lampes[1].position.set(-P.W * 0.18, 3, (P.zS + P.zf) / 2); this.lampes[2].position.set(P.W * 0.26, 2.9, P.zf - 1.2); }
  }
  posCommande(o) { // où se trouve le plat en ce moment
    const P = this.P;
    if (o.phase === 'plan') return { x: P.plans[o.idx].x, y: B.HAUT.plan, z: P.plans[o.idx].z }; if (o.phase === 'four') return this.e === 3 ? { x: P.fours[o.idx].x, y: B.HAUT.four, z: P.fours[o.idx].z + 0.36 } : { x: P.fours[o.idx].x + 0.02, y: B.HAUT.four, z: P.fours[o.idx].z + 0.05 };
    if (o.phase === 'passe') return { x: P.passe[o.idx].x, y: B.HAUT.passe, z: P.passe[o.idx].z }; if (o.phase === 'main' && o.par) { const a = o.par; return { x: a.x + Math.sin(a.dir) * 0.42, y: 1.02, z: a.z + Math.cos(a.dir) * 0.42, ry: a.dir }; }
    if (o.phase === 'table' && o.client?.place) return { x: o.client.place.plat.x, y: B.HAUT.table - 0.02, z: o.client.place.plat.z }; return null;
  }
  lotPlat(id) { let m = this.plats[id]; if (!m) { m = this.plats[id] = new THREE.InstancedMesh(gPlat(id), this.mat, 40); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.count = 0; this.s.add(m); } return m; }
  dessinerPlats(dt) {
    let na = 0, nm = 0; const o = this.o, fx = this.fx; for (const k in this.plats) this.plats[k].count = 0; const L = this.jeu.commandes.slice(); for (const c of this.jeu.clients) if (c.etat === 'mange' && c.commande) L.push(c.commande);
    for (const q of L) {
      const p = this.posCommande(q); if (!p) continue; const pl = TOUS_PLATS[q.plat], cuit = q.etapeC === 'cuit' || q.etapeC === 'plat' || q.phase === 'passe' || q.phase === 'table' || q.phase === 'four'; o.rotation.set(0, p.ry || 0, 0);
      if (!cuit || (q.phase === 'four' && q.prog < 0.25)) { // ingrédients : trois petits tas de couleur
        const saut = q.phase === 'plan' ? Math.abs(Math.sin(this.t * 13)) * 0.05 : 0, ta = q.phase === 'main' ? 0.85 : 1.05; for (let i = 0; i < 3 && nm < 60; i++) { const a = i * 2.1 + 0.5; o.position.set(p.x + Math.cos(a) * 0.13, p.y + saut * (i % 2 ? 1 : 0.4), p.z + Math.sin(a) * 0.1); const s = ta * (q.phase === 'plan' && q.prog > 0.5 ? 0.8 : 1); o.scale.set(s, s * (q.phase === 'plan' ? 1 - q.prog * 0.4 : 1), s); o.updateMatrix(); this.morceaux.setMatrixAt(nm, o.matrix); this.morceaux.setColorAt(nm++, c1.set(pl.couleurs[i])); }
        if (q.phase === 'plan') { if (Math.random() < dt * 9 * this.q.dens) fx.miettes(p.x, p.y + 0.1, p.z, pl.couleurs, 1); }
        else if (q.phase === 'main' && na < 60) { o.position.set(p.x, p.y - 0.03, p.z); o.scale.setScalar(0.95); o.updateMatrix(); this.assiettes.setMatrixAt(na++, o.matrix); }
      }
      if (cuit && !(q.phase === 'four' && q.prog < 0.25)) {
        let s = 1.12, y = p.y; if (q.phase === 'four') s = 0.8 * rebond((q.prog - 0.25) * 2.4); else if (q.phase === 'passe' && q.etat !== 'pret') { s *= rebond(q.prog); y += (1 - q.prog) * 0.12; } let manger = 1; if (q.phase === 'table') { manger = 1 - Math.floor((q.mange || 0) * 6) / 6; }
        const m = this.lotPlat(q.plat); if (m.count < 40 && manger > 0.05) { o.position.set(p.x, y, p.z); o.scale.setScalar(s * (0.35 + 0.65 * manger)); o.updateMatrix(); m.setMatrixAt(m.count++, o.matrix); } if (q.phase !== 'four' && na < 60) { o.position.set(p.x, y, p.z); o.scale.setScalar(1.12); o.updateMatrix(); this.assiettes.setMatrixAt(na++, o.matrix); }
        if (pl.t === 'chaud' && q.phase !== 'four' && manger > 0.4) fx.vapeur(p.x, y + 0.3, p.z, dt * 3.2, '#ffffff');
      }
      if (q.phase === 'four') { const F = q.flambee === 1; fx.vapeur(p.x, p.y + 0.25, p.z, dt * 10); fx.flamme(p.x, p.y - 0.02, p.z + 0.12, dt * (F ? 45 : 16), F ? 0.55 : 0.32, F ? '#ffb02a' : '#ff7a2a'); if (F) { const b = 1 + Math.sin(this.t * 10) * 0.08; fx.feu.met(p.x, p.y + 0.35, p.z, 1.7 * b, '#ffd34a', 1, 3, 1 - q.prog); fx.feu.met(p.x, p.y + 0.35, p.z, 1.6, '#ffb02a', 0.4); fx.doux.met(p.x, p.y + 1.25 + Math.sin(this.t * 6) * 0.06, p.z, 0.8, '#ffffff', 1, 1, this.atlas.icone('flamme')); } if (q.flambee === 2) for (let i = 0; i < 2; i++) fx.flamme(p.x, p.y + 0.1, p.z, dt * 40, 0.8, '#ff8a2a'); }
      if (q.mult > 1 && q.phase !== 'four' && Math.random() < dt * 7) fx.etincelles(p.x, p.y + 0.25, p.z, 1, '#ffd34a', 0.8);
    }
    this.assiettes.count = na; this.morceaux.count = nm; for (const m of [this.assiettes, this.morceaux]) { m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; } this.morceaux.instanceColor.needsUpdate = true; for (const k in this.plats) { const m = this.plats[k]; m.visible = m.count > 0; if (m.count) m.instanceMatrix.needsUpdate = true; }
  }
  dessinerGens(dt) {
    const F = this.foule, j = this.jeu, pays = this.pays, fx = this.fx, at = this.atlas; F.debut(); let ns = 0; const o = this.o;
    for (const c of j.clients) {
      c.lk ||= this.habiller(lookClient(c, pays), c.id, 0.55); const s = c.look.taille * rebond(borne(c.ne / 0.5, 0, 1)); const imp = c.patience < c.patienceMax * 0.4 && (c.etat === 'file' || c.etat === 'table'); F.perso({ x: c.x, z: c.z, dir: c.dir, s, anim: c.anim, ph: this.t + c.id * 1.7, assis: c.assis, look: c.lk, humeur: c.humeur || (imp ? 'impatient' : null) });
      if (this.sansBulles) continue; const Y = (c.assis ? 1.95 : 2.12) * c.look.taille + (c.type !== 'normal' ? 0.18 : 0); let img = -1, ta = 0.72;
      if (c.etat === 'file' && c.rang === 0 && !c.chemin) img = at.signe('cmd', '!', '#e5432d', '#fff4c8'); else if ((c.etat === 'table' || c.etat === 'versTable') && c.commande) img = at.plat(c.commande.plat, c.type === 'vip' ? 'vip' : c.cheri ? 'cheri' : ''); else if (c.humeur === 'fache') { img = at.humeur('fache'); ta = 0.5; } else if (c.etat === 'part' && c.humeur === 'content' && c.id % 2) { img = at.humeur('ravi'); ta = 0.42; }
      if (img >= 0) { if (imp) ta *= 1 + Math.sin(this.t * 9) * 0.07; fx.doux.met(c.x, Y + 0.12, c.z, ta, '#ffffff', 1, 1, img); if (c.etat === 'table' || (c.etat === 'file' && c.rang === 0 && !c.chemin)) { const p = borne(c.patience / c.patienceMax, 0, 1); if (p < 0.85) fx.doux.met(c.x, Y + 0.16, c.z, ta * 1.12, p > 0.5 ? '#5ac04a' : p > 0.25 ? '#ffae2a' : '#f0402a', 0.95, 3, p); } }
      if (c.type === 'habitue' && c.etat === 'file') fx.doux.met(c.x, Y + 0.12 + (c.rang === 0 && !c.chemin ? 0.55 : 0), c.z, 0.42, '#ffffff', 1, 1, at.icone('coeur', 1)); if (c.type === 'vip' && Math.random() < dt * 5) fx.etincelles(c.x, 1.2, c.z, 1, '#ffe07a', 0.9);
    }
    const porte = new Set(); for (const q of j.commandes) if (q.phase === 'main' && q.par) porte.add(q.par);
    for (const a of j.equipe) {
      if (a.role === 'livreur') { const p = this.P.scooters[a.i]; if (p && !a.cache) { const R = a.roule; o.position.set(R ? a.x : p.x, 0.02, R ? a.z : p.z); o.rotation.set(0, R ? a.dir : -PI / 2 - 0.35, 0); o.scale.setScalar(1.1); o.updateMatrix(); if (ns < 6) this.sc.setMatrixAt(ns++, o.matrix); } if (a.cache) continue; }
      a.lk ||= this.habiller(lookEmploye(a, this.e), a.id, 1); if (a.salut > 0) a.salut -= dt; const et = a.salut > 0 ? Math.sin(a.salut * 14) * 0.12 * a.salut : 0, R = a.roule; F.perso({ x: a.x, z: a.z, y: R ? 0.24 : 0, dir: a.dir, s: a.role === 'heros' ? 1.08 : 1, anim: a.salut > 0.2 && a.anim === 'repos' ? 'saluer' : j.encTemps > 0 && a.anim === 'repos' ? 'joie' : a.anim, ph: this.t * (j.encTemps > 0 ? 1.5 : 1) + a.id * 2.3, assis: R, porte: porte.has(a), look: a.lk, etire: et });
      if (j.encTemps > 0 && a.role !== 'livreur' && Math.random() < dt * 3) fx.etincelles(a.x, 1.6, a.z, 1, '#8affc0', 0.7);
    }
    this.sc.count = ns; this.sc.visible = ns > 0; this.sc.instanceMatrix.needsUpdate = true; F.fin(); this.chat.maj(j.chat, this.t); if (j.chat?.cadeau) fx.doux.met(j.chat.x, 1.75 + Math.sin(this.t * 4) * 0.05, j.chat.z, 0.75, '#ffffff', 1, 1, at.icone('chat'));
    if (this.cadeau?.visible && !this.sansBulles) fx.doux.met(this.lieuCadeau.x, 1.55 + Math.sin(this.t * 4) * 0.06, this.lieuCadeau.z, 0.85, '#ffffff', 1, 1, at.icone('cadeau'));
    if (!j.auto() && !this.sansBulles) { const h = j.heros, k = j.actionPossible(); if (k === 'cuisiner' && !h.etapes.length) { const f = this.P.plans[0]; fx.doux.met(f.x, 2.05 + Math.sin(this.t * 5) * 0.06, f.z, 0.85, '#ffffff', 1, 1, at.icone('cuisinier')); } }
  }
  maj(dt) {
    this.t += dt; const j = this.jeu, fx = this.fx; this.taille(); this.ambiance(dt); this.ville.maj(dt, j.s.meteo, this.q.leger, this.cam.position);
    for (const p of this.pieces) { if (p.t > 1.4) { if (p.t < 9) { p.m.scale.setScalar(1); p.m.position.y = p.y0 ?? p.m.position.y; p.t = 9; } continue; } p.y0 ??= p.m.position.y; const av = p.t; p.t += dt; if (p.genre === 'secoue') { const u = borne((p.t - 0.2) / 0.6, 0, 1); p.m.scale.set(1, 1 + Math.sin(u * PI * 3) * (1 - u) * 0.08, 1); continue; } const s = rebond(p.t / 0.95); p.m.visible = p.t > 0; if (p.genre === 'sol') p.m.scale.set(Math.max(0.01, s), 1, Math.max(0.01, s)); else if (p.genre === 'pop') p.m.scale.setScalar(Math.max(0.001, s)); else { p.m.scale.set(1, Math.max(0.001, s), 1); } if (av <= 0 && p.t > 0 && p.genre !== 'secoue' && this.chantier > 0) { fx.poussiere((Math.random() - 0.5) * this.P.W, 0.3, (Math.random() - 0.5) * this.P.D, 16, 1.6); this.son?.('chantier'); this.secousse = Math.max(this.secousse, 0.16); } }
    if (this.chantier > 0) this.chantier -= dt; if (this.mur) this.mur.visible = !(this.chantier > 1.8); for (const k in this.lots) this.lots[k].maj(dt); this.embleme.rotation.y = Math.sin(this.t * 0.6) * 0.35;
    for (const d of this.decos) { if (d.eau) { const p = d.m.position; if (Math.random() < dt * 26 * this.q.dens) fx.ajoute({ k: 'doux', x: p.x, y: 1.5, z: p.z, vx: (Math.random() - 0.5) * 1.1, vy: 2.1, vz: (Math.random() - 0.5) * 1.1, g: -6, d: 0.85, s: 0.13, s2: 0.09, c: '#d4f4ff', a: 0.9 }); } const f = d.m.userData.poissons; if (f) f.forEach((q, i) => { const a = this.t * (0.35 + i * 0.09) + i * 1.7; if (d.bassin === 1) { q.position.set(Math.cos(a) * 0.75, 0.17, Math.sin(a) * 1.15); q.rotation.y = -a; } else { q.position.set(0.33, 1 + Math.sin(a * 1.7 + i) * 0.3 + (i % 2) * 0.2, Math.sin(a) * 1.35); q.rotation.y = Math.cos(a) > 0 ? 0 : PI; q.scale.setScalar(0.85); } }); }
    if (this.e === 6 && j.s.objets.deco.n >= 30 && this.nuit > 0.7 && Math.random() < dt * 0.35) { const x = (Math.random() - 0.5) * 24, y = 15 + Math.random() * 5, z = this.P.zb - 12, c = ['#ff6fa0', '#ffd34a', '#7ad0ff', '#8affc0'][Math.floor(Math.random() * 4)]; for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, b = Math.acos(2 * Math.random() - 1), v = 4.5; fx.ajoute({ k: 'feu', x, y, z, vx: Math.cos(a) * Math.sin(b) * v, vy: Math.cos(b) * v, vz: Math.sin(a) * Math.sin(b) * v, g: -1.6, fr: 1.1, d: 1.6, s: 0.55, s2: 0.1, c, a: 1 }); } }
    if (this.drapeau) this.drapeau.rotation.y = 0.25 + Math.sin(this.t * 1.3) * 0.22 + Math.sin(this.t * 3.1) * 0.06;
    if (this.cadeau) { const ok = this.cadeau.visible = !!this.aCadeau && !(this.chantier > 0), c = this.lieuCadeau; if (ok) { this.cadeau.rotation.set(0, 0.4, Math.max(0, Math.sin(this.t * 2)) * Math.sin(this.t * 22) * 0.05); if (Math.random() < dt * 3) fx.etincelles(c.x, 0.7, c.z, 1, '#ffe07a', 0.8); } }
    // camion des commandes géantes
    const cv = j.geante || j.offre; this.camion.visible = !!cv || this.camionX < 38; const but = cv ? 1.5 : 42; if (cv && !this.cvAvant) this.camionX = -40; this.cvAvant = !!cv; const dx = but - this.camionX; this.camionX += Math.sign(dx) * Math.min(Math.abs(dx), dt * (cv ? Math.max(1.2, Math.min(15, Math.abs(dx) * 1.7)) : 12)); this.camion.position.set(this.camionX, -0.28 + Math.abs(Math.sin(this.t * 9)) * (Math.abs(dx) > 0.5 ? 0.04 : 0), this.P.zf + 4.6);
    fx.vols = fx.vols.filter((v) => { v.t += dt / 0.75; const u = v.t; if (u >= 1) { this.s.remove(v.im); v.im.geometry.dispose(); return false; } v.im.position.lerpVectors(v.a, v.b, u); v.im.position.y += Math.sin(u * PI) * 3.2; v.im.rotation.y = u * 9; v.im.scale.setScalar(1.6); return true; });
    this.camera(dt); const n = fx.maj(dt, this.cam); this.dessinerPlats(dt); this.dessinerGens(dt); fx.fin(); const O = this.r.shadowMap; O.autoUpdate = false; if (this.nomQ === 'haute' || (this.nImg = (this.nImg || 0) + 1) % 2 === 0) O.needsUpdate = true; this.r.render(this.s, this.cam); return n;
  }
  // ------------------------------------------------------------------ caméra
  camera(dt) {
    const V = this.vue, v = this.v, P = this.P, M = this.marges, w = this.w, h = this.h, lw = Math.max(80, w - M.g - M.d), lh = Math.max(80, h - M.h - M.b), port = lw / lh < 0.85, cam = this.cam; let az = V.az * (port ? 0.72 : 1), pi = V.pi + (port ? 0.14 : 0), tx = V.x, tz = V.z, ty = 0.7, d;
    if (this.orbite > 0) { this.orbite -= dt; az += Math.sin(Math.min(1, this.orbite / 2) * PI / 2) * 0.35; }
    cam.aspect = w / h; if (this._cad !== `${w},${h},${lw},${lh},${P.etape},${port}`) { this._cad = `${w},${h},${lw},${lh},${P.etape},${port}`; this.dBase = this.cadrer(lw / w, lh / h, V.az * (port ? 0.72 : 1), V.pi + (port ? 0.14 : 0)); }
    d = this.dBase.d / V.zoom; tx += this.dBase.x; tz += this.dBase.z; if (this.chantier > 0) d *= 1.08;
    if (this.suivi) { const o = this.suivi; let p = this.posCommande(o); if (!p && o.client && o.client.etat !== 'part') p = { x: o.client.x, y: 1, z: o.client.z }; if (o.client?.etat === 'part' || o.annule || (!p && o.phase === 'fini')) { this.suivi = null; this.finSuivi?.(); } else if (p) { tx = p.x; tz = p.z; ty = p.y + 0.2; d = port ? 11 : 9.5; pi = 0.55; } }
    const k = Math.min(1, dt * (this.suivi ? 3.2 : 4.5)), i = this.pose ? 1 : k; v.az += (az - v.az) * i; v.pi += (pi - v.pi) * i; v.d += (d - v.d) * i; v.x += (tx - v.x) * i; v.y += (ty - v.y) * i; v.z += (tz - v.z) * i; this.pose = false;
    this.secousse = Math.max(0, this.secousse - dt); const sx = this.secousse * 0.35, q = this.t * 50; cam.position.set(v.x + Math.sin(v.az) * Math.cos(v.pi) * v.d + Math.sin(q) * sx, v.y + Math.sin(v.pi) * v.d + Math.cos(q * 1.3) * sx, v.z + Math.cos(v.az) * Math.cos(v.pi) * v.d); cam.lookAt(v.x, v.y, v.z);
    const ox = (M.g - M.d) / 2, oy = (M.h - M.b) / 2; this._ox = (this._ox ?? ox) + (ox - (this._ox ?? ox)) * k; this._oy = (this._oy ?? oy) + (oy - (this._oy ?? oy)) * k; cam.setViewOffset(w, h, -this._ox, -this._oy, w, h); cam.updateMatrixWorld(); const bruit = this.s.fog; bruit.near = v.d + 32; bruit.far = v.d + 125;
    if (this.cibleEcran) { const c = this.cibleEcran(); this.fx.cible.set((c.x / w) * 2 - 1, -(c.y / h) * 2 + 1, 0.5).unproject(cam).sub(cam.position).normalize().multiplyScalar(5).add(cam.position); }
  }
  cadrer(fw, fh, az, pi) { // recule la caméra jusqu'à ce que tout le restaurant tienne dans la zone libre
    const P = this.P, e = this.e, H = e === 1 ? 3.6 : e === 6 ? 6.2 : B.STYLES[e - 1].h + 1.4, c = new THREE.PerspectiveCamera(this.cam.fov, this.w / this.h, 1, 400), pts = []; const xd = e === 1 ? 1.4 : 2.6; for (const x of [P.x0 - 0.4, P.W / 2 + xd]) for (const [y, z] of [[0, P.zb], [H, P.zb], [0, P.zf + 2.8], [1.2, P.zf + 2.8]]) pts.push(new V3(x, y, z)); let a = 8, b = 140, off = { x: 0.3, z: 0.4 }; const q = new V3();
    for (let it = 0; it < 22; it++) { const d = (a + b) / 2; c.position.set(off.x + Math.sin(az) * Math.cos(pi) * d, 0.7 + Math.sin(pi) * d, off.z + Math.cos(az) * Math.cos(pi) * d); c.lookAt(off.x, 0.7, off.z); c.updateMatrixWorld(); let x1 = 9, x2 = -9, y1 = 9, y2 = -9; for (const p of pts) { q.copy(p).project(c); x1 = Math.min(x1, q.x); x2 = Math.max(x2, q.x); y1 = Math.min(y1, q.y); y2 = Math.max(y2, q.y); } const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, k = d * Math.tan(c.fov * PI / 360); off.x += mx * k * c.aspect * Math.cos(az) * 0.8; off.z -= mx * k * c.aspect * Math.sin(az) * 0.8; const f = my * k / Math.sin(pi) * 0.8; off.x -= f * Math.sin(az); off.z -= f * Math.cos(az); if ((x2 - x1) / 2 < fw * 0.985 && (y2 - y1) / 2 < fh * (fw / fh > 0.85 ? 1.1 : 0.97)) b = d; else a = d; }
    return { d: b, x: off.x, z: off.z };
  }
  commandes() {
    const T = this.touches, el = this.toile; let dep = 0, pince = 0, angle = 0; const V = this.vue; el.style.touchAction = 'none';
    const pan = (dx, dy) => { const k = this.v.d * 2 * Math.tan(this.cam.fov * PI / 360) / this.h, a = this.v.az, u = -dx * k, w = -dy * k / Math.sin(this.v.pi); V.x = borne(V.x + u * Math.cos(a) + w * Math.sin(a), -this.P.W * 0.6, this.P.W * 0.6); V.z = borne(V.z - u * Math.sin(a) + w * Math.cos(a), -this.P.D * 0.6, this.P.D * 0.6); };
    el.addEventListener('pointerdown', (e) => { T.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button }); dep = 0; if (T.size === 2) pince = 0; try { el.setPointerCapture(e.pointerId); } catch { /* sans gravité */ } });
    el.addEventListener('pointermove', (e) => { const p = T.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; dep += Math.abs(dx) + Math.abs(dy); if (dep < 9) return; if (this.suivi) { this.suivi = null; this.finSuivi?.(); }
      if (T.size === 1) { if (p.b === 2) { V.az = borne(V.az - dx * 0.006, 0.12, 1.15); V.pi = borne(V.pi + dy * 0.004, 0.4, 1.1); this._cad = ''; } else pan(dx, dy); }
      else { const [a, b] = [...T.values()], d = Math.hypot(a.x - b.x, a.y - b.y), g = Math.atan2(a.y - b.y, a.x - b.x); if (pince) { V.zoom = borne(V.zoom * d / pince, 0.7, 5); let da = g - angle; da = Math.atan2(Math.sin(da), Math.cos(da)); V.az = borne(V.az + da * 0.7, 0.12, 1.15); } pince = d; angle = g; pan(dx / 2, dy / 2); } });
    const fin = (e) => { const p = T.get(e.pointerId); T.delete(e.pointerId); pince = 0; if (p && dep < 9 && e.type === 'pointerup' && p.b !== 2) this.toucher?.(e.clientX, e.clientY); }; el.addEventListener('pointerup', fin); el.addEventListener('pointercancel', fin); el.addEventListener('contextmenu', (e) => e.preventDefault());
    el.addEventListener('wheel', (e) => { e.preventDefault(); V.zoom = borne(V.zoom * Math.exp(-e.deltaY * 0.0012), 0.7, 5); }, { passive: false });
  }
  recentrer() { Object.assign(this.vue, { az: 0.55, pi: 0.66, zoom: 1, x: 0, z: 0 }); this._cad = ''; }
  bougee() { const V = this.vue; return Math.abs(V.zoom - 1) > 0.05 || Math.hypot(V.x, V.z) > 0.6 || Math.abs(V.az - 0.55) > 0.08; }
  ecran(x, y, z) { const p = (this._p ||= new V3()).set(x, y, z).project(this.cam); return { x: (p.x + 1) / 2 * this.w, y: (1 - p.y) / 2 * this.h, ok: p.z < 1 }; }
  // Ce que le joueur a touché : le point intéressant le plus proche du doigt.
  viser(x, y) {
    const j = this.jeu, P = this.P, L = [], met = (t, X, Y, Z, d, r = 46, pr = 0) => { const e = this.ecran(X, Y, Z), q = Math.hypot(e.x - x, e.y - y); if (e.ok && q < r) L.push({ t, d, q: q - pr }); };
    for (const o of j.commandes) if (o.phase === 'four' && o.flambee === 1) { met('flambee', P.fours[o.idx].x, 1.3, P.fours[o.idx].z, o, 70, 60); met('flambee', P.fours[o.idx].x, 2.2, P.fours[o.idx].z, o, 50, 60); } if (this.cadeau?.visible) { met('cadeau', this.lieuCadeau.x, 0.4, this.lieuCadeau.z, null, 60, 30); met('cadeau', this.lieuCadeau.x, 1.6, this.lieuCadeau.z, null, 50, 30); } if (j.chat) met('chat', j.chat.x, j.chat.cadeau ? 1 : 0.4, j.chat.z, j.chat, 48, j.chat.cadeau ? 40 : 10);
    for (const c of j.clients) if (c.etat !== 'part') { met('client', c.x, 1.2, c.z, c, 40); met('client', c.x, 2.2, c.z, c, 34); } for (const o of j.commandes) if (o.phase === 'passe') met('passe', P.passe[o.idx].x, 1, P.passe[o.idx].z, o, 40); if (j.actionPossible() === 'cuisiner' || !j.auto()) for (const p of [...P.fours.slice(0, 1), ...P.plans.slice(0, 1)]) { met('cuisine', p.x, 1, p.z, null, 60); met('cuisine', p.x, 2, p.z, null, 40); }
    L.sort((a, b) => a.q - b.q); return L[0] || null;
  }
}
