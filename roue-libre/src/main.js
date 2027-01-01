// Le chef d'orchestre : écrans, commandes, boucle du jeu.
import { Moteur } from './rendu/moteur.js';
import { Monde3D } from './rendu/monde3d.js';
import { Vivants } from './rendu/vivants.js';
import { Velo } from './rendu/velo.js';
import { Camera } from './camera.js';
import { Partie, pilote } from './sim.js';
import { creerRoute } from './route.js';
import { MONDES, VELOS } from './mondes.js';
import { Son } from './son.js';
import { lire, ecrire } from './sauvegarde.js';

const $ = (i) => document.getElementById(i), S = lire(), son = new Son(); son.on = S.son; son.mus = S.musique;
const tactile = matchMedia('(pointer: coarse)').matches, calme = matchMedia('(prefers-reduced-motion: reduce)').matches; if (calme && !S.vus.calme) { S.doux = true; S.vus.calme = 1; }
const E = { mode: 'charge', monde: 0, w: null, p: null, v: null, demo: true, blanc: 1, charge: null };
const cmd = { dir: 0, saut: false, sonne: false, vrille: false, frein: false };
let M, velo, cam;

// ---------- Écrans ----------
const ecrans = ['accueil', 'liste', 'atelier', 'arret', 'arrivee'];
function montre(id) { for (const e of ecrans) $(e).hidden = e !== id; document.body.classList.toggle('menu', !!id); $('hud').hidden = E.mode !== 'jeu' || !!id; const f = id && $(id).querySelector('.fleche, .fermer'); if (f && !tactile) f.focus({ preventScroll: true }); }
const ETOILE = '<svg viewBox="0 0 24 24"><path d="m12 2.8 2.8 6 6.5.8-4.8 4.5 1.3 6.5L12 17.4l-5.8 3.2 1.3-6.5L2.7 9.6l6.5-.8z"/></svg>';
const etoiles = (n) => [0, 1, 2].map((i) => ETOILE.replace('<svg', `<svg class="${i < n ? 'ok' : ''}"`)).join('');
const nombre = (n) => Math.round(n).toLocaleString('fr-FR'), duree = (t) => `${Math.floor(t / 60)} min ${String(Math.floor(t % 60)).padStart(2, '0')} s`;

function accueil() { E.mode = 'accueil'; E.demo = true; $('rouler').querySelector('small').textContent = MONDES[E.monde].nom; montre('accueil'); }
function listeVilles() {
  $('liste').querySelector('.grille').innerHTML = MONDES.map((m, i) => { const r = S.records[m.id], ok = i < S.ouverts, c = m.ciel; return `<button class="ville" data-i="${i}" ${ok ? '' : 'disabled'} style="background:linear-gradient(${c.haut},${c.horizon} 62%,${m.terre.herbe[1]} 63%,${m.terre.herbe[0]})"><span class="panneau">${m.nom}</span><p>${ok ? (r ? 'Record : ' + nombre(r.score) : m.sous) : 'Termine la ville d’avant pour l’ouvrir'}</p>${ok ? `<span class="et">${etoiles(r ? r.et : 0)}</span>` : ''}</button>`; }).join(''); montre('liste');
}
function garage() {
  $('bourse').textContent = `Tu as ${nombre(S.grelots)} grelots.`;
  $('atelier').querySelector('.grille').innerHTML = VELOS.map((v) => { const a = S.velos.includes(v.id), p = S.velo === v.id; return `<button class="velo ${!a && S.grelots < v.prix ? 'cher' : ''}" data-id="${v.id}" aria-pressed="${p}"><span>${v.nom}</span><i><u style="background:${v.cadre}"></u><u style="background:${v.poignee}"></u><u style="background:${v.pneu}"></u></i><small>${p ? 'C’est le tien' : a ? 'Choisir' : nombre(v.prix) + ' grelots'}</small></button>`; }).join(''); montre('atelier');
}
function reglages() { for (const [i, k] of [['rSon', 'son'], ['rMus', 'musique'], ['rDoux', 'doux']]) $(i).setAttribute('aria-checked', String(!!S[k])); }
function pause() { if (E.mode !== 'jeu') return; E.mode = 'pause'; reglages(); montre('arret'); }

// ---------- Chargement d'un monde, par petites étapes ----------
function charge(i, apres, ecran = true) {
  E.charge = null; const m = MONDES[i]; if (ecran) { $('nomCharge').textContent = m.nom; $('nomCharge').style.setProperty('--n', m.nom.length); $('motCharge').textContent = m.sous; $('charge').classList.remove('part'); $('jauge').firstElementChild.style.transform = 'scaleX(0)'; }
  if (E.w) { E.w.detruire(); E.v.detruire(); E.w = E.v = null; } E.monde = i; M.fige = true;
  const q = S.qualite === null ? (tactile ? 1 : 2) : S.qualite, w = new Monde3D(M, m, q, creerRoute(m)), g = w.construire(), jeton = {}; E.charge = jeton;
  const pas = () => { if (E.charge !== jeton) { w.detruire(); return; } const r = g.next(); if (!r.done) { $('jauge').firstElementChild.style.transform = `scaleX(${r.value})`; E.avancement = r.value; setTimeout(pas, 0); return; } E.w = w; nouvellePartie(); E.charge = null; M.fige = false; M.echauffe = 0; son.ambiance(m); $('charge').classList.add('part'); apres?.(); };
  setTimeout(pas, ecran ? 60 : 0);
}
function nouvellePartie() { E.v?.detruire(); E.p = new Partie(E.w.route, MONDES[E.monde], E.monde / (MONDES.length - 1)); E.v = new Vivants(M.scene, MONDES[E.monde], E.w.route, E.p, E.w.matiere, 1); cam.pret = false; cam.base = null; cam.y = NaN; E.sec = null; E.blanc = 1; cmd.dir = 0; cmd.saut = cmd.sonne = cmd.vrille = cmd.frein = false; toucheX = 0; }
function rouler() { son.demarre(); E.demo = false; if (E.p.t > 0.2) nouvellePartie(); E.mode = 'jeu'; S.dernier = E.monde; ecrire(S); montre(null); $('annonces').innerHTML = ''; maj(true); }
const vers = (i) => (i === E.monde && E.w ? (rouler()) : charge(i, rouler));

// ---------- Fin d'une ville ----------
function arrivee() {
  const p = E.p, m = MONDES[E.monde], part = p.grelots / p.o.grelots.length, et = 1 + (part >= 0.6 ? 1 : 0) + (p.chutes <= 1 ? 1 : 0), r = S.records[m.id] || { score: 0, et: 0 }, neuf = p.score > r.score && r.score > 0;
  S.records[m.id] = { score: Math.max(r.score, p.score), et: Math.max(r.et, et) }; S.grelots += p.grelots; const avant = S.ouverts; S.ouverts = Math.max(S.ouverts, Math.min(MONDES.length, E.monde + 2)); ecrire(S); E.mode = 'fin'; son.joue('fini');
  $('nomFin').textContent = m.nom; $('nomFin').style.setProperty('--n', m.nom.length); $('etoiles').innerHTML = etoiles(0); [...$('etoiles').children].forEach((s, i) => { if (i < et) setTimeout(() => { s.classList.add('ok'); son.joue('etoile', { n: i }); }, 700 + i * 380); });
  $('bilan').innerHTML = [[neuf ? 'Nouveau record !' : 'Points', nombre(p.score), 'gros'], ['Grelots', `${p.grelots} sur ${p.o.grelots.length}`], ['Vélos doublés', `${p.doubles} sur ${p.o.rivaux.length}`], ['Figures réussies', p.figures], ['Chutes', p.chutes], ['Temps', duree(p.t)]].map(([a, b, c]) => `<dt class="${c || ''}">${a}</dt><dd class="${c || ''}">${b}</dd>`).join('');
  const der = E.monde === MONDES.length - 1, suiv = der ? 0 : E.monde + 1, b = $('suite'); b.innerHTML = `<span>${der ? 'Refaire le tour du monde' : 'Ville suivante'}<small>${MONDES[suiv].nom}${!der && S.ouverts > avant ? ', nouvelle étape !' : ''}</small></span>`; b.dataset.i = suiv; montre('arrivee');
}

// ---------- Affichage pendant la course ----------
const cache = {}; const ecrit = (k, v, f) => { if (cache[k] !== v) { cache[k] = v; f(v); } };
function maj(force) {
  const p = E.p; if (!p) return; if (force) for (const k in cache) delete cache[k];
  ecrit('g', p.grelots, (n) => { $('compte').lastElementChild.textContent = n; if (n) { $('compte').classList.remove('pop'); void $('compte').offsetWidth; $('compte').classList.add('pop'); } });
  ecrit('t', Math.round((p.s / E.w.route.longueur) * 300) / 300, (n) => { $('trajet').firstElementChild.style.transform = `scaleX(${n})`; }); ecrit('x', p.mult, (n) => { $('elan').firstElementChild.textContent = '×' + n; }); ecrit('e', Math.round(p.elan * 50) / 50, (n) => { $('elan').querySelector('u').style.transform = `scaleX(${n})`; });
}
const TITRES = { crete: null, porte: ['Le passage', 'Sous la grande tour'], rue: ['La grande rue', 'Attention aux passants'], facade: ['La façade', 'La rue monte tout droit !'], plongeon: ['Le plongeon', 'Tout droit vers le sol !'], plafond: ['La ville à l’envers', 'Lève la tête : le sol est là-haut'] };
let tLeg; function legende(a, b) { $('legende').firstElementChild.textContent = a; $('legende').lastElementChild.textContent = b; $('legende').classList.add('la'); clearTimeout(tLeg); tLeg = setTimeout(() => $('legende').classList.remove('la'), 3600); }
function annonce(t, s) { const e = document.createElement('p'); e.textContent = t; if (s) { const q = document.createElement('small'); q.textContent = s; e.append(q); } $('annonces').replaceChildren(e); setTimeout(() => e.remove(), 1300); }
let tAide; function aide(cle, t) { if (S.vus[cle]) return; S.vus[cle] = 1; ecrire(S); $('aide').textContent = t; $('aide').classList.add('la'); clearTimeout(tAide); tAide = setTimeout(() => $('aide').classList.remove('la'), 4200); }
const CRIS = { mouton: 'Bêêê !', chevre: 'Mêêê !', vache: 'Meuh !', ane: 'Hi-han !', chameau: 'Blurp !', cerf: 'Oups, le cerf !', renne: 'Oups, le renne !', lapin: 'Oups, le lapin !', ecureuil: 'Oups, l’écureuil !', robot: 'Bip bip !', grue: 'Krou krou !' }, SUR = { caillou: 'Un caillou !', tronc: 'Un tronc !', caisse: 'Les oranges !', tonneau: 'Un tonneau !', etal: 'Le marché !', barriere: 'La barrière !', cheminee: 'Une cheminée !' };
function evenements() {
  const p = E.p; for (const e of p.evts) {
    if (E.mode !== 'jeu') continue; son.joue(e.t, e); if (navigator.vibrate && S.son) { if (e.t === 'chute') navigator.vibrate(120); else if (e.t === 'pose' && e.choc > 6) navigator.vibrate(18); }
    if (e.t === 'figure') annonce(e.serie > 1 ? `${e.nom} ×${e.serie}` : e.nom, `+${nombre(e.pts)}`); else if (e.t === 'double') annonce(`${e.nom} est doublé !`); else if (e.t === 'chute') annonce(SUR[e.sur] || 'Aïe !'); else if (e.t === 'bete') annonce(CRIS[e.type] || 'Oups !'); else if (e.t === 'passant') annonce('Oh là là !'); else if (e.t === 'frole') annonce(e.dessus ? 'Par-dessus !' : 'Frôlé !'); else if (e.t === 'pose' && e.rate) annonce('Réception ratée'); else if (e.t === 'mult' && e.n > 1) $('elan').animate?.([{ transform: 'scale(1.4)' }, { transform: 'none' }], 250); else if (e.t === 'fini') E.sort = 0.001;
  } p.evts.length = 0;
}
function conseils() {
  const p = E.p, o = p.o, dev = (l, a, b) => l.some((q) => q.s - p.s > a && q.s - p.s < b && !q.decor); if (p.t > 0.8) aide('tourne', tactile ? 'Glisse ton doigt à gauche ou à droite pour tourner' : 'Tourne avec les flèches gauche et droite');
  if (p.t > 5.4) { if (dev(o.betes, 14, 34) || dev(o.passants, 14, 34)) aide('sonne', tactile ? 'Appuie sur Sonner : tout le monde s’écarte !' : 'Touche B : la sonnette fait s’écarter tout le monde !'); else if (dev(o.obstacles, 14, 30)) aide('saute', tactile ? 'Évite les obstacles, ou appuie sur Sauter' : 'Évite les obstacles, ou saute avec Espace'); else if (p.air && p.vh > 3) aide('figure', tactile ? 'En l’air, appuie encore : salto ! La sonnette fait tourner le guidon.' : 'En l’air, Espace encore : salto ! B fait tourner le guidon, V fait une vrille.'); }
}

// ---------- Boucle ----------
let avant = 0, temps = 0;
function image(t) {
  requestAnimationFrame(image); const dt = Math.min(0.05, (t - avant) / 1000 || 0), brut = (t - avant) / 1000; avant = t; if (document.hidden) return; const p = E.p; if (!E.w || !p || !E.v) return;
  const roule = E.mode === 'jeu' || E.demo; temps += dt; E.blanc = Math.max(0, E.blanc - dt * 1.4);
  if (roule && E.mode !== 'pause' && E.mode !== 'fin') {
    if (E.demo) { pilote(p, cmd, 0.75); cmd.saut = cmd.saut && !p.air; cmd.sonne = false; } else { commandes(dt); conseils(); } p.pas(dt, cmd); const sec = E.w.route.section(p.s), ville = sec.type !== 'crete'; p.ville = ville; evenements(); if (E.mode === 'jeu') { maj(); if (E.sec !== sec) { E.sec = sec; if (sec.type === 'crete') legende(MONDES[E.monde].nom, MONDES[E.monde].sous); else if (TITRES[sec.type] && !(sec.type === 'porte' && !sec.entree)) legende(...TITRES[sec.type]); } } son.energie = p.elan;
    if (E.demo && p.fini) nouvellePartie();
  }
  if (E.sort) { E.sort += dt; E.blanc = Math.min(1, E.sort * 1.7); if (E.sort > 0.75) { E.sort = 0; arrivee(); } } if (E.mode === 'fin') E.blanc = Math.max(0.12, E.blanc);
  son.roule(E.p, E.p.ville, E.mode === 'jeu'); cam.doux = S.doux; const dv = E.mode === 'pause' || E.mode === 'fin' ? 0 : dt; cam.avance(dv, E.p, E.w.route); velo.avance(dv, temps, E.p, M.w < M.h); E.v.avance(temps, true); E.w.avance(E.p.s, temps); M.mFin.uniforms.uBlanc.value = E.blanc * E.blanc; M.flouOk = !S.doux; M.dessine(E.charge ? 0 : brut, E.mode === 'jeu' || E.demo ? E.p.v / 24 : 0.2, temps);
  // Appareil modeste : au prochain monde, on construit un décor plus léger.
  M.echauffe = (M.echauffe || 0) + dt; if (M.echauffe > 14 && M.echelle <= 0.55 && S.qualite !== 0) { S.qualite = Math.max(0, (S.qualite === null ? (tactile ? 1 : 2) : S.qualite) - 1); ecrire(S); M.echauffe = -999; }
}

// ---------- Commandes ----------
const touches = new Set(); let doigt = null, toucheX = 0;
function commandes(dt) { const k = (touches.has('d') ? 1 : 0) - (touches.has('g') ? 1 : 0); let but = k || toucheX; if (S.vus && manette()) but = manette(); cmd.dir += (but - cmd.dir) * Math.min(1, dt * (k ? 9 : 16)); cmd.frein = touches.has('b') || freinP; }
let freinP = false, bouton = {}; function manette() { const g = navigator.getGamepads?.()[0]; if (!g) return 0; const n = (i, f) => { const a = g.buttons[i]?.pressed; if (a && !bouton[i]) f(); bouton[i] = a; }; n(0, () => { cmd.saut = true; }); n(1, () => { cmd.sonne = true; }); n(2, () => { cmd.vrille = true; }); freinP = !!g.buttons[6]?.pressed; const x = g.axes[0] || 0; return Math.abs(x) > 0.12 ? x : 0; }
const TOUCHES = { ArrowLeft: 'g', KeyA: 'g', KeyQ: 'g', ArrowRight: 'd', KeyD: 'd', ArrowDown: 'b', KeyS: 'b' };
addEventListener('keydown', (e) => { if (E.mode === 'jeu') { if (TOUCHES[e.code]) { touches.add(TOUCHES[e.code]); e.preventDefault(); } else if (!e.repeat) { if (e.code === 'Space' || e.code === 'ArrowUp') { cmd.saut = true; e.preventDefault(); } else if (e.code === 'KeyB' || e.code === 'Enter') { cmd.sonne = true; e.preventDefault(); } else if (e.code === 'KeyV') cmd.vrille = true; else if (e.code === 'Escape' || e.code === 'KeyP') pause(); } } else if (e.code === 'Escape') { if (E.mode === 'pause') reprend(); else if (!$('liste').hidden || !$('atelier').hidden) accueil(); } });
addEventListener('keyup', (e) => touches.delete(TOUCHES[e.code])); addEventListener('blur', () => { touches.clear(); });
const vue = $('vue');
vue.addEventListener('pointerdown', (e) => { if (E.mode !== 'jeu') return; e.preventDefault(); if (doigt) return; doigt = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t: performance.now(), x: e.clientX, y: e.clientY }; try { vue.setPointerCapture(e.pointerId); } catch { /* rien */ } });
vue.addEventListener('pointermove', (e) => { const d = doigt; if (!d || d.id !== e.pointerId) return; const r = Math.min(74, innerWidth * 0.17), n = performance.now(); let q = e.clientX - d.x0; if (Math.abs(q) > r) { d.x0 = e.clientX - Math.sign(q) * r; q = Math.sign(q) * r; } toucheX = Math.abs(q) < 3 ? 0 : q / r; if (n - d.t > 200) { d.t = n; d.y = e.clientY; d.x = e.clientX; } if (e.clientY - d.y < -46 && Math.abs(e.clientX - d.x) < 60) { cmd.saut = true; d.y = e.clientY - 9999; d.t = n + 260; } });
const leve = (e) => { if (doigt && doigt.id === e.pointerId) { doigt = null; toucheX = 0; } }; vue.addEventListener('pointerup', leve); vue.addEventListener('pointercancel', leve);
for (const [i, k] of [['bSonne', 'sonne'], ['bSaut', 'saut']]) { const b = $(i); b.addEventListener('pointerdown', (e) => { e.preventDefault(); cmd[k] = true; b.classList.add('appui'); }); for (const f of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(f, () => b.classList.remove('appui')); }
addEventListener('contextmenu', (e) => e.preventDefault()); document.addEventListener('gesturestart', (e) => e.preventDefault()); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); son.c?.suspend(); } else if (son.c) son.c.resume(); });
const reprend = () => { E.mode = 'jeu'; montre(null); son.demarre(); };
const clic = (i, f) => $(i).addEventListener('click', () => { son.demarre(); son.joue('clic'); f(); });
clic('rouler', () => vers(E.monde)); clic('villes', listeVilles); clic('garage', garage); clic('pause', pause); clic('reprendre', reprend); clic('refaire', rouler); clic('quitter', () => { nouvellePartie(); accueil(); }); clic('encore', rouler); clic('retour', () => { nouvellePartie(); accueil(); }); clic('suite', () => vers(+$('suite').dataset.i));
for (const f of document.querySelectorAll('.fermer')) f.addEventListener('click', () => { son.joue('clic'); accueil(); });
$('liste').addEventListener('click', (e) => { const b = e.target.closest('.ville'); if (b && !b.disabled) { son.demarre(); vers(+b.dataset.i); } });
$('atelier').addEventListener('click', (e) => { const b = e.target.closest('.velo'); if (!b) return; son.demarre(); const v = VELOS.find((q) => q.id === b.dataset.id); if (!S.velos.includes(v.id)) { if (S.grelots < v.prix) { $('bourse').textContent = `Il te manque ${nombre(v.prix - S.grelots)} grelots pour ${v.nom}.`; return; } S.grelots -= v.prix; S.velos.push(v.id); son.joue('double'); } else son.joue('sonnette'); S.velo = v.id; ecrire(S); velo.habille(v); garage(); });
for (const [i, k] of [['rSon', 'son'], ['rMus', 'musique'], ['rDoux', 'doux']]) clic(i, () => { S[k] = !S[k]; ecrire(S); son.regle(S.son, S.musique); reglages(); });

// ---------- Démarrage ----------
function taille() { M?.taille(innerWidth, innerHeight); if (cam) cam.fov = 0; } addEventListener('resize', taille);
try {
  const q = S.qualite === null ? (tactile ? 1 : 2) : S.qualite; M = new Moteur(vue, q); velo = new Velo(M.sceneVelo, VELOS.find((v) => v.id === S.velo) || VELOS[0]); cam = new Camera(M); taille();
  vue.addEventListener('webglcontextlost', (e) => { e.preventDefault(); $('motCharge').textContent = 'La carte graphique a fait une pause. Recharge la page pour repartir.'; $('charge').classList.remove('part'); });
  const force = new URLSearchParams(location.search).get('ville'), i = force !== null ? Math.max(0, MONDES.findIndex((m) => m.id === force)) : Math.min(S.dernier || 0, S.ouverts - 1, MONDES.length - 1);
  document.fonts?.load('700 40px "Overpass Variable"').then(() => velo.ecran.redessine()).catch(() => {});
  charge(i, () => { accueil(); requestAnimationFrame((t) => { avant = t; image(t); }); });
} catch (e) { console.error(e); $('motCharge').textContent = 'Ce navigateur n’arrive pas à afficher la 3D. Essaie avec Safari, Chrome ou Firefox à jour.'; }
if (new URLSearchParams(location.search).has('essai')) window.jeu = { E, S, son, get M() { return M; }, cam, velo, cmd, touches };
