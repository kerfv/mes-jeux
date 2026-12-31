// Les immeubles : une seule boîte répétée des milliers de fois, et des façades dessinées par la carte graphique.
import * as T from 'three';
import { mat } from './commun.js';

function boite() {
  const p = [], n = [], f = [], u = [], x = [], F = [[[0, 0, 1], [1, 0, 0], 0], [[0, 0, -1], [-1, 0, 0], 0], [[1, 0, 0], [0, 0, -1], 1], [[-1, 0, 0], [0, 0, 1], 1]];
  for (const [N, D, k] of F) { const i = p.length / 3; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { p.push(N[0] * 0.5 + D[0] * (a - 0.5), b, N[2] * 0.5 + D[2] * (a - 0.5)); n.push(...N); f.push(k); u.push(a, b); } x.push(i, i + 1, i + 2, i, i + 2, i + 3); }
  const i = p.length / 3; for (const [a, b] of [[-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]]) { p.push(a, 1, b); n.push(0, 1, 0); f.push(3); u.push(a, b); } x.push(i, i + 1, i + 2, i, i + 2, i + 3); return [p, n, f, u, x];
}
function cylindre(N = 28) {
  const p = [], n = [], f = [], u = [], x = []; for (let j = 0; j <= N; j++) { const a = (-j / N) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); for (const y of [0, 1]) { p.push(c * 0.5, y, s * 0.5); n.push(c, 0, s); f.push(2); u.push(j / N, y); } if (j < N) { const q = j * 2; x.push(q, q + 2, q + 3, q, q + 3, q + 1); } }
  const k = p.length / 3; p.push(0, 1, 0); n.push(0, 1, 0); f.push(3); u.push(0, 0); for (let j = 0; j <= N; j++) { const a = (-j / N) * Math.PI * 2; p.push(Math.cos(a) * 0.5, 1, Math.sin(a) * 0.5); n.push(0, 1, 0); f.push(3); u.push(Math.cos(a) * 0.5, Math.sin(a) * 0.5); if (j < N) x.push(k, k + 1 + j, k + 2 + j); } return [p, n, f, u, x];
}

const VS = /* glsl */`
attribute vec4 iA,iB,iC;attribute float aF;
varying vec3 vP,vN;varying vec2 vUV;varying vec3 vBase;
flat varying vec4 vD;flat varying vec4 vS;flat varying float vF;
void main(){
  vec3 p=position*iB.xyz;float c=cos(iA.w),s=sin(iA.w);
  p=vec3(p.x*c-p.z*s,p.y,p.x*s+p.z*c)+iA.xyz;
  vN=vec3(normal.x*c-normal.z*s,normal.y,normal.x*s+normal.z*c);
  float l=aF<.5?iB.x:aF<1.5?iB.z:aF<2.5?1.5708*(iB.x+iB.z):iB.x;
  vUV=aF<2.5?vec2(uv.x*l,uv.y*iB.y):uv*iB.xz;
  vD=vec4(l,iB.y,iB.w,iA.y);vS=iC;vF=aF;vP=p;
  vBase=textureLod(uLumieres,plan(iA.xz+vN.xz*(aF<.5?iB.z:iB.x)*.8),1.5).rgb;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const FS = /* glsl */`
varying vec3 vP,vN;varying vec2 vUV;varying vec3 vBase;
flat varying vec4 vD;flat varying vec4 vS;flat varying float vF;
uniform vec3 uLeds[8];uniform float uMiroir;
vec3 teinte(float t,float h){vec3 c=t>.5?mix(vec3(1.,.84,.62),vec3(1.,.64,.3),t*2.-1.):mix(vec3(.74,.88,1.),vec3(1.,.84,.62),t*2.);return mix(c,vec3(.55,.75,1.),step(.955,h));}
// lumière d'un groupe de fenêtres ; k = combien de fenêtres le groupe rassemble
vec3 fenetre(vec2 c,float sd,float lit,float t,float k,out float on){
  vec3 h=h32(c+sd*vec2(1.7,3.1));float et=h12(vec2(floor(c.y),sd*7.3)),g=h12(vec2(floor(c.x/4.)+sd,c.y*1.3+5.));
  float p=clamp(lit*mix(.3,1.7,et)*mix(.55,1.45,g),0.,1.);
  on=k<.5?step(h.x,p)*(.3+1.9*h.y*h.y*h.y):p*(.18+2.3*h.x*h.x*h.x*mix(1.,h.y,.4));
  return teinte(clamp(t+(h.z-.5)*.5,0.,1.),k<.5?h.y*h.z:0.);
}
float trait(float x,float w,out float k){float f=fwidth(x)*.8,q=max(w,f);k=pow(w/q,.55);return smoothstep(q,q*.3,abs(x))*k;}
void main(){
  vec3 V=vP-cameraPosition;float dist=length(V);V/=dist;vec3 N=normalize(vN);
  float sd=vD.z,H=vD.y,st=vS.x,lit=vS.y,t=vS.w;float cc=mod(vS.z,8.),md=floor(vS.z/8.+.01);vec3 led=uLeds[int(cc+.5)];
  vec3 alb,em=vec3(0.);float glace=0.;
  if(vF>2.5){ // toit
    vec2 q=vUV;float n=texture2D(uBruit,q*.021+sd).r,b=step(.62,h12(floor(q/6.)+sd));
    alb=vec3(.05,.055,.065)*(.6+n)*(1.+b*.8);em=vBase*.02;
    if(md>.5&&st<5.5){em+=led*.05;}
    if(H>60.){float r=length(q),k;em+=vec3(.9,.95,1.)*trait(r-8.,.5,k)*.35*step(.5,h11(sd));}
  }else{
    vec2 cel,mg;
    if(st<.5){cel=vec2(3.1,3.9);mg=vec2(.07,.2);alb=vec3(.05,.06,.075);glace=.7;}
    else if(st<1.5){cel=vec2(6.4,3.3);mg=vec2(.09,.2);alb=vec3(.24,.24,.265);glace=.35;}
    else if(st<2.5){cel=vec2(1.7,4.1);mg=vec2(.1,.07);alb=vec3(.025,.035,.05);glace=1.;lit*=.75;}
    else if(st<3.5){cel=vec2(4.3,3.1);mg=vec2(.3,.28);vec3 h=h32(vec2(sd,3.));alb=mix(vec3(.3,.26,.22),vec3(.36,.24,.24)+h*.1,h.x);}
    else if(st<4.5){cel=vec2(3.5,3.7);mg=vec2(.2,.19);alb=vec3(.2,.21,.235);lit=min(.96,lit*1.5+.15);glace=.2;}
    else{cel=vec2(9.,5.);mg=vec2(.03,.1);alb=vec3(.12,.125,.14);lit=0.;}
    cel.x=vD.x/max(1.,floor(vD.x/cel.x+.5));
    vec2 q=vUV/cel,fw=fwidth(q);float lm=max(fw.x,fw.y)*1.35,lod=max(0.,log2(lm)+1.);float l0=floor(lod);
    float on,on2;vec3 c;float aire=(1.-2.*mg.x)*(1.-2.*mg.y);
    vec2 a=floor(q),f=fract(q);
    if(l0<.5){
      c=fenetre(a,sd,lit,t,0.,on);
      vec2 e=max(fw,vec2(.02));vec2 m=smoothstep(mg-e*.5,mg+e*.5,f)*smoothstep(mg-e*.5,mg+e*.5,1.-f);float k=m.x*m.y;
      vec3 w=c*on;
#ifdef INTERIEURS
      if(lm<.12&&lit>0.){ // de près, on voit vraiment l'intérieur des pièces
        vec3 X=normalize(cross(vec3(0.,1.,0.),N));vec3 v=vec3(dot(V,X),V.y,-dot(V,N));vec3 s=vec3(cel,5.5),o=vec3(f*cel,0.);
        vec3 r=(step(0.,v)*s-o)/(v+sign(v)*1e-4);float m3=min(min(r.x,r.y),r.z);vec3 h=(o+v*m3)/s;
        float pl=step(r.y,m3+.001)*step(0.,v.y),fo=step(r.z,m3+.001);
        float lu=.42+.5*(1.-h.z)*h.y+pl*step(.32,fract(h.x*3.))*step(.3,fract(h.z*2.5))*2.2;
        float mb=step(h.y,.18+.3*h12(vec2(floor(h.x*5.)+a.x*3.,a.y+sd)));lu*=1.-fo*mb*.75;
        vec3 mur=mix(vec3(.9),.5+.5*h32(a+sd),.35);w=mix(w,c*on*lu*mur*1.25,smoothstep(.12,.05,lm));
      }
#endif
      float fl=clamp(lod,0.,1.);if(fl>0.){vec3 c2=fenetre(floor(q*.5)+91.,sd,lit,t,1.,on2);em+=mix(w*k,c2*on2*aire,fl);}else em+=w*k;
      glace*=k*(1.-min(on,1.)*.8);
      // dalles et balcons
      if(st>.5&&st<1.5){float kk,b=trait(f.y-.02,.07,kk);alb*=1.+b*.8;em+=vec3(1.,.93,.82)*b*lit*.16*(1.-fl);}
      if(st>5.5){alb*=.75+.5*step(.12,f.x);}
    }else{
      float s1=exp2(l0),s2=s1*2.;vec3 c1=fenetre(floor(q/s1)+l0*91.,sd,lit,t,1.,on),c2=fenetre(floor(q/s2)+(l0+1.)*91.,sd,lit,t,1.,on2);
      em+=mix(c1*on,c2*on2,lod-l0)*aire*1.12;glace*=.55;
    }
    em*=uNuit*1.35;
    // rez-de-chaussée : vitrines
    float rz=smoothstep(6.5,5.,vUV.y)*step(vD.w,8.)*step(st,4.5);if(rz>0.&&H>13.){float b=h12(vec2(floor(vUV.x/9.),sd));vec3 vit=mix(vec3(1.,.8,.55),h32(vec2(floor(vUV.x/9.),sd+4.)),step(.6,b)*.8);em=mix(em,vit*(.5+b)*step(.18,b)*smoothstep(.04,.1,fract(vUV.x/9.)),rz*.8);}
    // couronnes, liserés, façades illuminées
    float hh=H-vUV.y,kk;
    if(md>.5){
      vec3 L=vec3(0.);
      if(md<1.5||md>5.5)L+=led*(smoothstep(9.,0.,hh)*1.1+step(hh,1.4)*1.6);
      if(md>1.5&&md<3.5)L+=led*trait(hh-.8,.8,kk)*3.6;
      if(md>2.5&&md<3.5){float bx=min(vUV.x,vD.x-vUV.x);L+=led*trait(bx-.4,.55,kk)*3.;}
      if(md>3.5&&md<4.5||md>5.5)L+=led*(.34*exp(-hh/(H*.3))+.04)*(.55+.45*step(.2,fract(vUV.x/cel.x)));
      if(md>4.5&&md<5.5){float b=trait(fract(vUV.y/cel.y/3.)-.5,.09,kk);float on5=.35+.65*smoothstep(.1,.5,sin(vUV.y*.045-uT*1.4+sd)*.5+.5);L+=led*b*on5*1.7+led*trait(hh-.8,.9,kk)*3.;}
      em+=L*uNuit;
    }
    // la lumière de la rue remonte sur les murs
    em+=alb*vBase*(exp(-vUV.y/20.)*2.4+.18*exp(-vUV.y/150.));
  }
  vec3 col=alb*(uAmbiant*(1.1+.4*N.y)+uAstreCol*max(dot(N,uAstre),0.)*.5)+em;
  if(glace>0.&&uMiroir<.5){vec3 R=reflect(V,N);float fr=.05+.95*pow(1.-max(dot(-V,N),0.),4.);vec3 e=R.y>0.?ciel(R):ville(vP.xz+R.xz/max(-R.y,.05)*vP.y,2.)*.35;col+=e*glace*fr*.8;}
  col+=uEclair*alb*vec3(.8,.9,1.2);
  gl_FragColor=vec4(brume(col,vP),1.);
}`;

export function creerBatiments(plan, qualite) {
  const G = new T.Group(), m = mat(VS, FS, {}, { defines: qualite > 0 ? { INTERIEURS: 1 } : {} }), CASE = 2048;
  for (const [src, [p, n, f, u, x]] of [[plan.boites, boite()], [plan.rondes, cylindre()]]) {
    const cases = new Map(); for (let i = 0; i < src.length; i += 12) { const haut = src[i + 1] + src[i + 5] > 26 ? 1 : 0, k = Math.floor(src[i] / CASE) + ':' + Math.floor(src[i + 2] / CASE) + ':' + haut; if (!cases.has(k)) cases.set(k, []); cases.get(k).push(i); }
    const A = { position: new T.Float32BufferAttribute(p, 3), normal: new T.Float32BufferAttribute(n, 3), aF: new T.Float32BufferAttribute(f, 1), uv: new T.Float32BufferAttribute(u, 2) }, ix = new T.Uint16BufferAttribute(x, 1);
    for (const [k, l] of cases) {
      const g = new T.InstancedBufferGeometry(); for (const a in A) g.setAttribute(a, A[a]); g.setIndex(ix); const d = [new Float32Array(l.length * 4), new Float32Array(l.length * 4), new Float32Array(l.length * 4)], b = new T.Box3();
      l.forEach((i, j) => { for (let q = 0; q < 4; q++) { d[0][j * 4 + q] = src[i + q]; d[1][j * 4 + q] = src[i + 4 + q]; d[2][j * 4 + q] = src[i + 8 + q]; } const R = Math.hypot(src[i + 4], src[i + 6]) / 2; b.expandByPoint(new T.Vector3(src[i] - R, src[i + 1], src[i + 2] - R)); b.expandByPoint(new T.Vector3(src[i] + R, src[i + 1] + src[i + 5], src[i + 2] + R)); });
      ['iA', 'iB', 'iC'].forEach((a, q) => g.setAttribute(a, new T.InstancedBufferAttribute(d[q], 4))); g.instanceCount = l.length; g.boundingSphere = b.getBoundingSphere(new T.Sphere());
      const o = new T.Mesh(g, m); if (k.endsWith('1')) o.layers.enable(1); G.add(o);
    }
  }
  return G;
}
