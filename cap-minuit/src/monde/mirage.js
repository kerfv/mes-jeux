// Mirage : un boulevard de lumières planté au milieu du désert.
import { boite, capsule, ellipse, cercle, doux, bruit } from '../outils.js';
import { L } from './plan.js';
import * as K from './monuments.js';
const LX = 1750, LZ = -250; // le lac et son île en palmier
const palme = (x, z) => { let m = capsule(x, z, LX - 640, LZ, LX + 520, LZ, 42); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const a = LX - 150 + i * 150; m = Math.max(m, capsule(x, z, a, LZ, a + 170, LZ + s * (430 - i * 62), 34)); } return m; };
const lac = (x, z) => ellipse(x, z, LX, LZ, 1050, 760, 0.05), bassin = (x, z) => boite(x, z, -230, 640, 95, 160, 40);
const ville = (x, z) => 1 - Math.hypot(x / 4300, z / 4700);
const D = (x, z) => Math.hypot((x + 620) / 520, (z + 1150) / 620);
const monts = (x, z) => { const R = Math.hypot(x, z); return R < 5600 ? 0 : 560 * doux(5700, 7600, R) * (0.2 + 1.1 * bruit(x / 1100 + 9, z / 1100)); };
const dunes = (x, z) => (ville(x, z) > -0.02 ? 0 : 62 * doux(-0.02, -0.14, ville(x, z)) * (0.2 + 0.9 * bruit(x / 600, z / 600 + 3)) * (1 - Math.abs(Math.sin((x + 130 * Math.sin(z / 380) + z * 0.3) / 150))));

export default {
  id: 'mirage', nom: 'Mirage', phrase: 'Un boulevard de lumières en plein désert', graine: 777, palmeraie: true, vignette: [300, 0],
  leds: [[0, 0, 0], [1, 0.94, 0.84], [0.1, 0.9, 0.85], [0.7, 0.15, 1], [1, 0.08, 0.05], [0.15, 0.3, 1], [1, 0.62, 0.1], [1, 0.12, 0.42]],
  depart: { p: [160, 170, 3700], cap: [-0.02, 0, -1] }, frole: { p: [100, 150, 2500], cap: [0, 0, -1] },
  terre: (x, z) => Math.max(Math.min(-lac(x, z), -bassin(x, z)), palme(x, z)),
  sable: (x, z) => doux(0.06, -0.05, ville(x, z) + (bruit(x / 500, z / 500) - 0.5) * 0.1), vert: (x, z) => (palme(x, z) > 0 ? 0.6 : 0.08), relief: (x, z) => Math.max(monts(x, z), dunes(x, z)) * (z > 2700 ? doux(350, 1300, Math.abs(x - 1500)) : 1), rive: 3400, jardin: (x, z) => Math.hypot(x, z) < 2600,
  aeroport: { x: 1500, z: 2700, dir: -Math.PI / 2 - 0.0, long: 2600, larg: 60 },
  routes: [
    { p: [[40, 3.6, 4600], [20, 3.6, 2500], [0, 3.6, 900], [0, 3.6, -600], [30, 3.6, -2200], [0, 3.6, -4400]], l: 42, lampe: L.or, voitures: 3, pas: 28, reserve: 10 },
    { p: [[-1250, 12, 7800], [-1200, 12, 3500], [-1220, 13, 800], [-1240, 13, -1200], [-1150, 12, -3500], [-1300, 12, -7800]], l: 34, voitures: 1.9 },
    { p: [[-7800, 9, 2100], [-4200, 9, 2000], [-1220, 8, 1950], [40, 9, 1900], [700, 9, 1800], [900, 9, 1300], [2300, 9, 900], [4300, 9, 700], [7800, 9, 800]], l: 28, voitures: 1.3 },
    { p: [[-7800, 9, -2400], [-4000, 9, -2300], [-1190, 7, -2350], [30, 9, -2380], [1500, 9, -2100], [4200, 9, -2000], [7800, 9, -2300]], l: 28, voitures: 1.3 },
    { p: [[560, 7, -250], [860, 9, -250], [1120, 9, -250], [1700, 5, -250], [2240, 5, -250]], l: 18, lampe: L.blanc },
  ],
  quartiers: [
    { nom: 'La palme', dedans: (x, z) => palme(x, z) > -5, cx: LX, cz: LZ, rayon: [700, 480], bloc: [44, 50], rue: 11, hauteur: (x, z, r) => r.entre(6, 10), styles: [3], piscines: 0.7, maison: 27, trafic: 0.3, lampe: L.chaud, pasLampe: 30, palmiers: 0.8 },
    ...[[-42, -430, -20], [64, 20, 470]].map(([cx, x0, x1]) => ({ nom: 'Le boulevard', dedans: (x, z) => x > x0 && x < x1 && Math.abs(z) < 3300, cx, cz: 0, rayon: [460, 3300], bloc: [112, 104], rue: 20, trafic: 2.2, pasLampe: 26, tailleLampe: 12, lampe: L.or, melange: 0.3, palmiers: 0.7, piscines: 0.5, eclat: 1.4, styles: [1, 4, 0, 1], couronnes: [7, 6, 3, 4, 5, 2, 6, 1, 7], hauteur: (x, z, r) => (Math.abs(x) < 200 ? r.entre(74, 175) : r.entre(40, 150)), parc: 0.05 })),
    { nom: 'Les tours', dedans: (x, z) => D(x, z) < 1.4 && x < -200, cx: -640, cz: -1150, rayon: [700, 850], bloc: [70, 74], rue: 18, trafic: 2.2, pasLampe: 30, tailleLampe: 10, melange: 0.4, eclat: 1.2, styles: [2, 0, 4, 2, 1], couronnes: [1, 6, 2, 5, 3, 1], hauteur: (x, z, r) => 60 + 270 * Math.exp(-(D(x, z) ** 2) * 1.2) * r.entre(0.45, 1.1), parc: 0.06 },
    { nom: 'Rive du lac', dedans: (x, z) => lac(x, z) < -20 && lac(x, z) > -520 && x > 500, cx: 1750, cz: -250, rayon: [1600, 1350], bloc: [80, 84], trafic: 1.4, eclat: 1.15, melange: 0.35, palmiers: 0.5, styles: [1, 1, 2, 4], couronnes: [0, 2, 5, 1, 6], hauteur: (x, z, r) => (r.chance(0.5) ? r.entre(60, 180) : r.entre(18, 45)), parc: 0.1 },
    { nom: 'La ville', dedans: (x, z) => ville(x, z) > 0.03, cx: 0, cz: 0, rayon: [4300, 4700], bloc: [104, 170], rue: 14, trafic: 0.9, pasLampe: 52, hauteur: (x, z, r) => (r.chance(0.12) ? r.entre(18, 50) : r.entre(5, 9)), styles: [3, 3, 0], couronnes: [0, 0, 0, 7], piscines: 0.35, maison: 38, detail: 4200, parc: 0.06 },
  ],
  loin: { n: 5000, r0: 3000, r1: 9000, c: [L.sodium, L.sodium, L.blanc], densite: (x, z) => (ville(x, z) > 0 ? 1 : 0.05) },
  monuments(p, M) {
    p.limiter(800, 330, 250, 50); p.limiter(-330, 1560, 210, 45); p.limiter(330, 2350, 190, 40);
    K.sphere(p, 760, 330, 84); K.pyramide(p, M, -330, 1560, 170, 118); K.aiguille(p, M, -560, -700, 760, 1, [1, 0.94, 0.82]); K.grandeRoue(p, M, 380, -760, 0.1, 80, [1, 0.35, 0.6]); this.cadre = K.cadre(p, M, 330, 2350, 0.1, 104, 155); K.jumelles(p, M, 300, 1180, Math.PI / 2, 230, 124, 7, [1, 0.12, 0.42]); K.arche(p, M, -330, -1850, 1.45, 190, 82, 6, [1, 0.62, 0.15]); K.stade(p, M, -1720, 700, 0.2, [1, 0.5, 0.1]); K.arene(p, M, 560, -1500, 0.4, [1, 0.6, 0.1], [1, 0.1, 0.4]); K.marina(p, M, 1180, 180, 0.6, 4, 150);
    p.reserver(-230, 640, 190); K.fontaines(p, -230, 640, 250, Math.PI / 2); for (const [x, z, c, f] of [[-90, 1100, [1, 0.4, 0.7], 0], [100, -300, [0.4, 0.7, 1], 1.1], [-100, -1300, [1, 0.7, 0.3], 2.3], [110, 2000, [0.7, 0.4, 1], 3.6], [560, -1500, [1, 0.6, 0.2], 4.7]]) K.projecteur(p, x, 40, z, c, f, 1100, 1, 0.6);
    K.dirigeable(p, [[200, 320, 2300], [450, 350, 900], [600, 380, -700], [100, 360, -2300], [-200, 340, -1700], [-150, 330, 300]], 'MIRAGE : TOUT EST PERMIS, SURTOUT VOLER');
  },
  decor(p, r) {
    // campements et montgolfières dans le désert
    for (let i = 0; i < 26; i++) { const a = r() * 6.28, R = r.entre(5000, 6300), x = Math.cos(a) * R, z = Math.sin(a) * R, y = p.sol(x, z); if (p.libre(x, z)) continue; p.lampe(x, y + 6, z, [1, 0.45, 0.12], 150, 0.1, 0.5); p.lampe(x, y + 3, z, [1, 0.6, 0.2], 14, 0.1, 2); for (let k = 0; k < 9; k++) { const b = (k / 9) * 6.28, X = x + Math.cos(b) * 34, Z = z + Math.sin(b) * 34, Y = p.sol(X, Z); p.M.tour(X, Y - 2, Z, [[7, 0], [6, 5], [0.1, 10]], 6, [1, 0.72, 0.45], 0.7); p.lampe(X, Y + 6, Z, L.chaud, 9, 0, 0.7); } }
    const tissus = [[1, 0.35, 0.12], [1, 0.62, 0.15], [0.95, 0.2, 0.4], [0.3, 0.55, 1], [0.75, 0.3, 1]];
    for (const [i, [x, h, z]] of [[-5300, 150, 2700], [-4350, 190, 1300], [-5400, 120, 300], [-4300, 230, -500], [-3500, 170, -3500], [-2300, 210, -3700], [-3300, 180, 3300], [-1700, 220, 4700], [1700, 190, -4100], [2900, 240, -3600], [3900, 200, 2900], [-5000, 260, 4100]].entries()) { const y = p.sol(x, z) + h, c = tissus[i % 5], d = tissus[(i + 2) % 5]; p.M.tour(x, y, z, [[3, 0], [9, 9], [15, 20], [17.5, 30], [16, 40], [10, 48], [0.1, 51]], 16, c, 1.05); p.M.tour(x, y + 25.5, z, [[17.3, 0], [18, 3], [17.9, 7], [17.3, 10]], 16, d, 1.5); for (const q of [-1, 1]) p.M.poutre([x + q * 1.6, y - 8, z], [x + q * 3, y + 1, z], 0.2, [0.5, 0.4, 0.3], 0.5, 3); p.M.boite(x, y - 11, z, 4, 3.6, 4, [0.45, 0.26, 0.12], 0.6); p.lampe(x, y + 2, z, [1, 0.6, 0.2], 26, 0.2, 1.4); p.lampe(x, y + 26, z, c, 100, 0, 0.3); p.solide(x, y - 11, z, 0, 30, 60, 30, 1); }
    const noms = ['PALACE', 'LE SULTAN', 'OASIS', 'DUNES D’OR', 'CASINO', 'ROYAL', 'SCORPION', 'LA ROSE', 'JACKPOT', 'SIROCCO'], cs = [L.or, L.rose, L.cyan, L.rouge, L.violet, L.menthe];
    for (let i = 0; i < 40; i++) { const z = 3100 - i * 158, s = i % 2 ? 1 : -1; K.enseigne(p, s * 44, r.entre(22, 46), z, 0, 40, r.entre(9, 14), noms[i % 10], cs[i % 6]); if (i % 3 === 0) K.ecran(p, s * 58, r.entre(30, 48), z - 60, (s * Math.PI) / 2, r.entre(34, 54), r.entre(18, 30), (i / 3) % 4); }
    for (let i = 0; i < 900; i++) { const a = r() * 6.28, R = r.entre(4600, 6200), x = Math.cos(a) * R, z = Math.sin(a) * R; if (r.chance(0.3)) p.arbres.push(x, p.sol(x, z), z, r.entre(0.3, 0.6)); }
    for (let i = 0; i < 24; i++) { const x = r.entre(800, 2700), z = r.entre(-950, 450); if (this.terre(x, z) < -45) p.bateaux.push([x, z, r() * 6.3, r.entre(0.8, 1.5), r.chance(0.5) ? 1 : 0]); }
  },
  etoiles: [[-330, 82, -1850], [330, 72, 2350], [300, 112, 1180], [760, 172, 330], [-330, 150, 1560], [-560, 785, -700], [-230, 44, 640], [380, 196, -760], [-1720, 44, 700], [1750, 45, -250], [0, 34, -900], [1500, 90, 3950]],
  courses: [
    { nom: 'Le grand boulevard', niveau: 1, texte: 'Tout droit au-dessus des casinos, retour par le lac.', anneaux: [[20, 120, 3100], [10, 88, 2350], [0, 76, 1600], [0, 72, 800], [0, 72, 0], [10, 76, -800], [40, 90, -1600], [260, 120, -2350], [900, 140, -2300], [1500, 120, -1750], [1900, 90, -1000], [1750, 75, -300], [1650, 95, 500], [1350, 130, 1150]] },
    { nom: 'Le cadre d’or', niveau: 2, texte: 'Passe dans le cadre, frôle la boule, tourne autour de la flèche.', anneaux: [[620, 120, 3400], [430, 80, 2800], [330, 72, 2350], [150, 76, 1850], [10, 80, 1300], [40, 90, 750], [370, 110, 480], [600, 120, 20], [480, 110, -400], [100, 100, -620], [-280, 110, -940], [-640, 125, -1150], [-900, 125, -820], [-800, 115, -430], [-420, 100, -260], [0, 95, 60]] },
    { nom: 'Rase-dunes', niveau: 3, texte: 'Le désert au ras du sable, puis l’arche.', anneaux: [[-2600, 160, 4300], [-3700, 80, 4000], [-4500, 55, 3000], [-4900, 52, 1800], [-4900, 52, 500], [-4650, 55, -800], [-4100, 60, -2000], [-3200, 70, -2800], [-2200, 90, -2900], [-1500, 90, -2500], [-900, 88, -2060], [-330, 82, -1850], [250, 84, -1700], [700, 110, -1950]] },
  ],
  balade: [[180, 210, 2900], [90, 190, 1900], [180, 190, 800], [120, 200, -200], [90, 200, -1400], [500, 240, -2300], [1500, 230, -1900], [2300, 200, -900], [1900, 190, 200], [1150, 210, 900], [900, 230, 2000], [600, 230, 3000]],
  approche: { nom: 'Piste 36', texte: 'Un atterrissage entre les dunes et les casinos.' },
};
