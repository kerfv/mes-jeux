/* ───────── 85 · QUALITÉ : trois réglages, choix automatique et résolution dynamique ───────── */
const QUALITES = {
  bas: { cle: 'bas', nom: 'Bas', niveau: 0, dpr: 1, echelle: .74, msaa: 0, fxaa: true, ao: false, rayons: false, flouN: 6, ombreT: 1024, ombreR: 1.6, ombreN: 5, ombreP: 46, grille: 16, tex: 512, herbe: .22, arbres: .62, lod: [26, 62], ssr: 0, particules: 900, meteo: .45, traces: 1024, detail: .5 },
  moyen: { cle: 'moyen', nom: 'Moyen', niveau: 1, dpr: 1.35, echelle: .92, msaa: 4, fxaa: false, ao: true, rayons: true, flouN: 8, ombreT: 2048, ombreR: 2.2, ombreN: 9, ombreP: 58, grille: 32, tex: 512, herbe: .55, arbres: .85, lod: [42, 105], ssr: 18, particules: 1800, meteo: .8, traces: 2048, detail: .8 },
  eleve: { cle: 'eleve', nom: 'Élevé', niveau: 2, dpr: 1.75, echelle: 1, msaa: 4, fxaa: false, ao: true, rayons: true, flouN: 11, ombreT: 4096, ombreR: 3.4, ombreN: 14, ombreP: 72, grille: 32, tex: 1024, herbe: 1, arbres: 1, lod: [62, 150], ssr: 32, particules: 3000, meteo: 1, traces: 2048, detail: 1 },
};
/** Mémoire locale du navigateur (peut être refusée : le jeu marche quand même). */
const Memoire = { lire(k, d) { try { const v = JSON.parse(localStorage.getItem('terre-brute.' + k)); return v ?? d; } catch (e) { return d; } }, ecrire(k, v) { try { localStorage.setItem('terre-brute.' + k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } } };
/** Mesure rapide de la carte graphique, puis choix d'un réglage de départ. */
function qualiteAuto() {
  const garde = Memoire.lire('auto2', null); if (garde && QUALITES[garde]) return garde; let ms = 40; try {
    const c = cible(512, 512, { type: THREE.UnsignedByteType }), p = new Passe(GLSL_BRUIT + 'uniform float k;void main(){float s=k*1e-6;for(int i=0;i<5;i++)s+=pf(v+float(i)*.13,6,6,i);o=vec4(fract(s));}', { k: val(0) }), px = new Uint8Array(4), tour = n => { const t = performance.now(); for (let i = 0; i < n; i++) { p.u.k.value = i; p.rendre(c); } moteur.readRenderTargetPixels(c, 0, 0, 1, 1, px); return (performance.now() - t) / n; }; tour(1); tour(2); ms = Math.min(tour(4), tour(4)); c.dispose(); p.mat.dispose(); moteur.setRenderTarget(null);
  } catch (e) { /* on garde la valeur prudente */ }
  const ext = gl.getExtension('WEBGL_debug_renderer_info'), nom = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); qualiteAuto.mesure = ms; qualiteAuto.carte = nom; const lent = /swiftshader|llvmpipe|software|basic render/i.test(nom); if (lent || !FLOTTANT) return 'bas'; if (tactile) return ms < 3.2 ? 'moyen' : 'bas'; return ms < 1.1 ? 'eleve' : ms < 5 ? 'moyen' : 'bas';
}
/** Adapte la résolution pendant la partie pour rester fluide. */
class Fluidite {
  constructor() { this.pas = [1, .88, .77, .67, .58]; this.i = 0; this.raz(); }
  raz() { this.s = 0; this.n = 0; this.bon = 0; this.mauvais = 0; this.att = 1.5; }
  get echelle() { return this.pas[this.i]; }
  /** Renvoie vrai quand la taille de l'image doit changer. */
  mesurer(dt) { if (this.att > 0) { this.att -= dt; return false; } if (dt > .4) return false; this.s += dt; this.n++; if (this.s < 1) return false; const ips = this.n / this.s; this.ips = ips; this.s = this.n = 0; const but = tactile ? 30 : 52; if (ips < but) { this.mauvais++; this.bon = 0; if (this.mauvais >= 2 && this.i < this.pas.length - 1) { this.i += ips < but * .7 ? 2 : 1; this.i = Math.min(this.i, this.pas.length - 1); this.mauvais = 0; this.att = .8; this.monte = 0; return true; } if (this.mauvais >= 6 && this.i === this.pas.length - 1) this.tropLourd = true; } else { this.mauvais = 0; if (ips > (tactile ? 48 : 58.5)) this.bon++; if (this.bon >= 8 && this.i > 0 && (this.essais || 0) < 2) { this.i--; this.bon = 0; this.essais = (this.essais || 0) + 1; this.att = .8; return true; } } return false; }
}
