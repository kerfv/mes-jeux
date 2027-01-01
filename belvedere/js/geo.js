'use strict';
/* ───────── Constructeur de géométrie, matériau des bâtiments, instances ───────── */
/* natures de surface (K) : 0 mat · 1 fenêtres · 2 bandeaux · 3 mur-rideau · 4 vitrine · 5 bardage · 6 lumineux · 7 pelouse · 8 bassin
   9 solaire · 10 tuiles · 11 feuillage · 12 balise · 13 parking · 14 verre · 15 champ · 16 brique · 17 pavés · 18 écran */
const K = { MAT: 0, WIN: 1, BAND: 2, GLASS: 3, SHOP: 4, METAL: 5, EMIS: 6, LAWN: 7, POOL: 8, SOLAR: 9, TILE: 10, LEAF: 11, BEACON: 12, PARK: 13, CLEAR: 14, FIELD: 15, BRICK: 16, PAVE: 17, SCREEN: 18, SCAF: 19 };
const TINT = 10; // param ≥ 10 : la surface reçoit la teinte de l’instance

class GB {
  constructor() { this.p = []; this.n = []; this.c = []; this.a = []; this.i = []; this.ox = this.oy = this.oz = 0; this.co = 1; this.si = 0; this.smoke = []; this.parts = []; this.h = 0; }
  at(x, y, z, ry, f) { const o = [this.ox, this.oy, this.oz, this.co, this.si]; const nx = this.ox + x * this.co + z * this.si, nz = this.oz - x * this.si + z * this.co; this.ox = nx; this.oy += y; this.oz = nz; const c = Math.cos(ry), s = Math.sin(ry), c0 = this.co, s0 = this.si; this.co = c0 * c - s0 * s; this.si = s0 * c + c0 * s; f(this);[this.ox, this.oy, this.oz, this.co, this.si] = o; return this; }
  tp(x, y, z) { return [this.ox + x * this.co + z * this.si, this.oy + y, this.oz - x * this.si + z * this.co]; }
  v(x, y, z, nx, ny, nz, col, u, v, k, pr) { const i = this.p.length / 3, q = this.tp(x, y, z); this.p.push(q[0], q[1], q[2]); this.n.push(nx * this.co + nz * this.si, ny, -nx * this.si + nz * this.co); this.c.push(col[0], col[1], col[2]); this.a.push(u, v, k, pr); if (q[1] > this.h) this.h = q[1]; return i; }
  quad(a, b, c, d, col, k = 0, pr = 0, uv = [0, 0, 1, 1]) { // a,b,c,d sens trigonométrique vu de face
    if (typeof col === 'number') col = lin(col);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l;
    const i = this.v(...a, nx, ny, nz, col, uv[0], uv[1], k, pr); this.v(...b, nx, ny, nz, col, uv[2], uv[1], k, pr); this.v(...c, nx, ny, nz, col, uv[2], uv[3], k, pr); this.v(...d, nx, ny, nz, col, uv[0], uv[3], k, pr); this.i.push(i, i + 1, i + 2, i, i + 2, i + 3); return this;
  }
  tri(a, b, c, col, k = 0, pr = 0) {
    if (typeof col === 'number') col = lin(col);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = hyp(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const i = this.v(...a, nx, ny, nz, col, 0, 0, k, pr); this.v(...b, nx, ny, nz, col, 1, 0, k, pr); this.v(...c, nx, ny, nz, col, .5, 1, k, pr); this.i.push(i, i + 1, i + 2); return this;
  }
  flat(x, y, z, w, d, col, k = 0, pr = 0) { const a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2; return this.quad([a, y, e], [b, y, e], [b, y, c], [a, y, c], col, k, pr, [0, 0, w, d]); }
  /* boîte : k nature des murs, ww largeur de travée, fh hauteur d’étage */
  box(x, y, z, w, h, d, col, o = {}) {
    const k = o.k || 0, pr = o.pr || 0, top = o.top ?? col, tk = o.tk ?? (k === K.LEAF ? K.LEAF : 0), tp = o.tp ?? (k ? 0 : pr), ww = o.ww || 3, fh = o.fh || 3.1;
    const X0 = x - w / 2, X1 = x + w / 2, Z0 = z - d / 2, Z1 = z + d / 2, Y1 = y + h, nu = Math.max(1, Math.round(w / ww)), nd = Math.max(1, Math.round(d / ww)), nv = o.nv || Math.max(1, Math.round(h / fh)), sd = o.v0 || 0;
    const raw = k === 0 || k === K.LEAF || k === K.METAL || k === K.BRICK || k === K.TILE; const uw = raw ? w : nu, ud = raw ? d : nd, uh = raw ? h : nv;
    this.quad([X0, y, Z1], [X1, y, Z1], [X1, Y1, Z1], [X0, Y1, Z1], col, k, pr, [0, sd, uw, sd + uh]);
    this.quad([X1, y, Z0], [X0, y, Z0], [X0, Y1, Z0], [X1, Y1, Z0], col, k, pr, [40, sd, 40 + uw, sd + uh]);
    this.quad([X1, y, Z1], [X1, y, Z0], [X1, Y1, Z0], [X1, Y1, Z1], col, k, pr, [80, sd, 80 + ud, sd + uh]);
    this.quad([X0, y, Z0], [X0, y, Z1], [X0, Y1, Z1], [X0, Y1, Z0], col, k, pr, [120, sd, 120 + ud, sd + uh]);
    if (!o.noTop) this.flat(x, Y1, z, w, d, top, tk, tp); return this;
  }
  /* prisme sur contour convexe [[x,z]…] (sens horaire vu du dessus), r1 = échelle au sommet, tw = torsion */
  prism(pts, y, h, col, o = {}) {
    const k = o.k || 0, pr = o.pr || 0, s1 = o.s ?? 1, tw = o.tw || 0, ww = o.ww || 3, fh = o.fh || 3.3, nv = Math.max(1, Math.round(h / fh)), v0 = o.v0 || 0, c = Math.cos(tw), s = Math.sin(tw), cx = o.cx || 0, cz = o.cz || 0;
    const top = pts.map(([x, z]) => { const a = (x - cx) * s1, b = (z - cz) * s1; return [cx + a * c + b * s, cz - a * s + b * c]; }); let u = 0; const raw = k === 0 || k === K.METAL || k === K.BRICK;
    for (let i = 0; i < pts.length; i++) { const j = (i + 1) % pts.length, L = hyp(pts[j][0] - pts[i][0], pts[j][1] - pts[i][1]), nu = raw ? L : Math.max(1, Math.round(L / ww)); this.quad([pts[i][0], y, pts[i][1]], [pts[j][0], y, pts[j][1]], [top[j][0], y + h, top[j][1]], [top[i][0], y + h, top[i][1]], col, k, pr, [u, v0, u + nu, v0 + (raw ? h : nv)]); u += nu; }
    if (!o.noTop && s1 > .02) { const tc = o.top ?? col, t0 = top[0]; for (let i = 1; i < top.length - 1; i++) this.tri([t0[0], y + h, t0[1]], [top[i][0], y + h, top[i][1]], [top[i + 1][0], y + h, top[i + 1][1]], tc, o.tk || 0, k ? 0 : pr); }
    return top;
  }
  ring(n, r, x = 0, z = 0, a0 = 0, rz = r) { return Array.from({ length: n }, (_, i) => { const a = a0 - i / n * TAU; return [x + Math.cos(a) * r, z + Math.sin(a) * rz]; }); }
  cyl(x, y, z, r, h, n, col, o = {}) { this.prism(this.ring(n, r, x, z, o.a0 || 0), y, h, col, { ...o, s: o.r2 != null ? o.r2 / r : 1, cx: x, cz: z }); return this; }
  dome(x, y, z, r, hh, n, col, k = 0, pr = 0, rows = 3) { let R = r, Y = y; for (let i = 1; i <= rows; i++) { const a = i / rows * Math.PI / 2, r2 = Math.max(r * Math.cos(a), .001), y2 = y + hh * Math.sin(a); this.prism(this.ring(n, R, x, z), Y, y2 - Y, col, { k, pr, s: r2 / R, cx: x, cz: z, noTop: true }); R = r2; Y = y2; } return this; }
  gable(x, y, z, w, h, d, col, o = {}) { // faîtage selon x
    const e = o.over ?? .5, X0 = x - w / 2 - e, X1 = x + w / 2 + e, Z0 = z - d / 2 - e, Z1 = z + d / 2 + e, yb = y - e * h / (d / 2), wc = o.wall ?? 0xe8e0d0, k = o.k ?? K.TILE, pr = o.pr || 0, L = hyp(h, d / 2);
    if (o.axis) return this.at(x, 0, z, Math.PI / 2, g => g.gable(0, y, 0, d, h, w, col, { ...o, axis: 0 }));
    this.quad([X0, yb, Z1], [X1, yb, Z1], [X1, y + h, z], [X0, y + h, z], col, k, pr, [0, 0, w, L]); this.quad([X1, yb, Z0], [X0, yb, Z0], [X0, y + h, z], [X1, y + h, z], col, k, pr, [0, 0, w, L]);
    this.tri([X1 - e, y, Z1 - e], [X1 - e, y, Z0 + e], [X1 - e, y + h, z], wc, 0, o.wp || 0); this.tri([X0 + e, y, Z0 + e], [X0 + e, y, Z1 - e], [X0 + e, y + h, z], wc, 0, o.wp || 0); return this;
  }
  hip(x, y, z, w, h, d, col, o = {}) { const e = o.over ?? .5, k = o.k ?? K.TILE, pr = o.pr || 0, X0 = x - w / 2 - e, X1 = x + w / 2 + e, Z0 = z - d / 2 - e, Z1 = z + d / 2 + e, r = Math.max((w - d) / 2, 0), rz = Math.max((d - w) / 2, 0), t = o.t || 0, a = [x - r - t, y + h, z + rz + t], b = [x + r + t, y + h, z + rz + t], c = [x + r + t, y + h, z - rz - t], q = [x - r - t, y + h, z - rz - t]; this.quad([X0, y, Z1], [X1, y, Z1], b, a, col, k, pr, [0, 0, w, h]); this.quad([X1, y, Z0], [X0, y, Z0], q, c, col, k, pr, [0, 0, w, h]); this.quad([X1, y, Z1], [X1, y, Z0], c, b, col, k, pr, [0, 0, d, h]); this.quad([X0, y, Z0], [X0, y, Z1], a, q, col, k, pr, [0, 0, d, h]); if (t) this.quad(a, b, c, q, o.top ?? col); return this; }
  /* socle de parcelle, descend sous le terrain */
  lot(W, D, col = 0x667f40, k = K.LAWN) { this.box(0, -4, 0, W - .1, 4.12, D - .1, 0x8d8a84, { top: col, tk: k }); return this; }
  tree(x, z, s = 1, sp = 0, y = .1) {
    const t = 0x5a4632, r = (x * 7.3 + z * 3.1) % 1; if (sp === 2) { this.cyl(x, y, z, .22 * s, 1.4 * s, 4, t, { noTop: true }); this.cyl(x, y + 1 * s, z, 1.9 * s, 3 * s, 6, 0x2f5a30, { k: K.LEAF, r2: .7 * s, noTop: true, a0: r }); this.cyl(x, y + 3.2 * s, z, 1.4 * s, 3.4 * s, 6, 0x37663a, { k: K.LEAF, r2: .02, noTop: true, a0: r + .5 }); return this; }
    this.cyl(x, y, z, .24 * s, 2.2 * s, 4, t, { noTop: true }); const c = sp === 1 ? 0x6f9a3a : sp === 3 ? 0xd58aa0 : 0x4d7d33; this.blob(x, y + 3.5 * s, z, 1.9 * s, c, r); return this;
  }
  blob(x, y, z, r, col, a0 = 0, k = K.LEAF, q = .92) { const n = 6; let py = -1, pr = .35; const rows = [[-.55, .82], [.15, 1], [.72, .68], [1, .05]]; for (const [yy, rr] of rows) { this.prism(this.ring(n, r * pr, x, z, a0), y + py * r * q, (yy - py) * r * q, col, { k, s: rr / pr, cx: x, cz: z, noTop: true, tw: .35 }); a0 += .35; py = yy; pr = rr; } return this; }
  hedge(x, z, w, d, h = 1.1) { return this.box(x, .1, z, w, h, d, 0x3f6a2c, { k: K.LEAF }); }
  car(x, z, ry, col = 0xb8bcc2) { return this.at(x, .15, z, ry, g => { g.box(0, .3, 0, 1.8, .65, 4.2, col); g.box(0, .95, -.15, 1.55, .55, 2.1, 0x20262e, { top: col }); }); }
  geo(noInst) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aux', new THREE.Float32BufferAttribute(this.a, 4)); g.setIndex(this.i); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}

/* ── matériau commun aux bâtiments, véhicules, mobilier ── */
function makeBldMat(o = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...o.m });
  m.customProgramCacheKey = () => 'bld' + (o.key || '');
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.u || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aux; attribute vec4 iData; attribute vec3 iTint; attribute vec3 iOv; varying vec4 vAux; varying vec4 vI; varying vec3 vT,vO,vW,vNw; varying float vLy; uniform float uTime;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vAux=aux; vI=iData; vT=iTint; vO=iOv; vLy=position.y;
#ifdef USE_INSTANCING
 mat4 mm=modelMatrix*instanceMatrix;
#else
 mat4 mm=modelMatrix; vT=vec3(1.); vO=vec3(.8); 
#endif
if(aux.z>10.5&&aux.z<11.5){ vec3 w0=(mm*vec4(position,1.)).xyz; float am=smoothstep(.8,7.,position.y)*.16; transformed.x+=sin(uTime*1.3+w0.x*.13+w0.z*.09)*am; transformed.z+=cos(uTime*1.1+w0.z*.12)*am; }
vW=(mm*vec4(transformed,1.)).xyz; vNw=normalize(mat3(mm)*normal);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vAux; varying vec4 vI; varying vec3 vT,vO,vW,vNw; varying float vLy; uniform float uOverlay,uWet,uLamp; uniform vec4 uLit;${GLSL_SKY}${GLSL_N}${GLSL_CLOUD}
float rect(vec2 f,vec4 r,vec2 w){ vec2 a=smoothstep(r.xy-w,r.xy+w,f)*(1.-smoothstep(r.zw-w,r.zw+w,f)); return a.x*a.y; }`)
      .replace('#include <color_fragment>', `
float kd=floor(vAux.z+.5); float pr=vAux.w; float tint=step(9.5,pr); pr-=tint*10.; vec3 bc=vColor.rgb*mix(vec3(1.),vT,tint); vec3 em=vec3(0.); float glo=0.; vec2 uv=vAux.xy; vec2 fw=fwidth(uv); float off=step(.5,vI.y); float ab=step(1.5,vI.y);
if(kd==1.||kd==2.||kd==3.||kd==4.){
  vec2 id=floor(uv+.0001), f=uv-id; vec2 w=max(fw*.6,vec2(.012)); float far=smoothstep(.35,.9,max(fw.x,fw.y)); vec4 r; float cov,lp;
  if(kd==1.){ r=pr<.5?vec4(.27,.24,.73,.80):pr<1.5?vec4(.22,.10,.78,.84):pr<2.5?vec4(.12,.18,.88,.82):vec4(.33,.12,.67,.86); cov=.30; lp=uLit.x; }
  else if(kd==2.){ r=vec4(-.1,.30,1.1,.86); cov=.56; lp=uLit.z; }
  else if(kd==3.){ r=vec4(.035,.06,.965,.95); cov=.86; lp=uLit.z*.85; }
  else { r=vec4(.05,.06,.95,.74); cov=.62; lp=uLit.y; }
  float m=mix(rect(f,r,w),cov,far); float hs=h21(id+vI.x*91.7+floor(vNw.x*3.+.37)*7.);
  if(kd==1.&&pr<.5){ float sh=rect(f,vec4(.12,.24,.265,.80),w)+rect(f,vec4(.735,.24,.88,.80),w); bc=mix(bc,bc*vec3(.62,.68,.72),sh*(1.-far)*.55); }
  if(kd==1.&&pr>1.5&&pr<2.5){ float bl=rect(f,vec4(.04,.0,.96,.17),w); bc=mix(bc,bc*.62,bl*(1.-far)); }
  if(kd==1.||kd==2.) bc*=1.-.16*(1.-far)*(1.-smoothstep(0.,.05,f.y));
  vec3 gc=kd==3.?mix(vec3(.025,.045,.06),vColor.rgb*.42,.65):vec3(.035,.05,.065); gc*=.75+.5*hs;
  vec3 V=normalize(cameraPosition-vW); vec3 N=normalize(vNw+vec3(h21(id)-.5,(h21(id+3.)-.5)*.6,h21(id+7.)-.5)*.035); float fr=kd==3.?.30+.7*pow(1.-abs(dot(N,V)),4.):.14+.7*pow(1.-abs(dot(N,V)),4.); vec3 R=reflect(-V,N); 
  vec3 rf=R.y>0.?skyCol(R):mix(uHor,vec3(.10,.12,.09)*(1.-uNight*.9),clamp(-R.y*3.,0.,1.)); glo=m*fr*(1.-uOverlay); em+=rf*glo*(1.-ab);
  float on=step(hs,lp)*uNight*(1.-off); float hw=h21(id*1.7+vI.x*13.); vec3 wc=kd==4.?mix(vec3(1.,.78,.45),vec3(.75,.88,1.),step(.6,hw)):(kd==1.?mix(vec3(1.,.62,.27),vec3(1.,.82,.55),hw):mix(vec3(1.,.80,.50),vec3(.78,.90,1.),step(.45,hw)));
  float bri=mix(on,lp*uNight*(1.-off),far)*m*(kd==4.?1.5:kd==3.?.62:.85)*(.55+.6*hw); em+=wc*bri*(1.-uOverlay);
  bc=mix(bc,gc,m*(1.-ab*.5)); if(ab>.5) bc=mix(bc,vec3(.22,.16,.10),rect(f,vec4(.2,.35,.8,.45),w));
}
else if(kd==5.){ float l=.86+.14*smoothstep(-.3,.3,sin(uv.x*5.2)); bc*=mix(l,.93,smoothstep(.1,.5,fw.x)); }
else if(kd==6.){ float on=max(pr,uNight)*(1.-off); em+=bc*on*(pr>0.?1.4:2.2)*(1.-uOverlay); }
else if(kd==7.){ bc*=.80+.42*vn(vW.xz*1.3)*(.6+.4*vn(vW.xz*5.)); }
else if(kd==8.){ float c=vn(vW.xz*1.4+uTime*.6)*vn(vW.xz*2.1-uTime*.5); bc=mix(bc,bc*1.7,smoothstep(.2,.5,c)); em+=skyCol(reflect(-normalize(cameraPosition-vW),vec3(0.,1.,0.)))*.22+bc*uNight*.8*(1.-off); }
else if(kd==9.){ vec2 f=fract(uv*vec2(.5,1.)); float g=rect(f,vec4(.03,.04,.97,.96),fw); bc=mix(vec3(.45),vec3(.016,.035,.11),g); vec3 V=normalize(cameraPosition-vW); em+=skyCol(reflect(-V,vNw))*(.10+.5*pow(1.-abs(dot(V,vNw)),4.))*g*(1.-uOverlay); }
else if(kd==10.){ float l=fract(uv.y*2.4); bc*=mix(.84+.24*l,.96,smoothstep(.12,.5,fw.y*2.4))*(.93+.14*h21(floor(uv*vec2(1.6,2.4)))); }
else if(kd==11.){ bc*=.72+.5*vn(vW.xz*1.1+vW.y*.9); bc*=.72+.3*smoothstep(0.,6.,vLy); }
else if(kd==12.){ em+=vec3(1.,.05,.03)*step(.55,fract(uTime*.55+vI.x))*(.3+uNight*3.); }
else if(kd==13.){ vec2 f=vec2(fract(uv.x/2.6),uv.y); float l=(1.-smoothstep(.02,.05+fw.x*.4,min(f.x,1.-f.x)))*step(.06,fract(uv.y/12.))*step(fract(uv.y/12.),.42); bc=mix(bc,vec3(.75),l*.8*(1.-smoothstep(.2,.7,fw.x))); }
else if(kd==14.){ vec3 V=normalize(cameraPosition-vW); float fr=.12+.8*pow(1.-abs(dot(vNw,V)),3.); em+=skyCol(reflect(-V,vNw))*fr*(1.-uOverlay)+bc*vec3(1.,.8,.5)*uNight*.8*(1.-off)*(1.-uOverlay); }
else if(kd==15.){ bc*=.78+.3*step(.42,fract(uv.x*.55))*(.8+.4*vn(vW.xz)); }
else if(kd==16.){ vec2 b=vec2(uv.x*2.+step(.5,fract(uv.y*2.))*.5,uv.y*4.); bc*=mix(.86+.2*h21(floor(b)),.95,smoothstep(.2,.8,fw.y*4.)); }
else if(kd==17.){ vec2 b=floor(uv*.8); vec2 q=fract(uv*.8); float j=rect(q,vec4(.03,.03,.97,.97),fw); bc*=mix(1.,(.88+.16*h21(b))*(.72+.28*j),1.-smoothstep(.25,.8,fw.x)); }
else if(kd==18.){ vec2 b=floor(uv*3.); float t=floor(uTime*.4+vI.x*7.); vec3 a=vec3(h21(vec2(t,1.)),h21(vec2(t,2.)),h21(vec2(t,3.))); float s=.5+.5*sin(uv.x*.8+uv.y*(1.+a.x*2.)+uTime*1.5+t); bc=mix(a*.9,vec3(.95,.2+a.y*.6,.3+a.z*.6),s*step(.3,h21(b+t))); em+=bc*(.35+uNight*1.3)*(1.-off)*(1.-uOverlay); }
else if(kd==19.){ vec2 q=fract(uv*vI.zw/2.6); if(min(min(q.x,1.-q.x),min(q.y,1.-q.y))>.055&&abs(q.x-q.y)>.05) discard; bc=vec3(.62,.42,.12); }
if(kd<.5||kd==16.||kd==5.) bc*=.95+.09*vn(vW.xz*.6+vW.y*.5);
if(ab>.5) bc=mix(bc,vec3(dot(bc,vec3(.33))),.7)*.55; if(vI.y>2.5) bc*=.25;
bc=mix(bc,bc*.72,uWet*step(.5,vNw.y));
diffuseColor.rgb=bc*cloudSh(vW.xz);
if(uOverlay>.01){ float sh=dot(bc,vec3(.33)); diffuseColor.rgb=mix(diffuseColor.rgb,vO*(.72+.35*min(sh,1.)),uOverlay); }
em+=bc*vec3(1.,.60,.26)*uNight*.62*uLamp*exp(-max(vLy,0.)*.17)*(1.-uOverlay)*(kd==11.||kd==7.?.35:1.)*step(.001,vI.w);
em+=vO*uOverlay*uNight*.35;
`).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=em;');
  };
  return m;
}
let bldMat;

/* ── ensembles d’instances ── */
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v3 = new THREE.Vector3(), _s3 = new THREE.Vector3(1, 1, 1), _up = new THREE.Vector3(0, 1, 0);
const mat = (x, y, z, ry = 0, sx = 1, sy = sx, sz = sx) => _m4.compose(_v3.set(x, y, z), _q.setFromAxisAngle(_up, ry), _s3.set(sx, sy, sz));
class Pool {
  constructor(geo, material, scene, cap = 8, o = {}) { this.geo = geo; this.material = material; this.scene = scene; this.n = 0; this.own = []; this.o = o; this.alloc(cap); }
  alloc(cap) {
    const old = this.mesh, g = this.geo.clone ? new THREE.BufferGeometry() : null; for (const k in this.geo.attributes) if (k[0] !== 'i') g.setAttribute(k, this.geo.attributes[k]); g.setIndex(this.geo.index); g.boundingSphere = this.geo.boundingSphere;
    const mk = (k, n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * n), n); if (old) a.array.set(old.geometry.attributes[k].array.subarray(0, this.n * n)); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; };
    this.D = mk('iData', 4); this.C = mk('iTint', 3); this.O = mk('iOv', 3);
    const m = new THREE.InstancedMesh(g, this.material, cap); if (old) { m.instanceMatrix.array.set(old.instanceMatrix.array.subarray(0, this.n * 16)); this.scene.remove(old); old.dispose(); }
    m.count = this.n; m.frustumCulled = false; m.castShadow = this.o.shadow !== false; m.receiveShadow = this.o.recv !== false; if (this.o.order) m.renderOrder = this.o.order; m.visible = this.n > 0; this.mesh = m; this.cap = cap; this.scene.add(m);
  }
  add(owner, m, tint = [1, 1, 1], data = [0, 0, 0, 1]) { if (this.n >= this.cap) this.alloc(this.cap * 2); const i = this.n++; this.own[i] = owner; this.mesh.count = this.n; this.mesh.visible = true; this.setM(i, m); this.C.array.set(tint, i * 3); this.D.array.set(data, i * 4); this.O.array.set([.8, .82, .84], i * 3); this.C.needsUpdate = this.D.needsUpdate = this.O.needsUpdate = true; return i; }
  setM(i, m) { m.toArray(this.mesh.instanceMatrix.array, i * 16); this.mesh.instanceMatrix.needsUpdate = true; }
  setD(i, k, v) { const a = this.D.array; if (a[i * 4 + k] !== v) { a[i * 4 + k] = v; this.D.needsUpdate = true; } }
  setO(i, r, g, b) { const a = this.O.array; a[i * 3] = r; a[i * 3 + 1] = g; a[i * 3 + 2] = b; this.O.needsUpdate = true; }
  remove(i) { const l = --this.n; if (i !== l) { const A = this.mesh.instanceMatrix.array; A.copyWithin(i * 16, l * 16, l * 16 + 16); this.D.array.copyWithin(i * 4, l * 4, l * 4 + 4); this.C.array.copyWithin(i * 3, l * 3, l * 3 + 3); this.O.array.copyWithin(i * 3, l * 3, l * 3 + 3); const o = this.own[i] = this.own[l]; this.mesh.instanceMatrix.needsUpdate = this.D.needsUpdate = this.C.needsUpdate = this.O.needsUpdate = true; if (o) o.pi = i; } this.own.length = l; this.mesh.count = l; this.mesh.visible = l > 0; }
  clear() { this.n = 0; this.own.length = 0; this.mesh.count = 0; this.mesh.visible = false; }
}
