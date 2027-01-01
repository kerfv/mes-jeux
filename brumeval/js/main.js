/* Brumeval — démarrage, boucle, sauvegardes. */
let S = null, PLAY = false; const KEY = 'brumeval.save.v1', KOPT = 'brumeval.opts';
const OPT = { son: 1, vol: .6, q: 1, day: 0, eco: 0 }; try { Object.assign(OPT, JSON.parse(localStorage.getItem(KOPT) || '{}')); } catch { }
const saveOpt = () => { try { localStorage.setItem(KOPT, JSON.stringify(OPT)); } catch { } };
const readSave = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); return valid(s) ? s : null; } catch { return null; } };
const valid = s => s && s.v === 1 && Array.isArray(s.tiles) && s.tiles.length === 271 && Array.isArray(s.blds) && s.blds.every(b => BLD[b.k] && s.tiles[b.ti]) && Array.isArray(s.ppl) && s.res && s.tiles.every(t => TERRAINS[t.t]) && ERES[s.era];
const hasSave = () => !!readSave();
function saveGame() { if (!PLAY || S.st.over) return false; try { localStorage.setItem(KEY, JSON.stringify(S.st)); return true; } catch { return false; } }
const exportGame = () => 'BRUME1.' + btoa(unescape(encodeURIComponent(JSON.stringify(S.st))));
function importGame(c) { try { const s = JSON.parse(decodeURIComponent(escape(atob(c.trim().replace(/^BRUME1\./, ''))))); if (!valid(s)) throw 0; play(s); return null; } catch { return 'Ce code de sauvegarde n’est pas lisible.'; } }

function play(st) {
  S = new Sim(st); S.refreshQuests(); PLAY = true; World.titre = 0; World.resize(); World.bind(S); UI.bind(); UI.evRes = null; UI.sure2 = 0; UI.modal = st ? null : 'intro'; UI.cat = UI.tool = null; UI.select(null); UI.speed = UI.last = 1; World.orbit = 0; Object.assign(World.cam, { tx: 0, tz: .5, td: innerWidth < 700 ? 30 : 24, tpitch: 0 }); World.whaleT = 0; World.whale.visible = false;
  if (!OPT.day) World.tod = .14; document.body.className = 'play'; $('#title').hidden = true; $('#hud').hidden = false; Son.era = S.st.era; S.on('era', e => Son.era = e); UI.tick(1); saveGame();
}
const startGame = () => play(null), contGame = () => { const s = readSave(); s ? play(s) : startGame(); };
function toTitle() { PLAY = false; UI.A.cancel.call(UI); UI.modal = null; UI.select(null); $('#modal').hidden = true; $('#tip').hidden = true; demo(); $('#hud').hidden = true; $('#title').hidden = false; document.body.className = 'titre'; $('#b-cont').hidden = !hasSave(); $('#b-new').textContent = 'Nouvelle colonie'; $('#b-new').className = hasSave() ? 'alt' : 'go'; }

function demo() { // cité vitrine derrière l'écran titre
  S = new Sim(); const st = S.st; st.era = 5; const c = { q: 0, r: 0 }; st.tiles.forEach(t => { if (hdist(t, c) <= 5) t.v = 1; t.p = 0; }); st.phare = 5; st.season = 1; st.seasonT = 20;
  const put = k => { const L = st.tiles.map((t, i) => i).filter(i => !S.why(k, i)); if (!L.length) return; L.sort((a, b) => hdist(st.tiles[a], c) - S.bonus(k, a).m * 2 - hdist(st.tiles[b], c) + S.bonus(k, b).m * 2); const b = S.mk(k, L[0], 1); b.s = 'ok'; b.n = 1; return b; };
  'phare statue maison taverne residence marche ecole jardin maison boulangerie automaterie pecherie aeroport residence engrenage jardin maison centrale labo eolienne bucheron fonderie optique cabane ferme ferme verrerie reacteur carriere jardin minefer serre extracteur infirmerie eolienne maison pecherie bergerie ferme cabane eolienne scierie minecharbon entrepot sabliere jardin forge residence atelier cueillette bergerie ferme eolienne'.split(' ').forEach((k, i) => { const b = put(k); if (b && i % 4 === 0 && !BLD[k].hab && k !== 'phare') b.l = 3; });
  for (let i = 0; i < 70; i++) S.newPerson(); st.res.automates = 9; S.assign(); st.blds.forEach(b => { b.s = 'ok'; }); World.bind(S); World.titre = 1; World.resize(); World.orbit = matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 1; Object.assign(World.cam, { x: 0, z: 0, d: 40, tx: 0, tz: 0, td: innerWidth < 700 ? 44 : 35, tpitch: -.12, yaw: .5, tyaw: .5 }); if (!OPT.day) World.tod = .5;
}

let last = 0, ui = 0, sv = 0, fn = 0, ft = 0;
function perf(raw) { // machine lente : on allège l'image toute seule
  if (document.hidden || raw > .5) return; fn++; ft += raw; if (fn < 90) return; const a = ft / fn; fn = ft = 0; if (a < .038) return; const s = World.scale || 1;
  if (World.quality && s > .8) { World.scale = .75; World.resize(); } else if (World.quality) { World.scale = 1; World.setQuality(0); if (!OPT.qset) OPT.q = 0; } else if (s > .65) { World.scale = s - .15; World.resize(); }
}
function loop(now) {
  requestAnimationFrame(loop); if (OPT.eco && now - last < 30) return; if (last) perf((now - last) / 1000); const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; let g = 0;
  if (PLAY) { const paused = UI.modal || S.st.over || !UI.speed; if (!paused) { g = dt * UI.speed; S.tick(g); } ui += dt; sv += dt; if (ui > .25) { ui = 0; UI.tick(); } if (sv > 12) { sv = 0; saveGame(); } } else g = dt;
  Son.season = S.st.season; Son.night = U.uNight.value; World.frame(dt, g, PLAY ? UI.speed || 1 : 1);
}
function boot(d) {
  const err = t => { $('#load').innerHTML = `<p>${t}</p>`; };
  try { World.init($('#c')); } catch (e) { console.error(e); err('Ce jeu a besoin de WebGL, que ce navigateur ne propose pas. Essayez un navigateur récent, ou activez l’accélération graphique.'); return; }
  UI.init(); World.setQuality(OPT.q); World.dayLock = OPT.day; if (OPT.day) World.tod = .3; Son.on = OPT.son; Son.vol = OPT.vol;
  toTitle(); if (valid(d?.save)) play(d.save); $('#load').remove(); requestAnimationFrame(loop);
  addEventListener('visibilitychange', () => { if (document.hidden) saveGame(); if (Son.ctx) document.hidden ? Son.ctx.suspend() : Son.ctx.resume(); }); addEventListener('pagehide', saveGame);
}
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ save: PLAY && !S.st.over ? S.st : null })); hot?.ready ? hot.ready(boot) : boot(hot?.data ?? {});
