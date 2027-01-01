// Rendu : ambiances lumineuses, HDR, halo, rayons, flou de vitesse, etalonnage.
import { T, U, clamp } from './noyau.js';
import { passe, QV } from './monde.js';

export const AMB = {
  matin: { nom: 'Matin', dir: [-.76, .385, -.50], sun: [2.05, 1.76, 1.38], amb: [.20, .33, .60], gnd: [.24, .30, .42], zen: [.055, .165, .47], hor: [.30, .50, .82], fog: [.50, .66, .90], glow: [.62, .50, .33], mist: [.80, .87, .97], haze: 4.6e-5, dm: 1.15e-3, my: 1395, night: 0, warm: 0, exp: .66, rays: .35 },
  soir: { nom: 'Coucher', dir: [-.60, .185, -.78], sun: [2.25, 1.12, .50], amb: [.25, .29, .52], gnd: [.27, .22, .27], zen: [.075, .125, .34], hor: [.52, .37, .44], fog: [.70, .45, .42], glow: [1.35, .60, .20], mist: [.86, .60, .55], haze: 5.4e-5, dm: 1.5e-3, my: 1400, night: 0, warm: 1, exp: .70, rays: .7 },
  nuit: { nom: 'Nuit', dir: [-.62, .60, -.52], sun: [.30, .37, .52], amb: [.040, .065, .135], gnd: [.030, .042, .075], zen: [.0035, .008, .026], hor: [.016, .032, .075], fog: [.022, .038, .078], glow: [.03, .04, .06], mist: [.05, .075, .13], haze: 4.6e-5, dm: 1.2e-3, my: 1395, night: 1, warm: 1, exp: 1.6, rays: .15 },
};
export let expo = .8, rayons = .4;
export function ambiance(k) {
  const a = AMB[k]; U.uSunDir.value.set(...a.dir).normalize(); U.uSunCol.value.set(...a.sun); U.uAmb.value.set(...a.amb); U.uGnd.value.set(...a.gnd); U.uZen.value.set(...a.zen); U.uHor.value.set(...a.hor); U.uFog.value.set(...a.fog); U.uGlow.value.set(...a.glow); U.uMistCol.value.set(...a.mist);
  U.uHaze.value = a.haze; U.uMist.value = a.dm; U.uMistY.value = a.my; U.uNight.value = a.night; U.uWarm.value = a.warm; expo = a.exp; rayons = a.rays; U.uLampI.value = a.night ? 1.5 : 0;
}

const F = (fs, un) => new T.ShaderMaterial({ vertexShader: QV, fragmentShader: 'precision highp float;varying vec2 vU;' + fs, uniforms: un, depthTest: false, depthWrite: false });
export class Post {
  constructor(r, samples) {
    this.r = r; const o = { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false };
    this.rt = new T.WebGLRenderTarget(4, 4, { ...o, samples, depthBuffer: true }); this.d = []; this.u = []; for (let i = 0; i < 5; i++) { this.d.push(new T.WebGLRenderTarget(4, 4, { ...o, depthBuffer: false })); this.u.push(new T.WebGLRenderTarget(4, 4, { ...o, depthBuffer: false })); } this.g = [0, 1].map(() => new T.WebGLRenderTarget(4, 4, { ...o, depthBuffer: false }));
    this.mB = F(`uniform sampler2D t;uniform vec2 x;uniform float k;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.);c+=min(texture2D(t,vU+o*x).rgb,vec3(30.));}c*=.25;if(k>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(k,k*1.9,l);}gl_FragColor=vec4(c,1.);}`, { t: { value: null }, x: { value: new T.Vector2() }, k: { value: 0 } });
    this.mU = F(`uniform sampler2D t,b;uniform vec2 x;void main(){vec3 c=texture2D(b,vU).rgb*4.;for(int i=0;i<8;i++){float a=float(i)*.7854;c+=texture2D(b,vU+vec2(cos(a),sin(a))*x*1.4).rgb*1.5;}gl_FragColor=vec4(texture2D(t,vU).rgb+c/16.*.85,1.);}`, { t: { value: null }, b: { value: null }, x: { value: new T.Vector2() } });
    this.mR = F(`uniform sampler2D t;uniform vec2 s;uniform float l;void main(){vec2 d=(s-vU)*l/20.;vec2 p=vU+d*fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5);vec3 c=vec3(0.);float w=1.,q=0.;for(int i=0;i<20;i++){c+=min(texture2D(t,p).rgb,vec3(6.))*w;q+=w;w*=.95;p+=d;}gl_FragColor=vec4(c/q,1.);}`, { t: { value: null }, s: { value: new T.Vector2() }, l: { value: 1 } });
    this.mC = F(`uniform sampler2D t,b,g;uniform float e,v,ti,ra,nu,fl;uniform vec3 gl;uniform vec2 px,ce;
      // lineaire jusqu'a .5 puis epaule douce : garde le modele dans les blancs de la neige
      vec3 tm(vec3 x){x*=e;vec3 h=.5+.5*tanh((x-.5)/.5);return mix(x,h,step(.5,x));}
      void main(){vec2 d=vU-ce;float r2=dot(d,d);vec3 c=vec3(0.);
        if(v>.01){float k=v*smoothstep(.03,.42,r2);float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5);for(int i=0;i<7;i++){float s=(float(i)+j)/7.;c+=texture2D(t,vU-d*k*s*.16).rgb;}c/=7.;}else c=texture2D(t,vU).rgb;
        {vec3 a=texture2D(t,vU+vec2(px.x,0.)).rgb,q=texture2D(t,vU-vec2(px.x,0.)).rgb,s=texture2D(t,vU+vec2(0.,px.y)).rgb,u=texture2D(t,vU-vec2(0.,px.y)).rgb;vec3 lo=min(min(a,q),min(s,u)),hi=max(max(a,q),max(s,u));c=clamp(c+(c-(a+q+s+u)*.25)*.7*(1.-smoothstep(.0,.25,v*r2*4.)),min(lo,c)*.94,max(hi,c)*1.04);} // nettete, sans liseres
        c+=texture2D(b,vU).rgb*.055;c+=texture2D(g,vU).rgb*gl*ra;
        c=tm(c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.14-.08*nu);c=mix(c,c*c*(3.-2.*c),.3);c+=vec3(-.008,.0,.014)*(1.-l)*(1.-nu);
        vec2 w=vU-.5;c*=1.-dot(w,w)*.42;c=mix(c,vec3(1.),fl);
        c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));c+=(fract(sin(dot(gl_FragCoord.xy+ti,vec2(12.98,78.2)))*43758.5)-.5)/170.;gl_FragColor=vec4(c,1.);}`,
      { t: { value: null }, b: { value: null }, g: { value: null }, e: { value: 1 }, v: { value: 0 }, ti: { value: 0 }, ra: { value: 0 }, nu: { value: 0 }, fl: { value: 0 }, gl: { value: new T.Vector3() }, px: { value: new T.Vector2() }, ce: { value: new T.Vector2(.5, .5) } });
  }
  size(w, h) { this.rt.setSize(w, h); let a = w, b = h; for (let i = 0; i < 5; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.d[i].setSize(a, b); this.u[i].setSize(a, b); if (i === 1) this.g.forEach(t => t.setSize(a, b)); } }
  rendre(scene, cam, vitesse, flash = 0) {
    const r = this.r; r.setRenderTarget(this.rt); r.clear(); r.render(scene, cam);
    let src = this.rt; this.mB.uniforms.k.value = 1.15; for (let i = 0; i < 5; i++) { this.mB.uniforms.t.value = src.texture; this.mB.uniforms.x.value.set(.5 / this.d[i].width, .5 / this.d[i].height); passe(r, this.mB, this.d[i]); this.mB.uniforms.k.value = 0; src = this.d[i]; }
    let b = this.d[4]; for (let i = 3; i >= 0; i--) { this.mU.uniforms.t.value = this.d[i].texture; this.mU.uniforms.b.value = b.texture; this.mU.uniforms.x.value.set(1 / b.width, 1 / b.height); passe(r, this.mU, this.u[i]); b = this.u[i]; }
    const L = U.uSunDir.value, f = new T.Vector3(); cam.getWorldDirection(f); const p = L.clone().multiplyScalar(1e4).add(cam.position).project(cam), dev = clamp(f.dot(L) * 1.6 - .45);
    const c = this.mC.uniforms; c.ra.value = 0;
    if (dev > 0 && rayons > 0) { const s = this.mR.uniforms; s.s.value.set(p.x * .5 + .5, p.y * .5 + .5); s.t.value = this.d[1].texture; s.l.value = .75; passe(r, this.mR, this.g[0]); s.t.value = this.g[0].texture; s.l.value = .25; passe(r, this.mR, this.g[1]); c.ra.value = dev * rayons * .55; }
    c.t.value = this.rt.texture; c.b.value = b.texture; c.g.value = this.g[1].texture; c.e.value = expo; c.v.value = vitesse; c.ti.value = (U.uTime.value * 60) % 100; c.nu.value = U.uNight.value; c.fl.value = flash; c.px.value.set(1 / this.rt.width, 1 / this.rt.height); c.gl.value.copy(U.uSunCol.value).multiplyScalar(.5);
    passe(r, this.mC, null);
  }
}
