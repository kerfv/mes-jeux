// Chemin : ruban de chevrons trace sur la neige, qui ouvre la voie et ramene en piste quand on s'en ecarte.
import { T, HEAD, LIGHT, ss, damp } from './noyau.js';
import { mat } from './monde.js';
import { lisse, trace } from './decors.js';

const NB = 62, PAS = 2.7, COL = 5, DEMI = 1.2; // rangs, ecart (m), points en travers, demi-largeur (m)
export class Chemin {
  constructor(sol) {
    this.sol = sol; const g = this.g = new T.BufferGeometry(), n = NB * COL, I = []; this.P = new Float32Array(n * 3); this.A = new Float32Array(n * 2); this.i0 = -1; this.ec = 0;
    for (const [k, a, s] of [['position', this.P, 3], ['aA', this.A, 2]]) { const b = new T.BufferAttribute(a, s); b.setUsage(T.DynamicDrawUsage); g.setAttribute(k, b); } for (let q = 0; q < NB - 1; q++) for (let j = 0; j < COL - 1; j++) { const a = q * COL + j, b = a + COL; I.push(a, b, a + 1, a + 1, b, b + 1); } g.setIndex(I);
    this.u = { uO: { value: 0 }, uS: { value: 0 }, uFin: { value: 1e6 } }; // aA : distance sur la piste, position en travers
    this.mesh = new T.Mesh(g, mat({ uniforms: this.u, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -18,
      vertexShader: HEAD + 'attribute vec2 aA;varying vec2 vA;varying vec3 vW;void main(){vA=aA;float d=distance(uCam,position);vec3 p=position+vec3(0.,.03+min(d*.0045,.7),0.);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
      fragmentShader: HEAD + LIGHT + `varying vec2 vA;varying vec3 vW;uniform float uO,uS,uFin;void main(){float d=vA.x-uS,x=abs(vA.y);float o=smoothstep(4.,13.,d)*smoothstep(160.,105.,d)*smoothstep(0.,6.,uFin-vA.x);if(o<=0.)discard;
        float p=(vA.x+x*2.1)/6.2-uTime*1.5,w=fwidth(vA.x+x*2.1)/6.2,f=fract(p),c=smoothstep(.0,.06+w,f)*smoothstep(.56+w,.5,f);c=mix(c,.52,smoothstep(.25,.7,w));
        float b=smoothstep(1.,.80,x);vec4 m=macro(vW.xz);float v=m.w*ombre(vW,vec3(0.,1.,0.));float gr=texture2D(tD,vW.xz*.9).x;
        vec3 a=mix(vec3(.80,.10,.055),vec3(.90,.055,.02),c);vec3 q=a*(uSunCol*v*max(uSunDir.y,.3)*1.2+uAmb*1.5+.22+.25*uNight)+vec3(.9,.16,.07)*c*(.10+.2*uNight);
        gl_FragColor=vec4(brume(q,vW),clamp(b*o*(mix(.26,.92,c)+gr*.08),0.,1.)*uO);}` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; this.o = {};
  }
  rang(k, q, d, L) {
    let e = 0, p = 0; if (this.ec) { const u = (d - this.s - 6) / 96; e = this.ec * (1 - ss(0, 1, u)); if (u > 0 && u < 1) p = -this.ec * 6 * u * (1 - u) / 96; } const o = lisse(k, Math.min(d, L), 0, this.o), n = Math.hypot(1, p), lx = -(o.dz + o.dx * p) / n, lz = (o.dx - o.dz * p) / n;
    for (let j = 0; j < COL; j++) { const w = j / (COL - 1) * 2 - 1, v = q * COL + j, x = o.x - o.dz * e + lx * w * DEMI, z = o.z + o.dx * e + lz * w * DEMI; this.P[v * 3] = x; this.P[v * 3 + 1] = this.sol(x, z); this.P[v * 3 + 2] = z; this.A[v * 2] = d; this.A[v * 2 + 1] = w; }
  }
  // s : avancee du skieur, lat : ecart, large : ecart au-dela duquel le ruban repart des skis pour ramener en piste
  maj(k, s, lat, large, visible, dt) {
    const u = this.u; u.uS.value = s; u.uO.value = damp(u.uO.value, visible ? 1 : 0, 5, dt); this.mesh.visible = u.uO.value > .02; if (!this.mesh.visible) { this.i0 = -1; return; }
    const a = ss(large, large + 12, Math.abs(lat)); this.s = s; this.ec = a > 0 || Math.abs(this.ec) > .3 ? damp(this.ec, lat * a, 9, dt) : 0; const i0 = Math.max(0, Math.floor((s + 2) / PAS)), L = trace(k).fin; u.uFin.value = L;
    let de = 0; const av = i0 - this.i0; if (!this.ec && !this.dev && this.k === k && av >= 0 && av < NB) { if (!av) return; this.P.copyWithin(0, av * COL * 3); this.A.copyWithin(0, av * COL * 2); de = NB - av; } this.k = k; this.i0 = i0; this.dev = this.ec !== 0;
    for (let q = de; q < NB; q++) this.rang(k, q, (i0 + q) * PAS, L); this.g.attributes.position.needsUpdate = this.g.attributes.aA.needsUpdate = true;
  }
}
