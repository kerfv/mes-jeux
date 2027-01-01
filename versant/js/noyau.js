// Noyau : chargement des cartes, fonction d'altitude (identique CPU / GPU), GLSL commun.
export const T = window.THREE;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export const LO = 1000, HI = 5096;          // plage d'altitude codee sur 16 bits
export const N = 1024, CA = 8, CB = 32;     // carte proche 8 km, carte lointaine 32 km
export const TD = 90, TR = 520, AD = 1.35, AR = 26; // detail neige / roche : periode et amplitude

const V3 = (x = 0, y = 0, z = 0) => ({ value: new T.Vector3(x, y, z) });
export const U = {
  uTime: { value: 0 }, uCam: V3(), uSunDir: V3(0, 1, 0), uSunCol: V3(1, 1, 1), uAmb: V3(.3, .4, .6), uGnd: V3(.2, .2, .25),
  uZen: V3(), uHor: V3(), uGlow: V3(), uFog: V3(), uMistCol: V3(), uHaze: { value: 4e-5 }, uMist: { value: 1e-3 }, uMistY: { value: 1400 }, uNight: { value: 0 }, uWarm: { value: 0 },
  uLampP: V3(), uLampD: V3(0, 0, -1), uLampI: { value: 0 },
  tHA: { value: null }, tHB: { value: null }, tD: { value: null }, tR: { value: null }, tM: { value: null }, tP: { value: null },
  tGA: { value: null }, tGB: { value: null }, tS0: { value: null }, tS1: { value: null }, uS0: { value: new T.Matrix4() }, uS1: { value: new T.Matrix4() }, uShTx: { value: new T.Vector2(1 / 2048, 1 / 2048) },
};

// ---------- GLSL commun ----------
export const HEAD = `
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
uniform vec3 uCam,uSunDir,uSunCol,uAmb,uGnd,uZen,uHor,uGlow,uFog,uMistCol,uLampP,uLampD;
uniform float uTime,uHaze,uMist,uMistY,uNight,uWarm,uLampI;
uniform sampler2D tHA,tHB,tD,tR,tM,tP,tGA,tGB;
uniform sampler2DShadow tS0,tS1; uniform mat4 uS0,uS1; uniform vec2 uShTx;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float edgeAB(vec2 p){vec2 a=abs(p);return smoothstep(3700.,4000.,max(a.x,a.y));}
`;
export const RELIEF = `
// B-spline cubique : altitude + gradient
void bsp(sampler2D t,vec2 u,out float h,out vec2 g){
  vec2 i=floor(u),f=u-i,o=1.-f; vec4 wx,wz,dx,dz;
  wx=vec4(o.x*o.x*o.x,3.*f.x*f.x*f.x-6.*f.x*f.x+4.,3.*o.x*o.x*o.x-6.*o.x*o.x+4.,f.x*f.x*f.x)/6.;
  wz=vec4(o.y*o.y*o.y,3.*f.y*f.y*f.y-6.*f.y*f.y+4.,3.*o.y*o.y*o.y-6.*o.y*o.y+4.,f.y*f.y*f.y)/6.;
  dx=vec4(-o.x*o.x,3.*f.x*f.x-4.*f.x,-3.*o.x*o.x+4.*o.x,f.x*f.x)*.5;
  dz=vec4(-o.y*o.y,3.*f.y*f.y-4.*f.y,-3.*o.y*o.y+4.*o.y,f.y*f.y)*.5;
  ivec2 I=ivec2(i)-1; h=0.;g=vec2(0.);
  for(int b=0;b<4;b++){vec4 r;for(int a=0;a<4;a++)r[a]=texelFetch(t,clamp(I+ivec2(a,b),ivec2(0),ivec2(${N - 1})),0).r;
    float s=dot(r,wx);h+=s*wz[b];g+=vec2(dot(r,dx)*wz[b],s*dz[b]);}
}
void relief(vec2 p,out float h,out vec2 g){
  float e=edgeAB(p);h=0.;g=vec2(0.);
  if(e<1.){float a;vec2 q;bsp(tHA,(p+${N * CA / 2}.)/${CA}.-.5,a,q);h=a;g=q/${CA}.;}
  if(e>0.){float a;vec2 q;bsp(tHB,(p+${N * CB / 2}.)/${CB}.-.5,a,q);h=mix(h,a,e);g=mix(g,q/${CB}.,e);}
}
float raide(vec2 g){return smoothstep(.55,1.25,length(g));}
`;
export const LIGHT = `
vec4 macro(vec2 p){float e=edgeAB(p);vec4 a=e<1.?texture2D(tGA,p/${N * CA}.+.5):vec4(0.);if(e>0.)a=mix(a,texture2D(tGB,p/${N * CB}.+.5),e);return a;}
float pcf(sampler2DShadow t,vec3 c,float r){float s=0.;s+=texture(t,vec3(c.xy+uShTx*vec2(-.7,-.3)*r,c.z));s+=texture(t,vec3(c.xy+uShTx*vec2(.3,-.7)*r,c.z));s+=texture(t,vec3(c.xy+uShTx*vec2(.7,.3)*r,c.z));s+=texture(t,vec3(c.xy+uShTx*vec2(-.3,.7)*r,c.z));return s*.25;}
float ombre(vec3 w,vec3 n){
  float s=1.;vec3 a=(uS0*vec4(w+n*.03,1.)).xyz;vec2 q=abs(a.xy-.5);float m=max(q.x,q.y);
  if(m<.5&&a.z<1.&&a.z>0.){s=pcf(tS0,a-vec3(0.,0.,.0006),1.5);float f=smoothstep(.42,.49,m);if(f<=0.)return s;
    vec3 b=(uS1*vec4(w+n*.2,1.)).xyz;return mix(s,pcf(tS1,b-vec3(0.,0.,.0009),1.2),f);}
  vec3 b=(uS1*vec4(w+n*.2,1.)).xyz;q=abs(b.xy-.5);m=max(q.x,q.y);
  if(m<.5&&b.z<1.&&b.z>0.)s=mix(pcf(tS1,b-vec3(0.,0.,.0009),1.2),1.,smoothstep(.4,.49,m));
  return s;
}
vec3 ambiant(vec3 n){return mix(uGnd,uAmb,.5+.5*n.y);}
vec3 lampe(vec3 w,vec3 n){if(uLampI<=0.)return vec3(0.);vec3 v=w-uLampP;float d=length(v);v/=d;float c=dot(v,uLampD);
  return vec3(1.,.93,.8)*uLampI*smoothstep(.62,.97,c)*max(dot(n,-v)*.8+.2,0.)*38./(d*d+14.);}
vec3 ciel(vec3 d){float y=max(d.y+.02,0.);vec3 c=mix(uHor,uZen,1.-exp(-y*3.6));c=mix(c,uFog,exp(-y*17.)*.75);
  float m=max(dot(d,uSunDir),0.);return c+uGlow*(pow(m,5.)*.22+pow(m,40.)*.35+pow(m,350.)*.6);}
vec3 brume(vec3 col,vec3 w){
  vec3 v=w-uCam;float d=length(v);vec3 r=v/max(d,1e-3);
  float t=r.y*d/1900.;float f=abs(t)>1e-3?(1.-exp(-t))/t:1.;
  float tau=uHaze*exp(-(uCam.y-1500.)/1900.)*d*f;vec3 X=exp(-tau*vec3(.62,.92,1.42));
  float m=max(dot(r,uSunDir),0.);vec3 I=uFog*(1.-.25*max(r.y,0.))+uGlow*(pow(m,5.)*.3+pow(m,30.)*.25);
  col=col*X+I*(1.-X);
  t=r.y*d/95.;f=abs(t)>1e-3?(1.-exp(-t))/t:1.;
  float k=texture2D(tD,w.xz/5200.+uTime*.0006).x*.5+.5;
  tau=uMist*(.25+1.5*k)*exp(-clamp((uCam.y-uMistY)/95.,-3.,60.))*d*f;
  return mix(uMistCol+uGlow*pow(m,6.)*.25,col,exp(-min(tau,30.)));
}
`;

// ---------- lecture PNG exacte (sans passer par un canvas) ----------
async function png(url, onBytes) {
  const res = await fetch(url); if (!res.ok) throw new Error(url + ' ' + res.status);
  const parts = []; let len = 0;
  if (res.body && res.body.getReader) { const r = res.body.getReader(); for (;;) { const { done, value } = await r.read(); if (done) break; parts.push(value); len += value.length; onBytes(value.length); } }
  else { const v = new Uint8Array(await res.arrayBuffer()); parts.push(v); len = v.length; onBytes(len); }
  const f = new Uint8Array(len); let o = 0; for (const p of parts) { f.set(p, o); o += p.length; }
  const dv = new DataView(f.buffer), idat = []; let w = 0, h = 0; o = 8;
  while (o < len) { const n = dv.getUint32(o), k = String.fromCharCode(...f.subarray(o + 4, o + 8)); if (k === 'IHDR') { w = dv.getUint32(o + 8); h = dv.getUint32(o + 12); } if (k === 'IDAT') idat.push(f.subarray(o + 8, o + 8 + n)); o += 12 + n; }
  const raw = new Uint8Array(await new Response(new Blob(idat).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  const bpp = 3, st = w * bpp, out = new Uint8Array(st * h);
  for (let y = 0; y < h; y++) {
    const ft = raw[y * (st + 1)], s = y * (st + 1) + 1, d = y * st;
    for (let x = 0; x < st; x++) {
      const a = x >= bpp ? out[d + x - bpp] : 0, b = y ? out[d + x - st] : 0, c = x >= bpp && y ? out[d + x - st - bpp] : 0; let p = 0;
      if (ft === 1) p = a; else if (ft === 2) p = b; else if (ft === 3) p = (a + b) >> 1; else if (ft === 4) { const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); p = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      out[d + x] = raw[s + x] + p;
    }
  }
  return out;
}

// ---------- textures de bruit periodiques ----------
const ND = 512;
function perlin(seed) {
  const r = rng(seed), g = new Float32Array(131072); for (let i = 0; i < 65536; i++) { const a = r() * 6.28318; g[i * 2] = Math.cos(a); g[i * 2 + 1] = Math.sin(a); }
  return (x, y, per) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, k = (a, b) => { const q = ((((j + b) % per) * 256 + ((i + a) % per)) & 65535) * 2; return g[q] * (u - a) + g[q + 1] * (v - b); };
    const s = u * u * u * (u * (u * 6 - 15) + 10), t = v * v * v * (v * (v * 6 - 15) + 10); const a = k(0, 0), b = k(1, 0), c = k(0, 1), d = k(1, 1); return (a + (b - a) * s) * (1 - t) + (c + (d - c) * s) * t; };
}
function bruit(kind) {
  const h = new Float32Array(ND * ND), p = perlin(kind ? 99 : 5);
  for (let j = 0; j < ND; j++) for (let i = 0; i < ND; i++) {
    const x = i / ND, y = j / ND; let v = 0;
    if (!kind) { let a = 1; for (let o = 0, f = 4; o < 6; o++, f *= 2, a *= .47) v += a * p(x * f, y * f, f); }
    else { let a = .55, w = 1; const wx = p(x * 4, y * 4, 4) * .09, wy = p(x * 4 + 2, y * 4 + 1, 4) * .09; for (let o = 0, f = 4; o < 6; o++, f *= 2, a *= .52) { let n = 1 - Math.abs(p((x + wx + 1) * f, (y + wy + 1) * f, f)) * 1.7; n = n * n * w; w = clamp(n * 1.8); v += a * n; } }
    h[j * ND + i] = v;
  }
  let m = 0; for (const v of h) m += v; m /= h.length; let sd = 0; for (const v of h) sd += (v - m) ** 2; sd = Math.sqrt(sd / h.length);
  for (let i = 0; i < h.length; i++) h[i] = clamp((h[i] - m) / sd * .33, -1.2, 1.2);
  const d = new Uint16Array(ND * ND * 4), H = T.DataUtils.toHalfFloat, at = (i, j) => h[((j + ND) % ND) * ND + ((i + ND) % ND)];
  for (let j = 0; j < ND; j++) for (let i = 0; i < ND; i++) { const q = (j * ND + i) * 4; d[q] = H(h[j * ND + i]); d[q + 1] = H((at(i + 1, j) - at(i - 1, j)) * ND / 2); d[q + 2] = H((at(i, j + 1) - at(i, j - 1)) * ND / 2); d[q + 3] = H(1); }
  const t = new T.DataTexture(d, ND, ND, T.RGBAFormat, T.HalfFloatType); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return [h, t];
}

// ---------- etat des cartes ----------
export let HA, HB, forest, piste, pdist, paths, D0, R0;
export const mask = new Uint8Array(N * N * 4);
const tex = (d, fmt, type, lin) => { const t = new T.DataTexture(d, N, N, fmt, type); t.magFilter = lin ? T.LinearFilter : T.NearestFilter; t.minFilter = lin ? T.LinearMipmapLinearFilter : T.NearestFilter; t.generateMipmaps = !!lin; t.needsUpdate = true; return t; };

export async function charger(progress) {
  let got = 0; const tot = 2.88e6, on = n => progress(clamp((got += n) / tot));
  const [a, b, p] = await Promise.all([png('data/mapA.png', on), png('data/mapB.png', on), fetch('data/paths.json').then(r => r.json())]);
  paths = p; HA = new Float32Array(N * N); HB = new Float32Array(N * N); forest = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) { HA[i] = LO + (a[i * 3] * 256 + a[i * 3 + 1]) / 65535 * (HI - LO); HB[i] = LO + (b[i * 3] * 256 + b[i * 3 + 1]) / 65535 * (HI - LO); forest[i] = a[i * 3 + 2]; }
  // distance a la piste la plus proche + masque damee
  pdist = new Float32Array(N * N).fill(999); piste = new Uint8Array(N * N);
  const hw = { main: 62, coul: 40, foret: 46, est: 44, glacier: 84 }, uv = new Float32Array(N * N * 2).fill(999); // uv : ecart lateral signe et distance le long de la piste
  for (const k in paths) { const P = paths[k], w = hw[k]; for (let q = 0; q < P.length - 1; q++) { const [x0, z0] = P[q], [x1, z1] = P[q + 1], R = 150, dx = x1 - x0, dz = z1 - z0, L = dx * dx + dz * dz;
    const i0 = Math.floor((Math.min(x0, x1) - R + 4096) / CA), i1 = Math.ceil((Math.max(x0, x1) + R + 4096) / CA), j0 = Math.floor((Math.min(z0, z1) - R + 4096) / CA), j1 = Math.ceil((Math.max(z0, z1) + R + 4096) / CA);
    for (let j = Math.max(0, j0); j < Math.min(N, j1); j++) for (let i = Math.max(0, i0); i < Math.min(N, i1); i++) { const x = (i + .5) * CA - 4096, z = (j + .5) * CA - 4096, t = clamp(((x - x0) * dx + (z - z0) * dz) / L), d = Math.hypot(x - x0 - dx * t, z - z0 - dz * t), c = j * N + i; if (d < pdist[c]) { pdist[c] = d; uv[c * 2] = (-(x - x0) * dz + (z - z0) * dx) / Math.sqrt(L); uv[c * 2 + 1] = (q + t) * 24; } const m = 255 * (1 - ss(w * .5, w * .66, d)); if (m > piste[c]) piste[c] = m; } } }
  for (let i = 0; i < N * N; i++) { mask[i * 4] = piste[i]; mask[i * 4 + 1] = forest[i]; mask[i * 4 + 2] = 0; mask[i * 4 + 3] = 255; }
  U.tHA.value = tex(HA, T.RedFormat, T.FloatType); U.tHB.value = tex(HB, T.RedFormat, T.FloatType); U.tP.value = tex(uv, T.RGFormat, T.FloatType); U.tM.value = tex(mask, T.RGBAFormat, T.UnsignedByteType, true);
  [D0, U.tD.value] = bruit(0); [R0, U.tR.value] = bruit(1);
}

// ---------- altitude cote CPU ----------
const w4 = new Float64Array(4), v4 = new Float64Array(4), dw = new Float64Array(4), dv = new Float64Array(4), bo = [0, 0, 0];
function bsp(H, u, v) {
  const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, o = 1 - f, q = 1 - g;
  w4[0] = o * o * o / 6; w4[1] = (3 * f * f * f - 6 * f * f + 4) / 6; w4[2] = (3 * o * o * o - 6 * o * o + 4) / 6; w4[3] = f * f * f / 6;
  v4[0] = q * q * q / 6; v4[1] = (3 * g * g * g - 6 * g * g + 4) / 6; v4[2] = (3 * q * q * q - 6 * q * q + 4) / 6; v4[3] = g * g * g / 6;
  dw[0] = -o * o / 2; dw[1] = (3 * f * f - 4 * f) / 2; dw[2] = (-3 * o * o + 4 * o) / 2; dw[3] = f * f / 2;
  dv[0] = -q * q / 2; dv[1] = (3 * g * g - 4 * g) / 2; dv[2] = (-3 * q * q + 4 * q) / 2; dv[3] = g * g / 2;
  let h = 0, gx = 0, gz = 0;
  for (let b = 0; b < 4; b++) { const J = clamp(j - 1 + b, 0, N - 1) * N; let s = 0, d = 0; for (let a = 0; a < 4; a++) { const r = H[J + clamp(i - 1 + a, 0, N - 1)]; s += r * w4[a]; d += r * dw[a]; } h += s * v4[b]; gx += d * v4[b]; gz += s * dv[b]; }
  bo[0] = h; bo[1] = gx; bo[2] = gz; return bo;
}
function bil(A, n, u, v, wrap) { const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j; const k = wrap ? (x => ((x % n) + n) % n) : (x => clamp(x, 0, n - 1)); const a = k(i), b = k(i + 1), c = k(j) * n, d = k(j + 1) * n; return (A[c + a] * (1 - f) + A[c + b] * f) * (1 - g) + (A[d + a] * (1 - f) + A[d + b] * f) * g; }
export const champ = (A, x, z) => bil(A, N, (x + 4096) / CA - .5, (z + 4096) / CA - .5);
export function altitude(x, z) {
  const e = ss(3700, 4000, Math.max(Math.abs(x), Math.abs(z))); let h = 0, gx = 0, gz = 0;
  if (e < 1) { bsp(HA, (x + 4096) / CA - .5, (z + 4096) / CA - .5); h = bo[0]; gx = bo[1] / CA; gz = bo[2] / CA; }
  if (e > 0) { bsp(HB, (x + 16384) / CB - .5, (z + 16384) / CB - .5); h = lerp(h, bo[0], e); gx = lerp(gx, bo[1] / CB, e); gz = lerp(gz, bo[2] / CB, e); }
  const st = ss(.55, 1.25, Math.hypot(gx, gz)), p = e < 1 ? champ(piste, x, z) / 255 : 0;
  h += AD * (1 - .86 * p) * bil(D0, ND, x / TD * ND - .5, z / TD * ND - .5, true);
  if (st > 0) h += AR * st * bil(R0, ND, x / TR * ND - .5, z / TR * ND - .5, true);
  return h;
}
