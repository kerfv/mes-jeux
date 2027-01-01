// Port-Jade : un détroit entre des collines, des tours serrées et des néons partout.
import { cercle, boite, capsule, ellipse, doux, bruit } from '../outils.js';
import { L } from './plan.js';
import * as K from './monuments.js';
const nord = (x) => -420 + 90 * Math.sin(x / 620) + 40 * Math.sin(x / 230 + 2) + 260 * Math.exp(-(((x - 250) / 420) ** 2)) - 500 * doux(1300, 2300, x) - 260 * doux(-1500, -2600, x);
const sud = (x) => 760 + 80 * Math.sin(x / 540 + 1) + 40 * Math.sin(x / 210) + 500 * doux(1700, 3200, Math.abs(x + 200));
const ile = (x, z) => Math.min(z - sud(x), 4300 - z + 200 * Math.sin(x / 700), 4300 - Math.abs(x + 200));
const terminal = (x, z) => boite(x, z, 3650, 330, 1520, 330, 40), port = (x, z) => boite(x, z, -2700, -560, 520, 300, 30);
const ilots = (x, z) => Math.max(ellipse(x, z, -4600, 1400, 700, 420, 0.4), ellipse(x, z, -3900, 2900, 500, 380, -0.5), cercle(x, z, 2050, 420, 150), ellipse(x, z, 5600, 2700, 700, 500, 0.3));
const RN = (x) => doux(-4300, -6600, x), arete = (x, z) => 400 * Math.exp(-(((z - 2650) / 640) ** 2)) * doux(3900, 2600, Math.abs(x + 200)) * (0.45 + 0.8 * bruit(x / 820 + 5, z / 1400));
const D = (x, z) => Math.hypot((x - 80) / 900, (z + 780) / 420), I = (x, z) => Math.hypot((x + 100) / 1250, (z - 1060) / 300);

export default {
  id: 'port-jade', nom: 'Port-Jade', phrase: 'Un port entre les collines, des néons partout', graine: 888, vignette: [0, 300],
  leds: [[0, 0, 0], [0.92, 0.95, 1], [0.1, 1, 0.55], [0.85, 0.15, 1], [1, 0.1, 0.12], [0.1, 0.55, 1], [1, 0.62, 0.12], [1, 0.12, 0.5]],
  depart: { p: [2300, 210, 180], cap: [-1, 0, 0.02] }, frole: { p: [1900, 170, 900], cap: [-1, 0, -0.42] },
  terre: (x, z) => Math.max(nord(x) - z, ile(x, z), terminal(x, z), port(x, z), ilots(x, z)),
  vert: (x, z) => (ilots(x, z) > 0 || z > 1500 ? 0.95 : z < -4800 ? 0.95 : 0.1),
  relief: (x, z) => { let h = 0; if (z > 1100 && z < 4600) h = arete(x, z) * doux(1150, 1900, z) * doux(4400, 3600, z); if (z < -4300) h = 620 * RN(z) * (0.35 + 0.95 * bruit(x / 1300, z / 1300)); const q = ellipse(x, z, -4600, 1400, 700, 420, 0.4), s = ellipse(x, z, -3900, 2900, 500, 380, -0.5), t = ellipse(x, z, 5600, 2700, 700, 500, 0.3); return Math.max(h, q > 0 ? q * 0.45 : 0, s > 0 ? s * 0.5 : 0, t > 0 ? t * 0.4 : 0) * (0.8 + 0.4 * bruit(x / 160, z / 160)); },
  aeroport: { x: 3650, z: 330, dir: Math.PI, long: 2600, larg: 60 },
  routes: [
    { p: [[-1650, 9, -2600], [-1680, 12, -1500], [-1700, 40, -800], [-1720, 62, -300], [-1740, 66, 200], [-1760, 62, 700], [-1740, 34, 1100], [-1500, 10, 1420]], l: 30, voitures: 1.6, vide: (x, z) => Math.abs(z - 170) < 370 },
    { p: [[-8100, 9, -2500], [-4500, 9, -2450], [-1650, 9, -2600], [500, 9, -2500], [2600, 9, -2650], [8100, 9, -2500]], l: 32, voitures: 1.7 },
    { p: [[-1500, 6, -760], [-900, 6, -640], [-300, 6, -420], [200, 6, -290], [720, 6, -420], [1300, 6, -700]], l: 22, lampe: L.blanc, voitures: 1.6, reserve: 8 },
    { p: [[-1700, 9, 1120], [-1000, 9, 930], [-300, 9, 940], [400, 9, 900], [1100, 9, 960], [1700, 9, 1100]], l: 24, voitures: 1.7, reserve: 8 },
    { p: [[700, 9, -8100], [650, 9, -5000], [560, 9, -3500], [500, 9, -2500], [460, 9, -1500]], l: 26, voitures: 1.3 },
    { p: [[1300, 7, -1300], [2000, 10, -900], [2500, 16, -350], [2560, 12, 100], [2700, 6, 420]], l: 22, lampe: L.blanc },
    { p: [[-1650, 10, -1500], [-2300, 9, -1150], [-2700, 7, -760]], l: 20 },
  ],
  quartiers: [
    { nom: 'Quais', dedans: (x, z) => terminal(x, z) > -5 || port(x, z) > -5 || cercle(x, z, 2050, 420, 150) > -5 },
    { nom: 'Pointe des néons', dedans: (x, z) => z < 100 && D(x, z) < 1.35, cx: 80, cz: -760, angle: 0.06, rayon: [1250, 700], bloc: [58, 66], rue: 15, pasLampe: 26, tailleLampe: 10, trafic: 3, melange: 0.4, eclat: 1.3, lampe: L.rose, styles: [3, 0, 4, 1, 2, 3], couronnes: [7, 3, 5, 2, 4, 6, 1, 7, 3], hauteur: (x, z, r) => 38 + 200 * Math.exp(-(D(x, z) ** 2) * 1.2) * r.entre(0.35, 1.15), parc: 0.03 },
    { nom: 'Rive sud', dedans: (x, z) => z > 100 && z < 1420 && Math.abs(x + 100) < 1900, cx: -100, cz: 1080, angle: -0.04, rayon: [1900, 420], bloc: [64, 60], rue: 16, pasLampe: 28, tailleLampe: 10, trafic: 2.6, melange: 0.35, eclat: 1.25, styles: [0, 2, 4, 1, 0], couronnes: [2, 5, 1, 3, 7, 4, 6, 5], hauteur: (x, z, r) => 60 + 270 * Math.exp(-(I(x, z) ** 2) * 1.2) * r.entre(0.45, 1.12), parc: 0.04 },
    { nom: 'Les hauteurs', dedans: (x, z) => z >= 1420 && z < 2050 && Math.abs(x + 100) < 2100, cx: -100, cz: 1720, angle: 0.1, rayon: [2100, 380], bloc: [60, 70], rue: 14, trafic: 0.8, eclat: 1.05, styles: [3, 1, 3], couronnes: [0, 0, 2, 6], hauteur: (x, z, r) => (r.chance(0.45) ? r.entre(50, 125) : 0), parc: 0.2 },
    { nom: 'Vieille ville', dedans: (x, z) => z < -350 && z > -4300 && Math.abs(x) < 4200, cx: 0, cz: -2300, angle: 0.03, rayon: [4200, 2100], bloc: [80, 96], rue: 15, trafic: 1.4, pasLampe: 38, melange: 0.3, eclat: 1.1, styles: [3, 3, 1, 0], couronnes: [0, 0, 7, 3, 5, 2], hauteur: (x, z, r) => (r.chance(0.16) ? r.entre(70, 150) : r.entre(20, 58)), parc: 0.07 },
    { nom: 'Faubourgs', dedans: (x, z) => z < -300, cx: 0, cz: -3000, rayon: [8000, 2600], bloc: [110, 150], trafic: 0.7, pasLampe: 60, styles: [3], hauteur: (x, z, r) => (z < -4600 ? 0 : r.chance(0.3) ? r.entre(18, 40) : r.entre(7, 13)), parc: 0.1 },
  ],
  loin: { n: 9000, r0: 4200, r1: 15000, c: [L.sodium, L.chaud, L.blanc, L.menthe], densite: (x, z) => (z < -3500 && z > -6200 ? 0.8 : z > 1500 ? 0.12 : 0.3) },
  monuments(p, M) {
    K.treillis(p, M, -820, -1520, 335); K.grandeRoue(p, M, 560, 815, -0.1, 58, [0.9, 0.5, 1]); K.jumelles(p, M, -420, 1040, 0, 330, 118, 5, [0.15, 0.55, 1]); K.aiguille(p, M, 150, 1120, 470, 2, [0.4, 1, 0.75]); K.aiguille(p, M, 40, -560, 380, 7, [1, 0.35, 0.6]); K.arche(p, M, 930, 1080, 0.1, 210, 78, 4, [1, 0.2, 0.15]); K.arene(p, M, 330, -165, 0.3, [1, 0.2, 0.5], [0.4, 1, 0.8]); K.stade(p, M, -1150, -2050, 0.2, [1, 0.25, 0.5]);
    K.port(p, M, -2700, -560, 0, 50, 14); for (let i = 0; i < 5; i++) K.portique(p, M, -3080 + i * 190, -285, Math.PI); K.paquebot(p, M, 700, 30, 0.1, 1); K.marina(p, M, 1500, -330, 0.3, 5, 200); K.marina(p, M, 1330, 700, 0, 5, 180); K.phare(p, M, 2050, 420);
    for (const [x, z, a, k] of [[-300, 260, 0.3, 1.5], [350, 420, 2.8, 1.3], [-900, 380, 0.1, 1.4], [1100, 260, 3.3, 1.6], [-1250, 60, 0.6, 1.2], [80, 90, 0.2, 1.1], [1700, 40, 2.6, 1.3], [-2400, 700, 0.5, 1.7]]) K.jonque(M, x, z, a, k);
    for (const [x, z, h, c, f] of [[-420, 1040, 340, [0.2, 1, 0.5], 0], [150, 1120, 380, [0.2, 0.7, 1], 1.4], [40, -560, 300, [1, 0.2, 0.6], 2.2], [930, 1080, 214, [1, 0.5, 0.15], 3.1], [-1000, 1050, 160, [0.3, 1, 0.6], 4.2]]) K.projecteur(p, x, h, z, c, f, 1400, 1.3, 0.22);
    K.dirigeable(p, [[-1200, 330, 250], [-200, 360, 200], [900, 340, 260], [1500, 380, 500], [600, 370, 400], [-700, 350, 420]], 'PORT-JADE NE DORT JAMAIS');
  },
  decor(p, r) {
    K.suspendu(p, p.M, p.rubans[0].c, K.proche(p.rubans[0].c, -1740, 170), 760, 178); const mots = ['夜市', '茶楼', '麺', '電器', 'JADE', '光', '海鮮', 'KARAOKÉ', 'HÔTEL', '大酒店'], cs = [L.rose, L.cyan, L.or, L.rouge, L.menthe, L.violet];
    for (let i = 0; i < 90; i++) { const x = r.entre(-900, 1050), z = r.entre(-1150, -330); if (p.terre(x, z) < 20) continue; const X = Math.round(x / 73) * 73 + 5; K.enseigne(p, X, r.entre(16, 44), z, r.chance(0.5) ? 0.06 : 0.06 + Math.PI / 2, 26, r.entre(14, 26), mots[i % 10], cs[(i * 7) % 6], true); }
    for (let i = 0; i < 10; i++) { const x = -1000 + i * 220; K.ecran(p, x, r.entre(40, 90), 842 + 60 * Math.sin(x / 540 + 1), 0, r.entre(24, 40), r.entre(30, 60), i % 4); } K.ecran(p, 250, 62, -268, 0.1, 60, 34, 1); K.ecran(p, 640, 58, -400, -0.4, 44, 50, 2);
    for (let i = 0; i < 40; i++) { const x = r.entre(-3500, 2500), z = r.entre(-300, 900); if (this.terre(x, z) < -60) p.bateaux.push([x, z, r.chance(0.5) ? 0.1 : 3.2, r.entre(0.9, 2), r.chance(0.6) ? 1 : 0]); }
  },
  etoiles: [[930, 104, 1080], [-1740, 26, 170], [-420, 180, 1040], [-820, 362, -1520], [560, 148, 815], [2050, 78, 420], [150, 498, 1120], [-1150, 44, -2050], [-300, 45, 260], [-600, 455, 2650], [40, 408, -560], [3250, 85, 95]],
  courses: [
    { nom: 'Le détroit', niveau: 1, texte: 'Un aller-retour entre les deux rives.', anneaux: [[2300, 150, 160], [1500, 110, 220], [700, 85, 300], [-150, 75, 330], [-950, 85, 260], [-1450, 120, 60], [-2150, 140, 40], [-2500, 150, 550], [-2100, 140, 1020], [-1300, 120, 640], [-500, 90, 560], [300, 80, 590], [1100, 90, 480], [1900, 140, 60]] },
    { nom: 'Ruelles de néon', niveau: 2, texte: 'Plein cœur de la pointe, entre les enseignes.', anneaux: [[1250, 130, 60], [850, 95, -360], [560, 72, -700], [180, 66, -900], [-220, 66, -760], [-560, 74, -960], [-560, 96, -1380], [-150, 90, -1560], [330, 82, -1330], [720, 78, -1000], [1080, 84, -760], [1450, 110, -480], [1750, 140, 20]] },
    { nom: 'La crête', niveau: 3, texte: 'Sous le pont, puis par-dessus la montagne.', anneaux: [[300, 80, 180], [-500, 45, 220], [-1200, 26, 200], [-1735, 24, 180], [-2300, 40, 260], [-2750, 90, 800], [-2700, 190, 1500], [-2350, 330, 2150], [-1650, 470, 2650], [-800, 500, 2700], [100, 470, 2600], [900, 390, 2250], [1500, 270, 1700], [1720, 170, 1150], [1450, 100, 560], [800, 70, 380]] },
  ],
  balade: [[1700, 200, 250], [900, 180, 300], [0, 175, 260], [-900, 190, 230], [-1500, 260, 60], [-2400, 240, 300], [-2300, 250, 1000], [-1500, 270, 520], [-500, 190, 520], [500, 180, 560], [1500, 200, 620], [2100, 215, 480]],
  approche: { nom: 'Piste 27', texte: 'Une piste au milieu de l’eau. Reste bien dans l’axe.' },
};
