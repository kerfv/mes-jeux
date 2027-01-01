// Avalanche : un front de neige qui devale la piste derriere le skieur. Volume de volutes tenues au sol, dessinees en panneaux.
import { T, HEAD, LIGHT, altitude, clamp, lerp, ss, rng } from './noyau.js';
import { mat } from './monde.js';
import { trace, lisse } from './decors.js';

export class Avalanche {
  constructor(sol, n = 230) {
    this.sol = sol; this.n = n; const r = rng(515), g = this.g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.setIndex(q.index); g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    this.P = new Float32Array(n * 4); this.F = new Float32Array(n * 4); const a = this.aP = new T.InstancedBufferAttribute(this.P, 4), f = this.aF = new T.InstancedBufferAttribute(this.F, 4); a.setUsage(T.DynamicDrawUsage); f.setUsage(T.DynamicDrawUsage); g.setAttribute('iP', a); g.setAttribute('iF', f); g.instanceCount = 0;
    // chaque volute : ecart lateral, profondeur derriere le front, hauteur, taille, phase, allure
    this.L = Array.from({ length: n }, (_, i) => { const p = Math.pow(r(), 1.5), u = r() * 2 - 1; return { u, p, h: r(), t: r(), ph: r() * 6.28, v: .6 + r() * .8, av: i % 5 === 0 }; });
    this.mesh = new T.Mesh(g, mat({ transparent: true, depthWrite: false, vertexShader: HEAD + LIGHT + `attribute vec4 iP;attribute vec4 iF;varying vec2 vU;varying vec3 vC,vS,vW;varying float vA,vF,vH,vG;void main(){vW=iP.xyz;vec4 v=viewMatrix*vec4(iP.xyz,1.);float c=cos(iF.x),s=sin(iF.x);v.xy+=mat2(c,-s,s,c)*position.xy*iP.w;gl_Position=projectionMatrix*v;vG=(inverse(viewMatrix)*v).y-iF.w;vU=uv;vA=iF.y*smoothstep(1.,7.,-v.z);vF=iF.x*.159;vH=iF.z;
        vec3 L=normalize((viewMatrix*vec4(uSunDir,0.)).xyz);vS=vec3(mat2(c,s,-s,c)*L.xy,L.z);float sol=macro(iP.xz).w;vec3 a=uSunCol*sol;vC=a;}`,
      fragmentShader: HEAD + LIGHT + `varying vec2 vU;varying vec3 vC,vS,vW;varying float vA,vF,vH,vG;void main(){vec2 u=vU-.5;float r=length(u)*2.;if(r>1.)discard;vec2 d=vec2(cos(vF*9.),sin(vF*7.))*2.;float t=texture2D(tD,u*.55+d).x+texture2D(tD,u*1.5+d.yx).x*.55;float a=smoothstep(.98,.42,r+t*.42);a*=smoothstep(1.,.72,r)*smoothstep(-.4,2.2,vG);if(a<.01)discard;
        vec3 n=normalize(vec3(u*2.2+vec2(t*.35),sqrt(max(.05,1.-r*r))));float l=clamp(dot(n,vS)*.75+.30,0.,1.);vec3 c=vec3(.90,.93,.97)*(vC*l*l*.95+uAmb*mix(.55,1.25,vH)*(.8+.4*n.y)+uGnd*.25)*(.78+.34*t);gl_FragColor=vec4(brume(c,vW),a*vA);}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; this.mesh.visible = false; this.actif = false; this.o = {}; this.s = -1e4;
  }
  depart(k) { this.k = k; this.s = -46; this.v = 0; this.actif = true; this.mesh.visible = true; this.go = false; this.t = 0; }
  cacher() { this.actif = false; this.mesh.visible = false; this.s = -1e4; }
  partez() { this.go = true; this.v = 7; }
  // js, vj : avancee et vitesse du joueur. Elle suit la pente comme une coulee, durcit au fil de la piste, se rapproche quand il s'echappe et laisse une chance quand elle le touche presque.
  pas(dt, js, vj) {
    if (!this.actif) return; this.t += dt; if (!this.go) return; const L = trace(this.k).fin, e = js - this.s, av = clamp(js / L), s = Math.max(0, this.s), a = lisse(this.k, s, 0, this.o), h0 = altitude(a.x - a.dx * 12, a.z - a.dz * 12), h1 = altitude(a.x + a.dx * 26, a.z + a.dz * 26), p = clamp((h0 - h1) / 38, -.05, .8), n = 1 / Math.sqrt(1 + p * p);
    const kd = lerp(.0066, .0046, Math.min(1, av * 1.25)) / (this.dur || 1), el = e > 44 ? 1 - .62 * ss(44, 108, e) : e < 24 ? 1 + .75 * (1 - Math.max(0, e) / 24) : 1; let ac = 9.81 * p * n - .034 * 9.81 * n - kd * el * this.v * this.v; if (this.v < 7.5) ac += 2.9; if (e > 82) ac += (e - 82) * .035; if (this.v > vj + 7 && e < 60) ac -= (this.v - vj - 7) * 1.2;
    this.v = Math.max(3, this.v + ac * dt); if (this.s < L + 30) this.s += this.v * dt;
  }
  dessine(dt, cam) {
    if (!this.actif) return; const { P, F, L } = this, demi = 46; let n = 0; const tri = []; const S = this.s;
    L.forEach((a, i) => { const roule = (this.t * a.v * .9 + a.ph) % 6.2832, u = a.u * demi, bord = 1 - a.u * a.u * .55, pr = a.av ? -2 + a.p * 5 : a.p * 34 + 1.5 * Math.sin(this.t * 1.7 + a.ph), s = S - pr - (1 - bord) * 14, o = lisse(this.k, Math.max(0, s), u, this.o), rec = Math.min(0, s), x = o.x + o.dx * rec, z = o.z + o.dz * rec, dx = x - cam.x, dz = z - cam.z, d = Math.hypot(dx, dz); if (d > 520) return;
      const haut = bord * ss(-3, 13, pr) * (9 + 13 * a.h) * (.8 + .2 * Math.sin(roule)), t = a.av ? 2.2 + a.t * 3 : (6.5 + a.t * 9) * (.75 + .5 * ss(0, 20, pr)) * bord; tri.push([d, x, this.sol(x, z) + (a.av ? .4 + Math.abs(Math.sin(this.t * 4 * a.v + a.ph)) * 1.7 : haut * a.h + t * .16), z, t, roule * .35 + a.ph, a.av ? .8 : .93, clamp(a.h * .8 + .2), this.sol(x, z)]); });
    tri.sort((a, b) => b[0] - a[0]); for (const q of tri) { P.set([q[1], q[2], q[3], q[4]], n * 4); F.set([q[5], q[6], q[7], q[8]], n * 4); n++; } this.g.instanceCount = n; this.aP.needsUpdate = this.aF.needsUpdate = true;
  }
}
