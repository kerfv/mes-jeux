/* ───────── 75 · IMAGE FINALE : occlusion, bloom, rayons, flou de vitesse, étalonnage ACES ───────── */
class Rendu {
  constructor() {
    this.u = {
      tC: val(null), tD: val(null), tAO: val(null), tB: val(null), tR: val(null), uPx: val(new V2()), uInvP: val(new M4()), uInvVP: val(new M4()), uPrevVP: val(new M4()), uProj: val(new M4()), uNear: val(.2), uFar: val(5000), uVI: val(new M4()), uVP2: val(new M4()), uVBox: val(new V3(1, 1, 2)), uVC: val(new V3()),
      uFlou: val(0), uExpo: val(1), uSat: val(1), uCon: val(1), uOmb: val(new V3(1, 1, 1)), uLum: val(new V3(1, 1, 1)), uBloom: val(.05), uRay: val(0), uRayC: val(new V3()), uSol: val(new V3()), uGrain: val(.02), uT: U.uT, uFondu: val(0), uVoile: val(0), uGouttes: val(0), uAoF: val(1), uAR: val(1), uNet: val(.25),
    };
    const PROF = `uniform sampler2D tD;uniform mat4 uInvP;uniform float uNear,uFar;float zl(vec2 u){float z=textureLod(tD,u,0.).r*2.-1.;return 2.*uNear*uFar/(uFar+uNear-z*(uFar-uNear));}\n`;
    const p = f => new Passe(f, this.u);
    this.pAO = p(PROF + `uniform vec2 uPx;uniform mat4 uProj;
      vec3 pos(vec2 u){vec4 a=uInvP*vec4(u*2.-1.,textureLod(tD,u,0.).r*2.-1.,1.);return a.xyz/a.w;}
      float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
      void main(){vec3 P=pos(v);if(-P.z>160.){o=vec4(1.);return;}vec3 r=pos(v+vec2(uPx.x,0)),l=pos(v-vec2(uPx.x,0)),t=pos(v+vec2(0,uPx.y)),b=pos(v-vec2(0,uPx.y));
       vec3 dx=abs(r.z-P.z)<abs(l.z-P.z)?r-P:P-l,dy=abs(t.z-P.z)<abs(b.z-P.z)?t-P:P-b;vec3 N=normalize(cross(dx,dy));P+=N*.012*-P.z*.1;
       float R=.85,s=0.,a0=ign(gl_FragCoord.xy)*6.283;float rp=min(R*uProj[1][1]*.5/-P.z,.16);for(int i=0;i<10;i++){float k=(float(i)+.6)/10.,a=a0+float(i)*2.3999;vec2 d=vec2(cos(a),sin(a))*rp*k;d.x*=uProj[0][0]/uProj[1][1];vec3 q=pos(v+d)-P;float L2=dot(q,q);s+=max(0.,dot(q,N)-.02*-P.z*.05)/(L2+.03)*smoothstep(R*R*1.8,R*R*.2,L2);}
       o=vec4(clamp(1.-s*.17,0.,1.));}`);
    this.pFlouAO = p(PROF + `uniform sampler2D tAO;uniform vec2 uPx;void main(){float z=zl(v),s=0.,w=0.;for(int j=-2;j<=1;j++)for(int i=-2;i<=1;i++){vec2 u=v+(vec2(i,j)+.5)*uPx;float k=1./(1.+abs(zl(u)-z)*6.);s+=textureLod(tAO,u,0.).r*k;w+=k;}o=vec4(s/w);}`);
    // assemblage : scène opaque + occlusion ; l'alpha repère le véhicule (il ne doit pas filer dans le flou)
    this.pComp = p(PROF + `uniform sampler2D tC,tAO;uniform mat4 uInvVP,uVI;uniform vec3 uVBox,uVC;uniform float uAoF;void main(){vec3 c=textureLod(tC,v,0.).rgb;c=min(max(c,vec3(0.)),vec3(60.));float ao=mix(1.,textureLod(tAO,v,0.).r,uAoF);float z=textureLod(tD,v,0.).r;vec4 w=uInvVP*vec4(v*2.-1.,z*2.-1.,1.);vec3 q=(uVI*vec4(w.xyz/w.w,1.)).xyz-uVC;float m=step(max(max(abs(q.x)-uVBox.x,abs(q.y)-uVBox.y),abs(q.z)-uVBox.z),0.);float lum=dot(c,vec3(.3,.6,.1));ao=mix(ao,1.,smoothstep(1.5,5.,lum));o=vec4(c*ao,1.-m);}`);
    this.pSeuil = p(`uniform sampler2D tC;uniform vec2 uPx;void main(){vec3 s=vec3(0.);float w=0.;for(int j=-1;j<=1;j+=2)for(int i=-1;i<=1;i+=2){vec3 c=min(textureLod(tC,v+vec2(i,j)*uPx,0.).rgb,vec3(18.));float l=max(c.r,max(c.g,c.b)),k=1./(1.+l);s+=c*k*smoothstep(.9,2.6,l);w+=k;}o=vec4(s/max(w,1e-4),1.);}`);
    this.pBas = p(`uniform sampler2D tC;uniform vec2 uPx;void main(){vec3 s=textureLod(tC,v,0.).rgb*.25;for(int i=0;i<4;i++){float a=float(i)*1.5708;s+=textureLod(tC,v+vec2(cos(a),sin(a))*uPx*1.8,0.).rgb*.12;s+=textureLod(tC,v+vec2(cos(a+.785),sin(a+.785))*uPx*2.4,0.).rgb*.0675;}o=vec4(s,1.);}`);
    this.pHaut = p(`uniform sampler2D tC,tB;uniform vec2 uPx;void main(){vec3 s=vec3(0.);for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)s+=textureLod(tC,v+vec2(i,j)*uPx*1.2,0.).rgb*float((2-abs(i))*(2-abs(j)))/16.;o=vec4(s+textureLod(tB,v,0.).rgb,1.);}`);
    this.pRay = p(`uniform sampler2D tC,tD;uniform vec3 uSol;uniform float uAR;float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}void main(){vec2 d=(uSol.xy-v);float L=length(d*vec2(uAR,1.));d*=min(1.,.75/max(L,1e-3))/14.;vec2 u=v+d*ign(gl_FragCoord.xy);float s=0.,k=1.;for(int i=0;i<14;i++){float c=step(.99999,textureLod(tD,u,0.).r)*exp(-dot((u-uSol.xy)*vec2(uAR,1.),(u-uSol.xy)*vec2(uAR,1.))*5.);s+=c*k;k*=.94;u+=d;}o=vec4(s/9.*uSol.z);}`);
    const FIN = (gou) => PROF + `uniform sampler2D tC,tB,tR;uniform vec2 uPx;uniform mat4 uInvVP,uPrevVP;uniform float uFlou,uExpo,uSat,uCon,uBloom,uRay,uGrain,uT,uFondu,uVoile,uGouttes,uAR,uNet;uniform vec3 uOmb,uLum,uRayC;
      float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
      float hh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      vec3 aces(vec3 c){const mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c=a*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(b*c,0.,1.);}
      vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(vec3(.0031308),c));}
      void main(){vec2 u=v;float gl=0.;
      ${gou ? `if(uGouttes>0.){for(int k=0;k<2;k++){float n=k==0?9.:16.;vec2 g=v*vec2(uAR,1.)*n;vec2 c=floor(g);float r=hh(c+float(k)*7.),t=uT*(.25+r*.3)+r*9.,cy=floor(t);r=hh(c+cy*3.1+float(k)*7.);vec2 q=fract(g)-.5-(vec2(hh(c+cy),hh(c-cy))-.5)*.55;float f=fract(t);q.y+=f*f*.25;float s=.05+.13*r;float d=length(q*vec2(1.,.8));float m=smoothstep(s,s*.5,d)*step(1.-uGouttes*.42,r)*smoothstep(1.,.7,f);u-=q*m*.16/n*3.;gl+=m;}}` : ''}
       vec4 c0=textureLod(tC,u,0.);vec3 c=c0.rgb;
       if(uFlou>0.&&c0.a>.5){float z=textureLod(tD,u,0.).r;vec4 w=uInvVP*vec4(u*2.-1.,z*2.-1.,1.);vec4 q=uPrevVP*vec4(w.xyz/w.w,1.);vec2 d=(u-(q.xy/q.w*.5+.5))*uFlou;float L=length(d);d*=min(1.,.045/max(L,1e-5));
        if(L>uPx.x*.7){float j=ign(gl_FragCoord.xy)-.5;vec3 s=c;float W=1.;for(int i=0;i<N_FLOU;i++){float t=(float(i)+.5+j)/float(N_FLOU)-.5;vec4 k=textureLod(tC,u+d*t,0.);float a=step(.5,k.a);s+=k.rgb*a;W+=a;}c=s/W;}}
       else if(uNet>0.){vec3 n=textureLod(tC,u+vec2(0,uPx.y),0.).rgb,s=textureLod(tC,u-vec2(0,uPx.y),0.).rgb,e=textureLod(tC,u+vec2(uPx.x,0),0.).rgb,w=textureLod(tC,u-vec2(uPx.x,0),0.).rgb;vec3 mi=min(c,min(min(n,s),min(e,w))),ma=max(c,max(max(n,s),max(e,w)));c=clamp(c+(c*4.-n-s-e-w)*uNet*.25,mi*.92,ma*1.08);}
       c+=textureLod(tB,u,0.).rgb*uBloom;c+=uRayC*textureLod(tR,v,0.).r*uRay;c*=uExpo;c*=1.+gl*.12;
       vec2 e=(v-.5)*vec2(mix(1.,uAR,.35),1.);c*=1.-.62*pow(dot(e,e)*1.55,1.4);
       c=aces(c*1.35);c=srgb(c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,uSat);c=(c-.5)*uCon+.5;c*=mix(uOmb,uLum,smoothstep(.1,.8,l));c+=(hh(gl_FragCoord.xy+fract(uT)*91.)-.5)*uGrain*(1.-.6*l);
       c=mix(c,vec3(.045,.042,.040),uFondu);o=vec4(clamp(c,0.,1.),1.);}`;
    this.pFin = p(FIN(false)); this.pFinG = p(FIN(true));
    this.pFXAA = new Passe(`uniform sampler2D tL;uniform vec2 uPx;float L(vec3 c){return dot(c,vec3(.299,.587,.114));}void main(){vec3 m=texture(tL,v).rgb;float a=L(texture(tL,v+uPx*vec2(-1,-1)).rgb),b=L(texture(tL,v+uPx*vec2(1,-1)).rgb),c=L(texture(tL,v+uPx*vec2(-1,1)).rgb),d=L(texture(tL,v+uPx).rgb),e=L(m),lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d)));
      if(hi-lo<max(.04,hi*.11)){o=vec4(m,1.);return;}vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float r=1./(min(abs(g.x),abs(g.y))+max((a+b+c+d)*.03125,.0078));g=clamp(g*r,-8.,8.)*uPx;vec3 A=.5*(texture(tL,v+g*(1./3.-.5)).rgb+texture(tL,v+g*(2./3.-.5)).rgb),B=A*.5+.25*(texture(tL,v-g*.5).rgb+texture(tL,v+g*.5).rgb);float l=L(B);o=vec4(l<lo||l>hi?A:B,1.);}`, { tL: val(null), uPx: val(new V2()) });
    this.prevVP = new M4(); this.premier = true;
  }
  dimension(w, h) {
    w = Math.max(16, Math.round(w)); h = Math.max(16, Math.round(h)); if (w === this.w && h === this.h && this.cleQ === Q.cle) return; this.w = w; this.h = h; this.cleQ = Q.cle; this.liberer();
    const prof = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    this.r0 = cible(w, h, { depthBuffer: true, depthTexture: prof, samples: Q.msaa }); this.r1 = cible(w, h);
    if (Q.ao) { const a = Math.ceil(w / 2), b = Math.ceil(h / 2), o = { type: THREE.UnsignedByteType }; this.ao1 = cible(a, b, o); this.ao2 = cible(a, b, o); }
    this.bl = []; this.bh = []; for (let i = 1; i <= 5; i++) { const a = Math.max(2, w >> i + (Q.niveau ? 0 : 1)), b = Math.max(2, h >> i + (Q.niveau ? 0 : 1)); this.bl.push(cible(a, b)); this.bh.push(cible(a, b)); }
    if (Q.rayons) this.ray = cible(Math.ceil(w / 4), Math.ceil(h / 4)); if (Q.fxaa) this.ldr = cible(w, h, { type: THREE.UnsignedByteType });
    this.blanc = this.blanc || texture(new Uint8Array([255, 255, 255, 255]), 1, 1, THREE.RGBAFormat, THREE.UnsignedByteType); this.noir = this.noir || texture(new Uint8Array([0, 0, 0, 255]), 1, 1, THREE.RGBAFormat, THREE.UnsignedByteType);
    [this.pFin, this.pFinG].forEach(p => { p.mat.defines = { N_FLOU: Q.flouN }; p.mat.needsUpdate = true; });
  }
  liberer() { [this.r0, this.r1, this.ao1, this.ao2, this.ray, this.ldr, ...(this.bl || []), ...(this.bh || [])].forEach(r => r?.dispose()); this.r0?.depthTexture?.dispose(); this.ao1 = this.ao2 = this.ray = this.ldr = null; }
  etalonner(e, amb) { const u = this.u; u.uExpo.value = e.expo; u.uSat.value = e.sat; u.uCon.value = e.contraste; u.uOmb.value.set(...e.ombres); u.uLum.value.set(...e.lumieres); u.uBloom.value = e.bloom; u.uGrain.value = e.grain; this.rayons = e.rayons; const c = lin(amb.brume.soleil); u.uRayC.value.set(c.r, c.g, c.b); }
  /** Dessine une image complète. veh : { inv: matrice monde→véhicule, demi: V3, centre: V3 } ou null. */
  image(scene, cam, flou, veh) {
    const u = this.u, w = this.w, h = this.h; cam.updateMatrixWorld(); const vp = this._vp || (this._vp = new M4()); vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    if (this.premier) { this.prevVP.copy(vp); this.premier = false; }
    u.uInvP.value.copy(cam.projectionMatrixInverse); u.uProj.value.copy(cam.projectionMatrix); u.uInvVP.value.copy(vp).invert(); u.uPrevVP.value.copy(this.prevVP); u.uNear.value = cam.near; u.uFar.value = cam.far; u.uAR.value = w / h; u.uFlou.value = flou;
    if (veh) { u.uVI.value.copy(veh.inv); u.uVBox.value.copy(veh.demi); u.uVC.value.copy(veh.centre); } else u.uVBox.value.set(-1, -1, -1);
    moteur.setRenderTarget(this.r0); cam.layers.set(0); moteur.clear(true, true, false); moteur.render(scene, cam);
    u.tC.value = this.r0.texture; u.tD.value = this.r0.depthTexture; u.tAO.value = this.blanc; u.uAoF.value = 1;
    if (Q.ao) { u.uPx.value.set(1 / this.ao1.width, 1 / this.ao1.height); this.pAO.rendre(this.ao1); u.tAO.value = this.ao1.texture; this.pFlouAO.rendre(this.ao2); u.tAO.value = this.ao2.texture; }
    this.pComp.rendre(this.r1);
    U.tScene.value = this.r0.texture; U.tProf.value = this.r0.depthTexture; U.uEcran.value.set(w, h, cam.near, cam.far); U.uInvVP.value.copy(u.uInvVP.value); U.uVP.value.copy(vp);
    moteur.setRenderTarget(this.r1); cam.layers.set(2); moteur.render(scene, cam); cam.layers.set(3); moteur.render(scene, cam); cam.layers.set(0);
    // bloom
    u.tC.value = this.r1.texture; u.uPx.value.set(1 / w, 1 / h); this.pSeuil.rendre(this.bl[0]);
    for (let i = 1; i < 5; i++) { u.tC.value = this.bl[i - 1].texture; u.uPx.value.set(1 / this.bl[i - 1].width, 1 / this.bl[i - 1].height); this.pBas.rendre(this.bl[i]); }
    let r = this.bl[4]; for (let i = 3; i >= 0; i--) { u.tC.value = r.texture; u.tB.value = this.bl[i].texture; u.uPx.value.set(1 / r.width, 1 / r.height); this.pHaut.rendre(this.bh[i]); r = this.bh[i]; }
    // rayons du soleil
    const s = this._s || (this._s = new V3()); s.copy(U.uSun.value).multiplyScalar(1000).add(cam.position).applyMatrix4(cam.matrixWorldInverse); const dev = s.z < 0; s.applyMatrix4(cam.projectionMatrix); const px = s.x * .5 + .5, py = s.y * .5 + .5, f = dev ? 1 - lisse(.2, .9, Math.max(Math.abs(px - .5), Math.abs(py - .5)) - .3) : 0;
    u.uRay.value = 0; u.tR.value = this.noir; if (Q.rayons && this.rayons && f > .01) { u.uSol.value.set(px, py, f); u.tC.value = this.r1.texture; this.pRay.rendre(this.ray); u.tR.value = this.ray.texture; u.uRay.value = this.rayons; }
    u.tC.value = this.r1.texture; u.tB.value = this.bh[0].texture; u.uPx.value.set(1 / w, 1 / h);
    const fin = u.uGouttes.value > 0 ? this.pFinG : this.pFin;
    if (Q.fxaa) { fin.rendre(this.ldr); this.pFXAA.u.tL.value = this.ldr.texture; this.pFXAA.u.uPx.value.set(1 / w, 1 / h); this.pFXAA.rendre(null); } else fin.rendre(null);
    this.prevVP.copy(vp);
  }
}
Object.assign(U, { tScene: val(null), tProf: val(null), uEcran: val(new V4()), uInvVP: val(new M4()), uVP: val(new M4()) });
