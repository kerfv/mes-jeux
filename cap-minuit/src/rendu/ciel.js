// Le ciel : dégradé, étoiles, lune, nuages éclairés par la ville, et pluie.
import * as T from 'three';
import { mat } from './commun.js';
import { hasard } from '../outils.js';
const DOME = /* glsl */`varying vec3 vD;
float nu(vec2 p){return texture2D(uBruit,p).r*.62+texture2D(uBruit,p*3.1+.37).g*.38;}
void main(){
  vec3 d=normalize(vD);vec3 c=ciel(d);float h=d.y;
  float etoiles=1.-smoothstep(.02,.12,uAmbiant.r);
  if(h>.02&&etoiles>0.){vec3 q=d*170.;vec2 g=abs(d.y)>.6?q.xz:vec2(atan(d.z,d.x)*95.,d.y*150.);vec2 i=floor(g);vec3 r=h32(i);float m=smoothstep(.16,.0,length(fract(g)-.2-.6*r.xy))*step(.955,r.z);c+=m*(.25+r.x)*mix(vec3(1.,.8,.6),vec3(.7,.85,1.),r.y)*smoothstep(.04,.4,h)*etoiles*(1.-uCouv*.6)*(.7+.3*sin(uT*2.+r.x*90.));}
  // lune ou soleil
  float a=dot(d,uAstre);vec3 X=normalize(cross(uAstre,vec3(0.,1.,.01))),Y=cross(X,uAstre);vec2 l=vec2(dot(d,X),dot(d,Y))/.0165;float r=length(l);
  float disque=smoothstep(1.03,.97,r)*step(0.,a);float cr=texture2D(uBruit,l*.13+.2).r;c=mix(c,uAstreCol*(etoiles>.5?1.7*(.55+.75*smoothstep(.36,.6,cr)):7.),disque*(1.-uPluie));
  // couche de nuages en altitude
  if(h>.0){
    vec2 p=d.xz/(h+.055)*.042+vec2(uT*.00035,uT*.0002);float n=nu(p),n2=nu(p+uAstre.xz*.012);
    float s=mix(.66,.3,uCouv),dn=smoothstep(s,s+.24,n)*smoothstep(.0,.13,h);
    vec3 cn=mix(uNuageHaut,uNuageBas,exp(-h*4.2)*.8)*(.5+1.1*smoothstep(.75,.3,n));cn+=uAstreCol*max(n-n2,0.)*1.7*(.3+pow(max(a,0.),4.));
    c=mix(c,cn,dn*mix(.72,.96,uCouv));
  }
  // gros cumulus posés sur l'horizon, dorés par en dessous
  if(h>-.02&&h<.34){
    float az=atan(d.z,d.x)/6.28318;vec2 p=vec2(az*4.,h*2.1);float n=nu(p*vec2(1.,1.)+uT*.00012),e=texture2D(uBruit,vec2(az*1.,.13)).g;
    float haut=.03+.26*smoothstep(.34,.62,e);float dn=smoothstep(.0,.2,n-.33-.42*smoothstep(0.,haut,h))*smoothstep(-.012,.02,h);
    float lu=nu(p+vec2(.0,.028));vec3 cn=mix(uNuageBas,uNuageHaut,smoothstep(0.,haut*.85,h))*(.62+1.7*clamp(n-lu+.12,0.,.5));
    cn+=uAstreCol*pow(max(a,0.),5.)*.3*smoothstep(.5,.0,dn);c=mix(c,cn,dn*.88);
  }
  c+=uEclair*vec3(.5,.55,.8)*(.4+nu(d.xz*.4)*1.3);
  gl_FragColor=vec4(c,1.);
}`;
export function creerCiel() {
  const o = new T.Mesh(new T.IcosahedronGeometry(1, 3), mat('varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}', DOME, {}, { side: T.BackSide, depthWrite: false, depthFunc: T.LessEqualDepth }));
  o.frustumCulled = false; o.renderOrder = 1; return o;
}

// Nuages à traverser : des bouffées de brume, dorées dessous, bleues dessus
const PUFF_V = /* glsl */`attribute vec4 iP;attribute vec3 iQ;varying vec2 vU;varying vec3 vP;varying vec2 vQ;varying float vA;
void main(){vec3 c=iP.xyz;c.x=mod(c.x+uT*6.+9000.,18000.)-9000.;vec4 m=viewMatrix*vec4(c,1.);vec2 q=position.xy;float a=iQ.x,s=sin(a),k=cos(a);vU=q;m.xy+=vec2(q.x*k-q.y*s,q.x*s+q.y*k)*iP.w*vec2(1.25,.8);vP=c+vec3(0.,q.y*iP.w*.6,0.);vQ=iQ.yz;float d=-m.z;vA=smoothstep(iP.w*.25,iP.w*1.5,d)*(1.-smoothstep(7000.,9000.,length(c.xz)));gl_Position=projectionMatrix*m;}`;
const PUFF_F = /* glsl */`varying vec2 vU;varying vec3 vP;varying vec2 vQ;varying float vA;uniform float uDense;
void main(){float r=length(vU);if(r>1.||vA<.01)discard;float n=texture2D(uBruit,vU*.16+vQ).r*.65+texture2D(uBruit,vU*.5+vQ.yx).g*.35;float a=smoothstep(.25,.75,(1.-r)*1.05+(n-.5)*1.5-.12);
  vec3 b=ville(vP.xz,4.)*2.2*uNuit;vec3 c=mix(uNuageBas*.45+b*.55,uNuageHaut*1.25+uAstreCol*.05,smoothstep(-.6,.6,vU.y+(n-.5)));c+=uEclair*vec3(.6,.7,1.);
  a*=vA*uDense;gl_FragColor=vec4(brume(c,vP)*a,a);}`;
export function creerNuages(graine, nb = 46) {
  const r = hasard(graine + 5), P = [], Q = []; for (let i = 0; i < nb; i++) { const x = r.entre(-8500, 8500), z = r.entre(-8500, 8500), y = r.entre(560, 980), n = 5 + Math.floor(r() * 7), L = r.entre(160, 420); for (let j = 0; j < n; j++) { P.push(x + r.entre(-1, 1) * L, y + r.entre(-0.12, 0.2) * L, z + r.entre(-1, 1) * L, r.entre(0.4, 0.8) * L); Q.push(r.entre(-0.5, 0.5), r(), r()); } }
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iP', new T.InstancedBufferAttribute(new Float32Array(P), 4)); g.setAttribute('iQ', new T.InstancedBufferAttribute(new Float32Array(Q), 3)); g.instanceCount = P.length / 4;
  const o = new T.Mesh(g, mat(PUFF_V, PUFF_F, { uDense: { value: 0.42 } }, { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor })); o.frustumCulled = false; o.renderOrder = 8; return o;
}

const PLUIE_V = /* glsl */`uniform vec3 uVit;attribute float aB;varying float vA;void main(){float T=140.;vec3 v=vec3(4.,-62.,0.);vec3 p=position*T+v*uT;p=mod(p-cameraPosition,T)-T*.5;vA=1.-smoothstep(30.,68.,length(p));p+=cameraPosition;p-=(v-uVit)*.012*aB;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);vA*=1.-aB*.8;}`;
export function creerPluie() { const r = hasard(3), P = [], B = []; for (let i = 0; i < 2600; i++) { const p = [r(), r(), r()]; P.push(...p, ...p); B.push(0, 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aB', new T.Float32BufferAttribute(B, 1)); const o = new T.LineSegments(g, mat(PLUIE_V, 'varying float vA;void main(){gl_FragColor=vec4(vec3(.55,.62,.75)*vA*.24,0.);}', { uVit: { value: new T.Vector3() } }, { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor })); o.frustumCulled = false; o.renderOrder = 9; return o; }
