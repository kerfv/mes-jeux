// Monde : ombres a l'echelle du massif, terrain CDLOD, ciel, forets, rochers.
import { T, U, HEAD, RELIEF, LIGHT, N, CA, CB, TD, TR, AD, AR, HA, HB, forest, piste, pdist, paths, mask, clamp, lerp, ss, rng, altitude, champ } from './noyau.js';

export const mat = (o) => new T.ShaderMaterial({ ...o, uniforms: { ...U, ...(o.uniforms || {}) } });
const quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadGeo = new T.PlaneGeometry(2, 2), quadScene = new T.Scene(), quadMesh = new T.Mesh(quadGeo); quadMesh.frustumCulled = false; quadScene.add(quadMesh);
export function passe(r, m, target) { quadMesh.material = m; r.setRenderTarget(target); r.render(quadScene, quadCam); }
export const QV = 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}';

// ---------- gradient + occlusion + ombre portee, calcules sur GPU ----------
const cartes = {};
export async function cuireCartes(r, res, wait) {
  if (!cartes.m) {
    cartes.m = mat({ vertexShader: QV, depthTest: false, depthWrite: false, uniforms: { uSize: { value: 1 }, uSoft: { value: .02 } }, fragmentShader: HEAD + RELIEF + `
      varying vec2 vU;uniform float uSize,uSoft;
      float bl(sampler2D t,vec2 u){vec2 i=floor(u),f=u-i;ivec2 I=ivec2(i),M=ivec2(${N - 1});float a=texelFetch(t,clamp(I,ivec2(0),M),0).r,b=texelFetch(t,clamp(I+ivec2(1,0),ivec2(0),M),0).r,c=texelFetch(t,clamp(I+ivec2(0,1),ivec2(0),M),0).r,d=texelFetch(t,clamp(I+ivec2(1),ivec2(0),M),0).r;return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
      float H(vec2 p){vec2 a=abs(p);return max(a.x,a.y)<3900.?bl(tHA,(p+${N * CA / 2}.)/${CA}.-.5):bl(tHB,(p+${N * CB / 2}.)/${CB}.-.5);}
      void main(){vec2 p=(vU-.5)*uSize;float h;vec2 g;
        if(uSize<9000.){bsp(tHA,(p+${N * CA / 2}.)/${CA}.-.5,h,g);g/=${CA}.;}else{bsp(tHB,(p+${N * CB / 2}.)/${CB}.-.5,h,g);g/=${CB}.;}
        float cell=uSize/${N}.,s=1.,d=cell*1.2,k=length(uSunDir.xz);vec2 L=uSunDir.xz/k;float e=uSunDir.y/k,j=hash(gl_FragCoord.xy)*.04;
        for(int i=0;i<92;i++){vec2 q=p+L*d;if(max(abs(q.x),abs(q.y))>16300.)break;float y=h+cell*.12+e*d;if(y>4700.)break;s=min(s,.5+(y-H(q))/(d*uSoft+cell*.25));if(s<=0.)break;d*=1.052+j*.3;}
        float o=0.;for(int a=0;a<10;a++){float t=(float(a)+hash(gl_FragCoord.yx+3.)*.8)*.6283;vec2 D=vec2(cos(t),sin(t));float m=dot(g,D)*0.;float w=cell*1.5;for(int i=0;i<7;i++){m=max(m,(H(p+D*w)-h)/w);w*=1.9;}o+=1./(1.+m*m*1.0);}
        gl_FragColor=vec4(g,o/10.,smoothstep(0.,1.,clamp(s,0.,1.)));}` });
    const rt = n => new T.WebGLRenderTarget(n, n, { type: T.HalfFloatType, format: T.RGBAFormat, magFilter: T.LinearFilter, minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true, depthBuffer: false, anisotropy: 8 });
    cartes.a = rt(res); cartes.b = rt(1024); U.tGA.value = cartes.a.texture; U.tGB.value = cartes.b.texture;
  }
  const strips = wait ? 8 : 1;
  for (const [t, size] of [[cartes.a, N * CA], [cartes.b, N * CB]]) {
    cartes.m.uniforms.uSize.value = size; const n = t.width; t.scissorTest = true; t.texture.generateMipmaps = false;
    for (let i = 0; i < strips; i++) { t.scissor.set(0, i * n / strips, n, n / strips); if (i === strips - 1) t.texture.generateMipmaps = true; passe(r, cartes.m, t); if (wait) await wait(); }
    t.scissorTest = false;
  }
  r.setRenderTarget(null);
}

// ---------- terrain ----------
const S0 = 32, LV = 10;
export class Terrain {
  constructor(G, F) {
    this.F = F; this.max = 900; this.arr = new Float32Array(this.max * 4); this.cache = new Map();
    const g = new T.InstancedBufferGeometry(), v = [], ix = []; for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) v.push(i, 0, j);
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const a = j * (G + 1) + i, b = a + G + 1; if ((i + j) & 1) ix.push(a, b, a + 1, a + 1, b, b + 1); else ix.push(a, b, b + 1, a, b + 1, a + 1); }
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(ix); this.att = new T.InstancedBufferAttribute(this.arr, 4); this.att.setUsage(T.DynamicDrawUsage); g.setAttribute('iT', this.att); g.instanceCount = 0; this.g = g;
    this.mesh = new T.Mesh(g, mat({ uniforms: { uF: this.uF = { value: F } }, vertexShader: `attribute vec4 iT;uniform float uF;varying vec3 vW;` + HEAD + RELIEF + `
      void main(){float c=iT.z/${G}.;vec2 q=position.xz,p=iT.xy+q*c;float k=clamp((distance(p,uCam.xz)/(iT.z*uF)-.7)/.27,0.,1.);
        q-=fract(q*.5)*2.*k;p=iT.xy+q*c;float h;vec2 g;relief(p,h,g);float s=raide(g),l=max(0.,log2(c*2.)),e=edgeAB(p);
        float m=e<1.?textureLod(tM,p/${N * CA}.+.5,0.).r*(1.-e):0.;
        h+=${AD}*(1.-.86*m)*textureLod(tD,p/${TD}.,l).x+${AR}.*s*textureLod(tR,p/${TR}.,max(0.,l-2.)).x;
        vW=vec3(p.x,h,p.y);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
      fragmentShader: HEAD + LIGHT + `
      varying vec3 vW;
      vec3 roche(vec3 w,vec3 n,float dist,out float ledge,out vec3 pn){
        vec3 b=abs(n);b*=b;b/=b.x+b.y+b.z;float st=w.y+texture2D(tD,w.xz/310.).x*16.;
        vec4 a=texture2D(tR,vec2(w.z*.7+w.x*.25,st*1.5)/64.),c=texture2D(tR,vec2(w.x*.7-w.z*.25,st*1.5)/64.);vec4 t=mix(a,c,b.z/(b.x+b.z+1e-4));
        float fd=1.-smoothstep(60.,420.,dist);vec4 f=vec4(0.);if(fd>0.){vec4 a2=texture2D(tR,vec2(w.z,st*1.3)/9.),c2=texture2D(tR,vec2(w.x,st*1.3)/9.);f=mix(a2,c2,b.z/(b.x+b.z+1e-4))*fd;}
        vec4 L=texture2D(tR,vec2(dot(w.xz,vec2(.8,.6))/420.,st/95.));
        float gd=1.-smoothstep(300.,2600.,dist);vec4 g=texture2D(tR,vec2(dot(w.xz,vec2(.6,-.8)),w.y*1.2)/21.)*gd;
        ledge=t.x*.55+f.x*.3+g.x*.35+L.x*.45;
        pn=vec3((t.y+g.y*.8)*.03+f.y*.028,(t.z+g.z*.8)*.034+f.z*.026,(t.y-g.y)*-.03+f.y*.022);
        float v=.46+t.x*.5+f.x*.35+g.x*.35;float warm=smoothstep(.0,.9,texture2D(tD,w.xz/900.+.3).x+L.x*.6);
        vec3 col=mix(vec3(.062,.064,.074),vec3(.262,.250,.243),clamp(v,0.,1.));col=mix(col,col*vec3(1.32,1.03,.80),warm*.6);
        col*=1.-.5*smoothstep(-.25,-.8,t.x+g.x*.5);return col*(.78+.4*smoothstep(-.6,.6,L.x));}
      void main(){
        vec2 p=vW.xz;float dist=length(vW-uCam);vec4 m=macro(p);float e=edgeAB(p);vec4 M=e<1.?texture2D(tM,p/${N * CA}.+.5)*(1.-e):vec4(0.);
        float sl=length(m.xy),steep=smoothstep(.55,1.25,sl);
        vec4 d=texture2D(tD,p/${TD}.),r=texture2D(tR,p/${TR}.),r2=texture2D(tR,p.yx/2300.+.37),d2=texture2D(tD,p.yx/640.+.1);
        vec2 g=m.xy+d.yz*(${(AD / TD).toFixed(6)}*(1.-.86*M.r))+r.yz*(${(AR / TR).toFixed(6)}*steep)+r2.yz*(.013*steep);
        float near=1.-smoothstep(25.,140.,dist),off=1.-M.r;
        // relief de la neige : congeres, vaguelettes de vent, grumeaux
        vec4 f=texture2D(tD,vec2(p.x*.85+p.y*.3,p.y*.5-p.x*.2)/9.),f2=texture2D(tD,p/31.+.4);float mid=1.-smoothstep(150.,900.,dist);
        g+=f.yz*(.0105*(.32+.68*off)*near)+f2.yz*(.0085*(.42+.58*off)*mid)+d2.yz*(.0052*(.45+.55*off));
        float creux=f.x*.55*near+f2.x*.6*mid+d2.x*.35,grain=0.;
        if(dist<26.){vec4 f3=texture2D(tD,p/1.7);float k3=1.-smoothstep(9.,26.,dist);g+=f3.yz*(.0055*(.4+.6*off)*k3);grain=f3.x*k3;}
        // piste : damage et traces des skieurs precedents, dans le repere de la piste
        float sillon=0.;
        if(M.r>.02&&dist<170.){vec2 u=(p+${N * CA / 2}.)/${CA}.-.5,i=floor(u),q=u-i;ivec2 I=ivec2(i);
          vec2 a=texelFetch(tP,I,0).rg,b=texelFetch(tP,I+ivec2(1,0),0).rg,c=texelFetch(tP,I+ivec2(0,1),0).rg,D=texelFetch(tP,I+ivec2(1),0).rg;
          vec2 lo=min(min(a,b),min(c,D)),hi=max(max(a,b),max(c,D));
          if(hi.x-lo.x<14.&&hi.y-lo.y<30.){vec2 P=mix(mix(a,b,q.x),mix(c,D,q.x),q.y);vec2 G=vec2(mix(b.x-a.x,D.x-c.x,q.y),mix(c.x-a.x,D.x-b.x,q.x))/${CA}.;
            float w=max(length(vec2(dFdx(P.x),dFdy(P.x))),1e-4),tr=0.;
            for(int k=0;k<5;k++){float K=float(k),L=6.2832/(27.+K*6.5),A=2.4+1.5*fract(K*.37+.2),h=P.y*L+K*2.4;
              float c0=(K-2.)*8.5+A*sin(h)+3.*sin(P.y*.021+K*1.7),vi=abs(sin(h)),x=P.x-c0,e=abs(x)-.17,lg=.065+.075*vi*vi,z=e/lg;
              float v=exp(-z*z)*(1.-smoothstep(.10,.42,w))*smoothstep(-.9,-.2,texture2D(tD,vec2(P.y/210.,K*.21)).x+.25);
              g+=G*(sign(x)*z*v*(.34+.3*vi));sillon=max(sillon,v);tr=max(tr,smoothstep(.75,.3,abs(x))*(1.-smoothstep(.1,.5,w)));}
            float cord=M.r*(1.-smoothstep(.3,.9,w/.21))*(1.-.85*tr)*smoothstep(-.75,-.25,d2.x+d.x*.5);
            g+=G*cos(P.x*29.9)*.25*cord;creux+=cord*sin(P.x*29.9)*.22;}}
        vec3 n=normalize(vec3(-g.x,1.,-g.y));
        float ledge;vec3 pn;vec3 rk=roche(vW,n,dist,ledge,pn);
        float k=sl+r.x*.34+r2.x*.28+d.x*.1-ledge*.52;float bw=mix(.07,.2,smoothstep(300.,5000.,dist));float rock=smoothstep(1.06-bw,1.06+bw,k)*smoothstep(-.55,-.2,-ledge*.95+(sl-1.0)*.95);
        rock*=1.-M.r;
        // sous-bois et forets lointaines
        float F=M.g;if(e>0.)F=max(F,e*smoothstep(2250.,1950.,vW.y+d2.x*150.)*smoothstep(1.1,.7,sl)*clamp(.6+r2.x*.9,0.,1.));
        float fc=smoothstep(.62,.38,(texture2D(tD,p/47.).x*.5+.5)*.75+(1.-F)*.75)*smoothstep(.03,.25,F);
        float fk=fc*mix(1.,smoothstep(500.,1600.,dist)*.8+.14,M.b);
        float vis=m.w;vec3 L=uSunDir;if(vis>.01&&dist<420.)vis*=ombre(vW,n);
        float nl=dot(n,L);
        vec3 sn=vec3(.90,.925,.955)*(1.+.13*clamp(creux,-1.,1.)+.07*grain)*(1.-.24*sillon);float dif=clamp(nl,0.,1.);dif=mix(dif,smoothstep(-.12,1.,nl)*.95,.12);
        vec3 V=normalize(uCam-vW),Hh=normalize(L+V);float ao=m.z*m.z;
        // a l'ombre, le ciel est plus clair du cote du soleil : le relief de la neige y reste lisible
        vec3 A=ambiant(n);float som=1.-vis;A=mix(A,vec3(dot(A,vec3(.25,.6,.15))),.30*som)*(1.+som*clamp(.62+2.1*dot(n.xz,normalize(L.xz)),-.25,1.7));
        vec3 col=sn*(uSunCol*dif*vis+A*ao);
        // diffusion bleutee dans les creux + lustre rasant
        col+=vec3(.03,.11,.24)*uAmb*(1.-dif)*(.3+.7*vis)*.5;
        col+=uSunCol*vis*pow(max(dot(n,Hh),0.),28.)*.13*(.4+M.r);
        // cristaux
        if(dist<55.){vec2 c=floor(p*46.),cf=fract(p*46.)-.5;float h=hash(c),h2=hash(c+71.3);vec3 q=normalize(vec3(h-.5,.55,h2-.5)+n*.3);float s=pow(max(dot(q,Hh),0.),220.)*step(.72,hash(c+9.1))*smoothstep(.42,.12,length(cf));col+=(uSunCol*vis+uLampI*.02)*s*6.5*(1.-smoothstep(16.,55.,dist))*1.3;}
        if(rock>0.){vec3 rn=normalize(n+pn);float rl=clamp(dot(rn,L),0.,1.);vec3 rc=rk*(uSunCol*rl*vis*1.12+ambiant(rn)*ao*1.15);
          rc+=uSunCol*vis*pow(max(dot(rn,Hh),0.),18.)*.03;col=mix(col,rc,rock);}
        if(fk>0.){float tl=clamp(nl*.7+.25,0.,1.);float sp=texture2D(tD,p/13.).x*.5+.5;vec3 fcx=mix(vec3(.016,.027,.019),vec3(.045,.062,.042),sp);fcx=mix(fcx,sn*.55,smoothstep(.62,.95,sp)*.45);col=mix(col,fcx*(uSunCol*tl*vis+ambiant(n)*ao),fk*.93);}
        col+=mix(sn,rk,rock)*lampe(vW,n);
        gl_FragColor=vec4(brume(col,vW),1.);}` }));
    this.mesh.frustumCulled = false; this.fr = new T.Frustum(); this.pm = new T.Matrix4(); this.box = new T.Box3();
  }
  bornes(L, x, z, s) {
    const key = L * 4194304 + ((x + 16384) / S0) * 2048 + (z + 16384) / S0; let c = this.cache.get(key); if (c) return c;
    let a = 1e9, b = -1e9; const lire = (H, cell, half) => { const st = Math.max(1, Math.floor(s / cell / 12)); const i0 = Math.max(0, Math.floor((x + half) / cell) - 1), i1 = Math.min(N - 1, Math.ceil((x + s + half) / cell) + 1), j0 = Math.max(0, Math.floor((z + half) / cell) - 1), j1 = Math.min(N - 1, Math.ceil((z + s + half) / cell) + 1); for (let j = j0; j <= j1; j += st) for (let i = i0; i <= i1; i += st) { const h = H[j * N + i]; if (h < a) a = h; if (h > b) b = h; } };
    if (Math.min(Math.abs(x), Math.abs(z), Math.abs(x + s), Math.abs(z + s)) < 4000 || L > 6) lire(HA, CA, 4096); if (Math.max(Math.abs(x), Math.abs(z), Math.abs(x + s), Math.abs(z + s)) > 3600) lire(HB, CB, 16384);
    const m = 25 + s * .04; c = [a - m, b + m]; this.cache.set(key, c); return c;
  }
  update(cam) {
    this.uF.value = this.F; this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.fr.setFromProjectionMatrix(this.pm); this.n = 0; this.cx = cam.position.x; this.cz = cam.position.z;
    this.rec(LV, -16384, -16384, S0 * 2 ** LV); this.att.needsUpdate = true; this.att.clearUpdateRanges?.(); this.g.instanceCount = this.n;
  }
  rec(L, x, z, s) {
    const [a, b] = this.bornes(L, x, z, s); this.box.min.set(x, a, z); this.box.max.set(x + s, b, z + s); if (!this.fr.intersectsBox(this.box)) return;
    const dx = Math.max(x - this.cx, 0, this.cx - x - s), dz = Math.max(z - this.cz, 0, this.cz - z - s), h = s / 2;
    if (L > 0 && Math.hypot(dx, dz) < this.F * h) { this.rec(L - 1, x, z, h); this.rec(L - 1, x + h, z, h); this.rec(L - 1, x, z + h, h); this.rec(L - 1, x + h, z + h, h); return; }
    if (this.n < this.max) { this.arr.set([x, z, s, L], this.n * 4); this.n++; }
  }
}

// ---------- ciel ----------
export function creerCiel() {
  const m = new T.Mesh(new T.SphereGeometry(1, 32, 20), mat({ side: T.BackSide, depthWrite: false, depthTest: false, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}',
    fragmentShader: HEAD + LIGHT + `varying vec3 vD;
    void main(){vec3 d=normalize(vD);vec3 c=ciel(d);float m=max(dot(d,uSunDir),0.);
      float y=max(d.y,0.);
      if(uNight>0.){vec3 q=d*170.;vec3 i=floor(q);float h=hash(i.xy+i.z*37.1);vec3 o=fract(q)-.5;float s=step(.986,h)*smoothstep(.32,.0,length(o))*(.4+1.6*fract(h*917.));s*=.75+.25*sin(uTime*2.+h*900.);
        float vl=texture2D(tD,d.xy*.35+.2).x*.5+.5;float bd=exp(-pow(dot(d,normalize(vec3(.75,.35,.5)))*3.2,2.));c+=uNight*(vec3(.85,.92,1.)*s*smoothstep(.02,.25,y)+vec3(.05,.06,.11)*bd*vl*.7);
        // aurore
        vec2 a=d.xz/(y+.22);float w=texture2D(tD,vec2(a.x*.09+uTime*.0035,.3)).x*1.4+a.y*.55+1.6;float r=exp(-w*w*5.)*(.55+.45*texture2D(tD,vec2(a.x*.55+uTime*.012,.7)).x);
        c+=uNight*max(r,0.)*smoothstep(.05,.3,y)*mix(vec3(.05,.75,.42),vec3(.35,.18,.75),smoothstep(.25,.7,y))*.42;}
      vec2 u=d.xz/(y+.16);float n=texture2D(tD,u*.045+vec2(uTime*.0004,0.)).x+texture2D(tD,vec2(u.x*.19+u.y*.05,u.y*.1)+uTime*.0007).x*.55;
      float cl=smoothstep(.12,1.05,n)*smoothstep(.015,.22,y)*.62;c=mix(c,uFog*1.12+uGlow*(pow(m,6.)*.8)+uSunCol*.12,cl*(1.-uNight*.7));
      c+=uSunCol*(1.-uNight)*smoothstep(.99985,.99996,m)*26.*(1.-cl*.8)+vec3(.95,.97,1.)*uNight*smoothstep(.99982,.99988,m)*2.6*(.75+.25*texture2D(tD,d.xy*9.).x);
      if(d.y<.02)c=mix(c,brume(uFog,uCam+d*16000.),smoothstep(.02,-.03,d.y));
      gl_FragColor=vec4(c,1.);}` }));
  m.frustumCulled = false; m.renderOrder = -10; return m;
}

// ---------- ombres proches en deux cascades ----------
export class Ombres {
  constructor(res) {
    this.scene = new T.Scene(); this.scene.matrixWorldAutoUpdate = true; U.uShTx.value.set(1 / res, 1 / res); this.c = [];
    for (let i = 0; i < 2; i++) { const d = new T.DepthTexture(res, res, T.UnsignedIntType); d.format = T.DepthFormat; d.compareFunction = T.LessEqualCompare; d.magFilter = d.minFilter = T.LinearFilter; const rt = new T.WebGLRenderTarget(res, res, { depthTexture: d, format: T.RedFormat, type: T.UnsignedByteType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }); const cam = new T.OrthographicCamera(); this.c.push({ rt, cam, R: i ? 230 : 26, res }); U['tS' + i].value = d; }
    this.b = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
  }
  add(...o) { this.scene.add(...o); }
  render(r, focus, ahead, far) {
    for (let i = 0; i < (far ? 2 : 1); i++) {
      const c = this.c[i], R = c.R, cam = c.cam, p = focus.clone().addScaledVector(ahead, i ? 120 : 6), L = U.uSunDir.value; cam.left = cam.bottom = -R; cam.right = cam.top = R; cam.near = 1; cam.far = i ? 1500 : 500; cam.up.set(0, 1, 0); cam.position.copy(p).addScaledVector(L, cam.far * .5); cam.lookAt(p); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      const v = p.clone().applyMatrix4(cam.matrixWorldInverse), tx = 2 * R / c.res, ox = v.x - Math.round(v.x / tx) * tx; // stabilisation au texel
      const w = new T.Vector3(p.x, p.y, p.z).applyMatrix4(cam.matrixWorldInverse); const o0 = new T.Vector3(0, 0, 0).applyMatrix4(cam.matrixWorldInverse), dx = o0.x - Math.round(o0.x / tx) * tx, dy = o0.y - Math.round(o0.y / tx) * tx; void ox; void w;
      cam.position.add(new T.Vector3(dx, dy, 0).applyQuaternion(cam.quaternion)); cam.updateMatrixWorld();
      U['uS' + i].value.copy(this.b).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      this.scene.traverse(o => { if (o.userData.cascade !== undefined) o.visible = o.userData.on !== false && (o.userData.cascade === 2 || o.userData.cascade === i); });
      r.setRenderTarget(c.rt); r.clear(); r.render(this.scene, cam);
    }
    r.setRenderTarget(null);
  }
}

// ---------- sapins ----------
function textureBranche(seed) {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }), r = rng(seed); x.lineCap = 'round';
  const aig = (px, py, a, len, s, neige) => { const k = Math.floor(len / 2.1); for (let i = 0; i < k; i++) { const t = i / k, qx = px + Math.cos(a) * len * t, qy = py + Math.sin(a) * len * t; for (const sd of [-1, 1]) { const b = a + sd * (.75 + r() * .35), l = s * (1 - t * .45) * (.7 + r() * .5), g = 30 + r() * 38; x.strokeStyle = `rgb(${g * .78 | 0},${g * .98 | 0},${g * .68 | 0})`; x.lineWidth = 1.25; x.beginPath(); x.moveTo(qx, qy); x.lineTo(qx + Math.cos(b) * l, qy + Math.sin(b) * l); x.stroke(); } } if (neige) for (let i = 0; i < k * .7; i++) { const t = r(), qx = px + Math.cos(a) * len * t + (r() - .5) * s * .9, qy = py + Math.sin(a) * len * t + (r() - .5) * s * .9, w = 215 + r() * 40; x.fillStyle = `rgba(${w * .95 | 0},${w * .98 | 0},${w | 0},${.55 + r() * .45})`; x.beginPath(); x.ellipse(qx, qy, 1.5 + r() * 3.4, 1.2 + r() * 2.4, a, 0, 7); x.fill(); } };
  x.strokeStyle = '#2b2018'; x.lineWidth = 4; x.beginPath(); x.moveTo(n / 2, n); x.lineTo(n / 2, 12); x.stroke();
  for (let i = 0; i < 13; i++) { const t = i / 13, y = n - 14 - t * (n - 44), l = (n * .47) * (1 - t * .72) * (.86 + r() * .2); for (const s of [-1, 1]) aig(n / 2, y, -Math.PI / 2 + s * (.98 - t * .3), l, 11, true); }
  aig(n / 2, n - 6, -Math.PI / 2, n - 14, 12, true);
  const d = x.getImageData(0, 0, n, n).data, o = new Uint8Array(d.length); for (let i = 0; i < d.length; i += 4) { const a = d[i + 3]; if (a > 8) { o[i] = d[i]; o[i + 1] = d[i + 1]; o[i + 2] = d[i + 2]; } else { o[i] = 34; o[i + 1] = 52; o[i + 2] = 42; } o[i + 3] = Math.min(255, a * 1.4); }
  const t = new T.DataTexture(o, n, n, T.RGBAFormat); t.flipY = false; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
function geoSapin(seed, fin) {
  const r = rng(seed), P = [], Nn = [], UV = [], C = [], I = []; const etages = fin ? 21 : 14, R0 = .19 + r() * .035;
  const v = (p, n, u, w, c) => { P.push(...p); Nn.push(...n); UV.push(u, w); C.push(c); return P.length / 3 - 1; };
  const sg = 6, b = []; for (let j = 0; j < 2; j++) for (let i = 0; i <= sg; i++) { const a = i / sg * 6.283, R = j ? .002 : .016; b.push(v([Math.cos(a) * R, j * .93, Math.sin(a) * R], [Math.cos(a), 0, Math.sin(a)], -1, 0, .5)); } for (let i = 0; i < sg; i++) I.push(b[i], b[i + sg + 1], b[i + 1], b[i + 1], b[i + sg + 1], b[i + sg + 2]);
  for (let e = 0; e < etages; e++) {
    const t = e / (etages - 1), y = .07 + Math.pow(t, .86) * .895 + (r() - .5) * .012, R = R0 * Math.pow(1 - t, .78) * (.84 + r() * .32) + .03, k = Math.round(lerp(fin ? 9 : 7, 5, t)), a0 = r() * 6.28;
    for (let i = 0; i < k; i++) { const a = a0 + (i + (r() - .5) * .5) / k * 6.283, L = R * (.82 + r() * .36), W = L * .52 + .006, dr = lerp(.62, -.9, t * t) * L + (r() - .3) * .1 * L, ca = Math.cos(a), sa = Math.sin(a), ids = [];
      for (let s = 0; s <= 2; s++) for (let q = -1; q <= 1; q++) { const u = s / 2, d = L * u, dy = -dr * u * u + .012 * Math.sin(u * 3) - Math.abs(q) * W * .3 * (0.4 + .6 * u), px = ca * d - sa * q * W, pz = sa * d + ca * q * W, ny = .75, no = .55 * u + .15; const l = Math.hypot(ca * no - sa * q * .4, ny, sa * no + ca * q * .4); ids.push(v([px, y + dy, pz], [(ca * no - sa * q * .4) / l, ny / l, (sa * no + ca * q * .4) / l], .5 + q * .5, 1 - u, .3 + .7 * u)); }
      for (let s = 0; s < 2; s++) for (let q = 0; q < 2; q++) { const a = ids[s * 3 + q], b = ids[s * 3 + q + 1], c = ids[s * 3 + 3 + q], d = ids[s * 3 + 4 + q]; I.push(a, c, b, b, c, d); } }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setAttribute('aC', new T.Float32BufferAttribute(C, 1)); g.setIndex(I); return g;
}
const ARBRE_V = `attribute float aC;attribute vec4 iP;attribute vec4 iR;varying vec2 vU;varying vec3 vN,vW;varying float vC,vD;`;
export class Foret {
  constructor(r, q) {
    this.near = q.arbresPres; this.R = q.rayonArbres; const tb = this.tb = textureBranche(3); this.geos = [geoSapin(1, q.fin), geoSapin(2, q.fin), geoSapin(8, q.fin)]; this.group = new T.Group(); this.sh = new T.Group();
    this.semer(q.arbres); this.imposteurs(r); this.grille();
    const vs = HEAD + ARBRE_V + `void main(){float a=iR.x,c=cos(a),s=sin(a);vec3 p=position*vec3(iR.y,1.,iR.y)*iP.w,n=normal;p.x+=sin(uTime*1.3+iP.x)*.006*position.y*position.y*iP.w;p=vec3(c*p.x-s*p.z,p.y,s*p.x+c*p.z);n=vec3(c*n.x-s*n.z,n.y,s*n.x+c*n.z);vW=p+iP.xyz;vN=n;vU=uv;vC=aC;vD=iR.z;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
    this.m = mat({ side: T.DoubleSide, vertexShader: vs, uniforms: { tB: { value: tb }, uR: { value: this.R } }, fragmentShader: HEAD + LIGHT + `varying vec2 vU;varying vec3 vN,vW;varying float vC,vD;uniform sampler2D tB;uniform float uR;
      void main(){float dist=length(vW-uCam);if(smoothstep(uR*.82,uR,dist)>hash(gl_FragCoord.xy)*.98+.01)discard;vec3 n=normalize(vN);vec3 a;
        if(vU.x<0.){a=vec3(.055,.04,.03);}else{vec4 t=texture2D(tB,vU);if(t.a<.42)discard;a=pow(t.rgb,vec3(2.2));float s=smoothstep(.25,.6,a.b)*.8;a=mix(a*1.1,vec3(.8,.84,.9),max(s*vD,smoothstep(.62,1.,n.y+texture2D(tD,vW.xz*.4).x*.35)*.3*vD));}
        vec4 m=macro(vW.xz);float v=m.w*ombre(vW,n*4.);float nl=dot(n,uSunDir);vec3 V=normalize(vW-uCam);float tr=pow(max(dot(V,uSunDir),0.),4.)*.5;
        vec3 c=a*vC*(uSunCol*v*(clamp(nl*.75+.25,0.,1.)+tr)+ambiant(n)*mix(.5,1.,m.z))+a*lampe(vW,n);gl_FragColor=vec4(brume(c,vW),1.);}` });
    const dm = mat({ side: T.DoubleSide, vertexShader: vs, uniforms: { tB: { value: tb } }, fragmentShader: HEAD + `varying vec2 vU;varying vec3 vN,vW;varying float vC,vD;uniform sampler2D tB;void main(){if(vU.x>=0.&&texture2D(tB,vU).a<.42)discard;gl_FragColor=vec4(1.);}` });
    this.lots = this.geos.map(g => { const ig = new T.InstancedBufferGeometry(); ig.index = g.index; for (const k in g.attributes) ig.setAttribute(k, g.attributes[k]); const p = new T.InstancedBufferAttribute(new Float32Array(this.near * 4), 4), R = new T.InstancedBufferAttribute(new Float32Array(this.near * 4), 4); p.setUsage(T.DynamicDrawUsage); R.setUsage(T.DynamicDrawUsage); ig.setAttribute('iP', p); ig.setAttribute('iR', R); ig.instanceCount = 0; const me = new T.Mesh(ig, this.m), is = new T.InstancedBufferGeometry(); is.index = g.index; for (const k in ig.attributes) is.setAttribute(k, ig.attributes[k]); is.instanceCount = 0; const sh = new T.Mesh(is, dm); me.frustumCulled = sh.frustumCulled = false; sh.userData.cascade = 0; this.group.add(me); this.sh.add(sh); return { ig, is, p, R }; });
  }
  semer(max) {
    const r = rng(77), L = [], st = 8.6; let route = []; for (const k in paths) route = route.concat(paths[k]);
    const reper = route.filter((_, i) => i % 6 === 0);
    for (let z = -3700; z < 1500; z += st) for (let x = -2900; x < 2700; x += st) {
      const px = x + (r() - .5) * st * 1.1, pz = z + (r() - .5) * st * 1.1, u = r(), h = r(); const f = champ(forest, px, pz) / 255; if (f < .1 || u > f * .95) continue;
      const d = champ(pdist, px, pz); let loin = d < 140 ? 0 : 1e9; if (loin) for (const q of reper) { const e = (q[0] - px) ** 2 + (q[1] - pz) ** 2; if (e < loin) loin = e; } if (r() < (Math.sqrt(loin) - 520) / 420) continue;
      if (Math.abs(px) < 75 && pz < -2450) continue; L.push([px, pz, h, d, r()]);
    }
    if (L.length > max) { L.forEach(a => a[5] = a[3] < 200 ? a[4] * .3 : a[4] + .2); L.sort((a, b) => a[5] - b[5]); L.length = max; }
    this.n = L.length; this.P = new Float32Array(this.n * 4); this.Q = new Float32Array(this.n * 4);
    L.forEach(([x, z, h, , w], i) => { const y = altitude(x, z), s = lerp(7, 19, Math.pow(h, 1.4)) * lerp(1, .55, ss(1950, 2350, y)); this.P.set([x, y - .35, z, s], i * 4); this.Q.set([w * 6.28, lerp(.85, 1.2, (h * 7.3) % 1), lerp(.6, 1, (w * 9.1) % 1), i % 3], i * 4); const c = (Math.floor((z + 4096) / CA) * N + Math.floor((x + 4096) / CA)) * 4; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) mask[c + a * 4 + b * N * 4 + 2] = 255; });
    U.tM.value.needsUpdate = true;
  }
  imposteurs(r) {
    const W = 256, Hh = 512, sc = new T.Scene(), cam = new T.OrthographicCamera(-.25, .25, 1, 0, -2, 2), rts = [];
    const m = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { tB: { value: this.tb }, uM: { value: 0 } }, vertexShader: 'attribute float aC;varying vec2 vU;varying vec3 vN;varying float vC;void main(){vU=uv;vN=normal;vC=aC;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: `precision highp float;varying vec2 vU;varying vec3 vN;varying float vC;uniform sampler2D tB;uniform float uM;void main(){vec3 a,n=normalize(vN);if(vU.x<0.)a=vec3(.055,.04,.03);else{vec4 t=texture2D(tB,vU);if(t.a<.4)discard;a=pow(t.rgb,vec3(2.2));a=mix(a*1.1,vec3(.8,.84,.9),max(smoothstep(.25,.6,a.b)*.75,smoothstep(.62,1.,n.y)*.25));}if(uM<.5)gl_FragColor=vec4(sqrt(a*vC),1.);else gl_FragColor=vec4(n*.5+.5,1.);}` });
    const cc = new T.Color(); r.getClearColor(cc); const ca = r.getClearAlpha();
    for (let k = 0; k < 2; k++) { const rt = new T.WebGLRenderTarget(W * 3, Hh, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, samples: 4 }); r.setRenderTarget(rt); r.setClearColor(k ? 0x80ff80 : 0x2c3a34, 0); r.clear(); m.uniforms.uM.value = k; for (let i = 0; i < 3; i++) { const me = new T.Mesh(this.geos[i], m); me.frustumCulled = false; sc.add(me); rt.viewport.set(i * W, 0, W, Hh); rt.scissor.set(i * W, 0, W, Hh); rt.scissorTest = true; r.setRenderTarget(rt); r.autoClear = false; r.render(sc, cam); r.autoClear = true; sc.remove(me); } rts.push(rt); }
    r.setRenderTarget(null); r.setClearColor(cc, ca);
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.25, 0, 0, .25, 0, 0, .25, 1, 0, -.25, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iP', new T.InstancedBufferAttribute(this.P, 4)); g.setAttribute('iR', new T.InstancedBufferAttribute(this.Q, 4)); g.instanceCount = this.n;
    const un = { tC: { value: rts[0].texture }, tN: { value: rts[1].texture }, uR: { value: this.R } };
    const vs = (sh) => HEAD + `attribute vec4 iP,iR;uniform float uR;varying vec2 vU;varying vec3 vW,vX,vZ;varying float vF;void main(){vec3 v=${sh ? 'uSunDir' : 'uCam-iP.xyz'};float d=distance(uCam,iP.xyz);vec3 z=normalize(vec3(v.x,0.,v.z)),x=vec3(z.z,0.,-z.x);float f=fract(iR.x*3.1)>.5?1.:-1.;
      vW=iP.xyz+(x*position.x*iR.y+vec3(0.,position.y,0.))*iP.w;vX=x*f;vZ=z;vU=vec2((position.x*f*2.+.5+iR.w)/3.,position.y);vF=d;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);${sh ? 'if(d>330.||d<uR*.5)' : 'if(d<uR*.8)'}gl_Position=vec4(2.,2.,2.,1.);}`;
    const me = new T.Mesh(g, mat({ uniforms: un, side: T.DoubleSide, vertexShader: vs(0), fragmentShader: HEAD + LIGHT + `varying vec2 vU;varying vec3 vW,vX,vZ;varying float vF;uniform sampler2D tC,tN;uniform float uR;
      void main(){vec4 t=texture2D(tC,vU);if(t.a<mix(.42,.22,smoothstep(200.,900.,vF)))discard;if(smoothstep(uR*.82,uR,vF)<hash(gl_FragCoord.xy)*.98+.01)discard;vec3 q=texture2D(tN,vU).xyz*2.-1.;vec3 n=normalize(vX*q.x+vec3(0.,1.,0.)*q.y+vZ*(abs(q.z)*.6+.25));
        vec3 a=t.rgb/max(t.a,.3);a*=a;vec4 m=macro(vW.xz);float v=m.w;if(vF<420.)v*=mix(ombre(vW+vZ*2.,n*6.),1.,.25);vec3 V=normalize(vW-uCam);float tr=pow(max(dot(V,uSunDir),0.),4.)*.4;
        vec3 c=a*(uSunCol*v*(clamp(dot(n,uSunDir)*.75+.25,0.,1.)+tr)+ambiant(n)*mix(.5,1.,m.z))+a*lampe(vW,n);gl_FragColor=vec4(brume(c,vW),1.);}` }));
    const sh = new T.Mesh(g, mat({ uniforms: un, side: T.DoubleSide, vertexShader: vs(1), fragmentShader: HEAD + `varying vec2 vU;uniform sampler2D tC;void main(){if(texture2D(tC,vU).a<.42)discard;gl_FragColor=vec4(1.);}` })); sh.userData.cascade = 1; const g2 = g.clone(); void g2;
    me.frustumCulled = sh.frustumCulled = false; this.group.add(me); this.sh.add(sh); this.shFar = sh;
  }
  grille() { this.G = new Map(); for (let i = 0; i < this.n; i++) { const k = Math.floor(this.P[i * 4] / 32) * 4096 + Math.floor(this.P[i * 4 + 2] / 32); let a = this.G.get(k); if (!a) this.G.set(k, a = []); a.push(i); } }
  autour(x, z, R, f) { const a = Math.floor((x - R) / 32), b = Math.floor((x + R) / 32), c = Math.floor((z - R) / 32), d = Math.floor((z + R) / 32); for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) { const l = this.G.get(i * 4096 + j); if (l) for (const q of l) f(q); } }
  update(cam, dir) { // dir : direction du regard, pour ne garder que les arbres visibles
    if (this.lx !== undefined && Math.hypot(cam.x - this.lx, cam.z - this.lz) < 6 && dir.x * this.dx + dir.z * this.dz > .985) return; this.lx = cam.x; this.lz = cam.z; this.dx = dir.x; this.dz = dir.z; const n = [0, 0, 0], ns = [0, 0, 0], L = []; const R = this.R + 8;
    this.autour(cam.x, cam.z, R, i => { const d = Math.hypot(this.P[i * 4] - cam.x, this.P[i * 4 + 2] - cam.z); if (d < R && (d < 24 || (this.P[i * 4] - cam.x) * dir.x + (this.P[i * 4 + 2] - cam.z) * dir.z > d * .25)) L.push([d, i]); }); L.sort((a, b) => a[0] - b[0]);
    for (const [d, i] of L) { const k = this.Q[i * 4 + 3]; if (n[k] >= this.near) continue; const l = this.lots[k]; l.p.array.set(this.P.subarray(i * 4, i * 4 + 4), n[k] * 4); l.R.array.set(this.Q.subarray(i * 4, i * 4 + 4), n[k] * 4); n[k]++; if (d < 48) ns[k] = n[k]; }
    this.lots.forEach((l, k) => { l.ig.instanceCount = n[k]; l.is.instanceCount = ns[k]; l.p.needsUpdate = l.R.needsUpdate = true; });
  }
}

// ---------- rochers ----------
export const ROCHE_F = HEAD + LIGHT + `varying vec3 vN,vW,vL;
 void main(){vec3 n=normalize(vN);vec3 b=abs(n);b/=b.x+b.y+b.z;vec4 t=texture2D(tR,vL.zy/3.)*b.x+texture2D(tR,vL.xz/3.)*b.y+texture2D(tR,vL.xy/3.)*b.z;vec4 f=texture2D(tR,(vL.xy+vL.z*.7)/.9);
  vec3 q=normalize(n+vec3(t.y,t.z,-t.y)*.02+vec3(f.y,f.z,-f.z)*.008);vec3 a=mix(vec3(.1,.098,.105),vec3(.3,.26,.225),clamp(.5+t.x*.6+f.x*.35,0.,1.));float s=smoothstep(.5,.72,n.y+t.x*.22+f.x*.1);a=mix(a,vec3(.88,.91,.94),s);q=normalize(mix(q,vec3(0.,1.,0.),s*.35));
  vec4 m=macro(vW.xz);float v=m.w*ombre(vW,n);vec3 V=normalize(uCam-vW);vec3 c=a*(uSunCol*v*clamp(dot(q,uSunDir),0.,1.)+ambiant(q)*(.55+.45*m.z))+uSunCol*v*pow(max(dot(q,normalize(uSunDir+V)),0.),20.)*.04*(1.-s)+a*lampe(vW,q);gl_FragColor=vec4(brume(c,vW),1.);}`;
export class Rochers {
  constructor(nb) {
    this.group = new T.Group(); this.sh = new T.Group(); this.L = []; const r = rng(4242), v = new T.Vector3(); const geos = [];
    for (let k = 0; k < 4; k++) { const g = new T.IcosahedronGeometry(1, 3), p = g.attributes.position, pl = []; for (let i = 0; i < 13; i++) pl.push([new T.Vector3(r() - .5, (r() - .5) * .8, r() - .5).normalize(), .58 + r() * .3]); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); for (const [n, d] of pl) { const e = v.dot(n) - d; if (e > 0) v.addScaledVector(n, -e); } v.multiplyScalar(1 + .035 * Math.sin(v.x * 9 + k) * Math.sin(v.z * 8) + .02 * Math.sin(v.y * 21)); v.y *= .82; p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); geos.push(g); }
    const lots = [[], [], [], []], P = []; for (const k in paths) P.push(paths[k]); let essais = 0;
    while (this.L.length < nb && essais++ < nb * 60) { const pa = P[Math.floor(r() * P.length)], q = pa[Math.floor(r() * (pa.length - 6)) + 2], a = r() * 6.28, d = 48 + Math.pow(r(), 1.3) * 210, x = q[0] + Math.cos(a) * d, z = q[1] + Math.sin(a) * d; if (z < -2350 || z > 2640) continue; const D = champ(pdist, x, z); if (D < 50) continue; const e = 4, gx = (altitude(x + e, z) - altitude(x - e, z)) / 8, gz = (altitude(x, z + e) - altitude(x, z - e)) / 8; if (Math.hypot(gx, gz) > 1.2) continue;
      const n = r() < .3 ? 3 : 1; for (let i = 0; i < n; i++) { const X = x + (r() - .5) * 7 * (i ? 1 : 0), Z = z + (r() - .5) * 7 * (i ? 1 : 0), s = lerp(.5, 4.2, Math.pow(r(), 2.6)), y = altitude(X, Z) - s * .22; const o = { x: X, y, z: Z, r: s * .82, h: s * .7 }; this.L.push(o); const m = new T.Matrix4().compose(new T.Vector3(X, y, Z), new T.Quaternion().setFromEuler(new T.Euler((r() - .5) * .5, r() * 6.28, (r() - .5) * .5)), new T.Vector3(s * (.8 + r() * .5), s * (.7 + r() * .55), s * (.8 + r() * .5))); lots[Math.floor(r() * 4)].push(m); } }
    const vs = `varying vec3 vN,vW,vL;void main(){mat4 M=modelMatrix*instanceMatrix;vec4 w=M*vec4(position,1.);vW=w.xyz;float s=length(M[0].xyz);vL=position*s;vN=normalize(mat3(M)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;
    const mt = mat({ vertexShader: vs, fragmentShader: ROCHE_F }), dm = mat({ vertexShader: vs, fragmentShader: 'void main(){gl_FragColor=vec4(1.);}' });
    lots.forEach((l, k) => { // decoupage par bandes pour l'elimination hors champ
      const bandes = {}; for (const m of l) (bandes[Math.floor(m.elements[14] / 500)] ||= []).push(m); for (const b in bandes) { const a = new T.InstancedMesh(geos[k], mt, bandes[b].length), s = new T.InstancedMesh(geos[k], dm, bandes[b].length); bandes[b].forEach((m, i) => { a.setMatrixAt(i, m); s.setMatrixAt(i, m); }); a.computeBoundingSphere(); s.computeBoundingSphere(); s.userData.cascade = 2; this.group.add(a); this.sh.add(s); } });
    this.G = new Map(); this.L.forEach((o, i) => { const k = Math.floor(o.x / 32) * 4096 + Math.floor(o.z / 32); (this.G.get(k) || this.G.set(k, []).get(k)).push(i); });
  }
  autour(x, z, f) { const a = Math.floor(x / 32), b = Math.floor(z / 32); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) { const l = this.G.get(i * 4096 + j); if (l) for (const q of l) f(this.L[q]); } }
}
