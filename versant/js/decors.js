// Decors : tremplins, rails, portes, balises, telecabine, village, arches.
import { T, U, HEAD, LIGHT, paths, clamp, lerp, ss, rng, altitude, champ, pdist } from './noyau.js';
import { mat } from './monde.js';

const C = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };
class Geo { // petit atelier de volumes colores ; e = lumiere, s = retient la neige, f = flottement
  constructor() { this.P = []; this.N = []; this.K = []; this.X = []; this.I = []; this.m = new T.Matrix4(); }
  at(x = 0, y = 0, z = 0, ry = 0, sc = 1) { this.m.makeRotationY(ry).setPosition(x, y, z); if (sc !== 1) this.m.scale(new T.Vector3(sc, sc, sc)); return this; }
  add(g, col, o = {}) { g.applyMatrix4(this.m); const n = this.P.length / 3, p = g.attributes.position, q = g.attributes.normal, c = C(col); for (let i = 0; i < p.count; i++) { this.P.push(p.getX(i), p.getY(i), p.getZ(i)); this.N.push(q.getX(i), q.getY(i), q.getZ(i)); this.K.push(...c); this.X.push(o.e || 0, o.s || 0, o.f ? o.f * (g.attributes.uv ? g.attributes.uv.getX(i) : 1) : 0); } if (g.index) for (const i of g.index.array) this.I.push(i + n); else for (let i = 0; i < p.count; i++) this.I.push(i + n); return this; }
  box(x, y, z, a, b, c, col, o) { const g = new T.BoxGeometry(a, b, c); if (o?.rx) g.rotateX(o.rx); if (o?.rz) g.rotateZ(o.rz); if (o?.ry) g.rotateY(o.ry); g.translate(x, y, z); return this.add(g, col, o); }
  cyl(x, y, z, r0, r1, h, col, o) { const g = new T.CylinderGeometry(r1, r0, h, o?.sg || 10); if (o?.rx) g.rotateX(o.rx); if (o?.rz) g.rotateZ(o.rz); g.translate(x, y, z); return this.add(g, col, o); }
  toit(x, y, z, w, h, l, ep, col, o) { for (const s of [-1, 1]) { const L = Math.hypot(w / 2, h), g = new T.BoxGeometry(L, ep, l); g.translate(-L / 2, ep / 2, 0); g.rotateZ(Math.atan2(h, w / 2)); if (s > 0) g.rotateY(Math.PI); g.translate(x, y + h, z); this.add(g, col, o); } return this; }
  pignon(x, y, z, w, h, l, col) { const s = new T.Shape([new T.Vector2(-w / 2, 0), new T.Vector2(w / 2, 0), new T.Vector2(0, h)]), g = new T.ExtrudeGeometry(s, { depth: l, bevelEnabled: false }); g.translate(x, y, z - l / 2); return this.add(g, col); }
  fin() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.N, 3)); g.setAttribute('aK', new T.Float32BufferAttribute(this.K, 3)); g.setAttribute('aX', new T.Float32BufferAttribute(this.X, 3)); g.setIndex(this.I); return g; }
}
const DV = HEAD + `attribute vec3 aK,aX;varying vec3 vN,vW,vK,vX,vL;void main(){mat4 M=modelMatrix;
#ifdef USE_INSTANCING
 M=M*instanceMatrix;
#endif
 vec4 w=M*vec4(position,1.);if(aX.z>0.){float a=uTime*7.+w.x*1.3+w.z*.9-aX.z*5.;w.xyz+=vec3(sin(a)*.12,sin(a*1.7)*.04,cos(a*.8)*.16)*aX.z;}
 vW=w.xyz;vL=position;vN=normalize(mat3(M)*normal);vK=aK;vX=aX;gl_Position=projectionMatrix*viewMatrix*w;}`;
const DF = HEAD + LIGHT + `varying vec3 vN,vW,vK,vX,vL;
 void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 a=vK;float t=texture2D(tD,vL.xz*.31+vL.y*.23).x;float bl=smoothstep(.55,.85,min(a.r,a.g));a*=mix(.9+.25*t,1.+.03*t,bl);if(vX.y>0.)a=mix(a,vec3(.9,.925,.95),smoothstep(.45,.75,n.y+t*.2)*vX.y);
 vec4 m=macro(vW.xz);float v=m.w*ombre(vW,n);float nl=clamp(dot(n,uSunDir),0.,1.);vec3 H=normalize(uSunDir+normalize(uCam-vW));vec3 c=a*(uSunCol*nl*v+ambiant(n)*mix(.6+.4*m.z,m.z*m.z,bl))+bl*vec3(.05,.12,.22)*uAmb*(1.-nl)*(.3+.7*v)*.5+uSunCol*v*pow(max(dot(n,H),0.),40.)*.08+a*lampe(vW,n);
 if(vX.x>0.)c+=vec3(1.,.62,.26)*vX.x*mix(.05,mix(1.5,2.3,uNight),uWarm);gl_FragColor=vec4(brume(c,vW),1.);}`;
const CHEV = '#ef4b36', VIDE = 'void main(){gl_FragColor=vec4(1.);}';

// pistes au choix : chacune a son depart, toutes rejoignent le village
export const PISTES = {
  glacier: { nom: 'Glacier', titre: 'Le Glacier', niv: 'Bleue', col: '#2f86ea', txt: 'Large et douce, idéale pour débuter.', ec: 24 },
  foret: { nom: 'Forêt', titre: 'La Forêt', niv: 'Rouge', col: '#ef4b36', txt: 'Courte et rapide, entre les sapins.', ec: 10 },
  main: { nom: 'Sommet', titre: 'Le Sommet', niv: 'Rouge', col: '#ef4b36', txt: 'La grande classique, du plus haut point au village.', ec: 17 },
  coul: { nom: 'Couloir', titre: 'Le Couloir', niv: 'Noire', col: '#14181f', txt: 'Étroit et raide, entre deux falaises.', ec: 10 },
  est: { nom: 'Snowpark', titre: 'Le Snowpark', niv: 'Freestyle', col: '#f59a1c', txt: 'Tremplins et rails à la suite, pour les figures.', ec: 7 },
};
const traces = {}; // trace complet d'une piste, raccord compris, un point tous les 24 m
export function trace(nom) {
  if (traces[nom]) return traces[nom]; let Q = paths[nom]; if (nom !== 'main') { const e = Q[Q.length - 1]; let i = 0, m = 1e9; paths.main.forEach((q, k) => { const d = Math.hypot(q[0] - e[0], q[1] - e[1]); if (d < m) { m = d; i = k; } }); Q = Q.concat(paths.main.slice(i + 2)); }
  const P = [Q[0]]; let r = 24, fin = 0, l = 0; for (let i = 1; i < Q.length; i++) { const a = Q[i - 1], b = Q[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]); let s = r; while (s <= d) { P.push([0, 1, 2].map(k => lerp(a[k], b[k], s / d))); s += 24; } r = s - d; if (!fin && b[1] < -2598) fin = l + d * (a[1] + 2598) / (a[1] - b[1]); l += d; }
  P.fin = fin; return traces[nom] = P;
}
export function sur(nom, dist, lat = 0) { // point a une distance donnee le long d'une piste
  const P = trace(nom), q = clamp(dist / 24, 0, P.length - 1.001), i = Math.floor(q), t = q - i, x = lerp(P[i][0], P[i + 1][0], t), z = lerp(P[i][1], P[i + 1][1], t), a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l;
  return { x: x - dz * lat, z: z + dx * lat, dx, dz, yaw: Math.atan2(-dx, -dz) };
}

// meme chose que sur(), mais en courbe lisse (Catmull-Rom) : sert au fleche, aux flocons, aux rivaux et a la carte
export function lisse(nom, dist, lat = 0, o = {}) {
  const P = trace(nom), q = clamp(dist / 24, 0, P.length - 1.001), i = Math.floor(q), t = q - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)];
  const f = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t), g = k => .5 * (c[k] - a[k] + 2 * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t + 3 * (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t);
  let dx = g(0), dz = g(1); const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; o.x = f(0) - dz * lat; o.z = f(1) + dx * lat; o.dx = dx; o.dz = dz; o.yaw = Math.atan2(-dx, -dz); return o;
}
// position d'un point par rapport a une piste : s = distance depuis le depart, lat = ecart (droite positive), i = segment, pour la recherche suivante
export function projete(nom, x, z, i0 = -1, r = {}) {
  const P = trace(nom), loin = P.length - 2, chercher = (a, b) => { let m = 1e12; for (let i = a; i <= b; i++) { const A = P[i], B = P[i + 1], dx = B[0] - A[0], dz = B[1] - A[1], L = dx * dx + dz * dz, t = clamp(((x - A[0]) * dx + (z - A[1]) * dz) / L), ex = x - A[0] - dx * t, ez = z - A[1] - dz * t, d = ex * ex + ez * ez; if (d < m) { m = d; r.i = i; r.s = (i + t) * 24; r.lat = (ez * dx - ex * dz) / Math.sqrt(L); } } r.d = Math.sqrt(m); };
  if (i0 >= 0) chercher(Math.max(0, i0 - 8), Math.min(loin, i0 + 16)); if (i0 < 0 || r.d > 130) chercher(0, loin); return r;
}

export class Decors {
  constructor() {
    this.group = new T.Group(); this.sh = new T.Group(); this.m = mat({ vertexShader: DV, fragmentShader: DF, side: T.DoubleSide }); this.dm = mat({ vertexShader: DV, fragmentShader: VIDE, side: T.DoubleSide });
    this.tremplins = []; this.rails = []; this.portes = []; this.obst = [];
    this.fTremplins(); this.fBalises(); this.fVillage(); this.fDepart(); this.fTelecabine(); this.lots = {}; for (const k in PISTES) this.fPiste(k);
  }
  poser(g, mats, ombre = 2, dyn) { let a, s; if (mats) { a = new T.InstancedMesh(g, this.m, mats.length); s = new T.InstancedMesh(g, this.dm, mats.length); mats.forEach((m, i) => { a.setMatrixAt(i, m); s.setMatrixAt(i, m); }); if (dyn) { a.frustumCulled = s.frustumCulled = false; s.instanceMatrix = a.instanceMatrix; } else { a.computeBoundingSphere(); s.computeBoundingSphere(); } } else { a = new T.Mesh(g, this.m); s = new T.Mesh(g, this.dm); } this.group.add(a); if (ombre !== false) { s.userData.cascade = ombre; this.sh.add(s); } return a; }

  // --- tremplins et modules
  fTremplins() {
    const L = [['main', 330, 0, 12, 2.7, 8], ['main', 760, 14, 13, 3.1, 8], ['main', 1240, -12, 12, 2.9, 8], ['main', 1720, 6, 14, 3.4, 9], ['main', 2230, -8, 12, 2.8, 8], ['main', 2680, 8, 14, 3.3, 9], ['main', 3150, -10, 13, 3.0, 8], ['main', 3560, 18, 11, 2.4, 7], ['main', 4010, -16, 13, 3.1, 8], ['main', 4520, 0, 16, 3.9, 11],
      ['coul', 520, 0, 12, 2.7, 8], ['coul', 1050, -6, 13, 3.1, 8], ['coul', 1580, 5, 14, 3.4, 8], ['foret', 380, 4, 12, 2.7, 7], ['foret', 900, -5, 13, 3.0, 7], ['foret', 1480, 0, 13, 3.2, 8],
      ...[[430, 14], [980, -16], [1560, 12], [2140, -14], [2720, 18], [3300, -12], [3880, 14], [4460, -10], [5020, 6]].map(([d, l], i) => ['glacier', d, l, 12 + i % 3, 2.6 + i % 3 * .25, 10]),
      ...[330, 620, 980, 1300, 1680, 2020, 2400, 2740, 3120, 3460, 3860, 4200, 4620].map((d, i) => ['est', d, [0, 5, -5][i % 3], 12 + i % 3, 2.8 + i % 3 * .35, 8])];
    const g = new Geo();
    for (const [n, d, lat, len, H, W] of L) {
      const o = { ...sur(n, d, lat), len, H, W }; this.tremplins.push(o); const nu = 18, nw = 10, P = [], I = [], Kc = [], col = C('#f4f7fa'), blu = C('#2f6fd0');
      const pt = (u, w) => { const k = Math.min(1, (W / 2 + 1.3 - Math.abs(w)) / 1.3), x = o.x + o.dx * u - o.dz * w, z = o.z + o.dz * u + o.dx * w; return [x, altitude(x, z) + this.prof(o, u) * clamp(k) + (k <= 0 ? -.4 : .015), z]; };
      for (let i = 0; i <= nu; i++) for (let j = 0; j <= nw; j++) { const u = -len + len * i / nu, w = (j / nw * 2 - 1) * (W / 2 + 1.3); P.push(...pt(u, w)); const bord = i >= nu - 1 || (Math.abs(Math.abs(w) - W / 2) < .7 && i > nu * .4); Kc.push(...(bord ? blu : col)); }
      for (let i = 0; i < nu; i++) for (let j = 0; j < nw; j++) { const a = i * (nw + 1) + j, b = a + nw + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
      const n0 = P.length / 3; for (let j = 0; j <= nw; j++) { const w = (j / nw * 2 - 1) * (W / 2 + 1.3), a = pt(0, w); P.push(...a); Kc.push(...col); const x = o.x - o.dz * w + o.dx * .5, z = o.z + o.dx * w + o.dz * .5; P.push(x, altitude(x, z) - .5, z); Kc.push(...col); } for (let j = 0; j < nw; j++) { const a = n0 + j * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); const base = g.P.length / 3; for (let i = 0; i < P.length / 3; i++) { const N = q.attributes.normal, s = N.getY(i) < 0 ? -1 : 1; g.P.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); g.N.push(N.getX(i) * s, N.getY(i) * s, N.getZ(i) * s); g.K.push(Kc[i * 3], Kc[i * 3 + 1], Kc[i * 3 + 2]); g.X.push(0, 0, 0); } for (const i of I) g.I.push(i + base);
      for (const s of [-1, 1]) { const x = o.x - o.dz * s * (W / 2 + 1.7), z = o.z + o.dx * s * (W / 2 + 1.7), y = altitude(x, z); g.at(x, y, z, o.yaw); g.cyl(0, 1.5, 0, .025, .025, 3, '#d9dde2'); const f = new T.PlaneGeometry(.75, 1.5, 6, 1); f.translate(.4, 2.2, 0); g.add(f, s > 0 ? '#ef4b36' : '#1f7fc4', { f: 1 }); }
    }
    for (const [n, d, lat, len] of [['main', 3760, -14, 14], ['main', 4230, 12, 16], ['main', 2470, 16, 13], ['foret', 1180, 9, 12], ['est', 800, -7, 13], ['est', 1500, 7, 14], ['est', 2220, -6, 15], ['est', 2940, 7, 14], ['est', 3660, -7, 16], ['est', 4400, 6, 14]]) {
      const a = sur(n, d, lat), o = { ...a, len, h: .62 }; o.x2 = o.x + o.dx * len; o.z2 = o.z + o.dz * len; o.y1 = altitude(o.x, o.z) + .62; o.y2 = altitude(o.x2, o.z2) + .7; this.rails.push(o); const mx = (o.x + o.x2) / 2, mz = (o.z + o.z2) / 2, p = Math.atan2(o.y2 - o.y1, len); g.at(mx, (o.y1 + o.y2) / 2, mz, o.yaw); g.box(0, -.05, 0, .42, .1, len / Math.cos(p), '#ef4b36', { rx: p }); g.box(0, .012, 0, .3, .03, len / Math.cos(p), '#d5dbe0', { rx: p }); for (const t of [-.4, 0, .4]) g.box(0, -.5 + Math.sin(p) * -t * -len, -t * len, .14, .9, .14, '#2a2f36');
      const r = { x: o.x - o.dx * .15, z: o.z - o.dz * .15, dx: o.dx, dz: o.dz, yaw: o.yaw, len: 4.5, H: .66, W: 1.6 }; this.tremplins.push(r); const P = new T.PlaneGeometry(1.7, 4.5, 1, 8); P.rotateX(-Math.PI / 2); const q = P.attributes.position; for (let i = 0; i < q.count; i++) { const w = q.getX(i), u = -2.25 - q.getZ(i), x = r.x + r.dx * u - r.dz * w, z = r.z + r.dz * u + r.dx * w; q.setXYZ(i, x, altitude(x, z) + this.prof(r, u) + .02, z); } P.computeVertexNormals(); g.m.identity(); g.add(P, '#f4f7fa');
    }
    this.poser(g.fin());
    this.gT = new Map(); this.tremplins.forEach(t => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = (Math.floor(t.x / 40) + i) * 4096 + Math.floor(t.z / 40) + j; (this.gT.get(k) || this.gT.set(k, []).get(k)).push(t); } });
  }
  prof(o, u) { const t = Math.max(0, (u + o.len) / o.len); return o.H * Math.pow(t, 1.75); }
  // ext : prolonge virtuellement le tremplin au-dela de la levre, pour que la pente y reste juste
  sol(x, z, ext) { let h = altitude(x, z); const l = this.gT.get(Math.floor(x / 40) * 4096 + Math.floor(z / 40)); if (l) for (const o of l) { const X = x - o.x, Z = z - o.z, u = X * o.dx + Z * o.dz; if (u > (ext === o ? 2 : 0) || u < -o.len) continue; const w = Math.abs(-X * o.dz + Z * o.dx), k = clamp((o.W / 2 + 1.3 - w) / 1.3); if (k > 0) h += this.prof(o, u) * k; } return h; }
  sousPied(x, z) { const l = this.gT.get(Math.floor(x / 40) * 4096 + Math.floor(z / 40)); if (l) for (const o of l) { const X = x - o.x, Z = z - o.z, u = X * o.dx + Z * o.dz; if (u <= 0 && u >= -o.len && Math.abs(-X * o.dz + Z * o.dx) < o.W / 2 + 1.3) return o; } return null; }

  // --- portes et balises
  fPiste(k) { // portes, arche et drapeaux propres a une piste : seuls ceux de la piste choisie sont montres
    const I = PISTES[k], g0 = this.group.children.length, s0 = this.sh.children.length, L = trace(k).fin, portes = [], M = [[], []]; let i = 0;
    const mk = col => { const g = new Geo(); for (const s of [-1, 1]) { g.at(s * 5.5, 0, 0); g.cyl(-.4, .9, 0, .022, .022, 2.2, '#e8ebee', { sg: 6 }); g.cyl(.4, .9, 0, .022, .022, 2.2, '#e8ebee', { sg: 6 }); const f = new T.PlaneGeometry(.8, .62, 5, 1); f.translate(0, 1.5, 0); g.add(f, col, { f: .35 }); } return g.fin(); };
    for (let d = 165; d < L - 200; d += 172) { const q = sur(k, d); if (this.tremplins.some(t => Math.hypot(t.x - q.x, t.z - q.z) < 34)) continue; const o = sur(k, d, (i % 2 ? 1 : -1) * (i % 3 ? I.ec * (.5 + .5 * ((i * 7 % 5) / 4)) : 2.2)); // une porte sur trois est sur le trace, les autres se meritent
      o.y = altitude(o.x, o.z); portes.push(o); M[i % 2].push(new T.Matrix4().makeRotationY(o.yaw).setPosition(o.x, o.y - .1, o.z)); i++; }
    this.poser(mk(I.col), M[0]); this.poser(mk(k === 'main' || k === 'foret' ? '#1c63c9' : '#ef3f2c'), M[1]);
    const o = sur(k, 26), alt = Math.round(altitude(sur(k, 2).x, sur(k, 2).z)); this.arche(o, I.titre.toUpperCase(), alt + ' m', I.col);
    if (k !== 'main') { const g = new Geo(); for (const s of [-1, 1]) for (let j = 0; j < 4; j++) { const q = sur(k, 30 + j * 9, s * (13 + j * 2.2)); g.at(q.x, altitude(q.x, q.z) - .3, q.z, q.yaw); g.cyl(0, 2.2, 0, .035, .03, 4.6, '#d9dde2', { sg: 6 }); const f = new T.PlaneGeometry(1.5, .95, 7, 1); f.translate(.77, 3.9, 0); g.add(f, j % 2 ? '#f3f5f7' : I.col, { f: 1.2 }); } this.poser(g.fin()); }
    // panneaux a chevrons a l'exterieur des grands virages, tournes vers le skieur qui arrive
    const pan = sd => { const g = new Geo(); g.at(); for (const s of [-1, 1]) g.cyl(s * .85, .7, 0, .04, .04, 2, '#8d959d', { sg: 6 }); g.box(0, 1.55, 0, 2.5, 1.25, .06, '#f3f5f7', { s: .5 }); for (const x of [-.72, 0, .72]) for (const b of [-1, 1]) g.box(x * sd + sd * .02, 1.55 + b * .23, .045, .2, .62, .03, CHEV, { rz: sd * b * .72 }); return g.fin(); }, V = [[], []], hw = { main: 33, coul: 21, foret: 25, est: 24, glacier: 44 }[k], cap = d => sur(k, d).yaw, ec = (a, b) => { let e = a - b; while (e > Math.PI) e -= 6.28318; while (e < -Math.PI) e += 6.28318; return e; };
    for (let d = 120, libre = 0; d < L - 160; d += 24) { const v = ec(cap(d + 72), cap(d - 24)); if (Math.abs(v) < .27 || d < libre) continue; const sd = v > 0 ? -1 : 1; for (let j = 0; j < 3; j++) { const q = sur(k, d + 14 + j * 22, -sd * hw); if (champ(pdist, q.x, q.z) < hw - 9) continue; V[sd > 0 ? 1 : 0].push(new T.Matrix4().makeRotationY(sur(k, d - 20 + j * 22).yaw).setPosition(q.x, altitude(q.x, q.z) - .1, q.z)); } libre = d + 170; } V.forEach((m, i) => m.length && this.poser(pan(i ? 1 : -1), m)); this.nPan = (this.nPan || 0) + V[0].length + V[1].length;
    this.lots[k] = { portes, g: this.group.children.slice(g0), s: this.sh.children.slice(s0) };
  }
  choisir(k) { for (const n in this.lots) { const v = n === k; this.lots[n].g.forEach(o => o.visible = v); this.lots[n].s.forEach(o => o.userData.on = v); } this.portes = this.lots[k].portes; }
  fBalises() { const hw = { main: 37, coul: 24, foret: 28, est: 27, glacier: 50 }; for (const n in paths) { const M = [], g = new Geo(), c = PISTES[n].col; g.cyl(0, .8, 0, .04, .04, 1.9, c, { sg: 6 }); g.cyl(0, 1.62, 0, .044, .044, .28, n === 'coul' ? '#f3f5f7' : '#16181c', { sg: 6 }); for (let d = 30; d < paths[n].length * 24 - 60; d += 46) for (const s of [-1, 1]) { const o = sur(n, d, s * hw[n]); if (champ(pdist, o.x, o.z) < hw[n] - 5) continue; M.push(new T.Matrix4().makeRotationY(d).setPosition(o.x, altitude(o.x, o.z) - .1, o.z)); } this.poser(g.fin(), M, 0); } }
  texte(t, sous, w, h, bg, fg) { const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `italic 800 ${c.height * .56}px "Barlow Condensed","Arial Narrow",sans-serif`; x.fillText(t, 512, c.height * (sous ? .4 : .54)); if (sous) { x.font = `600 ${c.height * .22}px "Barlow Condensed","Arial Narrow",sans-serif`; x.fillText(sous, 512, c.height * .82); }
    const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; return new T.Mesh(new T.PlaneGeometry(w, h), mat({ side: T.DoubleSide, uniforms: { t: { value: tx } }, vertexShader: 'varying vec2 vU;varying vec3 vN,vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: HEAD + LIGHT + `varying vec2 vU;varying vec3 vN,vW;uniform sampler2D t;void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec2 u=vU;if(!gl_FrontFacing)u.x=1.-u.x;vec3 a=texture2D(t,u).rgb;vec4 m=macro(vW.xz);gl_FragColor=vec4(brume(a*(uSunCol*clamp(dot(n,uSunDir)*.7+.3,0.,1.)*m.w+uAmb*1.1)+a*uNight*.35+a*lampe(vW,n),vW),1.);}` })); }
  arche(o, t, sous, col) { const y = altitude(o.x, o.z), g = new Geo().at(o.x, y - .5, o.z, o.yaw), A = new T.TorusGeometry(7.2, .72, 14, 40, Math.PI); A.scale(1.15, .92, 1); g.add(A, col, { s: .55 }); for (const s of [-1, 1]) { g.cyl(s * 8.28, .1, 0, 1, .8, .6, '#23262c'); for (let i = 1; i < 9; i++) { g.cyl(s * (8.6 + i * 1.8), .85, i * .5 - 1, .03, .03, 1.5, '#d7dce1', { sg: 6 }); g.box(s * (9.5 + i * 1.8), .95, i * .5 - .75, 1.8, .9, .03, i % 2 ? col : '#f3f5f7', { ry: -s * .27 }); } } const b = this.texte(t, sous, 8.4, 1.9, '#14233a', '#ffffff'); b.position.set(o.x, y + 4.5, o.z); b.rotation.y = o.yaw; this.group.add(b); this.poser(g.fin()); }

  // --- depart, village
  fDepart() {
    const y = altitude(180, 2745);
    const g = new Geo().at(196, y - .4, 2752, -.5); g.box(0, .7, 0, 9, 1.8, 6.4, '#6b6660'); g.box(0, 2.6, 0, 8.6, 2.6, 6, '#5b3a22'); g.pignon(0, 3.9, 0, 8.6, 2.2, 6, '#4d3220'); g.toit(0, 3.85, 0, 10.6, 2.65, 8, .18, '#3a2a1f'); g.toit(0, 4.05, 0, 10.4, 2.6, 7.8, .42, '#f3f6f9'); for (const x of [-2.6, 0, 2.6]) { g.box(x, 2.7, 3.03, 1.1, 1.1, .08, '#3b2417'); g.box(x, 2.7, 3.06, .9, .9, .08, '#ffd9a0', { e: 1 }); } g.box(-2.8, 6.1, -1, .8, 2.2, .8, '#6b6660', { s: 1 });
    g.at(168, y - .3, 2752, .4); g.cyl(0, 1.6, 0, .06, .06, 3.4, '#5b3a22'); [['#1c63c9', 2.9, .3], ['#ef3f2c', 2.45, -.25], ['#16181c', 2.0, .12]].forEach(([c, Y, r]) => g.box(.55, Y, 0, 1.7, .34, .05, c, { ry: r, s: .6 }));
    for (let i = 0; i < 7; i++) { g.at(188 + i * 2.5, y - .3, 2759 - i * .2); g.cyl(0, 2.4, 0, .035, .03, 5, '#d9dde2', { sg: 6 }); const f = new T.PlaneGeometry(1.5, .95, 7, 1); f.translate(.77, 4.3, 0); g.add(f, ['#ef4b36', '#f3f5f7', '#1c63c9', '#f5b819'][i % 4], { f: 1.2 }); } this.poser(g.fin()); this.obst.push({ x: 196, z: 2752, r: 5.4, h: 6 });
  }
  fVillage() {
    this.arche({ x: 0, z: -2600, yaw: 0, dx: 0, dz: -1 }, 'ARRIVÉE', '1562 m', '#1f7fc4');
    const chalet = (k) => { const g = new Geo().at(), w = [9, 11, 8][k], l = [11, 13, 9][k], h = [5, 6.4, 4.4][k], bois = ['#6e4426', '#54351f', '#7d5230'][k]; g.box(0, .6, 0, w, 3, l, '#8b857c'); g.box(0, 2 + h / 2, 0, w - .2, h, l - .2, bois); g.pignon(0, 2 + h, 0, w - .2, w * .3, l - .2, bois); g.toit(0, 1.85 + h, 0, w + 2.6, w * .36, l + 2.4, .2, '#33241a'); g.toit(0, 2.05 + h, 0, w + 2.5, w * .355, l + 2.3, .55, '#f5f8fb'); g.box(w * .22, 3.4 + h, -l * .2, .9, 3, .9, '#7b756c', { s: 1 });
      for (const s of [-1, 1]) { g.box(0, 2.3 + h * .42, s * (l / 2 + .55), w + .4, .14, 1.2, '#4a2f1c', { s: .8 }); g.box(0, 2.85 + h * .42, s * (l / 2 + 1.1), w + .4, .75, .07, '#8a5a34'); for (let f = 0; f < 2; f++) for (let i = 0; i < 3; i++) { const x = (i - 1) * w * .29, y = 3 + f * h * .46; g.box(x, y, s * (l / 2 - .06), 1.35, 1.3, .1, '#efe7da'); g.box(x, y, s * (l / 2 - .03), 1.05, 1.02, .1, '#4a3b2c', { e: ((i * 7 + f * 3 + k) % 4) ? 1 : .1 }); } for (let i = 0; i < 3; i++) { const z = (i - 1) * l * .27; g.box(s * (w / 2 - .08), 3 + (i % 2) * .1, z, .1, 1.2, 1.2, '#4a3b2c', { e: i === 1 ? .15 : 1 }); } } return g.fin(); };
    const r = rng(31), M = [[], [], []], pris = []; for (let e = 0; e < 900 && pris.length < 46; e++) { const a = r() * 6.283, d = 85 + r() * 260, x = Math.cos(a) * d * 1.15, z = -2790 + Math.sin(a) * d; if (Math.abs(x) < 52 && z > -2790) continue; if (z > -2520 && Math.abs(x) < 90) continue; if (pris.some(p => Math.hypot(p[0] - x, p[1] - z) < 23)) continue; const y = Math.min(altitude(x - 5, z - 5), altitude(x + 5, z + 5), altitude(x + 5, z - 5), altitude(x - 5, z + 5)); if (Math.max(altitude(x - 5, z - 5), altitude(x + 5, z + 5)) - y > 5.5) continue; pris.push([x, z]); const k = Math.floor(r() * 3), s = .9 + r() * .3; M[k].push(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), (r() - .5) * .9 + (r() < .3 ? 1.57 : 0)), new T.Vector3(s, s, s))); this.obst.push({ x, z, r: 7 * s, h: 9 }); }
    M.forEach((m, k) => m.length && this.poser(chalet(k), m)); this.pris = pris;
    const x = -62, z = -2735, y = altitude(x, z), g = new Geo().at(x, y - .5, z, .3); g.box(0, 4, 0, 9, 8, 18, '#e9e3d6'); g.pignon(0, 8, 0, 9, 4.5, 18, '#e9e3d6'); g.toit(0, 7.9, 0, 11, 5.4, 19, .5, '#f5f8fb'); g.box(0, 8, 11, 5, 17, 5, '#e2dbcc'); g.cyl(0, 23, 11, 3.6, .05, 13, '#4c5a55', { sg: 4, s: .5 }); g.box(0, 13.6, 13.55, 1.2, 2, .1, '#4a3b2c', { e: 1 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.box(s * 4.52, 4.6, -6 + i * 3.6, .08, 3, 1, '#4a3b2c', { e: 1 }); this.poser(g.fin()); this.obst.push({ x, z, r: 9, h: 20 });
  }

  // --- telecabine
  fTelecabine() {
    const A = [-95, -2560], B = [232, 2790], L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = 268, P = []; for (let i = 0; i <= n; i++) { const t = i / n, x = lerp(A[0], B[0], t), z = lerp(A[1], B[1], t); P.push([t * L, altitude(x, z) + (i === 0 || i === n ? 7 : 15)]); }
    const H = []; for (const p of P) { while (H.length > 1) { const [a, b] = [H[H.length - 2], H[H.length - 1]]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= 0) H.pop(); else break; } H.push(p); }
    const Q = [H[0]]; for (let i = 1; i < H.length; i++) if (H[i][0] - Q[Q.length - 1][0] > 70 || i === H.length - 1) Q.push(H[i]); this.cab = { A, B, L, Q }; const ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L, yaw = Math.atan2(-ux, -uz), g = new Geo();
    const y = s => { let i = 1; while (i < Q.length - 1 && Q[i][0] < s) i++; const a = Q[i - 1], b = Q[i], t = clamp((s - a[0]) / (b[0] - a[0])), d = b[0] - a[0]; return lerp(a[1], b[1], t) - 4 * t * (1 - t) * d * d * .000032; }; this.cabY = y;
    for (const [s, h] of Q) { const x = A[0] + ux * s, z = A[1] + uz * s, g0 = altitude(x, z), Hh = h - g0; g.at(x, g0, z, yaw); if (s < 1 || s > L - 1) { g.box(0, 2, 0, 15, 6, 17, '#7a7f86', { s: 1 }); g.box(0, 6.5, 0, 17, 3.4, 20, '#c9ced4', { s: 1 }); g.box(0, 6.6, 0, 17.1, 1.1, 20.1, '#35414f', { e: .5 }); } else { g.cyl(0, Hh / 2 - 1, 0, .75, .42, Hh + 2, '#8d959d', { sg: 12 }); g.box(0, Hh + .2, 0, 9.4, .45, .6, '#8d959d', { s: 1 }); for (const sd of [-1, 1]) g.box(sd * 4.2, Hh - .1, 0, .25, .3, 4.2, '#2c3239'); } }
    g.m.identity(); const cb = []; for (const sd of [-1, 1]) { let p = null; for (let s = 0; s <= L; s += 16) { const c = [A[0] + ux * s - uz * sd * 4.2, y(s), A[1] + uz * s + ux * sd * 4.2]; if (p) { const d = new T.Vector3(c[0] - p[0], c[1] - p[1], c[2] - p[2]), t = new T.CylinderGeometry(.045, .045, d.length(), 4, 1, true); t.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); t.translate((p[0] + c[0]) / 2, (p[1] + c[1]) / 2, (p[2] + c[2]) / 2); cb.push(t); } p = c; } } for (const t of cb) g.add(t, '#1d2126'); const m = this.poser(g.fin(), null, 1); m.frustumCulled = false;
    const c = new Geo().at(); c.box(0, -2.9, 0, 1.75, 1.0, 2.3, '#ef4b36'); c.box(0, -1.95, 0, 1.7, 1.0, 2.25, '#24303c', { e: .35 }); c.box(0, -1.36, 0, 1.8, .2, 2.35, '#e9edf0', { s: 1 }); for (const a of [-1, 1]) for (const b of [-1, 1]) c.box(a * .84, -1.95, b * 1.1, .09, 1.05, .09, '#ef4b36'); c.box(0, -.65, 0, .1, 1.4, .1, '#4a525a'); c.box(0, 0, 0, .3, .22, .8, '#4a525a'); this.nc = 2 * Math.floor(L / 118); this.cabines = this.poser(c.fin(), Array.from({ length: this.nc }, () => new T.Matrix4()), 1, true); this.cabYaw = yaw;
  }
  anime(t) { const { A, L } = this.cab, ux = (this.cab.B[0] - A[0]) / L, uz = (this.cab.B[1] - A[1]) / L, m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), one = new T.Vector3(1, 1, 1), p = new T.Vector3(), h = this.nc / 2; for (let i = 0; i < this.nc; i++) { const sd = i < h ? 1 : -1, s0 = ((i % h) * L / h + t * 6) % L, s = sd > 0 ? s0 : L - s0; p.set(A[0] + ux * s - uz * sd * 4.2, this.cabY(s) - .1, A[1] + uz * s + ux * sd * 4.2); q.setFromEuler(e.set(0, this.cabYaw, Math.sin(t * .8 + i) * .035, 'YXZ')); this.cabines.setMatrixAt(i, m.compose(p, q, one)); } this.cabines.instanceMatrix.needsUpdate = true; }
}
