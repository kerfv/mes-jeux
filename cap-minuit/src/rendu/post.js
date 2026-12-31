// La finition de l'image : halo lumineux, contraste cinéma, vignette, flou de vitesse.
import * as T from 'three';
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const BAS = `varying vec2 u;uniform sampler2D t;uniform vec2 p;uniform float seuil;
vec3 s(vec2 o){vec3 c=min(texture2D(t,u+o*p).rgb,vec3(14.));if(seuil>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(seuil*.45,seuil*1.6,l);}return c;}
void main(){vec3 c=s(vec2(0.))*.25+(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.125+(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,-2.))+s(vec2(0.,2.)))*.0625;gl_FragColor=vec4(c,1.);}`;
const HAUT = `varying vec2 u;uniform sampler2D t,b;uniform vec2 p;uniform float k;void main(){vec3 c=texture2D(t,u).rgb*4.;c+=(texture2D(t,u+vec2(p.x,0.)).rgb+texture2D(t,u-vec2(p.x,0.)).rgb+texture2D(t,u+vec2(0.,p.y)).rgb+texture2D(t,u-vec2(0.,p.y)).rgb)*2.;c+=texture2D(t,u+p).rgb+texture2D(t,u-p).rgb+texture2D(t,u+vec2(p.x,-p.y)).rgb+texture2D(t,u+vec2(-p.x,p.y)).rgb;gl_FragColor=vec4(texture2D(b,u).rgb+c/16.*k,1.);}`;
const FIN = `varying vec2 u;uniform sampler2D t,b;uniform float uT,vit,choc,expo,noir,flou;uniform vec2 centre;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 ton(vec3 x){x*=expo;vec3 a=x*(x+.0245786)-.000090537,b=x*(.983729*x+.432951)+.238081;return a/b;}
void main(){
  vec2 q=u-centre;float r=length(q*vec2(1.,.8));vec3 c;
  if(vit>.01){c=vec3(0.);float j=h(gl_FragCoord.xy+uT);for(int i=0;i<7;i++){float k=1.-(float(i)+j)*.0085*vit*smoothstep(.12,.75,r);c+=texture2D(t,centre+q*k).rgb;}c/=7.;}else c=texture2D(t,u).rgb;
  if(flou>.01){vec3 f=vec3(0.);for(int i=0;i<12;i++){float a=float(i)*2.4,m=sqrt(float(i)/12.)*.012*flou;f+=min(texture2D(t,u+vec2(cos(a),sin(a)*1.6)*m).rgb,vec3(5.));}c=mix(c,f/12.,min(flou,1.));}
  vec3 g=texture2D(b,u).rgb;c+=g*.17;
  float ab=.0014*(r+choc*3.);c.r=mix(c.r,texture2D(t,centre+q*(1.+ab*2.)).r+g.r*.17,.5*step(vit,.5)*step(flou,.01));
  c=ton(c);
  c=mix(vec3(dot(c,vec3(.25,.65,.1))),c,1.12);c+=vec3(.0015,.003,.009)*(1.-c);
  c*=1.-.42*smoothstep(.35,.95,length(u-.5)*1.25);
  c=pow(max(c,0.),vec3(1./2.2));c+=(h(gl_FragCoord.xy+fract(uT)*77.)-.5)*.022;
  gl_FragColor=vec4(c*(1.-noir)+choc*vec3(.35,.2,.1),1.);
}`;
export class Post {
  constructor(r) {
    this.r = r; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); this.q = new T.Mesh(g); this.q.frustumCulled = false; this.sc = new T.Scene(); this.sc.add(this.q);
    const m = (f, u) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false }), v = (x) => ({ value: x });
    this.bas = m(BAS, { t: v(null), p: v(new T.Vector2()), seuil: v(0) }); this.haut = m(HAUT, { t: v(null), b: v(null), p: v(new T.Vector2()), k: v(1) });
    this.fin = m(FIN, { t: v(null), b: v(null), uT: v(0), vit: v(0), choc: v(0), expo: v(1.25), noir: v(0), flou: v(0), centre: v(new T.Vector2(0.5, 0.5)) }); this.u = this.fin.uniforms;
  }
  taille(w, h, ech) {
    this.sceneRT?.dispose(); this.d?.forEach((x) => x.dispose()); this.m?.forEach((x) => x.dispose()); const o = { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter };
    this.sceneRT = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: ech }); this.d = []; this.m = []; let a = w >> 1, b = h >> 1; for (let i = 0; i < 6 && a > 6 && b > 6; i++) { this.d.push(new T.WebGLRenderTarget(a, b, o)); this.m.push(new T.WebGLRenderTarget(a, b, o)); a >>= 1; b >>= 1; }
  }
  passe(mat, cible) { this.q.material = mat; this.r.setRenderTarget(cible); this.r.render(this.sc, this.cam); }
  rendre(scene, camera, t) {
    const r = this.r; r.setRenderTarget(this.sceneRT); r.clear(); r.render(scene, camera); let src = this.sceneRT;
    for (const [i, c] of this.d.entries()) { this.bas.uniforms.t.value = src.texture; this.bas.uniforms.p.value.set(1 / src.width, 1 / src.height); this.bas.uniforms.seuil.value = i ? 0 : 0.8; this.passe(this.bas, c); src = c; }
    const n = this.d.length; let p = this.d[n - 1]; for (let i = n - 2; i >= 0; i--) { this.haut.uniforms.t.value = p.texture; this.haut.uniforms.b.value = this.d[i].texture; this.haut.uniforms.p.value.set(1 / p.width, 1 / p.height); this.haut.uniforms.k.value = 0.92; this.passe(this.haut, this.m[i]); p = this.m[i]; }
    this.u.t.value = this.sceneRT.texture; this.u.b.value = p.texture; this.u.uT.value = t % 100; this.passe(this.fin, null);
  }
}
