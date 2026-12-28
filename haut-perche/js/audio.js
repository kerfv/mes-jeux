// ===== Son : tout est synthétisé, aucun fichier =====
let AC, gM, gS, beat = 0, mTimer;
function audioOn() {
  if (AC) { AC.resume().catch(() => { }); return; } try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  gM = AC.createGain(); gS = AC.createGain(); const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2200; gM.connect(f).connect(AC.destination); gS.connect(AC.destination); volumes(); mTimer = setInterval(musicTick, 105);
}
function volumes() { if (AC) { gM.gain.value = OPT.music * .35; gS.gain.value = OPT.sfx * .5; } }
function tone(f, t, d, v, type = 'sine', out = gS, slide) { if (!AC || AC.state != 'running') return; const o = AC.createOscillator(), g = AC.createGain(), a = AC.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, a); if (slide) o.frequency.exponentialRampToValueAtTime(slide, a + d); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v, a + Math.min(.02, d / 4)); g.gain.exponentialRampToValueAtTime(.0005, a + d); o.connect(g).connect(out); o.start(a); o.stop(a + d + .02); }
let nBuf; function noise(t, d, v, freq, out = gS, to) { // souffle filtré : tonnerre, déclic, percussions
  if (!AC || AC.state != 'running') return; if (!nBuf) { nBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const c = nBuf.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = Math.random() * 2 - 1; }
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(), a = AC.currentTime + t; s.buffer = nBuf; s.loop = true; f.type = freq > 1500 ? 'highpass' : 'lowpass'; f.frequency.setValueAtTime(freq, a); if (to) f.frequency.exponentialRampToValueAtTime(to, a + d); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v, a + Math.min(.03, d / 5)); g.gain.exponentialRampToValueAtTime(.0005, a + d); s.connect(f).connect(g).connect(out); s.start(a); s.stop(a + d + .02);
}
const mid = n => 440 * Math.pow(2, (n - 69) / 12);
const SFX = {
  tap: [[620, 0, .07, .3]], place: [[220, 0, .1, .6, 'triangle'], [330, .05, .1, .4]], no: [[200, 0, .16, .35, 'triangle', 150]], cash: [[880, 0, .1, .3], [1320, .07, .22, .3]], pay: [[520, 0, .12, .3], [390, .1, .2, .3]], level: [[523, 0, .16, .4, 'triangle'], [659, .1, .16, .4, 'triangle'], [784, .2, .16, .4, 'triangle'], [1047, .3, .45, .4, 'triangle']],
  wish: [[1047, 0, .12, .25], [1319, .08, .12, .25], [1568, .16, .35, .25]], bell: [[784, 0, .4, .4], [622, .3, .6, .4]], fly: [[180, 0, .9, .25, 'triangle', 520]], alarm: [[900, 0, .2, .3, 'square', 600], [900, .25, .2, .3, 'square', 600]], baby: [[620, 0, .3, .22, 'triangle', 880], [820, .34, .4, .2, 'triangle', 540], [640, .85, .5, .2, 'triangle', 480]]
};
const NSE = { thunder: [[0, 1.8, .8, 420, 60], [.25, 1.3, .5, 180, 50]], boom: [[0, .5, .35, 900, 90]], shutter: [[0, .04, .3, 4000], [.07, .05, .25, 3200]] };
function sfx(n) { (SFX[n] || []).forEach(a => { const [f, t, d, v, ty, sl] = a; tone(f, t, d, v, ty, gS, sl); }); (NSE[n] || []).forEach(([t, d, v, f, to]) => noise(t, d, v, f, gS, to)); }
function voice(s) { // charabia, plus grave ou plus aigu selon la voix choisie et l'âge
  if (!s) return; const v = s.look && s.look.voice, k = [.66, 1, 1.42, .8][v] || 1, age = { enfant: 1.45, ado: 1.12, senior: .86 }[s.age] || 1, b = (170 + (s.id.charCodeAt(s.id.length - 1) * 17 % 90)) * k * age, ty = v == 3 ? 'square' : 'triangle', a = v == 3 ? .05 : .12; for (let i = 0; i < 4; i++) tone(b * rnd(.85, 1.3), i * .1, .09, a, ty, gS, v == 3 ? 0 : b * rnd(.8, 1.3));
}
// note jouée par un personnage : plus le niveau est haut, moins il y a de fausses notes
function note(l, k) {
  const sc = [60, 62, 64, 67, 69, 72, 74, 76], n = pick(sc) + (Math.random() > .5 + l * .05 ? 1 : 0); if (k == 'tambour') { const r = Math.random(); r < .4 ? tone(110, 0, .16, .5, 'sine', gS, 48) : r < .7 ? noise(0, .1, .22, 1800) : noise(0, .05, .14, 6000); return; }
  if (k == 'violon') { tone(mid(n + 7), 0, .42, .07, 'sawtooth'); tone(mid(n + 7) * 1.004, 0, .42, .05, 'sawtooth'); } else if (k == 'guitare') [-12, -5, 0].forEach((d, i) => { tone(mid(n + d), i * .025, .6, .12, 'triangle'); tone(mid(n + d) * 2, i * .025, .14, .03, 'square'); }); else if (k == 'voix') tone(mid(n), 0, .34, .16, 'triangle', gS, mid(n) * rnd(.97, 1.06)); else if (k == 'basse') { tone(mid(n - 24), 0, .22, .4, 'triangle'); Math.random() < .5 && noise(0, .05, .12, 5000); } else tone(mid(n), 0, .5, .22, 'triangle');
}
// Morceaux : accords, tempo (en pas de 105 ms), couleur du son
const TUNES = [
  { n: 'Nuages', s: 4, w: 'triangle', c: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59], [53, 57, 60, 67], [55, 59, 62, 65]] },
  { n: 'Bossa du ponton', s: 3, w: 'triangle', bass: [0, 3, 4, 7], c: [[50, 53, 57, 60], [55, 59, 62, 65], [48, 52, 55, 59], [45, 49, 52, 55]] },
  { n: 'Boîte à musique', s: 3, w: 'sine', hi: 1, c: [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]] },
  { n: 'Soirée disco', s: 2, w: 'sawtooth', drum: 1, bass: [0, 2, 4, 6], c: [[45, 48, 52, 57], [50, 53, 57, 60], [43, 47, 50, 55], [48, 52, 55, 59]] },
  { n: 'Nuit étoilée', s: 6, w: 'sine', c: [[49, 56, 60, 63], [46, 53, 56, 61], [42, 49, 53, 58], [44, 51, 56, 60]] }
];
let mStep = 0; function musicTick() {
  if (!AC || AC.state != 'running' || !OPT.music || document.hidden) return; const T = TUNES[OPT.tune] || TUNES[0]; if (mStep++ % T.s) return; const c = T.c[(beat / 8 | 0) % T.c.length], b = beat % 8, L = T.s * .105;
  if (b == 0 && !T.hi) c.forEach((n, i) => tone(mid(n), i * .03, L * 7.6, T.w == 'sawtooth' ? .05 : .16, T.w, gM)); if ((T.bass || [0, 5]).includes(b)) tone(mid(c[0] - 12), 0, T.drum ? .2 : .7, .4, 'sine', gM); if (T.drum) { b % 2 ? noise(0, .04, .1, 6000, gM) : tone(120, 0, .14, .6, 'sine', gM, 45); if (b % 4 == 2) noise(0, .11, .2, 1700, gM); }
  if (T.hi) tone(mid(c[[0, 2, 1, 3, 2, 1, 3, 2][b]] + 12), 0, .9, .2, 'sine', gM); else if (Math.random() < .55) tone(mid(pick(c) + 12 * (Math.random() < .4 ? 2 : 1)), b % 2 ? .05 : 0, .8, .18, 'sine', gM); beat++;
}
