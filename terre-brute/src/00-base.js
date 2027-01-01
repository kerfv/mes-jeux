/* ───────── 00 · BASE : outils communs, bruit, passes plein écran ───────── */
let THREE;
try { THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js'); }
catch (e) { document.body.classList.add('panne'); throw e; }
const { Vector2: V2, Vector3: V3, Vector4: V4, Matrix4: M4, Quaternion: Quat, Color } = THREE;
const MONDE = 1024, RES = 2048, TX = MONDE / RES;          // carte de 1 km, un relevé tous les 50 cm
const LOIN = 4096, RESL = 512, TXL = LOIN / RESL;          // paysage lointain, un relevé tous les 8 m
const borne = (x, a, b) => x < a ? a : x > b ? b : x;
const mel = (a, b, t) => a + (b - a) * t;
const lisse = (a, b, x) => { const t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const vers = (a, b, vitesse, dt) => mel(b, a, Math.exp(-vitesse * dt));
const $ = id => document.getElementById(id);
const lin = hex => new Color(hex);                          // couleur sRVB → linéaire
const souffle = () => new Promise(r => setTimeout(r, 0));   // laisse respirer la page pendant le chargement

function hasard(graine) {                                   // générateur pseudo-aléatoire reproductible
  let a = graine >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

class Bruit {                                               // bruit de gradient 2D, rapide, période 256
  constructor(graine) {
    const r = hasard(graine); this.gx = new Float32Array(65536); this.gz = new Float32Array(65536);
    for (let i = 0; i < 65536; i++) { const a = r() * Math.PI * 2; this.gx[i] = Math.cos(a) * 1.5; this.gz[i] = Math.sin(a) * 1.5; }
  }
  g(x, z) {
    const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi;
    const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
    const x0 = xi & 255, x1 = xi + 1 & 255, z0 = (zi & 255) << 8, z1 = (zi + 1 & 255) << 8, X = this.gx, Z = this.gz;
    const a = X[z0 | x0] * fx + Z[z0 | x0] * fz, b = X[z0 | x1] * (fx - 1) + Z[z0 | x1] * fz;
    const c = X[z1 | x0] * fx + Z[z1 | x0] * (fz - 1), d = X[z1 | x1] * (fx - 1) + Z[z1 | x1] * (fz - 1);
    return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v;
  }
  f(x, z, o = 5, gain = .5) { let s = 0, a = 1, n = 0; for (let i = 0; i < o; i++) { s += a * this.g(x + i * 17.3, z - i * 9.1); n += a; a *= gain; x *= 2.03; z *= 2.03; } return s / n; }
  crete(x, z, o = 5, gain = .5) { let s = 0, a = 1, n = 0, p = 1; for (let i = 0; i < o; i++) { let v = 1 - Math.abs(this.g(x + i * 7.7, z + i * 3.3)) * 1.35; v = Math.max(0, v); v *= v * p; p = Math.min(1, v * 1.6); s += a * v; n += a; a *= gain; x *= 2.07; z *= 2.07; } return s / n; }
}

/* ── moteur ── */
const toile = $('toile');
const moteur = new THREE.WebGLRenderer({ canvas: toile, antialias: false, alpha: false, stencil: false, depth: false, powerPreference: 'high-performance' });
moteur.autoClear = false; moteur.outputColorSpace = THREE.LinearSRGBColorSpace; moteur.toneMapping = THREE.NoToneMapping;
moteur.info.autoReset = false;
const gl = moteur.getContext();
const FLOTTANT = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
gl.getExtension('OES_texture_float_linear');
const HF = FLOTTANT ? THREE.HalfFloatType : THREE.UnsignedByteType;
const tactile = matchMedia('(pointer: coarse)').matches || /android|iphone|ipad|ipod/i.test(navigator.userAgent);

/* ── passes plein écran ── */
const camPlein = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const triPlein = new THREE.BufferGeometry();
triPlein.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const scenePlein = new THREE.Scene(), maillePlein = new THREE.Mesh(triPlein);
maillePlein.frustumCulled = false; scenePlein.add(maillePlein);
class Passe {
  constructor(frag, uniforms = {}, opt = {}) {
    this.u = uniforms;
    this.mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending, ...opt,
      vertexShader: 'out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'in vec2 v;layout(location=0) out vec4 o;\n' + frag });
  }
  rendre(cible) { maillePlein.material = this.mat; moteur.setRenderTarget(cible); moteur.render(scenePlein, camPlein); }
}
const cible = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: HF, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false, generateMipmaps: false, ...o });
function texture(data, w, h, format, type, o = {}) {
  const t = new THREE.DataTexture(data, w, h, format, type);
  Object.assign(t, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping, generateMipmaps: false, flipY: false, unpackAlignment: 1, ...o });
  t.needsUpdate = true; return t;
}

/* ── bibliothèque GLSL de bruit ── */
const GLSL_BRUIT = /* glsl */`
uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 h3(ivec2 p,int s){return vec3(pcg(uvec3(uint(p.x+32768),uint(p.y+32768),uint(s+99))))/4294967295.;}
ivec2 md(ivec2 a,int n){return ((a%n)+n)%n;}
float gr(ivec2 i,vec2 f,int n,int s){float a=h3(md(i,n),s).x*6.2831853;return dot(vec2(cos(a),sin(a)),f);}
float pn(vec2 p,int n,int s){ivec2 i=ivec2(floor(p));vec2 f=p-floor(p),u=f*f*f*(f*(f*6.-15.)+10.);
 return 1.45*mix(mix(gr(i,f,n,s),gr(i+ivec2(1,0),f-vec2(1,0),n,s),u.x),mix(gr(i+ivec2(0,1),f-vec2(0,1),n,s),gr(i+ivec2(1,1),f-vec2(1,1),n,s),u.x),u.y);}
float pf(vec2 uv,int n,int oct,int s){float a=.5,r=0.;for(int i=0;i<oct;i++){r+=a*pn(uv*float(n),n,s+i);a*=.5;n*=2;}return r;}
vec3 pw(vec2 uv,int n,int s){vec2 p=uv*float(n);ivec2 c=ivec2(floor(p));float a=9.,b=9.,id=0.;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ivec2 q=c+ivec2(i,j);vec3 r=h3(md(q,n),s);float d=length(vec2(q)+r.xy-p);if(d<a){b=a;a=d;id=r.z;}else if(d<b)b=d;}return vec3(a,b,id);}
`;
