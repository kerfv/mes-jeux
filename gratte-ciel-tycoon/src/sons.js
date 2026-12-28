// Tous les sons et la musique sont synthétisés : aucun fichier audio.
const GAMME = [0, 2, 4, 7, 9]; // pentatonique : ça sonne toujours juste
const note = (n, base = 261.63) => base * 2 ** ((Math.floor(n / 5) * 12 + GAMME[((n % 5) + 5) % 5]) / 12);
export class Sons {
  constructor() { this.actif = true; this.musique = true; this.serie = 0; this.tSerie = 0; }
  demarrer() { // appelé au premier geste du joueur
    if (this.c) { if (this.c.state === 'suspended') this.c.resume().catch(() => {}); return; }
    try {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = (this.c = new A()); this.sortie = c.createGain(); const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; this.sortie.connect(comp).connect(c.destination); this.sfx = c.createGain(); this.sfx.connect(this.sortie); this.mus = c.createGain(); this.mus.connect(this.sortie);
      const e = (this.echo = c.createDelay(1)); e.delayTime.value = 0.27; const g = c.createGain(); g.gain.value = 0.28; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2200; e.connect(f).connect(g).connect(e); g.connect(this.sortie);
      const n = c.sampleRate, b = (this.bruitB = c.createBuffer(1, n, n)), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.regler(); this.tM = c.currentTime + 0.3; this.pas = 0; c.resume?.().catch(() => {});
    } catch { this.c = null; }
  }
  regler() { if (!this.c) return; this.sfx.gain.value = this.actif ? 0.85 : 0; this.mus.gain.value = this.musique ? 0.34 : 0; }
  pause(o) { if (this.c) (o ? this.c.suspend() : this.c.resume()).catch(() => {}); }
  ton(f, t = 0, d = 0.15, v = 0.2, type = 'sine', glisse = 0, echo = 0, sortie = this.sfx) {
    if (!this.c) return; const c = this.c, T = c.currentTime + t, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, T); if (glisse) o.frequency.exponentialRampToValueAtTime(Math.max(20, glisse), T + d); g.gain.setValueAtTime(0.0001, T); g.gain.exponentialRampToValueAtTime(v, T + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, T + d); o.connect(g).connect(sortie); if (echo && this.actif) { const e = c.createGain(); e.gain.value = echo; g.connect(e).connect(this.echo); } o.start(T); o.stop(T + d + 0.03);
  }
  bruit(t = 0, d = 0.3, v = 0.3, f = 800, type = 'lowpass', f2 = 0) { if (!this.c) return; const c = this.c, T = c.currentTime + t, s = c.createBufferSource(), g = c.createGain(), q = c.createBiquadFilter(); s.buffer = this.bruitB; s.loop = true; q.type = type; q.frequency.setValueAtTime(f, T); if (f2) q.frequency.exponentialRampToValueAtTime(f2, T + d); g.gain.setValueAtTime(v, T); g.gain.exponentialRampToValueAtTime(0.0001, T + d); s.connect(q).connect(g).connect(this.sfx); s.start(T, Math.random()); s.stop(T + d + 0.02); }
  jouer(n, x = 0) {
    if (!this.c || !this.actif) return; const N = note;
    switch (n) {
      case 'clic': { const t = this.c.currentTime; this.serie = t - this.tSerie < 0.5 ? Math.min(14, this.serie + 1) : 0; this.tSerie = t; const f = N(5 + (this.serie % 10)); this.ton(f, 0, 0.09, 0.13, 'triangle'); this.ton(f * 2, 0.03, 0.12, 0.06); break; }
      case 'niveau': { const f = N(4 + Math.floor(x / 7)); this.ton(f, 0, 0.12, 0.13, 'triangle'); this.ton(f * 1.5, 0.05, 0.16, 0.12, 'triangle', 0, 0.2); break; }
      case 'palier': [0, 2, 4, 5, 7].forEach((k, i) => { this.ton(N(5 + k), i * 0.07, 0.3, 0.14, 'triangle', 0, 0.4); this.ton(N(10 + k), i * 0.07, 0.2, 0.05, 'sine', 0, 0.4); }); break;
      case 'grue': this.ton(130, 0, 0.5, 0.05, 'sawtooth', 90); this.bruit(0, 0.35, 0.03, 1200, 'bandpass'); break;
      case 'pose': this.ton(120, 0, 0.32, 0.75, 'sine', 38); this.bruit(0, 0.22, 0.5, 700, 'lowpass', 90); this.bruit(0.02, 0.5, 0.1, 2600, 'highpass'); this.ton(N(3 + (x % 5)), 0.1, 0.25, 0.1, 'triangle', 0, 0.3); break;
      case 'parfait': [5, 7, 9, 12].forEach((k, i) => this.ton(N(k + x), i * 0.055, 0.35, 0.15, 'triangle', 0, 0.5)); break;
      case 'rate': this.ton(220, 0, 0.2, 0.1, 'triangle', 150); break;
      case 'non': this.ton(180, 0, 0.09, 0.1, 'square', 150); break;
      case 'asc': this.ton(N(x), 0, 0.3, 0.13, 'triangle', 0, 0.35); this.ton(N(x + 5), 0, 0.15, 0.05, 'sine', 0, 0.35); break;
      case 'argent': for (let i = 0; i < 5; i++) this.ton(1400 + i * 260 + Math.random() * 80, i * 0.035, 0.1, 0.07, 'triangle'); break;
      case 'evt': [7, 9, 7, 12].forEach((k, i) => this.ton(N(k), i * 0.1, 0.22, 0.13, 'square', 0, 0.3)); break;
      case 'rare': [5, 7, 10, 12, 14, 17].forEach((k, i) => { this.ton(N(k), i * 0.09, 0.5, 0.13, 'triangle', 0, 0.6); this.ton(N(k) * 2.005, i * 0.09, 0.4, 0.05, 'sine', 0, 0.6); }); break;
      case 'manager': [5, 5, 9].forEach((k, i) => this.ton(N(k), i * 0.11, 0.24, 0.14, 'triangle', 0, 0.3)); break;
      case 'succes': [[5, 7, 9], [7, 9, 12]].forEach((a, i) => a.forEach((k) => this.ton(N(k), i * 0.18, 0.5, 0.1, 'triangle', 0, 0.4))); break;
      case 'tonnerre': this.bruit(0, 2, 0.5, 260, 'lowpass', 50); this.bruit(0, 0.12, 0.25, 3000, 'highpass'); break;
      case 'reparer': this.ton(500, 0, 0.08, 0.1, 'square', 1300); this.ton(N(10), 0.08, 0.2, 0.12, 'triangle', 0, 0.3); break;
      case 'artifice': this.bruit(0, 0.5, 0.2, 1500, 'lowpass', 120); this.bruit(0.15, 0.6, 0.05, 5000, 'highpass'); break;
      case 'onglet': this.ton(620, 0, 0.05, 0.06, 'triangle', 760); break;
      case 'ville': [0, 2, 4, 5, 7, 9, 10, 12].forEach((k, i) => this.ton(N(3 + k), i * 0.12, 0.7, 0.13, 'triangle', 0, 0.6)); break;
    }
  }
  // Musique douce générée : accords, basse et petites notes ; plus calme la nuit et dans l'espace.
  maj(nuit, esp) {
    if (!this.c || !this.musique || this.c.state !== 'running') { if (this.c) this.tM = Math.max(this.tM || 0, this.c.currentTime + 0.1); return; }
    const c = this.c, tempo = 0.29 + nuit * 0.05 + esp * 0.06; if (this.tM < c.currentTime) this.tM = c.currentTime + 0.05;
    while (this.tM < c.currentTime + 0.25) {
      const t = this.tM - c.currentTime, p = this.pas++, m = Math.floor(p / 16), A = [[0, 4, 7, 11], [-3, 0, 4, 7], [5, 9, 12, 16], [7, 11, 14, 17], [0, 4, 7, 14], [-3, 4, 7, 12], [2, 5, 9, 12], [7, 11, 12, 16]][m % 8], b = 130.81, f = (n) => b * 2 ** (n / 12), s = p % 16;
      if (s === 0) for (const n of A) this.ton(f(n + 12), t, tempo * 15, 0.055, 'sine', 0, 0.15, this.mus); if (s === 0 || s === 6 || s === 10) this.ton(f(A[0] - 12), t, tempo * 3.4, 0.24, 'triangle', 0, 0, this.mus);
      if (Math.random() < (s % 2 ? 0.2 : 0.42) - nuit * 0.1) this.ton(f(A[Math.floor(Math.random() * 4)] + (Math.random() < 0.5 ? 24 : 12)), t, 0.5, 0.075, 'triangle', 0, 0.5, this.mus);
      this.tM += tempo * (s % 2 ? 0.92 : 1.08);
    }
  }
}
