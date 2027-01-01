'use strict';
/* ───────── Relief, eau, ciel, arbres ───────── */
const MAPS = {
  fleuve: {
    name: 'Val de Sauge', desc: 'Un large fleuve traverse des prairies ouvertes. Idéal pour débuter.',
    h(x, z, n) {
      const r = hyp(x, z), rx = 268 + 95 * Math.sin(z / 430 + .3) + 46 * Math.sin(z / 171 + 1), d = Math.abs(x - rx), half = 46 + 16 * Math.sin(z / 500);
      const flat = 7 + n.fbm(x / 340, z / 340, 3) * 5, hill = 12 + n.fbm(x / 620 + 3, z / 620, 5) * 62 + sstep(1300, 3600, r) * (n.ridge(x / 1500, z / 1500, 5) * 420 - 60);
      let h = lerp(flat, Math.max(hill, 5), sstep(420, 1300, r)); h = lerp(h, 6, 1 - sstep(80, 420, d) * .999);
      return lerp(-9, h, sstep(half - 14, half + 34, d));
    }, flow: (x, z) => [Math.cos(z / 430 + .3) * .22, 1], res: 1
  },
  baie: {
    name: 'Baie des Cormorans', desc: 'Une côte au sud, des collines au nord et beaucoup de vent.',
    h(x, z, n) {
      const coast = 250 + 85 * Math.sin(x / 310) + n.fbm(x / 260, 4.2, 3) * 150 + 150 * sstep(300, 1500, Math.abs(x)), d = coast - z, r = hyp(x, z);
      const flat = 8 + n.fbm(x / 340, z / 340, 3) * 5, hill = 16 + n.fbm(x / 640, z / 640 + 7, 5) * 90 + sstep(900, 3400, -z) * n.ridge(x / 1300, z / 1300, 5) * 460;
      let h = lerp(flat, Math.max(6, hill), sstep(430, 1300, r)); const cl = n.n(x / 420, 9.1) > .1 ? 26 : 90;
      return d < 0 ? Math.max(-26, -1 + d * .07) : lerp(-1, h, sstep(-4, cl, d));
    }, flow: () => [.5, .16], res: 1
  },
  lac: {
    name: 'Lac de Montfaucon', desc: 'Un lac d’altitude cerné de sommets enneigés. Place limitée, vue imprenable.',
    h(x, z, n) {
      const a = Math.atan2(z + 40, x - 520), e = hyp((x - 520) / 1.15, z + 40) * (1 + .13 * Math.sin(a * 3 + 1) + .07 * Math.sin(a * 5)), r = hyp(x, z);
      const flat = 9 + n.fbm(x / 320, z / 320, 3) * 6, m = sstep(850, 2600, hyp(x - 200, z)), hill = 18 + n.fbm(x / 520, z / 520, 5) * 70 + m * n.ridge(x / 1250 + 2, z / 1250, 6) * 640;
      const h = lerp(flat, Math.max(7, hill), sstep(420, 1250, r)); return lerp(-15, h, sstep(262, 345, e));
    }, flow: (x, z) => { const dx = x - 520, dz = z + 40, l = hyp(dx, dz) || 1; return [-dz / l * .5, dx / l * .5]; }, res: 1
  },
  archipel: {
    name: 'Les Sept-Îles', desc: 'Un archipel à relier par des ponts. Pour bâtisseurs aguerris.',
    h(x, z, n) {
      const isl = [[0, 0, 520], [-1050, -100, 470], [980, -520, 430], [860, 720, 460], [-480, 1090, 420], [-620, -1120, 400], [280, -1220, 330]]; let m = -99, wob = n.fbm(x / 230, z / 230, 4) * 210;
      for (const [a, b, R] of isl) m = Math.max(m, R + wob - hyp(x - a, z - b));
      const h = m > 0 ? lerp(0, 8 + n.fbm(x / 300, z / 300, 4) * 9 + sstep(500, 1400, hyp(x, z)) * n.ridge(x / 500, z / 500, 4) * 40, sstep(0, 70, m)) : Math.max(-24, m * .12);
      return Math.max(h, m > 70 ? 4 : -99);
    }, flow: () => [.3, .35], res: 1
  }
};
/* couloir d’autoroute : l’accès routier de chaque carte */
const HWY_Z = -60;
const T = { H: new Float32Array(HN * HN), lock: new Float32Array(HN * HN), noise: null, map: null, chunks: [], dirty: new Set() };

function mapH(x, z) {
  let h = T.map.h(x, z, T.noise);
  const isW = x < -210; if (isW && S.map !== 'archipel') { const d = Math.abs(z - HWY_Z); if (d < 170) h = lerp(8, h, sstep(46, 170, d) * sstep(210, 420, -x) + (1 - sstep(210, 420, -x)) * sstep(20, 60, d)); }
  return h;
}
const hi = (i, j) => j * HN + i;
function groundH(x, z) {
  const fx = (x + HALF) / CELL, fz = (z + HALF) / CELL;
  if (fx < 0 || fz < 0 || fx >= HN - 1 || fz >= HN - 1) return mapH(x, z);
  const i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, H = T.H, k = hi(i, j);
  // même découpe de triangles que le maillage
  const h00 = H[k], h10 = H[k + 1], h01 = H[k + HN], h11 = H[k + HN + 1];
  return a + b < 1 ? h00 + (h10 - h00) * a + (h01 - h00) * b : h11 + (h01 - h11) * (1 - a) + (h10 - h11) * (1 - b);
}
const slopeAt = (x, z) => hyp(groundH(x + 8, z) - groundH(x - 8, z), groundH(x, z + 8) - groundH(x, z - 8)) / 16;
const tileOf = (x, z) => { const i = Math.floor((x + HALF) / TILE), j = Math.floor((z + HALF) / TILE); return i < 0 || j < 0 || i >= NT || j >= NT ? -1 : j * NT + i; };
const owned = (x, z) => { const t = tileOf(x, z); return t >= 0 && !!S.tiles[t]; };

function genTerrain() {
  T.map = MAPS[S.map]; T.noise = new Noise(S.seed * 7919 + 13); T.lock.fill(99);
  for (let j = 0; j < HN; j++) for (let i = 0; i < HN; i++) T.H[hi(i, j)] = mapH(i * CELL - HALF, j * CELL - HALF);
  // raccord exact avec le décor lointain (pas de 64 m)
  for (let k = 0; k < HN - 1; k++) { const a = k - k % 8, t = (k % 8) / 8; for (const f of [q => hi(q, 0), q => hi(q, HN - 1), q => hi(0, q), q => hi(HN - 1, q)]) if (t) T.H[f(k)] = lerp(T.H[f(a)], T.H[f(a + 8)], t); }
}

/* ── matériau du sol ── */
let terrainMat, waterMat, skyMat;
function makeTerrainMat() {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uTiles: T.uTiles, uGrid: T.uGrid });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz; vNw=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW; varying vec3 vNw; uniform float uOverlay,uWet,uUnder,uGrid; uniform sampler2D uLight,uOvTex,uTiles;${GLSL_SKY}${GLSL_N}${GLSL_CLOUD}`)
      .replace('#include <color_fragment>', `
vec2 p=vW.xz; vec2 wuv=(p+1600.)/3200.; float inside=step(0.,wuv.x)*step(wuv.x,1.)*step(0.,wuv.y)*step(wuv.y,1.);
float cd=length(cameraPosition-vW); float slope=1.-vNw.y;
float n1=fb(p*.006),n2=fb(p*.05+9.),n3=vn(p*1.7)*.6+vn(p*4.1)*.4; float near=1.-smoothstep(120.,700.,cd);
vec4 li=inside*texture2D(uLight,wuv); float urban=smoothstep(.02,.35,li.g);
vec3 g1=vec3(.135,.225,.055),g2=vec3(.21,.29,.075),g3=vec3(.30,.31,.11);
vec3 g=mix(g1,g2,smoothstep(.3,.7,n1)); g=mix(g,g3,smoothstep(.55,.8,n2)*.5); g*=.82+.36*mix(.5,n3,near);
// bocage : parcelles cultivées
vec2 q=mat2(.92,-.39,.39,.92)*p; q+=vec2(vn(p*.004)*60.,vn(p*.004+5.)*60.); vec2 cs=vec2(150.,96.); float row=floor(q.y/cs.y); q.x+=h21(vec2(row,3.))*140.; vec2 ci=floor(q/cs),cf=fract(q/cs); float hh=h21(ci+.5);
float fm=smoothstep(.46,.56,fb(p*.0016+4.))*(1.-smoothstep(.02,.07,slope))*(1.-urban)*step(3.2,vW.y)*(1.-smoothstep(30.,55.,vW.y));
vec3 fc=hh<.25?vec3(.44,.34,.11):hh<.45?vec3(.16,.27,.06):hh<.6?vec3(.25,.16,.085):hh<.8?vec3(.30,.35,.09):vec3(.12,.22,.06);
float fur=.9+.1*sin((hh>.5?q.x:q.y)*1.6)*near; float ed=smoothstep(0.,.03,min(min(cf.x,1.-cf.x)*cs.x/cs.y,min(cf.y,1.-cf.y)));
g=mix(g,mix(vec3(.07,.13,.035),fc*fur*(.85+.3*n2),ed),fm*.9);
g=mix(g,vec3(.17,.26,.075)*(.85+.3*mix(.5,n3,near)),urban*.7);
vec3 rock=mix(vec3(.21,.195,.175),vec3(.33,.31,.28),n2)*(.75+.5*vn(p*.4+vW.y*.35));
g=mix(g,rock,smoothstep(.14,.30,slope+n2*.06-.03));
vec3 sand=vec3(.55,.45,.29)*(.86+.28*mix(.5,n3,near)); g=mix(sand,g,smoothstep(1.3,3.4,vW.y+n2*1.3-.6));
g=mix(vec3(.10,.115,.085),g,smoothstep(-5.,.4,vW.y));
float sn=smoothstep(150.,205.,vW.y+n2*50.-25.)*(1.-smoothstep(.32,.5,slope)); g=mix(g,vec3(.82,.86,.92),sn);
g=mix(g,vec3(.11,.09,.06)*(.8+.4*n2),li.b*.85);
g=mix(vec3(dot(g,vec3(.35,.55,.1))),g,.80)*.94; diffuseColor.rgb=g*(1.-uWet*.35);
float inB=1.; if(inside>.5){ float ow=texture2D(uTiles,wuv).r; inB=ow; }
else inB=0.;
diffuseColor.rgb*=mix(1.,cloudSh(p),1.);
vec3 emisT=vec3(0.);
if(uOverlay>.01){ float lum=dot(g,vec3(.3,.5,.2)); vec3 b=vec3(.42,.45,.47)*(.62+lum*1.4); if(vW.y<.3) b=vec3(.24,.31,.36); vec4 o=inside*texture2D(uOvTex,wuv); b=mix(b,o.rgb,o.a); diffuseColor.rgb=mix(diffuseColor.rgb,b,uOverlay); }
if(uUnder>.01) diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.42,uUnder);
if(uGrid>.01){ vec2 tg=abs(fract(wuv*5.+.5)-.5)*640.; float ln=(1.-smoothstep(1.5,1.5+fwidth(p.x)*1.5+.5,min(tg.x,tg.y)))*inside; diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.55,.12,.1),diffuseColor.rgb,.25+.75*inB)*(inB>.5?1.:.8),uGrid*.75*inside); emisT+=vec3(1.,.8,.25)*ln*uGrid*.5; }
`).replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=emisT+diffuseColor.rgb*vec3(1.,.62,.28)*li.r*uNight*2.1*uLamp*(1.-uOverlay);`)
      .replace('uniform float uOverlay', 'uniform float uLamp,uOverlay');
  };
  return m;
}
/* textures de contexte : R lumière urbaine, G urbanisation, B sol souillé/labouré */
T.uTiles = { value: null }; T.uGrid = { value: 0 };
T.lightData = new Uint8Array(PN * PN * 4);
T.ovData = new Uint8Array(256 * 256 * 4);
T.tileData = new Uint8Array(NT * NT * 4);
function makeCtxTextures() {
  const mk = (d, n, f) => { const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); t.magFilter = t.minFilter = f; t.needsUpdate = true; return t; };
  U.uLight.value = mk(T.lightData, PN, THREE.LinearFilter); U.uOvTex.value = mk(T.ovData, 256, THREE.LinearFilter); T.uTiles.value = mk(T.tileData, NT, THREE.NearestFilter);
}
function syncTiles() { for (let i = 0; i < NT * NT; i++) T.tileData[i * 4] = S.tiles[i] ? 255 : 0; T.uTiles.value.needsUpdate = true; }

/* ── maillages ── */
const TQ = 80; // quads par morceau
let terrainGroup, outer, water, sky;
function buildTerrain(scene) {
  terrainMat ||= makeTerrainMat();
  if (!terrainGroup) {
    terrainGroup = new THREE.Group(); scene.add(terrainGroup);
    const N = TQ + 1, idx = new Uint16Array(TQ * TQ * 6); let q = 0;
    for (let j = 0; j < TQ; j++) for (let i = 0; i < TQ; i++) { const a = j * N + i; idx[q++] = a; idx[q++] = a + N; idx[q++] = a + 1; idx[q++] = a + 1; idx[q++] = a + N; idx[q++] = a + N + 1; }
    const ib = new THREE.BufferAttribute(idx, 1);
    for (let cj = 0; cj < NT; cj++) for (let ci = 0; ci < NT; ci++) {
      const g = new THREE.BufferGeometry(); g.setIndex(ib);
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * N * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * N * 3), 3));
      const m = new THREE.Mesh(g, terrainMat); m.receiveShadow = true; m.castShadow = false; T.chunks.push({ m, ci, cj }); terrainGroup.add(m);
    }
  }
  T.chunks.forEach((_, i) => T.dirty.add(i)); flushTerrain();
  // décor lointain
  if (outer) { scene.remove(outer); outer.geometry.dispose(); }
  const E = 7680, st = 64, N = E * 2 / st + 1, pos = new Float32Array(N * N * 3), nor = new Float32Array(N * N * 3), ind = [];
  const oh = (x, z) => mapH(x, z);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i * st - E, z = j * st - E, k = (j * N + i) * 3, ins = Math.abs(x) < HALF && Math.abs(z) < HALF;
    pos[k] = x; pos[k + 1] = ins ? -80 : oh(x, z); pos[k + 2] = z;
    const e = 40, nx = oh(x - e, z) - oh(x + e, z), nz = oh(x, z - e) - oh(x, z + e), l = hyp(nx, 2 * e, nz); nor[k] = nx / l; nor[k + 1] = 2 * e / l; nor[k + 2] = nz / l;
    if (i < N - 1 && j < N - 1) { const cx = x + 32, cz = z + 32; if (Math.abs(cx) > HALF || Math.abs(cz) > HALF) { const a = j * N + i; ind.push(a, a + N, a + 1, a + 1, a + N, a + N + 1); } }
  }
  // les sommets du bord gardent leur vraie hauteur
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i * st - E, z = j * st - E; if (Math.abs(x) <= HALF && Math.abs(z) <= HALF && (Math.abs(x) === HALF || Math.abs(z) === HALF)) pos[(j * N + i) * 3 + 1] = groundH(clamp(x, -HALF, HALF - .01), clamp(z, -HALF, HALF - .01)); }
  const g = new THREE.BufferGeometry(); g.setIndex(ind); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  outer = new THREE.Mesh(g, terrainMat); scene.add(outer);
  buildWater(scene); buildSky(scene);
}
function markTerrain(x0, z0, x1, z1) {
  const a = clamp(Math.floor((x0 + HALF - 9) / TILE), 0, NT - 1), b = clamp(Math.floor((x1 + HALF + 9) / TILE), 0, NT - 1), c = clamp(Math.floor((z0 + HALF - 9) / TILE), 0, NT - 1), d = clamp(Math.floor((z1 + HALF + 9) / TILE), 0, NT - 1);
  for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) T.dirty.add(j * NT + i);
}
function flushTerrain() {
  if (!T.dirty.size) return; const N = TQ + 1, H = T.H;
  for (const id of T.dirty) {
    const { m, ci, cj } = T.chunks[id], P = m.geometry.attributes.position, Q = m.geometry.attributes.normal, p = P.array, n = Q.array;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const gi = ci * TQ + i, gj = cj * TQ + j, k = (j * N + i) * 3; p[k] = gi * CELL - HALF; p[k + 1] = H[hi(gi, gj)]; p[k + 2] = gj * CELL - HALF;
      const nx = H[hi(Math.max(gi - 1, 0), gj)] - H[hi(Math.min(gi + 1, HN - 1), gj)], nz = H[hi(gi, Math.max(gj - 1, 0))] - H[hi(gi, Math.min(gj + 1, HN - 1))], l = Math.sqrt(nx * nx + 256 + nz * nz); n[k] = nx / l; n[k + 1] = 16 / l; n[k + 2] = nz / l;
    }
    P.needsUpdate = Q.needsUpdate = true; m.geometry.computeBoundingSphere();
  }
  T.dirty.clear(); T.waterDirty = true;
}
let hTexN, hTexF;
function syncWaterDepth() {
  const hf = THREE.DataUtils.toHalfFloat;
  if (!hTexN) { hTexN = new THREE.DataTexture(new Uint16Array(HN * HN), HN, HN, THREE.RedFormat, THREE.HalfFloatType); hTexN.magFilter = hTexN.minFilter = THREE.LinearFilter; }
  const d = hTexN.image.data, H = T.H; for (let i = 0; i < d.length; i++) d[i] = hf(H[i]); hTexN.needsUpdate = true; T.waterDirty = false;
}
function buildWater(scene) {
  const hf = THREE.DataUtils.toHalfFloat, N = 161, d = new Uint16Array(N * N), E = 7680;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) d[j * N + i] = hf(clamp(mapH(i * 96 - E, j * 96 - E), -60, 600));
  if (hTexF) hTexF.dispose(); hTexF = new THREE.DataTexture(d, N, N, THREE.RedFormat, THREE.HalfFloatType); hTexF.magFilter = hTexF.minFilter = THREE.LinearFilter; hTexF.needsUpdate = true; syncWaterDepth();
  if (!water) {
    waterMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: true, uniforms: { ...U, uHN: { value: hTexN }, uHF: { value: hTexF }, uFlow: { value: new THREE.Vector2(0, 1) }, uFogC: FOG.c, uFogD: FOG.d },
      vertexShader: `varying vec3 vW; void main(){ vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
      fragmentShader: `precision highp float; varying vec3 vW; uniform sampler2D uHN,uHF,uPol; uniform vec2 uFlow; uniform vec3 uFogC; uniform float uFogD,uOverlay,uUnder,uWet;${GLSL_SKY}${GLSL_N}${GLSL_CLOUD}
vec3 wn(vec2 p){ float t=uTime; vec2 f=uFlow; vec2 a=p*.035-f*t*.10,b=p*.09+vec2(.3,-.2)*t*.12-f*t*.12,c=p*.31-f*t*.35; float e=.6; 
 #define W(q) (vn(q)*1.6+0.)
 float h=W(a)+.55*vn(b)+.22*vn(c); float hx=W(a+vec2(e*.035,0.))+.55*vn(b+vec2(e*.09,0.))+.22*vn(c+vec2(e*.31,0.)); float hz=W(a+vec2(0.,e*.035))+.55*vn(b+vec2(0.,e*.09))+.22*vn(c+vec2(0.,e*.31));
 return normalize(vec3((h-hx)*1.15,1.,(h-hz)*1.15)); }
void main(){ vec2 p=vW.xz; vec2 uv=(p+1600.)/3200.; bool ins=uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.;
 float h=ins?texture2D(uHN,(uv*400.+.5)/401.).r:texture2D(uHF,((p+7680.)/96.+.5)/161.).r; float dp=max(-h,0.);
 vec3 V=normalize(cameraPosition-vW); float dist=length(cameraPosition-vW); vec3 N=wn(p); N=normalize(mix(N,vec3(0.,1.,0.),smoothstep(150.,2600.,dist)*.85));
 float day=1.-uNight; vec3 sh=vec3(.085,.30,.29),de=vec3(.012,.075,.125); vec3 body=mix(sh,de,smoothstep(0.,9.,dp))*(.12+.95*day)*cloudSh(p);
 float pol=ins?texture2D(uPol,uv).r:0.; body=mix(body,vec3(.13,.10,.035)*(.15+day),pol*.85);
 float fr=.03+.97*pow(1.-max(dot(N,V),0.),5.); vec3 R=reflect(-V,N); R.y=abs(R.y); vec3 sk=skyCol(R); 
 vec3 H=normalize(uSunDir+V); float sp=pow(max(dot(N,H),0.),420.)*7.+pow(max(dot(N,H),0.),60.)*.12; vec3 col=mix(body,sk,clamp(fr*(1.-pol*.5),0.,.92))+uSunCol*sp*(1.-uNight)*step(0.,uSunDir.y);
 float fo=smoothstep(.95,.1,dp+vn(p*.5+uTime*.25)*.7-.1+.25*sin(dp*5.-uTime*1.4)); fo*=.55+.45*vn(p*1.9-uTime*.2); col=mix(col,vec3(.85,.9,.92)*(.14+.95*day),fo*.62);
 float a=clamp(smoothstep(0.,2.6,dp)*.55+.42+fr,0.,1.)*smoothstep(-.02,.14,dp);
 if(uOverlay>.01){ col=mix(col,mix(vec3(.17,.27,.36),vec3(.30,.20,.05),pol)*(.8+.2*day),uOverlay*.85);} if(uUnder>.01) col*=1.-uUnder*.45;
 float fg=1.-exp(-uFogD*uFogD*dist*dist); col=mix(col,uFogC,fg); gl_FragColor=vec4(col,a); }`
    });
    water = new THREE.Mesh(new THREE.PlaneGeometry(15360, 15360).rotateX(-Math.PI / 2), waterMat); water.renderOrder = 1; scene.add(water);
  }
  waterMat.uniforms.uHF.value = hTexF; const f = T.map.flow(200, 0); waterMat.uniforms.uFlow.value.set(f[0], f[1]);
}
const FOG = { c: { value: new THREE.Color(.7, .8, .9) }, d: { value: .00022 } };
function buildSky(scene) {
  if (sky) return;
  skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...U },
    vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
    fragmentShader: `precision highp float; varying vec3 vD; uniform float uOverlay;${GLSL_SKY}${GLSL_N}
void main(){ vec3 d=normalize(vD); vec3 c=skyCol(d); float s=dot(d,uSunDir); c+=uSunCol*smoothstep(.99955,.9998,s)*9.*(1.-uNight);
 vec3 md=normalize(vec3(-uSunDir.x,abs(uSunDir.y)+.25,-uSunDir.z)); float m=dot(d,md); c+=vec3(.75,.82,1.)*(smoothstep(.99965,.9998,m)*1.6+pow(max(m,0.),400.)*.12)*uNight;
 if(uNight>.05&&d.y>0.){ vec3 q=d*170.; vec2 g=floor(q.xz/(.3+d.y)*1.)+floor(q.y); float st=h21(g); vec2 f=fract(q.xz/(.3+d.y))-.5; c+=vec3(.9,.95,1.)*step(.986,st)*smoothstep(.22,.0,length(f))*uNight*(.5+.5*sin(uTime*2.+st*900.))*smoothstep(0.,.2,d.y); }
 if(d.y>.012){ vec2 p=d.xz/(d.y+.09)*1.25+uTime*vec2(.0045,.002); float n=fb(p*1.6)+fb(p*4.7+3.)*.33-.16; float k=smoothstep(1.-uCloud-.06,1.-uCloud+.34,n)*smoothstep(.012,.2,d.y); float n2=fb((p+uSunDir.xz*.10)*1.6)+fb((p+uSunDir.xz*.1)*4.7+3.)*.33-.16; float l=clamp(.62+(n-n2)*3.2,0.,1.); vec3 cc=mix(uZen*.55+uHor*.35,uSunCol*.62+uHor*.5,l); cc=mix(cc,uHor*.9+.004,uNight*.85); c=mix(c,cc,k*.88); }
 c=mix(c,uHor,smoothstep(.09,-.02,d.y)); gl_FragColor=vec4(c,1.); }`
  });
  sky = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), skyMat); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
}

/* ── aplanissement du terrain ── */
function flattenAlong(pts, half, hard = 11, soft = 30) {      // pts:[x,y,z]
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[2]); z1 = Math.max(z1, p[2]); }
  const M = half + hard + soft, i0 = clamp(Math.floor((x0 - M + HALF) / CELL), 1, HN - 2), i1 = clamp(Math.ceil((x1 + M + HALF) / CELL), 1, HN - 2), j0 = clamp(Math.floor((z0 - M + HALF) / CELL), 1, HN - 2), j1 = clamp(Math.ceil((z1 + M + HALF) / CELL), 1, HN - 2);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const x = i * CELL - HALF, z = j * CELL - HALF; let bd = 1e9, by = 0;
    for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1], dx = b[0] - a[0], dz = b[2] - a[2], L = dx * dx + dz * dz || 1, t = clamp(((x - a[0]) * dx + (z - a[2]) * dz) / L, 0, 1), d = hyp(a[0] + dx * t - x, a[2] + dz * t - z); if (d < bd) { bd = d; by = a[1] + (b[1] - a[1]) * t; } }
    const e = bd - half, k = hi(i, j); if (e > hard + soft) continue; const y = by - .28;
    if (e <= hard) { if (e <= T.lock[k]) { T.H[k] = y; T.lock[k] = Math.max(e, -5); } } else if (T.lock[k] > hard) { const w = 1 - sstep(hard, hard + soft, e); if (T.H[k] > .5 || y > T.H[k] && T.H[k] > -1) T.H[k] = lerp(T.H[k], y, w); }
  }
  markTerrain(x0 - M, z0 - M, x1 + M, z1 + M);
}
function flattenRect(x, z, w, d, rot, y, hard = 5, soft = 16) {
  const c = Math.cos(rot), s = Math.sin(rot), R = hyp(w, d) / 2 + hard + soft; const i0 = clamp(Math.floor((x - R + HALF) / CELL), 1, HN - 2), i1 = clamp(Math.ceil((x + R + HALF) / CELL), 1, HN - 2), j0 = clamp(Math.floor((z - R + HALF) / CELL), 1, HN - 2), j1 = clamp(Math.ceil((z + R + HALF) / CELL), 1, HN - 2);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const dx = i * CELL - HALF - x, dz = j * CELL - HALF - z, lx = Math.abs(dx * c - dz * s) - w / 2, lz = Math.abs(dx * s + dz * c) - d / 2, e = Math.max(lx, lz), k = hi(i, j); if (e > hard + soft || T.lock[k] < 11 && e > -1) continue;
    if (e <= hard) { if (T.lock[k] >= 11) T.lock[k] = 11.5; T.H[k] = y - .28; } else if (T.lock[k] > 12 && T.H[k] > .5) T.H[k] = lerp(T.H[k], y - .28, 1 - sstep(hard, hard + soft, e));
  }
  markTerrain(x - R, z - R, x + R, z + R);
}

/* ── ressources naturelles ── */
const RES = { fert: new Uint8Array(GN * GN), wood: new Uint8Array(GN * GN), ore: new Uint8Array(GN * GN), oil: new Uint8Array(GN * GN) };
const gi = (x, z) => clamp(((z + HALF) / GS) | 0, 0, GN - 1) * GN + clamp(((x + HALF) / GS) | 0, 0, GN - 1);
function genResources() {
  const n = new Noise(S.seed * 31 + 5);
  for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) {
    const x = (i + .5) * GS - HALF, z = (j + .5) * GS - HALF, k = j * GN + i, land = groundH(x, z) > 2 ? 1 : 0;
    RES.fert[k] = land * 255 * sstep(.08, .3, n.fbm(x / 420, z / 420, 3)); RES.ore[k] = land * 255 * sstep(.22, .4, n.fbm(x / 330 + 40, z / 330, 3)); RES.oil[k] = land * 255 * sstep(.24, .42, n.fbm(x / 300 - 70, z / 300, 3)); RES.wood[k] = 0;
  }
}
