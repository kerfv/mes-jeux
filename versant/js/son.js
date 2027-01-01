// Son : tout est synthetise (vent, neige, chocs, avalanche, musique qui s'anime avec la vitesse).
import { clamp } from './noyau.js';
const hz = n => 440 * 2 ** ((n - 69) / 12), GAMME = [84, 86, 88, 91, 93, 96, 98, 100, 103, 105, 108];
const ACC = [[57, 64, 69, 72, 76], [53, 60, 67, 69, 76], [48, 60, 64, 67, 74], [55, 62, 67, 71, 74], [53, 60, 65, 69, 72], [55, 62, 67, 71, 74], [52, 59, 64, 67, 71], [57, 64, 69, 72, 76]]; // deux phrases de quatre accords
export class Son {
  constructor() { this.on = false; this.coupe = false; this.mus = true; try { this.coupe = localStorage.getItem('versant.muet') === '1'; this.mus = localStorage.getItem('versant.musique') !== '0'; } catch {} }
  start(ctx) {
    if (this.on) { this.c.resume?.(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A && !ctx) return; const c = this.c = ctx || new A(); this.on = true; const m = this.m = c.createGain(); m.gain.value = this.coupe ? 0 : .8; const cp = c.createDynamicsCompressor(); cp.threshold.value = -16; cp.ratio.value = 6; m.connect(cp).connect(c.destination); const fx = this.fx = c.createGain(); fx.gain.value = 2.3; fx.connect(m); // les bruitages passent devant le vent et la musique
    const n = c.sampleRate * 3, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let q = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; q = q * .96 + w * .04; d[i] = w * .35 + q * 2.4; } for (let i = 0; i < 4000; i++) d[i] = d[i] * (i / 4000) + d[n - 4000 + i] * (1 - i / 4000); this.b = b;
    const voie = (type, f, Q) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.loopEnd = 3 - 4000 / c.sampleRate; const l = c.createBiquadFilter(); l.type = type; l.frequency.value = f; l.Q.value = Q; const g = c.createGain(); g.gain.value = 0; s.connect(l).connect(g).connect(m); s.start(0, Math.random() * 2); return { l, g }; };
    this.vent = voie('bandpass', 400, .6); this.neige = voie('highpass', 1800, .3); this.carre = voie('bandpass', 2600, .8); this.gronde = voie('lowpass', 95, .9); this.souf = voie('bandpass', 700, .5); this.musique();
  }
  muet() { this.coupe = !this.coupe; try { localStorage.setItem('versant.muet', this.coupe ? '1' : '0'); } catch {} if (this.on) this.m.gain.setTargetAtTime(this.coupe ? 0 : .8, this.c.currentTime, .05); return this.coupe; }
  chant(v) { this.mus = v; try { localStorage.setItem('versant.musique', v ? '1' : '0'); } catch {} if (this.on) this.bm.gain.setTargetAtTime(v ? 1 : 0, this.c.currentTime, .15); }
  pause(p) { if (this.on) p ? this.c.suspend() : this.c.resume(); }
  maj(sp, sol, skid, phi, jeu, turbo = 0, aval = 0) {
    if (!this.on) return; const t = this.c.currentTime, k = clamp(sp / 34), s = (p, v) => p.setTargetAtTime(v, t, .07);
    s(this.vent.l.frequency, 260 + 950 * k + 500 * turbo); s(this.vent.g.gain, jeu ? .04 + .30 * k * k + .12 * turbo : .04); s(this.neige.g.gain, sol ? .05 * clamp(sp / 9) : 0); s(this.carre.g.gain, sol ? clamp(skid * 1.4 + Math.abs(phi) * .22) * .30 * clamp(sp / 10) : 0); s(this.carre.l.frequency, 1500 + 1800 * k); s(this.gronde.g.gain, aval * .95); s(this.gronde.l.frequency, 70 + 80 * aval); s(this.souf.g.gain, aval * aval * .3);
    this.ryt.gain.setTargetAtTime(jeu ? clamp((sp - 9) / 17) * .62 + turbo * .2 + (aval > .02 ? .12 : 0) : 0, t, .5); this.arp.gain.setTargetAtTime(jeu ? .55 + .45 * k : .8, t, .5); this.filtre.frequency.setTargetAtTime(1300 + (jeu ? 1700 * k + 1600 * turbo : 0), t, .3);
  }
  // f0 vers f1 en d secondes, a partir de dl secondes
  coup(f0, f1, d, v, type = 'sine', dl = 0) { if (!this.on) return; const c = this.c, t = c.currentTime + dl, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(this.fx); o.start(t); o.stop(t + d + .02); }
  note(n, d, v, type = 'triangle', dl = 0) { this.coup(hz(n), hz(n), d, v, type, dl); }
  souffle(f, d, v, dl = 0, f1 = f * .3, type = 'lowpass') { if (!this.on) return; const c = this.c, t = c.currentTime + dl, s = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.b; l.type = type; l.frequency.setValueAtTime(f, t); l.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); s.connect(l).connect(g).connect(this.fx); s.start(t, Math.random() * 2, d + .05); }
  pose(i) { this.coup(120, 42, .22, clamp(i / 12) * .5); this.souffle(1400, .4, .2 + clamp(i / 12) * .5); }
  chute() { this.coup(150, 36, .4, .7); this.souffle(1100, 1.1, .8); }
  figure(n) { [0, 4, 7, 12, 16].slice(0, 2 + Math.min(3, Math.floor(n))).forEach((s, i) => this.note(72 + s, .35, .11, 'triangle', i * .065)); }
  porte() { this.note(81, .18, .08); this.note(88, .25, .07, 'triangle', .07); }
  or(n) { const m = GAMME[Math.min(n, GAMME.length - 1)]; this.note(m, .2, .1); this.note(m + 12, .12, .04, 'sine', .03); }
  cristal() { [72, 79, 84, 88, 91, 96].forEach((n, i) => { this.note(n, .9 - i * .06, .08, 'sine', i * .07); this.note(n + 12, .5, .03, 'triangle', i * .07 + .02); }); }
  turbo() { this.souffle(400, .75, 1.3, 0, 4600, 'bandpass'); this.coup(110, 440, .5, .16, 'sawtooth'); }
  plein() { this.note(76, .14, .07); this.note(83, .3, .08, 'triangle', .09); }
  bip(go) { go ? (this.note(84, .6, .16, 'square'), this.note(72, .6, .16, 'triangle')) : this.note(72, .16, .15, 'square'); }
  mission() { [79, 83, 86, 91].forEach((n, i) => this.note(n, .4, .1, 'triangle', i * .085)); }
  niveau() { [60, 64, 67, 72, 76].forEach((n, i) => { this.note(n, .3, .1, 'sawtooth', i * .11); }); [60, 67, 72, 76, 79].forEach(n => { this.note(n, 1.5, .07, 'sawtooth', .58); this.note(n + 12, 1.5, .04, 'triangle', .58); }); }
  achat() { this.note(88, .1, .1); this.note(93, .35, .12, 'triangle', .08); this.souffle(5000, .08, .2, 0, 3000, 'highpass'); }
  refus() { this.note(55, .14, .1, 'square'); this.note(51, .2, .1, 'square', .12); }
  englouti() { this.souffle(900, 2.4, .55, 0, 90); this.coup(70, 28, 1.6, .36); }
  public() { for (let i = 0; i < 90; i++) this.souffle(1800 + Math.random() * 1600, .04, .34 * (1 - i / 130), Math.random() * 2.6, 1200, 'bandpass'); this.souffle(900, 2.2, .3, .05, 1500, 'bandpass'); }
  musique() { // nappe, arpege, basse et batterie a 120 battements par minute ; la rythmique entre avec la vitesse
    const c = this.c, G = v => { const g = c.createGain(); g.gain.value = v; return g; }, tout = this.bm = G(this.mus ? 1 : 0); tout.connect(this.m); const nappe = G(.2), lp = this.filtre = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; nappe.connect(lp).connect(tout); const arp = this.arp = G(.8), da = c.createDelay(1), fb = G(.4); da.delayTime.value = .375; const ba = G(.27); arp.connect(ba); ba.connect(tout); ba.connect(da); da.connect(fb).connect(da); const re = G(.6); da.connect(re).connect(tout);
    const ryt = this.ryt = G(0); ryt.connect(tout); const lb = c.createBiquadFilter(); lb.type = 'lowpass'; lb.frequency.value = 620; lb.Q.value = 3; lb.connect(ryt); let k = 0, t = c.currentTime + .15;
    const ton = (f, s, d, v, type, vers, att = .005, f1) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, s); if (f1) o.frequency.exponentialRampToValueAtTime(f1, s + d * .6); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + att); g.gain.exponentialRampToValueAtTime(.001, s + d); o.connect(g).connect(vers); o.start(s); o.stop(s + d + .02); };
    const bruit = (s, d, v, type, f) => { const o = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(); o.buffer = this.b; l.type = type; l.frequency.value = f; g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.001, s + d); o.connect(l).connect(g).connect(ryt); o.start(s, Math.random() * 2, d + .03); };
    const mesure = () => { const a = ACC[k % 8], T = t; for (const n of a.slice(0, 4)) for (const de of [-5, 5]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = de; g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(.055, T + .7); g.gain.setValueAtTime(.055, T + 3.4); g.gain.linearRampToValueAtTime(0, T + 4.6); o.connect(g).connect(nappe); o.start(T); o.stop(T + 4.7); }
      for (let i = 0; i < 16; i++) { if ((i * 5 + (k >> 1) * 3) % 8 < 5) ton(hz(a[(i * 2 + k) % 5] + 12), T + i * .25, .5, .34, 'triangle', arp); const root = a[0] - 24 + ((i % 8) === 6 ? 7 : (i % 8) === 3 ? 12 : 0); if (i % 4 !== 1) ton(hz(root + 12), T + i * .25, .24, .30, 'sawtooth', lb); if (i % 2) bruit(T + i * .25, .06, .16, 'highpass', 7500); else bruit(T + i * .25 + .125, .03, .05, 'highpass', 8500); }
      for (let i = 0; i < 8; i++) { ton(150, T + i * .5, .24, .66, 'sine', ryt, .002, 42); if (i % 2) { bruit(T + i * .5, .16, .34, 'bandpass', 1900); ton(210, T + i * .5, .1, .16, 'triangle', ryt, .002, 150); } } if (k % 4 === 3) for (let i = 0; i < 4; i++) bruit(T + 3.5 + i * .125, .1, .16 + i * .06, 'bandpass', 1500 + i * 350); t += 4; k++; };
    this.tour = () => { while (t < c.currentTime + 2.2) mesure(); }; this.tour(); if (c.startRendering) { while (t < c.length / c.sampleRate) mesure(); } else setInterval(() => { if (c.state !== 'running') return; if (t < c.currentTime) t = c.currentTime + .1; this.tour(); }, 800);
  }
}
