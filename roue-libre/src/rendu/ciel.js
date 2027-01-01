// Ciel, nuages, sol lointain, rayons de lumière et poussières dans l'air.
// Le ciel et le sol sont peints une seule fois par la carte graphique au chargement du monde.
import * as THREE from 'three';
import { PARTAGE, habille } from './matieres.js';
import { graine } from '../hasard.js';

const BRUIT = `
float h21( vec2 p ) { p = fract( p * vec2( 123.34, 345.45 ) ); p += dot( p, p + 34.345 ); return fract( p.x * p.y ); }
float h31( vec3 p ) { p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.x + p.y ) * p.z ); }
float n3( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( mix( h31( i ), h31( i + vec3( 1, 0, 0 ) ), f.x ), mix( h31( i + vec3( 0, 1, 0 ) ), h31( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( h31( i + vec3( 0, 0, 1 ) ), h31( i + vec3( 1, 0, 1 ) ), f.x ), mix( h31( i + vec3( 0, 1, 1 ) ), h31( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
float fbm( vec3 p ) { float a = 0.5, s = 0.0; for ( int i = 0; i < 6; i++ ) { s += a * n3( p ); p = p * 2.03 + 11.7; a *= 0.5; } return s; }
float bulles( vec3 p ) { float a = 0.55, s = 0.0; for ( int i = 0; i < 6; i++ ) { s += a * ( 1.0 - abs( n3( p ) * 2.0 - 1.0 ) ); p = p * 2.07 + 5.3; a *= 0.5; } return s; }
`;
const PLEIN = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';
function cuire(rendu, w, h, frag, uniforms, o = {}) {
  const rt = new THREE.WebGLRenderTarget(w, h, { type: o.type || THREE.HalfFloatType, depthBuffer: false, generateMipmaps: !!o.mip, minFilter: o.mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: o.mip ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping, anisotropy: o.mip ? 8 : 1 });
  const m = new THREE.ShaderMaterial({ vertexShader: PLEIN, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false }), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), s = new THREE.Scene(); q.frustumCulled = false; s.add(q);
  rendu.setRenderTarget(rt); rendu.render(s, new THREE.Camera()); rendu.setRenderTarget(null); m.dispose(); q.geometry.dispose(); return rt;
}
const col = (h) => ({ value: new THREE.Color(h) });
// Direction du soleil : 0° = droit devant (vers -z), positif = à gauche.
export const versSoleil = ([cote, haut], o = new THREE.Vector3()) => { const a = (cote * Math.PI) / 180, e = (haut * Math.PI) / 180; return o.set(-Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); };

export function creerCiel(rendu, scene, monde, qualite, jeter) {
  const c = monde.ciel, sol = versSoleil(c.soleil);
  PARTAGE.uBrume.value.set(c.brume); PARTAGE.uHorizon.value.set(c.horizon); PARTAGE.uLueur.value.set(c.lueur); PARTAGE.uSoleil.value.copy(sol); PARTAGE.uPortee.value = c.portee; PARTAGE.uAllume.value = monde.ville.allume; PARTAGE.uNuit.value = monde.nuit ? 1 : 0;
  // --- le ciel, déplié en une image : beaucoup de finesse près de l'horizon ---
  const W = qualite > 0 ? 2048 : 1024;
  const rt = cuire(rendu, W, W / 2, `varying vec2 vUv; uniform vec3 uHaut, uHor, uLueur, uBas, uNua, uOmb, uSol; uniform float uEto, uAur, uPla, uGr; ${BRUIT}
    void main() {
      float az = vUv.x * 6.2831853, t = vUv.y * 2.0 - 1.0, el = sign( t ) * t * t * 1.5707963;
      vec3 d = vec3( cos( el ) * sin( az ), sin( el ), cos( el ) * cos( az ) );
      float s = max( dot( d, uSol ), 0.0 ), e = max( d.y, 0.0 );
      vec3 c = mix( uHor, uHaut, smoothstep( 0.0, 0.62, pow( e, 0.72 ) ) );
      c = mix( c, uLueur, 0.55 * pow( s, 5.0 ) * ( 1.0 - 0.5 * e ) );
      c = mix( c, uBas, smoothstep( 0.0, -0.09, d.y ) );
      if ( uEto > 0.0 && d.y > -0.05 ) { vec3 g = floor( d * 260.0 ); float h = h31( g + 3.0 ); vec3 f = fract( d * 260.0 ) - 0.5; c += uEto * step( 0.9962, h ) * smoothstep( 0.34, 0.0, length( f ) ) * ( 0.5 + 1.6 * fract( h * 3111.0 ) ) * vec3( 0.9, 0.95, 1.1 ) * smoothstep( -0.05, 0.25, d.y );
        c += uEto * 0.05 * vec3( 0.6, 0.65, 1.0 ) * pow( fbm( d * 3.0 + 9.0 ), 2.0 ) * smoothstep( 0.0, 0.5, d.y ); }
      if ( uAur > 0.0 ) { for ( int i = 0; i < 3; i++ ) { float k = float( i ); float az2 = az + 0.35 * fbm( vec3( az * 2.0 + k * 7.0, k, 1.0 ) ); float base = 0.16 + k * 0.13 + 0.16 * fbm( vec3( sin( az ) * 2.2, cos( az ) * 2.2, k * 4.0 ) ); float q = d.y - base; float r = smoothstep( 0.0, 0.03, q ) * exp( - q * 5.2 ); r *= 0.45 + 0.9 * n3( vec3( sin( az2 ) * 38.0, cos( az2 ) * 38.0, k ) ); r *= smoothstep( 0.3, 0.62, fbm( vec3( sin( az ) * 1.7, cos( az ) * 1.7, k * 3.0 + 2.0 ) ) ); c += uAur * r * mix( vec3( 0.14, 1.0, 0.5 ), vec3( 0.55, 0.25, 1.0 ), smoothstep( 0.05, 0.38, q ) ) * 1.15; } }
      if ( uPla > 0.0 ) { vec3 p = normalize( vec3( 0.42, 0.33, -0.86 ) ); vec3 x = normalize( cross( p, vec3( 0, 1, 0 ) ) ), y = cross( x, p ); vec2 q = vec2( dot( d, x ), dot( d, y ) ) / 0.2; float r = length( q ); if ( dot( d, p ) > 0.0 ) { if ( r < 1.0 ) { vec3 n = vec3( q, sqrt( 1.0 - r * r ) ); float l = clamp( dot( n, normalize( vec3( -0.75, 0.45, 0.55 ) ) ), 0.0, 1.0 ); float t2 = fbm( n * 2.4 + 4.0 ); vec3 g = mix( vec3( 0.05, 0.2, 0.55 ), vec3( 0.2, 0.42, 0.14 ), smoothstep( 0.5, 0.56, t2 ) ); g = mix( g, vec3( 0.95 ), smoothstep( 0.5, 0.68, fbm( n * vec3( 3.0, 5.0, 3.0 ) + 20.0 ) ) * 0.9 ); c = mix( c, g * ( 0.04 + 1.5 * l ) + vec3( 0.2, 0.45, 0.9 ) * pow( r, 6.0 ) * l, smoothstep( 1.0, 0.985, r ) ); } else c += vec3( 0.12, 0.3, 0.7 ) * exp( - ( r - 1.0 ) * 9.0 ) * 0.5; } }
      // Cumulus : une barrière de nuages bourgeonnants posée sur l'horizon
      for ( int k = 0; k < 3; k++ ) {
        float K = float( k ); float bas = -0.05 + K * 0.026, ht = 0.05 + 0.022 * K; float a2 = az + K * 1.7 + uGr;
        vec3 q = vec3( sin( a2 ) * ( 15.0 - K * 3.4 ), d.y * ( 26.0 - 5.0 * K ), cos( a2 ) * ( 15.0 - K * 3.4 ) );
        float amas = fbm( vec3( sin( a2 ) * 3.1, K * 3.0, cos( a2 ) * 3.1 ) ), forme = bulles( q * 0.55 + 3.0 * K ) * 0.62 + fbm( q * 1.8 ) * 0.38;
        float haut2 = bas + ht * smoothstep( 0.3, 0.66, amas ) * 1.9; float dens = forme - 0.42 - max( 0.0, d.y - bas ) / max( haut2 - bas, 0.004 ) * 0.42 - smoothstep( bas, bas - 0.05, d.y ) * 0.55;
        float al = smoothstep( 0.0, 0.055, dens );
        vec3 q2 = q + vec3( uSol.x * 0.5, 0.95, uSol.z * 0.5 ) * 0.55; float forme2 = bulles( q2 * 0.55 + 3.0 * K ) * 0.62 + fbm( q2 * 1.8 ) * 0.38;
        float lum = clamp( 0.42 + ( forme - forme2 ) * 4.6 + ( d.y - bas ) * 5.0, 0.0, 1.0 );
        vec3 n = mix( uOmb, uNua, lum ); n = mix( n, uLueur, 0.35 * pow( s, 4.0 ) ); n = mix( n, uHor, 0.2 - 0.08 * K );
        c = mix( c, n, al * ( 0.94 - 0.1 * K ) );
      }
      // Voiles hauts
      { vec2 q = d.xz / ( e + 0.16 ); float v = fbm( vec3( q * vec2( 1.1, 2.6 ), 5.0 ) ); c = mix( c, uNua, 0.16 * smoothstep( 0.5, 0.78, v ) * smoothstep( 0.04, 0.3, d.y ) * ( 1.0 - uEto * 0.6 ) ); }
      c += uLueur * ( pow( s, 900.0 ) * 6.0 + pow( s, 90.0 ) * 0.4 ) * step( 0.0, d.y );
      gl_FragColor = vec4( c, 1.0 );
    }`, { uHaut: col(c.haut), uHor: col(c.horizon), uLueur: col(c.lueur), uBas: col(c.bas), uNua: col(c.nuage), uOmb: col(c.nuageOmbre), uSol: { value: sol.clone() }, uEto: { value: c.etoiles || 0 }, uAur: { value: c.aurore || 0 }, uPla: { value: c.planete || 0 }, uGr: { value: monde.graine } });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: true, uniforms: { t: { value: rt.texture } }, vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1.0 ); gl_Position = p.xyww; }', fragmentShader: 'varying vec3 vD; uniform sampler2D t; void main() { vec3 d = normalize( vD ); float el = asin( clamp( d.y, -1.0, 1.0 ) ) / 1.5707963; vec2 q = vec2( fract( atan( d.x, d.z ) / 6.2831853 ), 0.5 + 0.5 * sign( el ) * sqrt( abs( el ) ) ); gl_FragColor = vec4( texture2D( t, q ).rgb, 1.0 ); }' }));
  dome.frustumCulled = false; dome.renderOrder = 5; scene.add(dome); jeter.push(rt, dome, dome.material, dome.geometry);

  // --- le sol, mille mètres plus bas ---
  const f = monde.fond, types = { champs: 0, mer: 1, dunes: 2, neige: 3, lune: 4 };
  const rs = cuire(rendu, qualite > 0 ? 2048 : 1024, qualite > 0 ? 2048 : 1024, `varying vec2 vUv; uniform vec3 uA, uB, uC, uE, uBo; uniform int uT; ${BRUIT}
    // Motif qui se répète tous les 24 carreaux, pour pouvoir le poser à l'infini.
    vec2 h22( vec2 p ) { p = mod( p, 24.0 ); return vec2( h21( p + 1.3 ), h21( p * 1.7 + 8.1 ) ); }
    float b2( vec2 p, float n ) { vec2 i = floor( p ), g = fract( p ); g = g * g * ( 3.0 - 2.0 * g ); return mix( mix( h21( mod( i, n ) + 0.7 ), h21( mod( i + vec2( 1, 0 ), n ) + 0.7 ), g.x ), mix( h21( mod( i + vec2( 0, 1 ), n ) + 0.7 ), h21( mod( i + 1.0, n ) + 0.7 ), g.x ), g.y ); }
    float f2( vec2 p, float n ) { float a = 0.5, s = 0.0; for ( int i = 0; i < 6; i++ ) { s += a * b2( p * n, n ); n *= 2.0; a *= 0.5; } return s; }
    vec4 voro( vec2 p ) { vec2 g = floor( p ); float d1 = 9.0, d2 = 9.0; vec2 id = vec2( 0.0 ); for ( int y = -1; y <= 1; y++ ) for ( int x = -1; x <= 1; x++ ) { vec2 q = g + vec2( x, y ), r = q + 0.15 + 0.7 * h22( q ) - p; float d = max( abs( r.x + r.y * 0.35 ), abs( r.y - r.x * 0.35 ) ); if ( d < d1 ) { d2 = d1; d1 = d; id = mod( q, 24.0 ); } else if ( d < d2 ) d2 = d; } return vec4( id, d2 - d1, d1 ); }
    void main() {
      vec2 u = vUv, w = u + ( vec2( f2( u, 4.0 ), f2( u + 0.37, 4.0 ) ) - 0.5 ) * 0.075; vec4 v = voro( w * 24.0 ); float h = h21( v.xy + 2.0 ), relief = f2( u, 5.0 ), fin = f2( u, 40.0 ); vec3 c;
      float riv = abs( f2( u + 0.13, 3.0 ) - 0.5 ), eau = smoothstep( 0.03, 0.022, riv ) + smoothstep( 0.4, 0.385, f2( u + 0.61, 4.0 ) );
      if ( uT == 0 ) {
        c = mix( uA, uB, h ); c = mix( c, uC, step( 0.8, fract( h * 7.0 ) ) * 0.75 ); c *= 0.86 + 0.28 * fract( h * 31.0 );
        float sil = sin( dot( u, vec2( cos( h * 6.3 ), sin( h * 6.3 ) ) ) * 2600.0 ); c *= 0.96 + 0.05 * sil;
        c = mix( c, uBo * 0.8, smoothstep( 0.055, 0.02, v.z ) * 0.8 ); float bois = smoothstep( 0.55, 0.58, f2( u + 0.2, 7.0 ) + ( fin - 0.5 ) * 0.12 ); c = mix( c, uBo * ( 0.6 + 0.9 * fin ), bois );
        c = mix( c, mix( uE, uE * 1.35, fin ), clamp( eau, 0.0, 1.0 ) );
        vec2 g = floor( u * 620.0 ), k = fract( u * 620.0 ) - 0.5; float vil = smoothstep( 0.6, 0.72, f2( u + 0.77, 6.0 ) ); float m = step( 0.72 - 0.5 * vil, h21( g ) ) * vil * step( max( abs( k.x ), abs( k.y ) ), 0.33 ) * ( 1.0 - clamp( eau, 0.0, 1.0 ) ); c = mix( c, mix( vec3( 0.75, 0.4, 0.28 ), vec3( 0.85, 0.8, 0.7 ), h21( g + 4.0 ) ), m );
      } else if ( uT == 1 ) {
        float ile = f2( u + 0.4, 5.0 ) + ( fin - 0.5 ) * 0.09; c = mix( uA, uE, relief ); c = mix( c, uB, smoothstep( 0.52, 0.605, ile ) ); c += 0.05 * smoothstep( 0.6, 0.75, f2( u * vec2( 1.0, 1.0 ), 60.0 ) );
        c = mix( c, vec3( 0.9, 0.93, 0.9 ), smoothstep( 0.6, 0.607, ile ) * 0.7 ); c = mix( c, uC * ( 0.7 + 0.6 * fin ), smoothstep( 0.61, 0.62, ile ) ); c = mix( c, uBo * ( 0.7 + 0.6 * fin ), smoothstep( 0.65, 0.7, ile ) ); vec2 g = floor( u * 520.0 ); c = mix( c, vec3( 1.0 ), step( 0.9, h21( g ) ) * step( 0.625, ile ) * step( max( abs( fract( u * 520.0 ).x - 0.5 ), abs( fract( u * 520.0 ).y - 0.5 ) ), 0.34 ) );
      } else if ( uT == 2 ) {
        float du = f2( w + vec2( 0.0, relief * 0.12 ), 9.0 ), cr = abs( fract( ( w.y + du * 0.16 ) * 22.0 ) - 0.5 ) * 2.0; c = mix( uC, uB, smoothstep( 0.1, 0.9, cr ) ); c = mix( c, uA, relief ); c *= 0.9 + 0.2 * fin;
        float oa = smoothstep( 0.63, 0.67, f2( u + 0.51, 5.0 ) + ( fin - 0.5 ) * 0.08 ); c = mix( c, uBo * ( 0.6 + 0.8 * fin ), oa ); c = mix( c, uE, smoothstep( 0.7, 0.71, f2( u + 0.51, 5.0 ) ) );
      } else if ( uT == 3 ) {
        c = mix( uA, uB, smoothstep( 0.3, 0.7, relief + ( fin - 0.5 ) * 0.3 ) ); c = mix( c, uC, 0.5 * smoothstep( 0.06, 0.0, abs( relief - 0.5 ) ) ); c = mix( c, uBo * ( 0.6 + 0.8 * fin ), smoothstep( 0.56, 0.6, f2( u + 0.2, 7.0 ) + ( fin - 0.5 ) * 0.15 ) * 0.8 ); c = mix( c, uE, clamp( eau, 0.0, 1.0 ) );
        vec2 g = floor( u * 520.0 ); float vil = smoothstep( 0.58, 0.7, f2( u + 0.77, 6.0 ) ); c += vec3( 1.6, 1.0, 0.4 ) * step( 0.86, h21( g ) ) * vil * step( length( fract( u * 520.0 ) - 0.5 ), 0.24 );
      } else {
        c = mix( uC, uB, relief ) * ( 0.8 + 0.4 * fin ); for ( int k = 0; k < 4; k++ ) { float n = 6.0 * pow( 2.0, float( k ) ); vec2 p = u * n, g = floor( p ); for ( int y = -1; y <= 1; y++ ) for ( int x = -1; x <= 1; x++ ) { vec2 q = g + vec2( x, y ), id = mod( q, n ); float r = 0.12 + 0.3 * h21( id + 5.0 + float( k ) ); vec2 e = p - q - 0.5 - 0.3 * ( vec2( h21( id ), h21( id + 9.0 ) ) - 0.5 ); float d = length( e ) / r; c *= 1.0 - 0.38 * smoothstep( 1.0, 0.75, d ) * ( 0.5 + 0.5 * dot( e / max( length( e ), 0.001 ), vec2( -0.7, 0.7 ) ) ); c *= 1.0 + 0.3 * smoothstep( 0.22, 0.0, abs( d - 1.02 ) ); } }
      }
      gl_FragColor = vec4( c, 1.0 );
    }`, { uA: col(f.a), uB: col(f.b), uC: col(f.c), uE: col(f.eau), uBo: col(f.bois), uT: { value: types[f.type] } }, { type: THREE.UnsignedByteType, mip: true });
  const gs = new THREE.CircleGeometry(12000, 48); gs.rotateX(-Math.PI / 2);
  const ms = habille(new THREE.MeshBasicMaterial({ map: rs.texture })); { const u = gs.attributes.uv, p = gs.attributes.position; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 3300, p.getZ(i) / 3300); }
  const fond = new THREE.Mesh(gs, ms); fond.position.y = -1080; fond.renderOrder = 4; scene.add(fond); jeter.push(rs, fond, gs, ms);

  // --- rayons de lumière qui tombent entre les poutres ---
  const n = 16, g = new THREE.InstancedBufferGeometry(), r = graine(monde.graine + 3); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const o = new Float32Array(n * 4); for (let i = 0; i < n; i++) { o[i * 4] = (r() - 0.5) * 560; o[i * 4 + 1] = -60 + r() * 60; o[i * 4 + 2] = 760 - i * 74 - r() * 50; o[i * 4 + 3] = 7 + r() * 17; } g.setAttribute('o', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = n;
  const mr = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uS: PARTAGE.uSoleil, uC: col(c.lueur), uF: { value: monde.nuit ? 0.05 : 0.115 } }, vertexShader: 'attribute vec4 o; uniform vec3 uS; varying vec2 v; varying float vA; void main() { vec3 a = o.xyz + uS * position.y * 620.0; vec3 w = normalize( cross( uS, cameraPosition - o.xyz ) ); v = position.xy; float d = distance( cameraPosition, o.xyz + uS * 150.0 ); vA = smoothstep( 40.0, 190.0, d ) * smoothstep( 1500.0, 700.0, d ); gl_Position = projectionMatrix * viewMatrix * vec4( a + w * position.x * o.w, 1.0 ); }', fragmentShader: 'uniform vec3 uC; uniform float uF; varying vec2 v; varying float vA; void main() { float x = 1.0 - abs( v.x ); float a = x * x * ( 3.0 - 2.0 * x ) * smoothstep( 0.0, 0.25, v.y ) * smoothstep( 1.0, 0.5, v.y ); gl_FragColor = vec4( uC * a * vA * uF, 1.0 ); }' });
  const rayons = new THREE.Mesh(g, mr); rayons.frustumCulled = false; rayons.renderOrder = 8; scene.add(rayons); jeter.push(rayons, g, mr);

  // --- petites choses dans l'air : pollen, pétales, neige… ---
  const styles = { pollen: ['#fff6dc', 0.02, 0.25, 0, 260], petales: ['#ffc4d6', 0.055, 0.7, 1, 240], sable: ['#ffdca8', 0.018, 1.8, 0, 300], feuilles: ['#e8842c', 0.085, 0.9, 1, 130], neige: ['#ffffff', 0.032, 1.3, 0, 420], poussiere: ['#c4c8ff', 0.016, 0.05, 0, 200] };
  const [pc, pt, pv, pq, pn] = styles[monde.particules], gp = new THREE.InstancedBufferGeometry(); gp.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); gp.setIndex([0, 1, 2, 0, 2, 3]);
  const op = new Float32Array(pn * 4); for (let i = 0; i < pn * 4; i++) op[i] = r(); gp.setAttribute('o', new THREE.InstancedBufferAttribute(op, 4)); gp.instanceCount = pn;
  const mp = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTemps: PARTAGE.uTemps, uC: col(pc), uT: { value: pt }, uV: { value: pv }, uQ: { value: pq }, uDec: { value: new THREE.Vector3() } }, vertexShader: `attribute vec4 o; uniform float uTemps, uT, uV, uQ; varying vec2 v; varying float vA;
    void main() { v = position.xy; float B = 26.0; vec3 p = o.xyz * B; p.y -= uTemps * uV * ( 0.6 + o.w * 0.8 ); p.x += uTemps * uV * 0.8 + sin( uTemps * 0.7 + o.w * 40.0 ) * 0.8; p.z += cos( uTemps * 0.5 + o.w * 30.0 ) * 0.7;
      vec3 q = mod( p - cameraPosition, B ) - B * 0.5; float d = length( q ); vA = smoothstep( 13.0, 8.0, d ) * smoothstep( 0.7, 1.8, d );
      vec4 m = viewMatrix * vec4( cameraPosition + q, 1.0 ); float a = uTemps * ( 1.5 + o.w * 2.0 ) + o.w * 50.0; vec2 k = position.xy * uT * ( 0.6 + o.w * 0.8 ); if ( uQ > 0.5 ) { k.x *= cos( a ); k = mat2( cos( a * 0.6 ), sin( a * 0.6 ), - sin( a * 0.6 ), cos( a * 0.6 ) ) * k; } m.xy += k; gl_Position = projectionMatrix * m; }`, fragmentShader: 'uniform vec3 uC; uniform float uQ; varying vec2 v; varying float vA; void main() { float d = uQ > 0.5 ? length( v * vec2( 1.0, 1.7 ) ) : length( v ); float a = uQ > 0.5 ? step( d, 0.95 ) : smoothstep( 1.0, 0.15, d ); if ( a * vA < 0.02 ) discard; gl_FragColor = vec4( uC * 1.15, a * vA * 0.9 ); }' });
  const part = new THREE.Mesh(gp, mp); part.frustumCulled = false; part.renderOrder = 9; scene.add(part); jeter.push(part, gp, mp);
  return { dome, fond, part, soleil: sol };
}
