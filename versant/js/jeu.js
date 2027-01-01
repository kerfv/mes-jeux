// Jeu : boucle, modes, commandes, camera, affichage.
import { T, U, charger, clamp, lerp, ss, damp } from './noyau.js';
import { Terrain, creerCiel, cuireCartes, Ombres, Foret, Rochers } from './monde.js';
import { Post, ambiance, AMB } from './rendu.js';
import { Skieur, TENUES, PRISES } from './skieur.js';
import { Decors, sur, lisse, projete, trace, PISTES } from './decors.js';
import { Traces, Gerbes, flocons, Eclats, Sillage, SILLAGES } from './effets.js';
import { Physique, DEP } from './physique.js';
import { Son } from './son.js';
import { Carte } from './carte.js';
import { Chemin } from './chemin.js';
import { Bonus } from './bonus.js';
import { Course, Fantome } from './rivaux.js';
import { Avalanche } from './avalanche.js';
import { Progres, MODES, medChrono, noel } from './progres.js';
import { Sauvegarde, lire, ecrire } from './sauvegarde.js';
import { Menus, chrono, nb, km, rg } from './menus.js';

const $ = i => document.getElementById(i), V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0);
const TACT = matchMedia('(pointer:coarse)').matches, CALME = matchMedia('(prefers-reduced-motion:reduce)').matches, PETIT = TACT || Math.min(screen.width, screen.height) < 700;
const Q = PETIT ? { G: 32, F: 3, res: 1024, arbres: 20000, arbresPres: 60, rayonArbres: 62, fin: false, ms: 2, omb: 1024, roc: 420, px: 1.7, min: .6, gros: 2.1, vol: 130, ecl: 240 } : { G: 48, F: 3.4, res: window.ESSAI ? 1024 : 2048, arbres: 46000, arbresPres: 150, rayonArbres: 105, fin: true, ms: 4, omb: 2048, roc: 800, px: 1.6, min: .5, gros: 1.6, vol: 230, ecl: 420 };
const son = new Son(), opt = { mat: lire('mat', 'ski'), ten: lire('ten', 0), sil: lire('sil', 0), amb: lire('amb', 'matin'), piste: lire('piste', 'main'), mode: lire('mode', 'chrono'), sens: lire('sens', 'normale'), guide: lire('guide', true), vib: lire('vib', true) };
if (!PISTES[opt.piste]) opt.piste = 'main'; if (!AMB[opt.amb]) opt.amb = 'matin'; if (!MODES[opt.mode]) opt.mode = 'chrono'; if (!TENUES[opt.ten]) opt.ten = 0; if (!SILLAGES[opt.sil]) opt.sil = 0;
const LARGE = { main: 30, foret: 24, est: 24, coul: 24, glacier: 44 }, AIMANT = [2.1, 3.2, 4.6, 6.4], DUREE = [2.6, 3.2, 3.9, 4.8]; // demi-largeur des pistes, puis effets des ameliorations
let etat = 'charge', r, sc, cam, te, fo, om, post, sk, de, tr, ge, ph, ro, neige, ech = 1, prog, sauve, menus, carte, chemin, bonus, course, fant, av, ecl, sil;

// ---------- chargement ----------
const souffle = () => new Promise(q => setTimeout(q, 0)); const barre = (p, t) => { $('barre').style.width = p * 100 + '%'; if (t) $('etape').textContent = t; };
async function init(hot) {
  const c = $('toile'); r = new T.WebGLRenderer({ canvas: c, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.ESSAI }); if (!r.capabilities.isWebGL2) throw new Error('webgl2'); r.setPixelRatio(1); r.autoClear = true; r.shadowMap.enabled = false;
  c.addEventListener('webglcontextlost', e => { e.preventDefault(); erreur('L’affichage 3D s’est interrompu. Rechargez la page pour reprendre.'); });
  await charger(p => barre(p * .5, 'Relevé du massif')); ambiance(opt.amb); barre(.54, 'Lumière sur les sommets'); await souffle(); await cuireCartes(r, Q.res, souffle);
  barre(.64, 'Plantation des forêts'); await souffle(); fo = new Foret(r, Q); ro = new Rochers(Q.roc); barre(.72, 'Damage des pistes'); await souffle(); await Promise.race([Promise.all(['italic 800 60px', 'italic 700 20px', '600 20px'].map(f => document.fonts?.load(f + ' "Barlow Condensed"'))), new Promise(q => setTimeout(q, 1500))]).catch(() => {}); de = new Decors(); const sol = (x, z) => de.sol(x, z);
  barre(.8, 'Impression du plan des pistes'); await souffle(); carte = new Carte($('carte'), de); bonus = new Bonus(de); chemin = new Chemin(sol); barre(.88, 'Fartage'); await souffle(); sk = new Skieur(); fant = new Fantome(sol, Q.gros); av = new Avalanche(sol, Q.vol); ecl = new Eclats(Q.ecl); sil = new Sillage();
  prog = new Progres(lire('progres', null), TENUES.map(t => t.prix || 0), SILLAGES.map(s => s.prix || 0), Object.fromEntries(Object.keys(PISTES).map(k => [k, trace(k).fin]))); prog.anciens(lire('temps', {}), lire('total', 0)); const ec = lire('encours', null); if (ec && !hot?.j) prog.range({ ...ec, fini: false }); ecrire('encours', null); const cadeau = noel() && prog.offre('t4'); if (!prog.a('t' + opt.ten)) opt.ten = 0; if (!prog.a('s' + opt.sil)) opt.sil = 0;
  sc = new T.Scene(); cam = new T.PerspectiveCamera(60, 1, .12, 42000); te = new Terrain(Q.G, Q.F); tr = new Traces(); ge = new Gerbes(PETIT ? 900 : 1500); neige = flocons(PETIT ? 350 : 700); om = new Ombres(Q.omb); om.add(fo.sh, ro.sh, de.sh, sk.sh);
  sc.add(creerCiel(), te.mesh, fo.group, ro.group, de.group, sk.root, fant.sk.root, chemin.mesh, bonus.group, tr.group, ge.mesh, ecl.mesh, sil.mesh, av.mesh, neige); post = new Post(r, Q.ms); ph = new Physique(de, fo, ro); materiel(opt.mat); sk.tenue(opt.ten); fant.sk.tenue(1); sil.choisir(opt.sil); reglePhysique(); menus = new Menus(G); sauve = new Sauvegarde(prog, () => { reglePhysique(); if (etat === 'titre') menus.titre(); });
  if (PISTES[hot?.p]) opt.piste = hot.p; piste(opt.piste); taille(); addEventListener('resize', taille); const effets = [chemin.mesh, av.mesh, ecl.mesh, sil.mesh, fant.sk.root]; // compile les effets derriere l'ecran de chargement, pour ne pas saccader en jeu
  barre(1, 'Prêt'); aller('titre'); effets.forEach(o => o.visible = true); bonus.group.visible = true; image(.016); effets.forEach(o => o.visible = false); bonus.group.visible = false;
  if (hot?.j) { opt.mode = 'chrono'; preparer(); ph.place(hot.x, hot.z, hot.yaw); ph.t = hot.t; ph.dist = hot.d || 0; orRun = hot.o || 0; fant.rec = null; enCours = true; camInit(); etat = 'jeu'; image(.001); aller('pause'); } else image(.016);
  await souffle(); $('charge').hidden = true; dernier = performance.now(); if (!window.ESSAI) requestAnimationFrame(boucle); window.pret = true; sauve.garde(); sauve.ouvre(); if (cadeau && etat === 'titre') menus.cadeau('Cadeau : la tenue du Père Noël');
}
function erreur(t) { $('charge').hidden = false; $('charge').querySelector('p').textContent = t; $('rail').hidden = true; $('etape').textContent = ''; }
function materiel(m) { opt.mat = m; ecrire('mat', m); sk.materiel(m); ph.prises = PRISES[m]; tr.vide(); }
function reglePhysique() { const a = prog.D.am; ph.duree = DUREE[a.turbo]; ph.tol = a.equi; }
function taille() { const w = innerWidth, h = innerHeight, p = Math.min(devicePixelRatio || 1, Q.px) * ech; r.setSize(Math.max(2, Math.round(w * p)), Math.max(2, Math.round(h * p)), false); post.size(r.domElement.width, r.domElement.height); cam.aspect = w / h; cam.updateProjectionMatrix(); }
async function lumiere(k, garde = true) { opt.amb = k; if (garde) ecrire('amb', k); ambiance(k); await cuireCartes(r, Q.res, window.ESSAI ? null : souffle); }
const vib = m => { if (opt.vib && TACT) try { navigator.vibrate?.(m); } catch {} };

// ---------- ce que les menus peuvent faire ----------
const G = {
  opt, prog: () => prog, carte: () => carte, aller, partir: () => partir(), quitter, reprendre: () => { son.start(); aller('jeu'); document.activeElement?.blur?.(); }, piste: k => { piste(k); ecrire('piste', k); }, mode: m => { opt.mode = m; ecrire('mode', m); }, materiel, lumiere, regle: (c, v) => { opt[c] = v; ecrire(c, v); if (c === 'vib' && v) vib(40); },
  son: () => son.coupe ? 'muet' : son.mus ? 'tout' : 'effets', regleSon: k => { son.start(); if (son.coupe !== (k === 'muet')) son.muet(); if (k !== 'muet') son.chant(k === 'tout'); }, clic: () => { if (son.on) son.note(76, .06, .03, 'sine'); }, achat: () => { son.start(); son.achat(); vib(30); reglePhysique(); sauve.garde(); }, refus: () => son.refus(),
  tenue: i => { opt.ten = i; ecrire('ten', i); sk.tenue(i); }, sillage: i => { opt.sil = i; ecrire('sil', i); sil.choisir(i); eclatSillage(i); }, apercu: (t, s) => { sk.tenue(t ?? opt.ten); if (s !== undefined && s !== null) eclatSillage(s); }, vitrine: v => { vitrine = v; }, relever, cristaux: k => bonus.cris[k].map((c, i) => ({ x: c.x, z: c.z, pris: prog.D.cri[k].includes(i) })), joueur: () => ({ x: ph.p.x, z: ph.p.z, cap: Math.atan2(-cd.x, -cd.z) }),
};
let vitrine = false, tour = 0; const RVB = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; }; // apercu d'un sillage : une gerbe a ses couleurs autour des skis
function eclatSillage(i) { const s = SILLAGES[i], ar = [['#ff4b4b'], ['#ffd84b'], ['#4bff8a'], ['#4bd0ff'], ['#a64bff']].map(a => RVB(a[0])); const C = s.arc ? ar : s.c.map(RVB); for (let j = 0; j < 70; j++) { const a = Math.random() * 6.283, q = .5 + Math.random() * 1.6; ecl.emet(ph.p.x + Math.cos(a) * .3, ph.p.y + .1, ph.p.z + Math.sin(a) * .3, Math.cos(a) * q, 2 + Math.random() * 3.4, Math.sin(a) * q, .05 + Math.random() * .08, .8 + Math.random() * .8, C[j % C.length], 1); } }

// ---------- commandes ----------
const K = {}, T0 = { x: 0, y: 0, saut: false, prise: false, turbo: false, arr: false };
// manche tactile et manette : course en pixels du pouce, puis part de braquage maximal
const SENS = { douce: [100, .62, 3.6], normale: [78, .82, 4.8], vive: [62, 1, 6.5] }; if (!SENS[opt.sens]) opt.sens = 'normale';
const courbe = (v, z) => { const a = Math.abs(v); return a <= z ? 0 : Math.sign(v) * ((a - z) / (1 - z)) ** 1.2; }; // progressive : fine au centre, pleine au bout
const CODE = { ArrowLeft: 'g', KeyA: 'g', ArrowRight: 'd', KeyD: 'd', ArrowUp: 'h', KeyW: 'h', ArrowDown: 'b', KeyS: 'b', Space: 's', ShiftLeft: 'p', ShiftRight: 'p', KeyE: 'p', KeyF: 't', KeyV: 'v' };
const relache = () => { for (const k in K) K[k] = 0; T0.x = T0.y = 0; T0.saut = T0.prise = T0.turbo = T0.arr = false; };
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; const k = CODE[e.code]; if (k && etat === 'jeu') { K[k] = 1; e.preventDefault(); } if (e.repeat) return; if (e.code === 'Enter' && e.target.tagName !== 'BUTTON' && (etat === 'titre' || etat === 'fin')) partir();
  if (e.code === 'Escape' || e.code === 'KeyP') { if (!$('grand').hidden) $('fermer').click(); else if (etat === 'jeu') aller('pause'); else if (etat === 'pause') G.reprendre(); } if (etat === 'jeu') { if (e.code === 'KeyR') secours(); if (e.code === 'KeyC') vueCam = (vueCam + 1) % 3; } if (e.code === 'KeyM' && etat !== 'charge') { G.regleSon(son.coupe ? 'tout' : 'muet'); menus.pareil(); } });
addEventListener('keyup', e => { const k = CODE[e.code]; if (k) K[k] = 0; }); addEventListener('blur', () => { for (const k in K) K[k] = 0; if (etat === 'jeu' && !window.ESSAI) aller('pause'); }); document.addEventListener('visibilitychange', () => { if (document.hidden && etat === 'jeu') aller('pause'); });
{ const j = $('manche'), b = $('bille'); let id = null, x0 = 0, y0 = 0; const fin = e => { if (e.pointerId !== id) return; id = null; T0.x = T0.y = 0; b.style.transform = ''; j.classList.remove('on'); }; j.addEventListener('pointerdown', e => { id = e.pointerId; j.setPointerCapture(id); x0 = e.clientX; y0 = e.clientY; j.classList.add('on'); const q = j.getBoundingClientRect(); j.style.setProperty('--x', x0 - q.left + 'px'); j.style.setProperty('--y', y0 - q.top + 'px'); j.style.setProperty('--c', SENS[opt.sens][0] * 2 + 'px'); }); j.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const c = SENS[opt.sens][0]; let x = (e.clientX - x0) / c, y = (e.clientY - y0) / c; const l = Math.max(1, Math.hypot(x, y)); b.style.transform = `translate(${x / l * c}px,${y / l * c}px)`; x = clamp(x, -1, 1); y = clamp(y, -1, 1); T0.x = courbe(x, .1); T0.y = Math.abs(y) > .5 && Math.abs(y) > Math.abs(x) * .75 ? -y : 0; }); j.addEventListener('pointerup', fin); j.addEventListener('pointercancel', fin);
  for (const [i, k] of [['bSaut', 'saut'], ['bPrise', 'prise'], ['bArr', 'arr']]) { const o = $(i); o.addEventListener('pointerdown', e => { T0[k] = true; o.setPointerCapture(e.pointerId); e.preventDefault(); }); for (const n of ['pointerup', 'pointercancel']) o.addEventListener(n, () => T0[k] = false); o.addEventListener('contextmenu', e => e.preventDefault()); }
  const t = $('bTurbo'); let t0 = 0; t.addEventListener('pointerdown', e => { e.preventDefault(); t.setPointerCapture(e.pointerId); t0 = performance.now(); T0.turbo = true; if (dep > 0) tAppui = dep; if (ph.en <= .1 && !ph.tb && !(dep > 0)) t.animate?.([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], 160); }); for (const n of ['pointerup', 'pointercancel']) t.addEventListener(n, () => { if (dep > 0 || performance.now() - t0 > 380) T0.turbo = false; }); t.addEventListener('contextmenu', e => e.preventDefault()); } // appui court : turbo jusqu'au bout de la jauge ; appui long : tant qu'on tient
let padP = 0; function entree() {
  const [, gain, vif] = SENS[opt.sens], g1 = ph.etat === 'air' ? 1 : gain, clav = (K.d ? 1 : 0) - (K.g ? 1 : 0), e = { mou: clav ? 6.5 : vif, st: clav + T0.x * g1, av: (K.h ? 1 : 0) - (K.b ? 1 : 0) + T0.y, saut: !!K.s || T0.saut, prise: !!K.p || T0.prise, turbo: !!K.t || T0.turbo, arr: !!K.v || T0.arr };
  const g = navigator.getGamepads?.()?.[0]; if (g?.connected) { const x = g.axes[0] || 0, y = g.axes[1] || 0, b = i => g.buttons[i]?.pressed; e.st += courbe(x, .15) * g1; if (Math.abs(y) > .5) e.av -= y; if (b(15)) e.st++; if (b(14)) e.st--; if (b(12) || b(7)) e.av++; if (b(13) || b(6)) e.av--; if (b(0)) e.saut = true; if (b(1) || b(5)) e.prise = true; if (b(2) || b(4)) e.turbo = true; if (b(3)) e.arr = true; if (b(9) && !padP) aller('pause'); padP = b(9); } e.st = clamp(e.st, -1, 1); e.av = clamp(e.av, -1, 1); return e; }

// ---------- ecrans et deroulement d'une descente ----------
let enCours = false, dep = 0, orRun = 0, suite = 0, tOr = 0, rangFin = 0, rangVu = 0, tRang = 0, pris = 0, tVeille = 0, arr = false, defi = null, avant = null, tAppui = 9, appui = false, ralenti = 0, gap = 99, contre = 0; const pos = { i: -1, s: 0, lat: 0, d: 0 };
function aller(n) {
  etat = n; for (const i of ['titre', 'pause', 'fin']) $(i).hidden = i !== n; if (n !== 'titre') $('grand').hidden = true; $('hud').hidden = n === 'titre' || n === 'fin'; $('hud').classList.toggle('fige', n !== 'jeu'); relache();
  if (n === 'titre') { ph.reset(); fete = pris = dep = ralenti = 0; const o = sur(opt.piste, 78); ph.place(o.x, o.z, o.yaw); ph.nl.set(0, 1, 0); ph.orient(); ph.ev.length = 0; tr.vide(); sil.vide(); course?.cacher(); av.cacher(); fant.montre(false); fant.x = null; bonus.group.visible = false; camInit(); if (avant) { const a = avant; avant = defi = null; opt.mode = a.mode; if (opt.amb !== a.amb) lumiere(a.amb, false); if (opt.piste !== a.piste) return piste(a.piste); } menus.titre(); }
  if (n === 'pause') { if (enCours) ecrire('encours', bilan()); menus.pause(prog.liste(enCours ? bilan() : null)); $('reprendre').focus(); } son.pause(n === 'pause');
}
// etat de la descente, pour les missions et les resultats
function bilan() { const S = ph.S, L = trace(opt.piste).fin, R = { piste: opt.piste, mode: opt.mode, fini: ph.fini, t: ph.t, dist: ph.dist, or: orRun, figs: ph.figs, portes: ph.nPortes, turbos: S.turbos, vmax: ph.vmax, prises: S.prises, air: ph.airMax, saltos: S.saltos, flips: S.flips, vrille: S.vrille, rails: S.rails, froles: S.froles, serie: S.serie, chutes: ph.chutes, nuit: opt.amb === 'nuit', part: ph.fini ? 1 : clamp(pos.s / L), rang: rangFin || 9, aspi: S.tAspi, defi: !!defi, med: 0 };
  R.med = opt.mode === 'chrono' ? (R.fini ? medChrono(L, R.t) : 0) : opt.mode === 'course' ? (R.fini ? Math.max(0, 4 - R.rang) : 0) : R.fini ? 3 : Math.floor(R.part * 3); return R; }
function abandonne() { if (!enCours) return null; enCours = false; const B = prog.range(bilan()); ecrire('encours', null); sauve.garde(); return B; }
function quitter() { const B = abandonne(); if (B?.niveau) { menus.monte = B.niveau; menus.tab = 'missions'; son.start(); } aller('titre'); if (B?.niveau) son.niveau(); }
async function relever(d) { avant = { piste: opt.piste, mode: opt.mode, amb: opt.amb }; opt.mode = d.mode; if (opt.amb !== d.amb) await lumiere(d.amb, false); const a = avant; avant = null; piste(d.piste); avant = a; defi = d; partir(); }
function preparer() { // remet tout a zero sur la ligne de depart
  const k = opt.piste; ph.reset(); ph.ev.length = 0; pos.i = -1; pos.s = pos.lat = pos.d = 0; orRun = suite = rangFin = rangVu = pris = fete = ralenti = contre = 0; gap = 99; arr = false; tr.vide(); sil.vide(); bonus.choisir(k, prog.D.cri[k]); bonus.group.visible = true; course?.cacher(); av.cacher(); fant.charge(null); fant.rec = null; mess.length = 0; tMess = 0; $('conseil').className = ''; $('place').textContent = $('place').className = vu.cl = ''; $('neige').style.opacity = 0; $('hud').dataset.mode = opt.mode;
}
function partir() {
  son.start(); const B = abandonne(), k = opt.piste, m = opt.mode; preparer(); relache(); if (m !== 'chrono') { const o = lisse(k, m === 'course' ? 2 : 4, m === 'course' ? .92 : 0); ph.place(o.x, o.z, o.yaw); } camInit(); aller('jeu'); document.activeElement?.blur?.(); iCons = lire('appris2', false) ? 99 : 0; tCons = 0;
  if (m === 'course') { if (!course) { course = new Course((x, z) => de.sol(x, z), Q.gros); om.add(course.sh); sc.add(course.group); } course.depart(k, prog.D.med[k].course); dep = 3.1; tAppui = 9; appui = true; annonce(PISTES[k].titre, TACT ? 'Touchez Turbo juste avant le départ' : 'Appuyez sur F juste avant le départ', 1.9); }
  else if (m === 'aval') { av.depart(k); dep = 2.3; annonce('Avalanche', 'Rejoignez le village avant elle', 2.1, 'rate'); son.souffle(240, 2.4, .9, 0, 90); vib([60, 60, 120]); }
  else { fant.charge(lire('fantome.' + k, null)); fant.prepare(k); fant.enregistre(); go(8.5); son.bip(1); annonce(PISTES[k].titre, fant.lu ? 'Votre fantôme est devant vous' : `${km(trace(k).fin)} jusqu’au village`, 2.4); } if (B?.niveau) message(`Niveau ${B.niveau.n}, ${B.niveau.nom}`, `${B.niveau.prime} flocons gagnés`, 'or');
}
function go(v) { dep = 0; enCours = true; ph.v.set(-Math.sin(ph.yaw) * v, 0, -Math.cos(ph.yaw) * v); tVeille = .5; if (opt.mode === 'course') course.partez(); if (opt.mode === 'aval') av.partez(); }
// compte a rebours ; appuyer juste avant le signal donne un depart canon
function depart(dt, e) { const a = dep, course3 = opt.mode === 'course', p = e.av > .3 || e.saut || e.turbo; dep -= dt; if (p && !appui) tAppui = dep; appui = p; if (course3) for (const n of [3, 2, 1]) if (a > n * .8 && dep <= n * .8) { rebours(n); son.bip(); }
  if (dep > 0) return; const canon = course3 && tAppui < .42; go(canon ? 13.5 : course3 ? 8 : 9); if (course3) { rebours('Go'); son.bip(1); if (canon) { annonce('Départ canon', '', 1.4, 'fort'); ph.charge(.2); vib(50); } } else { son.bip(1); rebours('Fuyez'); } T0.turbo = false; }
function rebours(t) { const o = $('rebours'); o.textContent = t; o.classList.remove('on'); void o.offsetWidth; o.classList.add('on'); }
// conseils de la premiere descente
const CONS = TACT ? [[2.5, 'Glissez le pouce gauche pour tourner'], [7.5, 'Suivez les flèches rouges sur la neige, elles mènent au village'], [13, 'Poussez vers le haut pour prendre de la vitesse'], [18.5, 'Touchez Turbo pour foncer. Flocons d’or et figures le rechargent'], [24.5, 'Maintenez Saut, puis relâchez au bord d’un tremplin'], [31, 'En l’air : gauche ou droite pour vriller, bas pour un salto'], [37, 'Tenez Prise en l’air, et relâchez avant de toucher']] : [[2.5, 'Flèches gauche et droite pour tourner'], [7.5, 'Suivez les flèches rouges sur la neige, elles mènent au village'], [13, 'Flèche haut pour prendre de la vitesse'], [18.5, 'Tenez F pour le turbo. Flocons d’or et figures le rechargent'], [24.5, 'Maintenez Espace, puis relâchez au bord d’un tremplin'], [31, 'En l’air : gauche ou droite pour vriller, bas pour un salto'], [37, 'Tenez Maj en l’air, et relâchez avant de toucher']];
let iCons = 99, tCons = 0; const mess = []; let tMess = 0;
function message(a, b, cl = '') { mess.push([a, b, cl]); }
function bandeau(dt) { // missions reussies et conseils, l'un apres l'autre
  const o = $('conseil'); if (tMess > 0) { tMess -= dt; if (tMess < .3) o.classList.remove('on'); return; } const c = CONS[iCons]; if (mess.length) { const [a, b, cl] = mess.shift(); o.replaceChildren(Object.assign(document.createElement('b'), { textContent: a }), document.createTextNode(b)); o.className = cl + ' on'; tMess = 3; } else if (c && ph.t > c[0] && enCours) { o.textContent = c[1]; o.className = 'on'; tMess = 4.4; if (++iCons === CONS.length) ecrire('appris2', true); } }
function secours() { const o = lisse(opt.piste, Math.min(pos.s, trace(opt.piste).fin - 30)); ph.secours(o); tr.vide(); sil.vide(); camInit(); }
// choix de la piste : le personnage se place aussitot au depart, le decor sert d'apercu
function piste(k) { opt.piste = k; de.choisir(k); const o = k === 'main' ? { ...DEP, yaw: 0 } : sur(k, 3); ph.dep = { x: o.x, z: o.z, yaw: o.yaw }; if (etat === 'titre') aller('titre'); }
function englouti() { pris = .001; ph.tombe('avalanche'); ph.ev.length = 0; choc = 1.4; son.englouti(); vib([200, 60, 300]); annonce('Rattrapé', '', 2.2, 'rate'); }
function terminer() {
  const k = opt.piste, R = bilan(), D = prog.D, av0 = D.temps[k]; let neuf = false; if (R.mode === 'chrono' && R.fini) { neuf = !av0 || R.t < av0; if (neuf) { D.temps[k] = R.t; if (fant.rec?.length) ecrire('fantome.' + k, fant.texte()); } }
  const prixMed = prog.medaille(k, R.mode, R.med), prixDefi = prog.jugeDefi(R, defi), B = prog.range(R); enCours = false; ecrire('encours', null); sauve.garde();
  menus.resultat({ k, R, med: R.med, neuf, avant: av0, prixMed, prixDefi, B, best: ph.best?.nom, portes: de.portes.length, classement: R.mode === 'course' && R.fini ? course.resultats(ph.t, pos.s) : null }); $('fin').classList.toggle('blanc', !R.fini); if (!R.fini) av.cacher(); aller('fin'); fete = R.fini ? Math.max(fete, 1) : 0; pris = 0; if (B.niveau) son.niveau(); else if (R.med) son.mission(); $('fin').scrollTop = 0; $('rejouer').focus({ preventScroll: true });
}
let tAnn = 0; function annonce(a, b = '', d = 1.7, cl = '') { const o = $('annonce'); $('aNom').textContent = a; $('aPts').textContent = b; o.className = cl; void o.offsetWidth; o.classList.add('on'); tAnn = d; }
let tNote = 0; function note(t) { const o = $('note'); o.textContent = t; o.classList.remove('on'); void o.offsetWidth; o.classList.add('on'); tNote = 1.1; }

// ---------- camera ----------
let vueCam = 0, cp = V(), cd = V(0, 0, -1), cl = V(), choc = 0, fete = 0, fovA = 60; const NOM = [[4.5, 1.9], [3.3, 1.55], [8.6, 3.6]];
function camInit() { const d = V(-Math.sin(ph.yaw), 0, -Math.cos(ph.yaw)); cd.copy(d); const [D, H] = NOM[vueCam]; cp.copy(ph.p).addScaledVector(d, -D); cp.y = Math.max(ph.p.y + H, de.sol(cp.x, cp.z) + 1.2); cl.copy(ph.p).setY(ph.p.y + 1); }
function camera(dt) {
  const p = ph.p, v = ph.v, sp = v.length(), por = cam.aspect < .8;
  if (etat === 'titre') { // le personnage fait face, le panorama derriere lui ; au vestiaire, on tourne autour de lui
    tour = vitrine ? tour + dt * .55 : damp(tour, Math.round(tour / 6.2832) * 6.2832, 3, dt); const t = U.uTime.value * .16, large = cam.aspect > 1.15, a = ph.yaw - .40 + Math.sin(t) * .10 + tour, R = (large ? 3.9 : 6.4) * (vitrine ? .86 : 1);
    const c = V(p.x - Math.sin(a) * -R, 0, p.z + Math.cos(a) * R); c.y = Math.max(de.sol(c.x, c.z) + .55, p.y + .95 + .07 * Math.sin(t * 1.3)); cam.position.copy(c); const L = V(p.x, p.y + 1.06, p.z), d = L.clone().sub(c), l = V(d.z, 0, -d.x).normalize(); L.addScaledVector(l, large ? clamp((cam.aspect - 1.1) * .9, 0, .55) : 0); if (!large) L.y -= vitrine ? 2.25 : 2.55; cam.up.copy(UP); cam.lookAt(L); cam.fov = large ? 48 : 62; cam.updateProjectionMatrix(); return; }
  const h = V(v.x, 0, v.z), hs = h.length(); if (hs > 1.5 && ph.etat !== 'chute') h.multiplyScalar(1 / hs); else if (ph.etat === 'chute') h.copy(cd); else h.set(-Math.sin(ph.yaw), 0, -Math.cos(ph.yaw));
  if (fete > 0) { const a = U.uTime.value * .25; h.set(Math.sin(a), 0, -Math.cos(a)); } cd.lerp(h, 1 - Math.exp(-(ph.etat === 'air' ? 2.2 : 3.6) * dt)).setY(0).normalize();
  const w = U.uTime.value; choc = damp(choc, 0, 6, dt);
  if (etat === 'jeu' && !fete && (arr || (opt.mode === 'aval' && dep > .55))) { // regard en arriere
    const e = por ? -.42 : 1.2, c = V(p.x + cd.x * 4.6 - cd.z * e, 0, p.z + cd.z * 4.6 + cd.x * e); c.y = Math.max(de.sol(c.x, c.z) + .8, p.y + 1.5); cam.position.copy(c); if (!CALME) { cam.position.x += Math.sin(w * 47) * choc * .16; cam.position.y += Math.sin(w * 53) * choc * .16; } cam.up.copy(UP); cam.lookAt(p.x - cd.x * 14, p.y + 3.4, p.z - cd.z * 14); cam.fov = por ? 74 : 60; cam.updateProjectionMatrix(); return; }
  const [D0, H0] = NOM[vueCam], air = ph.etat === 'air' ? clamp(ph.air * 1.4) : 0, D = (D0 + sp * .045 + air * 1.5 - ph.bo * .5) * (por ? 1.15 : 1), pente = clamp(-v.y / Math.max(hs, 5), -.3, .7) * (1 - air * .5), H = H0 + pente * D * .72 + air * .5; const t = V(p.x - cd.x * D, p.y + H, p.z - cd.z * D); cp.x = damp(cp.x, t.x, 14, dt); cp.z = damp(cp.z, t.z, 14, dt); cp.y = damp(cp.y, t.y, 9, dt); const s = Math.max(de.sol(cp.x, cp.z), de.sol(lerp(cp.x, p.x, .35), lerp(cp.z, p.z, .35)) - .5) + .95; if (cp.y < s) cp.y = s;
  const L = V(p.x + cd.x * 7, p.y + 1.15 - pente * 7 * .55 + air * .25, p.z + cd.z * 7); cl.x = damp(cl.x, L.x, 16, dt); cl.y = damp(cl.y, L.y, 10, dt); cl.z = damp(cl.z, L.z, 16, dt); if (cl.distanceToSquared(L) > 400) cl.copy(L); if (cp.distanceToSquared(t) > 900) cp.copy(t);
  cam.position.copy(cp); const tq = CALME ? 0 : choc * .16 + clamp((sp - 24) / 20) * .012 + ph.bo * .012; cam.position.x += Math.sin(w * 47) * tq; cam.position.y += Math.sin(w * 53 + 1) * tq; cam.up.copy(UP).addScaledVector(V(-cd.z, 0, cd.x), CALME ? 0 : ph.phi * .10); cam.lookAt(cl); fovA = damp(fovA, (por ? 72 : 57) + (CALME ? 0 : clamp(sp / 36) * 12 + ph.bo * 9), ph.bo > .4 ? 6 : 3, dt); cam.fov = fovA; cam.updateProjectionMatrix();
}

// ---------- personnage et neige ----------
let cote = 1, airB = 0, dTrace = 0, fumee = 0; const pv = V(0, .85, 0);
function personnage(dt) {
  const s = sk.s, sp = ph.v.length(), air = ph.etat === 'air', ch = ph.etat === 'chute'; airB = damp(airB, air || ch ? 1 : 0, 9, dt); if (Math.abs(ph.st) > .25) cote = Math.sign(ph.st);
  s.t = U.uTime.value; s.sp = sp; s.phi = ph.phi; s.st = air ? ph.st * .4 : ph.st; s.tuck = Math.max(ph.tuck, ph.bo * .8) * (air ? .5 : 1); s.br = ph.br; s.yaw = -cote * ph.br * 1.1; s.air = ch ? 1 : damp(s.air, air ? 1 : 0, air ? 5 : 10, dt); s.crash = ch ? 1 : 0; s.gt = ph.gt >= 0 ? ph.prises[ph.gt] : s.gt; s.g = s.gt ? ph.gr : 0; s.saut = air ? 0 : ph.ch; s.vue = etat === 'titre' ? .75 : ph.sw * .75; s.fete = damp(s.fete || 0, fete > 0 ? 1 : 0, 4, dt);
  const rot = air ? clamp((Math.abs(ph.wx) + Math.abs(ph.wy) * .4) / 7) : 0; s.c = damp(s.c, ch ? .7 + .25 * Math.sin(s.t * 9) : clamp((sk.type === 'ski' ? .24 : .32) + ph.ch * .55 + s.tuck * .32 + (dep > 0 ? .22 : 0) + Math.abs(ph.phi) * .22 + ph.br * .28 - ph.comp * 2.1 + rot * .5 + ph.gr * .35), 13, dt);
  sk.root.quaternion.copy(ph.q).multiply(new T.Quaternion().setFromAxisAngle(UP, (air || ch ? 0 : s.yaw + ph.sw) + (ph.railYaw || 0) + (etat === 'titre' ? 2.05 : 0))); const pi = pv.clone().multiplyScalar(airB); sk.root.position.copy(ph.p).add(pi).sub(pi.clone().applyQuaternion(sk.root.quaternion)); if (ph.etat === 'sol') sk.root.position.addScaledVector(ph.nl, .042 - .05 * (1 - (ph.da || 0))); sk.pose(dt || .016); sk.synchro();
}
const altSol = (x, z) => de.sol(x, z), sa = V(), sb = V(), sl = V();
function neigeFx(dt) {
  const sp = ph.v.length(), { p, v } = ph, R = () => Math.random() - .5;
  if (ph.etat === 'sol' && sp > .8) {
    const n = ph.nl, dir = v.clone().normalize(), lat = V().crossVectors(dir, n).normalize(), ski = sk.type === 'ski', cs = clamp(ph.skid * 2.2 + ph.br), prof = 1 - (ph.da || 0); dTrace += sp * dt; if (dTrace > .34) { dTrace = 0; for (const k of [0, 1]) { const sd = k ? 1 : -1; if (!ski && k) continue; const c = p.clone().addScaledVector(lat, ski ? sd * (.14 + .02 * cs) : 0); c.y = altSol(c.x, c.z); tr.pousse(k, c, n, lat, (ski ? .085 : .16) + cs * (ski ? .30 : .55) + prof * .05 + Math.abs(ph.phi) * .03, .55 + .35 * prof + .1 * cs, clamp(cs + prof * .3)); } }
    const f = (Math.abs(ph.phi) * .55 + ph.skid * 2.4 + ph.br * 1.5 + ph.bo * .5 + prof * .32 * clamp(sp / 14)) * clamp(sp / 11) * (1 - (ph.roc || 0)); fumee += f * dt * (PETIT ? 90 : 210); const ext = -Math.sign(ph.phi || 1); while (fumee > 1) { fumee--; const g = Math.random() < .28, e = clamp(ph.skid * 2 + ph.br + Math.abs(ph.phi) * .6), a = Math.random() * .8 - .5; const x = p.x + dir.x * a + lat.x * ext * (.12 + Math.random() * .2), z = p.z + dir.z * a + lat.z * ext * (.12 + Math.random() * .2); ge.emet(x, p.y + .05, z, v.x * (.35 + .25 * Math.random()) + lat.x * ext * e * (1.5 + Math.random() * 4.5) + R(), v.y * .3 + .8 + Math.random() * (1.2 + 5.2 * e), v.z * (.35 + .25 * Math.random()) + lat.z * ext * e * (1.5 + Math.random() * 4.5) + R(), g ? .02 + Math.random() * .05 : .2 + Math.random() * .38 + e * .16, g ? .5 + Math.random() * .5 : .55 + Math.random() * .85, g ? 1 : .55 + .35 * Math.random(), g); }
  }
  if (ph.etat === 'chute' && v.length() > 2 && ph.p.y - altSol(p.x, p.z) < .6) for (let i = 0; i < 4; i++) ge.emet(p.x + R(), p.y + .2, p.z + R(), v.x * .5 + R() * 4, 1 + Math.random() * 3, v.z * .5 + R() * 4, .3 + Math.random() * .4, .6 + Math.random() * .7, .4, Math.random() < .25);
  if (pris) for (let i = 0; i < 6; i++) ge.emet(p.x + R() * 5, p.y + Math.random() * 2, p.z + R() * 5, v.x * .4 + R() * 6, 1 + Math.random() * 4, v.z * .4 + R() * 6, .6 + Math.random() * .8, .8 + Math.random() * .6, .7, false);
  if (fete > 0 && fete < 1.9 && etat === 'jeu') { const C = CONF; for (let i = 0; i < (PETIT ? 2 : 4); i++) { const c = Math.random() < .5 ? -1 : 1, x = p.x + cd.x * 3.5 - cd.z * c * 5, z = p.z + cd.z * 3.5 + cd.x * c * 5; ecl.emet(x, altSol(x, z) + 1, z, cd.z * c * (1 + Math.random() * 4) + R() * 3 + v.x * .5, 6 + Math.random() * 6, -cd.x * c * (1 + Math.random() * 4) + R() * 3 + v.z * .5, .10 + Math.random() * .08, 2 + Math.random() * 1.4, C[Math.floor(Math.random() * C.length)], 0); } }
  sl.set(v.x, 0, v.z); if (sl.lengthSq() > 1) { sl.normalize(); sl.set(-sl.z, 0, sl.x); const e = sk.type === 'ski' ? .16 : .1; sa.copy(sk.root.position).addScaledVector(sl, -e); sb.copy(sk.root.position).addScaledVector(sl, e); sil.maj(dt, sa, sb, sl, etat === 'jeu' ? ph.bo : 0, altSol); } else sil.maj(dt, sa, sb, sl, 0, altSol);
  ge.maj(dt); ecl.maj(dt);
}
const CONF = ['#ef4b36', '#ffc531', '#58dcff', '#ffffff', '#35c46a', '#ff4fa3'].map(RVB), DORE = [RVB('#ffb52a'), RVB('#fff0b8')], BLEUTE = [RVB('#35c8ff'), RVB('#e6fbff')];
function eclat(n, f) { const { p, v } = ph; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, q = f * (.4 + Math.random()), g = Math.random() < .3; ge.emet(p.x + Math.cos(a) * .3, p.y + .08, p.z + Math.sin(a) * .3, v.x * .45 + Math.cos(a) * q * 1.6, .5 + Math.random() * q * .9, v.z * .45 + Math.sin(a) * q * 1.6, g ? .03 + Math.random() * .05 : .22 + Math.random() * .4, .5 + Math.random() * .9, g ? .9 : .42, g); } }
function etincelles(n, C, f) { const { p, v } = ph; for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, q = f * (.3 + Math.random()); ecl.emet(p.x, p.y + .8, p.z, v.x * .8 + Math.cos(a) * q, v.y * .8 + .6 + Math.random() * q * 1.3, v.z * .8 + Math.sin(a) * q, .05 + Math.random() * .07, .3 + Math.random() * .5, C[i % C.length], 1); } }

// ---------- evenements ----------
const pop = i => $(i).animate?.([{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 190, easing: 'ease-out' });
function prend(o, cristal) {
  if (cristal) { const neuf = prog.cristal(opt.piste, o.i); orRun += neuf ? 30 : 5; son.cristal(); vib(60); etincelles(PETIT ? 26 : 50, BLEUTE, 5); pop('nOr'); if (neuf) { sauve.garde(); annonce('Cristal trouvé', `${prog.D.cri[opt.piste].length} sur 3 sur cette piste, 30 flocons`, 2.4); } else note('5 flocons'); return; }
  suite = tOr > 0 ? suite + 1 : 0; tOr = 1.2; orRun++; ph.charge(.018); son.or(suite); etincelles(PETIT ? 4 : 8, DORE, 2.6); pop('nOr'); }
function evenements() { for (const e of ph.ev.splice(0)) {
  if (e.k === 'pose') { choc = Math.max(choc, clamp((e.i - 2) / 10)); if (e.air > .25) { eclat(Math.round(clamp(e.i / 9) * (PETIT ? 40 : 90)), 1.5 + clamp(e.i / 10) * 3.5); son.pose(e.i); if (e.i > 5) vib(18); } dTrace = 9; }
  else if (e.k === 'saut') son.souffle(2400, .25, .16); else if (e.k === 'figure') { const gros = e.val > 1100; annonce(e.nom, e.sous, 2, gros ? 'fort' : ''); const n = [e.note, e.serie > 1 && `Série de ${e.serie}`].filter(Boolean).join(', '); if (n) note(n); son.figure(e.val / 500 + (e.serie > 2 ? 1 : 0)); if (gros) { if (!CALME) ralenti = .22; etincelles(PETIT ? 16 : 36, DORE, 5); vib(35); } }
  else if (e.k === 'turbo') { son.turbo(); vib(25); choc = Math.max(choc, .3); } else if (e.k === 'plein') { son.plein(); $('bTurbo').animate?.([{ transform: 'scale(1.18)' }, { transform: 'none' }], 260); }
  else if (e.k === 'porte') { note(`Porte ${ph.nPortes} sur ${de.portes.length}`); son.porte(); } else if (e.k === 'frole') { note('Frôlé !'); son.souffle(1800, .3, .3, 0, 700, 'bandpass'); } else if (e.k === 'rail') { son.coup(620, 480, .3, .06, 'square'); vib(20); } else if (e.k === 'touche') { son.pose(5); choc = Math.max(choc, .45); vib(30); eclat(PETIT ? 10 : 24, 2); }
  else if (e.k === 'chute') { choc = 1; eclat(PETIT ? 50 : 120, 4.5); son.chute(); vib([80, 40, 80]); annonce('Chute', e.why, 1.6, 'rate'); } else if (e.k === 'perdu') { secours(); annonce('Retour sur la piste', '', 1.6); }
  else if (e.k === 'fin') { fete = .001; rangFin = opt.mode === 'course' ? course.rang(pos.s, ph.t) : 0; son.public(); son.figure(3); vib([40, 60, 40, 60, 120]); annonce(opt.mode === 'course' ? (rangFin === 1 ? 'Victoire' : `${rg(rangFin)} sur 6`) : opt.mode === 'aval' ? 'Avalanche semée' : 'Arrivée', opt.mode === 'chrono' ? chrono(ph.t) : '', 2.8, rangFin === 1 || opt.mode === 'aval' ? 'fort' : ''); } } }

// ---------- boucle ----------
let nOmb = 0, allege = false, dernier = 0, acc = 0, moy = 16, nIm = 0, imH = 0, essai = null, gele = 0, robot = null;
function simuler(dt) {
  const e = robot ? ph.auto(robot) : entree(); arr = !!e.arr; if (dep > 0) return depart(dt, e); acc += dt; while (acc > 1 / 120) { ph.pas(1 / 120, e); acc -= 1 / 120; } if (T0.turbo && !ph.tb) T0.turbo = false; projete(opt.piste, ph.p.x, ph.p.z, pos.i, pos);
  if (course?.actif) { const c = course.pas(dt, pos.s, ph); ph.aspi = ph.fini ? 0 : course.aspi || 0; if (c) ph.heurte(c); } else ph.aspi = 0; if (av.actif) { av.pas(dt, pos.s, ph.v.length()); gap = pos.s - av.s; if (gap < 0 && !ph.fini && !pris) englouti(); if (pris) ph.tc = Math.min(ph.tc, 1); }
  if (!ph.fini) fant.releve(dt, ph, sk); tOr -= dt; if (!pris) bonus.maj(dt, ph.p, AIMANT[prog.D.am.aimant], prend); evenements(); if (enCours && (tVeille -= dt) < 0) { tVeille = .3; for (const l of prog.veille(bilan())) { message('Mission réussie', l.txt, 'ok'); son.mission(); vib(40); } }
  if (fete > 0) { fete += dt; if (fete > 3.1 && etat === 'jeu') terminer(); } if (pris > 0 && etat === 'jeu') { pris += dt; if (pris > 1.9) terminer(); } if (ph.p.y < 1250 || Math.abs(ph.p.x) > 3600 || Math.abs(ph.p.z) > 3700) secours();
}
function image(dt, rendu = true) {
  if (ralenti > 0) { ralenti -= dt; dt *= .3; } U.uTime.value += dt; if (etat === 'jeu') simuler(dt); else if (etat === 'fin') { ph.pas(dt, { st: 0, av: 0 }); ph.ev.length = 0; if (fete) fete += dt; if (course?.actif) course.pas(dt, pos.s, ph); } const vif = etat !== 'pause', pres = av.actif ? 1 - clamp((gap - 6) / 85) : 0; if (vif) { personnage(dt); neigeFx(dt); if (pres && !CALME) choc = Math.max(choc, pres * pres * .5); camera(dt); }
  if (vif && etat !== 'titre') { course?.dessine(dt, cam.position); av.dessine(dt, cam.position); fant.maj(dt, ph.t, cam.position, opt.mode === 'chrono' && dep <= 0 && !!fant.lu); } chemin.maj(opt.piste, pos.s, pos.lat, LARGE[opt.piste], opt.guide && etat === 'jeu' && !ph.fini && !pris, dt);
  son.maj(ph.v.length(), ph.etat === 'sol', ph.skid, ph.phi, etat === 'jeu', etat === 'jeu' ? ph.bo : 0, etat === 'jeu' ? pres * pres : 0); hud(dt, pres); if (!rendu) return;
  cam.updateMatrixWorld(); U.uCam.value.copy(cam.position); ge.uH.value = r.domElement.height / (2 * Math.tan(cam.fov * Math.PI / 360)); neige.material.uniforms.uH.value = ecl.uH.value = ge.uH.value; te.update(cam); const f = V(); cam.getWorldDirection(f); f.setY(0).normalize(); fo.update(cam.position, f); de.anime(U.uTime.value);
  if (U.uNight.value) { U.uLampP.value.copy(sk.j.H).applyMatrix4(sk.root.matrixWorld); const d = V(ph.v.x, ph.v.y - 2.2, ph.v.z); if (ph.v.length() < 2) d.set(-Math.sin(ph.yaw) * 6, -1.8, -Math.cos(ph.yaw) * 6); d.normalize(); U.uLampD.value.lerp(d, 1 - Math.exp(-7 * (dt || 1))).normalize(); U.uLampP.value.addScaledVector(U.uLampD.value, .3); }
  om.render(r, ph.p, f, !!window.ESSAI || (nOmb++ & 1) === 0 || etat === 'pause'); const sp = ph.v.length(); post.rendre(sc, cam, CALME || etat !== 'jeu' ? 0 : clamp((sp - 14) / 24) * .45 + ph.bo * .35);
}
function boucle(t) { requestAnimationFrame(boucle); const b = t - dernier; dernier = t; const dt = clamp(b / 1000, 0, .05); if (etat === 'pause' && ++nIm % 6) return; image(dt);
  if (b < 200 && etat !== 'pause') { moy = lerp(moy, b, .06); if (++imH > 50) {
    if (essai) { if (moy <= essai.moy * .9) essai = null; else if (ech > Q.min) { ech = Q.min; taille(); } else { ech = essai.ech; taille(); gele = 3600; essai = null; } imH = 0; } // aucun gain : l'ecran est limite (30 images/s, economie d'energie), on rend la nettete
    else if (gele > 0) gele--;
    else if (moy > 21 && ech > Q.min) { essai = { ech, moy }; ech = Math.max(Q.min, ech * (moy > 32 ? .78 : .87)); taille(); imH = 0; }
    else if (moy > 26 && !allege) { allege = true; te.F = Math.min(te.F, 2.5); fo.near = Math.min(fo.near, 60); imH = 0; }
    else if (moy < 12.5 && ech < 1) { ech = Math.min(1, ech * 1.1); taille(); imH = -120; } } } }

// ---------- tableau de bord ----------
const vu = {}, txt = (i, v) => { if (vu[i] !== v) { vu[i] = v; $(i).textContent = v; } }, sty = (i, p, v) => { const c = i + p; if (vu[c] !== v) { vu[c] = v; $(i).style.setProperty(p, v); } }; let nCarte = 0, dtCarte = 0; const oG = {};
function hud(dt, pres) {
  if (tAnn > 0 && (tAnn -= dt) <= 0) $('annonce').classList.remove('on'); if (tNote > 0 && (tNote -= dt) <= 0) $('note').classList.remove('on'); if (etat !== 'jeu') return; bandeau(dt); const sp = ph.v.length(), k = opt.piste, L = trace(k).fin, v = Math.round(sp * 3.6), f = clamp(pos.s / L).toFixed(3);
  txt('vit', v); sty('jauge', 'transform', `scaleX(${clamp(v / 150).toFixed(2)})`); txt('dist', km(ph.dist)); txt('nOr', nb(orRun)); txt('temps', chrono(ph.t)); txt('alt', `Altitude ${nb(ph.p.y)} m`); sty('elan', 'transform', `scaleX(${ph.ch.toFixed(2)})`); sty('curseur', 'left', (f * 100).toFixed(1) + '%'); sty('rempli', 'transform', `scaleX(${f})`); const j = ph.en.toFixed(2); sty('bTurbo', '--j', j); sty('jTurbo', 'transform', `scaleX(${j})`); const pl = ph.en >= 1 || ph.tb; if (vu.pl !== pl) { vu.pl = pl; $('bTurbo').classList.toggle('plein', pl); }
  // place en course, ecart avec le fantome, avance sur l'avalanche
  if (opt.mode === 'course' && course?.actif) { const n = rangFin || (dep > 0 ? 6 : course.rang(pos.s, 0)); if (dep > 0) txt('place', ''); else if (n !== rangVu) { if ((tRang += dt) > .3 || !rangVu) { if (rangVu && n < rangVu) { son.note(84, .12, .07); note(n === 1 ? 'En tête' : `${rg(n)} place`.replace('1er', '1re')); } rangVu = n; tRang = 0; txt('place', `${rg(n)} sur 6`); pop('place'); $('place').className = n <= 3 ? 'bien' : ''; } } else tRang = 0; }
  else if (opt.mode === 'aval' && av.actif) { txt('place', dep > 0 ? '' : `Avalanche à ${Math.max(0, Math.round(gap))} m`); const c = gap < 28 ? 'mal' : ''; if (vu.cl !== c) $('place').className = vu.cl = c; sty('neige', 'opacity', pris ? clamp(.55 + pris * .5).toFixed(2) : (ss(.45, 1, pres) * .8).toFixed(2)); }
  else if (fant.lu && !ph.fini) { const e = ph.t > 2 ? fant.ecart(pos.s, ph.t) : null; if (e !== null) { txt('place', `${e > .05 ? '+' : e < -.05 ? '−' : ''}${Math.abs(e).toFixed(1).replace('.', ',')} s`); const c = e > .05 ? 'mal' : 'bien'; if (vu.cl !== c) $('place').className = vu.cl = c; } }
  // hors piste ou a contresens : une fleche ramene vers le trace
  const o = lisse(k, pos.s, 0, oG), face = -Math.sin(ph.yaw) * o.dx - Math.cos(ph.yaw) * o.dz; contre = ph.etat === 'sol' && face < -.3 && !ph.fini && dep <= 0 ? contre + dt : 0; const loin = pos.d > LARGE[k] + 14 && !ph.fini && !pris, on = loin || contre > .9; if (vu.cap !== on) { vu.cap = on; $('cap').classList.toggle('on', on); } if (on) { const q = lisse(k, pos.s + 30 + pos.d * .7, 0, oG), tx = q.x - ph.p.x, tz = q.z - ph.p.z, a = Math.atan2(-tx * cd.z + tz * cd.x, tx * cd.x + tz * cd.z); $('capF').style.transform = `rotate(${a.toFixed(2)}rad)`; txt('capT', loin ? `Piste à ${Math.round(pos.d)} m` : 'Demi-tour'); }
  dtCarte += dt; if (!PETIT || nCarte++ & 1) { carte.mini({ k, s: pos.s, x: ph.p.x, z: ph.p.z, cap: Math.atan2(-cd.x, -cd.z), sp, bonus, rivaux: course?.actif ? course.R.map(q => ({ x: q.p.x, z: q.p.z, col: q.col })) : null, fantome: fant.lu && Number.isFinite(fant.x) ? fant : null, front: av.actif ? av.s : -1e4 }, dtCarte); dtCarte = 0; }
}
document.body.classList.toggle('tact', TACT);

if (window.ESSAI) window.J = { ech(v) { ech = v; taille(); }, scene(nom, d, lat, v, pre, e, t) { const o = sur(nom, d, lat); preparer(); sk.s.fete = 0; dep = 0; aller('jeu'); robot = null; ph.place(o.x, o.z, o.yaw); ph.v.set(o.dx * v, 0, o.dz * v); projete(opt.piste, o.x, o.z, -1, pos); camInit(); if (pre) this.avance(pre, {}, true); return this.avance(t, e || {}); }, U, piste, trace, lisse, projete, PISTES, opt, pos, G, T0, K, son, get ph() { return ph; }, get sk() { return sk; }, get cam() { return cam; }, get de() { return de; }, get fo() { return fo; }, get prog() { return prog; }, get menus() { return menus; }, get course() { return course; }, get av() { return av; }, get fant() { return fant; }, get bonus() { return bonus; }, get carte() { return carte; }, get sil() { return sil; }, get ecl() { return ecl; }, get etat() { return etat; }, get dep() { return dep; }, get orRun() { return orRun; }, set enCours(v) { enCours = v; }, bilan, r: () => r, aller, partir, go, preparer, image, lumiere, materiel, terminer, relever, robot: n => robot = n, sur, vue: n => vueCam = n, avance(t, e, muet) { const n = Math.round(t * 60); for (let i = 0; i < n; i++) { if (e) { Object.assign(K, { g: 0, d: 0, h: 0, b: 0, s: 0, p: 0, t: 0, v: 0 }, e); } image(1 / 60, !muet && i === n - 1); } return muet ? 0 : r.domElement.toDataURL('image/png'); } };
const hot = window.claude?.hot; hot?.snapshot?.(() => (etat === 'jeu' || etat === 'pause') && opt.mode === 'chrono' && enCours ? { j: 1, x: ph.p.x, z: ph.p.z, yaw: ph.yaw, t: ph.t, d: ph.dist, o: orRun, p: opt.piste } : {});
const lancer = d => init(d).catch(e => { console.error(e); erreur(/webgl/i.test(e.message || '') || !r ? 'Ce jeu a besoin de WebGL 2. Activez l’accélération graphique du navigateur, ou essayez un autre appareil.' : 'Le massif n’a pas pu être chargé. Rechargez la page pour réessayer.'); }); if (hot?.ready) hot.ready(lancer); else lancer(hot?.data ?? {});
