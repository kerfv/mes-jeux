/* ───────── 20 · LUMIÈRE : soleil, ciel, brouillard, ombres, reflets (partagés par tous les matériaux) ───────── */
const val = v => ({ value: v });
const U = {
  uCam: val(new V3()), uT: val(0), uSun: val(new V3(0, 1, 0)), uSunCol: val(new V3()), uSH: val(Array.from({ length: 9 }, () => new V3())), uEnv: val(null), uEnvM: val(6),
  uShN: val(null), uShM: val(new M4()), uShR: val(1 / 2048), uSunMap: val(null), uBruit: val(null),
  uFogC: val(new V3()), uFogS: val(new V3()), uFogP: val(new V4()), uFogD: val(0),
  uZen: val(new V3()), uHor: val(new V3()), uGlow: val(new V3()), uSkyP: val(new V4()), uCl: val(new V4()), uClC: val(new V3()), uClD: val(new V3()), uCiel: val(null),
  uVent: val(new V4(1, 0, 1, 1)), uH: val(null), uHF: val(null), uMN: val(null), uNF: val(null), uMask: val(null), uTrk: val(null), uTrkP: val(new V4(0, 0, 80, 0)),
  uVeh: val(new V4()), uVehD: val(new V4()), uPluie: val(0), uPhA: val(new V4()), uPhB: val(new V3(0, 0, 1)),
};
const GLSL_LUM = /* glsl */`
#ifndef N_OMBRE
#define N_OMBRE 1
#define R_OMBRE 1.
#endif
#define PI 3.14159265
#define MONDE ${MONDE}.
uniform vec3 uCam,uSun,uSunCol,uSH[9],uFogC,uFogS,uZen,uHor,uGlow,uClC,uClD;uniform float uT,uEnvM,uShR,uFogD,uPluie;uniform samplerCube uEnv;uniform sampler2DShadow uShN;uniform mat4 uShM;uniform sampler2D uSunMap,uBruit,uCiel;uniform vec4 uFogP,uSkyP,uCl,uVent,uPhA;uniform vec3 uPhB;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float carre(float x){return x*x;}
vec3 brumeCol(vec3 d){float s=max(dot(d,uSun),0.);return mix(uFogC,uFogS,.75*pow(s,uFogP.w)+.25*pow(s,uFogP.w*6.));}
vec3 brume(vec3 c,vec3 P){vec3 v=P-uCam;float L=length(v);vec3 d=v/max(L,1e-3);float b=uFogP.y,a=uFogP.x*exp(-b*(uCam.y-uFogP.z)),t=d.y*b,m=max(L-uFogD,0.),k=t*m;
 float od=a*m*(abs(k)>1e-3?(1.-exp(-k))/k:1.);return mix(brumeCol(d),c,exp(-min(od,40.)));}
vec3 irr(vec3 n){return max(uSH[0]*.282095+uSH[1]*.488603*n.y+uSH[2]*.488603*n.z+uSH[3]*.488603*n.x+uSH[4]*1.092548*n.x*n.y+uSH[5]*1.092548*n.y*n.z+uSH[6]*.315392*(3.*n.z*n.z-1.)+uSH[7]*1.092548*n.x*n.z+uSH[8]*.546274*(n.x*n.x-n.y*n.y),vec3(0.));}
vec3 cartes(vec3 P){vec2 w=P.xz/MONDE+.5;vec3 s=texture(uSunMap,w).rgb;vec2 a=abs(P.xz);return mix(s,vec3(1.),step(${MONDE / 2 - 2}.,max(a.x,a.y)));}
// ombre proche filtrée + carte d'ensoleillement précalculée au loin. haut = 0 au sol, 1 à la cime
float ombre(vec3 P,vec3 N,float haut,vec3 sm){
 float loin=mix(sm.r,sm.g,haut);vec3 c=(uShM*vec4(P+N*.05,1.)).xyz;float e=max(abs(c.x-.5),abs(c.y-.5))*2.;if(e>=1.||c.z>=1.||c.z<=0.)return loin;
 float s=0.,a=ign(gl_FragCoord.xy)*6.2831853;c.z-=.00025;
 for(int i=0;i<N_OMBRE;i++){float r=sqrt((float(i)+.5)/float(N_OMBRE))*R_OMBRE*uShR,t=float(i)*2.3999632+a;s+=texture(uShN,vec3(c.xy+vec2(cos(t),sin(t))*r,c.z));}
 return mix(s/float(N_OMBRE)*sm.g,loin,smoothstep(.82,1.,e));}
vec3 envBRDF(vec3 f0,float r,float nv){vec4 k=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a=min(k.x*k.x,exp2(-9.28*nv))*k.x+k.y;vec2 ab=vec2(-1.04,1.04)*a+k.zw;return f0*ab.x+ab.y;}
vec3 reflet(vec3 R,float r){return textureLod(uEnv,R,sqrt(r)*uEnvM).rgb;}
vec3 ggx(vec3 N,vec3 V,vec3 L,vec3 f0,float r){vec3 H=normalize(V+L);float a=max(r*r,.0025),a2=a*a,nh=max(dot(N,H),0.),nl=max(dot(N,L),0.),nv=max(dot(N,V),1e-3),vh=max(dot(V,H),0.);
 float D=a2/(PI*carre(nh*nh*(a2-1.)+1.)),G=.5/max(mix(2.*nl*nv,nl+nv,a),1e-4);return min(D*G,40.)*(f0+(1.-f0)*pow(1.-vh,5.))*nl;}
vec3 phares(vec3 P,vec3 N){if(uPhA.w<=0.)return vec3(0.);vec3 d=P-uPhA.xyz;float L=length(d);d/=L;return vec3(1.,.93,.80)*uPhA.w*smoothstep(.78,.98,dot(d,uPhB))*max(dot(N,-d),0.)/(1.+L*L*.012)*smoothstep(.3,1.5,L);}
// éclairage physique complet d'une surface
vec3 eclaire(vec3 P,vec3 N,vec3 V,vec3 alb,float rug,float met,float ao,float aoS,float sun,float vernis){
 vec3 f0=mix(vec3(.04),alb,met),dif=alb*(1.-met);float nl=max(dot(N,uSun),0.),nv=max(dot(N,V),1e-3);
 vec3 c=uSunCol*sun*(dif/PI*nl+ggx(N,V,uSun,f0,rug))+dif/PI*phares(P,N);
 vec3 R=reflect(-V,N);float so=clamp(pow(nv+aoS,exp2(-16.*rug-1.))-1.+aoS,0.,1.);
 vec3 amb=irr(N)/PI*ao;c+=dif*amb+envBRDF(f0,rug,nv)*reflet(mix(R,N,rug*rug*.5),rug)*so;
 if(vernis>0.){float f=(.04+.96*pow(1.-nv,5.))*vernis;c*=1.-f;c+=f*reflet(R,.06)*mix(.4,1.,so)+ggx(N,V,uSun,vec3(.04),.12)*uSunCol*sun*vernis;}
 return c;}
vec4 bruitT(vec2 p){return texture(uBruit,p);}
`;
const GLSL_CIEL = GLSL_BRUIT + /* glsl */`
float fbm(vec2 p,int o){float a=.5,s=0.;for(int i=0;i<o;i++){s+=a*pn(p,256,i);p=mat2(1.62,1.18,-1.18,1.62)*p+3.7;a*=.5;}return s;}
// ciel : dégradé, halo du soleil, deux couches de nuages éclairés. uCl = échelle, couverture, netteté, étirement
vec3 ciel(vec3 d,int o){float h=max(d.y,0.);vec3 c=mix(uHor,uZen,1.-exp(-h*uSkyP.x));float s=max(dot(d,uSun),0.);
 c+=uGlow*(.16*pow(s,5.)+.35*pow(s,28.)+.9*pow(s,220.));
 if(h>.004){vec2 p=d.xz/(h+.16)*uCl.x;p.x*=uCl.w;vec2 q=p+.6*vec2(fbm(p*.7+9.,3),fbm(p*.7+31.,3));float n=fbm(q,o)+.18*fbm(q*3.1,max(o-3,1));
  float k=smoothstep(.55-uCl.y,.55-uCl.y+uCl.z,n+.45);vec2 l=normalize(uSun.xz+1e-4)*.22;float n2=fbm(q+l,max(o-2,1));float ec=clamp(.55+1.5*(n-n2),0.,1.);
  vec3 cc=mix(uClD,uClC,ec)+uGlow*pow(s,9.)*.5*(1.-.7*k);c=mix(c,cc,k*smoothstep(.004,.14,h)*.96);}
 return mix(brumeCol(vec3(d.x,0.,d.z)/max(length(d.xz),1e-3)),c,smoothstep(-.005,uSkyP.y,d.y));}
`;
let Q = null;                                                // réglages de qualité courants (voir 90-jeu.js)
const defs = () => ({ N_OMBRE: Q.ombreN, R_OMBRE: Q.ombreR.toFixed(2), QUAL: Q.niveau });
/** Matériau maison : ShaderMaterial avec l'éclairage commun déjà branché. */
function materiau(vs, fs, u = {}, o = {}) {
  const { defines, ...reste } = o;
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...U, ...u }, defines: { ...defs(), ...defines }, vertexShader: vs, fragmentShader: GLSL_LUM + '\nlayout(location=0) out vec4 o;\n' + fs, ...reste });
}

class Ciel {
  constructor() {
    this.rtC = new THREE.WebGLCubeRenderTarget(128, { type: HF, format: THREE.RGBAFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', triPlein.attributes.position);
    this.mat = materiau(`uniform mat4 uInv;out vec3 vD;void main(){vec4 a=uInv*vec4(position.xy,1.,1.);vD=a.xyz/a.w-cameraPosition;gl_Position=vec4(position.xy,1.,1.);}`,
      `in vec3 vD;void main(){vec3 d=normalize(vD);vec2 e=vec2(atan(d.z,d.x)/(2.*PI)+.5,sqrt(clamp(d.y,0.,1.)));vec2 g1=fwidth(e);if(g1.x>.5)g1.x=0.;vec3 c=textureLod(uCiel,e,0.).rgb;if(d.y<0.)c=brumeCol(normalize(vec3(d.x,0.,d.z)));
       float s=dot(d,uSun);c+=uSunCol*uSkyP.z*6.*smoothstep(.99985,.99995,s);o=vec4(c,1.);}`, { uInv: val(new M4()) }, { depthTest: true, depthWrite: false, depthFunc: THREE.LessEqualDepth });
    this.maille = new THREE.Mesh(g, this.mat); this.maille.frustumCulled = false; this.maille.renderOrder = 50;
    this.maille.onBeforeRender = (r, s, cam) => { this.mat.uniforms.uInv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); this.mat.uniformsNeedUpdate = true; };
    this.uC = { uF: val(0), uSol: val(new V3()), uBois: val(0) };
  }
  /** Prépare le ciel, l'éclairage ambiant et les reflets pour une ambiance donnée. */
  preparer(a) {
    const az = a.soleil.azimut * Math.PI / 180, el = a.soleil.hauteur * Math.PI / 180;
    U.uSun.value.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
    const c = (u, hex, f = 1) => { const k = lin(hex); u.value.set(k.r * f, k.g * f, k.b * f); };
    c(U.uSunCol, a.soleil.couleur, a.soleil.force); c(U.uZen, a.ciel.zenith, a.ciel.force); c(U.uHor, a.ciel.horizon, a.ciel.force); c(U.uGlow, a.ciel.halo, a.ciel.haloForce);
    U.uSkyP.value.set(a.ciel.pente, a.ciel.bas, a.ciel.disque ?? 1, 0); U.uCl.value.set(...a.nuages.p); c(U.uClC, a.nuages.clair, a.nuages.force); c(U.uClD, a.nuages.sombre, a.nuages.force);
    c(U.uFogC, a.brume.couleur, a.brume.force); c(U.uFogS, a.brume.soleil, a.brume.forceSoleil); U.uFogP.value.set(a.brume.densite, a.brume.pente, a.brume.base ?? 0, a.brume.expo ?? 6); U.uFogD.value = a.brume.debut ?? 0; U.uPluie.value = a.pluie ?? 0;
    U.uEnv.value = null; U.uCiel.value = null;
    const w = Q.niveau > 1 ? 4096 : 2048, frag = GLSL_LUM + GLSL_CIEL;
    if (this.rt) this.rt.dispose(); this.rt = cible(w, w / 4, { wrapS: THREE.RepeatWrapping });
    const p = new Passe(frag + (a.ciel.extra || 'vec3 extra(vec3 c,vec3 d){return c;}') + 'void main(){float a=(v.x-.5)*2.*PI,y=v.y*v.y;float r=sqrt(max(0.,1.-y*y));vec3 d=vec3(cos(a)*r,y,sin(a)*r);o=vec4(extra(ciel(d,7),d),1.);}', { ...U }); p.rendre(this.rt); p.mat.dispose();
    U.uCiel.value = this.rt.texture;
    // cube d'environnement : ciel + sol + lisière sombre, pour l'ambiance et les reflets
    c(this.uC.uSol, a.sol, 1); this.uC.uBois.value = a.lisiere ?? 0;
    const q = new Passe(frag + `uniform float uF,uBois;uniform vec3 uSol;void main(){vec2 t=v*2.-1.;int f=int(uF);vec3 d=f==0?vec3(1,-t.y,-t.x):f==1?vec3(-1,-t.y,t.x):f==2?vec3(t.x,1,t.y):f==3?vec3(t.x,-1,-t.y):f==4?vec3(t.x,-t.y,1):vec3(-t.x,-t.y,-1);d=normalize(d);
      vec3 c=min(ciel(vec3(d.x,max(d.y,0.),d.z),5),vec3(12.));vec3 sol=uSol*(uSunCol*max(uSun.y,0.)*.55/PI+mix(uHor,uZen,.5));float z=atan(d.z,d.x);
      float bois=uBois*(.55+.45*pn(vec2(z*9.+40.,1.),256,3)+.35*pn(vec2(z*31.+90.,3.),256,4));vec3 cb=mix(uFogC*.55,vec3(.05,.06,.035),.55);c=mix(cb,c,smoothstep(bois-.05,bois+.05,d.y+.0001));
      c=mix(sol,c,smoothstep(-.06,.02,d.y));o=vec4(c,1.);}`, { ...U, ...this.uC });
    for (let f = 0; f < 6; f++) { this.uC.uF.value = f; maillePlein.material = q.mat; this.rtC.texture.generateMipmaps = f === 5; moteur.setRenderTarget(this.rtC, f); moteur.render(scenePlein, camPlein); }
    U.uEnv.value = this.rtC.texture; U.uEnvM.value = Math.log2(this.rtC.width) - .5;
    // harmoniques sphériques : lumière ambiante venant de chaque direction
    const S = 16, r = cible(S, S), sh = U.uSH.value.map(() => new V3()); let poids = 0; const px = FLOTTANT ? new Uint16Array(S * S * 4) : new Uint8Array(S * S * 4);
    for (let f = 0; f < 6; f++) {
      this.uC.uF.value = f; q.rendre(r); moteur.readRenderTargetPixels(r, 0, 0, S, S, px);
      for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
        const x = (i + .5) / S * 2 - 1, y = (j + .5) / S * 2 - 1, k = (j * S + i) * 4, w1 = 1 / Math.pow(1 + x * x + y * y, 1.5);
        const d = [[1, -y, -x], [-1, -y, x], [x, 1, y], [x, -1, -y], [x, -y, 1], [-x, -y, -1]][f], l = Math.hypot(...d), [a1, b1, c1] = d.map(t => t / l);
        const lu = i => FLOTTANT ? THREE.DataUtils.fromHalfFloat(px[k + i]) : px[k + i] / 255;
        const b = [.282095, .488603 * b1, .488603 * c1, .488603 * a1, 1.092548 * a1 * b1, 1.092548 * b1 * c1, .315392 * (3 * c1 * c1 - 1), 1.092548 * a1 * c1, .546274 * (a1 * a1 - b1 * b1)];
        for (let m = 0; m < 9; m++) { sh[m].x += lu(0) * b[m] * w1; sh[m].y += lu(1) * b[m] * w1; sh[m].z += lu(2) * b[m] * w1; } poids += w1;
      }
    }
    const A = [Math.PI, 2 * Math.PI / 3, 2 * Math.PI / 3, 2 * Math.PI / 3, ...Array(5).fill(Math.PI / 4)]; sh.forEach((s, m) => s.multiplyScalar(4 * Math.PI / poids * A[m])); U.uSH.value = sh;
    r.dispose(); q.mat.dispose(); moteur.setRenderTarget(null);
  }
}
