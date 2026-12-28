// Formules (coûts, prix, bonus). Aucune dépendance au rendu.
import { CONFIG as C, TOUS_PLATS } from './config.js';

export const difficulte = (s) => C.pays[s.pays].difficulte;
export const coutUnite = (s, k) => { const o = C.objets[k]; return Math.round(o.achat.base * Math.pow(o.achat.x, s.objets[k].n - o.debut) * difficulte(s)); };
export const coutNiveau = (s, k) => { const o = C.objets[k]; return Math.round(o.niveau.base * Math.pow(o.niveau.x, s.objets[k].l) * difficulte(s)); };
export const maxUnites = (s, k) => C.objets[k].max[s.etape - 1];
export const maxNiveau = (s) => C.niveauxParEtape * s.etape;
export const coutPlat = (s, id) => Math.round(TOUS_PLATS[id].cout * difficulte(s));
export const coutNiveauPlat = (s, id) => Math.max(C.platNiveauCoutMin, Math.round(coutPlat(s, id) * C.platNiveau.base * Math.pow(C.platNiveau.x, s.plats[id] || 0)));
export const coutEtape = (s, n) => Math.round(C.etapes[n - 1].cout * difficulte(s));
export const paysSuivants = (s) => s.pays < C.pays.length - 1 && !s.finMonde ? [s.pays + 1] : C.pays.map((_, i) => i).slice(1);
export const coutVoyage = (s, i) => Math.round(s.finMonde ? C.pays[C.pays.length - 1].cout * Math.pow(C.apresEspace.coutX, s.voyages - C.pays.length + 2) : C.pays[i].cout);
export const bonusVoyage = (s, i) => (s.finMonde ? C.apresEspace.bonus : C.pays[i].bonus);

export const multNiveauPlat = (l) => { let m = 1 + C.platNiveau.bonus * l; for (const p in C.platNiveau.paliers) if (l >= +p) m *= C.platNiveau.paliers[p]; return m; };
export function prixPlat(s, id) {
  const p = TOUS_PLATS[id];
  if (p.secret) { let m = 0; for (const k in s.plats) m = Math.max(m, TOUS_PLATS[k].prix * multNiveauPlat(s.plats[k])); return m * C.prixSecret; }
  return p.prix * multNiveauPlat(s.plats[id] || 0);
}

// Tous les bonus permanents et temporaires, détaillés pour pouvoir les afficher.
export function bonusDetail(s) {
  const o = s.objets, B = C.objets;
  return {
    'Pays visités': s.bonusPays,
    'Étoiles': 1 + s.etoiles * C.etoile.ventes,
    'Recettes de la carte': 1 + Object.keys(s.plats).length * C.bonusRecette,
    'Recettes secrètes': 1 + s.secrets.length * C.bonusSecret,
    'Décoration': 1 + o.deco.n * B.deco.bonusUnite + o.deco.l * B.deco.bonus,
    'Tables': 1 + o.table.l * B.table.bonus,
    'Habitués': 1 + amitieTotale(s) * C.bonusAmitie,
    'Trophées de duel': 1 + s.trophees * C.duel.bonus,
    'Succès': 1 + Object.keys(s.succes).length * C.bonusSucces,
    'Série de sourires': 1 + Math.min(C.serie.max, s.serie * C.serie.gain),
  };
}
export const multVentes = (s) => Object.values(bonusDetail(s)).reduce((a, b) => a * b, 1);
export const niveauAmitie = (c) => C.paliersAmitie.filter((p) => c >= p).length;
export const amitieTotale = (s) => C.habitues.reduce((a, h) => a + niveauAmitie(s.coeurs[h.id] || 0), 0);

export function format(v) {
  if (!isFinite(v)) return '∞';
  if (v < 1000) return String(Math.floor(v));
  let i = 0; while (v >= 999.5 && i < C.unites.length - 1) { v /= 1000; i++; }
  const t = v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2);
  return t.replace('.', ',').replace(/,0+$/, '') + C.unites[i];
}
export const euros = (v) => format(v) + ' €';
