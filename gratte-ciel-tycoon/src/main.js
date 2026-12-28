// Point d'entrée : relie la logique (sim.js), la 3D (rendu/), l'interface (ui.js) et les sons.
import { CONFIG as C } from './config.js';
import { Jeu, reparer, etatNeuf, palierDe, nomVoisinage, format, RARES } from './sim.js';
import { Scene } from './rendu/scene.js';
import { Sons } from './sons.js';
import { UI } from './ui.js';
import * as S from './sauvegarde.js';

const $ = (i) => document.getElementById(i), T = C.types;
const mobile = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600;
const auto = () => (mobile ? ((navigator.deviceMemory || 4) < 3 || (navigator.hardwareConcurrency || 4) < 4 ? 'basse' : 'moyenne') : 'haute');

const IFETE = { artifice: 'station', parade: 'ballon', petales: 'fleur', sable: 'vent', etoiles: 'etoile' };
async function demarrer(chaud = {}) {
  try { await Promise.race([Promise.all([document.fonts.load('40px "Lilita One"'), document.fonts.load('700 16px Nunito')]), new Promise((r) => setTimeout(r, 1500))]); } catch { /* polices de secours */ }
  const regl = { son: true, musique: true, qualite: 'auto', auto: true, ...S.chargerReglages() }, brut = chaud.partie || await S.charger(), sons = new Sons(); sons.actif = regl.son; sons.musique = regl.musique;
  let jeu, scene, ui;
  try { scene = new Scene($('c'), { types: T, rares: RARES, palier: palierDe, lien: (a, b) => !!nomVoisinage(a, b), son: (n, x) => sons.jouer(n, x), qualite: regl.qualite === 'auto' ? auto() : regl.qualite }); }
  catch (x) { console.error(x); $('titre').classList.add('on'); $('titre').querySelector('p').textContent = 'La 3D (WebGL) ne démarre pas dans ce navigateur. Essaie avec Chrome, Safari ou Firefox à jour.'; return; }
  scene.auto = regl.auto;

  const act = {
    regl, gagner: (g) => { jeu.gagner(g); ui.battre(); },
    construire(t) { if (jeu.fini) return act.partir(); const p = jeu.prixEtage(t); if (!jeu.debloque(t) || p > jeu.e.argent) { sons.jouer('non'); if (jeu.debloque(t)) ui.toast(`Il manque ${format(p - jeu.e.argent)} pièces`, jeu.revenuAuto < jeu.revenu ? 'Touche la tour et vide les caisses' : 'Améliore tes étages en attendant', 'piece'); return; } ui.choisir(-1); jeu.construire(t); ui.maj(true); },
    ameliorer(rep) { const c = ui.cibleAm(); return c.i >= 0 && act.ameliorerEtage(c.i, rep); },
    ameliorerEtage(i, rep) { const r = jeu.ameliorer(i, ui.quant); if (!r) { if (!rep) sons.jouer('non'); return false; } ui.maj(true); return true; },
    engager(t) { if (!jeu.engager(t)) sons.jouer('non'); }, encaisser(i) { const g = jeu.encaisser(i), p = scene.ecranEtage(i, i % 2 ? 0.5 : -0.5, 1.4, 0.8); if (g) { ui.flot('+' + format(g), p.x, p.y, 'm'); scene.piecesEtage(i, 7); sons.jouer('argent'); ui.battre(); } },
    objectif() { const o = jeu.objectif(); if (o.pret) jeu.reclamerObjectif(); else if (o.fini) act.partir(); else ui.toast(o.texte, `${format(o.fait)} sur ${format(o.n)}`, 'missions'); ui.maj(true); },
    mission(k) { if (!jeu.reclamerMission(k)) sons.jouer('non'); }, atelier(id) { sons.jouer(jeu.acheterAtelier(id) ? 'palier' : 'non'); reglerPose(); },
    ascenseur() {
      if (scene.tour.ascExp) return; const p = jeu.lancerAscenseur(); if (!p) { sons.jouer('non'); return; } let k = 0; const n = p.length, tot = p.reduce((s, x) => s + x, 0); scene.cam.survol([{ y: 4, dist: 26, s: 0.5 }, { y: scene.tour.yDe(n - 1), dist: scene.vueNormale, s: Math.min(7, 0.9 + n * 0.11) - 0.2, az: 0.5 }]);
      scene.tour.express((i) => { jeu.gagner(p[i] || 0); sons.jouer('asc', Math.round((i / Math.max(8, n)) * 14)); scene.piecesEtage(i, 5); if (k++ % Math.ceil(n / 18) === 0) { const q = scene.ecranEtage(i, 0.4); ui.flot('+' + format(p[i]), q.x, q.y); } }, () => { sons.jouer('argent'); ui.flot('+' + format(tot), innerWidth / 2 - scene.cam.marge.d / 2, innerHeight * 0.4, 'g'); ui.battre(); });
    },
    attraper() { const v = jeu.e.evt, r = jeu.attraper(); if (!r) return; const x = innerWidth / 2 - scene.cam.marge.d / 2, y = innerHeight * 0.4; sons.jouer('argent'); scene.fx.confettis(scene.cam.cible.y + 2, scene.tour.rMax, 60); if (v.id === 'vip') { ui.flot('+' + format(r.gain), x, y, 'g'); ui.toast('Merci, la star !', r.plan ? 'Elle t’offre un plan : ton prochain étage sera rare' : 'Elle laisse un beau pourboire', 'etoile'); } else { ui.flot('×' + r.multiplie, x, y, 'g'); ui.toast('Livraison en or', `Tous les gains ×${r.multiplie} pendant 25 s`, 'cadeau'); } },
    fete(k, i, a) { const v = jeu.e.evt, F = v?.fete, g = jeu.toucherFete(k); if (!g) return; const p = scene.ecranEtage(i, a), az = scene.cam.vAz + a, r = scene.tour.rMax + 1, x = Math.sin(az) * r, y = scene.tour.yDe(i) + 1.5, z = Math.cos(az) * r; ui.flot('+' + format(g), p.x, p.y, 'm'); sons.jouer('asc', (5 - (jeu.e.evt?.pts?.length ?? 0)) * 3); if (F.effet === 'artifice') scene.fx.eclat(x * 1.5, y + 3, z * 1.5); else if (F.effet === 'sable') scene.fx.poussiere(y - 1, scene.tour.rMax, 18, 0xe3b878); else scene.fx.etincelles(x, y, z, 22, F.effet === 'petales' ? 0xffa8c8 : F.effet === 'parade' ? 0xff6f61 : 0xffe06a); },
    decorer(g, id) { if (scene.tour.pose || scene.tour.file.length || scene.tour.ascExp) return ui.toast('Un instant', 'La grue travaille encore', 'pinceau'); if (!jeu.decorer(g, id)) { if (jeu.e.deco[g] !== id) { sons.jouer('non'); ui.toast('Pas assez d’étoiles', 'Gagne-en avec les missions et les succès', 'etoile'); } return; } ui.choisir(-1); scene.redecorer(jeu.e, g === 't'); sons.jouer('palier'); S.sauver(jeu.e); ui.maj(true); },
    reparer(i) { const g = jeu.reparerEtage(i); if (!g) return; const p = scene.ecranEtage(i, i % 2 ? 0.55 : -0.55); ui.flot('+' + format(g), p.x, p.y, 'm'); sons.jouer('reparer'); const a = scene.cam.vAz, r = scene.tour.rMax; scene.fx.etincelles(Math.sin(a) * r, scene.tour.yDe(i) + 1.5, Math.cos(a) * r, 16); },
    partir(direct) { if (!jeu.fini) return; const f = () => { jeu.partir(); }; if (direct) f(); else ui.confirmerDepart(f); },
    regler(k, v) { regl[k] = v; S.sauverReglages(regl); if (k === 'son') sons.actif = v; if (k === 'musique') sons.musique = v; sons.regler(); if (k === 'auto') scene.auto = v; if (k === 'qualite') { scene.reduc = 1; scene.reglerQualite(v === 'auto' ? auto() : v); perf = { n: 0, t: 0, cran: 0 }; } },
    remplacer(e) { const x = reparer(e); lancer(x, true); S.sauver(jeu.e); ui.toast('Partie importée', 'Bienvenue dans ta tour', 'valide'); }, effacer() { lancer(etatNeuf(), true); S.sauver(jeu.e); },
  };
  const reglerPose = () => { scene.fenetre = jeu.fenetrePose(); };

  function lancer(etat, relance) {
    jeu = new Jeu(etat); act.jeu = ui.jeu = jeu; brancher(); scene.charger(jeu.e); reglerPose(); if (relance) { ui.sel = -1; ui.type = null; ui.solde = jeu.e.argent; for (const b of ui.bulles.values()) b.remove(); ui.bulles.clear(); ui.maj(true); } $('titre').className = !jeu.nb && !jeu.e.stats.clics ? 'on' : '';
    scene.ville.majRivaux(jeu.rivaux()); scene.orage = false; scene.fete = null; scene.tour.pannes = new Set(); scene.ville.drone.visible = false;
  }
  function brancher() {
    jeu.on('etage', (r) => {
      scene.poserEtage(r, jeu.e.etages[r.i - 1], (p) => {
        const x = innerWidth / 2 - scene.cam.marge.d / 2, y = innerHeight * 0.36; navigator.vibrate?.(18);
        if (p.essai === 'parfait') { jeu.poseParfaite(r.i); } else if (p.essai === 'rate') { jeu.poseRatee(); }
        if (r.rare) ui.rareTrouve(r.rare, r.nouveauRare); else if (r.voisinage) { ui.toast(r.voisinage, 'Bons voisins : +30 % chacun', 'coeur'); } if (r.deblocage >= 0) { ui.toast(`${T[r.deblocage].nom} débloqué`, 'Nouveau commerce à construire', T[r.deblocage].id); sons.jouer('palier'); scene.fx.confettis(scene.tour.sommet, 6, 50); }
        if (jeu.nb === 4 && !jeu.e.tutoPose) { jeu.e.tutoPose = 1; ui.toast('Astuce de grutier', 'Touche l’écran quand l’anneau devient doré', 'outil'); } if (r.i + 1 === C.etagesMax) finale();
      });
    }).on('parfait', ({ bonus, serie }) => { ui.flot(serie > 1 ? `Parfait ×${serie}` : 'Parfait !', innerWidth / 2 - scene.cam.marge.d / 2, innerHeight * 0.36, 'g'); sons.jouer('parfait', Math.min(5, serie - 1)); ui.toast(`Pose parfaite`, `Cet étage gagne +${Math.round(bonus * 100)} % pour toujours`, 'outil'); })
      .on('niveau', (r) => { if (r.silencieux && !r.palier) return; scene.niveau(r.i, r.palier); if (r.palier) { sons.jouer('palier'); if (!r.silencieux || r.palier >= 3) ui.toast(`${T[jeu.e.etages[r.i].t].nom} : ${C.amelioration.paliers[r.palier - 1].nom}`, `Nouveau décor, gains ×${C.amelioration.paliers[r.palier - 1].multiplie}`, 'etoile'); } else sons.jouer('niveau', r.niveau); if (!r.silencieux) { if (!r.palier) scene.piecesEtage(r.i, 2); const y = scene.tour.yDe(r.i) + 1.5, c = scene.cam; if (Math.abs(c.y - y) > 9 + c.dist * 0.18) c.aller(y); } })
      .on('manager', ({ t, grade }) => { sons.jouer('manager'); ui.toast(C.managers.noms[t], grade === 1 ? `${T[t].nom} : tout est encaissé tout seul` : C.managers.grades[grade - 1].effet, 'equipe'); })
      .on('recompense', ({ gain, etoiles }) => { sons.jouer('succes'); ui.battre(); const x = innerWidth / 2 - scene.cam.marge.d / 2; if (gain) ui.flot('+' + format(gain), x, 190, 'm'); if (etoiles) setTimeout(() => ui.flot(`+${etoiles} ★`, x, 230, 'm'), 160); })
      .on('succes', (s) => { sons.jouer('succes'); ui.toast(s.nom, `Succès : ${s.desc.toLowerCase()} (+${s.etoiles} ★)`, 'trophee'); }).on('rival', ({ nom, etoiles }) => ui.toast(`${nom} dépassé !`, `Rival ordinateur battu (+${etoiles} ★)`, 'trophee'))
      .on('evt', (v) => { sons.jouer('evt'); ui.toast(v.def.nom, v.def.texte, { vip: 'etoile', or: 'cadeau', tempete: 'eclair', touristes: 'bus', fete: IFETE[v.fete?.effet] }[v.id]); if (v.fete) { scene.fete = v.fete.effet; scene.cam.aller(scene.tour.yDe(v.pts[2].i) + (v.fete.effet === 'artifice' ? 5 : 1.5), scene.vueNormale * (v.fete.effet === 'artifice' ? 1.7 : 1.3)); } if (v.id === 'vip') scene.cam.aller(scene.tour.yDe(v.etage) + 1.5); if (v.id === 'or') scene.ville.drone.visible = true; if (v.id === 'tempete') { scene.orage = true; scene.cam.aller(scene.tour.yDe(Math.min(...v.pannes)) + 7); sons.jouer('tonnerre'); scene.ciel.foudre(); } if (v.id === 'touristes') scene.ville.montrerBus(true); })
      .on('evtFin', (v) => { scene.orage = false; if (v.id === 'fete') { if (v.reussi) { const e = v.fete.effet; ui.toast(v.fete.fin, 'Gains ×3 pendant 30 s', IFETE[e]); sons.jouer('palier'); if (e === 'artifice') scene.fx.artifice(9); else scene.fx.confettis(scene.cam.cible.y + 2, scene.tour.rMax, 80); setTimeout(() => { if (!jeu.e.evt) scene.fete = null; }, 4500); } else scene.fete = null; } scene.ville.drone.visible = false; scene.ville.montrerBus(false); if (v.id === 'tempete' && v.reussi) { ui.toast('Tout est réparé !', 'Gains ×2 pendant 40 s', 'eclair'); sons.jouer('palier'); } if (v.id === 'touristes' && v.reussi) ui.toast('Les touristes sont ravis', `${v.compte} photos prises`, 'bus'); })
      .on('ville', () => { sons.jouer('ville'); scene.charger(jeu.e); ui.sel = -1; ui.type = null; ui.solde = 0; ui.bienvenue(jeu.ville); ui.maj(true); S.sauver(jeu.e); });
  }
  function finale() { scene.fx.artifice(16); sons.jouer('ville'); scene.survolFinal(); setTimeout(() => scene.fx.artifice(12), 6000); setTimeout(() => { if (jeu.fini) ui.sommet(); }, 11500); }

  scene.surToucher = ({ i, x, y, tour }) => {
    sons.demarrer(); $('titre').classList.add('off'); setTimeout(() => { $('titre').className = ''; }, 600);
    const pose = scene.tour.tenter(scene.fenetre); if (pose === 'rate') sons.jouer('rate'); if (!tour) return;
    const avant = i >= 0 ? jeu.e.etages[i]?.c || 0 : 0, g = jeu.cliquer(i); if (jeu.e.evt?.id === 'touristes') jeu.e.evt.compte++; ui.flot('+' + format(g), x + (Math.random() - 0.5) * 30, y - 24, avant > g * 0.4 ? 'm' : ''); sons.jouer('clic'); ui.battre();
    const e = scene.tour.etages[i]; if (e) { e.pulse = Math.max(e.pulse, 0.55); if (i !== ui.sel) ui.choisir(i); clearTimeout(act.tSel); act.tSel = setTimeout(() => ui.choisir(-1), 9000); }
  };
  addEventListener('pointerdown', () => sons.demarrer(), { capture: true });
  addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA/.test(e.target.tagName) || $('voile').classList.contains('on')) return; const c = scene.cam, k = e.key.toLowerCase(); if (k === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); if (!e.repeat) scene.toucher(innerWidth / 2 - c.marge.d / 2, innerHeight / 2); } else if (k === 'a') act.ameliorer(); else if (k === 'c' && !e.repeat) act.construire(ui.typeChoisi()); else if (k === 'arrowup') c.monter(3); else if (k === 'arrowdown') c.monter(-3); else if (k === 'arrowleft') c.az -= 0.18; else if (k === 'arrowright') c.az += 0.18; else if (k === '+') c.dist = Math.max(c.min, c.dist * 0.9); else if (k === '-') c.dist = Math.min(c.max, c.dist * 1.1); else return; c.repos = 0; });

  jeu = new Jeu(reparer(brut)); ui = new UI(jeu, scene, sons, act); lancer(jeu.e); ui.solde = jeu.e.argent;
  const retour = (s) => { const g = jeu.horsLigne(s); if (!g) return; if (s < 240) jeu.gagner(g.gain); else ui.absence(g); }; if (brut?.dernier) retour((Date.now() - brut.dernier) / 1000);
  const enregistrer = () => { if (jeu.nb || jeu.e.stats.clics || jeu.e.stats.villes) S.sauver(jeu.e); }; // une partie vide n'écrase jamais rien
  setInterval(enregistrer, 8000); addEventListener('pagehide', enregistrer); let cache = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { cache = Date.now(); enregistrer(); sons.pause(true); } else { sons.pause(false); if (cache) { const s = (Date.now() - cache) / 1000; cache = 0; if (s >= C.horsLigne.minimumSecondes) retour(s); else for (let k = 0; k < s; k += 0.5) jeu.avancer(0.5); } dernier = performance.now(); } });
  try { window.claude?.hot?.snapshot?.(() => ({ partie: JSON.parse(JSON.stringify(jeu.e)) })); } catch { /* hors artefact */ }

  // --- Boucle -------------------------------------------------------------------------------
  let dernier = performance.now(), tUI = 0, tR = 0, perf = { n: 0, t: 0, cran: 0 };
  function image(t) {
    requestAnimationFrame(image); if (window.__pause) return; const brutDt = (t - dernier) / 1000; dernier = t; const dt = Math.min(0.1, Math.max(0, brutDt)); if (document.hidden) return;
    jeu.avancer(Math.min(1, Math.max(0, brutDt))); if (jeu.e.evt?.id === 'tempete') scene.tour.pannes = new Set(jeu.e.evt.pannes); else if (scene.tour.pannes.size) scene.tour.pannes = new Set();
    scene.image(dt, jeu.e.heure); ui.soldeDoux(dt); ui.majBulles(); sons.maj(scene.ciel.nuit, scene.ciel.esp); if ((tUI += dt) > 0.12) { tUI = 0; ui.maj(); } if ((tR += dt) > 2) { tR = 0; scene.ville.majRivaux(jeu.rivaux()); }
    // Qualité automatique : si ça rame, on réduit d'abord la résolution, puis les effets
    if (regl.qualite === 'auto' && brutDt < 0.5 && !window.__fige) { perf.n++; perf.t += brutDt; if (perf.t > 5) { const f = perf.n / perf.t; if (f < 34 && perf.cran < 4) { perf.cran++; if (perf.cran === 1) { scene.reduc = 0.75; scene.taille(true); } else if (perf.cran === 2 && scene.qn === 'haute') scene.reglerQualite('moyenne'); else if (scene.qn !== 'basse') scene.reglerQualite('basse'); else { scene.reduc = 0.6; scene.taille(true); } } perf.n = perf.t = 0; } }
  }
  requestAnimationFrame(image); window.__gct = { get jeu() { return jeu; }, scene, ui, act, sons };
}
const chaud = window.claude?.hot; if (chaud?.ready) chaud.ready((d) => demarrer(d || {})); else demarrer(chaud?.data || {});
