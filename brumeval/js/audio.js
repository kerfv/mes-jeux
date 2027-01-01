/* Brumeval — musique générative et bruitages, tout en WebAudio. */
const Son = {
  on: 1, vol: .6, ctx: null, season: 0, era: 1, night: 0,
  start() {
    if (this.ctx) { this.ctx.resume?.(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { this.ctx = new C(); } catch { return; }
    const x = this.ctx; this.out = x.createGain(); this.out.gain.value = this.on ? this.vol : 0; const cp = x.createDynamicsCompressor(); this.out.connect(cp).connect(x.destination);
    const len = x.sampleRate * 2.4, ir = x.createBuffer(2, len, x.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2.6; } this.rev = x.createConvolver(); this.rev.buffer = ir; const rg = x.createGain(); rg.gain.value = .5; this.rev.connect(rg).connect(this.out);
    const nb = this.nb = x.createBuffer(1, x.sampleRate * 2, x.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const w = x.createBufferSource(); w.buffer = nb; w.loop = true; const f = x.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380; this.wind = x.createGain(); this.wind.gain.value = .035; w.connect(f).connect(this.wind).connect(this.out); w.start(); const lf = x.createOscillator(), lg = x.createGain(); lf.frequency.value = .07; lg.gain.value = 160; lf.connect(lg).connect(f.frequency); lf.start();
    this.next = x.currentTime + .4; this.step = 0; this.tm = setInterval(() => this.sched(), 120);
  },
  set(on, vol) { this.on = on; if (vol !== undefined) this.vol = vol; if (this.ctx) this.out.gain.setTargetAtTime(on ? this.vol : 0, this.ctx.currentTime, .08); },
  tone(f, t, d, v, type = 'sine', wet = .5, a = .005) { const x = this.ctx, o = x.createOscillator(), g = x.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(this.out); if (wet) { const w = x.createGain(); w.gain.value = wet; g.connect(w).connect(this.rev); } o.start(t); o.stop(t + d + .05); return o; },
  noise(t, d, v, f0, f1, q = 1) { const x = this.ctx, s = x.createBufferSource(); s.buffer = this.nb; const f = x.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); const g = x.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f).connect(g).connect(this.out); s.start(t, Math.random()); s.stop(t + d); },
  sched() { // boîte à musique lente, accords différents selon la saison
    const x = this.ctx; if (!this.on || x.state !== 'running') { this.next = x.currentTime + .2; return; } const beat = [.42, .4, .46, .54][this.season];
    const PR = [[[0, 4, 7, 11], [5, 9, 12, 16], [9, 12, 16, 19], [7, 11, 14, 17]], [[0, 4, 7, 14], [7, 11, 14, 16], [5, 9, 12, 14], [2, 5, 9, 12]], [[9, 12, 16, 19], [5, 9, 12, 16], [0, 4, 7, 11], [4, 7, 11, 14]], [[9, 12, 16, 23], [2, 5, 9, 16], [5, 9, 12, 19], [4, 8, 11, 14]]][this.season];
    while (this.next < x.currentTime + .5) { const s = this.step++, t = this.next, bar = Math.floor(s / 8), ch = PR[bar % 4], root = 196 * (bar % 32 > 23 ? 1.122 : 1), F = n => root * 2 ** (n / 12); if (s % 8 === 0) { for (const n of ch.slice(0, 3)) this.tone(F(n), t, beat * 9, .022, 'triangle', .9, 1.1); this.tone(F(ch[0] - 12), t, beat * 6, .055, 'sine', .2, .05); }
      const rest = this.night > .6 ? .5 : .3; if (Math.random() > rest || s % 8 === 0) { const n = ch[Math.floor(Math.random() * 4)] + 12 * (Math.random() < .35 ? 2 : 1); this.tone(F(n), t, 1.6, .05, 'sine', .7); this.tone(F(n) * 3.01, t, .22, .012, 'sine', .3); } if (this.era >= 3 && s % 4 === 2) this.noise(t, .05, .018, 5200, 3000, 3); if (this.era >= 4 && s % 8 === 4) this.tone(F(ch[0]) / 2, t, .12, .03, 'square', .3);
      if (this.season < 2 && this.night < .4 && Math.random() < .03) for (let i = 0; i < 3; i++) this.tone(2300 + Math.random() * 900, t + i * .11, .08, .012, 'sine', .8); this.next += beat; }
  },
  fx(k) { if (!this.ctx || !this.on || this.ctx.state !== 'running') return; const t = this.ctx.currentTime; switch (k) {
    case 'clic': this.tone(720, t, .07, .05, 'triangle', .1); break; case 'pose': this.noise(t, .16, .35, 420, 120, 1.2); this.tone(110, t, .2, .22, 'sine', .1); break;
    case 'fini': [523, 659, 784].forEach((f, i) => this.tone(f, t + i * .08, .5, .07, 'triangle', .5)); break; case 'non': this.tone(196, t, .16, .08, 'square', .1); this.tone(174, t + .1, .2, .08, 'square', .1); break;
    case 'monte': [392, 523, 659, 784].forEach((f, i) => this.tone(f, t + i * .07, .6, .06, 'triangle', .6)); break; case 'brume': this.noise(t, 1.5, .14, 300, 1900, .7); [659, 988, 1319].forEach((f, i) => this.tone(f, t + .25 + i * .13, 1.3, .035, 'sine', .9)); break;
    case 'cloche': [587, 880, 1174].forEach(f => this.tone(f, t, 2.2, .06, 'sine', .9)); break; case 'mal': this.tone(220, t, .9, .09, 'triangle', .6); this.tone(207, t + .18, 1.1, .09, 'triangle', .6); break;
    case 'quete': [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, t + i * .09, .8, .055, 'sine', .7)); break; case 'arrive': this.tone(880, t, .3, .04, 'sine', .5); this.tone(1174, t + .1, .4, .04, 'sine', .5); break;
    case 'ere': [262, 330, 392, 523, 659, 784, 1047].forEach((f, i) => { this.tone(f, t + i * .12, 2, .07, 'triangle', .9); this.tone(f / 2, t + i * .12, 1.6, .05, 'sine', .6); }); break; } },
};
