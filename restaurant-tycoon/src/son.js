// Tous les sons sont fabriqués par le navigateur : aucun fichier audio.
const PAYS = {
  ville: { bpm: 96, acc: [[0, 4, 7, 11], [9, 12, 16, 19], [2, 5, 9, 12], [7, 11, 14, 17]], onde: 'triangle' }, france: { bpm: 132, acc: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]], onde: 'sawtooth', valse: 1 },
  italie: { bpm: 118, acc: [[0, 3, 7], [5, 8, 12], [7, 11, 14], [0, 3, 7]], onde: 'triangle', valse: 1 }, japon: { bpm: 78, acc: [[0, 5, 7], [3, 7, 10], [5, 10, 12], [0, 7, 12]], onde: 'sine' },
  mexique: { bpm: 112, acc: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]], onde: 'triangle' }, espace: { bpm: 70, acc: [[0, 7, 11, 14], [3, 10, 14, 17], [-2, 5, 9, 14], [0, 7, 12, 16]], onde: 'sine' },
};
export class Son {
  constructor(regl) { this.g = regl; this.c = null; this.piece = 0; this.der = {}; this.pays = 'ville'; }
  reveiller() {
    if (!this.c) { try { this.c = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; } const c = this.c; this.m = c.createDynamicsCompressor(); this.m.connect(c.destination); this.v = c.createGain(); this.v.gain.value = 0.55; this.v.connect(this.m); this.mu = c.createGain(); this.mu.gain.value = 0; this.mu.connect(this.m); const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.bruitB = b; this.reglages(); this.boucle(); }
    if (this.c.state === 'suspended') this.c.resume().catch(() => {});
  }
  reglages() { if (!this.c) return; this.v.gain.setTargetAtTime(this.g.son ? 0.55 : 0, this.c.currentTime, 0.05); this.mu.gain.setTargetAtTime(this.g.musique ? 0.16 : 0, this.c.currentTime, 0.3); }
  dormir() { this.c?.suspend?.().catch(() => {}); }
  note(f, t = 0, d = 0.2, v = 0.2, onde = 'sine', vers, dest) { const c = this.c; if (!c) return; const o = c.createOscillator(), g = c.createGain(), a = c.currentTime + t; o.type = onde; o.frequency.setValueAtTime(f, a); if (vers) o.frequency.exponentialRampToValueAtTime(vers, a + d); g.gain.setValueAtTime(0.0001, a); g.gain.exponentialRampToValueAtTime(v, a + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, a + d); o.connect(g); g.connect(dest || this.v); o.start(a); o.stop(a + d + 0.03); }
  bruit(t, d, v, f, q = 1, type = 'bandpass', vers) { const c = this.c; if (!c) return; const s = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(), a = c.currentTime + t; s.buffer = this.bruitB; s.loop = true; k.type = type; k.frequency.setValueAtTime(f, a); if (vers) k.frequency.exponentialRampToValueAtTime(vers, a + d); k.Q.value = q; g.gain.setValueAtTime(0.0001, a); g.gain.exponentialRampToValueAtTime(v, a + Math.min(0.03, d * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, a + d); s.connect(k); k.connect(g); g.connect(this.v); s.start(a, Math.random() * 0.5); s.stop(a + d + 0.03); }
  jouer(n, o = {}) {
    if (!this.c || !this.g.son || this.c.state !== 'running') return; const t = this.c.currentTime, mini = { vente: 0.05, coupe: 0.12, cuisson: 0.25, pret: 0.12, chantier: 0.09, commande: 0.1 }[n] || 0.03; if (t - (this.der[n] || 0) < mini) return; const ecart = t - (this.der[n] || 0); this.der[n] = t; const N = (a, ...r) => this.note(a, ...r);
    switch (n) {
      case 'vente': { this.piece = ecart < 1.6 ? Math.min(12, this.piece + 1) : 0; const G = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28], f = 880 * Math.pow(2, G[this.piece] / 12); N(f, 0, 0.12, 0.13, 'triangle'); N(f * 1.5, 0.055, 0.32, 0.14, 'triangle'); N(f * 3, 0.055, 0.18, 0.03); break; }
      case 'clic': N(520, 0, 0.06, 0.1, 'triangle', 700); break;
      case 'commande': N(660, 0, 0.09, 0.1, 'triangle'); N(880, 0.07, 0.12, 0.1, 'triangle'); break;
      case 'achat': N(220, 0, 0.16, 0.24, 'triangle', 520); N(784, 0.09, 0.14, 0.12, 'triangle'); N(1047, 0.16, 0.26, 0.12, 'triangle'); this.bruit(0, 0.09, 0.14, 900, 0.8); break;
      case 'refus': N(200, 0, 0.12, 0.12, 'triangle', 150); break;
      case 'plat': [523, 659, 784, 1047, 1319].forEach((f, i) => N(f, i * 0.07, 0.35, 0.11, 'triangle')); break;
      case 'coupe': for (let i = 0; i < 3; i++) this.bruit(i * 0.11, 0.05, 0.07, 2400, 1.5); break;
      case 'cuisson': this.bruit(0, 0.9, 0.05, 5200, 0.6, 'highpass'); break;
      case 'pret': N(1568, 0, 0.5, 0.08); N(2093, 0.01, 0.4, 0.05); break;
      case 'flambee': this.bruit(0, 1, 0.5, 300, 0.7, 'lowpass', 1800); this.bruit(0.05, 0.6, 0.2, 2500, 0.5, 'highpass'); [659, 880, 1319].forEach((f, i) => N(f, 0.1 + i * 0.07, 0.4, 0.1, 'triangle')); break;
      case 'mecontent': N(330, 0, 0.22, 0.1, 'triangle', 240); N(247, 0.16, 0.3, 0.1, 'triangle', 170); break;
      case 'content': N(988, 0, 0.08, 0.035); N(1319, 0.06, 0.12, 0.035); break;
      case 'etoile': [784, 988, 1175, 1568, 1976, 2349].forEach((f, i) => N(f, i * 0.09, 0.7, 0.1, 'triangle')); break;
      case 'fanfare': [[523, 0], [523, 0.13], [523, 0.26], [698, 0.4], [880, 0.62], [784, 0.82], [1047, 1.02]].forEach(([f, a]) => { N(f, a, a > 0.9 ? 1 : 0.24, 0.13, 'triangle'); N(f / 2, a, a > 0.9 ? 1 : 0.24, 0.1, 'sawtooth'); }); break;
      case 'chantier': N(140, 0, 0.12, 0.3, 'triangle', 70); this.bruit(0, 0.12, 0.22, 700, 0.7); break;
      case 'chat': N(620, 0, 0.16, 0.12, 'triangle', 880); N(880, 0.15, 0.3, 0.12, 'triangle', 520); for (let i = 0; i < 10; i++) this.bruit(0.5 + i * 0.05, 0.035, 0.05, 140, 1, 'lowpass'); break;
      case 'special': [880, 1109, 1319].forEach((f, i) => N(f, i * 0.09, 0.3, 0.09, 'triangle')); break;
      case 'pointe': for (let i = 0; i < 3; i++) { N(1175, i * 0.17, 0.12, 0.11, 'triangle'); N(1480, i * 0.17 + 0.07, 0.12, 0.1, 'triangle'); } break;
      case 'secret': [392, 494, 587, 740, 988, 1175, 1480].forEach((f, i) => N(f, i * 0.08, 0.8, 0.09, 'sine')); break;
      case 'scooter': N(90, 0, 0.7, 0.07, 'sawtooth', 190); break;
    }
  }
  boucle() { // petite musique d'ambiance, différente dans chaque pays
    let pas = 0, quand = this.c.currentTime + 0.2; const tour = () => {
      if (this.c.state === 'running' && this.g.musique) { if (quand < this.c.currentTime) quand = this.c.currentTime + 0.05; while (quand < this.c.currentTime + 0.35) { this.temps(pas++, quand - this.c.currentTime); quand += 60 / PAYS[this.pays].bpm / 2; } } setTimeout(tour, 120);
    }; tour();
  }
  temps(p, t) {
    const S = PAYS[this.pays], m = S.valse ? 6 : 8, i = p % m, a = S.acc[Math.floor(p / m) % S.acc.length], H = (n) => 261.6 * Math.pow(2, n / 12), d = this.mu, saw = S.onde === 'sawtooth' ? 0.28 : 1; if (i === 0) this.note(H(a[0] - 24), t, 0.7, 0.55, 'triangle', 0, d); if (!S.valse && i === 5) this.note(H(a[2] - 24), t, 0.4, 0.4, 'triangle', 0, d);
    if (S.valse ? i === 2 || i === 4 : i === 2 || i === 5 || i === 7) for (const n of a) this.note(H(n - (S.valse ? 0 : 0)), t, 0.32, 0.13 * saw, S.onde, 0, d);
    const h = Math.sin(p * 12.9898 + Math.floor(p / 64) * 4.1) * 43758.5453, r = h - Math.floor(h); if (r > (S.bpm < 80 ? 0.55 : 0.62)) this.note(H(a[Math.floor(r * 97) % a.length] + 12), t, S.bpm < 80 ? 1.4 : 0.5, 0.17 * (saw + 0.2), S.onde === 'sawtooth' ? 'triangle' : S.onde, 0, d);
  }
}
