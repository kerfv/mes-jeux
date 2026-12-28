// Sauvegarde qui ne plante jamais : si le navigateur bloque le stockage, on garde la partie en mémoire.
const CLE = 'gratte-ciel-tycoon-v1', REGL = 'gratte-ciel-tycoon-reglages';
let memoire = {}, bloque = false;
const lire = (k) => { try { const v = window.localStorage.getItem(k); return v ?? memoire[k] ?? null; } catch { bloque = true; return memoire[k] ?? null; } };
const ecrire = (k, v) => { memoire[k] = v; try { window.localStorage.setItem(k, v); bloque = false; return true; } catch { bloque = true; return false; } };
export const stockageBloque = () => bloque;
export function charger() { try { const t = lire(CLE); return t ? JSON.parse(t) : null; } catch { return null; } }
export function sauver(etat) { etat.dernier = Date.now(); try { return ecrire(CLE, JSON.stringify(etat)); } catch { return false; } }
export const chargerReglages = () => { try { return JSON.parse(lire(REGL) || '{}') || {}; } catch { return {}; } };
export const sauverReglages = (r) => { try { ecrire(REGL, JSON.stringify(r)); } catch { /* tant pis */ } };
export function exporter(etat) { etat.dernier = Date.now(); const o = new TextEncoder().encode(JSON.stringify(etat)); let s = ''; for (const b of o) s += String.fromCharCode(b); return 'GCT1.' + btoa(s); }
export function importer(code) {
  const t = String(code).replace(/\s+/g, ''); if (!t) throw new Error('Le code est vide.'); if (!t.startsWith('GCT1.')) throw new Error('Ce code ne vient pas de Gratte-Ciel Tycoon.');
  let e; try { const s = atob(t.slice(5)); e = JSON.parse(new TextDecoder().decode(Uint8Array.from(s, (c) => c.charCodeAt(0)))); } catch { throw new Error('Code incomplet ou abîmé. Copie-le en entier.'); }
  if (!e || typeof e !== 'object' || !Array.isArray(e.etages)) throw new Error('Cette partie est illisible.'); return e;
}
