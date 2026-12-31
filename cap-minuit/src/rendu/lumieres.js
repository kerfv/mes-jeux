// Lampadaires, feux clignotants et voitures : des dizaines de milliers de points lumineux.
import * as T from 'three';
import { mat } from './commun.js';
const FRAG = /* glsl */`varying vec3 vC;varying float vG;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float a=exp(-r*5.)*.55+smoothstep(vG,vG*.35,r)*1.6;a*=1.-r*r;gl_FragColor=vec4(vC*a,0.);}`;
const TAILLE_PT = /* glsl */`uniform float uEchelle,uMini;varying vec3 vC;varying float vG;
void pointer(vec3 p,vec3 c,float t){
  vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;float d=max(-m.z,.1),px=t*uEchelle/d,k=clamp(px/uMini,0.,1.);
  float s=clamp(max(px,uMini),1.,90.);gl_PointSize=s;vG=mix(.5,.06,clamp(s/26.,0.,1.));
  vC=c*uNuit*mix(.16,1.,pow(k,1.1))*extinction(d)*mix(1.,.5,smoothstep(20.,90.,s))*smoothstep(3.,14.,d);
}`;
const LAMPES = TAILLE_PT + /* glsl */`attribute vec4 aC;attribute float aPh;
void main(){float k=1.;
  if(aPh>0.){if(aPh<1.)k=.06+.94*pow(max(sin(uT*2.1+aPh*40.),0.),6.);else if(aPh<2.)k=smoothstep(.05,0.,abs(fract(uT*1.7)-(aPh-1.)))*2.;else k=.35+.65*step(.5,fract(uT*.8+aPh*7.));}
  else k=.86+.14*sin(uT*3.+position.x*3.1+position.z*1.7);
  pointer(position,aC.rgb*k,aC.a);}`;
// Voitures : phares blancs quand elles viennent vers nous, feux rouges quand elles s'éloignent
const AUTOS = TAILLE_PT + /* glsl */`attribute vec3 aB;attribute vec4 aM;uniform sampler2D uChemins;uniform float uNb;
vec3 lire(float i){return texelFetch(uChemins,ivec2(int(i),int(position.x+.5)),0).xyz;}
void main(){vec3 p,d;float f=fract(aM.x+uT*aM.y);
  if(aM.z>.5){float s=f*(uNb-1.),i=min(floor(s),uNb-2.);vec3 a=lire(i),b=lire(i+1.);d=normalize(b-a);p=mix(a,b,s-i)+vec3(-d.z,0.,d.x)*position.y+vec3(0.,1.3,0.);d*=sign(aM.y);}
  else{p=mix(position,aB,f);d=normalize(aB-position);}
  float face=dot(d,normalize(cameraPosition-p));vec3 c=mix(vec3(1.,.07,.025)*1.1,vec3(1.,.93,.8)*1.5,smoothstep(-.12,.12,face));
  pointer(p,c*(.35+.65*abs(face)),4.2);}`;
const N = 512;
export function creerLumieres(plan, part = 1) {
  const G = new T.Group(), o = { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendEquation: T.AddEquation, transparent: true, depthWrite: false };
  const n = plan.lampes.length / 8, CASE = 4096, cases = new Map(); for (let i = 0; i < n; i++) { const k = Math.floor(plan.lampes[i * 8] / CASE) + ':' + Math.floor(plan.lampes[i * 8 + 2] / CASE); if (!cases.has(k)) cases.set(k, []); cases.get(k).push(i); }
  const m = mat(LAMPES, FRAG, {}, o);
  for (const l of cases.values()) { const p = new Float32Array(l.length * 3), c = new Float32Array(l.length * 4), h = new Float32Array(l.length); l.forEach((i, j) => { const q = i * 8; p.set(plan.lampes.subarray(q, q + 3), j * 3); c.set(plan.lampes.subarray(q + 3, q + 7), j * 4); h[j] = plan.lampes[q + 7]; }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aC', new T.BufferAttribute(c, 4)); g.setAttribute('aPh', new T.BufferAttribute(h, 1)); const e = new T.Points(g, m); e.renderOrder = 5; e.layers.enable(1); G.add(e); }
  // trajets des grandes routes, rangés dans une texture
  const H = Math.max(1, plan.chemins.length), t = new Float32Array(N * H * 4); plan.chemins.forEach((c, j) => { for (let i = 0; i < N; i++) { const f = (i / (N - 1)) * (c.length - 1), a = Math.min(c.length - 2, Math.floor(f)), u = f - a; for (let q = 0; q < 3; q++) t[(j * N + i) * 4 + q] = c[a][q] * (1 - u) + c[a + 1][q] * u; } });
  const tex = new T.DataTexture(t, N, H, T.RGBAFormat, T.FloatType); tex.magFilter = tex.minFilter = T.NearestFilter; tex.needsUpdate = true;
  const k = Math.floor((plan.autos.length / 9) * part), p = new Float32Array(k * 3), b = new Float32Array(k * 3), v = new Float32Array(k * 4); for (let i = 0; i < k; i++) { const s = (Math.floor(i / part) * 9) | 0; p.set(plan.autos.subarray(s, s + 3), i * 3); b.set(plan.autos.subarray(s + 3, s + 6), i * 3); v.set([plan.autos[s + 6], plan.autos[s + 7], plan.autos[s + 8], 0], i * 4); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aB', new T.BufferAttribute(b, 3)); g.setAttribute('aM', new T.BufferAttribute(v, 4)); const a = new T.Points(g, mat(AUTOS, FRAG, { uChemins: { value: tex }, uNb: { value: N } }, o)); a.frustumCulled = false; a.renderOrder = 5; G.add(a); return G;
}
