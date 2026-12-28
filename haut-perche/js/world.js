// ===== Monde 3D : îles, murs, sols, toits, ciel, météo, particules, caméra, vignettes =====
const canvas = document.getElementById('view'), CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, .5, 260); scene.fog = new THREE.Fog('#dfe9ee', 400, 900);
const hemi = new THREE.HemisphereLight('#dff4ff', '#e6b98f', 1.5), sun = new THREE.DirectionalLight('#fff1d6', 3); scene.add(hemi, sun, sun.target);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 16, bottom: -16, near: 1, far: 80 }); sun.target.position.set(W / 2, 0, D / 2);
const bulbs = Array.from({ length: 6 }, () => { const l = new THREE.PointLight('#ffc37a', 0, 8, 1.6); l.position.y = -50; scene.add(l); return l; });
const [gStatic, gFloor, gWalls, gRoof, gObjs, gSims, gFx, gFinds] = Array.from({ length: 8 }, () => { const g = new THREE.Group(); scene.add(g); return g; });

const V = { az: .62, el: .72, dist: 40, tx: W / 2, tz: D / 2 + .5, ty: 0, walls: 1, taz: .62, tel: .72, tdist: 40 };
let night = 0, indoor = new Uint8Array(W * D), animT = 0;
const idx = (x, z) => z * W + x, inb = (x, z) => x >= 0 && z >= 0 && x < W && z < D;
const biome = () => BIOMES[S && (S.isle ? ISLES[S.isle].b : S.biome)] ? (S.isle ? ISLES[S.isle].b : S.biome) : 'prairie';
// une île lunaire ignore la pluie, le Grand Nord la change en neige…
const fitWeather = k => { const b = biome(); return b == 'lune' ? 'sun' : b == 'nordique' && (k == 'rain' || k == 'storm') ? 'snow' : b == 'tropical' && k == 'snow' ? 'rain' : (b == 'desert' || b == 'savane') && (isWet(k) || k == 'fog') ? 'sun' : b == 'volcan' && k == 'snow' ? 'cloud' : k; };

function dispose(g) { const keep = new Set(Object.values(gcache)); g.traverse(o => { if (o.geometry && !keep.has(o.geometry)) o.geometry.dispose(); }); g.clear(); }

// ----- Île et décor -----
let season = -1, clouds = [], isles = [], taxi;
function rockRing(w, d, layers, depth, col, y0, seed) {
  const N = 40, P = [], C = [], pts = [];
  for (let k = 0; k <= layers; k++) {
    const t = k / layers, s = 1 - Math.pow(t, 1.7) * .9, row = [];
    for (let i = 0; i < N; i++) {
      const a = i / N * 6.2832, c = Math.cos(a), n = Math.sin(a), e = .42, r = k ? 1 + (Math.sin(i * 1.7 + k * 2.1 + seed) + Math.sin(i * 3.1 + k + seed)) * .05 : 1;
      row.push([Math.sign(c) * Math.pow(Math.abs(c), e) * w / 2 * s * r, y0 - t * depth - (k ? Math.sin(i * 2.3 + k) * .35 : 0), Math.sign(n) * Math.pow(Math.abs(n), e) * d / 2 * s * r]);
    }
    pts.push(row);
  }
  const base = new THREE.Color(col), dk = new THREE.Color('#5b3f6b');
  for (let k = 0; k < layers; k++) for (let i = 0; i < N; i++) {
    const a = pts[k][i], b = pts[k][(i + 1) % N], c = pts[k + 1][i], d2 = pts[k + 1][(i + 1) % N];
    const cl = base.clone().lerp(dk, k / layers * .8 + ((i * 7 + k * 3) % 5) * .035);
    for (const p of [a, b, c, b, d2, c]) { P.push(...p); C.push(cl.r, cl.g, cl.b); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, flatShading: true, side: THREE.DoubleSide })); return m;
}
function slab(w, d, y, h, col) {
  const s = new THREE.Shape(), N = 60;
  for (let i = 0; i <= N; i++) { const a = i / N * 6.2832, c = Math.cos(a), n = Math.sin(a), e = .42, x = Math.sign(c) * Math.pow(Math.abs(c), e) * w / 2, z = Math.sign(n) * Math.pow(Math.abs(n), e) * d / 2; i ? s.lineTo(x, z) : s.moveTo(x, z); }
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: col, roughness: .95 }));
  m.rotation.x = Math.PI / 2; m.position.y = y; m.receiveShadow = true; return m;
}
const curLeaf = () => { const b = biome(), se = SAISONS[Math.max(0, season)]; return { tropical: '#4fb35a', desert: '#7a9e4b', nordique: '#dbe9ea', foret: '#3f8f55', lune: '#9fe3d4', bonbon: '#ff9fc4', volcan: '#ff7a3c', savane: '#9aa84a', cerisier: '#ffb3cf', automne: '#f0803a' }[b] || se.leaf; };
// arbre du pourtour, selon le type d'île
function wildTree(b, k, x, z, i, leaf) {
  const h = .7 + (i * 37 % 10) / 22, s = 1 + (i % 3) * .14;
  if (k == 'foret') k = i % 3 ? 'pine' : 'rond';
  if (k == 'palm') { for (let j = 0; j < 5; j++) b.cyl(x + j * j * .018, j * .42, z, .1 - j * .009, .12 - j * .009, .44, j % 2 ? '#b98352' : '#a87444', { seg: 8 }); const tx = x + .4, ty = 2.12; for (let j = 0; j < 7; j++) { const a = j / 7 * 6.283; b.ext('leaf', tx + Math.cos(a) * .5, ty + .02, z + Math.sin(a) * .5, .62, .03, j % 2 ? leaf : shade(leaf, -.14), { rx: 1.5708, rz: 0, ry: 0, sx: .5 }); b.sph(tx + Math.cos(a) * .85, ty - .1, z + Math.sin(a) * .85, .2, shade(leaf, -.1), { sy: .3 }); } b.sph(tx, ty, z, .15, '#7a4b2c').sph(tx + .13, ty - .1, z + .08, .09, '#8a5a3c'); return; }
  if (k == 'cactus') { const g = i % 2 ? '#4f9e58' : '#5fae5c'; b.cyl(x, 0, z, .17, .2, 1.1 * s, g, { seg: 10 }).sph(x, 1.1 * s, z, .17, g).cyl(x + .28, .5, z, .09, .1, .5, g, { seg: 8 }).sph(x + .28, 1, z, .09, g).cyl(x + .16, .5, z, .08, .08, .2, g, { rz: 1.57, seg: 8 }).sph(x, 1.26 * s, z, .07, '#ff8fb4'); return; }
  if (k == 'pine') { b.cyl(x, 0, z, .09, .13, .5, '#7a4b34', { seg: 7 }); for (let j = 0; j < 4; j++) b.cyl(x, .35 + j * .46, z, 0, (.78 - j * .16) * s, .72, j % 2 ? leaf : shade(leaf, biome() == 'nordique' ? -.12 : -.16), { seg: 9 }); return; }
  if (k == 'lune') { b.cyl(x, 0, z, .45 * s, .62 * s, .2, '#a9a4bd', { seg: 14 }).cyl(x, .15, z, .3 * s, .36 * s, .06, '#7f7a99', { seg: 14 }); if (i % 2) b.cyl(x + .5, 0, z + .3, .0, .1, .5, '#8ff0ff', { seg: 6, glow: 1 }).cyl(x + .66, 0, z + .24, .0, .07, .3, '#b7a6e8', { seg: 6, glow: 1, rz: -.3 }); return; }
  if (k == 'lolly') { const c = COLS[[0, 1, 2, 6, 11][i % 5]]; b.cyl(x, 0, z, .05, .05, 1.2 * s, WHITE, { seg: 8 }).cyl(x, 1.1 * s, z - .07, .48, .48, .14, c, { rx: 1.5708, seg: 24 }).tor(x, 1.1 * s + .07, z + .02, .3, .05, WHITE).tor(x, 1.1 * s + .07, z + .02, .12, .04, WHITE); return; }
  if (k == 'baobab') { b.cyl(x, 0, z, .26, .38, 1.5 * s, '#a87a55', { seg: 10 }); for (let j = 0; j < 5; j++) { const a = j * 1.2566; b.cyl(x + Math.cos(a) * .25, 1.35 * s, z + Math.sin(a) * .25, .04, .08, .6, '#a87a55', { rz: -Math.cos(a) * .9, rx: Math.sin(a) * .9, seg: 6 }).blob(x + Math.cos(a) * .6, 1.85 * s, z + Math.sin(a) * .6, .42, j % 2 ? leaf : shade(leaf, -.12), { sy: .45 }); } return; }
  if (k == 'braise') { b.cyl(x, 0, z, .14, .5 * s, .75 * s, '#4a3a44', { seg: 7 }).cyl(x, .7 * s, z, .08, .15, .1, '#ff7a3c', { seg: 7, glow: 1 }).blob(x + .5, .1, z + .3, .22, '#5d4a55').blob(x - .4, .08, z + .4, .16, '#ff8a3c', { sy: .5 }); return; }
  b.cyl(x, 0, z, .09, .14, h, '#8a5a3c', { seg: 8 }).blob(x, h + .55, z, .75 + (i % 3) * .12, leaf).blob(x + .35, h + .25, z + .25, .45, shade(leaf, -.13));
}
function buildStatic(si) {
  season = si; const se = SAISONS[si], bk = biome(), Bm = BIOMES[bk], grass = Bm.grass || se.grass, rockc = Bm.rock, leaf = curLeaf(); dispose(gStatic); clouds = []; isles = []; const cx = W / 2, cz = D / 2 + .3;
  const top = slab(W + 5, D + 4.4, -.03, .5, grass); top.position.x = cx; top.position.z = cz; gStatic.add(top); const rock = rockRing(W + 5, D + 4.4, 7, 12, rockc, -.5, 1); rock.position.set(cx, 0, cz); gStatic.add(rock);
  const b = new Build(), way = { tropical: ['#d9b27c', '#c39a63'], desert: ['#d9a26a', '#c78d57'], lune: ['#a9a4bd', '#8f8aa8'], bonbon: ['#fff3f6', '#ffb3cb'], volcan: ['#7d6a72', '#5d4a55'], savane: ['#c9965a', '#b07f48'], foret: ['#b08a68', '#987252'] }[bk] || ['#efe6d8', '#d6cbb9'];
  b.box(cx, -.03, 17, W + 1.6, .05, 1.9, way[0], { r: .02 }); for (let i = 0; i < 12; i++) b.box(i * 2, .015, 17, .04, .012, 1.9, way[1], { r: 0 });
  // embarcadère du taxi volant
  for (let i = 0; i < 9; i++) b.box(DOCK.x + .5, -.02, 18.3 + i * .42, 2.4, .1, .38, i % 2 ? '#c98f5e' : '#d9a06c', { r: .02 });
  for (const x of [-1.1, 1.1]) for (const z of [18.4, 21.7]) b.cyl(DOCK.x + .5 + x, -.8, z, .07, .07, 1.9, '#8a5a3c').sph(DOCK.x + .5 + x, 1.15, z, .1, '#ffc23c');
  b.box(DOCK.x + 2.6, 0, 18.2, .08, 1.5, .08, DARK).box(DOCK.x + 2.6, 1.3, 18.2, .9, .42, .06, '#ff5f4a', { r: .03 }).box(DOCK.x + 2.6, 1.42, 18.24, .6, .05, .02, WHITE, { r: 0 }).box(DOCK.x + 2.5, 1.54, 18.24, .4, .05, .02, WHITE, { r: 0 });
  b.box(8.4, 0, 18.1, .07, .8, .07, WOOD).box(8.4, .78, 18.1, .34, .26, .5, '#3a4fb0', { r: .08 }); // boîte aux lettres
  [[-1.3, 3], [-1.2, 8.5], [-1.4, 13], [23.2, 2.5], [23.3, 7], [23.2, 12.5], [4, -1], [9.5, -1.2], [15, -1], [20, -1.1]].forEach(([x, z], i) => wildTree(b, Bm.tree, x, z, i, leaf));
  for (let i = 0; i < 40; i++) { const e = i % 2, x = e ? (i * 5.7 % 26) - 2 : (i % 4 < 2 ? -1.6 : 23.6), z = e ? -1.5 : i * 3.3 % 17; b.blob(x, .02, z, .12 + i % 3 * .05, i % 5 ? shade(grass, -.12) : bk == 'bonbon' ? COLS[i % 7] : '#b7b2bf', { sy: .7 }); } gStatic.add(b.done());
  [[-34, -4, -14, 0], [-22, 6, -40, 1], [10, 2, -46, 2], [42, 5, -30, 3], [50, -6, -2, 4], [-46, 2, 16, 5]].forEach(([x, y, z, k]) => {
    const g = new THREE.Group(), i = new Build(), c = COLS[[0, 2, 1, 6, 3, 2][k]]; g.add(slab(10, 8, 0, .4, grass)); g.add(rockRing(10, 8, 5, 6, rockc, -.4, k * 3));
    if (bk == 'lune') i.sph(-.8, .1, -.4, 1.7, '#e6e3f0', { sy: .85, seg: 20 }).tor(-.8, .1, -.4, 1.7, .12, c, { rx: 1.5708 }).box(-.8, 0, 1.2, .7, 1, .3, c, { r: .05 }).cyl(-.8, 1.4, -.4, .04, .04, 1.1, STEEL).sph(-.8, 2.6, -.4, .12, '#ff6a5c', { glow: 1 });
    else i.box(-.8, 0, -.4, 3.4, 2, 2.8, c, { r: .05 }).cyl(-.8, 2, -.4, .1, 2.75, 1.5, k % 2 ? DARK : '#e8452c', { seg: 4, ry: .785, sz: .85 }).box(-.8, 0, 1.02, .6, 1.1, .06, WHITE).box(-1.9, .8, 1.02, .6, .6, .06, '#ffe6a3', { glow: 1, r: 0 }).box(.3, .8, 1.02, .6, .6, .06, '#ffe6a3', { glow: 1, r: 0 });
    wildTree(i, Bm.tree, 2.7, 1, k, leaf); wildTree(i, Bm.tree, 3, -1.8, k + 3, leaf); g.add(i.done()); g.position.set(x + cx, y, z + cz); g.rotation.y = k; g.userData.y = y; g.traverse(o => { o.castShadow = false; }); gStatic.add(g); isles.push(g);
  });
  if (bk == 'lune') { const p = new Build().sph(0, 0, 0, 9, '#3f8fe0', { seg: 40 }); for (let i = 0; i < 9; i++) { const a = i * 2.4, y = (i % 5 - 2) * .33, r = Math.sqrt(1 - y * y); p.sph(Math.cos(a) * r * 8.3, y * 8.3, Math.sin(a) * r * 8.3, 1.4 + i % 3 * .7, i % 4 ? '#6fbf6a' : '#f4f8fb', { sy: .7 }); } const m = p.done(); m.position.set(30, -2, -62); m.traverse(o => { o.castShadow = o.receiveShadow = false; }); gStatic.add(m); }
  const cm = new THREE.MeshStandardMaterial({ color: bk == 'bonbon' ? '#ffe3ee' : bk == 'lune' ? '#5a5790' : '#ffffff', roughness: 1, emissive: bk == 'lune' ? '#33306a' : '#ffffff', emissiveIntensity: .18 });
  for (let i = 0; i < (bk == 'lune' ? 5 : 13); i++) {
    const g = new THREE.Group(); for (let j = 0; j < 5; j++) { const m = new THREE.Mesh(geo('cl', () => new THREE.SphereGeometry(1, 14, 10)), cm); m.position.set((j - 2) * 1.5, Math.sin(j * 2 + i) * .4, Math.cos(j * 3 + i) * .7); const s = 1.7 - Math.abs(j - 2) * .42; m.scale.set(s, s * .72, s); g.add(m); }
    g.position.set((i * 23 % 90) - 34, -13 + (i * 7 % 11) - (i % 3) * 2, (i * 37 % 80) - 52); g.userData.v = .25 + (i % 4) * .12; gStatic.add(g); clouds.push(g);
  }
  if (!taxi) { taxi = new THREE.Group(); const t = new Build(); t.box(0, .1, 0, 2.2, .7, 1.2, '#ffc23c', { r: .22 }).box(-.1, .7, 0, 1.2, .5, 1, '#cfeaf0', { r: .16 }).box(-.1, 1.12, 0, 1.1, .1, .96, '#ffc23c', { r: .05 }).box(-.1, 1.22, 0, .5, .16, .2, WHITE, { r: .04 }).box(0, .34, .6, 2, .09, .03, DARK, { r: 0 }).box(0, .34, -.6, 2, .09, .03, DARK, { r: 0 }).sph(1.05, .4, .35, .1, '#fff3c0', { glow: 1 }).sph(1.05, .4, -.35, .1, '#fff3c0', { glow: 1 }); for (const x of [-.8, .8]) for (const z of [-.75, .75]) t.cyl(x, .02, z, .3, .3, .1, DARK).cyl(x, -.04, z, .2, .1, .08, '#8cecdc', { glow: 1 }); taxi.add(t.done()); scene.add(taxi); taxi.userData = { k: 0 }; }
}
const taxiTrip = () => { taxi.userData.k = 1; };

// ----- Sols : des polygones plats, coupés au bord de la case -----
function clipP(P, x0, z0, x1, z1) { for (const [a, v, g] of [[0, x0, 1], [0, x1, -1], [1, z0, 1], [1, z1, -1]]) { const O = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], ip = (p[a] - v) * g >= 0, iq = (q[a] - v) * g >= 0; if (ip) O.push(p); if (ip != iq) { const t = (v - p[a]) / (q[a] - p[a]); O.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } P = O; if (P.length < 3) return []; } return P; }
function poly(b, P, y, col) { _c.set(col); for (let i = 1; i < P.length - 1; i++) for (const p of [P[0], P[i + 1], P[i]]) { b.a.p.push(p[0], y, p[1]); b.a.n.push(0, 1, 0); b.a.c.push(_c.r, _c.g, _c.b); } }
const FPAT = {
  brique(F, x, z, r) { r(x, z, 1, 1, shade(F.c, -.3), -1); for (let j = 0; j < 4; j++) for (let i = -1; i < 2; i++) { const a = x + i * .5 + j % 2 * .25 + .01, g = Math.max(x, a), e = Math.min(x + 1, a + .48); if (e - g > .02) r(g, z + j * .25 + .01, e - g, .23, (i + j + x + z) % 3 ? F.c : F.c2); } },
  carre(F, x, z, r) { r(x, z, 1, 1, F.c); r(x + .12, z + .12, .76, .76, F.c2, 1); r(x + .24, z + .24, .52, .52, F.c, 2); r(x + .4, z + .4, .2, .2, F.c2, 3); },
  raies(F, x, z, r) { for (let k = 0; k < 4; k++) r(x + k * .25, z, .25, 1, k % 2 ? F.c : F.c2); },
  etoile(F, x, z, r, p) { r(x, z, 1, 1, F.c); const q = (k, w) => p([[x + .5, z + .5 - k], [x + .5 - w, z + .5 - w], [x + .5 - k, z + .5], [x + .5 - w, z + .5 + w], [x + .5, z + .5 + k], [x + .5 + w, z + .5 + w], [x + .5 + k, z + .5], [x + .5 + w, z + .5 - w]], F.c2, 1); q(.42, .14); for (const [a, c] of [[0, 0], [.92, 0], [0, .92], [.92, .92]]) r(x + a, z + c, .08, .08, F.c2, 1); },
  plank(F, x, z, r) { for (let k = 0; k < 4; k++) { r(x, z + k * .25, 1, .25, shade(F.c, ((x * 7 + z * 13 + k * 5) % 6 - 3) * .035)); r(x, z + k * .25 + .238, 1, .012, shade(F.c, -.3), 1); if ((x + z + k) % 3 == 0) r(x, z + k * .25, .012, .25, shade(F.c, -.3), 1); } },
  check(F, x, z, r) { for (let k = 0; k < 4; k++) r(x + k % 2 * .5, z + (k >> 1) * .5, .5, .5, k % 2 ^ k >> 1 ? F.c : F.c2); },
  terra(F, x, z, r) { r(x, z, 1, 1, F.c); for (let k = 0; k < 9; k++) r(x + (k * 37 + x * 13) % 10 / 10 + .02, z + (k * 53 + z * 29) % 10 / 10 + .02, .07, .05, ['#ff8b76', '#12a89c', '#ffc23c', '#8d8998'][k % 4], 1); },
  chev(F, x, z, r, p) { for (let c = 0; c < 2; c++) for (let k = -1; k < 4; k++) { const a = x + c * .5, t = z + k * .25, u = c ? .25 : 0, v = c ? 0 : .25; p([[a, t + u], [a + .5, t + v], [a + .5, t + v + .25], [a, t + u + .25]], shade((k + 4 + c) % 2 ? F.c : F.c2, ((x * 5 + z * 3 + k) % 3 - 1) * .03)); } },
  marbre(F, x, z, r, p) { r(x, z, 1, 1, shade(F.c, ((x * 3 + z * 7) % 3) * -.018)); const s = (x * 17 + z * 31) % 10 / 10; p([[x, z + s], [x + .5, z + s * .6 + .2], [x + .5, z + s * .6 + .225], [x, z + s + .03]], F.c2, 1); p([[x + .5, z + s * .6 + .2], [x + 1, z + s * .9], [x + 1, z + s * .9 + .02], [x + .5, z + s * .6 + .225]], F.c2, 1); r(x, z, 1, .012, shade(F.c, -.2), 1); r(x, z, .012, 1, shade(F.c, -.2), 1); },
  mosaic(F, x, z, r) { for (let i = 0; i < 16; i++) { const a = i % 4, b = i >> 2, q = (x * 11 + z * 5 + a * 3 + b * 7) % 5; r(x + a * .25 + .01, z + b * .25 + .01, .23, .23, [F.c, F.c2, shade(F.c, .2), F.c, '#f4efe6'][q]); } r(x, z, 1, 1, '#e9e2d6', -1); },
  hex(F, x, z, r, p) { for (let j = -1; j < 3; j++) for (let i = -1; i < 3; i++) { const a = x + i * .5 + (j & 1 ? .25 : 0), b = z + j * .5 + .25, q = .235, h = .313; p([[a, b - h], [a + q, b - h / 2], [a + q, b + h / 2], [a, b + h], [a - q, b + h / 2], [a - q, b - h / 2]], (Math.round(a * 4) * 3 + Math.round(b * 4)) % 4 ? F.c : F.c2); } r(x, z, 1, 1, shade(F.c, -.28), -1); },
  tatami(F, x, z, r) { r(x, z, 1, 1, F.c); const v = (x + z) % 2; for (let i = 1; i < 6; i++) v ? r(x + i / 6, z, .006, 1, shade(F.c, -.13), 1) : r(x, z + i / 6, 1, .006, shade(F.c, -.13), 1); v ? (r(x, z, .06, 1, F.c2, 2), r(x + .94, z, .06, 1, F.c2, 2)) : (r(x, z, 1, .06, F.c2, 2), r(x, z + .94, 1, .06, F.c2, 2)); },
  dots(F, x, z, r, p) { r(x, z, 1, 1, F.c); for (const [a, b] of [[.25, .25], [.75, .75], [.25, .75], [.75, .25]]) { const q = a == b ? .1 : .05; p(Array.from({ length: 10 }, (_, i) => [x + a + Math.cos(i / 10 * 6.283) * q, z + b + Math.sin(i / 10 * 6.283) * q]).reverse(), F.c2, 1); } },
  pave(F, x, z, r) { r(x, z, 1, 1, shade(F.c2, -.2), -1); for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) { const a = x + i * .4 + (j + z) % 2 * .2 + .012, e = Math.min(x + 1, a + .376), g = Math.max(x, a); if (e - g > .02) r(g, z + j * .25 + .012, e - g, .226, shade((i + j * 3 + x) % 3 ? F.c : F.c2, ((x * 7 + z * 3 + i * 5 + j) % 4 - 1.5) * .04)); } }
};
function floorTile(b, F, x, z) {
  const y = l => .02 + (l || 0) * .0012, r = (a, c, w, d, col, l) => poly(b, [[a, c], [a + w, c], [a + w, c + d], [a, c + d]], y(l), col), p = (P, col, l) => { const Q = clipP(P, x, z, x + 1, z + 1); if (Q.length) poly(b, Q, y(l), col); }; FPAT[F.p] ? FPAT[F.p](F, x, z, r, p) : r(x, z, 1, 1, F.c);
}
function rebuildFloors() { dispose(gFloor); const b = new Build(); S.floors.forEach((f, i) => { if (f && FLOORS[f]) floorTile(b, FLOORS[f], i % W, i / W | 0); }); const g = b.done(); g.traverse(o => { o.castShadow = false; }); gFloor.add(g); }

// ----- Murs, portes, fenêtres, clôtures -----
const WH = 2.5, WT = .13, LOW = .28; let wallViews = []; const isFence = w => w.k == 'fence' || w.k == 'gate', solidWall = k => { const w = S.walls[k]; return !!w && !isFence(w); };
function findIndoor() { // tout ce qu'on n'atteint pas depuis le bord sans traverser un mur ; une clôture n'enferme pas
  indoor.fill(1); const st = [], go = (x, z) => { if (inb(x, z) && indoor[idx(x, z)]) { indoor[idx(x, z)] = 0; st.push([x, z]); } }; for (let x = 0; x < W; x++) { go(x, 0); go(x, D - 1); } for (let z = 0; z < D; z++) { go(0, z); go(W - 1, z); }
  while (st.length) { const [x, z] = st.pop(); if (!solidWall('h,' + x + ',' + z)) go(x, z - 1); if (!solidWall('h,' + x + ',' + (z + 1))) go(x, z + 1); if (!solidWall('v,' + x + ',' + z)) go(x - 1, z); if (!solidWall('v,' + (x + 1) + ',' + z)) go(x + 1, z); }
}
const holed = (k, w, h, f) => geo(k, () => { const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(p => new THREE.Vector2(...p))); const p = new THREE.Path(); f(p); s.holes.push(p); const g = new THREE.ExtrudeGeometry(s, { depth: WT, bevelEnabled: false, curveSegments: 14 }); g.translate(0, 0, -WT / 2); return g; });
const WPAT = { // motifs muraux : at(x, y, w, h, couleur, épaisseur) pose un petit relief s'il tient dans le pan
  bande(P, at) { at(-.5, .9, 1, .3, P.c2, .01, 1); at(-.5, 1.3, 1, .08, P.c2, .01, 1); }, raieh(P, at) { for (let i = 0; i < 5; i++) at(-.5, i * .5 + .12, 1, .25, P.c2, .008, 1); }, grille(P, at) { for (let i = 0; i < 4; i++) at(-.5 + i * .25, 0, .02, WH, P.c2, .008, 1); for (let i = 1; i < 10; i++) at(-.5, i * .25, 1, .02, P.c2, .008, 1); },
  arcen(P, at) { ['#ff5f4a', '#ff8a3c', '#ffc23c', '#12a89c', '#3a6cf0', '#8f5fae'].forEach((c, i) => at(-.5, 1.35 - i * .13, 1, .13, c, .01, 1)); }, panneau(P, at) { at(-.42, .22, .84, .7, P.c2, .02, 1); at(-.42, 1.15, .84, 1.1, P.c2, .02, 1); },
  stripe(P, at) { for (let i = 0; i < 4; i++) at(-.5 + i * .25, 0, .125, WH, P.c2, .008, 1); }, wood(P, at) { for (let i = 0; i < 6; i++) at(-.5 + i / 6, 0, .022, WH, P.c2, .008, 1); }, log(P, at) { for (let i = 0; i < 10; i++) at(-.5, i * .25 + .02, 1, .2, i % 2 ? P.c : P.c2, .05, 1); },
  brick(P, at) { for (let r = 0; r < 13; r++) for (let i = -1; i < 3; i++) at(-.5 + i * .4 + r % 2 * .2 + .012, r * .2 + .015, .376, .17, shade(P.c2, ((r * 3 + i * 5) % 4) * -.05), .012, 1); }, tile(P, at) { for (let r = 0; r < 10; r++) for (let i = 0; i < 4; i++) at(-.5 + i * .25 + .0125, r * .25 + .01, .225, .23, P.c2, .012); },
  check(P, at) { for (let r = 0; r < 10; r++) for (let i = 0; i < 4; i++) if ((r + i) % 2) at(-.5 + i * .25, r * .25, .25, .25, P.c2, .008); }, dots(P, at) { for (let r = 0; r < 9; r++) for (let i = 0; i < 4; i++) if ((r + i) % 2) at(-.42 + i * .25, r * .25 + .28, .09, .09, P.c2, .01, 0, 'dot'); },
  leaf(P, at) { for (let r = 0; r < 7; r++) for (let i = 0; i < 3; i++) at(-.46 + i * .33 + r % 2 * .12, r * .34 + .16, .14, .2, (r + i) % 3 ? P.c2 : shade(P.c2, .3), .01, 0, 'leaf'); }, cloud(P, at) { for (const [x, y, s] of [[-.3, 1.75, 1], [.12, 1.1, .8], [-.36, .5, .7]]) at(x, y, .34 * s, .15 * s, P.c2, .012, 0, 'cloud'); }
};
function fenceMesh(w) {
  const b = new Build(), s = w.s || 0, gate = w.k == 'gate', c = ['#fbf8f3', '#a56b42', '#33304a', '#bdb7c4', '#c9b45e'][s] || WHITE, h = [.8, .8, .95, .62, .95][s] || .8, bars = (x0, x1) => {
    if (s == 3) { b.box((x0 + x1) / 2, 0, 0, x1 - x0, h, .2, c, { r: .02 }).box((x0 + x1) / 2, h, 0, x1 - x0, .06, .26, shade(c, .3), { r: .01 }); for (let i = 0; i < 5; i++) { const x = x0 + (i + .5) * (x1 - x0) / 5; b.box(x, .1 + i % 2 * .22, .1, .14, .1, .02, shade(c, -.12), { r: 0 }).box(x, .1 + i % 2 * .22, -.1, .14, .1, .02, shade(c, -.12), { r: 0 }); } return; }
    if (s == 1) { for (const y of [.22, .55]) b.cyl((x0 + x1) / 2, y - (x1 - x0) / 2, 0, .045, .045, x1 - x0, c, { rz: 1.5708, seg: 8 }); return; } const n = Math.max(2, Math.round((x1 - x0) / (s == 4 ? .1 : .2))); for (let i = 0; i < n; i++) { const x = x0 + (i + .5) * (x1 - x0) / n; s == 0 ? b.box(x, .04, 0, .1, h - .1, .035, c, { r: .01 }).cyl(x, h - .07, 0, 0, .07, .09, c, { seg: 4, ry: .785, sz: .35 }) : s == 4 ? b.cyl(x, 0, 0, .04, .04, h - (i * 7 % 3) * .05, i % 2 ? c : shade(c, -.12), { seg: 7 }) : b.cyl(x, 0, 0, .014, .014, h, c, { seg: 5 }).sph(x, h, 0, .028, GOLD, { seg: 6 }); }
    for (const y of s == 2 ? [.12, h - .14] : [.2, h - .3]) b.box((x0 + x1) / 2, y, s == 4 ? .04 : -.03, x1 - x0, .06, .03, s == 4 ? '#7a5a34' : c, { r: 0 });
  };
  if (gate) { for (const x of [-.46, .46]) b.box(x, 0, 0, .1, h + .16, .12, s == 3 ? c : shade(c, -.06), { r: .015 }).sph(x, h + .2, 0, .06, s == 2 ? GOLD : c); const l = new Build(); b.box(-.42, .1, .36, .03, .06, .64, c, { r: 0 }).box(-.42, h - .24, .36, .03, .06, .64, c, { r: 0 }); for (let i = 0; i < 4; i++) b.box(-.42, .06, .1 + i * .18, .035, h - .16, .06, c, { r: .008 }); } else { bars(-.5, .5); for (const x of [-.5, .5]) if (s != 3) b.box(x, 0, 0, .08, h + .06, .08, s == 2 ? c : shade(c, -.08), { r: .015 }); }
  return b.done();
}
function wallMesh(w, h) {
  const b = new Build(), P = PAINTS[w.c] || PAINTS[0], full = h > 1, st = w.s || 0;
  const seg = (x0, x1, y0, y1) => {
    y1 = Math.min(y1, h); if (y1 <= y0 || x1 - x0 < .002) return; const l = x1 - x0, cx = (x0 + x1) / 2; b.box(cx, y0, 0, l, y1 - y0, WT, P.c, { r: 0 });
    for (const s of [-1, 1]) {
      const z = s * (WT / 2 + .004); if (P.p == 'half' && y0 < 1) { const t = Math.min(y1, .95); b.box(cx, y0, z, l, t - y0, .012, P.c2, { r: 0 }); if (y1 > .95) b.box(cx, .95, z, l, .06, .03, WHITE, { r: 0 }); }
      if (WPAT[P.p]) WPAT[P.p](P, (x, y, ww, hh, c, e, fit, k) => { let a = x, d = y, u = x + ww, v = y + hh; if (fit) { a = Math.max(a, x0); u = Math.min(u, x1); d = Math.max(d, y0); v = Math.min(v, y1); if (u - a < .02 || v - d < .03) return; } else if (a < x0 - .001 || u > x1 + .001 || d < y0 - .001 || v > y1 + .001) return; const mx = (a + u) / 2, my = (d + v) / 2; if (k == 'dot') b.cyl(mx, my - e / 2, z, ww / 2, ww / 2, e, c, { rx: 1.5708, seg: 10 }); else if (k == 'leaf') b.ext('leaf', mx, my, z - e / 2, hh / 2, e, c, { rz: (Math.round(mx * 10) % 3 - 1) * .5 }); else if (k == 'cloud') for (const [q, r] of [[-.28, .3], [0, .5], [.28, .34]]) b.sph(mx + q * ww, d + hh * r, z, hh * .62 * (r + .5), c, { sz: .12, seg: 12 }); else b.box(mx, d, z, u - a, v - d, e, c, { r: 0 }); });
      if (y0 == 0 && !['brick', 'log'].includes(P.p)) b.box(cx, 0, s * (WT / 2 + .012), l, .1, .025, WHITE, { r: 0 });
    }
    if (y1 == h) b.box(cx, h, 0, l, .05, WT + .03, '#ffffff', { r: 0 });
  };
  if (w.k == 'door' || w.k == 'arch') {
    const big = w.k == 'arch' && st == 2 || w.k == 'door' && st == 4, e = big ? .46 : .4; seg(-.5, -e, 0, h); seg(e, .5, 0, h); seg(-e, e, 2.05, h); if (!full) return b.done();
    const fc = w.k == 'arch' ? (st == 0 ? WOOD : WHITE) : WHITE, f = (k = fc) => b.box(-e, 0, 0, .055, 2.05, WT + .06, k, { r: 0 }).box(e, 0, 0, .055, 2.05, WT + .06, k, { r: 0 }).box(0, 2.02, 0, e * 2 + .055, .065, WT + .06, k, { r: 0 });
    if (w.k == 'arch') { if (st == 2) b.add(holed('voute', .92, .72, p => { p.moveTo(-.43, 0); p.lineTo(-.43, .2); p.absarc(0, .2, .43, Math.PI, 0, true); p.lineTo(.43, 0); }), 0, 1.33, 0, P.c); else f(); return b.done(); }
    f(); const c = COLS[w.dc ?? 0] || COLS[0];
    if (st == 5) { for (let i = 0; i < 12; i++) for (let j = 0; j < 9; j++) b.sph(-.36 + i * .065, 1.94 - j * .19, 0, .022, COLS[(i + j + (w.dc || 0)) % 5], { seg: 5 }); return b.done(); }
    if (st == 4) { for (const s of [-1, 1]) { b.box(s * .42, .02, .24, .045, 1.96, .46, c, { r: .015 }); for (let i = 0; i < 4; i++) b.box(s * .42 - s * .02, .3 + i * .42, .24, .03, .34, .34, '#dff4f8', { r: 0 }); } return b.done(); }
    if (st == 3) { b.box(.1, .02, WT / 2 + .06, .02, 1.9, .02, c, { r: 0 }).box(-.86 + .02, .02, WT / 2 + .05, .8, 1.98, .05, c, { r: .015 }).box(-.84, .1, WT / 2 + .08, .72, .1, .02, shade(c, .4), { r: 0 }).box(-.84, 1.75, WT / 2 + .08, .72, .1, .02, shade(c, .4), { r: 0 }).box(-.84, .95, WT / 2 + .08, 1.05, .1, .02, shade(c, .4), { r: 0, rz: 1.15 }).box(-.4, 2.06, WT / 2 + .06, 1.7, .05, .03, DARK, { r: 0 }); return b.done(); }
    b.box(-.37, .02, .36, .05, 1.96, .72, c, { r: .02 }); if (st == 1) b.box(-.37, .3, .36, .062, 1.45, .52, '#dff4f8', { r: 0 }); else if (st == 2) b.cyl(-.37, 1.35, .36, .17, .17, .075, WHITE, { rz: 1.5708, seg: 20 }).cyl(-.37, 1.35 - .004, .36, .13, .13, .085, '#bfeaf5', { rz: 1.5708, seg: 20 }); else b.box(-.33, 1.15, .36, .02, .5, .4, '#ffe6a3', { r: 0 }); b.sph(-.33, .95, .64, .04, GOLD); return b.done();
  }
  if (w.k == 'window' && full) {
    const [a, y0, y1] = [[.38, .8, 2.05], [.46, .14, 2.3], [.38, .92, 1.88], [.5, 1.45, 2.05], [.36, .7, 2.1], [.4, .85, 2]][st] || [.38, .8, 2.05], hh = y1 - y0, fr = [WHITE, DARK, WHITE, WHITE, DARK, WHITE][st]; seg(-.5, .5, 0, y0); seg(-.5, -a, y0, h); seg(a, .5, y0, h); seg(-a, a, y1, h);
    if (st == 2) { b.add(holed('hublot', .76, .96, p => p.absarc(0, .48, .33, 0, 6.2832, false)), 0, y0, 0, P.c).tor(0, y0 + .48, 0, .34, .045, GOLD, { sz: 1.9 }); b.w.push([0, y0 + .48, 0, .6, .6, .02, GLASS]); return b.done(); }
    b.box(0, y0 - .04, 0, a * 2 + .1, .06, WT + .13, fr, { r: 0 }).box(0, y1 - .03, 0, a * 2 + .06, .06, WT + .06, fr, { r: 0 }).box(-a, y0, 0, .05, hh, WT + .06, fr, { r: 0 }).box(a, y0, 0, .05, hh, WT + .06, fr, { r: 0 });
    if (st == 4) { const C2 = ['#ff7a66', '#ffc23c', '#35b3a6', '#5b7be0', '#f59bb5', '#a9e0d2']; for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) b.box(-a + .05 + (i + .5) * (a * 2 - .1) / 3, y0 + j * hh / 5 + .02, 0, (a * 2 - .1) / 3 - .025, hh / 5 - .03, .02, C2[(i * 2 + j * 5) % 6], { r: 0, glow: 1 }); return b.done(); }
    if (st == 0 || st == 5) b.box(0, y0, 0, .035, hh, .05, fr, { r: 0 }).box(0, y0 + hh * .56, 0, a * 2, .035, .05, fr, { r: 0 }); if (st == 5) { for (const x of [-.2, .2]) b.box(x, y0, 0, .022, hh, .04, fr, { r: 0 }); for (const y of [.28, .8]) b.box(0, y0 + hh * y, 0, a * 2, .022, .04, fr, { r: 0 }); } b.water(0, y0 + .02, 0, a * 2 - .02, hh - .04, .02, GLASS); return b.done();
  }
  seg(-.5, .5, 0, h); return b.done();
}
function rebuildWalls() {
  dispose(gWalls); wallViews = []; findIndoor(); const posts = {}, dry = new THREE.Group();
  for (const k in S.walls) {
    const w = S.walls[k], [o, a, c] = k.split(','), x = +a, z = +c, g = new THREE.Group(), fe = isFence(w), F = fe ? fenceMesh(w) : wallMesh(w, WH), L = fe ? dry : wallMesh(w, LOW); g.add(F); if (!fe) g.add(L); g.position.set(o == 'h' ? x + .5 : x, 0, o == 'h' ? z : z + .5); if (o == 'v') g.rotation.y = Math.PI / 2; g.userData.wall = k; gWalls.add(g); wallViews.push({ k, o, x, z, F, L, fe }); if (fe) continue;
    for (const [px, pz] of o == 'h' ? [[x, z], [x + 1, z]] : [[x, z], [x, z + 1]]) (posts[px + ',' + pz] ||= []).push(wallViews.length - 1);
  }
  rebuildWalls.posts = []; for (const p in posts) { const l = posts[p], [x, z] = p.split(',').map(Number); if (l.length == 2 && wallViews[l[0]].o == wallViews[l[1]].o) continue; const mk = h => { const m = new Build().box(0, 0, 0, WT + .05, h + .06, WT + .05, WHITE, { r: 0 }).done(); m.position.set(x, 0, z); gWalls.add(m); return m; }; rebuildWalls.posts.push({ l, F: mk(WH), L: mk(LOW) }); }
  rebuildRoof(); cutWalls(true);
}
let cutKey = '';
function cutWalls(force) {
  const vx = Math.sin(V.az), vz = Math.cos(V.az), key = V.walls + (vx > .15 ? 'a' : vx < -.15 ? 'b' : 'c') + (vz > .15 ? 'a' : vz < -.15 ? 'b' : 'c'); if (key == cutKey && !force) return; cutKey = key; const upk = {};
  for (const w of wallViews) {
    if (w.fe) { w.up = true; continue; } let up = V.walls >= 2; if (V.walls == 1) { const c = w.o == 'h' ? vz : vx, bx = w.o == 'h' ? w.x : c > 0 ? w.x - 1 : w.x, bz = w.o == 'h' ? (c > 0 ? w.z - 1 : w.z) : w.z; up = !(inb(bx, bz) && indoor[idx(bx, bz)]); } // on coupe un mur quand la pièce est derrière lui, vue de la caméra
    w.up = up; w.F.visible = up; w.L.visible = !up; upk[w.k] = up;
  }
  for (const p of rebuildWalls.posts || []) { const u = p.l.some(i => wallViews[i].up); p.F.visible = u; p.L.visible = !u; } gRoof.visible = V.walls == 3;
  for (const o of S.objs) if (OBJ[o.t].wall && oview[o.id]) oview[o.id].visible = hungOn(o).some(k => upk[k]) && !(typeof B != 'undefined' && B.moving == o);
}
// murs auxquels tient un objet accroché
const hungOn = o => Array.from({ length: OBJ[o.t].w }, (_, i) => [`h,${o.x + i},${o.z}`, `v,${o.x},${o.z + i}`, `h,${o.x + i},${o.z + 1}`, `v,${o.x + 1},${o.z + i}`][o.r]);

// ----- Toit : la hauteur suit la distance au bord des pièces -----
const ROOFC = { tile: '#e4604a', slate: '#55527a', flat: '#d5cfc6', straw: '#dcb566' };
function rebuildRoof() {
  dispose(gRoof); const R0 = ROOFS[(S.roof || 0) - 1]; if (!R0) return; const kind = R0[1], N = W * 2, M = D * 2, ins = (i, j) => i >= 0 && j >= 0 && i < N && j < M && indoor[idx(i >> 1, j >> 1)] ? 1 : 0, vd = new Int16Array((N + 3) * (M + 3)).fill(-9), at = (i, j) => (j + 1) * (N + 3) + i + 1, q = [], base = S.rc != null ? COLS[S.rc] : ROOFC[kind];
  for (let j = -1; j <= M + 1; j++) for (let i = -1; i <= N + 1; i++) { const n = ins(i - 1, j - 1) + ins(i, j - 1) + ins(i - 1, j) + ins(i, j); if (n == 0) vd[at(i, j)] = -1; else if (n < 4) { vd[at(i, j)] = 0; q.push([i, j]); } }
  for (let h = 0; h < q.length; h++) { const [i, j] = q[h], d = vd[at(i, j)]; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const x = i + a, z = j + b; if (x < 0 || z < 0 || x > N || z > M || vd[at(x, z)] != -9) continue; vd[at(x, z)] = d + 1; q.push([x, z]); } }
  const near = (i, j) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (ins(i + a, j + b)) return true; return false; }, P = [], C = [], H = d => WH + (kind == 'flat' ? .1 : .04 + Math.min(d, 9) * (kind == 'straw' ? .34 : .28)); if (!q.length) return;
  for (let j = -1; j <= M; j++) for (let i = -1; i <= N; i++) {
    if (!(kind == 'flat' ? ins(i, j) : near(i, j))) continue; const v = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => [a / 2, H(vd[at(a, b)] ?? -1), b / 2, vd[at(a, b)]]), diag = Math.abs(v[0][3] - v[2][3]) > Math.abs(v[1][3] - v[3][3]) ? [[0, 3, 1], [1, 3, 2]] : [[0, 3, 2], [0, 2, 1]];
    for (const t of diag) { const d = t.reduce((a, k) => a + v[k][3], 0) / 3; _c.set(shade(base, ((Math.floor(d + 1) % 2 ? -.09 : .03) + ((i * 7 + j * 5) % 4) * .018) * (kind == 'flat' ? .3 : 1))); for (const k of t) { P.push(v[k][0], v[k][1], v[k][2]); C.push(_c.r, _c.g, _c.b); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, ROOFM); m.castShadow = m.receiveShadow = true; gRoof.add(m); const b = new Build();
  if (kind == 'flat') for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) if (indoor[idx(x, z)]) for (const [dx, dz] of FRONT) if (!inb(x + dx, z + dz) || !indoor[idx(x + dx, z + dz)]) b.box(x + .5 + dx * .5, WH + .05, z + .5 + dz * .5, dx ? .14 : 1.14, .28, dz ? .14 : 1.14, shade(base, .25), { r: 0 });
  for (const o of S.objs) if (o.t == 'fireplace' || o.t == 'pizzaoven') { const [x, z] = center(o), t = WH + (kind == 'flat' ? .8 : 1.1) + Math.max(0, vd[at(Math.round(x * 2), Math.round(z * 2))]) * .28; if (indoor[idx(o.x, o.z)]) b.box(x, WH, z, .6, t - WH, .5, '#c65f49', { r: .02 }).box(x, t, z, .72, .12, .62, '#efe6d8', { r: .02 }); } gRoof.add(b.done());
}
const ROOFM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: THREE.DoubleSide, flatShading: true });

// ----- Objets -----
const foot = (t, r) => r % 2 ? [OBJ[t].d, OBJ[t].w] : [OBJ[t].w, OBJ[t].d];
const center = o => { const [w, d] = foot(o.t, o.r); return [o.x + w / 2, o.z + d / 2]; };
function toWorld(o, lx, lz) { const [cx, cz] = center(o), a = o.r * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); return [cx + lx * c + lz * s, cz - lx * s + lz * c]; }
const oview = {}; let movers = [];
function growMesh(o) {
  const b = new Build(), k = o.grow / 100, P = PLANTS[o.p] || PLANTS.tomate, c = P.c, ripe = k >= 1; if (!o.grow) return b.done(); const G = '#5cc277';
  for (let i = 0; i < 5; i++) {
    const x = [-.25, .25, 0, -.25, .25][i], z = [-.25, -.25, 0, .25, .25][i], y = .3, h = .08 + k * .4;
    if (P.f == 'big') { if (i > 2) continue; b.sph(x, y + .06 + k * .06, z, .05 + k * .1, i % 2 ? LEAF : G, { seg: 8, sy: .5, sx: 1.5 }); if (k > .5) b.sph(x + .02, y + .1, z + .02, .05 + (k - .5) * .3, ripe ? c : '#9ccc66', { sy: .78, seg: 12 }).cyl(x + .02, y + .1 + k * .1, z + .02, .02, .025, .07, '#5a7a34', { seg: 5 }); continue; }
    if (P.f == 'pine') { if (i > 2) continue; for (let j = 0; j < 6; j++) b.cyl(x, y, z, 0, .035, h * .9, j % 2 ? LEAF : G, { rx: Math.sin(j) * .7, rz: Math.cos(j) * .7, seg: 4 }); if (k > .6) b.sph(x, y + h * .55, z, .06 + k * .05, ripe ? c : '#9ccc66', { sy: 1.4, seg: 9 }).cyl(x, y + h * .55 + .13, z, 0, .05, .13, LEAF, { seg: 5 }); continue; }
    if (P.f == 'low') { b.sph(x, y + .05 + k * .04, z, .06 + k * .1, i % 2 ? LEAF : G, { seg: 8, sy: .55 }); if (ripe) for (let j = 0; j < 3; j++) b.sph(x + Math.cos(j * 2.1 + i) * .13, y + .08, z + Math.sin(j * 2.1 + i) * .13, .045, c, { sy: 1.25, seg: 8 }); continue; }
    if (P.f == 'root') { for (let j = 0; j < 4; j++) b.cyl(x, y, z, .006, .014, h * .75, j % 2 ? LEAF : G, { rx: Math.sin(j * 1.6) * .4, rz: Math.cos(j * 1.6) * .4, seg: 4 }); if (k > .7) b.sph(x, y + .02, z, .055, c, { sy: .8, seg: 9 }); continue; }
    b.cyl(x, y, z, .013, .018, h * (P.f == 'spike' ? .8 : 1.15), LEAF, { seg: 5 }).sph(x + .04, y + h * .4, z, .03 + k * .05, i % 2 ? LEAF : G, { seg: 7, sy: .5 });
    if (P.f == 'spike') { if (k > .4) b.sph(x, y + h * .95, z, .035, ripe ? c : shade(c, .4), { sy: 3.2, seg: 7 }); } else if (P.f == 'flower' || P.f == 'glow') { if (k > .5) { for (let j = 0; j < 6; j++) b.sph(x + Math.cos(j * 1.047) * .065, y + h * 1.17, z + Math.sin(j * 1.047) * .065, .042, ripe ? c : shade(c, .3), { sy: .5, seg: 6, glow: P.f == 'glow' && ripe }); b.sph(x, y + h * 1.18, z, .045, o.p == 'tournesol' ? '#6b3f22' : '#ffe28a', { sy: .7, seg: 8 }); } } else { b.sph(x, y + h * .8, z, .05 + k * .11, i % 2 ? LEAF : G, { seg: 8, sy: .8 }); if (ripe) b.sph(x + .1, y + h * .6, z + .08, .065, c, { seg: 8 }).sph(x - .08, y + h * .8, z - .06, .06, c, { seg: 8 }).sph(x, y + h, z + .09, .055, shade(c, .15), { seg: 8 }); }
  } return b.done();
}
const babyMesh = l => new Build().sph(0, .52, -.18, .13, SKINS[l.skin] || SKINS[1], { seg: 16 }).sph(0, .57, -.21, .125, HAIRC[l.hc] || HAIRC[1], { sy: .85, seg: 14 }).sph(-.045, .55, -.07, .014, DARK, { seg: 6 }).sph(.045, .55, -.07, .014, DARK, { seg: 6 }).sph(0, .49, .1, .16, '#ffe28a', { sy: .55, sz: 1.5 }).done();
function isOn(o) { const d = OBJ[o.t]; return d.light ? night > .35 : d.scr ? !!o._use : false; }
function viewObj(o) {
  if (oview[o.id]) { gObjs.remove(oview[o.id]); movers = movers.filter(m => m.o != o.id); dispose(oview[o.id]); } const g = new THREE.Group(), on = isOn(o), O = OBJ[o.t]; o._on = on; const M = buildObj(o.t, o.c, on, curLeaf(), o.wd); g.add(M); M.children.forEach(m => { if (m.userData.mv) movers.push({ o: o.id, m, v: m.userData.mv, a: 0 }); });
  if (o.t == 'planter') g.add(growMesh(o)); if (o.baby) g.add(babyMesh(o.baby.look));
  if (o.broken) { const m = new Build().blob(0, 1.1, 0, .12, '#7d7a88').blob(.15, 1.35, .1, .16, '#9d9aa8').blob(-.05, 1.65, 0, .2, '#bdbac6').done(); m.userData.smoke = 1; g.add(m); }
  if (o.fire) { const m = new Build().cyl(0, .7, 0, 0, .42, 1.3, '#ff6a2b', { glow: 1, seg: 7 }).cyl(.2, .7, .15, 0, .26, .9, '#ffb02b', { glow: 1, seg: 7 }).cyl(-.22, .7, .1, 0, .24, .8, '#ffd84a', { glow: 1, seg: 7 }).done(); m.userData.flame = 1; g.add(m); }
  const [x, z] = center(o); g.position.set(x, O.flat ? .026 : .015, z); g.rotation.y = o.r * Math.PI / 2; g.userData.obj = o.id; gObjs.add(g); oview[o.id] = g; if (O.wall && cutKey) { const w = wallViews.filter(w => hungOn(o).includes(w.k)); g.visible = w.some(w => w.up); }
}
function rebuildObjs() { for (const k in oview) delete oview[k]; movers = []; dispose(gObjs); S.objs.forEach(viewObj); }
function dropObjView(id) { if (oview[id]) { gObjs.remove(oview[id]); dispose(oview[id]); delete oview[id]; movers = movers.filter(m => m.o != id); } }
function animObjs(dt) {
  for (const k of movers) { const v = k.v, m = k.m; if (v.fl) { m.scale.set(1, 1 + Math.sin(animT * 13 + m.id) * .16, 1); continue; } if (v.use) { const o = byId(k.o); k.a += ((o && o._use ? 1 : 0) - k.a) * Math.min(1, dt * 2.5); } else k.a = 1; m.rotation[v.ax] = v.sw ? Math.sin(animT * v.v) * v.sw * k.a : animT * v.v; }
  gObjs.children.forEach(g => g.children.forEach(m => { if (m.userData.smoke) m.position.y = animT * .5 % .5; if (m.userData.flame) m.scale.set(1, 1 + Math.sin(animT * 13) * .15, 1); })); gFinds.children.forEach((g, i) => { g.rotation.y = animT * 1.2 + i; g.position.y = .06 + Math.sin(animT * 2 + i) * .05; });
}
const swingA = id => { const m = movers.find(m => m.o == id && m.v.sw && m.v.use); return m ? m.m.rotation.x : 0; };
function viewFinds() { dispose(gFinds); S.finds.forEach((f, i) => { if (!collName(f.id)) return; const g = buildFind(f.id), h = new THREE.Mesh(geo('halo', () => new THREE.RingGeometry(.2, .27, 24)), HALO); h.rotation.x = -Math.PI / 2; h.position.y = -.02; g.add(h); g.position.set(f.x, .06, f.z); g.scale.setScalar(1.15); g.userData.find = i; gFinds.add(g); }); }
const HALO = new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: .85, depthWrite: false, toneMapped: false });

// ----- Particules : confettis, bulles, feux d'artifice, lanternes -----
const PMAX = 420, parts = [], partM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, .25), new THREE.MeshBasicMaterial({ toneMapped: false }), PMAX), pM = new THREE.Matrix4(), pQ = new THREE.Quaternion(), pE = new THREE.Euler(), pP = new THREE.Vector3(), pS = new THREE.Vector3(); partM.frustumCulled = false; partM.count = 0; partM.setColorAt(0, new THREE.Color('#fff')); gFx.add(partM);
const FETE = ['#ff5f4a', '#ffc23c', '#12a89c', '#3a6cf0', '#ff8fb4', '#ffffff'];
function burst(x, y, z, n = 30, C = FETE, slow) { if (CALM) n = Math.ceil(n / 4); for (let i = 0; i < n && parts.length < PMAX; i++) { const a = Math.random() * 6.283, v = slow ? .25 : .8 + Math.random() * 1.8; parts.push({ x, y, z, u: Math.cos(a) * v, v: slow ? .5 + Math.random() * .6 : 1.5 + Math.random() * 2.6, w: Math.sin(a) * v, g: slow ? -.05 : 5, l: slow ? 3 + Math.random() * 2 : 1.6 + Math.random(), s: slow ? .07 + Math.random() * .1 : .07 + Math.random() * .05, c: C[i % C.length], r: slow ? 0 : 6 }); } }
function fireworks([x, z]) { for (let k = 0; k < 9; k++) setTimeout(() => { const cx = x + rnd(-6, 6), cy = rnd(5, 9), cz = z + rnd(-7, 3), C = [pick(FETE), pick(FETE), '#fff6d8']; sfx('boom'); for (let i = 0; i < (CALM ? 10 : 40) && parts.length < PMAX; i++) { const a = i * 2.4, h = 1 - i / 20, r = Math.sqrt(Math.max(0, 1 - h * h)); parts.push({ x: cx, y: cy, z: cz, u: Math.cos(a) * r * 3.4, v: h * 3.4, w: Math.sin(a) * r * 3.4, g: 1.5, l: 1.4 + Math.random() * .6, s: .13, c: C[i % 3], r: 2 }); } }, k * 420); }
function animParts(dt) {
  if (S.fete === 1 && night > .5 && mode == 'live' && (animParts.t = (animParts.t || 0) - dt) < 0 && parts.length < 120) { animParts.t = .35; parts.push({ x: rnd(-6, 28), y: rnd(-3, 1), z: rnd(-8, 20), u: .12, v: .9, w: -.1, g: 0, l: 13, s: .26, c: pick(['#ffb45e', '#ffd98a', '#ff8f5e']), r: 0 }); }
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; if ((p.l -= dt) <= 0) { parts.splice(i, 1); continue; } p.v -= p.g * dt; p.x += p.u * dt; p.y += p.v * dt; p.z += p.w * dt; if (p.y < .04 && p.g > 0) { p.y = .04; p.u *= .85; p.w *= .85; p.v = 0; } }
  parts.forEach((p, i) => { const s = p.s * Math.min(1, p.l * 2); pE.set(p.l * p.r, p.l * p.r * .7, 0); pM.compose(pP.set(p.x, p.y, p.z), pQ.setFromEuler(pE), pS.set(s, s, s)); partM.setMatrixAt(i, pM); partM.setColorAt(i, _c.set(p.c)); }); if (partM.count || parts.length) { partM.count = parts.length; partM.instanceMatrix.needsUpdate = true; partM.instanceColor.needsUpdate = true; }
}
let flashT = 0; const flash = () => { if (!CALM) flashT = .3; };

// ----- Ciel, lumière, météo -----
const SKY = [[0, '#141a45', '#3b3a7a', '#8fa3ff', .55, .55], [5, '#232a63', '#8a5c93', '#8fa3ff', .5, .6], [6.6, '#5aa5d6', '#ffc3a0', '#ffb27a', 2, 1.05], [9, '#35b3dc', '#c9f0ec', '#fff0d2', 3, 1.45], [16, '#35b3dc', '#d8f2e6', '#fff0d2', 3, 1.45], [19, '#3f7fc0', '#ffb98a', '#ff9d5c', 2.3, 1.05], [21, '#2a2f70', '#c06a86', '#a99aff', .7, .65], [22.5, '#141a45', '#3b3a7a', '#8fa3ff', .55, .55], [24, '#141a45', '#3b3a7a', '#8fa3ff', .55, .55]];
let skyT = 0; const cA = new THREE.Color(), cB = new THREE.Color();
const mix = (a, b, k) => cA.set(a).lerp(cB.set(b), k).getStyle();
const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 260 }, (_, i) => { const a = i * 2.39, h = -30 + (i * 53 % 100) * 1.1; return [Math.cos(a) * 120 + 11, h, Math.sin(a) * 120 + 9]; }).flat(), 3));
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#fff6d8', size: 2.2, sizeAttenuation: false, transparent: true, fog: false })); scene.add(stars);
const RN = 420, rainPos = new Float32Array(RN * 6), rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const drops = Array.from({ length: RN }, () => ({ x: Math.random() * 28 - 3, y: Math.random() * 14, z: Math.random() * 24 - 3 }));
const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: '#e6f7ff', transparent: true, opacity: .6 })); rain.frustumCulled = false; scene.add(rain);
const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RN * 3), 3)); const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: '#fff', size: .11 })); snow.frustumCulled = false; scene.add(snow);
function updateSky(dt, t) {
  skyT -= dt; const w = S.weather, wet = isWet(w), BS = BIOMES[biome()].sky, grey = BS ? 0 : { cloud: .35, rain: .6, snow: .5, storm: .85, fog: .55 }[w] || 0;
  if (skyT <= 0) {
    skyT = .25; const h = S.min / 60; let i = 0; while (SKY[i + 1][0] < h) i++; const a = SKY[i], b = SKY[i + 1], k = (h - a[0]) / (b[0] - a[0]), day = Math.min(1, (a[4] + (b[4] - a[4]) * k) / 2), g = day > .6 ? w == 'storm' ? '#7f8ca3' : '#b8c9d3' : '#454a6b';
    const c1 = BS ? BS[0] : mix(mix(a[1], b[1], k), g, grey * .8), c2 = BS ? BS[1] : mix(mix(a[2], b[2], k), g, grey * .6); document.documentElement.style.setProperty('--sky1', c1); document.documentElement.style.setProperty('--sky2', c2);
    sun.color.set(a[3]).lerp(cB.set(b[3]), k); sun.intensity = (a[4] + (b[4] - a[4]) * k) * (1 - grey * .65); hemi.intensity = (a[5] + (b[5] - a[5]) * k) * (1 + grey * .1); hemi.color.set(day > .6 ? '#e4f6ff' : '#8f9be8'); hemi.groundColor.set(day > .6 ? '#e6b98f' : '#5a4a78'); if (BS) { sun.intensity = Math.max(sun.intensity, 1.9); hemi.intensity = Math.max(hemi.intensity, .95); }
    const an = (h - 6) / 13 * Math.PI, d = h > 5.5 && h < 20 ? an : Math.PI * .35; sun.position.set(W / 2 + Math.cos(d) * 24, 9 + Math.sin(d) * 22, D / 2 + 13); const n = Math.max(0, Math.min(1, h < 12 ? (7 - h) / 1.5 : (h - 18.5) / 1.8)), was = night; night = Math.max(n, grey > .45 ? .4 : 0); stars.material.opacity = Math.max(n * (1 - grey), BS ? BS[2] : 0);
    scene.fog.color.set(c2); const fg = w == 'fog' && !BS; scene.fog.near = fg ? V.dist * .55 : 400; scene.fog.far = fg ? V.dist * 2.1 : 900;
    if ((was > .35) != (night > .35) || updateSky.f) { updateSky.f = 0; S.objs.forEach(o => OBJ[o.t].light && viewObj(o)); }
    const c = [V.tx, V.tz], L = night > .35 ? S.objs.filter(o => OBJ[o.t].light).map(o => [o, center(o)]).sort((p, q) => Math.hypot(p[1][0] - c[0], p[1][1] - c[1]) - Math.hypot(q[1][0] - c[0], q[1][1] - c[1])) : []; bulbs.forEach((b, i) => { const o = L[i]; if (o) { b.position.set(o[1][0], 1.5, o[1][1]); b.intensity = 9 * Math.min(1, night * 1.2); } else b.intensity = 0; });
  }
  if (flashT > 0 || renderer.toneMappingExposure != EXPO) { flashT = Math.max(0, flashT - dt); renderer.toneMappingExposure = EXPO * (1 + flashT * 2.2); }
  rain.visible = !BS && (w == 'rain' || w == 'storm'); snow.visible = !BS && w == 'snow';
  if (rain.visible || snow.visible) { const sn = snow.visible, P = snowGeo.attributes.position.array, sp = w == 'storm' ? 24 : 16, tilt = w == 'storm' ? .22 : .05; drops.forEach((d, i) => { d.y -= dt * (sn ? 1.6 : sp); if (d.y < 0) d.y += 13; const x = Math.floor(d.x), z = Math.floor(d.z), hide = inb(x, z) && indoor[idx(x, z)] ? -200 : 0; if (sn) { P[i * 3] = d.x + Math.sin(t + i) * .4; P[i * 3 + 1] = d.y + hide; P[i * 3 + 2] = d.z; } else { const j = i * 6; rainPos[j] = d.x; rainPos[j + 1] = d.y + hide; rainPos[j + 2] = d.z; rainPos[j + 3] = d.x + tilt; rainPos[j + 4] = d.y + .45 + hide; rainPos[j + 5] = d.z; } }); (sn ? snowGeo : rainGeo).attributes.position.needsUpdate = true; }
  clouds.forEach(c => { c.position.x += c.userData.v * dt * (w == 'storm' ? 3 : 1); if (c.position.x > 62) c.position.x = -48; }); isles.forEach((g, i) => g.position.y = g.userData.y + Math.sin(t * .4 + i * 2) * .5);
  const u = taxi.userData; if (u.k > 0) u.k = Math.max(0, u.k - dt * .22); const e = Math.sin(u.k * Math.PI); taxi.position.set(DOCK.x + 3.6 + e * 34, .1 + e * 9 + Math.sin(t * 2) * .06, 20.4 + e * 12); taxi.rotation.z = e * .25; animObjs(dt); animParts(dt);
}
let EXPO = 1.12;

// ----- Caméra -----
let PXR = 1; function resize() { const w = innerWidth, h = innerHeight; PXR = Math.min(devicePixelRatio, OPT.gfx == 2 ? 2 : OPT.gfx == 1 ? 1.5 : 1); renderer.setPixelRatio(PXR); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
let offX = 0, offY = 0, liveH = 200;
function updateCam(dt, m) {
  const w = innerWidth, h = innerHeight, q = 1 - Math.exp(-5 * dt), live = m == 'live'; if (live && !AVR.cin) { const s = sel(), r = S && R[s.id]; if (r && r.g && !s.away && (OPT.follow == 2 || OPT.follow == 1 && r.joy)) { const f = 1 - Math.exp(-5 * dt); V.tx += (r.vx - V.tx) * f; V.tz += (r.vz - V.tz) * f; } }
  // la scène se centre dans la zone laissée libre par les panneaux
  const plein = live && !AVR.cin; offX += ((plein && w > 600 ? -Math.min(190, w * .15) * (OPT.side ? 1 : -1) * (liveH > 190 ? 1 : .35) : 0) - offX) * q; offY += ((plein ? w > 600 ? h * .05 : Math.max(0, Math.min(h * .2, liveH / 2 - 60)) : m == 'build' ? h * .11 : 0) - offY) * q; camera.setViewOffset(w, h, offX, offY, w, h);
  const k = 1 - Math.exp(-9 * dt); V.az += (V.taz - V.az) * k; V.el += (V.tel - V.el) * k; V.dist += (V.tdist - V.dist) * k; const f = Math.max(1, 1.15 / camera.aspect), d = V.dist * Math.min(2.1, f);
  camera.position.set(V.tx + Math.sin(V.az) * Math.cos(V.el) * d, V.ty + Math.sin(V.el) * d, V.tz + Math.cos(V.az) * Math.cos(V.el) * d); camera.lookAt(V.tx, V.ty, V.tz); cutWalls();
}
function pan(dx, dy) { const s = V.dist * .0011, c = Math.cos(V.az), n = Math.sin(V.az); V.tx = Math.max(-1, Math.min(W + 1, V.tx - (dx * c + dy * n * 1.3) * s)); V.tz = Math.max(-2, Math.min(D + 3, V.tz - (-dx * n + dy * c * 1.3) * s)); }
const viewHome = () => { const ph = innerWidth < 600; Object.assign(V, { tx: ph ? 11.5 : 10, tz: ph ? 10 : 9.5, taz: .62, tel: .78, tdist: innerWidth < 1100 ? 39 : 35 }); };
const ray = new THREE.Raycaster(), mv = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitP = new THREE.Vector3();
const setRay = (x, y) => { mv.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); ray.setFromCamera(mv, camera); };
function groundAt(x, y) { setRay(x, y); return ray.ray.intersectPlane(plane, hitP) ? { x: hitP.x, z: hitP.z } : null; }
function vis(o) { while (o) { if (!o.visible) return false; o = o.parent; } return true; }
function pickAt(x, y, what) {
  setRay(x, y); const L = ray.intersectObjects(what || [gSims, gObjs, gFinds], true);
  for (const h of L) { if (h.object.parent && !vis(h.object)) continue; let o = h.object; while (o) { const u = o.userData; if (u.sim || u.obj || u.wall || u.pet || u.find !== undefined) return { ...u, p: h.point }; o = o.parent; } } return null;
}
const proj = new THREE.Vector3(); function toScreen(x, y, z) { proj.set(x, y, z).project(camera); return [(proj.x + 1) / 2 * innerWidth, (1 - proj.y) / 2 * innerHeight]; }

// ----- Vignettes 3D : dessinées à la demande, quelques-unes par image -----
let thumbR, thumbS, thumbC; const thumbs = new Map(), thWant = new Map();
const FRAMES = { face: [[.5, 1.62, 2.3], [0, 1.4, 0]], hat: [[.6, 1.85, 2.7], [0, 1.52, 0]], bust: [[.9, 1.5, 3.4], [0, 1.02, 0]], legs: [[.9, 1, 3.3], [0, .5, 0]], body: [[.9, 1.6, 5], [0, .92, 0]] };
function thumb(key, make, frame) {
  if (thumbs.has(key)) return thumbs.get(key); if (!thumbR) { thumbR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); thumbR.setSize(176, 176); thumbR.toneMapping = THREE.ACESFilmicToneMapping; thumbR.toneMappingExposure = 1.15; thumbS = new THREE.Scene(); thumbS.add(new THREE.HemisphereLight('#ffffff', '#e8c4a8', 1.9)); const l = new THREE.DirectionalLight('#fff4e0', 2.6); l.position.set(3, 5, 4); thumbS.add(l); thumbC = new THREE.PerspectiveCamera(24, 1, .1, 60); }
  const g = make(); thumbS.add(g); g.updateMatrixWorld(true); const F = FRAMES[frame], hs = (g.userData.J || {}).hs || 1; if (F) { thumbC.position.set(F[0][0], F[0][1] * hs, F[0][2]); thumbC.lookAt(F[1][0], F[1][1] * hs, 0); } else { const b = new THREE.Box3().setFromObject(g), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), r = Math.max(.35, s.length() / 2) / Math.sin(.209) * .98; thumbC.position.set(c.x + r * .5, c.y + r * .42, c.z + r * .76); thumbC.lookAt(c); }
  thumbR.render(thumbS, thumbC); const u = thumbR.domElement.toDataURL('image/webp', .85); thumbS.remove(g); dispose(g); if (thumbs.size > 1100) thumbs.delete(thumbs.keys().next().value); thumbs.set(key, u); return u;
}
const thMake = new Map();
// balise d'une vignette : l'image arrive quand elle est prête
function thImg(key, make, frame, cls = '') { thMake.set(key, [make, frame]); if (thMake.size > 1600) thMake.delete(thMake.keys().next().value); return `<img alt="" ${cls ? `class="${cls}" ` : ''}data-th="${esc(key)}">`; }
const objTh = (t, c, wd) => thImg('o' + t + '|' + c + '|' + (wd || 0), () => buildObj(t, c, true, '#3fa65a', wd));
const simTh = (L, age = 'adulte', frame = 'face', cls) => thImg(frame + age + JSON.stringify(L), () => { const g = buildSim(L, age); poseSim(g.userData.J, 'idle', .5, 1, true); return g; }, frame, cls), face = s => simTh(s.look, s.age);
const petTh = p => thImg('p' + p.k + p.c + (p.acc || ''), () => buildPet(p.k, p.c, p.acc)), findTh = id => thImg('c' + id, () => buildFind(id));
const seen = 'IntersectionObserver' in window ? new IntersectionObserver(L => L.forEach(e => { if (e.isIntersecting) { seen.unobserve(e.target); thWant.set(e.target, e.target.dataset.th); } }), { rootMargin: '120px' }) : null;
function fillTh(el) { el.querySelectorAll('img[data-th]').forEach(i => { const k = i.dataset.th; if (i._k == k) return; i._k = k; const u = thumbs.get(k); if (u) i.src = u; else seen ? seen.observe(i) : thWant.set(i, k); }); }
function drawTh() { const t0 = performance.now(); for (const [i, k] of thWant) { thWant.delete(i); if (!i.isConnected || i.dataset.th != k) continue; const m = thMake.get(k); if (m) i.src = thumb(k, ...m); if (performance.now() - t0 > 9) break; } }
