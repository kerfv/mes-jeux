// Le moteur d'image : dessine le monde, ajoute le flou de vitesse et l'éclat, puis pose le vélo par-dessus, bien net.
import * as THREE from 'three';

export class Moteur {
  constructor(toile, qualite) {
    const r = (this.r = new THREE.WebGLRenderer({ canvas: toile, antialias: true, powerPreference: 'high-performance', stencil: false }));
    r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = 1.12; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.autoClear = false; r.info.autoReset = false;
    this.qualite = qualite; this.scene = new THREE.Scene(); this.scene.fog = new THREE.FogExp2(0x888888, 0.0005); this.cam = new THREE.PerspectiveCamera(74, 1, 0.25, 9000);
    this.sceneVelo = new THREE.Scene(); this.sceneVelo.fog = null; this.camVelo = new THREE.PerspectiveCamera(60, 1, 0.05, 20);
    this.soleil = new THREE.DirectionalLight(0xffffff, 4); this.soleil.castShadow = true; const s = this.soleil.shadow; s.mapSize.set(qualite > 1 ? 2048 : 1024, qualite > 1 ? 2048 : 1024); s.camera.near = 1; s.camera.far = 330; s.bias = -0.0006; s.normalBias = 0.06; this.demi = qualite > 0 ? 52 : 40; Object.assign(s.camera, { left: -this.demi, right: this.demi, top: this.demi, bottom: -this.demi });
    this.ciel = new THREE.HemisphereLight(0xffffff, 0x888888, 1.4); this.scene.add(this.soleil, this.soleil.target, this.ciel);
    this.sVelo = new THREE.DirectionalLight(0xffffff, 3); this.cVelo = new THREE.HemisphereLight(0xffffff, 0x666666, 1.2); this.sceneVelo.add(this.sVelo, this.sVelo.target, this.cVelo);
    const cible = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
    this.rt = cible({ depthBuffer: true, samples: qualite > 0 ? 4 : 0 }); this.a = cible(); this.b = cible();
    const vs = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }', mat = (fs, u) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
    this.mClair = mat('varying vec2 vUv; uniform sampler2D t; uniform vec2 p; void main() { vec3 c = vec3( 0.0 ); for ( int y = 0; y < 2; y++ ) for ( int x = 0; x < 2; x++ ) c += min( texture2D( t, vUv + ( vec2( x, y ) * 2.0 - 1.0 ) * p ).rgb, vec3( 6.0 ) ); c *= 0.25; float l = max( c.r, max( c.g, c.b ) ); gl_FragColor = vec4( c * smoothstep( 0.72, 1.7, l ), 1.0 ); }', { t: { value: null }, p: { value: new THREE.Vector2() } });
    this.mFlou = mat('varying vec2 vUv; uniform sampler2D t; uniform vec2 p; void main() { vec3 c = texture2D( t, vUv ).rgb * 0.2; for ( int i = 1; i < 6; i++ ) { float f = float( i ), w = 0.16 * exp( - f * f * 0.09 ); c += ( texture2D( t, vUv + p * f * 1.6 ).rgb + texture2D( t, vUv - p * f * 1.6 ).rgb ) * w; } gl_FragColor = vec4( c * 0.86, 1.0 ); }', { t: { value: null }, p: { value: new THREE.Vector2() } });
    this.mFin = mat(`varying vec2 vUv; uniform sampler2D t, e; uniform vec2 uFuite; uniform float uVite, uAsp, uTemps, uBlanc, uEclat, uSombre;
      float g( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }
      void main() {
        vec2 d = vUv - uFuite; vec2 q = d * vec2( uAsp, 1.0 ) / max( uAsp, 0.62 ); float r = length( q );
        // Le flou suit la fuite de la route : fort près des roues, nul au loin.
        float bas = smoothstep( 0.02, 0.75, - d.y ), cote = smoothstep( 0.3, 0.95, r );
        float f = uVite * ( bas * 0.105 + cote * 0.05 * ( d.y > 0.0 ? 0.45 : 1.0 ) ); float j = g( gl_FragCoord.xy + fract( uTemps ) * 61.0 ) - 0.5; vec3 c = vec3( 0.0 );
        for ( int i = 0; i < 9; i++ ) c += texture2D( t, vUv - d * f * ( ( float( i ) + j ) / 8.0 - 0.5 ) ).rgb; c /= 9.0;
        c += texture2D( e, vUv ).rgb * uEclat;
        float v = length( ( vUv - 0.5 ) * vec2( 0.85, 1.0 ) ); c *= 1.0 - 0.52 * smoothstep( 0.34, 0.82, v );
        c = mix( c, vec3( 2.6, 2.4, 2.1 ), uBlanc ); c *= 1.0 - uSombre;
        gl_FragColor = vec4( c, 1.0 );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        vec3 s = gl_FragColor.rgb; float l = dot( s, vec3( 0.3, 0.59, 0.11 ) );
        s = mix( vec3( l ), s, 1.16 ); s = mix( s, s * s * ( 3.0 - 2.0 * s ), 0.42 ); s += ( vec3( 0.012, 0.004, -0.014 ) ) * smoothstep( 0.3, 0.9, l ) + vec3( -0.008, 0.002, 0.014 ) * ( 1.0 - smoothstep( 0.0, 0.4, l ) );
        gl_FragColor.rgb = s + ( g( gl_FragCoord.yx + fract( uTemps * 1.3 ) * 37.0 ) - 0.5 ) * 0.014;
      }`, { t: { value: null }, e: { value: null }, uFuite: { value: new THREE.Vector2(0.5, 0.6) }, uVite: { value: 0 }, uAsp: { value: 1 }, uTemps: { value: 0 }, uBlanc: { value: 0 }, uEclat: { value: 0.42 }, uSombre: { value: 0 } });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mFin); this.quad.frustumCulled = false; this.plat = new THREE.Scene(); this.plat.add(this.quad); this.camPlat = new THREE.Camera();
    this.dpr = Math.min(window.devicePixelRatio || 1, qualite > 1 ? 2 : qualite > 0 ? 1.6 : 1.1); this.echelle = 1; this.lent = 0; this.mesure = 0; this.v = new THREE.Vector3(); this.flouOk = true;
  }
  taille(w, h) {
    this.w = w; this.h = h; const d = this.dpr * this.echelle; this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); const W = Math.round(w * d), H = Math.round(h * d);
    this.rt.setSize(W, H); this.a.setSize(W >> 3, H >> 3); this.b.setSize(W >> 3, H >> 3); const asp = w / h; this.cam.aspect = this.camVelo.aspect = asp; this.mFin.uniforms.uAsp.value = asp;
    this.cam.fov = asp < 1 ? 76 : 64; this.cam.updateProjectionMatrix();
    // Le guidon doit toujours remplir le bas de l'écran, debout comme couché.
    const large = asp < 1 ? 0.99 : Math.min(1.75, 0.95 * asp); this.camVelo.fov = (2 * Math.atan(large / 2 / asp / 0.9) * 180) / Math.PI; if (asp >= 1) this.camVelo.fov = 50; this.camVelo.updateProjectionMatrix();
  }
  lumiere(c) { this.soleil.color.set(c.couleurSoleil); this.soleil.intensity = c.forceSoleil; this.ciel.color.set(c.hemiHaut); this.ciel.groundColor.set(c.hemiBas); this.ciel.intensity = c.forceHemi; this.sVelo.color.set(c.couleurSoleil); this.cVelo.color.set(c.hemiHaut); this.cVelo.groundColor.set(c.hemiBas); this.scene.background = null; }
  ombre(centre, dir) { // la carte d'ombre suit le vélo, calée sur ses propres pixels pour ne pas scintiller
    const c = this.soleil.shadow.camera, p = (2 * this.demi) / this.soleil.shadow.mapSize.x; const x = this.v.set(0, 1, 0).cross(dir).normalize().clone(), y = dir.clone().cross(x), a = Math.round(centre.dot(x) / p) * p, b = Math.round(centre.dot(y) / p) * p, k = centre.dot(dir); const q = x.multiplyScalar(a).add(y.multiplyScalar(b)).addScaledVector(dir, k); this.soleil.target.position.copy(q); this.soleil.position.copy(q).addScaledVector(dir, 170); void c; this.soleil.target.updateMatrixWorld();
  }
  dessine(dt, vite, temps) {
    const r = this.r, q = this.quad; r.info.reset();
    r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, this.cam);
    const passe = (m, cible) => { q.material = m; r.setRenderTarget(cible); r.render(this.plat, this.camPlat); };
    r.shadowMap.autoUpdate = false;
    this.mClair.uniforms.t.value = this.rt.texture; this.mClair.uniforms.p.value.set(1.5 / this.rt.width, 1.5 / this.rt.height); passe(this.mClair, this.a);
    this.mFlou.uniforms.t.value = this.a.texture; this.mFlou.uniforms.p.value.set(1 / this.a.width, 0); passe(this.mFlou, this.b); this.mFlou.uniforms.t.value = this.b.texture; this.mFlou.uniforms.p.value.set(0, 1 / this.a.height); passe(this.mFlou, this.a);
    const u = this.mFin.uniforms; u.t.value = this.rt.texture; u.e.value = this.a.texture; u.uVite.value = this.flouOk ? vite : 0; u.uTemps.value = temps % 100; passe(this.mFin, null);
    r.clearDepth(); if (this.velo !== false) r.render(this.sceneVelo, this.camVelo); r.shadowMap.autoUpdate = true;
    // Si l'appareil peine, on baisse la finesse de l'image avant de perdre en fluidité.
    if (dt > 0 && dt < 0.2 && !this.fige) { this.mesure += dt; this.nb = (this.nb || 0) + 1; if (this.mesure > 1.6) { const m = this.mesure / this.nb; this.mesure = this.nb = 0; if (m > 0.0215 && this.echelle > 0.5) { this.echelle = Math.max(0.5, this.echelle * 0.86); this.taille(this.w, this.h); this.stable = 0; } else if (m < 0.0172 && this.echelle < 1 && ++this.stable > 6) { this.echelle = Math.min(1, this.echelle * 1.08); this.taille(this.w, this.h); this.stable = -20; } } }
  }
}
