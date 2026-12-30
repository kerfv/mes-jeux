/* ───────── 70 · EFFETS : traces de pneus, boue, poussière, éclaboussures, pluie et neige ───────── */
/** Traces : texture « déroulante » de 80 m qui suit le véhicule ; chaque roue y tamponne son profil. */
class Traces {
  constructor() {
    this.T = 80; this.N = 0; this.max = 120; const g = this.g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 4), 4); this.c = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 4), 4); [['iA', this.a], ['iB', this.b], ['iC', this.c]].forEach(([n, x]) => { x.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, x); });
    this.mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide, uniforms: { uProfil: val(0) }, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'in vec4 iA,iB,iC;out vec2 q;out vec4 k;void main(){vec2 d=iA.zw-iA.xy;float L=max(length(d),1e-4);d/=L;vec2 p=iA.xy+d*(position.x*(L+.04)-.02)+vec2(-d.y,d.x)*position.y*iB.x;q=vec2(position.y,mix(iB.y,iB.z,position.x));k=vec4(iB.w,iC.xyz);gl_Position=vec4(p*2.-1.,0.,1.);}',
      fragmentShader: 'in vec2 q;in vec4 k;out vec4 o;uniform float uProfil;void main(){if(k.y>.5){o=vec4(0.,0.,0.,1.);return;}float a=abs(q.x),b=smoothstep(1.,.86,a);float s=q.y*9.;float r;if(uProfil<.5){float c=fract(s+a*1.1);r=smoothstep(.12,.2,c)*smoothstep(.72,.64,c);r*=1.-smoothstep(.06,.02,abs(a-.34));}else if(uProfil<1.5){float c=fract(s*.8+a*1.6*sign(q.x));r=smoothstep(.1,.18,c)*smoothstep(.6,.5,c)*step(.1,a);}else{float c=fract(s*1.9+a*.8);r=smoothstep(.1,.25,c)*smoothstep(.9,.75,c)*(.6+.4*step(.5,fract(q.x*2.5)));}o=vec4(k.x*b,k.x*b*r,k.z*b,b*.92);}' });
    const m = new THREE.Mesh(g, this.mat); m.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(m); this.cam = new THREE.Camera(); this.der = []; this.n = 0;
  }
  dimension() { const N = Q.traces; if (this.N === N) return; this.N = N; this.rt?.dispose(); this.rt = cible(N, N, { type: THREE.UnsignedByteType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 }); U.uTrk.value = this.rt.texture; this.vider(); }
  vider() { moteur.setRenderTarget(this.rt); moteur.setClearColor(0, 0); moteur.clear(true, false, false); moteur.setRenderTarget(null); this.der = []; this.n = 0; this.cx = this.cz = null; }
  quad(x0, z0, x1, z1, larg, s0, s1, force, efface, eau) { // en coordonnées de texture, dupliqué si on passe le bord
    const T = this.T, ox = Math.floor((x0 + x1) / 2 / T) * T, oz = Math.floor((z0 + z1) / 2 / T) * T; let a = [(x0 - ox) / T, (z0 - oz) / T, (x1 - ox) / T, (z1 - oz) / T], w = larg / T; const E = w + Math.hypot(a[2] - a[0], a[3] - a[1]), mx = (a[0] + a[2]) / 2, mz = (a[1] + a[3]) / 2, dx = [0], dz = [0]; if (mx < E) dx.push(1); if (mx > 1 - E) dx.push(-1); if (mz < E) dz.push(1); if (mz > 1 - E) dz.push(-1);
    for (const u of dx) for (const v of dz) { if (this.n >= this.max) return; const i = this.n++ * 4; this.a.array.set([a[0] + u, a[1] + v, a[2] + u, a[3] + v], i); this.b.array.set([w, s0, s1, force], i); this.c.array.set([efface ? 1 : 0, eau, 0, 0], i); }
  }
  roue(i, x, z, larg, force, eau, s) { const d = this.der[i]; if (d && force > .02 && d.f > .02) { const l = Math.hypot(x - d.x, z - d.z); if (l < .05) return; if (l < 6) this.quad(d.x, d.z, x, z, larg, d.s, s, force, false, eau); } this.der[i] = { x, z, f: force, s }; }
  rendre(x, z) {
    const T = this.T, P = 2; const cx = Math.round(x / P) * P, cz = Math.round(z / P) * P; if (this.cx === null || Math.abs(cx - this.cx) > T / 2 || Math.abs(cz - this.cz) > T / 2) { if (this.cx !== null) this.vider(); this.cx = cx; this.cz = cz; }
    const H = T / 2; let eff = false; const garde = this.n ? { n: this.n, a: this.a.array.slice(0, this.n * 4), b: this.b.array.slice(0, this.n * 4), c: this.c.array.slice(0, this.n * 4) } : null; this.n = 0;
    if (cx !== this.cx) { const d = cx - this.cx, xm = this.cx + Math.sign(d) * H + d / 2; for (let k = 0; k < 4; k++) this.quad(xm, cz - H + k * 20, xm, cz - H + (k + 1) * 20, Math.abs(d) / 2 + .1, 0, 0, 0, true, 0); this.cx = cx; eff = true; }
    if (cz !== this.cz) { const d = cz - this.cz, zm = this.cz + Math.sign(d) * H + d / 2; for (let k = 0; k < 4; k++) this.quad(cx - H + k * 20, zm, cx - H + (k + 1) * 20, zm, Math.abs(d) / 2 + .1, 0, 0, 0, true, 0); this.cz = cz; eff = true; }
    if (garde) { const m = Math.min(garde.n, this.max - this.n) * 4; this.a.array.set(garde.a.subarray(0, m), this.n * 4); this.b.array.set(garde.b.subarray(0, m), this.n * 4); this.c.array.set(garde.c.subarray(0, m), this.n * 4); this.n += m / 4; }
    U.uTrkP.value.set(this.cx, this.cz, T, this.N); if (!this.n) return; this.a.needsUpdate = this.b.needsUpdate = this.c.needsUpdate = true; this.g.instanceCount = this.n; moteur.setRenderTarget(this.rt); moteur.render(this.sc, this.cam); this.n = 0;
  }
}

/** Atlas de particules : fumée/poussière, paquet de boue, gouttes, gerbe. */
function atlasParticules() {
  const r = hasard(12), S = 256; return dessin(S * 4, S, (x) => {
    x.save(); x.beginPath(); x.rect(0, 0, S, S); x.clip(); for (let i = 0; i < 150; i++) { const a = r() * 6.28, d = r() ** .7 * 66, q = 16 + r() * 34, px = 128 + Math.cos(a) * d, py = 128 + Math.sin(a) * d, g = x.createRadialGradient(px, py, 0, px, py, q), v = 170 + r() * 85 | 0; g.addColorStop(0, `rgba(${v},${v},${v},.10)`); g.addColorStop(1, `rgba(${v},${v},${v},0)`); x.fillStyle = g; x.fillRect(px - q, py - q, q * 2, q * 2); } x.restore();
    const goutte = (px, py, q, a, e, v) => { x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.ellipse(px, py, q * e, q, a, 0, 6.3); x.fill(); };
    for (let i = 0; i < 150; i++) { const a = r() * 6.28, d = r() ** 1.1 * 104, q = 1.4 + r() ** 3 * 17 * (1 - d / 150); goutte(S + 128 + Math.cos(a) * d, 128 + Math.sin(a) * d, q, r() * 6, 1 + r() * .8, 150 + r() * 105 | 0); }
    for (let i = 0; i < 80; i++) { const a = r() * 6.28, d = r() ** .8 * 112, q = .9 + r() ** 3 * 6; goutte(2 * S + 128 + Math.cos(a) * d, 128 + Math.sin(a) * d, q, a, 1 + r() * 2.2, 190 + r() * 65 | 0); }
    x.save(); x.beginPath(); x.rect(3 * S, 0, S, S); x.clip(); for (let i = 0; i < 260; i++) { const t = r(), px = 3 * S + 128 + (r() - .5) * 150 * (.35 + t), py = 246 - t * 232, q = 1 + (1 - t) * r() * 9; x.globalAlpha = .35 + r() * .6; goutte(px, py, q * .8, 1.57 + (px - 3 * S - 128) * .004, 1.5 + r() * 3, 170 + r() * 85 | 0); } x.globalAlpha = 1; for (let i = 0; i < 40; i++) { const px = 3 * S + 128 + (r() - .5) * 110, py = 235 - r() * 120, q = 14 + r() * 26, g = x.createRadialGradient(px, py, 0, px, py, q); g.addColorStop(0, 'rgba(215,215,215,.20)'); g.addColorStop(1, 'rgba(215,215,215,0)'); x.fillStyle = g; x.fillRect(px - q, py - q, q * 2, q * 2); } x.restore();
  });
}
const PT = { fumee: 0, boue: 1, goutte: 2, gerbe: 3 };
class Particules {
  constructor(scene) {
    const N = this.N = Q.particules, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.at = ['iA', 'iB', 'iC', 'iD'].map(n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }); for (let i = 0; i < N; i++) this.at[0].array[i * 4 + 3] = -999, this.at[1].array[i * 4 + 3] = .01; g.instanceCount = N; this.k = 0; this.d = N; this.f = 0; this.tex = atlasParticules();
    this.mat = materiau(`uniform float uT;uniform vec4 uVent;uniform vec3 uCam;in vec4 iA,iB,iC,iD;out vec2 vU;out vec4 vC;out vec3 vP;out float vS;
      void main(){float a=uT-iA.w,L=iB.w,t=a/L;if(a<0.||t>=1.){gl_Position=vec4(0.,0.,-2.,1.);return;}float ty=floor(iC.z);float dr=ty<.5?1.9:.55;float e=(1.-exp(-dr*a))/dr;vec3 p=iA.xyz+iB.xyz*e;p.y-=iD.w*a*a*.5*(ty<.5?.25:1.);if(ty<.5)p.xz+=uVent.xy*uVent.z*a*.55;
       float s=mix(iC.x,iC.y,ty<.5?1.-pow(1.-t,2.2):t);vec3 v=iB.xyz*exp(-dr*a)-vec3(0,iD.w*a,0);mat3 R=transpose(mat3(viewMatrix));vec3 X=R[0],Y=R[1];float ro=fract(iC.z)*6.2831853+(ty<.5?a*.35*(iC.w-.5):0.);
       vec2 q=position.xy;if(ty>.5){vec2 sv=vec2(dot(v,X),dot(v,Y));float l=length(sv);vec2 d=l>.2?sv/l:vec2(0.,1.);float al=ty>2.5?1.25:1.+min(l*.045,.9);if(ty<1.5){float c0=cos(ro),s0=sin(ro);q=mat2(c0,s0,-s0,c0)*q;}q=vec2(d.y,-d.x)*q.x+d*q.y*al;}else{float c0=cos(ro),s0=sin(ro);q=mat2(c0,s0,-s0,c0)*q;}
       vP=p+(X*q.x+Y*q.y)*s;vS=s;vU=vec2((position.x*.5+.5+ty)*.25,position.y*.5+.5);float f=ty<.5?smoothstep(0.,.12,t)*pow(1.-t,1.6):smoothstep(1.,.55,t);vC=vec4(iD.rgb,f*iC.w);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      `in vec2 vU;in vec4 vC;in vec3 vP;in float vS;uniform sampler2D uTex;uniform highp sampler2D tProf;uniform vec4 uEcran;void main(){vec4 t=texture(uTex,vU);float z=textureLod(tProf,gl_FragCoord.xy/uEcran.xy,0.).r*2.-1.;z=2.*uEcran.z*uEcran.w/(uEcran.w+uEcran.z-z*(uEcran.w-uEcran.z));float d=z-1./gl_FragCoord.w;if(d<0.)discard;float a=t.a*vC.a*clamp(d/(vS*.45+.02),0.,1.)*smoothstep(.25,1.2,1./gl_FragCoord.w);if(a<.004)discard;
       vec3 V=normalize(uCam-vP),sm=cartes(vP);float sun=mix(sm.r,sm.g,.4)*(.55+.9*pow(max(dot(-V,uSun),0.),4.));vec3 alb=vC.rgb*mix(.62,1.15,t.r);o=vec4(brume(alb*(uSunCol*sun*.30+irr(vec3(0.,1.,0.))/PI*.95),vP),a);}`, { uTex: val(this.tex) }, { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
    this.m = new THREE.Mesh(g, this.mat); this.m.frustumCulled = false; this.m.layers.set(3); this.m.renderOrder = 60; scene.add(this.m); this.scene = scene;
  }
  /** type, position, vitesse, durée, tailles, opacité, couleur, gravité */
  jet(ty, x, y, z, vx, vy, vz, vie, s0, s1, op, c, gr) { const i = this.k * 4, [A, B, C, D] = this.at; A.array[i] = x; A.array[i + 1] = y; A.array[i + 2] = z; A.array[i + 3] = U.uT.value; B.array[i] = vx; B.array[i + 1] = vy; B.array[i + 2] = vz; B.array[i + 3] = vie; C.array[i] = s0; C.array[i + 1] = s1; C.array[i + 2] = ty + Math.random() * .98; C.array[i + 3] = op; D.array[i] = c.r; D.array[i + 1] = c.g; D.array[i + 2] = c.b; D.array[i + 3] = gr; this.k = (this.k + 1) % this.N; this.f++; }
  maj() { if (!this.f) return; const n = Math.min(this.f, this.N), d = (this.k - n + this.N) % this.N; for (const a of this.at) { a.clearUpdateRanges(); if (d + n <= this.N) a.addUpdateRange(d * 4, n * 4); else { a.addUpdateRange(d * 4, (this.N - d) * 4); a.addUpdateRange(0, (d + n - this.N) * 4); } a.needsUpdate = true; } this.f = 0; }
  liberer() { this.scene.remove(this.m); this.m.geometry.dispose(); this.mat.dispose(); this.tex.dispose(); }
}
/** Pluie ou neige : volume de gouttes/flocons qui se replie autour de la caméra. */
class Meteo {
  constructor(scene, c) {
    const N = Math.round(c.n * Q.meteo), g = new THREE.InstancedBufferGeometry(), r = hasard(3), a = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) a[i] = r(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iA', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = N; const nei = c.type === 'neige';
    this.u = { uVit: val(new V3(...c.vitesse)), uB: val(new V3(...(c.boite || [26, 14, 26]))), uVc: val(new V3()), uTa: val(new V2(...c.taille)), uOp: val(c.opacite) };
    this.m = new THREE.Mesh(g, materiau(`uniform float uT;uniform vec3 uCam,uVit,uB,uVc;uniform vec2 uTa;in vec4 iA;out vec2 vU;out vec3 vP;out float vA;
      void main(){vec3 v=uVit*(.8+.4*iA.w);vec3 p=iA.xyz*uB+v*uT;${nei ? 'p.x+=sin(uT*1.1+iA.w*40.)*.35;p.z+=cos(uT*.9+iA.x*40.)*.35;' : ''}p=uCam+mod(p-uCam+uB*.5,uB)-uB*.5;vec3 d=p-uCam;float L=length(d);
       vec3 rel=${nei ? '(v-uVc*.55)*.028' : '(v-uVc)*.016'};vec3 ax=${nei ? 'rel+vec3(0.,.0001,0.)' : 'rel'};float l=length(ax);ax/=l;vec3 sd=normalize(cross(ax,d));vec3 up=${nei ? 'normalize(cross(sd,d))' : 'ax'};float s=uTa.x*(.6+.8*iA.w);vP=p+sd*position.x*s+${nei ? 'ax*position.y*(s+l*.6)' : 'ax*position.y*max(l,uTa.y)'};vU=position.xy;vA=smoothstep(.5,2.,L)*smoothstep(uB.x*.5,uB.x*.3,L);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
      `in vec2 vU;in vec3 vP;in float vA;uniform float uOp;uniform highp sampler2D tProf;uniform vec4 uEcran;void main(){float z=textureLod(tProf,gl_FragCoord.xy/uEcran.xy,0.).r*2.-1.;z=2.*uEcran.z*uEcran.w/(uEcran.w+uEcran.z-z*(uEcran.w-uEcran.z));if(z<1./gl_FragCoord.w)discard;float a=${nei ? 'smoothstep(1.,.15,length(vU))' : 'smoothstep(1.,.2,abs(vU.x))*smoothstep(1.,.3,abs(vU.y))'};vec3 V=normalize(uCam-vP);vec3 c=irr(-V)/PI*${nei ? '1.0' : '1.25'}+uSunCol*(.05+.35*pow(max(dot(-V,uSun),0.),6.));o=vec4(c,a*vA*uOp);}`, this.u, { side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }));
    this.m.frustumCulled = false; this.m.layers.set(3); this.m.renderOrder = 70; scene.add(this.m); this.scene = scene;
  }
  liberer() { this.scene.remove(this.m); this.m.geometry.dispose(); this.m.material.dispose(); }
}
