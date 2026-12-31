// Monuments, arbres, palmiers, bateaux, enseignes au néon, projecteurs, dirigeable.
import * as T from 'three';
import { mat, U } from './commun.js';
import { Modele } from '../monde/modele.js';
import { hasard, TAU } from '../outils.js';
// Matière simple : couleur + lumière propre, éclairée par la ville au sol
const OBJ_V = /* glsl */`attribute vec4 aCol;varying vec3 vP,vN;varying vec4 vC;
#ifdef INST
attribute vec4 iP;attribute vec3 iR;
#endif
void main(){vec3 p=position,n=normal;vC=aCol;
#ifdef INST
  float c=cos(iR.x),s=sin(iR.x);p*=iP.w;p=vec3(p.x*c-p.z*s,p.y,p.x*s+p.z*c);n=vec3(n.x*c-n.z*s,n.y,n.x*s+n.z*c);
#ifdef VENT
  float h=position.y*.1;p.xz+=vec2(sin(uT*1.3+iP.x*.05),cos(uT*1.1+iP.z*.05))*h*h*.35;
#endif
#ifdef FLOTTE
  p.y+=sin(uT*1.1+iP.x)*.25;vC.rgb=mix(vC.rgb,vC.rgb*vec3(.35,.4,.5),iR.y);
#endif
  p+=iP.xyz;
#else
  vec4 w=modelMatrix*vec4(p,1.);p=w.xyz;n=mat3(modelMatrix)*n;
#endif
  vP=p;vN=n;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const OBJ_F = /* glsl */`varying vec3 vP,vN;varying vec4 vC;
void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 b=ville(vP.xz,2.5);
  vec3 c=vC.rgb*(uAmbiant*(1.2+.5*N.y)+uAstreCol*max(dot(N,uAstre),0.)*.55+b*(1.3-.7*N.y)*exp(-max(vP.y-3.,0.)/60.)*uNuit);
  c+=vC.rgb*vC.a*mix(.5,1.,uNuit);c+=uEclair*vC.rgb;gl_FragColor=vec4(brume(c,vP),1.);}`;
export function geometrie(M) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(M.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(M.nor, 3)); g.setAttribute('aCol', new T.Float32BufferAttribute(M.col, 4)); g.setIndex(M.idx); g.computeBoundingSphere(); return g; }
const matObj = (d = {}) => mat(OBJ_V, OBJ_F, {}, { side: T.DoubleSide, defines: d });

function palmier() { const M = new Modele(), t = [0.2, 0.14, 0.09], f = [0.09, 0.2, 0.06]; M.tour(0, 0, 0, [[0.55, 0], [0.32, 5], [0.28, 10.5]], 5, t, 0.02); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, c = Math.cos(a), s = Math.sin(a), w = 0.8, q = (r, y, k) => [c * r - s * k, 10.4 + y, s * r + c * k]; M.quad(q(0, 0, -0.3), q(2.2, 0.9, -w), q(2.2, 0.9, w), q(0, 0, 0.3), f, 0.05); M.quad(q(2.2, 0.9, -w), q(4.6, -0.7, -0.15), q(4.6, -0.7, 0.15), q(2.2, 0.9, w), f, 0.03); } return M; }
function arbre() { const M = new Modele(); M.tour(0, 0, 0, [[0.4, 0], [0.25, 3]], 4, [0.16, 0.11, 0.08]); M.tour(0, 2.2, 0, [[0.3, 0], [2.6, 1.6], [2.9, 3.4], [1.7, 5.4], [0.05, 6.4]], 7, [0.05, 0.12, 0.045], 0.02); return M; }
function bateau() { const M = new Modele(), b = [0.8, 0.83, 0.88], p = [[-9, -2.4], [3, -2.6], [10, 0], [3, 2.6], [-9, 2.4]]; p.forEach((a, i) => { const c = p[(i + 1) % 5]; M.quad([c[0] * 0.95, -0.5, c[1] * 0.8], [a[0] * 0.95, -0.5, a[1] * 0.8], [a[0], 1.9, a[1]], [c[0], 1.9, c[1]], b, 0.08); }); M.quad([-9, 1.7, 2.4], [3, 1.7, 2.6], [3, 1.7, -2.6], [-9, 1.7, -2.4], [0.5, 0.38, 0.25], 0.3); M.quad([3, 1.8, 2.6], [10, 1.8, 0], [10, 1.8, 0], [3, 1.8, -2.6], b, 0.1); M.boite(-2, 1.8, 0, 8, 1.7, 3.6, [0.7, 0.72, 0.76], 0.1); M.boite(-1.9, 2.2, 0, 8.1, 0.7, 3.7, [1, 0.75, 0.42], 1.6); M.boite(-3, 3.5, 0, 5, 0.3, 3.2, b, 0.15); M.poutre([-3, 3.6, 0], [-3.6, 6.4, 0], 0.12, b, 0.4, 3); M.boite(-9.1, 0.3, 0, 0.3, 0.5, 4, [0.1, 0.8, 1], 2.4); return M; }
function essaim(src, n, M, defs, portee, lire) { // instances rangées par case, cachées quand elles sont loin
  const m = matObj({ INST: 1, ...defs }), base = geometrie(M), G = new T.Group(), CASE = 1024, cases = new Map(); for (let i = 0; i < n; i++) { const v = lire(i), k = Math.floor(v[0] / CASE) + ':' + Math.floor(v[2] / CASE); if (!cases.has(k)) cases.set(k, []); cases.get(k).push(v); }
  for (const [k, l] of cases) { const g = new T.InstancedBufferGeometry(); for (const a of ['position', 'normal', 'aCol']) g.setAttribute(a, base.getAttribute(a)); g.setIndex(base.index); g.setAttribute('iP', new T.InstancedBufferAttribute(new Float32Array(l.flatMap((v) => v.slice(0, 4))), 4)); g.setAttribute('iR', new T.InstancedBufferAttribute(new Float32Array(l.flatMap((v) => [v[4], v[5] || 0, 0])), 3)); g.instanceCount = l.length; const [i, j] = k.split(':'), c = new T.Vector3((+i + 0.5) * CASE, 10, (+j + 0.5) * CASE); g.boundingSphere = new T.Sphere(c, CASE * 0.75); const o = new T.Mesh(g, m); o.userData = { c, portee }; G.add(o); }
  G.userData.loin = (cam) => { for (const o of G.children) o.visible = Math.hypot(o.userData.c.x - cam.x, o.userData.c.z - cam.z) < portee + CASE * 0.7; }; return G;
}

// Enseignes au néon et écrans géants
const ENS_F = /* glsl */`varying vec2 vU;varying vec3 vP;uniform sampler2D tx;uniform vec3 col;uniform float motif,ph;
void main(){vec3 c;if(motif<0.){float a=texture2D(tx,vU).r;float cl=.86+.14*sin(uT*31.+ph)*step(.93,h11(floor(uT*3.)+ph));c=col*a*3.4*cl;if(a<.02)discard;}
  else{vec2 q=vU,g=floor(q*vec2(64.,40.))/vec2(64.,40.);float t=uT;
    if(motif<.5)c=.5+.5*cos(6.28*(g.x*.7+g.y*.4+t*.13+vec3(0.,.33,.67)));
    else if(motif<1.5){float b=step(.5,fract(g.y*6.-t*.6+sin(g.x*6.+t)*.25));c=mix(vec3(.05,.1,.9),vec3(1.,.15,.5),b);}
    else if(motif<2.5){float r=length((g-.5)*vec2(1.,1.4));c=mix(vec3(1.,.5,.1),vec3(.1,.02,.3),smoothstep(.12,.14,abs(fract(r*3.-t*.4)-.5)));c=mix(c,vec3(1.,.85,.4),smoothstep(.13,.12,r));}
    else{float s=step(.55,texture2D(uBruit,vec2(g.x*.35+t*.05,floor(g.y*5.)*.13)).b);c=mix(vec3(.02,.3,.4),vec3(.3,1.,.9),s*step(.3,fract(g.y*5.)));}
    c*=1.5*(.75+.25*step(.25,fract(q.x*64.))*step(.25,fract(q.y*40.)));float bd=step(.02,q.x)*step(q.x,.98)*step(.03,q.y)*step(q.y,.97);c*=bd;}
  gl_FragColor=vec4(brume(c*uNuit,vP),1.);}`;
const POS_V = 'varying vec2 vU;varying vec3 vP;void main(){vU=uv;vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}';
function neon(texte, vertical) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), F = "800 84px 'Barlow Condensed', 'Arial Narrow', sans-serif"; g.font = F; const l = [...texte];
  if (vertical) { c.width = 128; c.height = l.length * 92 + 40; } else { c.width = Math.ceil(g.measureText(texte).width) + 70; c.height = 128; } const d = c.getContext('2d'); d.fillStyle = '#000'; d.fillRect(0, 0, c.width, c.height); d.font = F; d.textAlign = 'center'; d.textBaseline = 'middle'; d.lineJoin = 'round'; d.strokeStyle = '#444'; d.lineWidth = 6; d.strokeRect(8, 8, c.width - 16, c.height - 16);
  const e = (f) => (vertical ? l.forEach((q, i) => f(q, 64, 66 + i * 92)) : f(texte, c.width / 2, 68)); d.strokeStyle = '#555'; d.lineWidth = 9; e((q, x, y) => d.strokeText(q, x, y)); d.fillStyle = '#fff'; e((q, x, y) => d.fillText(q, x, y)); const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.anisotropy = 4; return { t, r: c.width / c.height };
}
// Faisceaux de projecteurs
const FAI_V = /* glsl */`uniform vec3 org;uniform vec4 ph;varying float vH;varying vec3 vP,vN;void main(){vec3 p=position;float r=6.+p.y*.035*ph.y*ph.w;p.xz*=r;p.y*=ph.y;vH=position.y;float a=sin(uT*.22+ph.x)*.42*ph.z,b=cos(uT*.17+ph.x*1.7)*.42*ph.z;mat3 X=mat3(1.,0.,0.,0.,cos(b),sin(b),0.,-sin(b),cos(b)),Z=mat3(cos(a),sin(a),0.,-sin(a),cos(a),0.,0.,0.,1.);p=X*Z*p;vN=X*Z*vec3(position.x,0.,position.z);p+=org;vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const FAI_F = /* glsl */`uniform vec3 col;varying float vH;varying vec3 vP,vN;void main(){vec3 V=normalize(cameraPosition-vP);float f=abs(dot(normalize(vN),V));float a=pow(f,2.4)*pow(1.-vH,1.6)*.2*extinction(distance(vP,cameraPosition));gl_FragColor=vec4(col*a*uNuit,0.);}`;
const ADD = { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, transparent: true, depthWrite: false, side: T.DoubleSide };
// Points qui bougent avec un objet (grande roue, dirigeable…)
const PT_V = /* glsl */`uniform float uEchelle,uMini;uniform float mode;attribute vec4 aC;attribute float aPh;varying vec3 vC;void main(){vec4 w=modelMatrix*vec4(position,1.),m=viewMatrix*w;gl_Position=projectionMatrix*m;float d=max(-m.z,.1),px=aC.a*uEchelle/d,k=clamp(px/uMini,0.,1.);gl_PointSize=clamp(max(px,uMini),1.,80.);float on=mode<.5?1.:.3+.9*smoothstep(.2,.9,sin(aPh*6.283*3.-uT*2.4)*.5+.5);vC=aC.rgb*on*uNuit*mix(.2,1.,k)*extinction(d);}`;
export const PT_F = 'varying vec3 vC;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;gl_FragColor=vec4(vC*(exp(-r*5.)*.7+smoothstep(.25,.05,r)*1.5)*(1.-r),0.);}';
export function points(l, mode = 0) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(l.flatMap((p) => p.slice(0, 3)), 3)); g.setAttribute('aC', new T.Float32BufferAttribute(l.flatMap((p) => p.slice(3, 7)), 4)); g.setAttribute('aPh', new T.Float32BufferAttribute(l.map((p) => p[7] || 0), 1)); const o = new T.Points(g, mat(PT_V, PT_F, { mode: { value: mode } }, ADD)); o.renderOrder = 6; o.frustumCulled = false; return o; }

function roue(a, m) {
  const M = new Modele(), n = 28, bl = [0.85, 0.9, 1], P = []; for (const z of [-3.5, 3.5]) { M.anneau(0, 0, z, a.R, 0.7, 56, a.col, 1.6); M.anneau(0, 0, z, a.R * 0.9, 0.35, 56, a.col, 0.9); for (let i = 0; i < n; i++) { const t = (i / n) * TAU; M.poutre([0, 0, z * 0.6], [Math.cos(t) * a.R, Math.sin(t) * a.R, z], 0.22, a.col, 1.1, 3); } }
  for (let i = 0; i < 84; i++) { const t = (i / 84) * TAU; P.push([Math.cos(t) * a.R, Math.sin(t) * a.R, 0, a.col[0] * 1.3, a.col[1] * 1.3, a.col[2] * 1.3, 7, i / 84]); } for (let i = 0; i < n; i++) for (let k = 2; k < 9; k++) { const t = (i / n) * TAU, r = (a.R * k) / 9; P.push([Math.cos(t) * r, Math.sin(t) * r, 0, ...a.col.map((c) => c * 0.55), 4, k / 9 + i / n]); }
  const tourne = new T.Group(); tourne.add(new T.Mesh(geometrie(M), m), points(P, 1)); const C = new Modele(); C.tour(0, -4.6, 0, [[0.2, 0], [2, 0.3], [2.3, 1.8], [2, 3.2], [0.3, 4]], 8, bl, 0.35); C.tour(0, -3.8, 0, [[2.25, 0], [2.4, 0.9], [2.1, 1.8]], 8, [1, 0.8, 0.55], 1.3); const cg = geometrie(C), cab = []; for (let i = 0; i < n; i++) { const c = new T.Mesh(cg, m); c.position.set(Math.cos((i / n) * TAU) * a.R, Math.sin((i / n) * TAU) * a.R, 0); tourne.add(c); cab.push(c); }
  const G = new T.Group(); G.position.set(a.x, a.y, a.z); G.rotation.y = -a.rot; G.add(tourne); G.userData.maj = (t) => { tourne.rotation.z = t * 0.06; for (const c of cab) c.rotation.z = -t * 0.06; }; return G;
}
function dirigeable(a, m) {
  const M = new Modele(), G = new T.Group(), pr = []; for (let i = 0; i <= 16; i++) { const u = i / 16; pr.push([Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8)), 0.62) * 11 + 0.01, u * 62 - 31]); } M.tour(0, 0, 0, pr, 18, [0.62, 0.65, 0.72], 0.16); const V = new Modele(); for (const s of [0, 1, 2, 3]) V.dans(0, 0, 0, (s * TAU) / 4 + TAU / 8, () => { V.quad([0, -31, 0], [13, -30, 0], [12, -21, 0], [0, -17, 0], [0.75, 0.14, 0.1], 0.3); });
  const c = new T.Mesh(geometrie(M), m), v = new T.Mesh(geometrie(V), m); for (const o of [c, v]) { o.rotation.z = -Math.PI / 2; G.add(o); } const N = new Modele(); N.boite(4, -14.5, 0, 14, 4, 4, [0.7, 0.72, 0.76], 0.2); N.boite(5, -13.2, 0, 12.4, 1.4, 4.2, [1, 0.8, 0.5], 1.8); G.add(new T.Mesh(geometrie(N), m));
  const { t, r } = neon(a.texte, false); t.wrapS = T.RepeatWrapping; const u = { tx: { value: t }, dec: { value: 0 }, r: { value: r } }; const e = mat('varying vec2 vU;varying vec3 vP;void main(){vU=uv;vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}', 'varying vec2 vU;varying vec3 vP;uniform sampler2D tx;uniform float dec,r;void main(){float a=texture2D(tx,vec2(vU.x*5./r+dec,vU.y)).r;vec2 g=fract(vU*vec2(110.,22.));a*=step(.2,g.x)*step(.2,g.y);gl_FragColor=vec4(brume(mix(vec3(.02,.01,.01),vec3(1.,.42,.12)*3.,a),vP),1.);}', u);
  for (const s of [-1, 1]) { const o = new T.Mesh(new T.PlaneGeometry(34, 6.8), e); o.position.set(1, 0, s * 11.3); if (s < 0) o.rotation.y = Math.PI; G.add(o); } G.add(points([[31, 0, 0, 1, 1, 1, 12, 0], [-31, 0, 0, 1, 0.1, 0.05, 16, 0], [0, -17, 0, 1, 0.1, 0.05, 14, 0]], 1));
  G.userData.maj = (t) => { u.dec.value = t * 0.06; const s = (t * 13) % a.c.long, p = a.c.a(s), q = a.c.a((s + 12) % a.c.long); G.position.set(...p); G.rotation.y = -Math.atan2(q[2] - p[2], q[0] - p[0]); G.userData.pos = p; }; return G;
}
function faisceauPhare(a) { const m = new T.ShaderMaterial(), G = new T.Group(); const g = new T.CylinderGeometry(1, 1, 1, 24, 1, true); g.translate(0, 0.5, 0); const mt = mat('varying float vH;varying vec3 vP,vN;void main(){vec3 p=position;float r=1.2+p.y*30.;p.xz*=r;p.y*=900.;vH=position.y;vN=mat3(modelMatrix)*vec3(position.x,0.,position.z);vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', FAI_F.replace('.2*', '.34*'), { col: { value: new T.Vector3(1, 0.92, 0.72) } }, ADD); for (const s of [0, 1]) { const o = new T.Mesh(g, mt); o.rotation.z = -Math.PI / 2 + s * Math.PI; o.renderOrder = 7; o.frustumCulled = false; G.add(o); } G.position.set(a.x, a.y, a.z); G.userData.maj = (t) => { G.rotation.y = t * 0.5; }; return G; }

// La boule géante couverte d'écrans : planète, œil, vagues, confettis…
function boule(a) {
  const o = new T.Mesh(new T.SphereGeometry(a.R, 72, 48), mat('varying vec3 vD,vP;void main(){vD=position;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', `varying vec3 vD,vP;
vec3 scene(vec3 d,float k){float a=atan(d.z,d.x),h=d.y;
  if(k<1.){vec2 q=vec2(a*.9549,asin(clamp(h,-1.,1.))*1.3)+vec2(uT*.06,0.);float n=texture2D(uBruit,q*.17).r;vec3 c=mix(vec3(.02,.12,.55),vec3(.05,.42,.2),smoothstep(.5,.54,n));c=mix(c,vec3(.6,.45,.2),smoothstep(.58,.66,n));c+=vec3(1.)*smoothstep(.54,.72,texture2D(uBruit,q*.3+uT*.004).g)*.9;return c;}
  if(k<2.){vec2 q=vec2(sin(uT*.6)*.5,.12+.1*sin(uT*.9));vec3 f=normalize(vec3(-1.,q.y,q.x*.7));vec3 g=normalize(vec3(1.,q.y,-q.x*.7));float r=min(acos(clamp(dot(d,f),-1.,1.)),acos(clamp(dot(d,g),-1.,1.)));float ir=texture2D(uBruit,vec2(a*2.,r*.3)).r;vec3 c=vec3(.92,.9,.88);c=mix(c,mix(vec3(.1,.5,.9),vec3(.1,.9,.7),ir),smoothstep(.62,.6,r));c=mix(c,vec3(.01),smoothstep(.28,.26,r));c+=smoothstep(.09,.07,length(vec2(r-.36,sin(a*2.)*.2)));float cl=smoothstep(.985,1.,sin(uT*.7));return c*step(abs(h),1.-cl);}
  if(k<3.){float w=sin(h*9.-uT*1.6+sin(a*3.+uT)*.8)*.5+.5;return mix(vec3(.9,.05,.45),vec3(.05,.35,1.),w)*(.35+.9*smoothstep(.3,.8,w))+vec3(1.,.55,.1)*smoothstep(.93,1.,w);}
  vec2 g=vec2(a*14.,h*18.+uT*1.4);vec2 i=floor(g);vec3 r=h32(i);return step(.55,r.z)*smoothstep(.42,.3,length(fract(g)-.5))*(.5+.5*cos(6.28*(r.x+vec3(0.,.33,.67))))*1.6+vec3(.03,.02,.08);}
void main(){vec3 d=normalize(vD);float c=mod(uT/11.,4.),k=floor(c),f=smoothstep(.9,1.,fract(c));vec3 a=mix(scene(d,k),scene(d,mod(k+1.,4.)),f);vec2 g=vec2(atan(d.z,d.x)*70.,d.y*70.);float px=smoothstep(.9,.6,length(fract(g)-.5)*2.);px=mix(px,.62,clamp(fwidth(g.y)*1.4-.3,0.,1.));vec3 V=normalize(cameraPosition-vP);gl_FragColor=vec4(brume(a*px*1.7*(.55+.45*max(dot(V,d),0.))*max(uNuit,.7),vP),1.);}`)); o.position.set(a.x, a.y, a.z); o.userData.maj = () => {}; return o;
}
// Jets d'eau qui dansent
function fontaines(a) {
  const n = 1500, r = hasard(12), P = [], Q = []; for (let i = 0; i < n; i++) { const j = Math.floor(r() * 34); P.push((j / 33 - 0.5) * a.l, 0, Math.sin((j / 33) * Math.PI) * 24); Q.push(j / 33, r(), r(), r()); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('aQ', new T.Float32BufferAttribute(Q, 4));
  const o = new T.Points(g, mat(`uniform float uEchelle,uMini;attribute vec4 aQ;varying vec3 vC;void main(){float f=fract(aQ.y+uT*.42),t=f*2.4;float e=.25+.75*pow(.5+.5*sin(uT*.9+aQ.x*9.+sin(uT*.31)*4.),2.);float v=34.*e+3.;vec3 p=position+vec3((aQ.z-.5)*5.*t,max(v*t-14.*t*t,0.),(aQ.w-.5)*5.*t);vec4 w=modelMatrix*vec4(p,1.),m=viewMatrix*w;gl_Position=projectionMatrix*m;float d=-m.z;float px=5.*uEchelle/d;gl_PointSize=clamp(max(px,uMini),1.,60.);vC=mix(vec3(.55,.75,1.),vec3(1.,.55,.75),.5+.5*sin(uT*.5+aQ.x*4.))*.5*step(.01,p.y)*clamp(px/uMini,0.,1.)*extinction(d)*uNuit;}`, PT_F, {}, ADD)); o.position.set(a.x, a.y, a.z); o.rotation.y = -a.rot; o.renderOrder = 6; o.frustumCulled = false; o.userData.maj = () => {}; return o;
}

export function creerObjets(plan, extra = {}) {
  const G = new T.Group(), m = matObj(), maj = [], loins = []; const st = new T.Mesh(geometrie(plan.M), m); st.layers.enable(1); G.add(st);
  if (plan.plat.idx.length) { const o = new T.Mesh(geometrie(plan.plat), matObj({ PLAT: 1 })); Object.assign(o.material, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -20 }); o.renderOrder = -2; G.add(o); }
  const F = { roue: (a) => roue(a, m), dirigeable: (a) => dirigeable(a, m), phare: faisceauPhare, sphere: boule, fontaines, ...extra }; for (const a of plan.animes) { const o = F[a.type](a, m); o.traverse((q) => q.layers.enable(1)); G.add(o); maj.push(o.userData.maj); a.objet = o; }
  const add = (o) => { G.add(o); loins.push(o.userData.loin); };
  add(essaim(null, plan.palmiers.length / 5, palmier(), { VENT: 1 }, 1700, (i) => Array.from(plan.palmiers.subarray(i * 5, i * 5 + 5)))); const r = hasard(8); add(essaim(null, plan.arbres.length / 4, arbre(), {}, 1300, (i) => [...plan.arbres.subarray(i * 4, i * 4 + 4), r() * 6]));
  add(essaim(null, plan.bateaux.length, bateau(), { FLOTTE: 1 }, 2600, (i) => { const b = plan.bateaux[i]; return [b[0], 0, b[1], b[3], b[2], b[4]]; }));
  if (plan.piscines.length) { const M = new Modele(), p = plan.piscines; for (let i = 0; i < p.length; i += 6) M.dans(p[i], p[i + 1] + 0.3, p[i + 2], p[i + 3], () => { const a = p[i + 4] / 2, b = p[i + 5] / 2; M.quad([-a, 0, b], [a, 0, b], [a, 0, -b], [-a, 0, -b], [0.08, 0.75, 0.9], 0.9); }); G.add(new T.Mesh(geometrie(M), m)); }
  const quad = new T.PlaneGeometry(1, 1), cache = {}; for (const [i, e] of plan.enseignes.entries()) { const k = e.texte + (e.vertical ? 'v' : ''); if (!e.ecran && !cache[k]) cache[k] = neon(e.texte, e.vertical); const c = cache[k], o = new T.Mesh(quad, mat(POS_V, ENS_F, { tx: { value: c?.t || U.uBruit.value }, col: { value: new T.Vector3(...(e.col || [1, 1, 1])) }, motif: { value: e.ecran ? e.motif : -1 }, ph: { value: i } }, { side: e.ecran ? T.DoubleSide : T.DoubleSide })); o.position.set(e.x, e.y, e.z); o.rotation.y = -e.rot; o.scale.set(e.ecran ? e.w : e.vertical ? e.h * c.r : Math.min(e.w, e.h * c.r), e.h, 1); o.layers.enable(1); o.updateMatrixWorld(); o.userData.c = o.position; G.add(o); loins.push((cam) => { o.visible = o.position.distanceTo(cam) < 3800; }); }
  if (plan.faisceaux.length) { const g = new T.CylinderGeometry(1, 1, 1, 24, 1, true); g.translate(0, 0.5, 0); for (const f of plan.faisceaux) { const o = new T.Mesh(g, mat(FAI_V, FAI_F, { col: { value: new T.Vector3(...f.col) }, org: { value: new T.Vector3(f.x, f.y, f.z) }, ph: { value: new T.Vector4(f.phase, f.long, f.amp, f.large) } }, ADD)); o.frustumCulled = false; o.renderOrder = 7; G.add(o); } }
  G.userData.maj = (t, cam) => { for (const f of maj) f?.(t); for (const f of loins) f(cam); }; return G;
}
