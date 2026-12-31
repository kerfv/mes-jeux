// Ce que tous les effets partagent : couleurs du ciel, brume, textures de bruit.
import * as T from 'three';
import { TAILLE } from '../monde/plan.js';

// Bruit qui se répète sans couture, rangé dans une texture (bien plus rapide que de le calculer à l'écran)
function textureBruit() {
  const N = 256, d = new Uint8Array(N * N * 4), g = (s) => { const t = new Float32Array(N * N); let a = s; for (let i = 0; i < t.length; i++) { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; t[i] = ((a >>> 8) & 0xffff) / 65535; } return t; };
  const G = [g(1), g(77), g(991)], v = (t, x, y, p) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, w = y - j; u = u * u * u * (u * (u * 6 - 15) + 10); w = w * w * w * (w * (w * 6 - 15) + 10); const q = (a, b) => t[(((b % p) + p) % p) * N + (((a % p) + p) % p)]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - w) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * w; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (y * N + x) * 4; let a = 0, b = 0, m = 0.5; for (let o = 0; o < 6; o++) { const p = 4 << o, f = p / N; a += m * v(G[0], x * f, y * f, p); b += m * v(G[1], x * f, y * f, p); m *= 0.5; } d[k] = a * 255; d[k + 1] = b * 255; d[k + 2] = G[2][y * N + x] * 255; d[k + 3] = 255; }
  const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
// Petites vagues : la pente de la surface en x et z
function textureVagues() {
  const N = 256, h = new Float32Array(N * N), on = []; let s = 5; const r = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 60; i++) { const k = 2 + Math.floor(Math.pow(r(), 1.6) * 26), a = r() * 6.283; on.push([Math.round(Math.cos(a) * k), Math.round(Math.sin(a) * k), r() * 6.28, 1 / Math.pow(k, 0.95)]); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; for (const [a, b, p, m] of on) { const q = Math.sin(((a * x + b * y) / N) * 6.2832 + p); v += m * (1 - Math.abs(q)) * 1.4 + m * q * 0.4; } h[y * N + x] = v; }
  const d = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (y * N + x) * 4, dx = h[y * N + ((x + 1) % N)] - h[y * N + ((x + N - 1) % N)], dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]; d[k] = Math.max(0, Math.min(255, 128 + dx * 190)); d[k + 1] = Math.max(0, Math.min(255, 128 + dy * 190)); d[k + 2] = 128 + h[y * N + x] * 20; d[k + 3] = 255; }
  const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
const c3 = (r, g, b) => new T.Vector3(r, g, b);
export const U = {
  uT: { value: 0 }, uZenith: { value: c3() }, uMilieu: { value: c3() }, uHorizon: { value: c3() }, uLueur: { value: c3() }, uAstre: { value: c3(0, 1, 0) }, uAstreCol: { value: c3() }, uAmbiant: { value: c3() }, uNuageBas: { value: c3() }, uNuageHaut: { value: c3() },
  uNuit: { value: 1 }, uBrume: { value: 1 / 9000 }, uPluie: { value: 0 }, uEclair: { value: 0 }, uCouv: { value: 0.5 }, uLumieres: { value: null }, uCarte: { value: null }, uBruit: { value: null }, uVagues: { value: null }, uLeds: { value: Array.from({ length: 8 }, () => c3()) }, uEchelle: { value: 900 }, uMini: { value: 1.6 }, uMiroir: { value: 0 },
};
export function preparerTextures() { U.uBruit.value = textureBruit(); U.uVagues.value = textureVagues(); }

export const COMMUN = /* glsl */`
uniform float uT,uNuit,uBrume,uPluie,uEclair,uCouv;
uniform vec3 uZenith,uMilieu,uHorizon,uLueur,uAstre,uAstreCol,uAmbiant,uNuageBas,uNuageHaut;
uniform sampler2D uLumieres,uBruit;
const float TAILLE=${TAILLE}.;
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 h32(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
vec2 plan(vec2 xz){return xz/TAILLE+.5;}
vec3 ville(vec2 xz,float lod){return textureLod(uLumieres,plan(xz),lod).rgb;}
vec3 ciel(vec3 d){
  float h=max(d.y,0.);
  vec3 c=mix(uHorizon,uMilieu,smoothstep(0.,.2,h));
  c=mix(c,uZenith,smoothstep(.14,.8,h));
  float s=max(dot(d,uAstre),0.);
  c+=uAstreCol*(pow(s,6.)*.05+pow(s,40.)*.16)*(1.-uCouv*.5);
  c+=uLueur*exp(-h*11.);
  return c+uEclair*vec3(.35,.4,.6)*(.3+.7*exp(-h*3.));
}
vec3 brume(vec3 col,vec3 pos){
  vec3 d=pos-cameraPosition;float l=length(d);
  float f=1.-exp(-pow(l*uBrume,1.35)*exp(-max(min(pos.y,cameraPosition.y),0.)/900.));
  d.y=max(d.y,0.);return mix(col,ciel(normalize(d+vec3(0.,1e-4,0.))),f);
}
float extinction(float l){return exp(-pow(l*uBrume,1.35)*.75);}
`;
export const mat = (vs, fs, uniforms = {}, o = {}) => new T.ShaderMaterial({ vertexShader: COMMUN + vs, fragmentShader: COMMUN + fs, uniforms: { ...U, ...uniforms }, ...o });

// Ambiances du ciel
export const AMBIANCES = {
  nuit: { nom: 'Nuit claire', zenith: [0.0035, 0.007, 0.03], milieu: [0.008, 0.028, 0.115], horizon: [0.05, 0.062, 0.098], lueur: [0.075, 0.05, 0.034], astre: [0.55, 0.42, 0.72], astreCol: [0.5, 0.62, 0.95], ambiant: [0.028, 0.036, 0.062], bas: [0.24, 0.15, 0.085], haut: [0.05, 0.065, 0.11], nuit: 1, brume: 1 / 9500, couv: 0.5, pluie: 0 },
  crepuscule: { nom: 'Crépuscule', zenith: [0.03, 0.05, 0.2], milieu: [0.26, 0.17, 0.34], horizon: [1.05, 0.42, 0.24], lueur: [0.35, 0.13, 0.05], astre: [-0.92, 0.075, -0.38], astreCol: [2.6, 1.05, 0.45], ambiant: [0.17, 0.14, 0.24], bas: [1.25, 0.42, 0.26], haut: [0.3, 0.19, 0.36], nuit: 0.8, brume: 1 / 10500, couv: 0.55, pluie: 0 },
  orage: { nom: 'Orage', zenith: [0.006, 0.009, 0.02], milieu: [0.018, 0.025, 0.045], horizon: [0.075, 0.075, 0.085], lueur: [0.12, 0.075, 0.045], astre: [0.3, 0.8, 0.5], astreCol: [0.07, 0.08, 0.12], ambiant: [0.03, 0.034, 0.05], bas: [0.13, 0.085, 0.055], haut: [0.02, 0.025, 0.04], nuit: 1.1, brume: 1 / 5200, couv: 0.95, pluie: 1 },
};
export function appliquerAmbiance(a) {
  U.uZenith.value.set(...a.zenith); U.uMilieu.value.set(...a.milieu); U.uHorizon.value.set(...a.horizon); U.uLueur.value.set(...a.lueur); U.uAstre.value.set(...a.astre).normalize(); U.uAstreCol.value.set(...a.astreCol); U.uAmbiant.value.set(...a.ambiant); U.uNuageBas.value.set(...a.bas); U.uNuageHaut.value.set(...a.haut);
  U.uNuit.value = a.nuit; U.uBrume.value = a.brume; U.uCouv.value = a.couv; U.uPluie.value = a.pluie; U.uEclair.value = 0;
}
