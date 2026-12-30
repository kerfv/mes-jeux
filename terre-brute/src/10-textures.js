/* ───────── 10 · TEXTURES PROCÉDURALES (sols, roche, écorce : calculées par la carte graphique) ───────── */
const SOLS = ['aiguilles', 'herbe', 'boue', 'roche', 'neige', 'sable', 'gravier', 'feuilles', 'asphalte', 'terre', 'ecorce', 'tassee', 'mousse', 'basalte'];
const GLSL_SOLS = GLSL_BRUIT + /* glsl */`
uniform int uId;
// brins : petits traits orientés au hasard (aiguilles, herbe sèche, brindilles). Renvoie hauteur, teinte
vec2 brins(vec2 uv,int n,float len,float w,int s,float biais){vec2 p=uv*float(n);ivec2 c=ivec2(floor(p));vec2 b=vec2(0.);
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ivec2 q=c+ivec2(i,j);vec3 r=h3(md(q,n),s),k=h3(md(q,n),s+50);float a=mix(r.z*6.2831853,1.57+(r.z-.5)*1.1,biais);vec2 d=vec2(cos(a),sin(a)),e=p-vec2(q)-r.xy;
  float l=len*(.5+.5*k.z),t=clamp(dot(e,d),-l,l);float cr=dot(e,vec2(-d.y,d.x))+.12*t*t*(k.x-.5)*4.;float x=length(vec2(cr,dot(e,d)-t));
  float m=smoothstep(w,w*.25,x)*(.45+.55*k.x);if(m>b.x)b=vec2(m,k.y);}return b;}
// feuilles mortes : ellipses pliées sur leur nervure
vec3 feuille(vec2 uv,int n,float t,int s){vec2 p=uv*float(n);ivec2 c=ivec2(floor(p));vec3 b=vec3(0.);
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ivec2 q=c+ivec2(i,j);vec3 r=h3(md(q,n),s),k=h3(md(q,n),s+50);float a=r.z*6.2831853;vec2 d=vec2(cos(a),sin(a)),e=p-vec2(q)-r.xy;vec2 l=vec2(dot(e,d),dot(e,vec2(-d.y,d.x)))/t/(.6+.5*k.x);
  float w=.36*(1.-l.x*l.x)*(1.+.25*l.x);float m=smoothstep(0.,.05,w-abs(l.y))*step(abs(l.x),1.);float z=m*(.35+.6*k.y+.3*abs(l.y)-.12*smoothstep(.03,.0,abs(l.y)));if(z>b.x)b=vec3(z,k.z,m*smoothstep(.05,.0,abs(l.y)));}return b;}
float cailloux(vec2 uv,int n,float seuil,int s,out float id){vec3 w=pw(uv,n,s);id=w.z;float r=.22+.3*fract(w.z*7.3);return step(seuil,fract(w.z*3.7))*sqrt(max(0.,1.-w.x*w.x/(r*r)));}
void sol(vec2 uv,out vec3 c,out float h,out float r){
 float id;
 if(uId==0){ // tapis d'aiguilles de pin
  float f=pf(uv,5,5,1);h=.25+.35*f;c=mix(vec3(.16,.10,.052),vec3(.25,.165,.08),smoothstep(-.3,.4,f));r=.93;
  for(int i=0;i<7;i++){vec2 b=brins(uv+vec2(.13,.07)*float(i),34+i*5,.95,.055,100+i*7,0.);float z=.22+b.x*.4+.05*float(i)+.25*f;if(b.x>.05&&z>h){h=z;c=mix(mix(vec3(.36,.215,.085),vec3(.60,.40,.17),b.y),mix(vec3(.24,.13,.055),vec3(.47,.36,.18),b.y),float(i%2));c*=.55+.6*b.x;}}
  vec2 g=brins(uv,9,.8,.03,400,0.);if(g.x>.1){h+=.4*g.x;c=vec3(.20,.14,.09)*(.5+.8*g.x);}
  float k=cailloux(uv,16,.86,31,id);if(k>.05){h=max(h,.45+.5*k);c=mix(vec3(.30,.27,.23),vec3(.45,.40,.33),id)*(.6+.4*k);r=.8;}}
 else if(uId==1){ // herbe rase, sèche et verte
  float f=pf(uv,4,5,2);h=.2+.3*f;c=mix(vec3(.10,.075,.035),vec3(.16,.13,.055),smoothstep(-.3,.3,f));r=.9;
  for(int i=0;i<8;i++){vec2 b=brins(uv+vec2(.11,.23)*float(i),30+i*4,1.,.075,200+i*7,.45);float z=.15+b.x*.5+.05*float(i)+.2*f;if(b.x>.05&&z>h){h=z;vec3 v=mix(vec3(.17,.22,.055),vec3(.33,.36,.11),b.y),s=mix(vec3(.42,.33,.14),vec3(.58,.47,.23),b.y);c=mix(v,s,smoothstep(-.12,.22,f+.5*(fract(b.y*9.)-.5)))*(.45+.7*b.x);}}}
 else if(uId==2){ // boue détrempée, mottes et creux
  float f=pf(uv+.05*pf(uv,4,3,9),4,7,3),m=pf(uv,14,4,5);vec3 w=pw(uv+.03*vec2(m,f),9,8);float mot=smoothstep(.5,.1,w.x);
  h=.45+.55*f+.22*mot*(.5+.5*m)+.10*m;float e=pf(uv,40,3,12);h+=.06*e;c=mix(vec3(.115,.085,.066),vec3(.235,.185,.150),smoothstep(.15,.85,h));c*=.88+.3*e;
  float k=cailloux(uv,19,.93,33,id);if(k>.05){h+=.16*k;c=mix(c,mix(vec3(.20,.175,.155),vec3(.32,.29,.26),id),.7);}
  float k2=cailloux(uv,52,.86,35,id);h+=.05*k2;c=mix(c,vec3(.25,.215,.19),.5*step(.05,k2));vec2 b=brins(uv,20,.8,.035,430,0.);h+=.10*b.x;c=mix(c,vec3(.24,.17,.11),.6*b.x);r=.62-.2*smoothstep(.5,.2,h);}
 else if(uId==3||uId==13){ // roche fracturée
  vec2 q=uv+.07*vec2(pf(uv,3,5,4),pf(uv,3,5,14));float f=pf(q,3,7,5),g=pf(uv,60,3,25),g2=pf(uv,22,5,26),cr=1.-abs(pf(q,4,5,64))*2.3;vec3 w=pw(q+.04*vec2(pf(uv,9,4,61),pf(uv,9,4,62)),uId==13?6:3,6),w2=pw(q+.05*f,11,16);
  float ma=smoothstep(-.08,.26,pf(uv,3,3,65)),mb=smoothstep(.02,.3,pf(uv,5,3,66)),fi=1.-(1.-smoothstep(0.,.034,w.y-w.x))*ma,fi2=1.-(1.-smoothstep(0.,.03,w2.y-w2.x))*mb;
  h=.40+.44*f+.18*w.z+.15*smoothstep(.3,1.,cr)-.20*(1.-fi)-.08*(1.-fi2)+.05*g+.09*g2;
  c=mix(vec3(.27,.245,.215),vec3(.52,.475,.41),smoothstep(-.4,.45,f+.45*g2+.3*(w.z-.5)));c*=(.62+.38*fi)*(.82+.18*fi2)*(.95+.4*g);c=mix(c,c*vec3(1.12,.98,.78),smoothstep(0.,.4,pf(uv,4,4,67))*.7);c=mix(c,vec3(.36,.36,.27),.45*smoothstep(.12,.34,pf(uv,9,5,44)));r=.86;}
 else if(uId==4){ // neige poudreuse
  float f=pf(uv,3,5,6),g=pf(uv,30,4,16);h=.5+.5*f+.07*g;c=vec3(.86,.875,.90)*(.97+.05*g);r=.62+.2*g;}
 else if(uId==5){ // sable ridé par le vent
  float w=pf(uv,2,4,7),x=uv.y*22.+w*5.+1.2*pf(uv,5,3,17);float s=.5+.5*sin(6.2831853*x);s=mix(s,pow(s,1.7),.6);float a=.35+.65*smoothstep(-.25,.35,pf(uv,3,3,27));float g=pf(uv,90,2,37);
  h=.35+.3*w+.33*s*a+.04*g;c=mix(vec3(.50,.335,.19),vec3(.70,.50,.31),.25+.6*s*a+.35*w)*(.94+.35*g);r=.93;}
 else if(uId==6){ // gravier et sable grossier
  float f=pf(uv,4,5,8);h=.25+.3*f;c=mix(vec3(.20,.19,.18),vec3(.30,.285,.27),.5+f)*(.9+.5*pf(uv,90,2,18));r=.85;
  for(int i=0;i<4;i++){float k=cailloux(uv+.17*float(i),14+i*13,.35+.1*float(i),40+i,id);float z=.25+.3*f+k*(.42-.08*float(i));if(k>.04&&z>h){h=z;c=mix(vec3(.17,.165,.16),vec3(.44,.42,.39),id)*(.6+.45*k);r=.78;}}}
 else if(uId==7){ // litière de feuilles
  float f=pf(uv,4,5,10);h=.15+.25*f;c=vec3(.085,.055,.03)*(1.+f);r=.85;
  for(int i=0;i<6;i++){vec3 b=feuille(uv+.19*float(i),7+i*2,.85,300+i*9);float z=b.x*.6+.06*float(i)+.15*f;if(b.x>.05&&z>h){h=z;vec3 k=mix(vec3(.26,.15,.055),vec3(.42,.27,.10),b.y);k=mix(k,vec3(.17,.20,.05),step(.72,b.y));k=mix(k,vec3(.12,.07,.035),step(b.y,.25));c=k*(.5+.6*b.x)*(1.-.35*b.z);r=.62;}}}
 else if(uId==8){ // vieil asphalte
  float f=pf(uv,3,5,11);h=.5+.05*f;c=mix(vec3(.105,.105,.11),vec3(.165,.16,.155),.5+f);for(int i=0;i<2;i++){float k=cailloux(uv,70+i*50,.3,60+i,id);h+=.06*k;c=mix(c,mix(vec3(.12),vec3(.30,.29,.27),id),.6*k);}
  vec2 q=uv+.05*vec2(pf(uv,5,4,71),pf(uv,5,4,72));vec3 w=pw(q,4,70);float cr=smoothstep(.035,.0,w.y-w.x)*smoothstep(-.1,.2,pf(uv,3,3,73));h-=.3*cr;c*=1.-.65*cr;r=.8;}
 else if(uId==9){ // terre battue caillouteuse
  float f=pf(uv,4,6,12),m=pf(uv,18,4,13);h=.35+.4*f+.12*m;c=mix(vec3(.27,.175,.10),vec3(.45,.32,.20),.5+.8*f)*(.92+.3*m);r=.92;
  for(int i=0;i<3;i++){float k=cailloux(uv+.2*float(i),15+i*16,.55+.05*float(i),80+i,id);float z=h+k*(.32-.08*float(i));if(k>.04){h=z;c=mix(vec3(.34,.25,.17),vec3(.55,.44,.32),id)*(.6+.45*k);r=.82;}}}
 else if(uId==10){ // écorce : plaques verticales
  vec2 q=vec2(uv.x,uv.y)+.035*vec2(pf(uv,6,4,91),pf(uv,4,4,92));vec3 w=pw(q*vec2(1.,1.),9,90);vec2 p2=q*vec2(12.,4.);float cr=0.;{ivec2 c0=ivec2(floor(p2));float a=9.,b=9.,k=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ivec2 z=c0+ivec2(i,j);ivec2 zz=ivec2(((z.x%12)+12)%12,((z.y%4)+4)%4);vec3 r2=h3(zz,93);float d=length((vec2(z)+r2.xy-p2)*vec2(1.,.8));if(d<a){b=a;a=d;k=r2.z;}else if(d<b)b=d;}cr=smoothstep(.0,.28,b-a);h=.15+.55*cr+.18*k;w.z=k;}
  float f=pf(uv*vec2(1.,1.),14,5,94);h+=.22*f;c=mix(vec3(.085,.062,.048),mix(vec3(.25,.185,.14),vec3(.33,.27,.225),w.z),cr)*(.85+.6*f);r=.92;}
 else if(uId==11){ // neige tassée et salie
  float f=pf(uv,4,6,20),m=pf(uv,22,4,21);h=.45+.45*f+.18*m;c=mix(vec3(.60,.61,.64),vec3(.84,.855,.885),smoothstep(.2,.65,h))*(.95+.12*m);r=.48;}
 else { // mousse
  float f=pf(uv,5,5,22);vec3 w=pw(uv+.02*f,16,23);h=.3+.4*f+.35*(1.-w.x)+.12*pf(uv,50,3,24);c=mix(vec3(.13,.15,.035),vec3(.34,.37,.10),smoothstep(.2,.9,h))*(.8+.35*w.z);r=.95;}
 h=clamp(h,0.,1.);}
`;
class Textures {
  static cache = new Map();
  /** Construit un tableau de textures (couleur+hauteur, normale+rugosité+creux) pour une liste de sols. */
  static async sols(noms, N) {
    const cle = noms.join() + N; if (this.cache.has(cle)) return this.cache.get(cle);
    for (const [k, t] of this.cache) { t.A.dispose(); t.N.dispose(); this.cache.delete(k); }
    const n = noms.length, A = new Uint8Array(N * N * 4 * n), B = new Uint8Array(N * N * 4 * n);
    const u = { uId: { value: 0 }, uH: { value: null }, uPx: { value: 1 / N }, uF: { value: 1 } };
    const pH = new Passe(GLSL_SOLS + 'void main(){vec3 c;float h,r;sol(v,c,h,r);o=vec4(h,r,0.,1.);}', u);
    const pC = new Passe(GLSL_SOLS + 'void main(){vec3 c;float h,r;sol(v,c,h,r);o=vec4(sqrt(clamp(c,0.,1.)),h);}', u);
    const pN = new Passe(`uniform sampler2D uH;uniform float uPx,uF;float H(vec2 d){return texture(uH,v+d*uPx).r;}
      void main(){vec2 c=texture(uH,v).rg;float x=H(vec2(1,0))-H(vec2(-1,0)),y=H(vec2(0,1))-H(vec2(0,-1));vec2 n=-vec2(x,y)*uF;n/=sqrt(1.+dot(n,n));
      float b=0.;for(int i=0;i<12;i++){float a=float(i)*2.399,r=2.+float(i)*1.3;b+=max(0.,H(vec2(cos(a),sin(a))*r)-c.x);}o=vec4(n*.5+.5,c.y,clamp(1.-b*.42,.25,1.));}`, u);
    const rH = cible(N, N, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
    const r8 = cible(N, N, { type: THREE.UnsignedByteType });
    for (let i = 0; i < n; i++) {
      u.uId.value = SOLS.indexOf(noms[i]); u.uF.value = (N / 1024) * ({ neige: 9, sable: 11, roche: 17, basalte: 17, boue: 15, ecorce: 12, asphalte: 8 }[noms[i]] ?? 12);
      pH.rendre(rH); pC.rendre(r8); moteur.readRenderTargetPixels(r8, 0, 0, N, N, A.subarray(i * N * N * 4, (i + 1) * N * N * 4));
      u.uH.value = rH.texture; pN.rendre(r8); moteur.readRenderTargetPixels(r8, 0, 0, N, N, B.subarray(i * N * N * 4, (i + 1) * N * N * 4)); u.uH.value = null;
      await souffle();
    }
    rH.dispose(); r8.dispose(); [pH, pC, pN].forEach(p => p.mat.dispose()); moteur.setRenderTarget(null);
    const tab = d => { const t = new THREE.DataArrayTexture(d, N, N, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(8, moteur.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t; };
    const res = { A: tab(A), N: tab(B), moyenne: moyennes(A, N, n) }; this.cache.set(cle, res); return res;
  }
  /** Petite texture de bruit répétable, lue partout dans les shaders. */
  static bruit() {
    if (this._b) return this._b; const N = 256, r = cible(N, N, { type: THREE.UnsignedByteType }), d = new Uint8Array(N * N * 4);
    new Passe(GLSL_BRUIT + 'void main(){o=vec4(pf(v,4,6,1),pf(v,8,5,20),pf(v,16,4,40),pf(v,64,2,60))*.75+.5;}').rendre(r); moteur.readRenderTargetPixels(r, 0, 0, N, N, d); r.dispose(); moteur.setRenderTarget(null);
    return this._b = texture(d, N, N, THREE.RGBAFormat, THREE.UnsignedByteType, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 });
  }
}
function moyennes(A, N, n) { const out = []; for (let l = 0; l < n; l++) { const s = [0, 0, 0]; let k = 0; for (let i = 0; i < N * N; i += 97) { const o = (l * N * N + i) * 4; for (let c = 0; c < 3; c++) s[c] += (A[o + c] / 255) ** 2; k++; } out.push(new V3(...s.map(x => x / k))); } return out; }

/* ── textures dessinées au trait : branches, feuilles, herbes (avec transparence) ── */
function dessin(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); fn(x, w, h);
  const im = x.getImageData(0, 0, w, h), alpha = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) alpha[i] = im.data[i * 4 + 3];
  // on étale la couleur sous les zones transparentes pour éviter les bords sombres
  const s = document.createElement('canvas'), y = s.getContext('2d'); x.globalCompositeOperation = 'destination-over';
  for (let k = 2; k <= 128; k *= 2) { s.width = Math.max(1, w / k); s.height = Math.max(1, h / k); y.drawImage(c, 0, 0, s.width, s.height); for (let r = 0; r < 3; r++) x.drawImage(s, 0, 0, w, h); }
  const f = x.getImageData(0, 0, w, h).data; for (let i = 0; i < w * h; i++) f[i * 4 + 3] = alpha[i];
  // ligne 0 = bas de l'image
  const d = new Uint8Array(w * h * 4); for (let j = 0; j < h; j++) d.set(f.subarray((h - 1 - j) * w * 4, (h - j) * w * 4), j * w * 4);
  return texture(d, w, h, THREE.RGBAFormat, THREE.UnsignedByteType, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: Math.min(4, moteur.capabilities.getMaxAnisotropy()) });
}
const hsl = (h, s, l) => `hsl(${h} ${s}% ${l}%)`;
