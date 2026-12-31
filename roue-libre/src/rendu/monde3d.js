// Assemble un monde complet : crête, plantes, rue, treillis et ciel.
import * as THREE from 'three';
import { creerRoute, nouveauRepere, L } from '../route.js';
import { Bati, lin, ton, mat4 } from './geo.js';
import { pileFacades, textureSol, M } from './textures.js';
import { matiereVille, PARTAGE } from './matieres.js';
import { Treillis } from './treillis.js';
import { planter } from './nature.js';
import { creerCrete, creerAbris } from './crete.js';
import { creerRue } from './rue.js';
import { creerCiel, versSoleil } from './ciel.js';
import { REPERES } from './batiments.js';
import { mix, doux } from '../hasard.js';
import { MONDES } from '../mondes.js';

let sol = null;
export class Monde3D {
  constructor(moteur, monde, qualite, route = creerRoute(monde)) { this.m = moteur; this.monde = monde; this.q = qualite; this.route = route; this.jeter = []; this.R = nouveauRepere(); this.dir = new THREE.Vector3(); this.tri = 0; this.groupe = new THREE.Group(); }
  // Construit par petites étapes pour que la page reste vivante pendant le chargement.
  *construire() {
    const { m, monde, route, q, jeter } = this, sc = m.scene; m.lumiere(monde.ciel);
    this.ciel = creerCiel(m.r, sc, monde, q, jeter); yield 0.12;
    sol = sol || textureSol(q > 0 ? 512 : 256); this.pile = pileFacades(monde.ville, q > 0 ? 512 : 256); jeter.push(this.pile); yield 0.26;
    const mv = (this.matiere = matiereVille(this.pile)); jeter.push(mv);
    const pose = (b, ombre = true) => { const g = b.geometrie(), o = new THREE.Mesh(g, mv); o.castShadow = ombre; o.receiveShadow = true; o.matrixAutoUpdate = false; sc.add(o); jeter.push(o, g); return o; };
    const quille = creerCrete(sc, monde, route, sol, jeter); pose(quille, false); yield 0.36;
    const ab = new Bati(); creerAbris(ab, monde, route); if (monde.portiques) this.portiques(ab); pose(ab); yield 0.4;
    planter(sc, monde, route, q, jeter); yield 0.55;
    const rue = creerRue(monde, route, mv); for (const [b] of rue.lots) { pose(b); } yield 0.7; this.halos(rue.lumieres); this.portail();
    this.treillis = new Treillis(sc, monde, route, mv, q); let i = 0; for (const f of this.treillis.aFaire) { f(); yield 0.7 + (0.28 * ++i) / this.treillis.aFaire.length; }
    m.r.compile(sc, m.cam); yield 1;
  }
  portiques(b) { const { route } = this; for (const u of [0.13, 0.22, 0.24, 0.26, 0.52, 0.76, 0.78, 0.8, 0.82]) { const s = u * route.LC; route.repere(s, this.R); const { p, t, d } = this.R, x = route.centre(s), y = route.sol(s, x), f = new THREE.Vector3(t[0], 0, t[2]).normalize(), g = new THREE.Vector3(-f.z, 0, f.x); b.entre(new THREE.Matrix4().makeBasis(g, new THREE.Vector3(0, 1, 0), f.negate()).setPosition(p[0] + d[0] * x, p[1] + d[1] * x + y - 0.5, p[2] + d[2] * x)); const k = 0.42; b.entre(new THREE.Matrix4().makeScale(k, k, k)); REPERES.torii(b, () => 2, { arbre: ['#5b7a34'] }); b.sort(); b.sort(); } }
  portail() { // l'arrivée : un grand anneau où l'on aperçoit déjà le ciel de la ville suivante
    const { route, monde, jeter } = this, sc = this.m.scene, c = MONDES[(MONDES.indexOf(monde) + 1) % MONDES.length].ciel, col = (h) => ({ value: new THREE.Color(h) }); route.repere(route.longueur + 5, this.R); const { p, t, u, d } = this.R;
    const o = new THREE.Group(); o.matrixAutoUpdate = false; o.matrix.makeBasis(new THREE.Vector3(...d), new THREE.Vector3(...u), new THREE.Vector3(-t[0], -t[1], -t[2])).setPosition(p[0] + u[0] * 4.7, p[1] + u[1] * 4.7, p[2] + u[2] * 4.7);
    const m = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uHaut: col(c.haut), uHor: col(c.horizon), uBas: col(c.bas), uNua: col(c.nuage) }, vertexShader: 'varying vec2 vP; void main() { vP = position.xy / 5.6; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
      fragmentShader: `varying vec2 vP; uniform float uT; uniform vec3 uHaut, uHor, uBas, uNua;
        void main() { float r = length( vP ), a = atan( vP.y, vP.x ), q = a * 3.0 + r * 7.0 - uT * 2.2; vec2 p = vP + 0.05 * r * vec2( cos( q ), sin( q ) );
          vec3 c = mix( uHor, uHaut, smoothstep( -0.1, 0.9, p.y ) ); c = mix( c, uBas, smoothstep( -0.08, -0.35, p.y ) );
          float n = sin( p.x * 6.0 + uT * 0.35 ) + 0.6 * sin( p.x * 13.0 - uT * 0.5 + 2.0 ); c = mix( c, uNua, 0.8 * smoothstep( 0.16, 0.0, abs( p.y - 0.12 - 0.07 * n ) ) );
          float s = pow( 0.5 + 0.5 * sin( a * 5.0 - r * 9.0 + uT * 3.0 ), 6.0 ) * smoothstep( 0.25, 0.95, r ); c += vec3( 1.0, 0.86, 0.55 ) * ( 0.35 * s + 1.5 * pow( r, 9.0 ) );
          gl_FragColor = vec4( c * 1.35, smoothstep( 1.0, 0.985, r ) ); }` });
    const g = new THREE.CircleGeometry(5.6, 48), a = new THREE.TorusGeometry(5.7, 0.34, 10, 56), ma = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc75a').multiplyScalar(1.7), fog: false }), disque = new THREE.Mesh(g, m), anneau = new THREE.Mesh(a, ma); disque.renderOrder = 6; o.add(disque, anneau); this.mPortail = m; sc.add(o); jeter.push(o, g, a, m, ma);
  }
  halos(l) { // un halo doux autour de chaque lampadaire
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(l.flat(), 3)); const n = this.monde.nuit ? 1 : 0.55;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uH: { value: 1000 }, uF: { value: n } }, vertexShader: 'uniform float uH; varying float vA; void main() { vec4 m = viewMatrix * vec4( position, 1.0 ); vA = smoothstep( 260.0, 60.0, - m.z ); gl_Position = projectionMatrix * m; gl_PointSize = min( 220.0, uH * 1.5 / max( - m.z, 0.1 ) ); }', fragmentShader: 'uniform float uF; varying float vA; void main() { float d = length( gl_PointCoord - 0.5 ) * 2.0; float a = pow( max( 1.0 - d, 0.0 ), 2.4 ); gl_FragColor = vec4( vec3( 1.0, 0.62, 0.26 ) * a * vA * uF, 1.0 ); }' });
    this.mHalo = m; const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 7; this.m.scene.add(p); this.jeter.push(p, g, m);
  }
  // Le soleil tourne doucement pendant la descente, pour que chaque façade ait sa lumière.
  soleilA(s) { const { monde, route } = this, [a, h] = monde.ciel.soleil, plonge = monde.trace === 'plongeon' || monde.trace === 'montagnes'; const k = doux(route.LC + 150, route.LC + 420, s); return versSoleil([mix(a, plonge ? a - 8 : 128, k), mix(h, 38, k)], this.dir); }
  avance(s, temps, force) {
    const { m, route } = this, dir = this.soleilA(s); PARTAGE.uSoleil.value.copy(dir); PARTAGE.uTemps.value = temps;
    route.repere(s + 24, this.R); m.ombre(new THREE.Vector3(...this.R.p), dir);
    if (this.mPortail) this.mPortail.uniforms.uT.value = temps;
    if (this.mHalo) this.mHalo.uniforms.uH.value = m.rt.height;
    // Au plafond, le soleil n'arrive plus : la lumière vient du sol et des fenêtres.
    const envers = doux(0.2, -0.8, this.R.u[1]); m.ciel.intensity = this.monde.ciel.forceHemi * (1 + 1.35 * envers + 0.4 * doux(route.LC, route.LC + 40, s) * (1 - envers)); PARTAGE.uAllume.value = this.monde.ville.allume + 0.3 * envers;
    this.ciel.fond.position.x = Math.round(m.cam.position.x / 3300) * 3300; this.ciel.fond.position.z = Math.round(m.cam.position.z / 3300) * 3300;
    if (force || this.tri++ % 5 === 0) { m.cam.updateMatrixWorld(); this.treillis.trie(m.cam, this.q > 0 ? 2900 : 2000); }
  }
  detruire() { this.treillis?.jette(); for (const o of this.jeter) { if (o.isObject3D) this.m.scene.remove(o); if (o.dispose) o.dispose(); } this.jeter = []; }
}
void L; void lin; void ton; void mat4; void M;
