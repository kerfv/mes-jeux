/* ───────── 50 · EAU : flaques, rivières, océan (réfraction, reflets à l'écran, écume, ondes) ───────── */
const NB_ONDES = 10;
Object.assign(U, { uOndes: val(Array.from({ length: NB_ONDES }, () => new V4(0, 0, -99, 0))) });
const GLSL_PLUIE = /* glsl */`vec2 ronds(vec2 p,float t){vec2 s=vec2(0.);for(int k=0;k<2;k++){vec2 q=p*(k==0?2.6:4.1)+float(k)*7.3,c=floor(q);float r=fract(sin(dot(c,vec2(12.9898,78.233)))*43758.5453),f=fract(t*(.9+.5*r)+r*13.),n=floor(t*(.9+.5*r)+r*13.);vec2 o=c+.3+.4*vec2(fract(r*17.+n*.37),fract(r*31.+n*.71));vec2 d=q-o;float l=length(d),w=l-f*.55;s+=d/max(l,.01)*sin(w*42.)*smoothstep(.10,.0,abs(w))*(1.-f);}return s;}`;
const FS_EAU = /* glsl */`
in vec3 vP;in vec2 vK;uniform highp sampler2D tProf;uniform sampler2D tScene;uniform vec4 uEcran,uOnde,uOndes[${NB_ONDES}];uniform mat4 uInvVP,uVP;uniform vec3 uEauC,uAbs;uniform vec2 uFlux;uniform float uEcume,uMer;
${GLSL_PLUIE}
float zl(vec2 u){float z=textureLod(tProf,u,0.).r*2.-1.;return 2.*uEcran.z*uEcran.w/(uEcran.w+uEcran.z-z*(uEcran.w-uEcran.z));}
vec3 monde(vec2 u){vec4 a=uInvVP*vec4(u*2.-1.,textureLod(tProf,u,0.).r*2.-1.,1.);return a.xyz/a.w;}
vec2 vag(vec2 p,float e){float t=uT*uOnde.z;vec2 a=p*uOnde.x+uFlux*uT,b=p*uOnde.x*2.7+uFlux*uT*2.1;float h0=0.;vec2 g=vec2(0.);
 vec4 n1=bruitT(a*.11+vec2(t*.021,-t*.013)),n1x=bruitT(a*.11+vec2(t*.021+e,-t*.013)),n1y=bruitT(a*.11+vec2(t*.021,-t*.013+e));g+=vec2(n1x.r-n1.r,n1y.r-n1.r)*1.3;
 vec4 n2=bruitT(b*.083+vec2(-t*.034,t*.029)),n2x=bruitT(b*.083+vec2(-t*.034+e,t*.029)),n2y=bruitT(b*.083+vec2(-t*.034,t*.029+e));g+=vec2(n2x.g-n2.g,n2y.g-n2.g);return g/e*.028*uOnde.y;}
void main(){vec2 s=gl_FragCoord.xy/uEcran.xy;float zw=1./gl_FragCoord.w,zf=zl(s);if(zf<zw-.015)discard;
 vec3 V=uCam-vP;float dist=length(V);V/=dist;vec3 fd=monde(s);float prof=vP.y-fd.y;
 vec2 g=vag(vP.xz,.0045)*mix(1.,.35,smoothstep(30.,400.,dist));
 for(int i=0;i<${NB_ONDES};i++){vec4 w=uOndes[i];float a=uT-w.z;if(a>2.6)continue;vec2 d=vP.xz-w.xy;float l=length(d),f=l-a*1.7;g+=d/max(l,.05)*sin(f*14.)*exp(-f*f*3.5)*w.w*(1.-a/2.6)*.13/(1.+l*.35);}
 if(uPluie>0.)g+=ronds(vP.xz,uT)*uPluie*.55*smoothstep(26.,6.,dist);
 vec3 N=normalize(vec3(-g.x,1.,-g.y));
 vec2 dev=(mat3(viewMatrix)*vec3(N.x,0.,N.z)).xy*clamp(prof,0.,1.)*.22/max(1.,dist*.09);vec2 u=clamp(s+dev,.001,.999);if(zl(u)<zw)u=s;vec3 f2=monde(u);float ep=distance(f2,vP);vec3 fond=textureLod(tScene,u,0.).rgb;if(textureLod(tProf,u,0.).r>.99999)ep=60.;
 vec3 sm=cartes(vP);float sun=ombre(vP,N,0.,sm);vec3 T=exp(-uAbs*ep);vec3 dif=uEauC*(uSunCol*sun*max(uSun.y,.06)/PI*.9+irr(vec3(0,1,0))/PI*mix(.6,1.,sm.b));
 vec3 c=fond*T+dif*(1.-T);
 float nv=max(dot(N,V),.001),F=.02+.98*pow(1.-nv,5.);vec3 R=reflect(-V,N);R.y=abs(R.y)+.01;R=normalize(R);vec3 ref=reflet(R,uMer>.5?.10:.05);
#if N_SSR>0
 {float t=.25+.35*ign(gl_FragCoord.xy),pas=.42;vec2 q0=s;float hit=0.;vec3 col=vec3(0.);for(int i=0;i<N_SSR;i++){vec3 p=vP+R*t;vec4 k=uVP*vec4(p,1.);if(k.w<.1)break;vec2 q=k.xy/k.w*.5+.5;if(q.x<0.||q.x>1.||q.y>1.||q.y<0.)break;float zs=zl(q),dz=k.w-zs;if(dz>0.&&zs<uEcran.w*.9){if(dz<pas*2.2+t*.12){float a=t-pas,b=t;for(int j=0;j<4;j++){float m=(a+b)*.5;vec4 k2=uVP*vec4(vP+R*m,1.);vec2 q2=k2.xy/k2.w*.5+.5;if(k2.w>zl(q2))b=m;else a=m;q=q2;}hit=smoothstep(0.,.08,q.x)*smoothstep(1.,.92,q.x)*smoothstep(1.,.9,q.y);col=textureLod(tScene,q,0.).rgb;break;}}pas*=1.17;t+=pas;}
 ref=mix(ref,min(col,vec3(14.)),hit);}
#endif
 c=mix(c,ref,F*mix(.94,1.,uMer));vec3 H=normalize(V+uSun);float nh=max(dot(N,H),0.);c+=uSunCol*sun*(uMer>.5?pow(nh,420.)*5.:pow(nh,1400.)*14.)*F*6.;
 // écume du rivage et des remous
 if(uEcume>0.){float b=bruitT(vP.xz*.21+uFlux*uT*.21+uT*.01).g,b2=bruitT(vP.xz*.83-uT*.013+uFlux*uT*.8).b,v=sin(prof*mix(5.,2.3,uMer)-uT*mix(1.6,1.05,uMer)+b*5.);float e=smoothstep(uMer>.5?1.7:.42,.0,prof)*(.42+.58*smoothstep(.2,.9,v));e+=smoothstep(.12,.0,prof)*.7;e*=smoothstep(.34,.62,b2*.55+b*.45+e*.22);e+=uMer*smoothstep(.62,.8,bruitT(vP.xz*.021+uT*.004).r+.25*g.x)*smoothstep(.5,.68,b2)*.55;e=clamp(e*uEcume,0.,1.);c=mix(c,vec3(.78)*(uSunCol*sun*.5/PI*1.2+irr(vec3(0,1,0))/PI),e*.88);}
 float b=smoothstep(0.,uMer>.5?.06:.035,prof);o=vec4(mix(fond,brume(c,vP),b),1.);}`;
class Eau {
  constructor(scene, carte, terrain) {
    this.scene = scene; this.m = []; const f = (vs, p, geo) => { const c = lin(p.couleur), m = new THREE.Mesh(geo, materiau(vs, FS_EAU, { uEauC: val(new V3(c.r, c.g, c.b)), uAbs: val(new V3(...p.absorption)), uOnde: val(new V4(...p.ondes)), uFlux: val(new V2(...(p.flux || [0, 0]))), uEcume: val(p.ecume || 0), uMer: val(p.mer ? 1 : 0), uCentre: this.uCentre = val(new V2()), uHoule: val(p.houle || 0), uNivM: val(p.niveau || 0) }, { defines: { N_SSR: Q.ssr }, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })); m.frustumCulled = false; m.layers.set(2); scene.add(m); this.m.push(m); return m; };
    if (carte.eau) { // grande nappe : grille resserrée autour de la caméra
      const n = Q.niveau ? 150 : 80, p = new Float32Array((n + 1) ** 2 * 3), id = [], g = new THREE.BufferGeometry(); const k = t => { const a = Math.abs(t); return Math.sign(t) * (a * 26 + a ** 5 * 2400); }; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const q = (j * (n + 1) + i) * 3; p[q] = k(i / n * 2 - 1); p[q + 2] = k(j / n * 2 - 1); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; id.push(a, b, a + 1, a + 1, b, b + 1); } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(id);
      f(GLSL_RELIEF + `uniform vec2 uCentre;uniform float uHoule,uNivM,uT;out vec3 vP;out vec2 vK;void main(){vec2 p=position.xz+uCentre;float h=0.;if(uHoule>0.){float d=max(0.,uNivM-relief(p)),k=smoothstep(.2,5.,d);h=uHoule*k*(sin(p.x*.11+p.y*.05-uT*.85)*.5+sin(p.x*.062-p.y*.12-uT*.62)*.38+sin(p.x*.23+p.y*.19-uT*1.5)*.16);h+=uHoule*.32*sin(d*1.7+uT*.95)*smoothstep(0.,.5,d)*smoothstep(3.,1.,d);}vP=vec3(p.x,uNivM+h,p.y);vK=vec2(0.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`, carte.eau, g); this.nappe = true;
    }
    const F = terrain.flaques; if (F.length) { const p = [], id = [], g = new THREE.BufferGeometry(), n = 14; for (const q of F) { const b = p.length / 3; p.push(q.x, q.niveau, q.z); for (let i = 0; i < n; i++) { const a = i / n * 6.28318, u = Math.cos(a) * q.a * 1.42, v = Math.sin(a) * q.b * 1.42; p.push(q.x + u * q.tx - v * q.tz, q.niveau, q.z + u * q.tz + v * q.tx); id.push(b, b + 1 + (i + 1) % n, b + 1 + i); } } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); this.fl = f('out vec3 vP;out vec2 vK;void main(){vP=position;vK=vec2(0.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}', carte.flaque || { couleur: '#7a5c3e', absorption: [5.5, 7.5, 10], ondes: [1.2, .10, 1] }, g); this.fl.material.side = THREE.DoubleSide; }
    this.k = 0;
  }
  onde(x, z, force) { const o = U.uOndes.value[this.k = (this.k + 1) % NB_ONDES]; o.set(x, z, U.uT.value, force); }
  maj(cam) { if (this.nappe) { const u = this.m[0].material.uniforms.uCentre.value; u.set(Math.round(cam.x / 2) * 2, Math.round(cam.z / 2) * 2); } }
  liberer() { this.m.forEach(m => { this.scene.remove(m); m.geometry.dispose(); m.material.dispose(); }); }
}
