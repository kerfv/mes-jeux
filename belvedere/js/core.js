'use strict';
/* ───────── Belvédère · fondations : maths, bruit, évènements, état, GLSL partagé ───────── */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hyp = Math.hypot;
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function rng(seed) {
  let a = (seed >>> 0) || 1;
  const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.r = (a, b) => a + (b - a) * f();
  f.i = (a, b) => a + Math.floor((b - a + 1) * f());
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  return f;
}
const hashStr = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

class Noise {
  constructor(seed) {
    const r = rng(seed); this.p = new Uint8Array(512);
    const q = Array.from({ length: 256 }, (_, i) => i);
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1));[q[i], q[j]] = [q[j], q[i]]; }
    for (let i = 0; i < 512; i++) this.p[i] = q[i & 255];
  }
  n(x, y) {
    const p = this.p, X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, xi = X & 255, yi = Y & 255;
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const g = (h, a, b) => { switch (h & 7) { case 0: return a + b; case 1: return a - b; case 2: return -a + b; case 3: return -a - b; case 4: return a * 1.4; case 5: return -a * 1.4; case 6: return b * 1.4; default: return -b * 1.4; } };
    const A = p[xi] + yi, B = p[xi + 1] + yi;
    return lerp(lerp(g(p[A], fx, fy), g(p[B], fx - 1, fy), u), lerp(g(p[A + 1], fx, fy - 1), g(p[B + 1], fx - 1, fy - 1), u), v) * .75;
  }
  fbm(x, y, o = 4) { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * this.n(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= .5; } return s; }
  ridge(x, y, o = 4) { let a = .5, s = 0; for (let i = 0; i < o; i++) { const n = 1 - Math.abs(this.n(x, y)) * 1.4; s += a * n * n; x = x * 2.1 + 5.2; y = y * 2.1 + 1.3; a *= .5; } return s; }
}

/* bus d'évènements */
const EV = { m: {}, on(k, f) { (this.m[k] ||= []).push(f); }, emit(k, ...a) { (this.m[k] || []).forEach(f => f(...a)); } };

/* constantes du monde */
const WORLD = 3200, HALF = 1600, CELL = 8, HN = 401, TILE = 640, NT = 5;
const GN = 128, GS = WORLD / GN;            // grille d'analyse (25 m)
const PN = 400;                              // grille électrique (8 m)
const MONTH = 240;                           // secondes de jeu par mois (= un cycle jour/nuit)
const START_MONEY = 90000;

/* état de la partie */
let S = null;
function newState(o = {}) {
  return {
    v: 1, name: o.name || 'Beauséjour', map: o.map || 'fleuve', seed: o.seed || 7, sandbox: !!o.sandbox,
    money: o.sandbox ? 1e7 : START_MONEY, t: o.t ?? MONTH * .36, speed: 1, level: 0,
    nid: 1, sid: 1, bid: 1, nodes: new Map(), segs: new Map(), blds: new Map(),
    pipes: [], lines: [], tiles: new Uint8Array(NT * NT), dist: new Uint8Array(GN * GN), districts: [],
    policies: {}, tax: { resL: 9, resH: 9, comL: 9, comH: 9, ind: 9, off: 9 },
    budget: { elec: 100, water: 100, garb: 100, health: 100, fire: 100, police: 100, edu: 100, trans: 100, parks: 100, roads: 100 },
    loans: [], transit: [], hist: [], feed: [], unlocked: {}, tuto: 0, dayLock: false,
    pop: 0, jobs: 0, workers: 0, hap: 60, dem: { r: 60, c: 0, i: 20, o: 0 }, income: {}, expense: {}, net: 0, stats: {},
    builtUnique: {}
  };
}

const nf = new Intl.NumberFormat('fr-FR');
const fmt = n => nf.format(Math.round(n));
const eur = n => fmt(n) + ' €';
const kfmt = n => Math.abs(n) >= 1e6 ? (n / 1e6).toFixed(Math.abs(n) >= 1e7 ? 1 : 2).replace('.', ',') + ' M' : Math.abs(n) >= 1e5 ? Math.round(n / 1e3) + ' k' : fmt(n);
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

/* tas binaire pour les chemins */
class Heap {
  constructor() { this.a = []; }
  get size() { return this.a.length; }
  push(k, v) { const a = this.a; let i = a.length; a.push([k, v]); while (i) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break;[a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() { const a = this.a, r = a[0], l = a.pop(); if (a.length) { a[0] = l; let i = 0; for (; ;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++; if (a[i][0] <= a[c][0]) break;[a[c], a[i]] = [a[i], a[c]]; i = c; } } return r; }
}

/* couleurs linéaires */
const _cc = new Map();
function lin(hex) { let c = _cc.get(hex); if (!c) { const k = new THREE.Color(hex); c = [k.r, k.g, k.b]; _cc.set(hex, c); } return c; }

/* uniformes partagés */
const U = {
  uTime: { value: 0 }, uNight: { value: 0 }, uSunDir: { value: new THREE.Vector3(.4, .7, .5) }, uSunCol: { value: new THREE.Color(1, 1, 1) },
  uZen: { value: new THREE.Color(.2, .45, .85) }, uHor: { value: new THREE.Color(.7, .82, .92) }, uOverlay: { value: 0 },
  uLit: { value: new THREE.Vector4(.5, .3, .6, 1) }, uLight: { value: null }, uOvTex: { value: null }, uCloud: { value: .35 }, uWet: { value: 0 },
  uRoadOv: { value: null }, uRoadOvOn: { value: 0 }, uPol: { value: null }, uUnder: { value: 0 }, uLamp: { value: 1 }
};
const GLSL_SKY = `
uniform vec3 uSunDir,uSunCol,uZen,uHor; uniform float uNight,uTime,uCloud;
vec3 skyCol(vec3 d){ float h=clamp(d.y,0.,1.); vec3 c=mix(uHor,uZen,pow(h,.5)); float s=max(dot(d,uSunDir),0.); c+=uSunCol*(pow(s,6.)*.10+pow(s,90.)*.35)*(1.-uNight*.8); return c; }`;
const GLSL_N = `
float h21(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return vn(p)*.5+vn(p*2.1+3.1)*.27+vn(p*4.3+7.7)*.15+vn(p*8.9+1.3)*.08; }`;
/* ombre de nuages portée */
const GLSL_CLOUD = `float cloudSh(vec2 p){ float n=fb(p*.0011+uTime*vec2(.0045,.002)); return 1.-smoothstep(1.-uCloud-.18,1.-uCloud+.16,n)*.42*(1.-uNight); }`;
