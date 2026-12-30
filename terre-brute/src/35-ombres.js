/* ───────── 35 · OMBRES : carte proche qui suit le véhicule + ensoleillement de toute la carte, calculé une fois ───────── */
class Ombres {
  constructor() { this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 400); this.cam.layers.set(1); this.casters = []; this.b = new M4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); }
  dimension() {
    if (this.rt?.width === Q.ombreT) return; this.liberer(); const n = Q.ombreT, d = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter;
    this.rt = new THREE.WebGLRenderTarget(n, n, { depthTexture: d, depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false }); U.uShN.value = d; U.uShR.value = 1 / n;
  }
  liberer() { this.rt?.depthTexture?.dispose(); this.rt?.dispose(); this.rt = null; }
  /** centre : point autour duquel l'ombre doit être nette. */
  rendre(scene, centre) {
    this.dimension(); const P = Q.ombreP, c = this.cam, s = U.uSun.value; if (c.right !== P) { c.left = c.bottom = -P; c.right = c.top = P; c.near = 1; c.far = 420; c.updateProjectionMatrix(); }
    c.position.copy(s).multiplyScalar(200).add(centre); c.up.set(0, 1, 0); c.lookAt(centre); c.updateMatrixWorld();
    // on cale la caméra sur la grille de pixels pour que les ombres ne tremblent pas
    const t = 2 * P / Q.ombreT, v = this._v || (this._v = new V3()), i = c.matrixWorldInverse; v.set(0, 0, 0).applyMatrix4(i); const dx = v.x % t, dy = v.y % t; const e = c.matrixWorld.elements; c.position.x += e[0] * dx + e[4] * dy; c.position.y += e[1] * dx + e[5] * dy; c.position.z += e[2] * dx + e[6] * dy; c.updateMatrixWorld();
    U.uShM.value.multiplyMatrices(this.b, c.projectionMatrix).multiply(c.matrixWorldInverse);
    for (const m of this.casters) { m._m = m.material; m.material = m.matOmbre; }
    const d = U.uShN.value; U.uShN.value = null; moteur.setRenderTarget(this.rt); moteur.clear(true, true, false); moteur.render(scene, c); U.uShN.value = d;
    for (const m of this.casters) m.material = m._m;
  }
  ajouter(m, matOmbre) { m.matOmbre = matOmbre; m.layers.enable(1); this.casters.push(m); }
  vider() { this.casters.length = 0; }
}
/** Ensoleillement global : R = arbres et relief, V = relief seul, B = couvert des arbres (ombre douce du ciel). */
function carteSoleil(terrain, arbres) {
  const N = Q.niveau ? 2048 : 1024, r = cible(N, N, { type: THREE.UnsignedByteType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const p = new Passe(GLSL_RELIEF + `uniform vec3 uSun;void main(){vec2 p=(v-.5)*${MONDE}.;float h=relief(p)+.35,s=1.;float t=1.5;vec2 d=normalize(uSun.xz);float k=uSun.y/length(uSun.xz);for(int i=0;i<90;i++){float z=h+k*t-relief(p+d*t);s=min(s,.5+z*9./t*1.6);t*=1.055;t+=.8;if(s<=0.||t>900.)break;}s=smoothstep(0.,1.,s);o=vec4(s,s,1.,1.);}`, { uSun: U.uSun, uH: U.uH, uHF: U.uHF, uMN: U.uMN, uNF: U.uNF, uMask: U.uMask });
  p.rendre(r);
  if (arbres.length) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const a = new Float32Array(arbres.length * 4); arbres.forEach((t, i) => a.set([t.x, t.z, t.h, t.r], i * 4)); g.setAttribute('iT', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = arbres.length;
    const s = new THREE.Scene(), cam = new THREE.Camera();
    const f = (vs, fs) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { uSun: U.uSun }, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, side: THREE.DoubleSide, vertexShader: 'uniform vec3 uSun;in vec4 iT;out vec2 q;void main(){' + vs + `gl_Position=vec4(p/${MONDE / 2}.,0.,1.);}`, fragmentShader: 'in vec2 q;out vec4 o;void main(){' + fs + '}' })); m.frustumCulled = false; s.add(m); return m; };
    f('vec2 d=-normalize(uSun.xz);float L=iT.z*length(uSun.xz)/uSun.y;q=position.xy;vec2 p=iT.xy+d*L*position.y+vec2(-d.y,d.x)*iT.w*1.1*position.x;', 'float w=1.-q.y;w=mix(.12,1.,smoothstep(.0,.35,q.y))*mix(1.,w,smoothstep(.35,1.,q.y));float a=(1.-smoothstep(w*.55,w*1.05,abs(q.x)))*.86;o=vec4(1.-a,1.,1.,1.);');
    f('q=vec2(position.x,position.y*2.-1.);vec2 p=iT.xy+q*iT.w*1.7;', 'float a=1.-smoothstep(.1,1.,length(q));o=vec4(1.,1.,1.-a*.42,1.);');
    moteur.setRenderTarget(r); moteur.render(s, cam); g.dispose(); s.children.forEach(m => m.material.dispose());
  }
  p.mat.dispose(); moteur.setRenderTarget(null); terrain.rtSoleil = r; U.uSunMap.value = r.texture;
}
