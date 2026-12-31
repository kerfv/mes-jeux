// Cap Minuit : gratte-ciel au bord de la baie, îles à villas, longue plage et ponts illuminés.
import { cercle, boite, capsule, ellipse, ligne, doux } from '../outils.js';
import { L } from './plan.js';
import * as K from './monuments.js';
const cote = (z) => -480 + 110 * Math.sin(z / 850) + 50 * Math.sin(z / 310 + 1);
const plageX = (z) => 3300 + 120 * Math.sin(z / 1700);
const RIVIERE = [[-8200, 200], [-4600, 760], [-3300, 420], [-2300, 640], [-1500, 440], [-900, 560], [-200, 500]];
const ILES = [[500, -1300, 1150, -1300], [1550, -1260, 2150, -1290], [480, -1720, 1100, -1740], [1520, -1700, 2180, -1720], [700, -3150, 1500, -3200], [1200, -3900, 2000, -3850]];
const iles = (x, z) => Math.max(...ILES.map((i) => capsule(x, z, ...i, 105)));
const portIle = (x, z) => boite(x, z, 950, 620, 800, 190, 60);
const cle = (x, z) => ellipse(x, z, 1950, 4300, 760, 1200, 0.2);
const plage = (x, z) => Math.min(430 - Math.abs(x - plageX(z)), 3750 - z + 0.2 * Math.abs(x - 3300), z + 7600);
const sud = (x, z) => boite(x, z, -190, 250, 300, 40, 12, 0.12); // la jetée de la grande roue
const continent = (x, z) => Math.min(cote(z) - x, -ligne(x, z, RIVIERE, 42));
const D = (x, z) => Math.hypot((x + 880) / 430, (z + 180) / 780), B = (x, z) => Math.hypot((x + 830) / 330, (z - 1250) / 640);

export default {
  id: 'cap-minuit', nom: 'Cap Minuit', phrase: 'Gratte-ciel, baie et plages sans fin', graine: 1984, palmeraie: true,
  leds: [[0, 0, 0], [0.95, 0.97, 1], [0.2, 1, 0.78], [0.62, 0.22, 1], [1, 0.12, 0.08], [0.12, 0.35, 1], [1, 0.55, 0.12], [1, 0.2, 0.62]],
  depart: { p: [-150, 230, 1900], cap: [-0.35, 0, -1] },
  terre: (x, z) => Math.max(continent(x, z), iles(x, z), portIle(x, z), cle(x, z), plage(x, z), sud(x, z), cercle(x, z, -120, 1180, 120)),
  sable: (x, z) => Math.max(plage(x, z) > 0 ? doux(90, 130, 0) + (x > plageX(z) + 315 ? 1 : 0) : 0, cle(x, z) > 0 && x > 2300 ? 1 : 0),
  vert: (x, z) => (cle(x, z) > 0 ? 0.9 : iles(x, z) > 0 ? 0.6 : 0.12),
  aeroport: { x: -4350, z: -1500, dir: 0, long: 2600, larg: 60 },
  routes: [
    { p: [[-1900, 14, -8100], [-1850, 14, -4000], [-1800, 15, -1800], [-1720, 16, -400], [-1740, 18, 500], [-1880, 14, 2000], [-2300, 14, 5000], [-2500, 14, 8100]], l: 34, voitures: 1.6 },
    { p: [[-8100, 8, -500], [-5400, 8, -480], [-3000, 8, -620], [-1800, 7, -760], [-900, 9, -780], [-480, 14, -770], [60, 34, -760], [700, 36, -770], [1400, 20, -790], [2300, 14, -800], [2980, 7, -780]], l: 32, voitures: 1.8 },
    { p: [[-1820, 8, -2500], [-900, 8, -2480], [-450, 12, -2450], [100, 30, -2420], [800, 43, -2400], [1500, 26, -2380], [2300, 14, -2400], [2960, 7, -2420]], l: 24, lampe: L.blanc, voitures: 1.2 },
    { p: [[-1860, 8, 2400], [-1100, 8, 2420], [-520, 12, 2480], [200, 31, 2700], [900, 42, 3000], [1400, 18, 3350], [1750, 8, 3900], [1950, 7, 5100]], l: 22, lampe: L.blanc },
    { p: [[-6500, 9, -8100], [-6400, 9, -3000], [-6350, 9, 0], [-6500, 9, 4000], [-6400, 9, 8100]], l: 30, voitures: 1.4 },
    { p: [[-2100, 8, 3300], [-4000, 8, 3500], [-6400, 8, 3300], [-8100, 8, 3500]], l: 28, voitures: 1.2 },
    { p: [[-1840, 8, -4300], [-4200, 8, -4200], [-6500, 8, -4400], [-8100, 8, -4300]], l: 28, voitures: 1.2 },
    { p: [-7400, -5600, -3800, -2000, 0, 1800, 3500].map((z) => [plageX(z) + 60, 3.6, z]), l: 20, lampe: L.blanc, voitures: 1.3, reserve: 8 },
    { p: [-3900, -2600, -1500, -700, 0].map((z) => [cote(z) - 150, 3.6, z]).concat([[-640, 3.6, 330]]), l: 20, lampe: L.blanc, voitures: 1.2, reserve: 8 },
  ],
  quartiers: [
    { nom: 'La pointe', dedans: (x, z) => sud(x, z) > -5 || portIle(x, z) > -5 },
    { nom: 'Les îles', dedans: (x, z) => iles(x, z) > -5, cx: 1300, cz: -2600, rayon: [1100, 1500], bloc: [52, 62], rue: 12, hauteur: (x, z, r) => r.entre(6, 9), styles: [3], piscines: 0.8, maison: 31, trafic: 0.3, lampe: L.chaud, pasLampe: 34, palmiers: 0.7 },
    { nom: 'La plage', dedans: (x, z) => plage(x, z) > -5 && x < plageX(z) + 318, cx: 3240, cz: -1900, rayon: [520, 5800], bloc: [74, 104], rue: 16, trafic: 1.4, lampe: L.chaud, melange: 0.3, palmiers: 0.6, piscines: 0.4, eclat: 1.15, styles: [1, 1, 3, 4], couronnes: [0, 2, 7, 5, 3, 1, 6, 7], hauteur: (x, z, r) => (z > 200 ? r.entre(15, 34) : x > plageX(z) + 90 ? r.entre(45, 130) : r.entre(14, 42)), parc: 0.04 },
    { nom: 'La clé', dedans: (x, z) => cle(x, z) > -5, cx: 1800, cz: 4000, rayon: [500, 700], bloc: [90, 110], hauteur: (x, z, r) => (z < 4100 ? r.entre(20, 80) : 0), styles: [1, 3], trafic: 0.4, couronnes: [0, 0, 2] },
    { nom: 'Centre', dedans: (x, z) => D(x, z) < 1.25 && z < 520, cx: -900, cz: -200, rayon: [900, 1100], bloc: [70, 74], rue: 18, pasLampe: 30, tailleLampe: 10, trafic: 3, melange: 0.35, eclat: 1.25, styles: [0, 0, 4, 2, 1, 4, 0], couronnes: [0, 1, 1, 2, 3, 4, 5, 6, 7, 2], hauteur: (x, z, r) => 55 + 285 * Math.exp(-(D(x, z) ** 2) * 1.25) * r.entre(0.45, 1.12), parc: 0.04 },
    { nom: 'Quais sud', dedans: (x, z) => B(x, z) < 1.3 && z > 480, cx: -850, cz: 1250, rayon: [700, 900], bloc: [68, 76], rue: 17, pasLampe: 32, tailleLampe: 10, trafic: 2.4, melange: 0.3, eclat: 1.2, styles: [1, 1, 0, 4, 2], couronnes: [0, 1, 2, 5, 3, 7, 1], hauteur: (x, z, r) => 48 + 235 * Math.exp(-(B(x, z) ** 2) * 1.1) * r.entre(0.5, 1.1), parc: 0.04 },
    { nom: 'Bord de baie', dedans: (x, z) => x > cote(z) - 560 && z < -900 && z > -5200, cx: -760, cz: -3000, rayon: [600, 2300], bloc: [84, 96], trafic: 1.6, eclat: 1.1, melange: 0.25, styles: [1, 1, 3, 0], couronnes: [0, 0, 1, 2, 5, 7], hauteur: (x, z, r) => (x > cote(z) - 300 ? r.entre(50, 165) : r.entre(18, 60)), parc: 0.06 },
    { nom: 'Faubourg', dedans: (x, z) => x > -3000 && z > -5600 && z < 5200, cx: -1700, cz: 0, rayon: [1500, 5600], bloc: [96, 124], trafic: 1.2, styles: [3, 3, 0, 1], couronnes: [0, 0, 0, 7, 6], hauteur: (x, z, r) => (r.chance(0.42) ? r.entre(18, 50) : r.entre(8, 15)), parc: 0.07, palmiers: 0.12, maison: 36 },
    { nom: 'Banlieue', dedans: (x) => x < -1000, cx: -5300, cz: 0, rayon: [2700, 7600], bloc: [104, 190], rue: 14, trafic: 0.7, pasLampe: 62, hauteur: (x, z, r) => r.entre(5, 9), styles: [3], piscines: 0.12, maison: 42, detail: 5200, parc: 0.05 },
  ],
  loin: { n: 15000, r0: 5000, r1: 15500, c: [L.sodium, L.sodium, L.chaud, L.blanc], densite: (x, z) => (x < 0 ? 1 : 0.5) },
  monuments(p, M) {
    K.grandeRoue(p, M, 60, 280, 0.9, 60); K.marina(p, M, -230, 60, 0.12, 5, 200); K.arene(p, M, -585, -560, 0.3); K.amphi(p, M, -560, 200, -1.4);
    K.stade(p, M, -2550, 60, 0.35); K.jumelles(p, M, -760, 60, 1.35, 285, 124, 3); K.aiguille(p, M, -1020, -330, 420); this.arche = K.arche(p, M, -640, 1000, 1.45, 205, 80);
    K.port(p, M, 900, 690, 0, 62, 5); for (let i = 0; i < 6; i++) K.portique(p, M, 400 + i * 190, 795, Math.PI); K.paquebot(p, M, 500, 398, 0, 1.05); K.paquebot(p, M, 880, 398, 0, 1); K.paquebot(p, M, 1250, 398, Math.PI, 0.95); for (let i = 0; i < 12; i++) p.B(330 + i * 105, 3, 470, 0, 84, 11, 30, { s: 0, l: 0.9, t: 0.6, c: i % 3 ? 1 : 5, m: 2 });
    p.reserverBoite(950, 620, 800, 190); K.phare(p, M, 1950, 5380); K.marina(p, M, 2700, 1500, Math.PI / 2, 4, 420); K.marina(p, M, -270, -1350, 0, 4, 150);
    K.projecteur(p, 3440, 6, 1150, [1, 0.3, 0.7], 0); K.projecteur(p, 3430, 6, 1190, [0.3, 0.8, 1], 2); K.projecteur(p, -585, 40, -560, [1, 0.6, 0.3], 1); K.projecteur(p, -2550, 50, 60, [0.6, 0.75, 1], 3); K.projecteur(p, -2500, 50, 130, [0.6, 0.75, 1], 4.4);
    K.dirigeable(p, [[-300, 330, -1300], [500, 350, -300], [300, 340, 900], [-500, 380, 1900], [-1500, 370, 900], [-1500, 380, -700]], 'BIENVENUE À CAP MINUIT');
  },
  decor(p, r) {
    const c = p.rubans[1].c; K.haubans(p, p.M, c, K.proche(c, 400, -765), 300, 118);
    const noms = ['HÔTEL AZUR', 'LE FLAMANT', 'OCÉAN', 'MINUIT', 'PALMIER', 'CORAIL', 'LUNA', 'PACIFIC', 'HÔTEL SEL', 'MIRADOR', 'BALTIC', 'COCO'], cs = [L.rose, L.cyan, L.or, L.violet, L.menthe, L.rouge];
    for (let i = 0; i < 24; i++) { const z = 3300 - i * 260, x = plageX(z) + 44; K.enseigne(p, x, r.entre(26, 48), z, -Math.PI / 2 * (i % 2 ? 1 : -1), 34, 8, noms[i % 12], cs[i % 6]); }
    K.ecran(p, -560, 60, -300, 0.6, 46, 26, 0); K.ecran(p, -700, 90, -900, 0.2, 40, 60, 1); K.ecran(p, -520, 70, 700, 1.2, 36, 50, 2); K.ecran(p, -1700, 44, -640, 1.57, 40, 18, 3); K.ecran(p, -1760, 46, 900, -1.57, 40, 18, 0);
    for (let z = -7300; z < 3600; z += r.entre(22, 60)) if (r.chance(0.7)) p.palmiers.push(plageX(z) + r.entre(320, 345), 3, z, r.entre(0.8, 1.2), r() * 6);
    for (let z = -7300; z < 3600; z += 48) p.lampe(plageX(z) + 326, 8, z, L.blanc, 9);
    for (let i = 0; i < 260; i++) { const x = r.entre(1500, 2600), z = r.entre(3300, 5400); if (this.terre(x, z) > 20 && z > 4100) (r.chance(0.6) ? p.palmiers.push(x, 3, z, r.entre(0.8, 1.3), r() * 6) : p.arbres.push(x, 3, z, r.entre(1, 2))); }
    for (let i = 0; i < 46; i++) { const x = r.entre(-300, 2700), z = r.entre(-4200, 3600); if (this.terre(x, z) < -70) p.bateaux.push([x, z, r() * 6.3, r.entre(0.8, 1.7), r.chance(0.6) ? 1 : 0]); }
  },
  etoiles: [[-640, 100, 1000], [60, 152, 280], [650, 18, -770], [-760, 150, 60], [1950, 78, 5380], [-2550, 44, 60], [800, 16, -2400], [3300, 160, 1150], [-1020, 445, -330], [900, 60, 500], [-1500, 26, 440], [-3950, 85, -1265]],
  courses: [
    { nom: 'Front de mer', niveau: 1, texte: 'La plage, puis la baie. Parfait pour commencer.', temps: [62, 74, 95], anneaux: [[3480, 170, -3300], [3560, 120, -2300], [3680, 90, -1200], [3700, 75, -100], [3560, 80, 1100], [3160, 100, 2250], [2300, 95, 2600], [1500, 80, 1950], [820, 75, 1200], [250, 80, 720], [170, 85, 100], [480, 80, -380], [1000, 110, -1050], [1300, 130, -2000]] },
    { nom: 'Les canyons', niveau: 2, texte: 'Un slalom entre les tours du centre.', temps: [58, 70, 90], anneaux: [[-100, 170, 1950], [-480, 135, 1560], [-860, 105, 1120], [-1090, 85, 640], [-960, 70, 260], [-1180, 66, -80], [-1160, 72, -560], [-800, 82, -960], [-960, 90, -1500], [-1420, 100, -1560], [-1520, 80, -960], [-1420, 70, -360], [-1330, 80, 200], [-1330, 105, 760], [-980, 130, 1560]] },
    { nom: 'Sous les ponts', niveau: 3, texte: 'Au ras de l’eau. Baisse la tête.', temps: [66, 78, 100], anneaux: [[500, 90, -4300], [320, 40, -3500], [620, 20, -2850], [790, 17, -2400], [1330, 28, -2050], [1330, 40, -1500], [900, 24, -1020], [640, 16, -770], [330, 26, -300], [230, 36, 170], [170, 36, 470], [-20, 40, 800], [300, 30, 1250], [820, 24, 1900], [930, 15, 2560], [860, 17, 2985], [420, 60, 3700], [900, 150, 4500]] },
  ],
  balade: [[250, 200, 2100], [-140, 175, 1100], [230, 165, 300], [80, 175, -500], [-200, 200, -1500], [-250, 230, -2500], [-1000, 260, -3000], [-1620, 230, -2000], [-1640, 200, -500], [-1560, 215, 900], [-1250, 240, 2200], [-500, 230, 2800]],
  approche: { nom: 'Piste 09', texte: 'Pose-toi face aux gratte-ciel.' },
};
