// Point de départ : on allume l'écran, on construit la ville, et on boucle.
import { Monde } from './rendu/monde.js';
import { Jeu } from './jeu.js';
import { UI } from './ui.js';
import { partie } from './sauvegarde.js';
import { installer, lire, quand, cmd, tactile } from './commandes.js';
import { reveiller, regler, silence } from './sons.js';
const $ = (s) => document.querySelector(s), attendre = (ms) => new Promise((r) => setTimeout(r, ms));
async function demarrer() {
  const R = partie.reglages, q = R.qualite === 'legere' ? 0 : R.qualite === 'belle' ? 2 : tactile ? 1 : 2, dprMax = Math.min(devicePixelRatio || 1, q === 0 ? 1 : q === 1 ? 1.7 : 2); let dpr = Math.min(dprMax, tactile ? 1.5 : 1.35), monde;
  try { await Promise.race([document.fonts?.load("800 40px 'Barlow Condensed'"), attendre(1500)]); } catch { /* police de secours */ }
  await attendre(30); try { monde = new Monde($('#c'), q); } catch (e) { $('#voile').classList.add('on'); $('#voile small').textContent = 'Ton navigateur n’arrive pas à afficher la 3D. Essaie avec Chrome ou Safari à jour.'; console.error(e); return; }
  const taille = () => monde.taille(Math.max(1, innerWidth), Math.max(1, innerHeight), dpr); taille(); const ui = new UI(), jeu = new Jeu(monde, ui); ui.j = jeu; await attendre(20); jeu.charger(partie.ville); jeu.mettreAvion(partie.avion); jeu.accueil(); regler({ radio: R.radio, mus: R.mus, son: R.son });
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(taille, 120); }); addEventListener('orientationchange', () => setTimeout(taille, 300));
  installer($('#zone'), $('#manche'), $('#manche i'), { turbo: $('#turbo'), frein: $('#frein'), gauche: $('#tg'), droite: $('#td') });
  quand('gauche', () => jeu.tonneau(-1)); quand('droite', () => jeu.tonneau(1)); quand('vue', () => jeu.changerVue()); quand('pause', () => (jeu.etat === 'vol' ? jeu.pause() : jeu.etat === 'pause' && jeu.reprendre()));
  quand('touche', (k) => { if (k === 'KeyP' || k === 'Escape') { if (jeu.etat === 'vol') jeu.pause(); else if (jeu.etat === 'pause') jeu.reprendre(); else if (jeu.etat !== 'accueil' && jeu.etat !== 'choc') jeu.accueil(); } if (jeu.etat !== 'vol') return; if (k === 'KeyQ') jeu.tonneau(-1); if (k === 'KeyE') jeu.tonneau(1); if (k === 'KeyC') jeu.changerVue(); if (k === 'KeyR') ui.act('radio'); if (k === 'KeyH') document.body.classList.toggle('nu'); });
  const premier = () => { ui.lance = true; reveiller(); }; for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, premier, { passive: true });
  // mode photo : un doigt pour tourner, deux pour zoomer
  const ph = new Map(); let ec = 0; const zone = $('#zone'); zone.addEventListener('pointerdown', (e) => ph.set(e.pointerId, [e.clientX, e.clientY])); addEventListener('pointerup', (e) => { ph.delete(e.pointerId); ec = 0; }); addEventListener('pointercancel', (e) => ph.delete(e.pointerId)); zone.addEventListener('pointermove', (e) => { const p = ph.get(e.pointerId); if (!p || jeu.etat !== 'photo') return; const o = jeu.cam.orbite; if (ph.size === 1) { o.a -= (e.clientX - p[0]) * 0.006; o.h = Math.max(-0.5, Math.min(1.3, o.h + (e.clientY - p[1]) * 0.005)); } ph.set(e.pointerId, [e.clientX, e.clientY]); if (ph.size === 2) { const [a, b] = [...ph.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ec) o.r = Math.max(0.7, Math.min(7, (o.r * ec) / d)); ec = d; } }); zone.addEventListener('wheel', (e) => { if (jeu.etat === 'photo') jeu.cam.orbite.r = Math.max(0.7, Math.min(7, jeu.cam.orbite.r * (1 + e.deltaY * 0.001))); }, { passive: true });
  document.addEventListener('visibilitychange', () => { silence(document.hidden); if (document.hidden && jeu.etat === 'vol') jeu.pause(); });
  // boucle ; si ça rame, on baisse la finesse de l'image
  let avant = performance.now(), lent = 0, vite = 0, hausses = 0; const pas = (dt) => { cmd.actif = jeu.etat === 'vol'; jeu.image(dt, lire(R.inverse)); monde.rendre(jeu.t, dt); };
  const image = (t) => { requestAnimationFrame(image); const dt = Math.min(0.1, (t - avant) / 1000); avant = t; if (window.__manuel) return; pas(dt); if (dt > 0.0235) { lent++; vite = 0; } else { vite++; lent = Math.max(0, lent - 0.25); } if (lent > 40 && dpr > 0.75) { dpr = Math.max(0.7, dpr * 0.86); lent = 0; taille(); } if (vite > 420 && dpr < dprMax && hausses < 3) { dpr = Math.min(dprMax, dpr * 1.12); vite = 0; hausses++; taille(); } };
  pas(0.016); requestAnimationFrame((t) => { avant = t; image(t); }); await attendre(120); $('#voile').classList.remove('on'); document.body.classList.add('pret'); window.CapMinuit = { jeu, monde, ui, partie, pas, reveiller };
}
demarrer();
