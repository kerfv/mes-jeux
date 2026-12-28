// Outils de géométrie low-poly : on empile des formes simples dans un seul maillage,
// avec la couleur et la lueur (néon, intérieur éclairé) stockées dans les sommets.
import * as THREE from 'three';

export function hasard(g) {
  let s = (g | 0) || 1;
  return () => {
    let t = (s = (s + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const choix = (al, l) => l[Math.floor(al() * l.length)];
export const melange = (a, b, k) => { // mélange deux couleurs 0xrrggbb
  const f = (s) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k) << s;
  return f(16) | f(8) | f(0);
};
export const INT = 0.5;  // lueur « pièce éclairée »
export const NEON = 1;   // lueur « néon »

export class Forme {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; this.repere(0); }
  repere(a = 0, ox = 0, oz = 0, oy = 0) { this.co = Math.cos(a); this.si = Math.sin(a); this.ox = ox; this.oy = oy; this.oz = oz; return this; }
  som(x, y, z, nx, ny, nz, c, l) {
    const { co, si } = this;
    this.p.push(x * co + z * si + this.ox, y + this.oy, -x * si + z * co + this.oz);
    this.n.push((nx * co + nz * si) * 127, ny * 127, (-nx * si + nz * co) * 127, 0);
    this.c.push((c >> 16) & 255, (c >> 8) & 255, c & 255, Math.round(l * 255));
  }
  quad(a, b, c, d, nx, ny, nz, col, l = 0) {
    const k = this.p.length / 3;
    for (const v of [a, b, c, d]) this.som(v[0], v[1], v[2], nx, ny, nz, col, l);
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  // Boîte posée sur y, centrée en x et z.
  boite(x, y, z, w, h, d, col, l = 0, ry = 0, haut = col) {
    const X = w / 2, Z = d / 2, c = Math.cos(ry), s = Math.sin(ry), y1 = y + h;
    const P = (px, py, pz) => [x + px * c + pz * s, py, z - px * s + pz * c];
    const a = P(-X, y, Z), b = P(X, y, Z), e = P(X, y, -Z), f = P(-X, y, -Z);
    const A = P(-X, y1, Z), B = P(X, y1, Z), E = P(X, y1, -Z), F = P(-X, y1, -Z);
    this.quad(a, b, B, A, s, 0, c, col, l); this.quad(b, e, E, B, c, 0, -s, col, l);
    this.quad(e, f, F, E, -s, 0, -c, col, l); this.quad(f, a, A, F, -c, 0, s, col, l);
    this.quad(A, B, E, F, 0, 1, 0, haut, l); if (y > 0.02) this.quad(f, e, b, a, 0, -1, 0, col, l);
    return this;
  }
  // Cylindre ou cône tronqué. r1 en bas, r2 en haut.
  cyl(x, y, z, r1, r2, h, col, l = 0, seg = 8, haut = col) {
    const k = (r1 - r2) / h, q = 1 / Math.hypot(1, k);
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * 6.28319, b = ((i + 1) / seg) * 6.28319, m = (a + b) / 2;
      const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      this.quad([x + ca * r1, y, z + sa * r1], [x + ca * r2, y + h, z + sa * r2], [x + cb * r2, y + h, z + sb * r2], [x + cb * r1, y, z + sb * r1], Math.cos(m) * q, k * q, Math.sin(m) * q, col, l);
      if (r2 > 0.01) { const n = this.p.length / 3; this.som(x, y + h, z, 0, 1, 0, haut, l); this.som(x + cb * r2, y + h, z + sb * r2, 0, 1, 0, haut, l); this.som(x + ca * r2, y + h, z + sa * r2, 0, 1, 0, haut, l); this.i.push(n, n + 1, n + 2); }
    }
    return this;
  }
  // Cylindre couché le long de x.
  tube(x, y, z, r, w, col, l = 0, seg = 6, ry = 0) {
    const c = Math.cos(ry), s = Math.sin(ry), P = (px, py, pz) => [x + px * c + pz * s, y + py, z - px * s + pz * c];
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * 6.28319, b = ((i + 1) / seg) * 6.28319, m = (a + b) / 2, ny = Math.cos(m), nz = Math.sin(m);
      this.quad(P(-w / 2, Math.cos(a) * r, Math.sin(a) * r), P(-w / 2, Math.cos(b) * r, Math.sin(b) * r), P(w / 2, Math.cos(b) * r, Math.sin(b) * r), P(w / 2, Math.cos(a) * r, Math.sin(a) * r), nz * s, ny, nz * c, col, l);
    }
    for (const g of [-1, 1]) { const n = this.p.length / 3; for (let i = 0; i < seg; i++) { const a = (i / seg) * 6.28319; const v = P(g * w / 2, Math.cos(a) * r, Math.sin(a) * r); this.som(v[0], v[1], v[2], g * c, 0, -g * s, col, l); } for (let i = 1; i < seg - 1; i++) g > 0 ? this.i.push(n, n + i, n + i + 1) : this.i.push(n, n + i + 1, n + i); }
    return this;
  }
  // Boule low-poly à facettes.
  boule(x, y, z, r, col, l = 0, sy = 1, det = 0) {
    const g = (BOULES[det] ||= new THREE.IcosahedronGeometry(1, det)), p = g.attributes.position;
    for (let i = 0; i < p.count; i += 3) {
      const v = [0, 1, 2].map((k) => [p.getX(i + k), p.getY(i + k), p.getZ(i + k)]);
      const nx = v[0][0] + v[1][0] + v[2][0], ny = v[0][1] + v[1][1] + v[2][1], nz = v[0][2] + v[1][2] + v[2][2], q = 1 / Math.hypot(nx, ny, nz), n = this.p.length / 3;
      for (const t of v) this.som(x + t[0] * r, y + t[1] * r * sy, z + t[2] * r, nx * q, ny * q, nz * q, col, l);
      this.i.push(n, n + 1, n + 2);
    }
    return this;
  }
  // Prisme vertical à partir d'un contour [[x,z],…] tourné dans le sens des angles croissants.
  prisme(pts, y, h, col, l = 0, haut = col, bas = true, pts2 = pts) {
    const N = pts.length; let cx = 0, cz = 0, dx = 0, dz = 0;
    for (let i = 0; i < N; i++) { cx += pts[i][0] / N; cz += pts[i][1] / N; dx += pts2[i][0] / N; dz += pts2[i][1] / N; }
    for (let i = 0; i < N; i++) {
      const p = pts[i], q = pts[(i + 1) % N], P = pts2[i], Q = pts2[(i + 1) % N];
      if (h > 0) {
        const tx = q[0] - p[0], tz = q[1] - p[1], L = Math.hypot(tx, tz) || 1, nx = tz / L, nz = -tx / L;
        const inc = ((p[0] - P[0]) * nx + (p[1] - P[1]) * nz) / h, k = 1 / Math.hypot(1, inc);
        this.quad([p[0], y, p[1]], [P[0], y + h, P[1]], [Q[0], y + h, Q[1]], [q[0], y, q[1]], nx * k, inc * k, nz * k, col, l);
      }
      if (haut !== null) { const n = this.p.length / 3; this.som(dx, y + h, dz, 0, 1, 0, haut, l); this.som(Q[0], y + h, Q[1], 0, 1, 0, haut, l); this.som(P[0], y + h, P[1], 0, 1, 0, haut, l); this.i.push(n, n + 1, n + 2); }
      if (bas) { const n = this.p.length / 3; this.som(cx, y, cz, 0, -1, 0, col, l); this.som(p[0], y, p[1], 0, -1, 0, col, l); this.som(q[0], y, q[1], 0, -1, 0, col, l); this.i.push(n, n + 1, n + 2); }
    }
    return this;
  }
  // Barre entre deux points quelconques.
  barre(a, b, e, col, l = 0) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), u = d.map((v) => v / L);
    let v = Math.abs(u[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; const cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], no = (p) => { const k = Math.hypot(...p); return p.map((x) => x / k); };
    const s = no(cr(u, v)); v = cr(s, u); const E = e / 2, c = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => [0, 1, 2].map((k) => (s[k] * i + v[k] * j) * E));
    for (let i = 0; i < 4; i++) {
      const p = c[i], q = c[(i + 1) % 4], n = no([p[0] + q[0], p[1] + q[1], p[2] + q[2]]), A = (o, k) => [o[0] + k[0], o[1] + k[1], o[2] + k[2]];
      const f1 = cr(u, [q[0] - p[0], q[1] - p[1], q[2] - p[2]]), sens = f1[0] * n[0] + f1[1] * n[1] + f1[2] * n[2] > 0;
      if (sens) this.quad(A(a, p), A(b, p), A(b, q), A(a, q), n[0], n[1], n[2], col, l); else this.quad(A(a, q), A(b, q), A(b, p), A(a, p), n[0], n[1], n[2], col, l);
    }
    return this;
  }
  get vide() { return !this.i.length; }
  // Petits détails rangés à la fin : de loin, on ne les dessine pas
  fin(o) { if (!this.i2) { this.i1 = this.i; this.i2 = []; } this.i = o ? this.i2 : this.i1; return this; }
  finir() {
    const g = new THREE.BufferGeometry(), N = this.p.length / 3; if (this.i2) { g.userData.loin = this.i1.length; this.i = this.i1.concat(this.i2); this.i1 = this.i2 = null; }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.n), 4, true));
    g.setAttribute('aCoul', new THREE.BufferAttribute(new Uint8Array(this.c), 4, true));
    g.setIndex(new THREE.BufferAttribute(N > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1));
    g.computeBoundingSphere(); this.p = this.n = this.c = this.i = null; return g;
  }
}
const BOULES = {};

// ---------------------------------------------------------------------------
//  Matériaux : un seul shader léger, partagé par presque tout le jeu.
// ---------------------------------------------------------------------------
export const U = {
  uInter: { value: 0.35 }, uNeon: { value: 0.3 }, uCourbe: { value: 0.00035 }, uTemps: { value: 0 }, uNuit: { value: 0 },
  uCiel: { value: new THREE.Color(0x9fd4ff) }, uSoleilDir: { value: new THREE.Vector3(0, 1, 0) }, uSoleilCoul: { value: new THREE.Color(1, 1, 1) },
  uInterCoul: { value: new THREE.Color(1, 0.86, 0.66) }, uEclair: { value: 0 },
};
export const PROJ = `
  vec4 mvPosition = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    mvPosition = instanceMatrix * mvPosition;
  #endif
  mvPosition = modelMatrix * mvPosition;
  mvPosition.y -= dot(mvPosition.xz, mvPosition.xz) * uCourbe;
  mvPosition = viewMatrix * mvPosition;
  gl_Position = projectionMatrix * mvPosition;`;

export function matiere({ sorte = '', transparent = false, double = false, extraV = '', extraVdecl = '', extraF = '', extraFdecl = '', eteint = 1 } = {}) {
  const m = new THREE.MeshLambertMaterial({ transparent, side: double ? THREE.DoubleSide : THREE.FrontSide });
  const perso = sorte === 'perso';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { uAllume: { value: eteint } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aCoul; varying vec3 vCoul; varying float vLueur; uniform float uCourbe, uTemps;
      ${perso ? 'attribute vec4 aAnim;' : ''} ${extraVdecl}`)
      .replace('#include <color_vertex>', `
      vec3 coul = aCoul.rgb; vLueur = aCoul.a; float teinte = 0.;
      #ifdef USE_INSTANCING_COLOR
        ${perso ? `
        if (aCoul.r > .98 && aCoul.g < .02 && aCoul.b > .98) { float h = fract(aAnim.z * 7.13); coul = h < .45 ? vec3(.97,.78,.62) : h < .7 ? vec3(.8,.56,.38) : h < .88 ? vec3(.5,.32,.21) : vec3(.93,.69,.5); }
        else if (aCoul.r < .02 && aCoul.g > .98 && aCoul.b > .98) { float h = fract(aAnim.z * 3.71); coul = h < .3 ? vec3(.16,.11,.09) : h < .55 ? vec3(.42,.24,.12) : h < .72 ? vec3(.9,.69,.31) : h < .85 ? vec3(.74,.31,.14) : vec3(.82,.82,.85); }
        else ` : ''}
        if (aCoul.r + aCoul.g + aCoul.b > 2.97) teinte = 1.;
      #endif
      vCoul = pow(coul, vec3(2.2));
      #ifdef USE_INSTANCING_COLOR
        if (teinte > .5) vCoul = instanceColor;
      #endif`)
      .replace('#include <begin_vertex>', `vec3 transformed = position;
      ${perso ? `
        float pas = sin(aAnim.x) * aAnim.y;
        if (position.y < .46) transformed.z += pas * sign(position.x) * (.46 - position.y) * 1.1;
        if (abs(position.x) > .2 && position.y > .4) { transformed.z -= pas * sign(position.x) * (.95 - position.y) * 1.1;
          if (aAnim.w > .01) { float k = aAnim.w * smoothstep(.95, .5, position.y); transformed.y += k * .95; transformed.z += k * .1; } }
        transformed.y += abs(cos(aAnim.x)) * aAnim.y * .06;` : ''} ${extraV}`)
      .replace('#include <project_vertex>', PROJ);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vCoul; varying float vLueur; uniform float uInter, uNeon, uTemps, uNuit, uAllume, uEclair; uniform vec3 uInterCoul; ${extraFdecl}`)
      .replace('#include <color_fragment>', 'diffuseColor.rgb *= vCoul;')
      .replace('#include <emissivemap_fragment>', `
        float lInt = clamp(vLueur * 2., 0., 1.), lNeon = clamp(vLueur * 2. - 1., 0., 1.);
        totalEmissiveRadiance += vCoul * (lInt * (1. - lNeon) * uInter * uInterCoul + lNeon * uNeon) * uAllume;
        ${extraF}`);
  };
  m.customProgramCacheKey = () => sorte + extraV + extraF + extraVdecl;
  return m;
}

// Vitrages : reflet du ciel sur les bords, intérieur visible de face, fenêtres allumées au loin la nuit.
export function matiereVerre() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...U, uLoin: { value: 1 } },
    vertexShader: `attribute vec4 aCoul; varying vec3 vC, vN, vP; varying vec2 vW; uniform float uCourbe;
      #include <fog_pars_vertex>
      void main() { vC = pow(aCoul.rgb, vec3(2.2)); vN = normalize(mat3(modelMatrix) * normal); vec4 mvPosition = modelMatrix * vec4(position, 1.); vP = mvPosition.xyz;
        vW = vec2(atan(position.x, position.z) * 6., position.y + aCoul.a * 200.); mvPosition.y -= dot(mvPosition.xz, mvPosition.xz) * uCourbe; mvPosition = viewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `varying vec3 vC, vN, vP; varying vec2 vW; uniform vec3 uCiel, uSoleilDir, uSoleilCoul; uniform float uNuit, uTemps;
      #include <common>
      #include <fog_pars_fragment>
      float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      void main() {
        vec3 V = normalize(cameraPosition - vP); float d = distance(cameraPosition, vP); vec3 N = normalize(vN);
        float f = pow(1. - abs(dot(V, N)), 3.); float loin = smoothstep(75., 150., d);
        vec3 R = reflect(-V, N); float s = pow(max(dot(R, uSoleilDir), 0.), 90.);
        vec3 ciel = uCiel * (0.55 + 0.6 * smoothstep(-.3, .7, R.y));
        vec3 c = mix(vC, ciel, .25 + .75 * f) ; float a = mix(.1, .72, f) + .06;
        vec2 cel = floor(vec2(vW.x * .8, vW.y / 3.)); float al = step(.38, h(cel)) * (0.7 + .5 * h(cel + 7.));
        vec3 lum = vec3(1., .74, .4) * al * 1.25; c = mix(c, mix(mix(vC * .5, ciel, .5), lum, uNuit), loin); a = mix(a, .94, loin);
        c += uSoleilCoul * s * 1.6; a = min(1., a + s);
        gl_FragColor = vec4(c, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}
