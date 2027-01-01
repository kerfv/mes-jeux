// Menus : accueil a onglets, missions, vestiaire, pause et resultats. Le jeu fournit ses reglages et ses actions par l'objet G.
import { altitude } from './noyau.js';
import { PISTES, trace } from './decors.js';
import { TENUES } from './skieur.js';
import { SILLAGES } from './effets.js';
import { AMB } from './rendu.js';
import { MODES, ATELIER, MOYENNES, rang } from './progres.js';

const $ = i => document.getElementById(i), NS = 'http://www.w3.org/2000/svg', METAL = ['rien', 'bronze', 'argent', 'or'];
export const nb = n => Math.round(n).toLocaleString('fr-FR'), rg = n => n === 1 ? '1er' : `${n}e`;
export const chrono = t => { t = Math.round(t * 10) / 10; return `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0').replace('.', ',')}`; };
const ms = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`; // seuil d'une medaille
export const km = m => { const g = m < 1e5 ? 2 : 0; return m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toLocaleString('fr-FR', { minimumFractionDigits: g, maximumFractionDigits: g })} km`; };
const sec = s => s.toFixed(1).replace('.', ',') + ' s';
const el = (t, c, txt, ...enf) => { const e = document.createElement(t); if (c) e.className = c; if (txt !== undefined && txt !== null) e.textContent = txt; e.append(...enf.filter(Boolean)); return e; };
const ico = (n, c) => { const s = document.createElementNS(NS, 'svg'), u = document.createElementNS(NS, 'use'); u.setAttribute('href', '#i-' + n); s.setAttribute('aria-hidden', 'true'); if (c) s.setAttribute('class', c); s.append(u); return s; };
const prix = n => el('span', 'prix', null, ico('flocon'), el('b', '', nb(n)));
const bouton = (c, txt, f) => { const b = el('button', c, txt); b.type = 'button'; b.onclick = f; return b; };

export class Menus {
  constructor(G) {
    this.G = G; const o = G.opt; this.tab = 'piste'; this.sous = 'ten'; this.vu = null;
    for (const n of ['piste', 'missions', 'vestiaire', 'reglages']) $('o-' + n).onclick = () => this.onglet(n);
    // choix de la piste, avec les medailles deja gagnees
    this.groupe('cPis', Object.entries(PISTES).map(([k, p]) => [k, p.nom]), () => o.piste, k => { G.piste(k); this.frais(); }); Object.values(PISTES).forEach((p, i) => { const b = $('cPis-' + i); b.style.setProperty('--c', p.col); b.append(el('span', 'meds', null, el('i'), el('i'), el('i'))); });
    this.groupe('cMode', Object.entries(MODES), () => o.mode, k => { G.mode(k); this.frais(); });
    this.groupe('cMat', [['ski', 'Skis'], ['snow', 'Snowboard']], () => o.mat, G.materiel); this.groupe('cAmb', Object.entries(AMB).map(([k, a]) => [k, a.nom]), () => o.amb, k => G.lumiere(k));
    this.groupe('cGui', [[true, 'Tracé sur la neige'], [false, 'Carte seule']], () => o.guide, k => G.regle('guide', k)); this.groupe('cVib', [[true, 'Oui'], [false, 'Non']], () => o.vib, k => G.regle('vib', k));
    for (const i of ['cSens', 'cSens2']) this.groupe(i, [['douce', 'Douce'], ['normale', 'Normale'], ['vive', 'Vive']], () => o.sens, k => { G.regle('sens', k); this.pareil(); }); for (const i of ['cSon', 'cSon2']) this.groupe(i, [['tout', 'Tout'], ['effets', 'Sans musique'], ['muet', 'Coupé']], G.son, k => { G.regleSon(k); this.pareil(); });
    $('go').onclick = () => G.partir(); $('rejouer').onclick = () => G.partir(); $('recommencer').onclick = () => G.partir(); $('reprendre').onclick = () => G.reprendre(); $('menu').onclick = () => G.quitter(); $('menu2').onclick = () => G.aller('titre'); $('bPause').onclick = () => G.aller('pause'); $('carte').onclick = () => G.aller('pause'); $('tNiv').onclick = () => this.onglet('missions');
    $('plan').onclick = () => { $('grand').hidden = false; this.plans(); $('fermer').focus(); }; $('fermer').onclick = () => { $('grand').hidden = true; $('go').focus(); }; $('planG').onclick = e => { const q = $('planG').getBoundingClientRect(), k = G.carte().toucher($('planG'), e.clientX - q.left, e.clientY - q.top, o.piste); if (k) { G.piste(k); this.frais(); } };
    $('plein').onclick = () => { try { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())?.catch?.(() => {}); } catch {} }; if (!document.documentElement.requestFullscreen) $('plein').hidden = true; if (!navigator.vibrate) document.querySelector('.vibre').hidden = true;
    // fleches du clavier dans les groupes de choix
    addEventListener('keydown', e => { const g = e.target.closest?.('[role=radiogroup],[role=tablist]'); if (!g || !/^Arrow/.test(e.key)) return; const L = [...g.querySelectorAll('button')], i = L.indexOf(e.target); if (i < 0) return; e.preventDefault(); const b = L[(i + (/Right|Down/.test(e.key) ? 1 : -1) + L.length) % L.length]; b.focus(); b.click(); });
    addEventListener('resize', () => { this.plans(); this.reste(); }); document.querySelectorAll('#titre .page').forEach(p => p.addEventListener('scroll', () => this.reste(), { passive: true }));
  }
  groupe(id, L, val, f) { const o = $(id); L.forEach(([k, t], i) => { const b = el('button', '', null, el('span', '', t)); b.type = 'button'; b.id = `${id}-${i}`; b.setAttribute('role', 'radio'); const m = () => { const v = k === val(); b.setAttribute('aria-checked', String(v)); b.tabIndex = v ? 0 : -1; }; m(); o.addEventListener('maj', m); b.onclick = async () => { this.G.clic(); await f(k); o.dispatchEvent(new Event('maj')); }; o.append(b); }); }
  pareil() { for (const i of ['cPis', 'cMode', 'cAmb', 'cSens', 'cSens2', 'cSon', 'cSon2']) $(i).dispatchEvent(new Event('maj')); }

  // ---------- accueil ----------
  onglet(n) { this.tab = n; for (const k of ['piste', 'missions', 'vestiaire', 'reglages']) { const v = k === n; $('p-' + k).hidden = !v; $('o-' + k).setAttribute('aria-selected', String(v)); $('o-' + k).tabIndex = v ? 0 : -1; } if (n !== 'vestiaire' && this.vu) { this.vu = null; this.G.apercu(); } $('titre').dataset.onglet = n; $('titre').scrollTop = 0; if (n === 'missions') this.missions(); if (n === 'vestiaire') this.vestiaire(); this.G.vitrine(n === 'vestiaire'); this.plans(); $('p-' + n).scrollTop = 0; this.reste(); }
  reste() { const p = $('p-' + this.tab); p.classList.toggle('encore', p.scrollHeight - p.clientHeight - p.scrollTop > 6); } // il y a une suite plus bas
  titre() { this.frais(); this.onglet(this.tab); }
  frais() {
    const { G } = this, P = G.prog(), D = P.D, k = G.opt.piste, I = PISTES[k], T = trace(k), m = G.opt.mode; this.pareil(); $('tNiv').textContent = `Niveau ${D.niv}, ${rang(D.niv)}`; $('tOr').textContent = nb(P.solde());
    Object.keys(PISTES).forEach((p, i) => { const M = Object.keys(MODES).map(q => D.med[p][q]); $('cPis-' + i).querySelectorAll('.meds i').forEach((e, j) => e.className = METAL[M[j]]); $('cPis-' + i).setAttribute('aria-label', `${PISTES[p].nom}, ${PISTES[p].niv === 'Freestyle' ? 'zone freestyle' : 'piste ' + PISTES[p].niv.toLowerCase()}, ${M.filter(Boolean).length} médailles sur 3`); });
    $('pNiv').textContent = I.niv === 'Freestyle' ? 'Zone freestyle' : 'Piste ' + I.niv.toLowerCase(); $('pNiv').style.setProperty('--c', I.col); $('pInfo').textContent = `${km(T.fin)}, départ à ${nb(altitude(T[0][0], T[0][1]))}\u00a0m`; $('pTxt').textContent = I.txt; $('mTxt').textContent = this.mode(m, k); const nv = P.liste(null).filter(l => l.ok).length; $('o-missions').dataset.n = `${nv}/3`; if (this.tab === 'missions') this.missions(); this.plans();
  }
  mode(m, k) { const D = this.G.prog().D, T = trace(k).fin, t = D.temps[k], v = D.med[k][m]; if (m === 'chrono') { if (!t) return 'Votre première descente deviendra le fantôme à battre.'; return `Votre meilleur temps : ${chrono(t)}. ${v < 3 ? `${['Bronze', 'Argent', 'Or'][v]} sous ${ms(T / MOYENNES[v + 1])}.` : 'Reste votre fantôme à battre.'}`; }
    if (m === 'course') return ['Cinq adversaires, départ groupé, trois places sur le podium.', 'Vous avez le bronze. Les adversaires skient un peu plus vite.', 'Vous avez l’argent. Les adversaires skient plus vite.', 'Vous avez l’or. Les adversaires skient à fond.'][v]; return ['Elle part juste derrière vous. Tenez jusqu’au village.', 'Vous avez le bronze. Il faut tenir plus loin.', 'Vous avez l’argent. Le village n’est plus très loin.', 'Vous l’avez semée. Elle vous attend toujours.'][v]; }
  plans() { const G = this.G, C = G.carte?.(); if (!C) return; const k = G.opt.piste, cr = G.cristaux(k); if (!$('titre').hidden) { C.plan($('plan'), { k, cristaux: cr, noms: $('plan').clientWidth > 180 ? 16 : 0 }); if (!$('grand').hidden) { C.plan($('planG'), { k, cristaux: cr, noms: 20 }); $('gNom').textContent = `${PISTES[k].titre}, ${km(trace(k).fin)}`; } } if (!$('pause').hidden) C.plan($('planP'), { k, cristaux: cr, joueur: G.joueur(), noms: 16 }); }

  // ---------- missions, defi du jour, medailles ----------
  lignes(L, o) { o.replaceChildren(...L.map(l => { const li = el('li', (l.ok ? 'ok' : '') + (l.neuve ? ' neuve' : ''), null, el('i', 'case', null, l.ok && ico('coche')), el('span', '', l.txt)); if (l.jauge && !l.ok) { const g = el('i', 'jauge', null, el('i')); g.firstChild.style.width = Math.min(100, l.v / l.n * 100) + '%'; li.append(el('em', '', l.f(l.v)), g); } return li; })); return o; }
  missions() {
    const { G } = this, P = G.prog(), D = P.D, p = $('p-missions'), d = P.defi(), G0 = Math.min(12, D.niv) * 20 + 60, A = []; if (this.monte) { A.push(el('p', 'bandeau', `Niveau ${this.monte.n} atteint, ${this.monte.prime} flocons gagnés`)); this.monte = null; }
    A.push(el('h3', '', null, el('span', '', `Niveau ${D.niv}, ${rang(D.niv)}`), el('span', 'suite', null, prix(G0))), this.lignes(P.liste(null), el('ul', 'missions')));
    const q = el('div', 'defi' + (d.ok ? ' ok' : ''), null, el('h3', '', null, el('span', '', 'Défi du jour'), d.ok ? el('span', 'suite', 'Réussi') : prix(d.prime)), el('p', '', `${d.txt}.`), el('p', 'detail', `${d.nom}, ${{ matin: 'le matin', soir: 'au coucher du soleil', nuit: 'de nuit' }[d.amb]}, ${{ chrono: 'chrono', course: 'course', aval: 'avalanche' }[d.mode]}`)); q.append(bouton('', d.ok ? 'Le refaire' : 'Relever le défi', () => G.relever(d))); A.push(q);
    const t = el('table', 'tableau'), th = el('tr', '', null, el('th', '', `${P.nMedailles()} médailles sur 15`), ...Object.values(MODES).map(m => el('th', '', m)), el('th', '', 'Cristaux')); t.append(el('thead', '', null, th)); const b = el('tbody'); for (const k in PISTES) { const tr = el('tr', '', null, el('th', '', PISTES[k].nom)); tr.firstChild.scope = 'row'; for (const m in MODES) { const v = D.med[k][m], c = el('td', '', null, ico('medaille', METAL[v]), el('span', 'cache', v ? METAL[v] : 'aucune')); tr.append(c); } tr.append(el('td', 'cris', null, ...[0, 1, 2].map(i => ico('cristal', D.cri[k].includes(i) ? 'pris' : '')), el('span', 'cache', `${D.cri[k].length} sur 3`))); b.append(tr); } t.append(b); A.push(t); p.replaceChildren(...A); this.reste();
  }

  // ---------- vestiaire ----------
  cadeau(t) { const b = bouton('bandeau', t, () => { b.remove(); this.onglet('vestiaire'); }); $('p-piste').prepend(b); this.reste(); }
  vestiaire() {
    const { G } = this, P = G.prog(), p = $('p-vestiaire'), A = [], s = el('div', 'choix sous'); s.setAttribute('role', 'radiogroup'); s.setAttribute('aria-label', 'Rayon'); for (const [k, t] of [['ten', 'Tenues'], ['sil', 'Sillages'], ['am', 'Équipement']]) { const b = bouton('', t, () => { G.clic(); this.sous = k; if (this.vu) { this.vu = null; G.apercu(); } this.vestiaire(); $('p-vestiaire').querySelector('[aria-checked=true]')?.focus(); }); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(this.sous === k)); s.append(b); } A.push(s);
    if (this.sous === 'am') { const u = el('ul', 'atelier'); for (const k in ATELIER) { const a = ATELIER[k], n = P.D.am[k], c = a.prix[n], pl = P.solde() >= c, li = el('li', '', null, el('b', '', a.nom), el('span', 'crans', null, ...[0, 1, 2].map(i => el('i', i < n ? 'on' : ''))), el('p', '', a.txt[Math.min(n, 2)])); if (n < 3) { const b = bouton('or2', null, () => { if (P.ameliore(k)) { G.achat(); this.frais(); this.vestiaire(); } else G.refus(); }); b.append(prix(c)); b.setAttribute('aria-label', `${a.nom}, niveau ${n + 1}, ${c} flocons`); b.disabled = !pl; li.append(b); } else li.append(el('span', 'max', 'Au maximum')); u.append(li); } A.push(u, el('p', 'detail', 'Les flocons d’or se ramassent sur les pistes. Les médailles et les niveaux en rapportent aussi.')); }
    else {
      const t = this.sous === 'ten', L = t ? TENUES : SILLAGES, act = t ? G.opt.ten : G.opt.sil, vu = this.vu?.t === this.sous ? this.vu.i : act, g = el('div', 'grille' + (t ? '' : ' large')); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', t ? 'Tenue' : 'Sillage du turbo');
      L.forEach((q, i) => { const id = (t ? 't' : 's') + i, a = P.a(id), r = el('i', 'rond2'); r.style.background = t ? `linear-gradient(135deg,${q.c[0]} 42%,${q.c[1]} 42% 66%,${q.j2 === q.c[0] ? q.buff : q.j2} 66%)` : q.arc ? 'conic-gradient(#ff4b4b,#ffd84b,#4bff8a,#4bd0ff,#a64bff,#ff4b4b)' : `linear-gradient(135deg,${q.c[0]},${q.c[1]})`; const b = bouton('art' + (a ? '' : ' ferme'), null, () => { G.clic(); if (a) { this.vu = null; t ? G.tenue(i) : G.sillage(i); } else { this.vu = { t: this.sous, i }; t ? G.apercu(i) : G.apercu(null, i); } this.vestiaire(); $('art-' + i).focus(); }); b.id = 'art-' + i; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(i === vu)); b.append(r, el('span', '', q.nom), a ? el('small', '', i === act ? (t ? 'Portée' : 'En place') : 'À vous') : prix(q.prix)); g.append(b); }); A.push(g);
      const id = (t ? 't' : 's') + vu, c = P.prix(id); if (!P.a(id)) { const m = c - P.solde(), b = bouton('or2', m > 0 ? null : 'Acheter', () => { if (P.achete(id)) { this.vu = null; t ? G.tenue(vu) : G.sillage(vu); G.achat(); this.frais(); this.vestiaire(); } else G.refus(); }); if (m > 0) b.textContent = `Encore ${nb(m)} flocons`; b.disabled = m > 0; A.push(el('div', 'achat', null, el('b', '', L[vu].nom), m > 0 ? el('i') : prix(c), b)); } }
    p.replaceChildren(...A); this.reste();
  }

  // ---------- pause et resultats ----------
  pause(L) { this.lignes(L, $('paMis')); this.pareil(); this.plans(); }
  resultat(o) {
    const { R, med, B, k } = o, T = trace(k).fin, D = this.G.prog().D, m = R.mode, gagne = R.fini; $('medaille').setAttribute('class', METAL[med]);
    let ti, gros, tx; if (m === 'chrono') { ti = med ? ['', 'Médaille de bronze', 'Médaille d’argent', 'Médaille d’or'][med] : 'Arrivée au village'; gros = chrono(R.t); const s = med < 3 ? ` ${['Bronze', 'Argent', 'Or'][med]} sous ${ms(T / MOYENNES[med + 1])}.` : ''; tx = (o.neuf ? (o.avant ? `Votre record tombe de ${sec(o.avant - R.t)}.` : `Premier temps sur ${PISTES[k].titre}.`) : `Votre meilleur temps : ${chrono(o.avant)}.`) + s; }
    else if (m === 'course') { ti = R.rang === 1 ? 'Victoire' : R.rang <= 3 ? 'Sur le podium' : 'Arrivée au village'; gros = rg(R.rang); const C = o.classement, i = C.findIndex(c => c.moi); tx = i ? `À ${sec(C[i].t - C[i - 1].t)} de ${C[i - 1].nom}.` : `${sec(C[1].t - C[0].t)} d’avance sur ${C[1].nom}.`; }
    else { ti = gagne ? 'Avalanche semée' : 'Rattrapé par l’avalanche'; gros = gagne ? chrono(R.t) : `${Math.round(R.part * 100)} %`; tx = gagne ? 'Vous êtes au village, elle s’est arrêtée derrière vous.' : `${R.part < 1 / 3 ? 'Bronze au tiers de la piste' : R.part < 2 / 3 ? 'Argent aux deux tiers de la piste' : 'Or au village, il restait ' + km(T * (1 - R.part))}.`; }
    $('fTitre').textContent = ti; $('fTotal').textContent = gros; $('fRec').textContent = tx; const V = $('fNiv'); V.hidden = !B.niveau; if (B.niveau) V.replaceChildren(el('b', '', `Niveau ${B.niveau.n}`), el('span', '', `${B.niveau.nom}, trois nouvelles missions`));
    const tot = B.or + o.prixMed + o.prixDefi + B.prime, det = [[B.or, 'sur la piste'], [o.prixMed, 'pour la médaille'], [o.prixDefi, 'pour le défi du jour'], [B.prime, 'pour le niveau']].filter(a => a[0]); $('fGains').replaceChildren(ico('flocon'), el('b', '', `+${nb(tot)}`), el('span', '', det.length > 1 ? det.map(a => `${nb(a[0])} ${a[1]}`).join(', ') : det.length ? `flocons ${det[0][1]}` : 'flocon ramassé')); this.lignes(B.missions, $('fMis'));
    const F = $('fListe'); F.replaceChildren(); const li = (a, b, c) => { const d = el('div', c || '', null, el('dt', '', a), el('dd', '', b)); F.append(d); }; if (o.classement) o.classement.forEach((c, i) => li(`${rg(i + 1)} ${c.nom}`, i ? `+${sec(c.t - o.classement[0].t)}` : chrono(c.t), c.moi ? 'moi' : '')); else { li('Distance parcourue', km(R.dist)); li('Distance de toutes vos descentes', km(D.total)); }
    li('Vitesse max', Math.round(R.vmax * 3.6) + ' km/h'); if (!o.classement) { li('Figures réussies', o.best ? `${R.figs}, dont ${o.best}` : '0'); li('Portes passées', `${R.portes} sur ${o.portes}`); li('Chutes', String(R.chutes)); }
  }
}
