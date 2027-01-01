// Sauvegarde : copie immediate dans le navigateur, et copie durable dans l'espace prive du joueur quand la page y a acces.
import { fusion } from './progres.js';
export const lire = (k, d) => { try { return JSON.parse(localStorage.getItem('versant.' + k)) ?? d; } catch { return d; } };
export const ecrire = (k, v) => { try { localStorage.setItem('versant.' + k, JSON.stringify(v)); } catch {} };
const clair = o => JSON.parse(JSON.stringify(o));

export class Sauvegarde {
  constructor(progres, surMaj) { this.p = progres; this.surMaj = surMaj; this.doc = null; this.lu = false; this.dernier = ''; this.occupe = false; this.essais = 0; }
  garde() { const D = this.p.D; ecrire('progres', D); ecrire('temps', D.temps); ecrire('total', D.total); this.pousse(); }
  async ouvre() {
    try { const c = window.claude; if (!c?.use) return; const [db, user] = await Promise.all([c.use('db'), c.use('user')]); const id = await user?.id?.(); if (!db || !id) return; this.doc = db.doc(`data/users/${id}/progres`); await this.lit(); } catch (e) { console.warn('Sauvegarde en ligne indisponible', e?.message || e); }
  }
  // on n'ecrit jamais avant d'avoir lu une reponse venue du serveur
  async lit() {
    let s; try { s = await this.doc.get(); } catch { s = null; } if (!s || s.metadata?.fromCache) { if (this.essais++ < 6) setTimeout(() => this.lit().catch(() => {}), 4000 * this.essais); return; }
    const loin = s.exists ? clair(s.data()) : null; this.dernier = loin ? JSON.stringify(fusion(loin, loin)) : ''; this.lu = true; if (loin) { const avant = JSON.stringify(this.p.D); this.p.charge(fusion(this.p.D, loin)); if (JSON.stringify(this.p.D) !== avant) { ecrire('progres', this.p.D); this.surMaj?.(); } } this.pousse();
  }
  pousse() { if (!this.lu || !this.doc) return; clearTimeout(this.t); this.t = setTimeout(() => this.ecrit(), 1200); }
  async ecrit() { if (this.occupe) { this.encore = true; return; } const D = clair(this.p.D), j = JSON.stringify(fusion(D, D)); if (j === this.dernier) return; this.occupe = true; try { await this.doc.set(JSON.parse(j)); this.dernier = j; this.rate = 0; } catch (e) { if ((this.rate = (this.rate || 0) + 1) < 4) this.encore = true; } this.occupe = false; if (this.encore) { this.encore = false; clearTimeout(this.t); this.t = setTimeout(() => this.ecrit(), 3000 * (1 + (this.rate || 0))); } }
}
