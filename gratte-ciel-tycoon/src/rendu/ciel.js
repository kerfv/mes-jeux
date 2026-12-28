// Ciel, soleil, lune, étoiles, nuages, météo et ambiance jour / nuit.
import * as THREE from 'three';
import { U, PROJ, Forme, hasard } from './geo.js';

// heure (0 = 6 h) → couleurs. L'espace assombrit tout quand la caméra monte.
const CLES = [
  // h, soleil, force, ciel haut, horizon, sol, ambiante
  [0.00, 0xffb886, 2.1, 0x4f93ea, 0xffcf9c, 0xb8987f, 1.5], [0.07, 0xffdfae, 2.9, 0x3a98f7, 0xffe3b8, 0xc0a688, 1.75], [0.2, 0xfff3dc, 3.4, 0x2f93fa, 0xbfe6ff, 0xc4b290, 1.85],
  [0.42, 0xfff0d0, 3.4, 0x3191f5, 0xc9e8ff, 0xc4b290, 1.8], [0.52, 0xffcf8a, 2.9, 0x4b86d9, 0xffdca6, 0xb0906e, 1.35], [0.60, 0xff8f55, 2.1, 0x4a5fb5, 0xff9e6e, 0x9a6f70, 1.1],
  [0.67, 0xa88ae0, 1.1, 0x26307a, 0xc76f9e, 0x685a8c, 1.25], [0.74, 0x9db2ff, 1.15, 0x0d1540, 0x3a3f86, 0x4a4a7c, 1.45], [0.92, 0xa2b8ff, 1.15, 0x0b1236, 0x33407f, 0x464a78, 1.4], [0.97, 0xd98fa0, 0.9, 0x31458f, 0xe39a8a, 0x6a5a72, 0.95], [1.0, 0xffb886, 2.1, 0x4f93ea, 0xffcf9c, 0xb8987f, 1.5],
];
const lis = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class Ciel {
  constructor(R) {
    this.R = R; const S = R.scene;
    this.soleil = new THREE.DirectionalLight(0xffffff, 3); this.soleil.castShadow = true; const c = this.soleil.shadow.camera; c.near = 10; c.far = 420; this.soleil.shadow.bias = -0.0009; this.soleil.shadow.normalBias = 0.16; S.add(this.soleil, this.soleil.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1.4); S.add(this.hemi); S.fog = new THREE.Fog(0xcdeaff, 150, 430);
    this.u = { uHaut: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSol: { value: new THREE.Vector3() }, uSolC: { value: new THREE.Color() }, uNuitC: { value: 0 }, uEsp: { value: 0 }, uT: U.uTemps, uLune: { value: 0 }, uTerre: { value: 0 }, uOrage: { value: 0 }, uEc: U.uEclair };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.u,
      vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; }',
      fragmentShader: `varying vec3 vD; uniform vec3 uHaut, uHor, uSol, uSolC; uniform float uNuitC, uEsp, uT, uLune, uTerre, uOrage, uEc;
        #include <common>
        float h(vec3 p) { return fract(sin(dot(p, vec3(12.98, 78.23, 37.7))) * 43758.5); }
        void main() { vec3 d = normalize(vD); float y = d.y; float ye = mix(y * 1.7 + .02, (y + .4) * 1.5, uEsp * (1. - uLune)); float k = pow(clamp(ye, 0., 1.), mix(.62, .5, uEsp)); vec3 c = mix(uHor, uHaut, k); c = mix(c, uHor, smoothstep(0., -.25, ye));
          if (uEsp > .01 && uLune < .5) { float b = -.4; vec2 g = d.xz / max(.08, -y) * 1.35; vec3 T = mix(vec3(.05, .3, .72), vec3(.2, .5, .25), smoothstep(.1, .22, sin(g.x * 1.7 + 1.) * cos(g.y * 1.9 - g.x * .6) * .6 + sin(g.x * 4.3 + g.y * 3.7) * .13)); T = mix(T, vec3(1.), smoothstep(.2, .55, sin(g.x * 2.3 + g.y * 3.1 + uT * .015) * sin(g.y * 4.7 - g.x * 2.1)) * .75); T *= mix(1., .16, uNuitC);
            T += vec3(1., .75, .4) * uNuitC * step(.93, h(floor(vec3(g * 26., 2.)))) * .8; T = mix(T, vec3(.35, .75, 1.) * mix(1., .45, uNuitC), exp(-(b - y) * 9.)); float bord = smoothstep(b + .004, b - .004, y); vec3 q = c + vec3(.3, .7, 1.2) * exp(-max(0., y - b) * 13.) * mix(1., .5, uNuitC); c = mix(c, mix(q, T, bord), uEsp); }
          float s = max(dot(d, uSol), 0.); c += uSolC * (pow(s, 6.) * .22 * (1. - uEsp * .7) + pow(s, 60.) * .35) * (1. - uOrage); c = mix(c, uSolC * 3.2, smoothstep(.9988, .9993, s) * (1. - uNuitC) * (1. - uOrage));
          vec3 L = normalize(vec3(-.62, mix(.24, .2, uTerre), -.62)); float l = dot(d, L); float am = max(uNuitC, uEsp);
          float r = mix(.9985, .974, uTerre); if (l > r && am + uTerre > .05) { vec3 q = normalize(cross(L, vec3(0., 1., 0.))), w = cross(q, L); vec2 p = vec2(dot(d, q), dot(d, w)) / sqrt(1. - r * r); float z = sqrt(max(0., 1. - dot(p, p)));
            float o = clamp(dot(vec3(p, z), normalize(vec3(.6, .35, .7))) * 1.3, 0.05, 1.);
            vec3 col = uTerre > .5 ? mix(vec3(.05, .28, .75), vec3(.16, .5, .22), smoothstep(.12, .2, sin(p.x * 4.2 + 1.) * cos(p.y * 5. + p.x * 2.) * .6 + sin(p.x * 11. + p.y * 7.) * .12)) : vec3(.95, .93, .82) * (1. - .22 * step(.55, h(floor(vec3(p * 4.5, 1.)))));
            if (uTerre > .5) col = mix(col, vec3(1.), smoothstep(.35, .5, sin(p.x * 6. + p.y * 9. + uT * .02) * sin(p.y * 13. - p.x * 3.)) * .8);
            c = mix(c, col * o * 1.25, max(uNuitC, max(uEsp, uTerre)) * smoothstep(0., .12, z)); }
          else if (am + uLune > .02) { vec3 g = d * 130.; vec3 i = floor(g); float e = h(i); vec3 f = fract(g) - .5; float st = step(.988, e) * smoothstep(.42, .0, length(f)); c += st * (.6 + .4 * sin(uT * 2. + e * 900.)) * max(am, uLune) * smoothstep(mix(-.08, -.36, uEsp), mix(.1, -.2, uEsp), y) * vec3(1., .96, .9) * 2.2 * (1. - uOrage); }
          c = mix(c, vec3(dot(c, vec3(.33))) * .62, uOrage * .75) + uEc * vec3(.5, .55, .7);
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` })); this.dome.frustumCulled = false; this.dome.renderOrder = -10; S.add(this.dome);
    this.nuages(); this.pluie(); this.orage = 0; this.eclair = 0; this.c1 = new THREE.Color(); this.c2 = new THREE.Color(); this.dir = new THREE.Vector3();
  }
  nuages() {
    const g = new Forme().boule(0, 0, 0, 1, 0xffffff, 0, 0.72, 1).finir(), al = hasard(5); this.nu = [];
    for (let k = 0; k < 46; k++) { const y = 34 + al() ** 0.8 * 175, r = 34 + al() * 190, a = al() * 6.28, e = 3 + al() * 6; const n = 3 + Math.floor(al() * 4); for (let j = 0; j < n; j++) this.nu.push({ r, a, y: y + (al() - 0.5) * e * 0.3, dx: (j - n / 2) * e * 0.75, dz: (al() - 0.5) * e, s: e * (0.55 + al() * 0.5) * (1 - Math.abs(j - n / 2) / n), v: 0.004 + 0.003 * (k % 3) }); }
    this.mN = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.93 }), this.nu.length); this.mN.frustumCulled = false; this.R.scene.add(this.mN); this.mat = new THREE.Matrix4();
  }
  pluie() {
    const n = 900, p = new Float32Array(n * 6), al = hasard(8); for (let i = 0; i < n; i++) { const x = al() * 60 - 30, y = al() * 50, z = al() * 60 - 30; p.set([x, y, z, x + 0.12, y + 1.3, z], i * 6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    this.mP = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: U.uTemps, uO: { value: 0 }, uC: { value: new THREE.Vector3() } }, vertexShader: 'uniform float uT; uniform vec3 uC; void main() { vec3 p = position; float b = floor(float(gl_VertexID) / 2.); float y0 = mod(p.y - uT * 46. - b * 3.1, 50.); p.y = y0 + (mod(float(gl_VertexID), 2.) > .5 ? 1.3 : 0.) - 25.; gl_Position = projectionMatrix * viewMatrix * vec4(p + uC, 1.); }', fragmentShader: 'uniform float uO; void main() { gl_FragColor = vec4(.75, .85, 1., uO * .42); }' })); this.mP.frustumCulled = false; this.mP.visible = false; this.R.scene.add(this.mP);
  }
  foudre() { this.eclair = 1; }
  maj(dt, h) {
    const R = this.R, t = R.temps, lune = R.villeI === 4; let k = 0; while (k < CLES.length - 2 && h >= CLES[k + 1][0]) k++; const A = CLES[k], B = CLES[k + 1], q = (h - A[0]) / (B[0] - A[0]);
    const mix = (i, o) => o.setHex(A[i]).lerp(this.c2.setHex(B[i]), q), n = (i) => A[i] + (B[i] - A[i]) * q;
    this.nuit = lis(0.62, 0.72, h) * (1 - lis(0.93, 0.99, h)); const cy = R.cam.pos.y, esp = lune ? 1 : lis(130, 285, cy); this.esp = esp; this.orage += ((R.orage ? 1 : 0) - this.orage) * Math.min(1, dt * 1.6); this.eclair = Math.max(0, this.eclair - dt * 3.5);
    const TF = { artifice: [0x0a1140, 0x2b2f7c, 0.88, 1], sable: [0xc9964f, 0xe6be80, 0.8, 0.25], petales: [0xf7a8c8, 0xffdbe8, 0.4, 0] }[R.fete]; if (TF) this.tf = TF; this.ft = (this.ft || 0) + ((TF ? 1 : 0) - (this.ft || 0)) * Math.min(1, dt * 1.8); const ft = this.tf && this.ft > 0.01 ? this.ft * this.tf[2] : 0, fn = ft * (this.tf?.[3] || 0); this.nuit = Math.max(this.nuit, fn * 0.9);
    const o = this.orage; U.uNuit.value = this.nuit; const sombre = Math.max(this.nuit, o * 0.55, lune ? 0.35 : esp * 0.35); U.uInter.value = 0.32 + sombre * 0.95; U.uNeon.value = 0.75 + sombre * (R.q.bloom ? 2.8 : 1.6); U.uEclair.value = this.eclair * (Math.sin(t * 60) > 0 ? 1 : 0.4); U.uTemps.value = t % 1000;
    // Soleil : se lève à l'est (+x), passe devant (+z), se couche à l'ouest
    const a = ((h + 0.02) / 0.66) * Math.PI, jour = h < 0.66; this.dir.set(Math.cos(a) * 0.95, Math.max(0.16, Math.sin(a)) * 1.05, 0.62).normalize(); const vrai = this.dir.clone(); if (!jour) this.dir.set(-0.35, 0.85, 0.55).normalize();
    const f = jour ? 1 : Math.min(1, Math.max(0, Math.min((h - 0.66) / 0.04, (1 - h) / 0.03)));
    this.soleil.color.copy(mix(1, this.c1)); if (lune) this.soleil.color.lerp(this.c2.setHex(0xffffff), 0.6); this.soleil.intensity = n(2) * (0.25 + 0.75 * f) * (1 - o * 0.7) * (1 + esp * 0.15) * (1 - fn * 0.75) + this.eclair * 1.5;
    const pas = 120 / this.soleil.shadow.mapSize.x, cib = R.cam.cible, sx = Math.round(cib.x / pas) * pas, sy = Math.round(cib.y / pas) * pas; this.soleil.target.position.set(sx, sy, 0); this.soleil.position.set(sx, sy, 0).addScaledVector(this.dir, 200);
    const e = Math.min(95, 26 + R.cam.dist * 0.62), sc = this.soleil.shadow.camera; if (Math.abs(sc.right - e) > 4) { sc.left = sc.bottom = -e; sc.right = sc.top = e; sc.updateProjectionMatrix(); }
    const haut = mix(3, this.u.uHaut.value), hor = mix(4, this.u.uHor.value); haut.lerp(this.c2.setHex(0x04061a), esp * 0.97); hor.lerp(this.c2.setHex(lune ? 0x0a0e24 : this.nuit > 0.5 ? 0x14265f : 0x2f7fd6), esp * 0.9); if (ft) { haut.lerp(this.c2.setHex(this.tf[0]), ft); hor.lerp(this.c2.setHex(this.tf[1]), ft); }
    this.u.uSol.value.copy(jour ? vrai : new THREE.Vector3(0, -1, 0)); this.u.uSolC.value.copy(this.soleil.color); this.u.uNuitC.value = this.nuit; this.u.uEsp.value = esp; this.u.uLune.value = lune ? 1 : 0; this.u.uTerre.value = lune ? 1 : 0; this.u.uOrage.value = o;
    this.hemi.color.copy(haut).lerp(hor, 0.6).lerp(this.c2.setHex(0xffffff), lune ? 0.35 : 0.3); this.hemi.groundColor.copy(mix(5, this.c1)); this.hemi.intensity = n(6) * (1 - o * 0.25) + (lune ? 0.25 : esp * 0.35) + this.eclair;
    const F = R.scene.fog; F.color.copy(hor).lerp(this.c2.setRGB(0.2, 0.23, 0.3), o * 0.7); F.near = lune ? 260 : (130 + cy * 0.6) * (1 - esp * 0.62); F.far = lune ? 620 : (400 + cy * 0.9) * (1 - esp * 0.5); if (R.fete === 'sable' || (ft && this.tf[3] === 0.25)) { F.near *= 1 - ft * 0.75; F.far *= 1 - ft * 0.55; }
    U.uCiel.value.copy(haut).lerp(hor, 0.45); U.uSoleilDir.value.copy(this.dir); U.uSoleilCoul.value.copy(this.soleil.color).multiplyScalar(jour ? (1 - o) * 1 : 0.25); this.dome.position.copy(R.cam.pos);
    U.uCourbe.value = lune ? 0.0011 : 0.00035 + esp * 0.0011;
    // Nuages
    this.mN.visible = !lune; if (!lune) { this.mN.material.color.setHex(0xffffff).lerp(hor, 0.28 + this.nuit * 0.5).multiplyScalar(1 - this.nuit * 0.2 - o * 0.4); this.mN.material.emissive.copy(hor).multiplyScalar(this.nuit * 0.55 + 0.06); this.nu.forEach((c, i) => { c.a += c.v * dt * (1 + o * 3); const x = Math.cos(c.a) * c.r + c.dx, z = Math.sin(c.a) * c.r + c.dz; const r = Math.hypot(x, z), d = Math.hypot(x - R.cam.pos.x, z - R.cam.pos.z, (c.y - R.cam.pos.y) * 1.3), s = c.s * (0.85 + 0.15 * Math.sin(t * 0.3 + i)) * lis(12, 30, r) * lis(8, 26, d); this.mN.setMatrixAt(i, this.mat.makeScale(s, s, s).setPosition(x, c.y, z)); }); this.mN.instanceMatrix.needsUpdate = true; }
    this.mP.visible = o > 0.05 && !lune; this.mP.material.uniforms.uO.value = o; this.mP.material.uniforms.uC.value.copy(R.cam.cible).lerp(R.cam.pos, 0.6);
    if (R.orage && Math.random() < dt * 0.35) { this.foudre(); R.son?.('tonnerre'); }
  }
}
