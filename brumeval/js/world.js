/* Brumeval — le monde en 3D : terrain, océan, brume, saisons, jour et nuit, bâtiments, routes, habitants. */
const lerp = (a, b, t) => a + (b - a) * t, sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const easeBack = t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
const col = h => new THREE.Color(h);
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

const SKINS = [ // printemps, été, automne, hiver
  { la: '#8fcf62', lb: '#ffb3cb', ga: '#9ed65b', gb: '#79c25a', crop: '#8fd05a', ch: .45, deep: '#1f8f9e', shal: '#6fd8cf', snow: 0 },
  { la: '#4fa850', lb: '#8cc049', ga: '#86c24a', gb: '#a9cb52', crop: '#d9d05a', ch: .85, deep: '#177f9c', shal: '#5fd6d2', snow: 0 },
  { la: '#f08a35', lb: '#dc4f34', ga: '#c8b455', gb: '#d79c4e', crop: '#f5c23c', ch: 1.1, deep: '#1f7488', shal: '#69bdb6', snow: 0 },
  { la: '#c9b8a4', lb: '#b9a696', ga: '#c3cdb9', gb: '#aebcab', crop: '#a98a63', ch: .12, deep: '#2a6f8c', shal: '#83c3d2', snow: 1 },
];
const SKY = [ // moment, haut, horizon, soleil, force, ciel diffus, sol diffus, force, nuit
  [0, '#7fb6d9', '#ffd9c2', '#ffd0a6', 2.2, '#dbe6ff', '#c9b59a', 1.75, .15],
  [.12, '#62b4e0', '#dff1f2', '#fff0d6', 3.0, '#e6f3ff', '#c4c79a', 1.85, 0],
  [.45, '#58aee0', '#d9f0f4', '#fff3df', 3.1, '#e6f3ff', '#c4c79a', 1.85, 0],
  [.6, '#6d9fd0', '#ffd3a0', '#ffc27a', 2.8, '#ffe6d0', '#c9a988', 1.6, .1],
  [.68, '#4d5f9c', '#ff9f7c', '#ff8d5c', 1.9, '#d9b4c4', '#8f7f8c', 1.35, .55],
  [.76, '#16264f', '#3f5a86', '#9fbcff', .75, '#7f98d6', '#4a5a78', 1.15, 1],
  [.93, '#1a2c58', '#4d6590', '#9fbcff', .75, '#7f98d6', '#4a5a78', 1.15, 1],
  [1, '#7fb6d9', '#ffd9c2', '#ffd0a6', 2.2, '#dbe6ff', '#c9b59a', 1.75, .15],
].map(a => a.map((x, i) => typeof x === 'string' ? col(x) : x));

const U = { uTime: { value: 0 }, uNight: { value: 0 }, uSnow: { value: 0 }, uLeafA: { value: col('#fff') }, uLeafB: { value: col('#fff') }, uGrassA: { value: col('#fff') }, uGrassB: { value: col('#fff') }, uCrop: { value: col('#fff') }, uCropH: { value: 1 } };
const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;

function matiere(opt = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...opt });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute float aK; varying float vK; varying vec3 vW; varying float vUp; varying float vR; uniform float uTime,uCropH;`)
      .replace('#include <begin_vertex>', `vec3 transformed=position; vec3 org=modelMatrix[3].xyz;
#ifdef USE_INSTANCING
org+=instanceMatrix[3].xyz;
#endif
if((aK>.5&&aK<2.5)||(aK>5.5&&aK<8.5)){float sw=sin(uTime*1.5+org.x*.7+org.z*.9+position.y*1.2)*.035*max(0.,position.y);transformed.x+=sw;transformed.z+=sw*.6;}
if(aK>6.5&&aK<7.5)transformed.y=.04+(position.y-.04)*uCropH;
vK=aK;vR=fract(sin(dot(floor(org.xz*8.),vec2(12.9898,78.233)))*43758.5453);`)
      .replace('#include <project_vertex>', `#include <project_vertex>
vec4 wp4=vec4(transformed,1.);mat3 nm3=mat3(modelMatrix);
#ifdef USE_INSTANCING
wp4=instanceMatrix*wp4;nm3=nm3*mat3(instanceMatrix);
#endif
vW=(modelMatrix*wp4).xyz;vUp=normalize(nm3*normal).y;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vK; varying vec3 vW; varying float vUp; varying float vR; uniform float uNight,uSnow; uniform vec3 uLeafA,uLeafB,uGrassA,uGrassB,uCrop; ${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float k=floor(vK+.5);
if(k==1.)diffuseColor.rgb*=mix(uLeafA,uLeafB,smoothstep(.4,.6,vR));
if(k==2.)diffuseColor.rgb*=mix(uGrassA,uGrassB,smoothstep(.25,.75,vn(vW.xz*.45)));
if(k==7.)diffuseColor.rgb*=uCrop;
if(k==8.)diffuseColor.rgb*=vR<.25?vec3(1.,.32,.22):vR<.5?vec3(1.,.62,.09):vR<.75?vec3(.95,.38,.5):vec3(1.);
if(uSnow>.01&&k!=3.&&k!=4.&&k!=5.){float n=vn(vW.xz*2.3)*.6+vn(vW.xz*.6)*.4;float cov=smoothstep(.3,.7,vUp)*smoothstep(1.02-uSnow*.92,1.2-uSnow*.86,n*.8+.12+(k==2.?0.:.2));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.75,.87),cov*.94);}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if(k==3.){diffuseColor.rgb*=1.-uNight*.6;totalEmissiveRadiance+=mix(vec3(0.),vec3(1.,.62,.22)*(.75+.5*vR),uNight);}
if(k==4.)totalEmissiveRadiance+=vColor.rgb*(.55+.45*uNight);`);
  };
  m.customProgramCacheKey = () => 'mat' + (opt.transparent ? 'g' : '') + (opt.side || '');
  return m;
}
function toGeo(g) { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(g.c, 3)); b.setAttribute('aK', new THREE.Float32BufferAttribute(g.k, 1)); b.computeVertexNormals(); b.computeBoundingSphere(); return b; }
const build = f => { const g = new Geo(); f(g); return toGeo(g); };

class Inst { // InstancedMesh à capacité extensible
  constructor(geo, mat, scene, { shadow = 1, recv = 1, color = 0 } = {}) { Object.assign(this, { geo, mat, scene, shadow, recv, color, cap: 0, n: 0 }); this.list = []; }
  begin() { this.n = 0; this.list.length = 0; }
  push(m, c) { this.list.push([m, c]); return this.n++; }
  end() {
    if (this.n > this.cap) { if (this.mesh) { this.scene.remove(this.mesh); this.mesh.dispose(); } this.cap = Math.ceil(this.n * 1.4) + 8; const M = this.mesh = new THREE.InstancedMesh(this.geo, this.mat, this.cap); M.castShadow = !!this.shadow; M.receiveShadow = !!this.recv; M.frustumCulled = false; if (this.color) M.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.cap * 3).fill(1), 3); this.scene.add(M); }
    if (!this.mesh) return; this.mesh.count = this.n; this.mesh.visible = this.n > 0;
    this.list.forEach(([m, c], i) => { this.mesh.setMatrixAt(i, m); if (c && this.color) this.mesh.setColorAt(i, c); }); this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true; this.list.length = 0;
  }
  set(i, m) { this.mesh.setMatrixAt(i, m); this.mesh.instanceMatrix.needsUpdate = true; }
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = V3(), _s = V3();
const TRS = (x, y, z, ry, s, sy = s, o = new THREE.Matrix4()) => o.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, ry, 0)), _s.set(s, sy, s));

const World = {
  tod: .16, cam: { x: 0, z: 0, d: 27, yaw: .55, pitch: 0, tx: 0, tz: 0, td: 27, tyaw: .55, tpitch: 0 }, groups: new Map(), gcache: new Map(), anim: new Map(), icons: {}, balloons: [], walkers: [], parts: [], quality: 1, orbit: 0, dayLock: 0,

  init(canvas) {
    this.canvas = canvas;
    const R = this.R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene(); this.scene.fog = new THREE.Fog('#dff1f2', 40, 130); this.camera = new THREE.PerspectiveCamera(30, 1, .5, 400);
    this.mat = matiere(); this.ghostMat = matiere({ transparent: true, opacity: .62, depthWrite: false });
    this.hemi = new THREE.HemisphereLight('#fff', '#ccc', 1.8); this.sun = new THREE.DirectionalLight('#fff', 3); this.sun.castShadow = true; this.petit = Math.min(screen.width, screen.height) < 600; this.sun.shadow.mapSize.setScalar(this.petit ? 1024 : 2048); this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .035; this.sun.shadow.radius = 3;
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.mkIcons(); this.mkSky(); this.mkSea(); this.mkMist(); this.mkTiles(); this.mkGlow(); this.mkSmoke(); this.mkWeather(); this.mkPeople(); this.mkMarkers(); this.mkFlyers(); this.mkControls();
    this.resize(); new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
  },
  setQuality(q) { this.quality = q; this.R.shadowMap.enabled = q > 0; this.sun.castShadow = q > 0; this.scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.needsUpdate = true); }); this.resize(); },
  resize() { const p = this.canvas.parentElement, w = p.clientWidth || 1, h = p.clientHeight || 1; this.R.setPixelRatio(Math.min(devicePixelRatio || 1, this.quality ? 2 : this.petit ? 1.5 : 1.1) * (this.scale || 1)); this.R.setSize(w, h, false); this.camera.aspect = w / h; if (this.titre) w > 760 ? this.camera.setViewOffset(w, h, -w * .17, h * .06, w, h) : this.camera.setViewOffset(w, h, 0, h * .2, w, h); else this.camera.clearViewOffset(); this.camera.fov = w / h < .8 ? 40 : 30; this.camera.updateProjectionMatrix(); this.w = w; this.h = h; },

  /* ---- icônes rendues à partir des vrais modèles ---- */
  mkIcons() {
    const R = this.R, sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .1, 60); R.setPixelRatio(1); R.setClearColor(0, 0);
    sc.add(new THREE.HemisphereLight('#ffffff', '#cdbfa8', 2.1)); const L = new THREE.DirectionalLight('#fff4e0', 2.7); L.position.set(3, 5, 4); sc.add(L);
    this.skin(1.0, 1); const mesh = new THREE.Group(); sc.add(mesh);
    let sz = 0; this.snap = (f, N = 132, ry = -.5) => { if (sz !== N) { R.setSize(N, N, false); sz = N; } const g = new Geo(); f(g); mesh.clear(); const G = toGeo(g); mesh.add(new THREE.Mesh(G, this.mat)); for (const p of g.parts) { const m = new THREE.Mesh(toGeo(p.g), this.mat); m.position.set(p.x, p.y, p.z); m.rotation.y = p.ry; m.scale.setScalar(p.sc); mesh.add(m); }
      const b = new THREE.Box3().setFromObject(mesh), c = b.getCenter(V3()), r = b.getSize(V3()).length() / 2; mesh.rotation.y = 0; const d = r / Math.sin(12 * Math.PI / 180) * .86; cam.position.set(c.x + Math.sin(-ry) * d * .86, c.y + d * .5, c.z + Math.cos(ry) * d * .86); cam.lookAt(c); R.render(sc, cam);
      const cv = document.createElement('canvas'); cv.width = cv.height = N; cv.getContext('2d').drawImage(this.canvas, 0, 0, N, N); mesh.traverse(o => o.geometry?.dispose()); return cv; };
    const put = (k, cv) => { this.icons[k] = { cv, url: cv.toDataURL() }; };
    const big = new Set(EVENTS.map(e => e.art).concat('ballon', 'phare5')); for (const k in ICON) put(k, this.snap(ICON[k], big.has(k) ? 380 : 132));
    for (const k in BLD) put(BLD[k].era && ICON[k] ? 'b_' + k : k, this.snap(g => { const m = makeModel(k, 0, 1, 1, 5); Object.assign(g, { p: m.p, c: m.c, k: m.k, parts: m.parts }); }));
    for (let e = 2; e <= 5; e++) put('centre' + e, this.snap(g => { const m = makeModel('centre', 0, 1, e); Object.assign(g, { p: m.p, c: m.c, k: m.k, parts: m.parts }); }, 380));
    for (const k in TERRAINS) put('t_' + k, this.snap(g => this.terrainIcon(g, k)));
    R.setClearColor(0, 1);
  },
  terrainIcon(g, k) { g.cyl(1.5, 1.5, .5, 6, 0, -.5, 0, k === 'eau' ? '#5fd0cf' : k === 'sable' ? P.sand : k === 'ether' ? P.slate : '#ffffff', { k: ['eau', 'sable', 'ether'].includes(k) ? 5 : 2 }); g.cyl(1.5, 1.4, .3, 6, 0, -.8, 0, P.soil); const at = (f, x, z, s) => { g.at(x, 0, z, x, s); f(g); g.end(); }; if (k === 'foret') { at(TREES.pin, -.6, -.3, .9); at(TREES.rond, .5, -.4, 1); at(TREES.pin, .1, .6, .8); at(TREES.rond, -.6, .6, .7); } if (k === 'rocher') at(DECOR.roc, 0, 0, 1.4); if (k === 'fer') at(DECOR.rocfer, 0, 0, 1.4); if (k === 'charbon') at(DECOR.roccharbon, 0, 0, 1.4); if (k === 'sable') at(DECOR.palmier, 0, 0, 1.2); if (k === 'ether') at(DECOR.cristaux, 0, 0, 1.4); if (k === 'prairie') { at(DECOR.fleur, .3, .4, 2.4); at(DECOR.buisson, -.5, -.2, 2); } if (k === 'eau') at(DECOR.nenuphar, 0, 0, 2.4); },

  skin(s, w) { // saison continue
    const a = SKINS[Math.floor(s) % 4], b = SKINS[(Math.floor(s) + 1) % 4], t = sstep(.0, 1, s - Math.floor(s)); const mix = (u, k) => u.value.copy(col(a[k])).lerp(col(b[k]), t);
    mix(U.uLeafA, 'la'); mix(U.uLeafB, 'lb'); mix(U.uGrassA, 'ga'); mix(U.uGrassB, 'gb'); mix(U.uCrop, 'crop'); U.uCropH.value = lerp(a.ch, b.ch, t); U.uSnow.value = lerp(a.snow, b.snow, t); this.seaA = col(a.deep).lerp(col(b.deep), t); this.seaB = col(a.shal).lerp(col(b.shal), t);
  },

  /* ---- ciel, mer, brume ---- */
  mkSky() {
    this.skyU = { a: { value: col('#58aee0') }, b: { value: col('#fff') }, n: { value: 0 }, t: U.uTime };
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform vec3 a,b;uniform float n,t;${NOISE} void main(){vec3 v=normalize(d);float h=clamp(v.y*2.2,0.,1.);vec3 c=mix(b,a,pow(h,.7));vec2 g=v.xz/(v.y+.35)*38.;float s=step(.985,h21(floor(g)))*smoothstep(.45,.0,length(fract(g)-.5));c+=s*n*(.6+.4*sin(t*2.+g.x*9.))*smoothstep(.02,.3,v.y);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(220, 24, 14), m); this.sky.renderOrder = -1; this.scene.add(this.sky);
  },
  mkSea() {
    const N = this.sdfN = 192; this.sdfW = 96; this.sdf = new Uint8Array(N * N).fill(255); const tex = this.sdfT = new THREE.DataTexture(this.sdf, N, N, THREE.RedFormat); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
    this.seaU = { uSdf: { value: tex }, uDeep: { value: col('#1f8f9e') }, uShal: { value: col('#6fd8cf') }, uTime: U.uTime, uNight: U.uNight, uIce: U.uSnow };
    const m = new THREE.MeshLambertMaterial({ color: '#fff' }); m.onBeforeCompile = s => { Object.assign(s.uniforms, this.seaU);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;uniform sampler2D uSdf;uniform vec3 uDeep,uShal;uniform float uTime,uNight,uIce;${NOISE}`).replace('#include <color_fragment>', `#include <color_fragment>
vec2 p=vW.xz;float d=texture2D(uSdf,p/${this.sdfW}.+.5).r*4.;float w=vn(p*.9+uTime*.25)+vn(p*1.7-uTime*.2)*.5;
vec3 c=mix(uShal,uDeep,smoothstep(.0,2.6,d+w*.35));c*=.94+.1*vn(p*.25+uTime*.05);
float wav=sin((d-uTime*.28)*7.+w*2.2);float foam=smoothstep(.72,.95,wav)*smoothstep(1.7,.1,d)+smoothstep(.26,.1,d+w*.09);
float sp=smoothstep(.955,.99,vn(p*5.+uTime*.5)*vn(p*4.3-uTime*.4)*1.75);
c=mix(c,vec3(.95,1.,1.),clamp(foam,0.,1.)*.85);c+=sp*.35*(1.-uNight*.5);
float ice=uIce*smoothstep(.62,.68,vn(p*.8+9.))*smoothstep(3.6,.6,d);c=mix(c,vec3(.86,.95,.99),ice*.8);diffuseColor.rgb=c;`); };
    this.sea = new THREE.Mesh(new THREE.PlaneGeometry(440, 440), m); this.sea.rotation.x = -Math.PI / 2; this.sea.position.y = -.55; this.sea.receiveShadow = true; this.scene.add(this.sea);
  },
  refreshSdf() {
    const N = this.sdfN, W = this.sdfW, T = this.S.st.tiles; const inr = HEX * Math.sqrt(3) / 2 * .985;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = ((i + .5) / N - .5) * W, z = ((j + .5) / N - .5) * W, r = Math.round(z / (HEX * 1.5)), q = Math.round(x / (HEX * 1.7320508) - r / 2); let m = 9;
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { if (Math.abs(a + b) > 2) continue; const k = this.S.at[(q + a) + ',' + (r + b)]; if (k === undefined) continue; const t = T[k]; if (!t.v || t.t === 'eau') continue; const dx = Math.abs(x - hx(t.q, t.r)), dz = Math.abs(z - hz(t.r)); const d = Math.max(dx, dx * .5 + dz * .8660254) - inr; if (d < m) m = d; }
      this.sdf[j * N + i] = clamp(m / 4, 0, 1) * 255; }
    this.sdfT.needsUpdate = true;
  },
  mkMist() {
    const g = new THREE.IcosahedronGeometry(1, 2); const m = this.mistMat = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#b9c6e6', emissiveIntensity: .12 });
    m.onBeforeCompile = s => { s.uniforms.uTime = U.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;varying float vY;').replace('#include <begin_vertex>', `vec3 transformed=position;float ph=instanceMatrix[3].x*1.3+instanceMatrix[3].z*.9;transformed.y+=sin(uTime*.6+ph)*.09;transformed.x+=sin(uTime*.35+ph*1.7)*.08;transformed*=1.+sin(uTime*.45+ph*2.1)*.035;vY=position.y;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(vec3(.40,.50,.72),vec3(.80,.83,.90),smoothstep(-.35,.85,vY));'); };
    this.mist = new Inst(g, m, this.scene, { shadow: 0, recv: 0 });
  },

  /* ---- tuiles et décor ---- */
  mkTiles() {
    const hex = (top, k, side = P.soil, low = '#6f5442') => build(g => { g.at(0, 0, 0, 0); g.cyl(1.9, 1.965, .09, 6, 0, -.09, 0, top, { k, noao: 1, j: .02 }); g.cyl(1.965, 1.965, .34, 6, 0, -.43, 0, side, { noao: 1, k: 5 }); g.cyl(1.965, 1.9, .9, 6, 0, -1.33, 0, low, { noao: 1, k: 5 }); g.end(); });
    const M = this.mat, I = (geo, o) => new Inst(geo, M, this.scene, o);
    const grass = hex('#ffffff', 2);
    this.tI = { prairie: I(grass, { shadow: 0 }), foret: I(hex('#e3ecd6', 2), { shadow: 0 }), rocher: I(hex('#dfe0cc', 2, P.stoned), { shadow: 0 }), fer: I(hex('#dcc7ae', 2, '#9a7b68'), { shadow: 0 }), charbon: I(hex('#b9bdb4', 2, '#5d5f66', '#45474e'), { shadow: 0 }), sable: I(hex(P.sand, 0, '#d9b877', '#b08e5c'), { shadow: 0 }), ether: I(hex('#7d98a3', 0, P.slated, '#34444f'), { shadow: 0 }) };
    this.dI = {}; for (const k in TREES) this.dI[k] = I(build(TREES[k])); for (const k in DECOR) this.dI[k] = I(build(DECOR[k]), { shadow: !['touffe', 'fleur', 'nenuphar'].includes(k) });
    this.roadI = I(build(g => g.box(2.02, .07, .36, 0, -.035, 0, '#ffffff', { noao: 1, j: .02, k: 5 })), { shadow: 0, color: 1 }); this.nodeI = I(build(g => g.cyl(.21, .21, .072, 8, 0, -.035, 0, '#ffffff', { noao: 1, j: .02, k: 5 })), { shadow: 0, color: 1 });
    this.bridgeI = I(build(g => { for (let i = 0; i < 9; i++) g.box(.2, .05, .42, -.92 + i * .23, .0, 0, i % 2 ? P.wood : P.light, { noao: 1 }); for (const x of [-.8, .8]) for (const s of [-1, 1]) g.cyl(.04, .045, 1.1, 5, x, -.85, s * .2, P.dark, { noao: 1 }); for (const s of [-1, 1]) g.box(2, .03, .03, 0, .2, s * .2, P.wood, { noao: 1 }); }));
    this.lampI = I(build(g => g.lamp(0, 0, .66)));
  },
  onMap() { // reconstruit ce qui dépend des tuiles, bâtiments et routes
    const S = this.S, T = S.st.tiles; this.roads(); this.recs = T.map(() => []);
    const all = [...Object.values(this.tI), ...Object.values(this.dI), this.mist, this.roadI, this.nodeI, this.bridgeI, this.lampI]; all.forEach(i => i.begin()); const glows = [];
    const put = (ti, I, x, y, z, ry, s) => { const i = I.push(TRS(x, y, z, ry, s)); if (ti >= 0) this.recs[ti].push([I, i, x, y, z, ry, s]); };
    T.forEach((t, ti) => {
      const cx = hx(t.q, t.r), cz = hz(t.r), H = n => hash1(ti * 13.7 + n * 3.31);
      if (!t.v) { for (let j = 0; j < 3; j++) { const a = H(j) * 6.28, d = .4 + H(j + 5) * .75; put(ti, this.mist, cx + Math.cos(a + j * 2.1) * d, -.05 + H(j + 9) * .55, cz + Math.sin(a + j * 2.1) * d, a, 1.05 + H(j + 12) * .6); } return; }
      if (t.t === 'eau') { if (H(1) < .45 && !S.st.won || H(1) < .3) for (let j = 0; j < 2; j++) put(ti, this.dI.nenuphar, cx + (H(j + 2) - .5) * 1.6, -.53, cz + (H(j + 4) - .5) * 1.6, H(j) * 6, 1 + H(j + 7) * .6); return; }
      put(ti, this.tI[t.t], cx, 0, cz, Math.PI / 6 * 0, 1); const free = !t.b, D = this.dI, spread = (n, s0, f) => { for (let j = 0; j < n; j++) { const a = j * 2.39996 + H(s0) * 6.28, r = 1.32 * Math.sqrt((j + .6) / n); f(cx + Math.cos(a) * r, cz + Math.sin(a) * r, j, H(s0 + j + 1)); } };
      if (t.t === 'foret') spread(8, 20, (x, z, j, h) => { const kinds = hash1(ti * 3.3) < .4 ? ['pin', 'pin', 'pin', 'bouleau'] : hash1(ti * 3.3) < .75 ? ['rond', 'pin', 'rond', 'bouleau'] : ['bouleau', 'rond', 'bouleau', 'pin']; put(ti, D[kinds[Math.floor(h * 4) % 4]], x, 0, z, h * 6, .85 + h * .55); });
      else if (t.t === 'prairie') { const n = free ? 7 : 0; spread(n, 40, (x, z, j, h) => put(ti, h < .5 ? D.touffe : h < .84 ? D.fleur : D.buisson, x, 0, z, h * 6, .9 + h * .5)); if (free && H(60) < .22) put(ti, D[H(61) < .5 ? 'rond' : 'bouleau'], cx + (H(62) - .5) * 1.4, 0, cz + (H(63) - .5) * 1.4, H(64) * 6, .8 + H(65) * .4); if (free && t.p) put(ti, D.ruine, cx, 0, cz, 0, 1); }
      else if (free) { if (t.t === 'rocher') spread(4, 70, (x, z, j, h) => put(ti, D.roc, lerp(cx, x, .75), 0, lerp(cz, z, .75), h * 6, .65 + h * .75)); if (t.t === 'fer') spread(3, 70, (x, z, j, h) => put(ti, D.rocfer, lerp(cx, x, .7), 0, lerp(cz, z, .7), h * 6, .8 + h * .6)); if (t.t === 'charbon') spread(4, 70, (x, z, j, h) => put(ti, D.roccharbon, lerp(cx, x, .75), 0, lerp(cz, z, .75), h * 6, .7 + h * .6)); if (t.t === 'sable') { spread(2, 70, (x, z, j, h) => put(ti, D.dune, lerp(cx, x, .6), 0, lerp(cz, z, .6), h * 6, .8 + h * .4)); put(ti, D.palmier, cx + .6, 0, cz - .5, H(3) * 6, 1.1); } if (t.t === 'ether') { spread(3, 70, (x, z, j, h) => put(ti, D.cristaux, lerp(cx, x, .7), 0, lerp(cz, z, .7), h * 6, .8 + h * .7)); glows.push([cx, .7, cz, 3, '#5ff2dc', .8]); } }
    });
    for (let q = -15; q <= 15; q++) for (let r = -15; r <= 15; r++) { const d = hdist({ q, r }, { q: 0, r: 0 }); if (d <= RAYON || d > 15 || S.st.won) continue; const n = q * 57 + r * 131, a = hash1(n), b = hash1(n + 1); if (d > 12 && a < .4) continue; const s = 1.5 + b * 1.2 + (d - RAYON) * .3; put(-1, this.mist, hx(q, r) + (a - .5) * 2, -.2 + b * .5 + (d - RAYON) * .12, hz(r) + (b - .5) * 2, a * 6, s); }
    // routes
    const era = S.st.era, rc = col(era >= 4 ? '#cdbda6' : era >= 3 ? '#b9ad99' : '#cfa870');
    for (const e of this.roadE) { const a = this.gv[e.a], b = this.gv[e.b], ry = -Math.atan2(b.z - a.z, b.x - a.x), m = TRS((a.x + b.x) / 2, .03, (a.z + b.z) / 2, ry, 1); if (e.w) this.bridgeI.push(m); else this.roadI.push(m, rc); }
    for (const v of this.roadV) { const a = this.gv[v]; this.nodeI.push(TRS(a.x, .03, a.z, 0, 1), rc); if (era >= 3 && v % 2 === 0) { const c = this.gv[v]; const tx = c.x + .02, tz = c.z + .24; this.lampI.push(TRS(tx, .03, tz, 0, .9)); glows.push([tx, .65, tz, .9, '#ffc56b', 0]); } }
    for (const b of S.st.blds) { if (b.v === undefined || b.k === 'pecherie') continue; const v = this.gv[b.v], t = T[b.ti], cx = hx(t.q, t.r), cz = hz(t.r), ry = -Math.atan2(cz - v.z, cx - v.x); this.roadI.push(new THREE.Matrix4().compose(V3(lerp(v.x, cx, .22), .028, lerp(v.z, cz, .22)), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V3(.5, 1, .85)), rc); }
    all.forEach(i => i.end()); this.tileGlows = glows; this.refreshSdf(); this.syncBlds(); this.refreshGlow(); this.markDirty = 1;
  },
  reveal(list) { list.forEach((ti, i) => this.anim.set(ti, -i * Math.min(.12, 5 / list.length))); this.mistOut = (this.mistOut || []); for (const ti of list) { const t = this.S.st.tiles[ti], cx = hx(t.q, t.r), cz = hz(t.r); for (let j = 0; j < 7; j++) this.puff(cx + (Math.random() - .5) * 2.6, .3 + Math.random() * .6, cz + (Math.random() - .5) * 2.6, 1.0 + Math.random() * .5, 2, (Math.random() - .5) * 1.6, 1.1, (Math.random() - .5) * 1.6, 1.8); } },

  /* ---- réseau de routes sur les arêtes ---- */
  graph() {
    const T = this.S.st.tiles, key = {}, gv = this.gv = [], ge = this.ge = [], ek = {}; this.tv = [];
    T.forEach((t, ti) => { const cx = hx(t.q, t.r), cz = hz(t.r), ids = []; for (let k = 0; k < 6; k++) { const a = (60 * k - 30) * Math.PI / 180, x = cx + HEX * Math.cos(a), z = cz + HEX * Math.sin(a), kk = Math.round(x * 20) + '_' + Math.round(z * 20); if (key[kk] === undefined) { key[kk] = gv.length; gv.push({ x, z, nb: [] }); } ids.push(key[kk]); } this.tv.push(ids); for (let k = 0; k < 6; k++) { const a = ids[k], b = ids[(k + 1) % 6], e = a < b ? a + '_' + b : b + '_' + a; if (ek[e] === undefined) { ek[e] = ge.length; ge.push({ a, b, t: [] }); gv[a].nb.push([b, ek[e]]); gv[b].nb.push([a, ek[e]]); } ge[ek[e]].t.push(ti); } });
  },
  roads() {
    const S = this.S, T = S.st.tiles; if (this.gFor !== S) { this.graph(); this.gFor = S; } const E = this.ge, cost = E.map(e => { let L = 0, W = 0; for (const ti of e.t) if (T[ti].v) T[ti].t === 'eau' ? W++ : L++; e.w = !L && W ? 1 : 0; return L > 1 ? 1 : L ? 2.2 : W ? 5 : Infinity; });
    const net = new Set(), re = new Set(), c = S.st.blds.find(b => b.k === 'centre'); if (!c) return; for (const v of this.tv[c.ti]) net.add(v); const cv = this.tv[c.ti]; for (let k = 0; k < 6; k++) for (const [n, e] of this.gv[cv[k]].nb) if (n === cv[(k + 1) % 6]) re.add(e); if (c.v === undefined) c.v = cv[1];
    for (const b of S.st.blds) { if (b === c) continue; const src = b.v !== undefined ? [b.v] : this.tv[b.ti], dist = new Map(src.map(v => [v, 0])), from = new Map(), Q = src.map(v => [0, v]); let end = -1;
      while (Q.length) { let mi = 0; for (let i = 1; i < Q.length; i++) if (Q[i][0] < Q[mi][0]) mi = i; const [d, v] = Q.splice(mi, 1)[0]; if (d > dist.get(v)) continue; if (net.has(v)) { end = v; break; } for (const [n, e] of this.gv[v].nb) { const nd = d + cost[e]; if (nd < (dist.get(n) ?? Infinity)) { dist.set(n, nd); from.set(n, [v, e]); Q.push([nd, n]); } } }
      if (end < 0) { if (b.v === undefined) b.v = src[0]; continue; } let v = end; const pv = [v]; while (from.has(v)) { const [u, e] = from.get(v); re.add(e); v = u; pv.push(v); } pv.forEach(x => net.add(x)); if (b.v === undefined) b.v = v; }
    this.roadE = [...re].map(i => E[i]); this.roadV = [...new Set(this.roadE.flatMap(e => [e.a, e.b]))]; this.radj = new Map(); for (const e of this.roadE) { (this.radj.get(e.a) || this.radj.set(e.a, []).get(e.a)).push(e.b); (this.radj.get(e.b) || this.radj.set(e.b, []).get(e.b)).push(e.a); }
  },
  path(a, b) { if (a === b) return [a]; const from = new Map([[a, -1]]), Q = [a]; for (let i = 0; i < Q.length; i++) { for (const n of this.radj.get(Q[i]) || []) if (!from.has(n)) { from.set(n, Q[i]); if (n === b) { const p = [b]; let v = b; while (from.get(v) >= 0) { v = from.get(v); p.push(v); } return p.reverse(); } Q.push(n); } } return null; },

  /* ---- bâtiments ---- */
  model(k, v, l, era, stage) { const key = [k, ['tente', 'cabane', 'maison', 'residence', 'jardin'].includes(k) ? v % 6 : 0, l, k === 'centre' ? era : 0, k === 'phare' ? stage : 0].join('|'); let m = this.gcache.get(key); if (!m) { const g = makeModel(k, v % 6, l, era, stage); m = { key, geo: toGeo(g), parts: g.parts.map(p => ({ ...p, geo: toGeo(p.g) })), smokes: g.smokes, glows: g.glows }; m.top = m.geo.boundingSphere ? (m.geo.computeBoundingBox(), m.geo.boundingBox.max.y) : 2; this.gcache.set(key, m); } return m; },
  rot(b) { const t = this.S.st.tiles[b.ti], cx = hx(t.q, t.r), cz = hz(t.r); if (b.k === 'pecherie') { const w = this.S.nb[b.ti].map(i => this.S.st.tiles[i]).find(n => n.v && n.t === 'eau'); if (w) return Math.atan2(cx - hx(w.q, w.r), cz - hz(w.r)); } const v = this.gv[b.v ?? this.tv[b.ti][1]]; return Math.atan2(v.x - cx, v.z - cz); },
  mkGroup(m, mat = this.mat) { const g = new THREE.Group(), body = new THREE.Mesh(m.geo, mat); body.castShadow = body.receiveShadow = true; const inner = new THREE.Group(); inner.add(body); g.add(inner); g.userData = { inner, parts: [] }; for (const p of m.parts) { const h = new THREE.Group(), o = new THREE.Mesh(p.geo, mat); o.castShadow = true; h.position.set(p.x, p.y, p.z); h.rotation.y = p.ry; h.scale.setScalar(p.sc); h.add(o); inner.add(h); g.userData.parts.push({ ...p, h, o, ph: Math.random() * 6 }); } return g; },
  syncBlds() {
    const S = this.S, seen = new Set();
    for (const b of S.st.blds) { seen.add(b.id); const m = this.model(b.k, b.id, b.l, S.st.era, S.st.phare); let e = this.groups.get(b.id);
      if (!e || e.key !== m.key) { if (e) this.scene.remove(e.g); const g = this.mkGroup(m), t = S.st.tiles[b.ti]; g.position.set(hx(t.q, t.r), .02, hz(t.r)); this.scene.add(g); e = { g, key: m.key, m, b, pop: e || this.fresh ? 0 : 1, smk: [] }; if (this.fresh) e.pop = 0; this.groups.set(b.id, e); g.userData.bid = b.id; }
      e.b = b; e.ry = this.rot(b); e.g.rotation.y = e.ry; }
    for (const [id, e] of this.groups) if (!seen.has(id)) { this.scene.remove(e.g); if (e.scaf) this.scene.remove(e.scaf); if (e.bub) this.scene.remove(e.bub); this.groups.delete(id); }
  },
  bounce(b) { const e = this.groups.get(b.id); if (e) e.pop = 1; const t = this.S.st.tiles[b.ti]; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28; this.puff(hx(t.q, t.r) + Math.cos(a) * 1.2, .15, hz(t.r) + Math.sin(a) * 1.2, .32, 3, Math.cos(a) * 1.3, .5, Math.sin(a) * 1.3, .8); } },
  burst(x, y, z, n = 40) { const C = [P.coral, P.sun, P.teal, P.pink, P.white]; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 1 + Math.random() * 2.6; this.puff(x, y, z, .1 + Math.random() * .08, 4, Math.cos(a) * v, 3 + Math.random() * 3, Math.sin(a) * v, 2.2, C[i % 5], 5); } },
  stepBlds(dt, gdt) {
    const S = this.S, t = U.uTime.value;
    for (const e of this.groups.values()) { const b = e.b, inn = e.g.userData.inner; let sy = 1, sx = 1;
      if (!b.done || b.up) { if (!e.scaf) { e.scaf = new THREE.Mesh(this.scafG ??= toGeo(scaffold()), this.mat); e.scaf.castShadow = e.scaf.receiveShadow = true; e.scaf.position.copy(e.g.position); e.scaf.rotation.y = e.ry; this.scene.add(e.scaf); } if (!b.done) sy = Math.max(.04, sstep(0, 1, b.p)); if (gdt && Math.random() < dt * 3) this.puff(e.g.position.x + (Math.random() - .5) * 2, .2, e.g.position.z + (Math.random() - .5) * 2, .16, 3, 0, .5, 0, .8); } else if (e.scaf) { this.scene.remove(e.scaf); e.scaf = null; }
      if (e.pop > 0) { e.pop = Math.max(0, e.pop - dt * 1.7); const q = 1 - e.pop, w = Math.sin(q * 14) * Math.exp(-q * 5) * .28; sy *= 1 + w; sx = 1 - w * .5; } inn.scale.set(sx, sy, sx);
      const on = b.done && (!BLD[b.k].w && b.k !== 'eolienne' || b.s === 'ok' || (b.k === 'eolienne' && S.st.season >= 0) || b.k === 'centre'), sp = on && gdt ? 1 : 0;
      for (const p of e.g.userData.parts) { const o = p.o; p.ph += dt * p.s * sp; const s = p.ph; switch (p.a) { case 'spin': o.rotation[p.ax] = s; break; case 'swing': o.rotation[p.ax] = Math.sin(s) * p.amp; break; case 'float': o.position.y = Math.sin(s) * .07; o.rotation.y = s * .5; break; case 'flame': o.scale.set(1 + Math.sin(s * 1.3) * .08, 1 + Math.sin(s) * .16 + Math.sin(s * 2.3) * .08, 1); break; case 'boat': o.position.y = Math.sin(t * 1.3) * .05; o.rotation.z = Math.sin(t * .9) * .07; break; case 'hop': o.position.y = Math.max(0, Math.sin(s * 2)) * .06; o.rotation.y = Math.sin(s * .37) * .8; break; case 'cart': o.position.z = (Math.sin(s) * .5 + .5) * .6 - .25; break; case 'slide': o.position[p.ax] = Math.sin(s) * p.amp; break; case 'ring': o.position.y = Math.sin(s) * .28; o.rotation.y = s; break; case 'pump': o.position.y = Math.sin(s) * p.amp; break; case 'zap': o.visible = sp && Math.sin(s * 3) > .1; o.rotation.y = Math.floor(s) * 1.7; break; } }
      if (on && gdt) for (const k of e.m.smokes) if (Math.random() < dt * 5.2 * k.s ** .4) { const c = Math.cos(e.ry), n = Math.sin(e.ry); this.puff(e.g.position.x + k.x * c + k.z * n, k.y, e.g.position.z - k.x * n + k.z * c, (.13 + Math.random() * .07) * k.s ** .7, k.c, .22, .5 + Math.random() * .16, .1, 2.6 + Math.random() * .8); }
      // bulle d'alerte
      const al = b.done && !b.up && ['noworker', 'noinput', 'nopower'].includes(b.s) ? b.s : 0; let ik = al; if (al === 'noinput') { const D = BLD[b.k]; ik = 'i_' + (Object.keys(D.i).sort((x, y) => S.st.res[x] - S.st.res[y])[0]); }
      if (ik !== e.bk) { if (e.bub) { this.scene.remove(e.bub); e.bub = null; } e.bk = ik; if (ik) { e.bub = new THREE.Sprite(this.bubble(ik)); e.bub.scale.set(.85, .95, 1); this.scene.add(e.bub); } } if (e.bub) e.bub.position.set(e.g.position.x, e.m.top + .75 + Math.sin(t * 3 + b.id) * .06, e.g.position.z); }
  },
  bubble(k) { this.bubs ??= {}; if (this.bubs[k]) return this.bubs[k]; const c = document.createElement('canvas'); c.width = 128; c.height = 144; const x = c.getContext('2d'); x.fillStyle = '#ee5a3d'; x.beginPath(); x.arc(64, 62, 58, 0, 7); x.fill(); x.beginPath(); x.moveTo(44, 108); x.lineTo(84, 108); x.lineTo(64, 140); x.fill(); x.fillStyle = '#fffdf6'; x.beginPath(); x.arc(64, 62, 48, 0, 7); x.fill(); if (k[1] === '_') x.drawImage(this.icons[k.slice(2)].cv, 18, 16, 92, 92); else { x.fillStyle = '#17323a'; if (k === 'noworker') { x.beginPath(); x.arc(64, 44, 15, 0, 7); x.fill(); x.beginPath(); x.arc(64, 96, 28, Math.PI, 0); x.fill(); } else { x.beginPath(); x.moveTo(72, 22); x.lineTo(42, 68); x.lineTo(62, 68); x.lineTo(54, 102); x.lineTo(88, 54); x.lineTo(68, 54); x.closePath(); x.fill(); } } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return this.bubs[k] = new THREE.SpriteMaterial({ map: t, depthTest: false, fog: false }); },

  /* ---- lueurs, fumées, météo ---- */
  mkGlow() {
    const g = this.glowG = new THREE.BufferGeometry(); this.glowU = { n: U.uNight, h: { value: 800 }, t: U.uTime };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.glowU, vertexShader: 'attribute vec3 c;attribute vec2 s;varying vec4 v;uniform float n,h,t;void main(){vec4 p=modelViewMatrix*vec4(position,1.);float a=mix(n,max(n,.3),s.y);v=vec4(c,a*(.92+.08*sin(t*5.+position.x*9.)));gl_Position=projectionMatrix*p;gl_PointSize=s.x*h/-p.z;}', fragmentShader: 'varying vec4 v;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.2);gl_FragColor=vec4(v.rgb*a*v.a*.75,1.);}' });
    this.glow = new THREE.Points(g, m); this.glow.frustumCulled = false; this.scene.add(this.glow);
  },
  refreshGlow() { const p = [], c = [], s = [], add = (x, y, z, sz, h, al) => { const k = col(h); p.push(x, y, z); c.push(k.r, k.g, k.b); s.push(sz * 1.6, al || 0); }; for (const g of this.tileGlows || []) add(...g); for (const e of this.groups.values()) if (e.b.done) { const C = Math.cos(e.ry), n = Math.sin(e.ry), X = e.g.position; for (const k of e.m.glows) add(X.x + k.x * C + k.z * n, k.y, X.z - k.x * n + k.z * C, k.s, k.c, k.always); if (BLD[e.b.k].hab) add(X.x, .4, X.z, 2.2, '#ff9e4a', 0); } this.glowG.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); this.glowG.setAttribute('c', new THREE.Float32BufferAttribute(c, 3)); this.glowG.setAttribute('s', new THREE.Float32BufferAttribute(s, 2)); },
  mkSmoke() { this.PN = 760; const M = this.smk = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: '#fff' }), this.PN); M.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.PN * 3).fill(1), 3); M.frustumCulled = false; M.count = this.PN; this.pp = Array.from({ length: this.PN }, () => ({ l: 0 })); this.pi = 0; for (let i = 0; i < this.PN; i++) M.setMatrixAt(i, TRS(0, -99, 0, 0, 0)); this.scene.add(M); this.pc = [col('#f7f7f4'), col('#8b8f98'), col('#ffffff'), col('#dcc8a4')]; },
  puff(x, y, z, s, c, vx, vy, vz, l, hue, g = 0) { const i = this.pi = (this.pi + 1) % this.PN; Object.assign(this.pp[i], { x, y, z, s, vx, vy, vz, l, L: l, g }); this.smk.setColorAt(i, hue ? col(hue) : this.pc[c]); this.smk.instanceColor.needsUpdate = true; },
  stepSmoke(dt) { for (let i = 0; i < this.PN; i++) { const p = this.pp[i]; if (p.l <= 0) continue; p.l -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const q = 1 - p.l / p.L; this.smk.setMatrixAt(i, p.l <= 0 ? TRS(0, -99, 0, 0, 0, 0, _m) : TRS(p.x, p.y, p.z, i, p.g ? p.s : p.s * (.5 + q * 1.5) * (1 - q ** 3), undefined, _m)); } this.smk.instanceMatrix.needsUpdate = true; },
  mkWeather() {
    const N = 520, g = new THREE.BufferGeometry(), a = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) a[i] = Math.random(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); this.wU = { t: { value: 0 }, o: { value: V3() }, c: { value: col('#fff') }, c2: { value: col('#fff') }, sp: { value: 1 }, sz: { value: 1 }, a: { value: 0 }, h: { value: 800 }, sw: { value: 1 }, n: U.uNight };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.wU, vertexShader: 'uniform float t,sp,sz,h,sw;uniform vec3 o;varying float k;varying float r;void main(){vec3 b=vec3(44.,18.,44.);vec3 p=position*b;p.y-=t*sp*(.7+position.x*.6);p.x+=sin(t*.8+position.z*40.)*sw+t*.5;p.z+=cos(t*.6+position.x*40.)*sw;p=mod(p-o+b*.5,b)-b*.5+o;p.y=mod(p.y-o.y,b.y);k=position.x;r=t*(1.+position.y*2.)+position.z*9.;vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=sz*(.6+position.z*.8)*h/-q.z;}', fragmentShader: 'uniform vec3 c,c2;uniform float a,n;varying float k,r;void main(){vec2 u=gl_PointCoord-.5;float s=sin(r),q=cos(r);u=mat2(q,-s,s,q)*u;u.y*=1.7;float d=length(u);if(d>.45)discard;gl_FragColor=vec4(mix(c,c2,step(.5,k))*(1.-n*.45),a);\n#include <colorspace_fragment>\n}' });
    this.wx = new THREE.Points(g, m); this.wx.frustumCulled = false; this.scene.add(this.wx);
  },
  stepWeather(s, dt) { const i = Math.floor(s) % 4, f = s - Math.floor(s), pre = [['#ffc2d6', '#fff0f5', .8, .1, 1.1], ['#fff3b0', '#fff3b0', .12, .05, 1.4], ['#f08a35', '#d9482f', 1.0, .13, 1.5], ['#ffffff', '#ffffff', 1.5, .1, .7]][f > .5 ? (i + 1) % 4 : i]; const W = this.wU; W.c.value.set(pre[0]); W.c2.value.set(pre[1]); W.t.value += dt * pre[2]; W.sz.value = pre[3]; W.sw.value = pre[4]; W.a.value = .92 * sstep(.02, .3, Math.abs(f - .5) * 2) * (this.calm ? 0 : 1); W.o.value.set(this.cam.x, 0, this.cam.z); },

  /* ---- habitants, automates, oiseaux, ballons ---- */
  mkPeople() {
    const body = build(g => { g.cyl(.075, .13, .26, 7, 0, .1, 0, '#ffffff', { noao: 1, k: 5 }); for (const s of [-1, 1]) g.box(.04, .16, .05, s * .125, .16, 0, '#eeeeee', { noao: 1, k: 5 }); }), head = build(g => { for (const s of [-1, 1]) g.box(.05, .12, .06, s * .045, 0, 0, P.dark, { noao: 1, k: 5 }); g.ico(.085, 0, .43, 0, P.skin, { noao: 1, k: 5 }); }), hat = build(g => { g.cyl(.125, .13, .02, 8, 0, .48, 0, '#ffffff', { noao: 1 }); g.cyl(.07, .085, .09, 8, 0, .49, 0, '#ffffff', { noao: 1 }); }), bot = build(g => MODEL.robot(g, .75));
    const mk = (g, c) => { const M = new THREE.InstancedMesh(g, this.mat, 150); M.castShadow = true; M.count = 0; M.frustumCulled = false; if (c) M.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(450).fill(1), 3); this.scene.add(M); return M; }; this.pm = [mk(body, 1), mk(head), mk(hat, 1)]; this.bm = mk(bot);
  },
  syncWalkers() { const S = this.S, n = Math.min(110, S.pop()), a = Math.min(30, Math.floor(S.st.res.automates)); this.walkers = this.walkers.filter(w => w.bot ? w.i < a : w.i < n); const H = new Set(this.walkers.map(w => (w.bot ? 'b' : 'p') + w.i)); for (let i = 0; i < n; i++) if (!H.has('p' + i)) this.walkers.push({ i, bot: 0, at: null, w: Math.random() * 4, off: (Math.random() - .5) * .2, sp: .75 + Math.random() * .35 }); for (let i = 0; i < a; i++) if (!H.has('b' + i)) this.walkers.push({ i, bot: 1, at: null, w: Math.random() * 3, off: (Math.random() - .5) * .2, sp: .6 }); },
  dest(w) { const S = this.S, B = S.st.blds.filter(b => b.done); if (!B.length) return null; const p = w.bot ? null : S.st.ppl[w.i], homes = B.filter(b => BLD[b.k].hab), night = U.uNight.value > .6; w.step = (w.step || 0) + 1; if (w.bot) { const W = B.filter(b => b.a); return (W.length ? W : B)[Math.floor(Math.random() * (W.length || B.length))]; } if (night && Math.random() < .75 || w.step % 3 === 0) return homes[w.i % homes.length]; if (w.step % 3 === 1 && p && S.byId[p.j]) return S.byId[p.j]; const F = B.filter(b => ['taverne', 'marche', 'jardin', 'centre', 'statue', 'entrepot'].includes(b.k)); return F[Math.floor(Math.random() * F.length)]; },
  stepPeople(dt) {
    const S = this.S, C = [0, 0, 0, 0]; let np = 0, nb = 0; const HUE = { vivres: '#e9b23c', brut: '#c4603f', industrie: '#5b7486', services: '#2f9a92', energie: '#c9764a', '': '#8c79b0' }; this.huec ??= Object.fromEntries(Object.entries(HUE).map(([k, v]) => [k, col(v)])); this.hatc ??= ['#f4e6cb', '#ee6b4d', '#6d4a30', '#f7c64a', '#54697a', '#dcb765'].map(col);
    for (const w of this.walkers) {
      if (w.w > 0) { w.w -= dt; if (w.w <= 0) { const d = this.dest(w); if (!d || d.v === undefined) { w.w = 2; continue; } if (w.at === null) w.at = d.v, w.w = .5 + Math.random() * 2; const p = this.path(w.at, d.v); if (!p || p.length < 2) { w.at = d.v; w.w = 2 + Math.random() * 4; } else { w.p = p; w.k = 0; w.t = 0; w.w = 0; } } continue; }
      if (!w.p) { w.w = 1; continue; } const a = this.gv[w.p[w.k]], b = this.gv[w.p[w.k + 1]]; if (!a || !b) { w.p = null; w.w = 1; continue; } w.t += dt * w.sp / HEX; const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz), t = Math.min(1, w.t), ry = Math.atan2(dx, dz), ox = -dz / L * w.off, oz = dx / L * w.off, bob = Math.abs(Math.sin((w.t + w.i) * 14)) * .035; TRS(a.x + dx * t + ox, .065 + bob, a.z + dz * t + oz, ry, 1, 1, _m);
      if (w.bot) { if (nb < 150) this.bm.setMatrixAt(nb++, _m); } else if (np < 150) { const pr = S.st.ppl[w.i], j = pr && S.byId[pr.j]; for (const M of this.pm) M.setMatrixAt(np, _m); this.pm[0].setColorAt(np, this.huec[j ? BLD[j.k].cat : ''] || this.huec['']); this.pm[2].setColorAt(np, this.hatc[(pr?.lk || w.i) % 6]); np++; }
      if (w.t >= 1) { w.t = 0; w.k++; if (w.k >= w.p.length - 1) { w.at = w.p[w.p.length - 1]; w.p = null; w.w = (U.uNight.value > .6 ? 8 : 2.5) + Math.random() * 6; } }
    }
    for (const M of this.pm) { M.count = np; M.instanceMatrix.needsUpdate = true; if (M.instanceColor) M.instanceColor.needsUpdate = true; } this.bm.count = nb; this.bm.instanceMatrix.needsUpdate = true;
  },
  mkFlyers() {
    const bg = build(g => { g.ico(.06, 0, 0, 0, '#fbf7ee', { sz: 2.4, noao: 1, k: 5 }); g.cone(.022, .09, 4, 0, .0, .17, P.fire, { rx: 1.57, noao: 1, k: 5 }); }), wing = build(g => { const t = [0, .01, .09, .2, .02, .05, 0, .01, -.09, .2, .02, .05, .2, .02, -.07, 0, .01, -.09, .2, .02, .05, .42, .01, -.08, .2, .02, -.07]; g.raw(t, 0, 0, 0, 1, 1, 1, '#ffffff', { noao: 1, k: 5 }); g.raw([0, 1, 2, 3, 4, 5, 6, 7, 8].flatMap(i => { const v = Math.floor(i / 3) * 3 + 2 - i % 3; return t.slice(v * 3, v * 3 + 3); }), 0, -.004, 0, 1, 1, 1, '#d5dde2', { noao: 1, k: 5 }); }); const wg = wing; this.birds = Array.from({ length: 9 }, (_, i) => { const g = new THREE.Group(), l = new THREE.Mesh(wg, this.birdMat ??= Object.assign(matiere({ side: THREE.DoubleSide }), {})), r = new THREE.Mesh(wg, this.birdMat); r.scale.x = -1; g.add(new THREE.Mesh(bg, this.mat), l, r); this.scene.add(g); return { g, l, r, i }; });
    const bl = build(ICON.ballon); this.balloons = Array.from({ length: 4 }, (_, i) => { const m = new THREE.Mesh(bl, this.mat); m.scale.setScalar(1.45); m.castShadow = true; m.visible = false; this.scene.add(m); return { m, i, e: null }; });
    this.ship = new THREE.Mesh(build(ICON.dirigeable), this.mat); this.ship.scale.setScalar(2.4); this.ship.castShadow = true; this.ship.visible = false; this.scene.add(this.ship); this.whale = new THREE.Mesh(build(ICON.baleine), this.mat); this.whale.scale.setScalar(6); this.whale.castShadow = true; this.whale.visible = false; this.scene.add(this.whale);
    const cg = new THREE.CylinderGeometry(1.9, .1, 46, 18, 12, true).translate(0, 23, 0), cc = []; for (let i = 0; i < cg.attributes.position.count; i++) { const f = (1 - cg.attributes.position.getY(i) / 46) ** 2; cc.push(f, f, f); } cg.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); cg.rotateX(Math.PI / 2 - .14);
    this.beam = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: '#bffff2', vertexColors: true, transparent: true, opacity: .2, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, fog: false })); this.beam.visible = false; this.scene.add(this.beam);
  },
  stepFlyers(dt) {
    const S = this.S, t = U.uTime.value; const ok = U.uNight.value < .7 && S.st.season !== 3; for (const b of this.birds) { b.g.visible = ok; const a = t * .16 + (b.i % 3) * .06 + Math.floor(b.i / 3) * 2.1, R = 11 + Math.floor(b.i / 3) * 5 + (b.i % 3) * .7; b.g.position.set(Math.cos(a) * R, 3.1 + (b.i % 3) * .3 + Math.sin(t * .7 + b.i) * .3, Math.sin(a) * R); b.g.rotation.y = -a; const f = Math.sin(t * 9 + b.i * 2) * .55; b.l.rotation.z = f; b.r.rotation.z = -f; }
    const mx = S.explMax(), X = S.st.expl; this.balloons.forEach((b, i) => { b.m.visible = i < mx; if (i >= mx) return; if (b.e && !X.includes(b.e)) b.e = null; if (!b.e) { const e = X.find(e => !this.balloons.some(o => o.e === e)); if (e) b.e = e; } let tx = 1.9 + i * 1.5, ty = 1.75, tz = -2.2 - i * .6; if (b.e) { const T = S.st.tiles[b.e.ti]; tx = hx(T.q, T.r); tz = hz(T.r); ty = 2.4; } const p = b.m.position; if (!b.init) { p.set(tx, ty, tz); b.init = 1; } const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz), v = Math.min(d, dt * (b.e ? 2.6 * Math.max(1, d / 5) : 3.4) * (this.speed || 1)); if (d > .01) { p.x += dx / d * v; p.z += dz / d * v; } p.y += (ty + (d > 2 ? 1.5 : 0) + Math.sin(t * .9 + i) * .14 - p.y) * Math.min(1, dt * 1.6); b.m.rotation.y = t * .12 + i; });
    this.ship.visible = S.st.era >= 4; if (this.ship.visible) { const a = -t * .055, R = 15; this.ship.position.set(Math.cos(a) * R, 6.6 + Math.sin(t * .4) * .3, Math.sin(a) * R * .8); this.ship.rotation.y = -a + Math.PI / 2 + Math.PI; }
    if (this.whaleT > 0) { this.whaleT -= dt; const q = 1 - this.whaleT / 42; this.whale.visible = this.whaleT > 0; this.whale.position.set(this.cam.x + lerp(-46, 46, q), 8.5 + Math.sin(t * .6) * .8, this.cam.z - 7 + Math.sin(q * 5) * 4); this.whale.rotation.set(0, -.12, Math.sin(t * .6 + 1) * .09); }
    const ph = S.st.phare >= 5 && S.st.blds.find(b => b.k === 'phare'); this.beam.visible = !!ph; if (ph) { const T = S.st.tiles[ph.ti]; this.beam.position.set(hx(T.q, T.r), 4.7, hz(T.r)); this.beam.rotation.y = t * .5; this.beam.material.opacity = .1 + U.uNight.value * .24; }
  },

  /* ---- repères, icônes flottantes ---- */
  mkMarkers() {
    const ringG = (r0, r1) => { const g = new THREE.RingGeometry(r0, r1, 6, 1, Math.PI / 6); g.rotateX(-Math.PI / 2); return g; }; const bm = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, fog: false });
    this.hover = new THREE.Mesh(ringG(1.62, 1.92), bm('#ffffff', .9)); this.hover.visible = false; this.sel = new THREE.Mesh(ringG(1.66, 1.98), bm('#ff7a59', 1)); this.sel.visible = false; this.scene.add(this.hover, this.sel); this.hover.renderOrder = this.sel.renderOrder = 3;
    this.okI = new Inst(ringG(.0, 1.8), bm('#eaffd0', .42), this.scene, { shadow: 0, recv: 0 }); this.sprites = []; this.seekS = [];
  },
  setOk(list) { this.okI.begin(); for (const i of list) { const t = this.S.st.tiles[i]; this.okI.push(TRS(hx(t.q, t.r), .085, hz(t.r), 0, 1)); } this.okI.end(); if (this.okI.mesh) this.okI.mesh.renderOrder = 2; },
  spriteMat(k) { this.sm ??= {}; if (!this.sm[k]) { const t = new THREE.CanvasTexture(this.icons[k].cv); t.colorSpace = THREE.SRGBColorSpace; this.sm[k] = t; } return new THREE.SpriteMaterial({ map: this.sm[k], transparent: true, depthTest: false, fog: false }); },
  floatIcon(b, k) { if (this.sprites.length > 26 || this.cam.d > 48) return; const e = this.groups.get(b.id); if (!e) return; const s = new THREE.Sprite(this.spriteMat(k)); s.position.set(e.g.position.x, e.m.top * .8 + .4, e.g.position.z); this.scene.add(s); this.sprites.push({ s, t: 0 }); },
  seek() { for (const s of this.seekS) this.scene.remove(s); this.seekS = []; const W = this.S.seeking(); if (!W.size) return; for (const k of W) { const L = this.S.st.tiles.map((t, i) => [t, i]).filter(([t]) => !t.v && t.t === k).sort((a, b) => hdist(a[0], { q: 0, r: 0 }) - hdist(b[0], { q: 0, r: 0 })).slice(0, this.S.fxc.carte ? 6 : 1); for (const [t] of L) { const s = new THREE.Sprite(this.spriteMat({ ether: 'cristal', rocher: 'pierre' }[k] || k)); s.position.set(hx(t.q, t.r), 2.1, hz(t.r)); s.scale.setScalar(1.7); this.scene.add(s); this.seekS.push(s); } } },
  stepMarkers(dt) { const t = U.uTime.value; this.sprites = this.sprites.filter(o => { o.t += dt / 1.7; if (o.t >= 1) { this.scene.remove(o.s); o.s.material.dispose(); return false; } const k = sstep(0, .18, o.t); o.s.position.y += dt * .75; o.s.scale.setScalar(.95 * k); o.s.material.opacity = 1 - sstep(.65, 1, o.t); return true; }); this.sel.scale.setScalar(1 + Math.sin(t * 4) * .015); this.seekS.forEach((s, i) => { s.position.y = 2.1 + Math.sin(t * 2 + i) * .15; }); },

  /* ---- commandes ---- */
  mkControls() { // souris : glisser, clic droit, molette. Doigts : glisser, pincer, tourner, déplacer le bâtiment à poser
    const c = this.canvas, C = this.cam, pt = new Map(), V = this.vel = { x: 0, z: 0 }; let mode = 0, moved = 0, last = null, from = null, pinch = null, turn = 0, tm = 0; this.keys = new Set();
    const pan = (dx, dy) => { const k = C.d * (this.camera.fov / 30) * .00105 * (900 / this.h); const s = Math.sin(C.yaw), o = Math.cos(C.yaw); C.tx -= (dx * o + dy * s * 1.35) * k; C.tz -= (-dx * s + dy * o * 1.35) * k; this.bound(); };
    const grab = (x0, y0, x1, y1) => { const a = this.ground(x0, y0), b = this.ground(x1, y1); if (!a || !b) { pan(x1 - x0, y1 - y0); return [0, 0]; } const x = a.x - b.x, z = a.z - b.z; C.tx += x; C.tz += z; this.bound(); return [x, z]; }; // le sol reste sous le doigt
    c.addEventListener('contextmenu', e => e.preventDefault()); for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, e => e.preventDefault());
    c.addEventListener('pointerdown', e => {
      this.orbit = 0; this.fo = 0; V.x = V.z = 0; const touch = e.pointerType !== 'mouse'; pt.set(e.pointerId, [e.clientX, e.clientY]); try { c.setPointerCapture(e.pointerId); } catch { }
      if (pt.size === 1) { mode = e.button === 2 || e.button === 1 || e.shiftKey ? 2 : touch && this.onGrab?.(e.offsetX, e.offsetY) ? 4 : 1; moved = 0; from = last = [e.clientX, e.clientY]; tm = e.timeStamp; this.hold = touch; }
      if (pt.size === 2) { mode = 3; moved = 99; pinch = null; turn = 0; this.edge = null; }
    });
    c.addEventListener('pointermove', e => {
      const touch = e.pointerType !== 'mouse'; this.mx = e.offsetX; this.my = e.offsetY;
      if (!pt.has(e.pointerId)) { if (!touch) this.onHover?.(this.pickTile(e.offsetX, e.offsetY)); return; } pt.set(e.pointerId, [e.clientX, e.clientY]);
      if (mode === 3 && pt.size >= 2) {
        const [a, b] = [...pt.values()], d = Math.max(20, Math.hypot(a[0] - b[0], a[1] - b[1])), g = Math.atan2(b[1] - a[1], b[0] - a[0]), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2;
        if (pinch) { const n = clamp(C.td * pinch.d / d, 9, 78), m = this.ground(x, y), f = 1 - n / C.td; if (m) { C.tx += (m.x - C.x) * f; C.tz += (m.z - C.z) * f; } C.td = n; let dg = g - pinch.g; if (dg > Math.PI) dg -= 6.2832; if (dg < -Math.PI) dg += 6.2832; turn += dg; if (Math.abs(turn) > .2) pinch.on = 1; if (pinch.on) C.tyaw += dg; grab(pinch.x, pinch.y, x, y); }
        pinch = { d, g, x, y, on: pinch?.on }; return;
      }
      if (!last) return; const dx = e.clientX - last[0], dy = e.clientY - last[1];
      if (moved < (touch ? 10 : 6)) { moved = touch ? Math.hypot(e.clientX - from[0], e.clientY - from[1]) : moved + Math.abs(dx) + Math.abs(dy); if (moved < (touch ? 10 : 6)) { if (!touch) last = [e.clientX, e.clientY]; return; } moved = 99; if (touch) { last = [e.clientX, e.clientY]; tm = e.timeStamp; if (mode !== 4) return; } }
      const x0 = last[0], y0 = last[1]; last = [e.clientX, e.clientY];
      if (mode === 4) { this.edge = [e.offsetX, e.offsetY]; this.onDrag?.(e.offsetX, e.offsetY); } else if (mode === 2) { C.tyaw -= dx * .006; C.tpitch = clamp(C.tpitch + dy * .004, -.35, .5); }
      else if (touch) { const [x, z] = grab(x0, y0, ...last), h = Math.max(.008, (e.timeStamp - tm) / 1000); tm = e.timeStamp; V.x = lerp(V.x, x / h, .45); V.z = lerp(V.z, z / h, .45); } else pan(dx, dy);
    });
    const up = e => {
      if (!pt.has(e.pointerId)) return; pt.delete(e.pointerId); const ok = e.type === 'pointerup'; this.edge = null;
      if (pt.size) { if (pt.size === 1) { mode = 1; moved = 99; last = [...pt.values()][0]; tm = e.timeStamp; V.x = V.z = 0; } pinch = null; return; } // un doigt levé : l'autre continue à déplacer
      if (e.timeStamp - tm > 70 || mode !== 1 || moved < 10) V.x = V.z = 0; this.hold = 0;
      if (moved < 10 && ok) { if (mode === 1) this.onClick?.(e.offsetX, e.offsetY, e); else if (mode === 2) this.onRight?.(); } mode = 0; last = null;
    };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('pointerleave', e => { if (!pt.size && e.pointerType === 'mouse') this.onHover?.(-1); });
    c.addEventListener('wheel', e => { e.preventDefault(); this.orbit = 0; C.td = clamp(C.td * Math.exp(clamp(e.deltaY, -120, 120) * .0016), 9, 78); }, { passive: false });
    addEventListener('keydown', e => { if (e.target.closest?.('input,textarea,select')) return; this.keys.add(e.code); }); addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => this.keys.clear()); this.pan = pan;
  },
  bound() { const C = this.cam, r = Math.hypot(C.tx, C.tz), m = 32; if (r > m) { C.tx *= m / r; C.tz *= m / r; } },
  focus(ti, d) { const t = this.S.st.tiles[ti]; this.cam.tx = hx(t.q, t.r); this.cam.tz = hz(t.r); if (d) this.cam.td = d; this.orbit = 0; this.fo = 1; this.vel.x = this.vel.z = 0; },
  ray(x, y) { this.rc ??= new THREE.Raycaster(); this.rc.setFromCamera(new THREE.Vector2(x / this.w * 2 - 1, 1 - y / this.h * 2), this.camera); return this.rc; },
  ground(x, y) { const r = this.ray(x, y).ray, t = -(r.origin.y - .05) / r.direction.y; return t < 0 || t > this.cam.d * 7 ? null : { x: r.origin.x + r.direction.x * t, z: r.origin.z + r.direction.z * t }; },
  show(ti, v) { // amène une case dans la partie libre de l'écran (v : rectangle en pixels)
    const C = this.cam, t = this.S.st.tiles[ti], X = hx(t.q, t.r), Z = hz(t.r), cen = this.fo; this.fo = 0; let x = (v.x0 + v.x1) / 2, y = (v.y0 + v.y1) / 2;
    if (!cen) { const p = V3(X - C.tx + C.x, .3, Z - C.tz + C.z).project(this.camera); if (Math.abs(p.z) < 1) { const sx = (p.x + 1) / 2 * this.w, sy = (1 - p.y) / 2 * this.h, m = Math.min(54, (v.x1 - v.x0) / 3), n = Math.min(54, (v.y1 - v.y0) / 3); x = clamp(sx, v.x0 + m, v.x1 - m); y = clamp(sy, v.y0 + n, v.y1 - n); if (Math.abs(x - sx) + Math.abs(y - sy) < 2) return; } }
    const g = this.ground(x, y); if (!g) return; const k = C.td / C.d; C.tx = X - (g.x - C.x) * k; C.tz = Z - (g.z - C.z) * k; this.vel.x = this.vel.z = 0; this.bound();
  },
  pickTile(x, y) { const G = this.ground(x, y); if (!G) return -1; const X = G.x, Z = G.z; let q = X / (HEX * 1.7320508) - Z / (HEX * 3), s = Z / (HEX * 1.5), y0 = -q - s, a = Math.round(q), b = Math.round(s), c = Math.round(y0); const da = Math.abs(a - q), db = Math.abs(b - s), dc = Math.abs(c - y0); if (da > db && da > dc) a = -b - c; else if (db > dc) b = -a - c; return this.S.at[a + ',' + b] ?? -1; },
  pickBld(x, y) { const h = this.ray(x, y).intersectObjects([...this.groups.values()].map(e => e.g), true)[0]; if (!h) return null; let o = h.object; while (o && o.userData.bid === undefined) o = o.parent; return o ? this.S.byId[o.userData.bid] : null; },
  stepCam(dt) {
    const C = this.cam, K = this.keys, s = dt * 620; if (this.orbit) C.tyaw += dt * .035; if (K.size) { let x = 0, y = 0; if (K.has('KeyA') || K.has('ArrowLeft')) x += 1; if (K.has('KeyD') || K.has('ArrowRight')) x -= 1; if (K.has('KeyW') || K.has('ArrowUp')) y += 1; if (K.has('KeyS') || K.has('ArrowDown')) y -= 1; if (x || y) { this.orbit = 0; this.pan(x * s, y * s); } if (K.has('KeyQ')) C.tyaw += dt * 1.4; if (K.has('KeyE')) C.tyaw -= dt * 1.4; }
    const V = this.vel; if (!this.hold && (V.x || V.z)) { C.tx += V.x * dt; C.tz += V.z * dt; this.bound(); const f = Math.exp(-dt * 4.2); V.x *= f; V.z *= f; if (Math.hypot(V.x, V.z) < .15) V.x = V.z = 0; }
    if (this.edge) { const [x, y] = this.edge, a = x < 44 ? 1 : x > this.w - 44 ? -1 : 0, b = y < this.h * .22 ? 1 : y > this.h * .7 ? -1 : 0; if (a || b) { this.pan(a * s * .7, b * s * .7); this.onDrag?.(x, y); } }
    const k = 1 - Math.exp(-dt * (this.hold ? 30 : 9)); C.x += (C.tx - C.x) * k; C.z += (C.tz - C.z) * k; C.d += (C.td - C.d) * k; C.yaw += (C.tyaw - C.yaw) * k; C.pitch += (C.tpitch - C.pitch) * k; const pi = clamp(lerp(.58, .86, sstep(9, 60, C.d)) + C.pitch, .26, 1.35), ho = Math.cos(pi) * C.d; this.camera.position.set(C.x + Math.sin(C.yaw) * ho, Math.sin(pi) * C.d + .4, C.z + Math.cos(C.yaw) * ho); this.camera.lookAt(C.x, .4, C.z);
  },
  stepLight(dt) {
    if (!this.dayLock) this.tod = (this.tod + dt / 170) % 1; const t = this.tod; let i = 0; while (i < SKY.length - 2 && SKY[i + 1][0] <= t) i++; const a = SKY[i], b = SKY[i + 1], q = clamp((t - a[0]) / (b[0] - a[0]), 0, 1), cx = (k, o) => o.copy(a[k]).lerp(b[k], q), nx = k => lerp(a[k], b[k], q);
    cx(1, this.skyU.a.value); cx(2, this.skyU.b.value); this.scene.fog.color.copy(this.skyU.b.value); cx(3, this.sun.color); this.sun.intensity = nx(4); cx(5, this.hemi.color); cx(6, this.hemi.groundColor); this.hemi.intensity = nx(7); const n = U.uNight.value = nx(8); this.skyU.n.value = n; this.mistMat.emissiveIntensity = lerp(.12, .07, n);
    const C = this.cam, day = t < .72, u = day ? t / .72 : (t - .72) / .28, az = lerp(-1.0, 1.25, u) + .5, el = day ? lerp(.55, 1.02, Math.sin(u * Math.PI)) : .85, S = clamp(C.d * .72, 12, 46), T = this.sun.target.position; const g = S * 2 / this.sun.shadow.mapSize.x * 8; T.set(Math.round(C.x / g) * g, 0, Math.round(C.z / g) * g); this.sun.position.set(T.x + Math.sin(az) * Math.cos(el) * 60, Math.sin(el) * 60, T.z + Math.cos(az) * Math.cos(el) * 60); const c = this.sun.shadow.camera; if (Math.abs(c.right - S) > S * .08) { c.left = c.bottom = -S; c.right = c.top = S; c.near = 5; c.far = 130; c.updateProjectionMatrix(); }
    const F = this.scene.fog; F.near = C.d + 14; F.far = C.d + 78; this.sky.position.copy(this.camera.position); this.glowU.h.value = this.wU.h.value = this.h * this.R.getPixelRatio() / (2 * Math.tan(this.camera.fov * Math.PI / 360));
  },
  bind(S) { // nouvelle partie ou partie chargée
    this.S = S; this.gFor = null; for (const e of this.groups.values()) { this.scene.remove(e.g); if (e.scaf) this.scene.remove(e.scaf); if (e.bub) this.scene.remove(e.bub); } this.groups.clear(); this.anim.clear(); this.pp.forEach((p, i) => { p.l = 0; this.smk.setMatrixAt(i, TRS(0, -99, 0, 0, 0)); }); for (const o of this.sprites) this.scene.remove(o.s); this.sprites = []; this.pend = null; this.walkers = []; this.balloons.forEach(b => { b.init = 0; b.e = null; }); this.fresh = 1; this.onMap(); this.fresh = 0; this.seek(); this.syncWalkers(); this.sel.visible = this.hover.visible = false; this.setOk([]); this.seasonV = S.st.season + this.sfrac();
    S.on('map', () => { this.mapDirty = 1; }); S.on('reveal', l => { this.onMapNow = 1; this.pend = [...(this.pend || []), ...l]; }); S.on('built', b => this.bounce(b)); S.on('prod', (b, k) => this.floatIcon(b, k)); S.on('season', () => { }); S.on('win', () => { const b = S.st.blds.find(b => b.k === 'phare'); if (b) { this.focus(b.ti, 40); this.orbit = 1; } });
  },
  sfrac() { return sstep(.88, 1, this.S.st.seasonT / DUREE_SAISON) * .999; },
  mark(o, ti) { o.visible = ti >= 0; if (ti >= 0) { const t = this.S.st.tiles[ti]; o.position.set(hx(t.q, t.r), t.v ? .1 : 1.35, hz(t.r)); } },

  frame(dt, gdt, speed = 1) {
    U.uTime.value += dt; this.speed = speed; const S = this.S;
    if (this.mapDirty) { this.mapDirty = 0; this.onMap(); this.seek(); if (this.pend) { this.reveal(this.pend); this.pend = null; } this.onMapped?.(); }
    if (this.anim.size) for (const [ti, t] of [...this.anim]) { const n = t + dt / 1.05; const q = clamp(n, 0, 1), k = q <= 0 ? 0 : easeBack(q); for (const [I, i, x, y, z, ry, s] of this.recs[ti]) { const tile = Object.values(this.tI).includes(I); I.set(i, TRS(x, tile ? y - (1 - k) * 2.4 : y - (1 - k) * 2.4, z, ry, tile ? s : s * clamp(n * 2 - .8, .001, 1), undefined, _m)); } if (n >= 1) this.anim.delete(ti); else this.anim.set(ti, n); }
    const target = S.st.season + this.sfrac(); let d = target - this.seasonV; if (d < -2) d += 4; if (d > 2) d -= 4; this.seasonV = (this.seasonV + clamp(d, -dt * .5, dt * .5) + 4) % 4; this.skin(this.seasonV); this.seaU.uDeep.value.copy(this.seaA); this.seaU.uShal.value.copy(this.seaB);
    this.stepCam(dt); this.stepLight(dt); this.stepWeather(this.seasonV, dt); this.stepBlds(dt, gdt); this.stepSmoke(dt); this.wt = (this.wt || 0) + dt; if (this.wt > 1) { this.wt = 0; this.syncWalkers(); } this.stepPeople(gdt ? Math.min(dt * Math.max(1, speed ** .6), .1) : 0); this.stepFlyers(dt); this.stepMarkers(dt);
    this.R.render(this.scene, this.camera);
  },
};
