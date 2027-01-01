'use strict';
/* ───────── Doigts : gestes, aperçu à valider, barre d’action, disposition téléphone ───────── */
const PH = { on: false, land: false }, ROOT = document.documentElement;
IN.tch = matchMedia('(pointer:coarse)').matches;
const drawsLine = () => TOOL.k === 'line' || TOOL.k === 'pipe' || TOOL.k === 'road' && !/up|round/.test(TOOL.mode);
const painter = () => ({ zone: TOOL.zb !== 'fill', tree: 1, terra: 1, dist: 1 })[TOOL.k];
const _sv = new THREE.Vector3();
const scrOf = p => { _sv.set(p.x, Math.max(0, groundH(p.x, p.z)), p.z).project(camera); return { x: (_sv.x * .5 + .5) * innerWidth, y: (-_sv.y * .5 + .5) * innerHeight, ok: _sv.z < 1 }; };

/* disposition : portrait et paysage de téléphone, le reste garde la mise en page large */
function layout(force) {
  if (/INPUT|TEXTAREA/.test(document.activeElement?.tagName) && !force) return; const w = innerWidth, h = innerHeight, on = w <= 560 || IN.tch && h <= 500 && w <= 1000, land = on && w > h, ch = on !== PH.on || land !== PH.land;
  PH.on = on; PH.land = land; ROOT.classList.toggle('phone', on); ROOT.classList.toggle('land', land); ROOT.classList.toggle('touch', IN.tch); if ((ch || force) && S && $('#info').innerHTML) { UI.last = 0; drawBar(); drawPalette(); drawTuto(); }
}
addEventListener('resize', () => { layout(); setTimeout(layout, 260); });
document.addEventListener('pointerdown', e => { const v = e.pointerType === 'touch'; if (v !== IN.tch && e.pointerType !== 'pen') { IN.tch = v; IN.over = false; if (S) cancelTool(); layout(true); } }, true);

const TC = {
  at: null, fix: null, msg: '', bad: false, P: new Map(), one: null, grab: null, pin: null, hold: 0, mv: 0, key: '',

  /* point du monde sur lequel l’outil travaille, ou null si rien n’est en attente */
  point() { if (this.at) return this.at; if (IN.painting || this.one && painter() && this.one !== 'pan') return pickGround(IN.x, IN.y); if (drawsLine() && TOOL.pts.length) { const q = TOOL.pts.at(-1); return { x: q.x, y: Math.max(0, groundH(q.x, q.z)), z: q.z }; } return null; },
  anchor() { if (!IN.tch) return null; if (TOOL.k === 'plop') return this.at && !this.grab && TOOL.plan?.x != null ? TOOL.plan : this.at; if (drawsLine()) return this.at ? (this.grab || !TOOL.cur ? this.at : TOOL.cur) : TOOL.pts.at(-1) || null; return TOOL.k === 'boom' ? this.at : null; },
  area() { const d = $('#dock').getBoundingClientRect(), a = $('#act').getBoundingClientRect(), t = PH.on ? $('#info').getBoundingClientRect().bottom : 0; return PH.land ? { l: d.right, t, r: innerWidth, b: a.height ? a.top : innerHeight } : { l: 0, t, r: innerWidth, b: a.height ? a.top : d.top }; },
  spawn(keep) { if (keep) { this.at = keep; return; } const A = this.area(), p = pickGround((A.l + A.r) / 2, (A.t + A.b) / 2); if (p) this.at = p; },

  down(e, h) {
    if (MENU.on) return; SND.wake(); document.activeElement?.blur?.(); const P = this.P, x = e.clientX, y = e.clientY; P.set(e.pointerId, { x, y }); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { }
    if (P.size === 2) { this.stop(); this.pinch0(); return; } if (P.size > 2) return; Object.assign(this, { sx: x, sy: y, mv: 0, t0: performance.now(), vx: 0, vy: 0, tp: e.timeStamp, pin: null });
    const a = this.anchor(), s = a && scrOf(a); if (s && (h || s.ok && hyp(s.x - x, s.y - y) < 40)) { this.grab = { dx: s.x - x, dy: s.y - y, x, y, h }; return; } if (h) return;
    IN.x = x; IN.y = y; IN.over = true; this.one = 1; if (painter()) { this.hold = this.t0 + 170; if (TOOL.k === 'zone' && TOOL.zb === 'rect') IN.r0 = pickGround(x, y); }
  },
  move(e) {
    const q = this.P.get(e.pointerId); if (!q) return; const x = e.clientX, y = e.clientY, dx = x - q.x, dy = y - q.y; q.x = x; q.y = y; if (this.P.size > 1) { if (this.pin) this.pinch(); return; }
    if (!this.mv) { if (hyp(x - this.sx, y - this.sy) < 9) return; this.mv = 1; } if (this.grab) { this.grab.x = x; this.grab.y = y; this.drag(); return; } if (!this.one) return; IN.x = x; IN.y = y; if (painter() && this.one !== 'pan') { if (this.hold) this.paint(); return; }
    panPx(dx, dy); CAM.follow = null; const n = e.timeStamp, t = Math.max(4, n - this.tp); this.tp = n; this.vx = this.vx * .6 + dx / t * .4; this.vy = this.vy * .6 + dy / t * .4;
  },
  end(e, cancel) {
    const P = this.P; if (!P.delete(e.pointerId)) return; if (this.pin) { if (P.size === 1) { this.pin = null; this.one = 'pan'; this.mv = 1; } else if (!P.size) this.pin = null; else this.pinch0(); return; } if (P.size) return;
    const tap = !cancel && !this.mv; if (this.grab) { const h = this.grab.h; this.grab = null; if (tap) { if (h && this.at) { const o = $('#aOk'); o.classList.remove('hey'); void o.offsetWidth; o.classList.add('hey'); } else { const p = pickGround(e.clientX, e.clientY); if (p) this.tap(p); } } return; } const one = this.one; this.one = null; if (!one) return;
    if (painter() && one !== 'pan') { if (this.hold && !cancel) { this.paint(); hover(.12); } this.hold = 0; if (IN.painting) { if (IN.r0 && !cancel) { const p = pickGround(IN.x, IN.y); if (p) paintZone(TOOL.zone, zoneRect(IN.r0, p)); } endPaint(); } IN.r0 = null; IN.down = -1; return; }
    if (tap) { const p = pickGround(e.clientX, e.clientY); IN.x = e.clientX; IN.y = e.clientY; if (p) this.tap(p); } else if (!cancel && e.timeStamp - this.tp < 60 && !CALM) panPx(clamp(this.vx, -3, 3) * 110, clamp(this.vy, -3, 3) * 110);
  },
  stop() { if (IN.set?.length && performance.now() - this.t0 < 400) { for (const [c, z] of IN.set) c.zone = z; IN.set = []; OV.zd = true; } this.hold = 0; this.one = null; this.grab = null; IN.r0 = null; if (IN.painting) endPaint(); IN.down = -1; },
  paint() { this.hold = 0; IN.painting = 1; IN.set = []; IN.lvl = null; IN.down = IN.btn = 0; },
  drag() { const A = this.area(), g = this.grab, p = pickGround(clamp(g.x + g.dx, A.l + 4, A.r - 4), clamp(g.y + g.dy, A.t + 4, A.b - 4)); if (p) this.at = p; },

  /* deux doigts : le point du sol sous les doigts y reste */
  pinch0() { const [a, b] = [...this.P.values()], x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; this.pin = { d: hyp(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x), x, y, g: pickGround(x, y), r: 0, on: 0 }; },
  pinch() {
    const p = this.pin, [a, b] = [...this.P.values()], d = hyp(a.x - b.x, a.y - b.y), an = Math.atan2(b.y - a.y, b.x - a.x), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2; let da = an - p.a; if (da > Math.PI) da -= TAU; if (da < -Math.PI) da += TAU; const od = CAM.td, g = p.g; CAM.td = clamp(CAM.td * p.d / (d || 1), 28, 3200); if (g) { const k = CAM.td / od; CAM.tx = g.x + (CAM.tx - g.x) * k; CAM.tz = g.z + (CAM.tz - g.z) * k; }
    p.r += da; if (Math.abs(p.r) > .14) p.on = 1; if (p.on) { CAM.tyaw += da; if (g) { const c = Math.cos(da), s = Math.sin(da), u = CAM.tx - g.x, v = CAM.tz - g.z; CAM.tx = g.x + u * c + v * s; CAM.tz = g.z - u * s + v * c; } } panPx(x - p.x, y - p.y); Object.assign(p, { d, a: an, x, y }); CAM.follow = null;
  },

  tap(p) {
    const k = TOOL.k; IN.btn = 0; IN.down = -1; if (/^(select|bus|metro|zone)$/.test(k)) { this.fix = null; this.at = p; hover(.016); clickTool(p); this.at = null; setHot([]); return; } if (drawsLine() && !TOOL.pts.length) { clickTool(p); this.at = null; return; } if (drawsLine() || k === 'plop') { this.at = p; SND.play('click'); return; }
    const old = this.fix; this.fix = null; this.at = p; TOOL.ht = TOOL.hseg = null; hover(.016); const t = k === 'doze' ? TOOL.ht : k === 'road' ? (TOOL.mode === 'up' ? TOOL.hseg : nearestNode(p.x, p.z, 20)) : p; if (!t) { this.at = null; toast(this.hint(), 1); return; } this.fix = t; if (t === old) this.ok(); else SND.play('click');
  },
  ok() {
    const k = TOOL.k; if (k === 'bus' || k === 'metro') { finishLine(); return; } const p = this.at; if (!p) return; const R = TOOL.plan, bend = k === 'road' && TOOL.mode === 'curve' && TOOL.pts.length === 1; if ((k === 'plop' || k === 'road' && drawsLine() && !bend) && R && !R.ok) { toast(R.err, 1); SND.play('err'); return; }
    const s = scrOf(p); IN.x = s.x; IN.y = s.y; IN.btn = 0; this.at = this.fix = null; clickTool(p); if (k !== 'plop' || TOOL.k !== 'plop') TOOL.plan = null;
  },
  no() { if (TOOL.k === 'doze' && !this.at) { setTool('select'); drawCats(); return; } cancelTool(); EV.emit('tool'); },
  pop() { const d = TOOL.draft; if (!d) return; d.stops.pop(); d.legs.pop(); if (!d.stops.length) cancelTool(); OV.ld = true; SND.play('undo'); EV.emit('tool'); },

  /* rien en attente : on efface les repères, on garde le cadre de l’élément choisi */
  idle() { OV.ring.visible = OV.disc.visible = OV.box.visible = false; if (!TOOL.pts.length) OV.ghost.visible = false; if (gb) gb.visible = false; if (hotCells.length) setHot([]); this.msg = ''; const b = UI.sel?.b; if (b && !b.gone) boxOn(b.x, b.y, b.z, b.rot, b.w * 8, Math.min(b.h, 300), b.d * 8, 0xffffff); },
  hint() {
    const k = TOOL.k, n = TOOL.pts.length, m = TOOL.mode; if (k === 'road') return m === 'up' ? 'Touchez une route à transformer' : m === 'round' ? 'Touchez un carrefour' : !n ? (S.tuto === 0 && !S.demo ? 'Touchez le bout de l’autoroute pour démarrer' : 'Touchez le point de départ') : this.at ? 'Éloignez un peu l’arrivée' : m === 'curve' && n === 1 ? 'Tirez le rond jaune jusqu’au virage' : 'Tirez le rond jaune, ou touchez l’arrivée';
    if (k === 'line') return n ? 'Tirez le rond jaune jusqu’au prochain pylône' : 'Touchez l’endroit du premier pylône'; if (k === 'pipe') return n ? 'Tirez le rond jaune, ou touchez l’arrivée' : 'Touchez le départ de la canalisation'; if (k === 'zone') return !S.segs.size ? 'Tracez d’abord une route' : TOOL.zb === 'fill' ? (TOOL.zone ? 'Touchez les cases claires le long des rues' : 'Touchez une zone pour l’effacer') : 'Un doigt peint, deux doigts déplacent la vue';
    if (k === 'tree' || k === 'terra' || k === 'dist') return 'Un doigt peint, deux doigts déplacent la vue'; if (k === 'plop') return 'Touchez l’endroit où construire'; if (k === 'doze') return 'Touchez ce qu’il faut démolir'; if (k === 'boom') return 'Touchez l’endroit visé'; const c = TOOL.draft?.stops.length || 0;
    if (k === 'bus') return c > 1 ? `${c} arrêts posés. Ajoutez-en ou terminez la boucle.` : c ? 'Touchez une autre rue pour l’arrêt suivant' : 'Touchez les rues où poser les arrêts'; if (k === 'metro') return c ? `${c} station${c > 1 ? 's' : ''}. Touchez la suivante${c > 1 ? ' ou terminez' : ''}.` : 'Touchez les stations dans l’ordre'; return UI.desc || 'Choisissez ce que vous voulez construire';
  },

  step(dt) {
    if (!IN.tch) return; if (this.hold && performance.now() > this.hold) this.paint();
    if (this.grab && this.mv) { const A = this.area(), g = this.grab, v = 420 * dt, e = 46, x = g.x < A.l + e ? 1 : g.x > A.r - e ? -1 : 0, y = g.y < A.t + e ? 1 : g.y > A.b + 20 ? -1 : 0; if (x || y) panPx(x * v, y * v); this.drag(); } if (this.at && !this.grab) { const s = scrOf(this.at); IN.x = s.x; IN.y = s.y; } if (this.fix?.gone || this.fix?.L && !S.segs.has(this.fix.id)) this.at = this.fix = null;
  },
  draw() {
    const H = $('#hnd'), E = $('#act'), k = TOOL.k, base = IN.tch && S?.started && !MENU.on && !UIHIDE.v, a = base && this.anchor(), s = a && scrOf(a); if (s && s.ok && s.x > -20 && s.x < innerWidth + 20 && s.y > 0 && s.y < innerHeight) { const up = s.y + 92 > this.area().b; H.hidden = false; H.classList.toggle('up', up); H.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px)`; } else H.hidden = true;
    const vis = base && (k !== 'select' || UI.cat && UI.cat !== 'plus') && !UI.sheet; if (!vis) { if (this.key) { this.key = ''; E.hidden = true; } return; } const n = TOOL.draft?.stops.length || 0, at = !!this.at, live = at || IN.painting, msg = live && this.msg || this.hint(), bad = live && this.bad && k !== 'doze' && k !== 'boom'; let ok = '', red = 0;
    if (at) ok = k === 'plop' ? 'Construire' : k === 'road' ? (TOOL.mode === 'up' ? (TOOL.hseg?.type === TOOL.road ? (RT[TOOL.road].nb ? '' : 'Inverser') : 'Transformer') : TOOL.mode === 'round' ? 'Créer' : TOOL.mode === 'curve' && TOOL.pts.length === 1 ? 'Fixer' : 'Construire') : k === 'line' || k === 'pipe' ? 'Poser' : k === 'doze' ? (red = 1, 'Démolir') : k === 'boom' ? (red = 1, 'Déclencher') : ''; else if (n > 1) ok = 'Terminer';
    const no = at && k !== 'plop' || TOOL.pts.length || n || k === 'doze', un = !at && !n && UNDO.length && PH.on, key = [msg, bad, ok, red, !!no, !!un, k === 'plop' && at, n > 0].join('|'); if (key === this.key) return; this.key = key; E.hidden = false; $('#aT').innerHTML = msg; E.classList.toggle('bad', !!bad); const O = $('#aOk'); O.hidden = !ok; O.textContent = ok; O.className = 'btn ' + (red ? 'red2' : 'sun') + (bad ? ' off' : ''); $('#aX').hidden = !no; $('#aU').hidden = !un; $('#aR').hidden = !(k === 'plop' && at); $('#aP').hidden = !n;
  }
};
const PITCH = [.5, .86, 1.42];
function initTouch(cv) {
  const H = $('#hnd'), I = { x: IC.x, u: IC.undo, r: svg('<path d="M20 12a8 8 0 1 1-2.500-5.800M20 3.500V8h-4.500"/>'), p: svg('<path d="M20 12H4M10 6l-6 6 6 6"/>') };
  $('#act').innerHTML = `<button id="aX" class="ab" aria-label="Abandonner">${I.x}</button><p id="aT" role="status"></p><button id="aP" class="ab" aria-label="Retirer le dernier arrêt">${I.p}</button><button id="aU" class="ab" aria-label="Annuler la dernière construction">${I.u}</button><button id="aR" class="ab" aria-label="Pivoter">${I.r}</button><button id="aOk" class="btn sun"></button>`; H.innerHTML = `<i></i><b>${svg('<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>')}</b>`; $('#tilt').innerHTML = svg('<path d="m12 3 8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9"/>');
  const T1 = (el, h) => el.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') TC.down(e, h); }); T1(cv, false); T1(H, true); for (const el of [cv, H]) el.addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); }, { passive: false }); document.addEventListener('focusout', () => setTimeout(layout, 80)); addEventListener('pagehide', () => { if (S?.started) STORE.save('auto'); }); addEventListener('pointermove', e => TC.move(e)); addEventListener('pointerup', e => TC.end(e, false)); addEventListener('pointercancel', e => TC.end(e, true));
  $('#aOk').onclick = () => TC.ok(); $('#aX').onclick = () => TC.no(); $('#aU').onclick = () => undo(); $('#aP').onclick = () => TC.pop(); $('#aR').onclick = () => { TOOL.rot += Math.PI / 4; SND.play('click'); }; $('#tilt').onclick = () => { const i = PITCH.findIndex(p => p > CAM.tpitch + .08); CAM.tpitch = PITCH[i < 0 ? 0 : i]; CAM.orbit = false; SND.play('click'); };
  for (const t of ['pointerup', 'click', 'touchend']) addEventListener(t, () => S?.started && SND.wake(), { passive: true }); addEventListener('contextmenu', e => { if (IN.tch && !/INPUT|TEXTAREA/.test(e.target.tagName)) e.preventDefault(); }); document.addEventListener('visibilitychange', () => { const c = SND.ctx; if (!c) return; if (document.visibilityState === 'hidden') c.suspend(); else c.resume(); }); layout(true);
}
