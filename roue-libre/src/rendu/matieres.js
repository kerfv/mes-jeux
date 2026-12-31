// Matériaux du jeu. Tous partagent la même brume : bleutée à mi-distance, dorée vers le soleil et à l'horizon.
import * as THREE from 'three';

export const PARTAGE = { // une seule valeur, lue par tous les matériaux
  uBrume: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uLueur: { value: new THREE.Color() },
  uSoleil: { value: new THREE.Vector3(0, 1, 0) }, uPortee: { value: 1500 }, uTemps: { value: 0 }, uAllume: { value: 0.2 }, uNuit: { value: 0 },
};
const C = THREE.ShaderChunk;
C.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vVue;\n#endif';
C.fog_vertex = `#ifdef USE_FOG
{ vec4 q = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  q = instanceMatrix * q;
#endif
  vVue = ( modelMatrix * q ).xyz - cameraPosition; }
#endif`;
C.fog_pars_fragment = `#ifdef USE_FOG
varying vec3 vVue;
uniform vec3 uBrume, uHorizon, uLueur, uSoleil; uniform float uPortee;
vec3 brumer( vec3 c, vec3 vue ) {
  float d = length( vue ); vec3 dir = vue / max( d, 0.001 ); d *= 1.0 - 0.45 * smoothstep( -0.18, -0.75, dir.y );
  float s = max( dot( dir, uSoleil ), 0.0 );
  float proche = 1.0 - exp( - d / uPortee * 0.95 );
  float loin = 1.0 - exp( - pow( d / uPortee * 0.42, 2.0 ) );
  vec3 b = mix( uBrume, uLueur, 0.55 * pow( s, 5.0 ) );
  c = mix( c, b, proche * 0.86 );
  vec3 hz = mix( uBrume, uHorizon, smoothstep( -0.16, 0.02, dir.y ) );
  return mix( c, mix( hz, uLueur, 0.6 * pow( s, 6.0 ) ), loin );
}
#endif`;
C.fog_fragment = '#ifdef USE_FOG\ngl_FragColor.rgb = brumer( gl_FragColor.rgb, vVue );\n#endif';

export function habille(mat, change) {
  mat.fog = true;
  mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, PARTAGE); if (change) change(s); };
  mat.customProgramCacheKey = () => (change ? change.toString().length + ':' + (mat.userData.cle || '') : 'simple');
  return mat;
}
export const simple = (o = {}) => habille(new THREE.MeshLambertMaterial({ vertexColors: true, ...o }));

// Bâtiments : pile de textures + couleur de chaque mur + fenêtres qui s'allument
export function matiereVille(pile, o = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...o }), uPile = { value: pile };
  m.userData.uPile = uPile;
  return habille(m, (s) => {
    s.uniforms.uPile = uPile;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float couche; varying float vCouche; varying vec2 vPos; varying float vGraine;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vCouche = couche; vPos = uv; vGraine = 0.0;
        #ifdef USE_INSTANCING
          vGraine = fract( dot( instanceMatrix[3].xyz, vec3( 0.0131, 0.0277, 0.0173 ) ) );
        #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray uPile; uniform float uAllume, uNuit; varying float vCouche; varying vec2 vPos; varying float vGraine; vec4 facade;
      float hasard( vec2 p ) { p = fract( p * vec2( 0.1031, 0.1197 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x * 7.13 ); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float couche = floor( vCouche + 0.5 );
        facade = texture( uPile, vec3( vPos, couche ) );
        diffuseColor.rgb *= facade.rgb * 1.32;`)
      .replace('#include <emissivemap_fragment>', `
        if ( facade.a > 0.04 ) {
          vec2 grille = couche < 1.5 ? vec2( 2.0 ) : couche < 2.5 ? vec2( 3.0 ) : couche < 3.5 ? vec2( 7.0, 2.0 ) : couche > 10.5 ? vec2( 37.0, 29.0 ) : vec2( 1.0 );
          float h = hasard( floor( vPos * grille ) + vGraine * 91.0 );
          float seuil = couche > 7.5 && couche < 8.5 ? 0.85 : uAllume * ( couche > 10.5 ? 0.45 : 1.0 );
          totalEmissiveRadiance += facade.a * step( h, seuil ) * mix( vec3( 1.0, 0.52, 0.16 ), vec3( 1.0, 0.76, 0.42 ), fract( h * 57.0 ) ) * ( couche > 10.5 ? 0.22 + uNuit * 0.9 : 0.5 + uNuit * 0.9 );
        }`);
  });
}

// Terrain de la crête : herbe, terre, roche mélangées au pinceau
export function matiereCrete(tex, terre) {
  const c = (h) => ({ value: new THREE.Color(h) });
  const u = { uSol: { value: tex }, uH1: c(terre.herbe[0]), uH2: c(terre.herbe[1]), uSec: c(terre.sec), uC1: c(terre.chemin[0]), uC2: c(terre.chemin[1]), uRoche: c(terre.roche), uBois: c(terre.bois) };
  const m = new THREE.MeshLambertMaterial({});
  m.userData.u = u; m.userData.cle = 'crete';
  return habille(m, (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 melange; varying vec4 vMel; varying vec2 vSol;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMel = melange; vSol = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uSol; uniform vec3 uH1,uH2,uSec,uC1,uC2,uRoche,uBois; varying vec4 vMel; varying vec2 vSol;')
      .replace('#include <color_fragment>', `
        // vMel : x = distance au sentier, y = sous-bois, z = roche, w = teinte
        vec4 a = texture2D( uSol, vSol * 0.21 ), b = texture2D( uSol, vSol.yx * vec2( 0.047, 0.053 ) + 0.37 ), g = texture2D( uSol, vSol * 0.0113 );
        float gros = g.a * 0.6 + b.a * 0.4;
        vec3 herbe = mix( uH1, uH2, clamp( ( gros - 0.5 ) * 2.6 + 0.45 + vMel.w * 0.5, 0.0, 1.0 ) );
        herbe = mix( herbe, uSec, smoothstep( 0.56, 0.72, b.a ) * 0.5 );
        herbe *= ( 0.3 + 1.35 * a.r * ( 0.55 + 0.9 * b.r ) ) * ( 0.72 + 0.56 * smoothstep( 0.35, 0.65, g.r + ( b.a - 0.5 ) * 0.4 ) );
        float terreT = texture2D( uSol, vSol * vec2( 0.3, 0.085 ) ).g;
        vec3 bois = mix( uBois, uC2, b.g ) * ( 0.45 + 1.0 * a.g );
        herbe = mix( herbe, bois, clamp( vMel.y * 1.5 - 0.35 + ( b.a - 0.5 ) * 2.4 + ( a.a - 0.5 ) * 0.8, 0.0, 1.0 ) );
        vec3 terre = mix( uC2, uC1, clamp( terreT * 1.35 - 0.05 + ( b.a - 0.5 ), 0.0, 1.0 ) ) * ( 0.42 + 1.05 * terreT ) * ( 0.75 + 0.5 * b.g );
        float bordure = vMel.x + ( a.a - 0.5 ) * 1.5 + ( b.a - 0.5 ) * 2.2;
        float chemin = 1.0 - smoothstep( 0.42, 0.95, bordure );
        float usure = ( 1.0 - smoothstep( 0.8, 2.9, bordure ) ) * 0.4;
        vec3 roc = uRoche * ( 0.35 + 1.15 * texture2D( uSol, vSol * 0.09 ).b );
        vec3 sol = mix( herbe, roc, smoothstep( 0.35, 0.75, vMel.z + ( a.a - 0.5 ) * 0.7 ) );
        sol = mix( sol, terre * 0.86, usure ); sol = mix( sol, terre, chemin );
        sol *= 1.0 - 0.28 * ( 1.0 - smoothstep( 0.0, 0.32, abs( bordure - 0.72 ) ) ) * ( 1.0 - chemin * 0.5 );
        diffuseColor.rgb = sol;`);
  });
}

// Feuillages, herbes et fleurs : découpés, éclairés à travers, bercés par le vent
export function matiereFeuille(tex, o = {}) {
  const m = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true, alphaToCoverage: true });
  const vent = o.vent || 0.05, herbe = !!o.herbe;
  m.userData.cle = 'feuille' + vent + herbe;
  return habille(m, (s) => {
    s.uniforms.uTemps = PARTAGE.uTemps;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTemps;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec3 o = vec3( 0.0 );
        #ifdef USE_INSTANCING
          o = instanceMatrix[3].xyz;
        #endif
        float w = sin( uTemps * 1.7 + o.x * 0.21 + o.z * 0.17 + position.y * 0.35 ) + 0.5 * sin( uTemps * 4.1 + o.x + position.x * 1.3 );
        transformed.xz += w * ${vent.toFixed(3)} * ${herbe ? 'position.y' : 'length( position.xz ) * 0.35'} * vec2( 0.8, 0.55 ); }`)
      // Une feuille n'a pas d'envers : on garde la normale donnée par la forme de l'arbre.
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>');
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', `vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
          { float contre = pow( max( dot( normalize( vViewPosition ), - directionalLights[ 0 ].direction ), 0.0 ), 2.0 );
          reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[ 0 ].color * ( 0.05 + 0.3 * contre ) * 0.3; }
        #endif`);
  });
}
