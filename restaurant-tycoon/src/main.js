// Point d'entrée : relie le moteur, la 3D, le son et l'interface.
import { Jeu } from './jeu.js';
import { Rendu } from './rendu/scene.js';
import { Interface } from './interface.js';
import { Son } from './son.js';
import { CONFIG as C } from './config.js';
import * as sauve from './sauvegarde.js';

const mobile = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
const app = {
  installable: !window.claude && /^https?:/.test(location.protocol) && !matchMedia('(display-mode: standalone)').matches && !navigator.standalone,
  enregistrer() { sauve.enregistrer(this.jeu.s); },
  qualite() { const q = this.jeu.s.reglages.qualite; this.auto = q === 'auto'; this.rendu.qualite(this.auto ? (mobile ? 'moyenne' : 'haute') : q); this.mesure = { t: 0, n: 0, repos: 2 }; },
  // Remplace toute la partie (import ou remise à zéro).
  remplacer(s) { const r = this.jeu.s.reglages; this.jeu = new Jeu(s); if (!s) this.jeu.s.reglages = r; this.brancher(); this.rendu.jeu = this.jeu; this.rendu.suivi = null; this.rendu.construire(true); this.ui.affiche = this.jeu.s.argent; this.ui.fermerModale(); this.ui.ouvrir(null); this.ui.boutonSon(); this.son.g = this.jeu.s.reglages; this.son.pays = C.pays[this.jeu.s.pays].id; this.son.reglages(); this.qualite(); this.enregistrer(); },
  brancher() { this.jeu.s.reglages ||= {}; },
  // Téléchargement : par la page Claude si elle le permet, sinon par le navigateur.
  async telecharger() {
    if (window.claude?.use) { const d = await Promise.race([window.claude.use('downloads'), new Promise((r) => setTimeout(() => r(null), 4000))]).catch(() => null); return d ? (nom, t) => d.save({ filename: nom, data: t }) : null; }
    return async (nom, t) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/plain' })); a.download = nom; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  },
};

function demarrer(memoire) {
  const toile = document.getElementById('vue'); let etat = sauve.charger(); if (!etat && memoire?.s) { try { etat = sauve.reparer(memoire.s); } catch { /* ignore */ } }
  app.jeu = new Jeu(etat); app.son = new Son(app.jeu.s.reglages); app.son.pays = C.pays[app.jeu.s.pays].id; app.rendu = new Rendu(toile, app.jeu); app.rendu.son = (n) => app.son.jouer(n); app.ui = new Interface(app); app.rendu.toucher = (x, y) => app.ui.toucher(x, y); app.qualite();
  app.rendu.cibleEcran = () => { const r = document.getElementById('argent').getBoundingClientRect(); return { x: r.left + 26, y: r.top + 26 }; };
  for (const e of ['pointerdown', 'pointerup', 'touchend', 'click']) addEventListener(e, () => { if (app.son.c?.state !== 'running') app.son.reveiller(); }, { capture: true, passive: true }); // iPhone : le son ne démarre qu'au lever du doigt
  addEventListener('contextmenu', (e) => { if (!e.target.closest('textarea')) e.preventDefault(); }); document.addEventListener('gesturestart', (e) => e.preventDefault());
  toile.addEventListener('webglcontextrestored', () => { app.enregistrer(); if (sauve.stockageOk) location.reload(); }); window.claude?.hot?.snapshot?.(() => ({ s: app.jeu.s }));
  const retour = () => { const g = app.jeu.horsLigne(Date.now()); app.jeu.s.dernier = Date.now(); if (g) { if (g.sec > 180) app.ui.bienvenue(g); else app.jeu.gagner(g.montant); } }; if (etat) retour(); app.enregistrer();
  document.addEventListener('visibilitychange', () => { if (document.hidden) { app.enregistrer(); app.son.dormir(); } else { retour(); app.son.c && app.son.reveiller(); avant = performance.now(); } }); addEventListener('pagehide', () => app.enregistrer());
  let avant = performance.now(), tUi = 0, tSauve = 0; const boucle = (t) => {
    requestAnimationFrame(boucle); if (t - avant < (app.jeu.s.reglages.eco ? 30 : 10)) return; // 60 images par seconde au plus, 30 en économie
    const reel = Math.max(0, (t - avant) / 1000); avant = t; if (document.hidden) return; const dt = Math.min(0.1, reel);
    try {
      app.jeu.avancer(Math.min(0.25, reel)); const L = app.jeu.ev.splice(0); for (const e of L) { app.rendu.evenement(e); app.ui.evenement(e); } const n = app.rendu.maj(dt); if (n) app.ui.pieces(); app.ui.image(dt); tUi += dt; if (tUi > 0.16) { tUi = 0; app.ui.tic(); } tSauve += dt; if (tSauve > 5) { tSauve = 0; app.enregistrer(); }
    } catch (e) { if (!app.erreur) console.error(app.erreur = e); }
    // qualité automatique : on baisse d'un cran si l'image rame
    const m = app.mesure; if (app.auto && m) { if (m.repos > 0) m.repos -= reel; else if (reel < 0.5) { m.t += reel; m.n++; if (m.t > 3) { const ms = m.t / m.n * 1000; if (ms > (app.jeu.s.reglages.eco ? 42 : 27) && app.rendu.nomQ !== 'basse') { app.rendu.qualite(app.rendu.nomQ === 'haute' ? 'moyenne' : 'basse'); m.repos = 2; } m.t = m.n = 0; } } }
  };
  requestAnimationFrame((t) => { avant = t; boucle(t); requestAnimationFrame(() => { const c = document.getElementById('charge'); c.classList.add('fini'); setTimeout(() => c.remove(), 600); }); }); window.__rt = app;
}
const lancer = (d) => { const go = () => setTimeout(() => { try { demarrer(d); } catch (e) { console.error(e); document.getElementById('charge-t').textContent = 'Ce navigateur n’arrive pas à afficher la 3D. Essaie avec Chrome, Safari ou Firefox à jour.'; } }, 30); if (document.fonts?.load) Promise.race([document.fonts.load('700 40px Fredoka'), new Promise((r) => setTimeout(r, 1500))]).then(go, go); else go(); };
const h = window.claude?.hot; if (h?.ready) { let fait = 0; const f = (d) => { if (!fait) { fait = 1; lancer(d); } }; try { h.ready(f); } catch { f(); } setTimeout(f, 1500); } else lancer(h?.data);
