// Le sol, les rues, l'eau, et la carte des lumières qui éclaire tout le reste.
import * as T from 'three';
import { mat, U } from './commun.js';
import { TAILLE } from '../monde/plan.js';
import { clamp } from '../outils.js';
const DEMI = TAILLE / 2, N = 1024;

// Carte du terrain : R distance à la côte, G verdure, B sable, A ville
export function cuireCartes(plan) {
  const d = new Uint8Array(N * N * 4), def = plan.def, pas = TAILLE / N;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i + 0.5) * pas - DEMI, z = (j + 0.5) * pas - DEMI, k = (j * N + i) * 4, t = def.terre(x, z); d[k] = clamp(t / 256 + 0.5) * 255; if (t > -40) { d[k + 1] = clamp(def.vert?.(x, z) ?? 0.15) * 255; d[k + 2] = clamp(def.sable?.(x, z) ?? 0) * 255; } d[k + 3] = 255; }
  const peindre = (x, z, rot, hx, hz, f) => { const c = Math.cos(rot), s = Math.sin(rot); for (let a = -hx; a <= hx; a += pas * 0.6) for (let b = -hz; b <= hz; b += pas * 0.6) { const i = Math.floor((x + a * c - b * s + DEMI) / pas), j = Math.floor((z + a * s + b * c + DEMI) / pas); if (i >= 0 && j >= 0 && i < N && j < N) f((j * N + i) * 4); } };
  for (let i = 0; i < plan.parcs.length; i += 5) peindre(plan.parcs[i], plan.parcs[i + 1], plan.parcs[i + 2], plan.parcs[i + 3] / 2, plan.parcs[i + 4] / 2, (k) => (d[k + 1] = 215)); const ap = plan.aeroport; if (ap) peindre(ap.x, ap.z, ap.dir, ap.long / 2 + 150, 250, (k) => { d[k + 1] = 175; d[k + 3] = 0; });
  const carte = new T.DataTexture(d, N, N); carte.magFilter = T.LinearFilter; carte.minFilter = T.LinearMipmapLinearFilter; carte.generateMipmaps = true; carte.needsUpdate = true;
  // lumières vues d'en haut
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, N, N); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; const X = (v) => (v + DEMI) / pas, rgb = (q, a) => `rgba(${(q[0] * 255) | 0},${(q[1] * 255) | 0},${(q[2] * 255) | 0},${a})`;
  for (const q of def.quartiers) { if (!q.bloc) continue; g.strokeStyle = rgb(q.lampe || [1, 0.55, 0.22], 0.34 * (q.tailleLampe ? 1.35 : 1)); g.lineWidth = 1.5; q.chemin = new Path2D(); }
  g.beginPath(); for (let i = 0; i < plan.rues.length; i += 9) { g.moveTo(X(plan.rues[i]), X(plan.rues[i + 2])); g.lineTo(X(plan.rues[i + 3]), X(plan.rues[i + 5])); } g.strokeStyle = 'rgba(255,150,64,.3)'; g.lineWidth = 1.6; g.stroke();
  for (const r of plan.rubans) { g.beginPath(); r.c.pts.forEach((p, i) => (i ? g.lineTo(X(p[0]), X(p[2])) : g.moveTo(X(p[0]), X(p[2])))); g.strokeStyle = 'rgba(255,140,48,.75)'; g.lineWidth = r.l / 13; g.stroke(); }
  for (let i = 0; i < plan.boites.length; i += 12) { const h = plan.boites[i + 5]; if (h < 40) continue; g.fillStyle = `rgba(235,235,255,${0.05 + Math.min(0.2, h / 1200)})`; g.beginPath(); g.arc(X(plan.boites[i]), X(plan.boites[i + 2]), 4, 0, 7); g.fill(); }
  for (let i = 0; i < plan.lampes.length; i += 8) { if (plan.lampes[i + 6] < 30 && i % 24) continue; const l = plan.lampes, m = Math.max(l[i + 3], l[i + 4], l[i + 5], 0.01), R = 1.5 + l[i + 6] / 26; g.fillStyle = rgb([l[i + 3] / m, l[i + 4] / m, l[i + 5] / m], 0.22); g.beginPath(); g.arc(X(l[i]), X(l[i + 2]), R, 0, 7); g.fill(); }
  const e = document.createElement('canvas'); e.width = e.height = N / 4; const h = e.getContext('2d'); h.drawImage(c, 0, 0, N / 4, N / 4); g.globalAlpha = 0.45; g.imageSmoothingQuality = 'high'; g.drawImage(e, 0, 0, N, N); g.globalAlpha = 1;
  const lum = new T.CanvasTexture(c); lum.flipY = false; lum.magFilter = T.LinearFilter; lum.minFilter = T.LinearMipmapLinearFilter; lum.generateMipmaps = true; lum.colorSpace = T.NoColorSpace;
  U.uCarte.value?.dispose(); U.uLumieres.value?.dispose(); U.uCarte.value = carte; U.uLumieres.value = lum; return { d, N };
}

const VS = `varying vec3 vP,vN;void main(){vN=normal;vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
const SOL = /* glsl */`varying vec3 vP,vN;uniform sampler2D uCarte;
void main(){
  vec4 d=texture2D(uCarte,plan(vP.xz));float s=(d.r-.5)*256.;if(s<0.)discard;
  float dist=distance(vP,cameraPosition),pr=exp(-dist/900.);
  float n=texture2D(uBruit,vP.xz*.0031).r,n2=texture2D(uBruit,vP.xz*.037+.3).g;
  vec3 lum=mix(ville(vP.xz,0.),ville(vP.xz,3.),.35);
  vec3 beton=vec3(.1,.1,.115)*(.7+.6*n2),herbe=vec3(.028,.075,.026)*(.5+1.2*n2),sable=vec3(.5,.41,.29)*(.75+.35*n2);
  vec3 a=mix(beton,herbe,smoothstep(.3,.7,d.g+(n-.5)*.9));a=mix(a,sable,smoothstep(.3,.7,d.b));
  // cours, parkings, petites lampes de jardin
  vec2 c=vP.xz/17.,i=floor(c);float h=h12(i);float l=smoothstep(.45,.0,length(fract(c)-.5))*step(.86,h)*pr;
  vec3 e=l*mix(vec3(1.,.7,.4),vec3(.7,.95,1.),step(.95,h))*.35*(1.-smoothstep(.3,.7,d.b))*uNuit*d.a;
  vec3 N=vec3(0.,1.,0.);
#ifdef RELIEF
  N=normalize(vN);a=mix(a,mix(herbe*(.7+n),sable*vec3(.8,.72,.7),smoothstep(.3,.7,d.b)),smoothstep(6.,20.,vP.y));
#endif
  vec3 col=a*(uAmbiant*1.3*N.y+uAstreCol*max(dot(N,uAstre),0.)*.8+lum*2.1*uNuit)+e+uEclair*a*vec3(.8,.9,1.2);
  // la ville réchauffe le désert
  float ds=smoothstep(.3,.7,d.b);if(ds>0.){float R=length(vP.xz);vec2 w=vP.xz/9.;float o=sin(w.x+w.y*.35+3.*n+1.6*sin(w.y*.21))*pr;vec3 M=normalize(N+vec3(o*.16,0.,o*.06)),C=normalize(vec3(-vP.x,900.,-vP.z));float g=max(dot(M,C),0.);col*=1.-.55*ds*uNuit;col+=ds*a*uNuit*(vec3(1.,.42,.15)*(.05+3.4*g*g)*.36*exp(-max(R-3800.,0.)/2400.)+vec3(.12,.2,.5)*.1*M.y);}
  // quai lumineux le long de l'eau
  col+=vec3(.5,.9,.85)*smoothstep(5.,1.,s)*(1.-smoothstep(.3,.7,d.b))*lum.r*.5;
  gl_FragColor=vec4(brume(col,vP),1.);
}`;
const RUE = /* glsl */`varying vec3 vP;varying vec3 vR;flat varying float vTy;
#ifdef VERT
attribute vec3 aR;attribute float aTy;void main(){vR=aR;vTy=aTy;vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
#else
float per(float x,float p,float w){float f=fwidth(x)/p,q=abs(fract(x/p)-.5)*p;return mix(smoothstep(w,w*.5,q),w*1.5/p,clamp(f*2.5-.6,0.,1.));}
void main(){
  float a=vR.x,s=vR.y,l=vR.z,x=a*l*.5,dist=distance(vP,cameraPosition);
  float gros=step(.5,vTy),blanc=step(1.5,vTy);
  float n=texture2D(uBruit,vP.xz*.05).r;vec3 asph=vec3(.055,.056,.062)*(.6+.8*n);
  vec3 cl=mix(vec3(1.,.5,.17),vec3(.88,.93,1.),blanc);cl=mix(vec3(1.,.6,.28),cl,gros);
  // flaques de lumière sous les lampadaires
  float P=gros>.5?36.:45.,f=clamp(fwidth(s)/P*3.,0.,1.);float c=a>0.?s:s+P*.5*(1.-gros);
  float u=(fract(c/P)-.5)*P;float pool=exp(-(u*u)/90.-(1.-abs(a))*(1.-abs(a))*l*l/300.);
  float lu=mix(pool*1.25+.16,.42,f)*mix(.85,1.5,gros);
  vec3 col=asph*(uAmbiant*1.2+uAstreCol*max(uAstre.y,0.)*.5)+cl*lu*.36*uNuit*(.75+.5*n);
  // marquages
  float m=0.,fx=fwidth(x);float tr=1.-clamp(fx*1.2-.2,0.,1.);
  if(gros>.5){for(int i=1;i<3;i++){float v=abs(abs(x)-l*(.09+.125*(float(i)-.5)));m+=smoothstep(.22,.1,v)*per(s,14.,3.);}m+=smoothstep(.3,.15,abs(abs(x)-l*.465));m+=smoothstep(.3,.15,abs(abs(x)-l*.035));}
  else m+=smoothstep(.2,.1,abs(x))*per(s,9.,2.2)+smoothstep(.2,.1,abs(abs(x)-l*.33))*.5;
  col+=vec3(.8,.78,.7)*m*tr*(lu*.55+.08);
  if(gros>.5)col=mix(col,vec3(.3,.29,.3)*(cl*lu+.1),smoothstep(.95,.98,abs(a))*.8+smoothstep(.018,.008,abs(a))*.7);
  else col=mix(col,vec3(.13,.13,.14)*(cl*lu*1.6+.2),smoothstep(.72,.75,abs(a)));
  // reflets sur la route mouillée
  if(uPluie>.01){vec3 V=normalize(vP-cameraPosition);col+=cl*pow(1.-abs(V.y),6.)*.35*uPluie*(.5+n);}
  col+=uEclair*asph*vec3(.8,.9,1.2);
  gl_FragColor=vec4(brume(col,vP),1.);
}
#endif`;
const EAU = /* glsl */`varying vec3 vP;uniform sampler2D uCarte,uVagues,uReflet;uniform mat4 uProjReflet;uniform float uAvecReflet;
void main(){
  vec3 V=vP-cameraPosition;float dist=length(V);V/=dist;
  vec2 a=texture2D(uVagues,vP.xz/210.+vec2(uT*.011,uT*.007)).xy-.5,b=texture2D(uVagues,vP.xz/47.+vec2(-uT*.03,uT*.021)).xy-.5,c=texture2D(uVagues,vP.xz/830.-vec2(uT*.003,-uT*.004)).xy-.5;
  float at=exp(-dist/2600.);vec2 w=(a*.32+b*.3*exp(-dist/700.)+c*.3)*(.35+.65*at)*(1.+uPluie*.6);
  vec3 N=normalize(vec3(w.x,1.,w.y));vec3 R=reflect(V,N);R.y=abs(R.y);
  float fr=.025+.975*pow(1.-max(dot(-V,N),0.),5.);fr=min(fr,.85);
  vec3 env=ciel(normalize(R));
  if(uAvecReflet>.5){
    vec4 p0=uProjReflet*vec4(vP+vec3(w.x,0.,w.y)*26.,1.),p1=uProjReflet*vec4(vP+vec3(w.x*26.,-dist*.045,w.y*26.),1.);
    vec2 q0=p0.xy/p0.w,q1=p1.xy/p1.w,dq=(q1-q0);float j=h12(gl_FragCoord.xy+fract(uT)*61.)-.5;vec4 acc=vec4(0.);
    for(int i=0;i<6;i++){float k=(float(i)+j)/5.-.25;vec2 q=clamp(q0+dq*k,.002,.998);acc+=texture2D(uReflet,q);}acc/=6.;
    env=env*(1.-min(acc.a,1.))+acc.rgb;
  }
  float s=(texture2D(uCarte,plan(vP.xz)).r-.5)*256.;
  vec3 fond=mix(vec3(.0015,.006,.011),vec3(.004,.04,.045),exp(s/45.))*(1.+uAmbiant*9.);
  vec3 lum=ville(vP.xz,3.5);
  vec3 col=fond*(.6+lum*3.)+env*fr*1.25+lum*fr*.12;
  // scintillement de la lune ou du soleil
  vec3 H=normalize(uAstre-V);float sp=pow(max(dot(normalize(vec3(w.x*2.2,1.,w.y*2.2)),H),0.),260.);col+=uAstreCol*sp*3.2*(1.-uCouv*.4);
  // écume au bord
  float ec=smoothstep(-9.,-1.,s+sin(vP.x*.05+vP.z*.07+uT*.9)*2.6)*texture2D(uBruit,vP.xz*.05+uT*.01).r;col+=vec3(.5,.55,.6)*smoothstep(.35,.6,ec)*(lum*1.3+uAmbiant*2.);
  gl_FragColor=vec4(brume(col,vP),1.);
}`;

export function creerSol(plan) {
  const G = new T.Group(), rel = !!plan.def.relief;
  const g = new T.PlaneGeometry(rel ? TAILLE : 44000, rel ? TAILLE : 44000, rel ? 256 : 1, rel ? 256 : 1); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, plan.sol(p.getX(i), p.getZ(i)) - 0.25); if (rel) g.computeVertexNormals();
  const sol = new T.Mesh(g, mat(VS, SOL, {}, { defines: rel ? { RELIEF: 1 } : {} })); sol.renderOrder = -3; G.add(sol);
  if (rel) { const f = new T.PlaneGeometry(44000, 44000); f.rotateX(-Math.PI / 2); f.translate(0, 1.2, 0); const o = new T.Mesh(f, mat(VS, SOL)); o.renderOrder = -4; G.add(o); }
  // toutes les rues dans un seul maillage
  const P = [], R = [], Ty = [], I = []; const bande = (a, b, na, nb, l, sa, sb, t, y = 0) => { const i = P.length / 3; P.push(a[0] - na[0] * l / 2, a[1] + y, a[2] - na[1] * l / 2, a[0] + na[0] * l / 2, a[1] + y, a[2] + na[1] * l / 2, b[0] + nb[0] * l / 2, b[1] + y, b[2] + nb[1] * l / 2, b[0] - nb[0] * l / 2, b[1] + y, b[2] - nb[1] * l / 2); R.push(-1, sa, l, 1, sa, l, 1, sb, l, -1, sb, l); Ty.push(t, t, t, t); I.push(i, i + 2, i + 1, i, i + 3, i + 2); };
  const r = plan.rues; for (let i = 0; i < r.length; i += 9) { const a = [r[i], r[i + 1], r[i + 2]], b = [r[i + 3], r[i + 4], r[i + 5]], L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = [-(b[2] - a[2]) / L, (b[0] - a[0]) / L]; bande(a, b, n, n, r[i + 6], r[i + 7], r[i + 7] + L, 0, 0.12 + (Math.abs(n[0]) > 0.7 ? 0.05 : 0) + (plan.def.relief && a[1] > 4 ? 0.9 : 0)); }
  for (const u of plan.rubans) { const c = u.c.pts, nr = c.map((q, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [-(b[2] - a[2]) / L, (b[0] - a[0]) / L]; }); const t = u.type === 1 && u.blanc ? 2 : u.type;
    for (let i = 1; i < c.length; i++) { bande(c[i - 1], c[i], nr[i - 1], nr[i], u.l, (i - 1) * u.c.pas, i * u.c.pas, t, 0.35); if (c[i][1] > 7) { // flancs et dessous des ponts
      for (const s of [-1, 1]) plan.M.quad(...[[c[i - 1], nr[i - 1], 0.9], [c[i], nr[i], 0.9], [c[i], nr[i], -2.6], [c[i - 1], nr[i - 1], -2.6]].map(([q, n, y]) => [q[0] + n[0] * s * u.l / 2, q[1] + y, q[2] + n[1] * s * u.l / 2]), [0.36, 0.35, 0.36], 0.14); plan.M.quad(...[[c[i - 1], nr[i - 1], -1], [c[i - 1], nr[i - 1], 1], [c[i], nr[i], 1], [c[i], nr[i], -1]].map(([q, n, s]) => [q[0] + n[0] * s * u.l / 2, q[1] - 2.6, q[2] + n[1] * s * u.l / 2]), [0.2, 0.2, 0.22], 0.06); } } }
  const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setAttribute('aR', new T.Float32BufferAttribute(R, 3)); q.setAttribute('aTy', new T.Float32BufferAttribute(Ty, 1)); q.setIndex(I); q.computeBoundingSphere();
  const rues = new T.Mesh(q, mat('#define VERT\n' + RUE, RUE, {}, { side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -12 })); rues.renderOrder = -2; rues.frustumCulled = false; G.add(rues); return G;
}
export function creerEau(uReflet) { const g = new T.PlaneGeometry(60000, 60000); g.rotateX(-Math.PI / 2); const o = new T.Mesh(g, mat(VS, EAU, uReflet)); o.renderOrder = -1; o.frustumCulled = false; return o; }
