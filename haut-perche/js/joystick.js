// ===== Commandes : joystick, souris, doigts, clavier, manette ; puis démarrage et boucle de jeu =====

// ----- Joystick à l'écran -----
const stick = $('#stick'), knob = $('#knob'), actB = $('#act'); let stickId = null, soft = false; // soft : manche poussé au clavier ou à la manette
function placeStick() { const c = document.documentElement; c.classList.toggle('sl', !OPT.side); c.classList.toggle('nojoy', !OPT.joy); c.style.setProperty('--js', [108, 132, 160][OPT.jsize] + 'px'); measure(); }
const wake = () => { if (S && !S.speed && !frozen && mode == 'live') { S.speed = S.lastsp || 1; hud(); } };
function setJoy(x, y) { JOY.x = x; JOY.y = y; const r = stick.offsetWidth * .34; knob.style.transform = `translate(${(x * r).toFixed(1)}px,${(y * r).toFixed(1)}px)`; stick.classList.toggle('run', Math.hypot(x, y) > .82); }
function stickTo(e) { const b = stick.getBoundingClientRect(), r = b.width * .34; let x = (e.clientX - b.left - b.width / 2) / r, y = (e.clientY - b.top - b.height / 2) / r; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } setJoy(x, y); if (l > .16) { wake(); goneT(); } }
let goneAt = 0; const goneT = () => { const s = sel(); if (s.away && performance.now() - goneAt > 4000) { goneAt = performance.now(); toast(`${s.name} est de sortie. Choisissez une autre personne.`); } };
stick.addEventListener('pointerdown', e => { if (stickId !== null) return; e.preventDefault(); audioOn(); popup.kb = false; closePop(); stickId = e.pointerId; try { stick.setPointerCapture(e.pointerId); } catch (x) { } stick.classList.add('on'); stickTo(e); });
stick.addEventListener('pointermove', e => { if (e.pointerId == stickId) stickTo(e); });
const letGo = e => { if (e.pointerId != stickId) return; stickId = null; stick.classList.remove('on'); setJoy(0, 0); }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) stick.addEventListener(n, letGo); stick.addEventListener('contextmenu', e => e.preventDefault());

// ----- Agir sur ce qui est devant soi -----
const reach = (x, z, a, b) => { const p = (i, j, k, l) => i == k && j == l || inb(k, l) && !wallBetween(i, j, k, l); if (Math.abs(a - x) + Math.abs(b - z) < 2) return p(x, z, a, b); if (Math.abs(a - x) > 1 || Math.abs(b - z) > 1) return false; return p(x, z, a, z) && p(a, z, a, b) || p(x, z, x, b) && p(x, b, a, b); };
function nearTarget() {
  const s = sel(); if (!s || s.away) return null; const r = rt(s), ry = r.vr ?? s.ry ?? 0, fx = Math.sin(ry), fz = Math.cos(ry), [tx, tz] = tileOf(s); let best = null, bs = 9; const add = (x, z, d, t) => { const a = x - s.x, b = z - s.z, l = Math.hypot(a, b) || .01, v = d - (a * fx + b * fz) / l * .6; if (v < bs) { bs = v; best = t; } };
  for (const o of S.objs) { const O = OBJ[o.t]; if (!O.a.length && !o.fire) continue; const [w, d] = foot(o.t, o.r), px = clamp(s.x, o.x, o.x + w - .01), pz = clamp(s.z, o.z, o.z + d - .01), l = Math.hypot(px - s.x, pz - s.z); if (l > (O.wall ? .9 : 1.05) || !reach(tx, tz, Math.floor(px), Math.floor(pz))) continue; const [cx, cz] = center(o); add(l < .02 ? s.x + fx : (px + cx) / 2, l < .02 ? s.z + fz : (pz + cz) / 2, l + (O.flat ? .35 : O.wall ? .3 : 0), { o }); }
  for (const p of present()) if (p != s) { const l = Math.hypot(p.x - s.x, p.z - s.z); if (l < 1.9 && indoor[idx(...tileOf(p))] == indoor[idx(tx, tz)]) add(p.x, p.z, l * .55, { s: p }); } for (const p of S.pets) if (!S.isle || p.trip) { const l = Math.hypot(p.x - s.x, p.z - s.z); if (l < 1.5) add(p.x, p.z, l * .7, { p }); }
  if (s.z > 16 && Math.abs(s.x - DOCK.x - .5) < 1.8) add(DOCK.x + .5, 18.6, .55, { d: 1 }); return best;
}
let tgt = null, tgtT = 0; const tName = t => t.o ? t.o.baby ? t.o.baby.n : OBJ[t.o.t].n : t.s ? first(t.s) : t.p ? t.p.n || PETS[t.p.k][0] : 'Ponton', tIcon = t => t.o ? t.o.fire ? 'fire-extinguisher' : t.o.broken ? 'wrench' : ACTS[OBJ[t.o.t].a[0]].ic : t.s ? 'chat-circle-dots' : t.p ? 'paw-print' : 'taxi';
function aim() { tgt = mode == 'live' ? nearTarget() : null; const n = tgt ? tName(tgt) : 'Agir'; H(actB, `${ic(tgt ? tIcon(tgt) : 'hand-pointing')}<span>${esc(n)}</span>`); actB.classList.toggle('off', !tgt); }
DO.act = () => { aim(); const t = tgt; if (!t) return toast('Approchez-vous d’un objet ou de quelqu’un.'); const c = t.o ? center(t.o) : t.s ? [t.s.x, t.s.z] : t.p ? [t.p.x, t.p.z] : [DOCK.x + .5, 18.4], [x, y] = toScreen(c[0], .8, c[1]); t.o ? objMenu(t.o, x, y) : t.s ? simMenu(t.s, x, y) : t.p ? petMenu(t.p, x, y) : dockMenu(x, y); };
DO.emo = () => { const b = $('#emob').getBoundingClientRect(); emoteMenu(b.left, b.top - 120); }; DO.next = d => { const L = S.sims.filter(s => !s.away), i = L.indexOf(sel()); if (L.length) { S.sel = L[(i + (+d || 1) + L.length) % L.length].id; hud(); if (OPT.follow) focusSim(); } };

// ----- Souris et doigts sur l'île -----
const PT = new Map(); let down = null, pinch = null; const tip = $('#tip');
const pin = () => { const [a, b] = [...PT.values()]; return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), a: Math.atan2(b.clientY - a.clientY, b.clientX - a.clientX), x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 }; };
const aimAt = e => { B.sx = e.clientX; B.sy = e.clientY; return groundAt(e.clientX, e.clientY); };
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('pointerdown', e => {
  audioOn(); popup.kb = false; closePop(); tip.hidden = true; if (document.activeElement && document.activeElement != document.body) document.activeElement.blur(); try { canvas.setPointerCapture(e.pointerId); } catch (x) { } PT.set(e.pointerId, e); down = { x: e.clientX, y: e.clientY, moved: false, btn: e.button, lx: e.clientX, ly: e.clientY };
  if (PT.size == 2) { pinch = pin(); B.d0 = null; pad.visible = false; down.moved = true; } else if (mode == 'build' && e.button == 0) { B.ptr = aimAt(e); B.pd = 0; if (B.item && B.ptr) ghostAt(B.ptr); else if (!['sel', 'buy', 'inv', 'roof'].includes(B.tool)) { B.d0 = B.ptr; if (AREAS.includes(B.tool) && !(B.tool == 'fence' && B.gate)) showDrag(); } }
});
canvas.addEventListener('pointermove', e => {
  if (PT.has(e.pointerId)) PT.set(e.pointerId, e); if (mode == 'cas') { if (down) { C.rot += (e.clientX - down.lx) * .012; down.lx = e.clientX; } return; }
  if (PT.size == 2 && pinch) { const p = pin(); V.tdist = clamp(V.tdist * pinch.d / p.d, 9, 70); let da = p.a - pinch.a; if (da > 3) da -= 6.283; if (da < -3) da += 6.283; V.taz += da; V.tel = clamp(V.tel + (p.y - pinch.y) * .004, .25, 1.45); pinch = p; return; }
  const p = mode == 'build' ? aimAt(e) : null; if (p) { B.ptr = p; if (B.item) ghostAt(p); } if (!down || !PT.size) { hover(e); return; }
  if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7) down.moved = true; if (!down.moved) return; const dx = e.clientX - down.lx, dy = e.clientY - down.ly; down.lx = e.clientX; down.ly = e.clientY;
  if (down.btn || e.shiftKey || JOY.x || JOY.y) { V.taz -= dx * .007; V.tel = clamp(V.tel + dy * .006, .25, 1.45); } // en marchant, l'autre pouce tourne la vue
  else if (mode == 'build' && B.d0) { if (B.tool == 'paint' && !B.all) paintDrag(e.clientX, e.clientY); else if (AREAS.includes(B.tool) && !(B.tool == 'fence' && B.gate)) showDrag(); } else if (!(B.item && mode == 'build' && e.pointerType == 'touch')) pan(dx, dy);
});
let hovT = 0; const hitName = h => h.sim ? simBy(h.sim) && simBy(h.sim).name : h.pet ? petBy(h.pet) && petBy(h.pet).n : h.find !== undefined ? S.finds[h.find] && collName(S.finds[h.find].id)[0] : h.obj && byId(h.obj) && OBJ[byId(h.obj).t].n;
function hover(e) { if (mode != 'live' || e.pointerType == 'touch' || performance.now() - hovT < 90) return; hovT = performance.now(); const h = pickAt(e.clientX, e.clientY), n = h && hitName(h), g = !n && groundAt(e.clientX, e.clientY), d = g && onDock(g); canvas.className = n || d ? 'hov' : ''; tip.hidden = !(n || d); if (n || d) { tip.textContent = n || 'Ponton'; tip.style.transform = `translate(${Math.min(e.clientX + 16, innerWidth - 190)}px,${Math.max(8, e.clientY - 34)}px)`; } }
canvas.addEventListener('pointerleave', () => { tip.hidden = true; }); const onDock = g => g.z > 18 && g.z < 22.5 && Math.abs(g.x - DOCK.x - .5) < 1.6;
function up(e) {
  const d = down, n = PT.size; PT.delete(e.pointerId); if (PT.size < 2) pinch = null; if (PT.size) return; down = null; if (e.type == 'pointercancel' || !d || !S) { B.d0 = null; pad.visible = false; return; } const x = e.clientX, y = e.clientY;
  if (mode == 'build') {
    if (d.btn) return; if (B.d0) { const moved = d.moved; if (B.tool == 'paint' && moved && !B.all) { B.d0 = null; B.pd = 0; return bui(); } commit(x, y, moved); B.d0 = null; return; } if (B.item) { if (!d.moved || e.pointerType == 'touch' && n == 1) placeGhost(); return; }
    if (!d.moved) { const h = pickAt(x, y, [gObjs]); B.sel = h ? byId(h.obj) : null; if (B.sel) { sfx('tap'); if (B.tool != 'sel') { B.tool = 'sel'; } } bui(); } return;
  }
  if (mode != 'live' || d.moved || d.btn) return; if (evTap(x, y)) return; const h = pickAt(x, y), s = sel(); if (h && h.sim) return simMenu(simBy(h.sim), x, y); if (h && h.pet) return petMenu(petBy(h.pet), x, y); const go = (tx, tz) => { if (!inb(tx, tz)) return; if (s.away) return toast(`${s.name} est de sortie.`); mark.position.set(tx + .5, .06, tz + .5); markT = 1; order(s, { a: 'goto', x: tx, z: tz }); wake(); };
  if (h && h.find !== undefined && S.finds[h.find]) return go(Math.floor(S.finds[h.find].x), Math.floor(S.finds[h.find].z)); if (h && h.obj) { const o = byId(h.obj); if (o && !(lay(o.t) == 1 && !OBJ[o.t].a.length)) return objMenu(o, x, y); } const g = groundAt(x, y); if (g) onDock(g) ? dockMenu(x, y) : go(Math.floor(g.x), Math.floor(g.z));
}
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('wheel', e => { e.preventDefault(); V.tdist = clamp(V.tdist * Math.exp(e.deltaY * .0011), 9, 70); }, { passive: false });
addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; audioOn(); const [f, ...a] = b.dataset.do.split(':'); if (f != 'popact') closePop(); DO[f](a.join(':')); if (S && mode == 'live') hud(); }); addEventListener('pointerdown', () => { popup.kb = false; }, true);

// ----- Clavier : la position des touches compte, pas la lettre (ZQSD et WASD marchent pareil) -----
const keys = new Set(), DIR = { KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }; let shift = false;
addEventListener('keyup', e => { keys.delete(e.code || e.key); shift = e.shiftKey; }); addEventListener('blur', () => keys.clear());
const openBox = () => !$('#sheet').hidden ? $('#sheet') : !$('#pop').hidden ? $('#pop') : null;
function focusMove(d) { const b = openBox(); if (!b) return false; const L = [...b.querySelectorAll('button:not(:disabled),input,select,textarea')].filter(x => x.offsetParent); if (!L.length) return false; const i = L.indexOf(document.activeElement); L[i < 0 ? 0 : (i + d + L.length) % L.length].focus(); return true; }
function goBack() { if (!$('#sheet').hidden) { if ($('#sheet [data-do=close]')) DO.close(); } else if (!$('#pop').hidden) popActs.b ? DO.popact('b') : closePop(); else if (mode == 'build') B.item ? DO.drop() : B.sel ? (B.sel = null, bui()) : DO.live(); else if (mode == 'photo') DO.photoend(); else return false; return true; }
addEventListener('keydown', e => {
  shift = e.shiftKey; const k = e.key.toLowerCase(), c = e.code || e.key; if (e.target.matches('input,textarea,select')) { if (k == 'escape') e.target.blur(); return; } if (mode == 'jeu') return jeuKey(e, k, c); if (AVR.cin) return; if (AVR.d) { if (['enter', ' ', 'f', 'escape'].includes(k) || k.startsWith('arrow')) { e.preventDefault(); if (!e.repeat) dialKey(k); } return; } if (mode == 'title' || mode == 'cas') { if (k == 'escape' && !$('#sheet').hidden) goBack(); return; } if (k == 'escape') { goBack(); return; }
  if (openBox()) { if (k.startsWith('arrow')) { e.preventDefault(); focusMove(k == 'arrowdown' || k == 'arrowright' ? 1 : -1); } return; } if (e.ctrlKey || e.metaKey) { if (mode == 'build' && k == 'z') { e.preventDefault(); e.shiftKey ? DO.redo() : DO.undo(); } return; } if (e.altKey) return;
  if (DIR[c]) { keys.add(c); if (c.startsWith('Arrow')) e.preventDefault(); if (mode == 'live') wake(); return; } if (e.repeat) return; const btn = e.target.matches('button');
  if (k == ' ' && !btn) { e.preventDefault(); if (S.speed) { S.lastsp = S.speed; S.speed = 0; } else S.speed = S.lastsp || 1; hud(); return; } if (c == 'KeyQ') DO.rot(1); if (c == 'KeyE') DO.rot(-1); if (c == 'KeyZ') DO.walls(); if (k == 'b' && mode != 'photo') DO.build();
  if (mode == 'build') { if (k == 'r') DO.rotobj(); if (['delete', 'backspace'].includes(k) && B.sel) DO.sell(); } if (mode != 'live') return; if ('123'.includes(k)) DO.speed(k); if (k == 'f' || k == 'enter' && !btn) { e.preventDefault(); popup.kb = true; DO.act(); } if (k == 'g') { popup.kb = true; DO.emo(); } if (k == 'n') DO.next(1); if (k == 'p') DO.phone(); if (k == 'm') DO.av('mission'); if (k == 'j') DO.av('jeux');
});

// ----- Manette -----
let was = [], padOn = false; const PADB = { 1: goBack, 2: () => mode == 'live' && (S.speed = S.speed ? (S.lastsp = S.speed, 0) : S.lastsp || 1), 4: () => mode == 'live' && DO.next(-1), 5: () => mode == 'live' && DO.next(1), 8: () => mode == 'live' && !openBox() && DO.phone(), 9: () => mode == 'live' && !openBox() && DO.menu('jeu'), 12: () => focusMove(-1), 13: () => focusMove(1), 14: () => focusMove(-1), 15: () => focusMove(1) };
function gamepad(dt) {
  let g = null; try { g = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(p => p && p.connected && p.axes.length > 1); } catch (e) { return [0, 0]; } if (!g) return [0, 0]; const dz = v => Math.abs(v || 0) < .18 ? 0 : v, dn = i => !!(g.buttons[i] && g.buttons[i].pressed);
  if (!padOn) { padOn = true; toast('Manette détectée.', 'good', 'game-controller'); } if (mode != 'title' && mode != 'cas' && mode != 'jeu') { V.taz -= dz(g.axes[2]) * dt * 2.4; V.tel = clamp(V.tel + dz(g.axes[3]) * dt * 1.4, .25, 1.45); if (dn(6)) V.tdist = clamp(V.tdist * (1 + dt), 9, 70); if (dn(7)) V.tdist = clamp(V.tdist * (1 - dt), 9, 70); }
  for (let i = 0; i < 16; i++) { const p = dn(i); if (mode == 'jeu') { if (p != !!was[i]) { was[i] = p; jeuPad(i, p); } continue; } if (p && !was[i]) { if (AVR.d) { if (!i) dialKey('enter'); else if (i > 11) dialKey('arrowdown'); } else if (i == 0) { const f = document.activeElement; if (openBox() && f && f.matches('button')) f.click(); else if (openBox()) focusMove(1); else if (mode == 'live') { popup.kb = true; DO.act(); } } else if (i == 3) { if (mode == 'live' && !openBox()) { popup.kb = true; DO.emo(); } } else PADB[i] && PADB[i](); } was[i] = p; } return openBox() ? [0, 0] : [dz(g.axes[0]), dz(g.axes[1])];
}
function poll(dt) { // clavier et manette, quand aucun doigt ne tient le manche
  let [x, y] = gamepad(dt), px = 0, py = 0; if (mode == 'jeu') { JX.pad = [x, y]; return; } for (const k of keys) { const [a, b] = DIR[k]; if (mode != 'live' || OPT.arrows && k.startsWith('Arrow')) { px += a; py += b; } else { x += a; y += b; } } if (px || py) pan(-px * dt * 620, -py * dt * 620); if (stickId !== null) return;
  if (mode == 'live' && (x || y) && !openBox()) { const l = Math.hypot(x, y), m = Math.min(1, l) * (shift ? .55 : 1); setJoy(x / l * m, y / l * m); if (!soft) { wake(); goneT(); } soft = true; } else if (soft) { soft = false; setJoy(0, 0); }
}

// ----- Démarrage -----
function gfx() { renderer.shadowMap.enabled = OPT.gfx > 0; sun.castShadow = OPT.gfx > 0; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); resize(); }
function begin0(isNew) { mode = 'live'; document.body.className = ''; frozen = 0; mQueue.length = 0; $('#sheet').hidden = true; closePop(); setJoy(0, 0); V.walls = 1; refresh(); if (isNew) spawnFinds(4); viewHome(); S.speed = S.speed || 1; avBegin(isNew); hud(); measure(); }
function start(d) { const old = S; try { S = migrate(d); S.sims.forEach(s => { s.x = clamp(s.x, 0, W - .1); s.z = clamp(s.z, 0, D - .1); }); begin0(); [...S.sims, ...S.pets].forEach(unstick); if (!S.finds.length) spawnFinds(3); } catch (e) { console.error(e); S = old; begin0(); toast('Cette partie est illisible.', 'bad'); } }
const welcome = () => save(true); // la première mission sert d'accueil
DO.demo = () => newSlot(() => { newFam('duo'); begin0(true); welcome(); }); DO.create = () => openCas(); DO.resume = () => { const i = lastSlot(); i < 0 ? titleBtns() : DO.load(i); };
const lastSlot = () => valid(readSave(OPT.slot)) ? OPT.slot : SLOTS.findIndex((_, i) => valid(readSave(i)));
function titleBtns() { const i = lastSlot(), d = i >= 0 && readSave(i), n = SLOTS.filter((_, i) => valid(readSave(i))).length; $('#resume').hidden = !d; $('#demo').hidden = !!d; $('#bsaves').hidden = !n; if (d) $('#resume span').textContent = `Reprendre : ${d.fam}, jour ${d.day + 1}`; }
function showTitle() { titleBtns(); clearSims(); newGame('Démo', demoFamily(), 'villa', 'couple'); S.min = 10 * 60; begin0(); mode = 'title'; document.body.className = 'title'; const ph = innerWidth < 600; Object.assign(V, { tx: ph ? 11 : 3, tz: ph ? 17 : 11, tdist: ph ? 42 : 48, dist: 62, tel: .6 }); }
addEventListener('resize', () => { resize(); measure(); closePop(); if (mode == 'build') placeSelbar(); });
addEventListener('pagehide', () => { if (['live', 'build', 'photo', 'jeu'].includes(mode) || mode == 'cas' && C.edit) save(true); });

// l'image s'allège toute seule si l'appareil peine, tant que personne n'a choisi la qualité
const pace = { t: 0, n: 0, w: 0 };
function ease(d) {
  if (OPT.own || !OPT.gfx || mode != 'live' || frozen || d > 1 || (pace.w += d) < 3) return; pace.t += d; if (++pace.n < 80 && pace.t < 5) return;
  if (pace.t / pace.n > .036) { OPT.gfx--; saveOpt(); gfx(); pace.w = 0; toast('Image allégée pour rester fluide. À régler dans Options, onglet Image.', '', 'gauge'); } pace.t = pace.n = 0;
}

// ----- Boucle -----
let last = performance.now(), hudT = 0, saveT = 0;
function frame(t) {
  requestAnimationFrame(frame); const raw = (t - last) / 1000, dt = Math.min(.1, raw); last = t; ease(raw); const T = t / 1000; if (thWant.size) drawTh(); poll(dt); if (mode == 'cas') return drawCas(dt, T); if (mode == 'jeu') return jeuFrame(dt, T);
  if (!frozen && mode != 'build') { const n = Math.ceil(dt * (S.speed > 2 ? 60 : 30)); for (let i = 0; i < n; i++) step(dt / n); if (S.speed) animT += dt; }
  if (mode == 'title' && !CALM) V.taz += dt * .05; isles.forEach(g => { g.visible = mode != 'title'; }); updateSky(dt, T); animObjs(dt); drawSims(dt); animParts(dt); updateCam(dt, mode == 'photo' ? 'title' : mode); if (mode == 'build') placeSelbar(); phStep(dt, T); avFrame(dt, T); renderer.render(scene, camera);
  if ((tgtT -= dt) < 0) { tgtT = .14; aim(); } if ((hudT -= dt) < 0) { hudT = .25; if (mode == 'live') hud(); } if (mode == 'live' && (saveT += dt) > 25) { saveT = 0; save(true); }
}
if (innerWidth < 600 || innerHeight < 620) $('#panel').classList.add('min');
resize(); showTitle(); gfx(); setFilter(); placeStick();
{ // une mise à jour de la page garde la partie, ou le foyer en cours de création
  const hot = window.claude?.hot, KEEP = ['sims', 'i', 'tab', 'fit', 'house', 'biome', 'dep', 'fam', 'link'];
  const boot = d => { if (d && valid(d.game)) start(d.game); else if (d && d.cas && d.cas.sims?.length) { openCas(); Object.assign(C, d.cas); remesh('wave'); cas(); } };
  hot?.snapshot?.(() => mode == 'title' ? {} : mode == 'cas' && !C.edit ? { cas: JSON.parse(JSON.stringify(Object.fromEntries(KEEP.map(k => [k, C[k]])))) } : { game: JSON.parse(clean()) }); hot?.ready ? hot.ready(boot) : boot(hot?.data);
}
$('#load').remove(); requestAnimationFrame(frame);
