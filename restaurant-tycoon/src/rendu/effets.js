// Vapeur, flammes, pièces, confettis, bulles : tout est instancié.
import * as THREE from 'three';
import { geo } from './geo.js';
const R = Math.random, entre = (a, b) => a + R() * (b - a), col = new THREE.Color();

// Vignettes toujours tournées vers la caméra (disque doux, flamme ou image de l'atlas).
export class Vignettes {
  constructor(scene, max, additif, atlas) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.pos = at('iPos', 3); this.cou = at('iCol', 4); this.inf = at('iInf', 4); this.max = max; this.n = 0; g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: additif ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { atlas: { value: atlas }, nb: { value: 10 } },
      vertexShader: `attribute vec3 iPos; attribute vec4 iCol; attribute vec4 iInf; varying vec4 vC; varying vec2 vU; varying vec2 vI;
        void main(){ vC=iCol; vU=position.xy+0.5; vI=iInf.zw; vec4 p=viewMatrix*vec4(iPos,1.0); float c=cos(iInf.y),s=sin(iInf.y); vec2 q=mat2(c,s,-s,c)*position.xy; if(iInf.w>1.5&&iInf.w<2.5) q.y*=1.5; p.xy+=q*iInf.x; gl_Position=projectionMatrix*p; if(iInf.w>0.5&&iInf.w<1.5) gl_Position.z-=0.02*gl_Position.w; }`,
      fragmentShader: `uniform sampler2D atlas; uniform float nb; varying vec4 vC; varying vec2 vU; varying vec2 vI;
        void main(){ vec2 d=vU-0.5; if(vI.y>0.5&&vI.y<1.5){ float n=floor(vI.x+0.5); float r=floor((n+0.5)/nb); vec2 u=(vec2(n-r*nb,nb-1.0-r)+vU)/nb; vec4 t=texture2D(atlas,u); if(t.a<0.02) discard; gl_FragColor=vec4(t.rgb*vC.rgb,t.a*vC.a); }
          else if(vI.y>1.5&&vI.y<2.5){ float w=0.42*(1.0-vU.y)*smoothstep(0.0,0.25,vU.y)+0.02; float a=smoothstep(w,w*0.2,abs(d.x))*smoothstep(1.0,0.5,vU.y); gl_FragColor=vec4(mix(vC.rgb,vec3(1.0,0.95,0.7),smoothstep(0.55,0.0,vU.y+abs(d.x))),a*vC.a); }
          else if(vI.y>2.5){ float r=length(d)*2.0; float a=smoothstep(1.0,0.9,r)*smoothstep(0.68,0.78,r); float g=atan(d.x,d.y)/6.2832+0.5; a*=step(g,vI.x); gl_FragColor=vec4(vC.rgb,a*vC.a); }
          else { float a=smoothstep(0.5,0.0,length(d)); gl_FragColor=vec4(vC.rgb,a*a*vC.a); }
          #include <colorspace_fragment>
        }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = additif ? 6 : 5; scene.add(this.mesh);
  }
  debut() { this.n = 0; }
  // mode : 0 doux, 1 atlas, 2 flamme, 3 anneau
  met(x, y, z, taille, c, a, mode = 0, val = 0, rot = 0) { const i = this.n; if (i >= this.max) return; this.pos.setXYZ(i, x, y, z); col.set(c); this.cou.setXYZW(i, col.r, col.g, col.b, a); this.inf.setXYZW(i, taille, rot, val, mode); this.n++; }
  fin() { this.mesh.geometry.instanceCount = this.n; for (const a of [this.pos, this.cou, this.inf]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true; } this.mesh.visible = this.n > 0; }
}

export class Effets {
  constructor(scene, mat, atlas) {
    this.doux = new Vignettes(scene, 420, false, atlas); this.feu = new Vignettes(scene, 260, true, atlas); this.p = []; this.pieces = []; this.vols = []; this.densite = 1; this.cible = new THREE.Vector3();
    const inst = (f, n) => { const m = new THREE.InstancedMesh(geo(f), mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); m.frustumCulled = false; m.count = 0; scene.add(m); return m; };
    this.mPiece = inst((g) => { g.cyl(0.15, 0.15, 0.045, '#ffc52e', 0, 0, 0, { rx: Math.PI / 2, centre: 1, n: 14, met: 0.7, rug: 0.25, lum: 0.35 }); g.cyl(0.1, 0.1, 0.055, '#ffe07a', 0, 0, 0, { rx: Math.PI / 2, centre: 1, n: 12, met: 0.6, rug: 0.25, lum: 0.35 }); }, 110);
    this.mConf = inst((g) => g.boite(0.13, 0.02, 0.08, '#ffffff', 0, 0, 0, { b: 0 }), 260);
    this.mBloc = inst((g) => g.boite(0.16, 0.16, 0.16, '#ffffff', 0, -0.08, 0, { b: 0.03 }), 120);
    this.o = new THREE.Object3D();
  }
  ajoute(q) { if (this.p.length < 520) this.p.push({ t: 0, vx: 0, vy: 0, vz: 0, g: 0, r: 0, vr: 0, a: 1, ...q }); }
  vapeur(x, y, z, f = 1, c = '#ffffff') { if (R() < f * this.densite) this.ajoute({ k: 'doux', x: x + entre(-0.1, 0.1), y, z: z + entre(-0.1, 0.1), vx: entre(-0.05, 0.05), vy: entre(0.35, 0.6), vz: 0, d: entre(1, 1.7), s: 0.16, s2: 0.6, c, a: 0.3 }); }
  flamme(x, y, z, f = 1, taille = 0.3, c = '#ff8a2a') { if (R() < f * this.densite) this.ajoute({ k: 'feu', x: x + entre(-0.13, 0.13), y, z: z + entre(-0.08, 0.08), vy: entre(0.3, 0.7), d: entre(0.25, 0.5), s: taille, s2: taille * 0.35, c, a: 0.9 }); }
  poussiere(x, y, z, n = 10, r = 0.6, c = '#efe2cc') { for (let i = 0; i < n * this.densite; i++) { const a = R() * 6.28, v = entre(0.6, 2); this.ajoute({ k: 'doux', x: x + Math.cos(a) * r * 0.5, y: y + entre(0, 0.3), z: z + Math.sin(a) * r * 0.5, vx: Math.cos(a) * v, vy: entre(0.3, 1), vz: Math.sin(a) * v, fr: 2.6, d: entre(0.5, 1), s: 0.35, s2: 0.95, c, a: 0.5 }); } }
  etincelles(x, y, z, n = 12, c = '#ffe07a', v = 2) { for (let i = 0; i < n * this.densite; i++) { const a = R() * 6.28, h = entre(0.4, 1.6); this.ajoute({ k: 'feu', x, y, z, vx: Math.cos(a) * v * R(), vy: h * v * 0.9, vz: Math.sin(a) * v * R(), g: -4, d: entre(0.4, 0.9), s: entre(0.1, 0.22), s2: 0.02, c, a: 1 }); } }
  confettis(x, y, z, n = 60, v = 5) { const C = ['#e5432d', '#ffc93f', '#35b5ab', '#ff6fa0', '#7a5af0', '#ffffff']; for (let i = 0; i < n * this.densite; i++) { const a = R() * 6.28; this.ajoute({ k: 'conf', x, y, z, vx: Math.cos(a) * v * R(), vy: v * entre(0.6, 1.4), vz: Math.sin(a) * v * R(), g: -5, fr: 0.9, d: entre(1.6, 3.2), s: 1, s2: 0.7, c: C[i % 6], r: R() * 6, vr: entre(-9, 9) }); } }
  miettes(x, y, z, couleurs, n = 4) { for (let i = 0; i < n; i++) this.ajoute({ k: 'bloc', x, y, z, vx: entre(-1, 1), vy: entre(1.2, 2.2), vz: entre(-0.8, 0.8), g: -9, d: 0.45, s: 0.4, s2: 0.25, c: couleurs[i % couleurs.length], r: R() * 6, vr: 8 }); }
  coeurs(x, y, z, n = 3, img = 0) { for (let i = 0; i < n; i++) this.ajoute({ k: 'img', img, x: x + entre(-0.3, 0.3), y: y + entre(0, 0.3), z, vx: entre(-0.25, 0.25), vy: entre(0.7, 1.2), d: entre(0.9, 1.5), s: 0.2, s2: 0.4, c: '#ffffff', a: 1 }); }
  lancerPieces(x, y, z, n) { n = Math.max(1, Math.round(n * Math.max(0.5, this.densite))); for (let i = 0; i < n && this.pieces.length < 105; i++) { const a = R() * 6.28, v = entre(0.4, 1.5); this.pieces.push({ x, y, z, vx: Math.cos(a) * v, vy: entre(3, 4.6), vz: Math.sin(a) * v, t: -i * 0.035, r: R() * 6 }); } }
  // Un plat qui saute d'un point à un autre (camion des commandes géantes)
  volPlat(im, a, b) { this.vols.push({ im, a, b, t: 0 }); }
  maj(dt, cam) {
    this.doux.debut(); this.feu.debut(); let nc = 0, nb = 0; const o = this.o, P = this.p; let j = 0;
    for (const q of P) {
      q.t += dt; if (q.t >= q.d) continue; P[j++] = q; const u = q.t / q.d; const fr = q.fr ? Math.exp(-q.fr * dt) : 1; q.vx *= fr; q.vz *= fr; q.vy = (q.vy + q.g * dt) * (q.k === 'conf' ? fr : 1); q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.r += q.vr * dt; if (q.y < 0.03 && q.g) { q.y = 0.03; q.vy = 0; q.vx *= 0.8; q.vz *= 0.8; q.vr = 0; }
      const s = q.s + (q.s2 - q.s) * u;
      if (q.k === 'doux') this.doux.met(q.x, q.y, q.z, s, q.c, q.a * Math.sin(Math.min(1, u * 1.15) * Math.PI) );
      else if (q.k === 'feu') this.feu.met(q.x, q.y, q.z, s, q.c, q.a * (1 - u * u), q.g ? 0 : 2);
      else if (q.k === 'img') this.doux.met(q.x, q.y, q.z, s, q.c, Math.min(1, (1 - u) * 2.5), 1, q.img);
      else { const im = q.k === 'conf' ? this.mConf : this.mBloc, i = q.k === 'conf' ? nc++ : nb++; if (i >= im.instanceMatrix.count) continue; o.position.set(q.x, q.y, q.z); o.rotation.set(q.r, q.r * 0.7, q.r * 1.3); o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, col.set(q.c)); }
    }
    P.length = j; this.mConf.count = Math.min(nc, 260); this.mBloc.count = Math.min(nb, 120);
    let k = 0, n = 0, arrivees = 0;
    for (const q of this.pieces) {
      q.t += dt; q.r += dt * 11; let vis = q.t > 0;
      if (q.t > 0 && q.t < 0.55) { q.vy -= 11 * dt; q.x += q.vx * dt; q.y = Math.max(0.12, q.y + q.vy * dt); q.z += q.vz * dt; q.sx = q.x; q.sy = q.y; q.sz = q.z; }
      else if (q.t >= 0.55) { const u = (q.t - 0.55) / 0.55, e = u * u; q.x = q.sx + (this.cible.x - q.sx) * e; q.y = q.sy + (this.cible.y - q.sy) * e + Math.sin(u * Math.PI) * 0.6; q.z = q.sz + (this.cible.z - q.sz) * e; if (u >= 1) { arrivees++; continue; } }
      this.pieces[k++] = q; if (!vis) continue; const d = cam.position.distanceTo(o.position.set(q.x, q.y, q.z)); o.rotation.set(0, q.r, 0); o.scale.setScalar(q.t > 0.55 ? Math.max(0.25, Math.min(1.15, d / 22 + 0.3)) : Math.min(1, q.t * 8)); o.updateMatrix(); this.mPiece.setMatrixAt(n++, o.matrix);
    }
    this.pieces.length = k; this.mPiece.count = n; for (const m of [this.mPiece, this.mConf, this.mBloc]) { m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
    return arrivees;
  }
  fin() { this.doux.fin(); this.feu.fin(); }
}
