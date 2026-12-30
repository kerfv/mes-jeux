/* ───────── 26 · CARTES : désert, montagne, jungle, côte volcanique ───────── */
/** Distance à la piste, calculable avant même que la piste soit tracée (sert à creuser vallées et canyons). */
function versPiste(points) { const c = new THREE.CatmullRomCurve3(points.map(p => new V3(p[0], 0, p[1])), true, 'centripetal'), P = c.getSpacedPoints(320), n = P.length - 1; return (x, z) => { let m = 1e9; for (let i = 0; i < n; i++) { const a = P[i], b = P[i + 1], dx = b.x - a.x, dz = b.z - a.z, t = borne(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1), u = a.x + dx * t - x, v = a.z + dz * t - z, d = u * u + v * v; if (d < m) m = d; } return Math.sqrt(m); }; }
const marches = (h, pas, net) => { const t = h / pas, f = Math.floor(t); return pas * (f + lisse(.5 - net, .5 + net, t - f)); };

/* ── 2 · Désert : dunes à l'ouest, canyon à l'est, coucher de soleil ── */
{
  const points = [[-340, 140], [-300, 262], [-180, 332], [-40, 300], [70, 332], [190, 352], [300, 290], [352, 170], [300, 60], [362, -60], [332, -190], [210, -252], [120, -172], [30, -232], [-70, -322], [-210, -342], [-322, -262], [-280, -140], [-362, -40]]; let dp;
  CARTES.desert = {
    nom: 'Canyon des Dunes rouges', court: 'Désert', texte: 'Dunes, canyon et soleil couchant', graine: 73,
    vitrine: { sol: ['#8a5a36', '#b98352'], mouille: 0 },
    ambiance: {
      soleil: { azimut: 200, hauteur: 11.5, couleur: '#ffc48a', force: 7.6 }, ciel: { zenith: '#5d7cae', horizon: '#f0c09a', force: 1.95, halo: '#ff9d52', haloForce: 2.6, pente: 3.2, bas: .06, disque: 1.6 }, nuages: { p: [.34, .20, .42, 2.4], clair: '#ffd2a6', sombre: '#a7808a', force: 1.35 },
      brume: { couleur: '#d99f7d', force: 1.05, soleil: '#ffb56b', forceSoleil: 2.3, densite: .0021, pente: .010, base: 0, debut: 30, expo: 5 }, sol: '#c08a60', lisiere: 0,
    },
    etalonnage: { expo: .92, sat: .93, contraste: 1.03, ombres: [1.0, .985, 1.03], lumieres: [1.03, 1.0, .965], bloom: .06, rayons: .30, grain: .022 },
    sols: { noms: ['sable', 'terre', 'terre', 'roche', 'sable', 'gravier', 'ecorce'], tuiles: [6.5, 3.4, 3.2, 8, 5.2, 3], teintes: [['#ffe2c2', 1.12], ['#ffd2ae', 1.08], ['#ffd8b8', 1.14], ['#ffc09c', 1.12], ['#ffe0bf', 1.14], ['#ffdcc0', 1.1]], melange: [.60, .10, 0, .35], roche: [.17, .32, .10], couv: [1.4, 1.7, .5, .3], relief: [.55, .9, .9, 1.5, .55, 1], strates: [.85, 1, 9.5, 0], sec: 1 },
    base(x, z, n) {
      dp = dp || versPiste(points); const D = Math.max(Math.abs(x), Math.abs(z)) < 560 ? dp(x, z) : 400, k = lisse(70, 170, x + 34 * n.g(x / 90, z / 90)), u = x * .8 + z * .6, v = -x * .6 + z * .8, ph = u / 96 + n.g(u / 210, v / 260) * 1.6 + n.g(v / 140, 3) * .5, f = ph - Math.floor(ph), s = f < .72 ? f / .72 : (1 - f) / .28, A = 10.5 * borne(.62 + .9 * n.g(v / 170 + 3, u / 300), .15, 1.4);
      const dune = s * s * (3 - 2 * s) * A * mel(1, .72, lisse(26, 6, D)) + n.f(x / 260, z / 260, 3) * 9, l = 15 + 11 * n.g(x / 46 + 7, z / 46) + 9 * n.g(x / 130, z / 130 + 4), mur = lisse(l, l + 15, D) * (27 + 20 * n.f(x / 120 + 2, z / 120, 3)) + lisse(l + 34, l + 60, D) * 19 * lisse(-.12, .1, n.f(x / 90, z / 90 + 6, 3)), butte = lisse(.17, .25, n.f(x / 170 + 11, z / 170 + 5, 3)) * lisse(34, 60, D) * 38; return mel(dune + butte, 3 + n.f(x / 200, z / 200, 3) * 8 + mur, k);
    },
    fin(x, z, h, n, d) { const k = lisse(8.5, 13, h) * lisse(4, 11, d) * lisse(40, 120, x + 260 * lisse(14, 24, h)); return k > 0 ? mel(h, marches(h + n.g(x / 19, z / 19) * 2.2, 8.5, .31), k * .82) : h; },
    horizon: (x, z, n) => { const t = n.f(x / 620 + 3, z / 620, 4); return marches(lisse(-.02, .16, t) * 150 + lisse(.18, .3, t) * 95, 40, .16); },
    couverture(x, z, h, ny, n) { return .62 * lisse(.84, .99, ny) + .30 * n.g(x / 11, z / 11) + .22 * n.g(x / 37, z / 37) - .30 * lisse(70, 150, x) * (h < 9 ? 1 : 0) - .95 * lisse(9.5, 14, h) * lisse(20, 90, x + 260 * lisse(14, 22, h)); },
    piste: { points, largeur: 3.4, epaule: 4.2, ornieres: .07, bosses: 1.15, humide: 0, adoucir: 11, nbFlaques: 0 },
    matieres: { base: 'sable', piste: 'terre', cov: 'sable', dur: 'gravier' }, vent: [.9, .3, .7, .7],
    vegetation: {
      arbres: [
        { type: 'cactus', variantes: 4, pas: 21, echelle: [.55, 1.25], tronc: .27, souple: .1, tonBois: [1.7, 2.15, 1.05], reliefBois: .35, ech: .8, modele: { h: 5.2 }, ombrage: .5, densite: (x, z, h, ny, n) => ny < .9 || h > 26 ? 0 : .26 + .7 * n.f(x / 70, z / 70, 2), fixes: [[-346, 160, 1.1, 0], [-330, 176, .8, 2]] },
        { type: 'mort', variantes: 3, pas: 34, echelle: [.55, 1.0], tronc: .16, souple: .2, tonBois: [1.7, 1.5, 1.3], modele: { h: 5.6 }, ombrage: .3, densite: (x, z, h, ny) => ny < .9 ? 0 : .34 },
      ],
      bas: [
        { type: 'buisson', feuille: r => FEUILLES.broussaille(r, 52, 22, 36), modele: { n: 6, T: 1.0, H: .75 }, pas: 5.4, echelle: [.45, 1.25], ton: [1.25, 1.12, .85], densite: (x, z, h, ny, n) => .10 + .7 * n.f(x / 30 + 7, z / 30, 2), portee: 110 },
        { type: 'rosette', feuille: r => FEUILLES.palme(r, 58), modele: { n: 13, L: .7, larg: .13, u0: 0, u1: .5, e: 1.0, tombe: .1 }, pas: 9, echelle: [.6, 1.3], ton: [1.4, 1.25, .95], densite: (x, z, h, ny, n) => .08 + .5 * n.f(x / 44, z / 44 + 5, 2), portee: 80 },
        { type: 'souche', variantes: 2, pas: 34, echelle: [.5, .9], densite: () => .28, portee: 90, souple: 0, tonBois: [1.8, 1.55, 1.35] },
      ],
      rochers: [
        { pas: 12, variantes: 5, taille: [.3, 2.7], expo: 3, grappe: 5, densite: (x, z, h, ny, n, d) => .12 + .5 * lisse(60, 170, x) + .5 * n.f(x / 40, z / 40 + 3, 2), ton: [1.42, .92, .62], ech: .24, neige: .55, cov: [.56, .37, .21], elance: [.7, 1.3] },
        { pas: 6, variantes: 3, taille: [.08, .34], expo: 1.6, densite: (x, z, h, ny, n, d) => .10 + .34 * lisse(60, 150, x) + (d < 6.5 ? .16 : 0), ton: [1.35, .95, .68], ech: .8, neige: .4, cov: [.56, .37, .21], portee: 80, enfonce: .3 },
      ],
      herbe: { n: 26000, rayon: 30, palette: [[48, 30, 44], [44, 34, 50], [46, 36, 54], [36, 26, 34]], tonA: [1.15, 1.0, .74], tonB: [1.2, 1.02, .72], fond: [.42, .27, .13], larg: .22, haut: .34, regle: [.02, .9, .4, .16] },
    },
    boue: '#a8764a', voile: '#c79a68', salissure: '#a97f55', poussiere: true, jets: { poussiere: '#cfa06c', sable: '#d3a26a', terre: '#a8764a' }, son: { vent: 1.7 },
  };
}

/* ── 3 · Montagne : vallée glaciaire, route de col enneigée, neige qui tombe ── */
{
  const points = [[-20, 350], [110, 332], [220, 262], [238, 150], [150, 74], [182, -40], [300, -92], [368, -200], [296, -318], [160, -350], [58, -268], [-52, -206], [-164, -262], [-280, -326], [-376, -232], [-338, -104], [-232, -38], [-300, 74], [-372, 186], [-292, 306], [-150, 298]]; let dp;
  CARTES.montagne = {
    nom: 'Col du Vieux Glacier', court: 'Montagne', texte: 'Neige fraîche, verglas et sapins blancs', graine: 118,
    vitrine: { sol: ['#a7adb8', '#dfe4ec'], mouille: 0 },
    ambiance: {
      soleil: { azimut: 140, hauteur: 17, couleur: '#ffdcb8', force: 3.6 }, ciel: { zenith: '#8fa5c4', horizon: '#e3e6ec', force: 1.5, halo: '#ffe2bd', haloForce: 1.0, pente: 2.2, bas: .12, disque: .5 }, nuages: { p: [.5, .30, .5, 1.2], clair: '#f6f1ec', sombre: '#a9b4c8', force: 1.5 },
      brume: { couleur: '#ccd6e4', force: 1.42, soleil: '#ffe6c8', forceSoleil: 1.75, densite: .0062, pente: .006, base: 0, debut: 12, expo: 5 }, sol: '#b9c2d0', lisiere: .05,
    },
    etalonnage: { expo: .70, sat: .98, contraste: 1.05, ombres: [.97, 1.0, 1.05], lumieres: [1.02, 1.0, .985], bloom: .055, rayons: .25, grain: .022 },
    sols: { noms: ['gravier', 'herbe', 'tassee', 'roche', 'neige', 'asphalte', 'ecorce'], tuiles: [3, 2.4, 3.6, 7.5, 4.6, 4.2], teintes: [['#e9e6e6', 1], ['#d8c9a8', .8], ['#e4e6ee', .80], ['#cdd2dc', .82], ['#f4f6ff', 1.02], ['#e8ecf4', .85]], melange: [.5, .15, 0, 1.46], roche: [.24, .42, .12], couv: [1.9, 1.7, .4, .25], relief: [1, 1, 1.1, 1.6, .8, .8] },
    base(x, z, n) { dp = dp || versPiste(points); const D = Math.max(Math.abs(x), Math.abs(z)) < 560 ? dp(x, z) : 300, a = n.f(x / 430 + 1, z / 430 + 6, 2) * 62, m = n.crete(x / 380, z / 380, 5); return a + n.f(x / 90, z / 90, 3) * 4 * lisse(5, 40, D) + lisse(16, 210, D) * (m * 150 - 12 + n.f(x / 70 + 4, z / 70, 4) * 16); },
    horizon: (x, z, n) => n.crete(x / 1000 + 4, z / 1000 + 1, 5) * 470,
    couverture(x, z, h, ny, n) { return .97 + .16 * n.g(x / 13, z / 13) - .95 * lisse(.86, .62, ny + .06 * n.g(x / 6, z / 6)); },
    piste: { points, largeur: 3.1, epaule: 5, ornieres: .10, bosses: .8, humide: .15, adoucir: 17, nbFlaques: 0, dur: t => (t < .13 || t > .93 || (t > .40 && t < .56)) ? 1 : -1 },
    matieres: { base: 'gravier', piste: 'neige', cov: 'neige', dur: 'asphalte' }, vent: [1.1, .5, 1.1, 1.1], neigeTombe: true, phares: 1.6, meteo: { type: 'neige', n: 11000, vitesse: [2.4, -1.75, 1.1], taille: [.019, .02], opacite: .85, boite: [30, 15, 30] },
    vegetation: {
      arbres: [
        { type: 'sapin', variantes: 3, pas: 9.5, echelle: [.6, 1.15], tronc: .25, loin: 21, neige: 1, feuille: r => FEUILLES.pin(r, 98), ton: [.95, 1.0, 1.0], trans: .5, modeles: [{ h: 20, R: 3.2, debut: .12, tombe: .45, rt: .25 }, { h: 16, R: 2.9, debut: .08, tombe: .5, rt: .21 }, { h: 23, R: 3.1, debut: .2, tombe: .4, pas: .66, rt: .27 }], densite: (x, z, h, ny, n, d) => ny < .76 || h > 74 ? 0 : (.18 + .95 * n.f(x / 75 + 4, z / 75, 3)) * (h > 50 ? .5 : 1) },
        { type: 'sapin', variantes: 2, pas: 13, echelle: [.4, 1.1], tronc: .12, neige: 1, feuille: r => FEUILLES.pin(r, 100), ton: [.95, 1.0, 1.0], trans: .5, modeles: [{ h: 7, R: 2.0, debut: .02, tombe: .35, pas: .42, rt: .1, jeune: true }, { h: 5, R: 1.5, debut: .02, tombe: .3, pas: .36, rt: .09, jeune: true }], densite: (x, z, h, ny, n) => ny < .8 || h > 80 ? 0 : .20 + .5 * n.f(x / 34, z / 34 + 9, 2) },
        { type: 'mort', variantes: 2, pas: 46, echelle: [.6, 1.1], tronc: .17, souple: .2, neige: .8, tonBois: [1.1, 1.05, 1.05], modele: { h: 7 }, ombrage: .3, densite: (x, z, h, ny) => ny < .85 ? 0 : .3 },
      ],
      bas: [
        { type: 'buisson', feuille: r => FEUILLES.broussaille(r, 40, 12, 24), modele: { n: 5, T: .9, H: .7 }, pas: 9, echelle: [.5, 1.1], ton: [1.1, 1.0, .95], neige: .5, densite: (x, z, h, ny, n) => .12 + .5 * n.f(x / 24 + 7, z / 24, 2), portee: 80 },
        { type: 'souche', variantes: 3, pas: 22, echelle: [.6, 1.1], densite: () => .30, portee: 95, souple: 0, neige: 1, tonBois: [.95, .95, 1] },
      ],
      rochers: [
        { pas: 11, variantes: 5, taille: [.3, 2.2], expo: 2.8, grappe: 4, densite: (x, z, h, ny, n) => .20 + .7 * n.f(x / 40, z / 40 + 3, 2), ton: [.82, .86, .95], ech: .26, neige: .95, elance: [.75, 1.2] },
        { pas: 8, variantes: 3, taille: [.1, .32], expo: 1.5, densite: (x, z, h, ny, n, d) => d < 7 ? .30 : .14, ton: [.85, .88, .95], ech: .9, neige: .7, portee: 70, enfonce: .3 },
      ],
      herbe: { n: 15000, rayon: 26, palette: [[46, 16, 38], [40, 18, 42], [42, 18, 46], [30, 14, 28]], tonA: [1, .95, .85], tonB: [1, .95, .85], fond: [.5, .48, .46], larg: .20, haut: .30, regle: [.10, 1.2, .3, .10] },
    },
    boue: '#c9ced6', voile: '#e6eaf1', salissure: '#8f8d8b', poussiere: null, jets: { neige: '#eef2f9', poussiere: '#dfe4ec' }, son: { vent: 2.6 },
  };
}

/* ── 4 · Jungle : vallée détrempée, rivières à gué, pluie tropicale ── */
{
  const points = [[-60, 340], [70, 350], [190, 300], [300, 330], [372, 226], [312, 116], [196, 70], [240, -44], [352, -112], [330, -240], [214, -318], [90, -250], [-20, -310], [-150, -346], [-262, -290], [-240, -166], [-130, -100], [-180, 14], [-310, 30], [-376, 136], [-330, 262], [-200, 282]];
  CARTES.jungle = {
    nom: 'Vallée des Trois Gués', court: 'Jungle', texte: 'Pluie tropicale et rivières à traverser', graine: 208,
    vitrine: { sol: ['#3f2f20', '#5f4a30'], mouille: 1.2 },
    ambiance: {
      soleil: { azimut: 60, hauteur: 48, couleur: '#eef2e0', force: 1.7 }, ciel: { zenith: '#8b9a9a', horizon: '#c9d2ca', force: 1.35, halo: '#f0f2dc', haloForce: .35, pente: 1.8, bas: .14, disque: 0 }, nuages: { p: [.6, .42, .6, 1], clair: '#dfe5de', sombre: '#7f8c8c', force: 1.25 }, pluie: .85,
      brume: { couleur: '#aebdaf', force: 1.05, soleil: '#dbe3cf', forceSoleil: 1.25, densite: .0098, pente: .018, base: 0, debut: 10, expo: 4 }, sol: '#3a3d1c', lisiere: .32,
    },
    etalonnage: { expo: .98, sat: 1.0, contraste: 1.06, ombres: [.97, 1.01, .99], lumieres: [1.0, 1.01, .97], bloom: .06, rayons: 0, grain: .024 },
    sols: { noms: ['feuilles', 'mousse', 'boue', 'roche', 'mousse', 'gravier', 'ecorce'], tuiles: [2.4, 2.8, 3.4, 5, 2.6, 3], teintes: [['#f2ecd8', .92], ['#d9e6b8', .85], ['#f6d3ae', .98], ['#c9cfbf', .72], ['#cfe0a8', .85], ['#d8cfc0', .9]], melange: [.50, .14, 0, .8], roche: [.24, .42, .10], couv: [1.5, .8, .5, .3], relief: [1.2, 1.1, 1.3, 1.5, 1, 1] },
    base(x, z, n) { const r = Math.abs(n.f(x / 330 + 2.4, z / 330 + 1.2, 3)) * 2.1; return -1.75 + lisse(.025, .16, r) * 4.4 + lisse(.14, .5, r) * 11 + n.f(x / 120, z / 120, 3) * 7 * lisse(.08, .3, r) + n.f(x / 40 + 5, z / 40, 2) * 1.2 * lisse(.05, .2, r); },
    horizon: (x, z, n) => 30 + n.crete(x / 700 + 2, z / 700, 5) * 190,
    couverture(x, z, h, ny, n) { return .34 + .65 * n.f(x / 26, z / 26 + 3, 3) + .25 * lisse(1.6, .3, h) - .2 * lisse(.9, .7, ny); },
    eau: { niveau: 0, couleur: '#6a5f38', absorption: [1.15, 1.05, 1.9], ondes: [1.3, .62, 1.3], flux: [.42, .22], ecume: .15 }, flaque: { couleur: '#7a5636', absorption: [5, 7, 10], ondes: [1.2, .16, 1.2] },
    piste: { points, largeur: 3.0, epaule: 6.5, ornieres: .15, bosses: 1.0, humide: .85, adoucir: 27, plancher: -.44, gues: true, nbFlaques: 38 },
    matieres: { base: 'herbe', piste: 'boue', cov: 'herbe', dur: 'gravier' }, vent: [.6, .5, .55, 1.2], phares: 2.6, gouttes: true, meteo: { type: 'pluie', n: 8000, vitesse: [1.6, -15, .7], taille: [.0042, .22], opacite: .5, boite: [26, 15, 26] },
    vegetation: {
      arbres: [
        { type: 'tropical', variantes: 3, pas: 9.6, echelle: [.7, 1.25], tronc: .5, loin: 15, feuille: r => FEUILLES.feuillu(r, { teinte: 98 }), ton: [.92, 1.02, .75], trans: .7, tonBois: [.92, .95, .82], ombrage: .8, modeles: [{ h: 23, R: 6.4 }, { h: 18, R: 5.6, masses: 22 }, { h: 27, R: 6.8, masses: 28, rt: .6 }], densite: (x, z, h, ny, n, d) => ny < .72 || h < .5 ? 0 : (.44 + .7 * n.f(x / 60 + 4, z / 60, 3)) * (d < 7 ? .6 : 1) },
        { type: 'palmier', variantes: 3, pas: 9, echelle: [.6, 1.2], tronc: .18, loin: 24, feuille: r => FEUILLES.palme(r, 92), ton: [1.0, 1.05, .8], trans: .9, tonBois: [1.25, 1.18, 1.05], ombrage: .7, modeles: [{ h: 11 }, { h: 8, L: 4.2 }, { h: 14, L: 4.8, n: 19 }], densite: (x, z, h, ny, n) => ny < .75 || h < .35 ? 0 : .30 + .6 * n.f(x / 42, z / 42 + 9, 2) + .22 * lisse(3, .6, h) },
      ],
      bas: [
        { type: 'rosette', feuille: r => FEUILLES.palme(r, 98), modele: { n: 11, L: 1.35, larg: .27 }, pas: 2.7, echelle: [.55, 1.35], ton: [1.0, 1.1, .78], trans: .9, densite: (x, z, h, ny, n) => h < .3 ? 0 : .42 + .8 * n.f(x / 20, z / 20, 2), portee: 60, ombre: false, marge: 1.0 },
        { type: 'rosette', feuille: r => FEUILLES.grande(r, 104), modele: { n: 8, L: 1.7, larg: .30, u0: 0, u1: 1, e: .95, tombe: .5 }, pas: 3.7, echelle: [.55, 1.7], ton: [.95, 1.08, .8], trans: 1, densite: (x, z, h, ny, n) => h < .3 ? 0 : .34 + .8 * n.f(x / 24 + 8, z / 24, 2), portee: 66, marge: 1.3 },
        { type: 'buisson', feuille: r => FEUILLES.feuillu(r, { teinte: 102, n: 150, l: [60, 110], lum: 17 }), modele: { n: 7, T: 1.7, H: 1.6 }, pas: 4.6, echelle: [.6, 1.9], ton: [.95, 1.05, .8], densite: (x, z, h, ny, n) => h < .3 ? 0 : .30 + .6 * n.f(x / 28 + 7, z / 28, 2), portee: 85, marge: 1.4 },
        { type: 'souche', variantes: 3, pas: 15, echelle: [.7, 1.4], densite: () => .36, portee: 90, souple: 0, neige: .8, tonBois: [.8, .85, .7] },
      ],
      rochers: [
        { pas: 11, variantes: 5, taille: [.25, 1.6], expo: 2.6, grappe: 4, densite: (x, z, h, ny, n) => (h < .6 ? .44 : .14) + .4 * n.f(x / 40, z / 40 + 3, 2), ton: [.78, .82, .72], ech: .32, neige: .8, mousse: .5, cov: [.14, .18, .045], eau: 1.3 },
        { pas: 6, variantes: 3, taille: [.08, .3], expo: 1.5, densite: (x, z, h) => h < .4 ? .5 : .14, ton: [.8, .82, .74], ech: .9, neige: .6, cov: [.14, .18, .045], eau: 1, portee: 60, enfonce: .3 },
      ],
      herbe: { n: 60000, rayon: 25, palette: [[86, 26, 25], [78, 27, 30], [68, 28, 35], [92, 23, 21]], tonA: [1.0, 1.02, .82], tonB: [1.02, 1.0, .80], fond: [.12, .13, .05], larg: .26, haut: .40, regle: [.62, 1.4, .6, .9] },
    },
    boue: '#80573a', voile: '#a98360', salissure: '#6e4a2e', poussiere: null, jets: { eau: '#c2cabf', terre: '#6b4d30' }, son: { vent: .6, pluie: 1, riviere: 1, oiseaux: .8, jungle: 1 },
  };
}

/* ── 5 · Côte volcanique : plage noire, orgues de basalte, océan et volcan ── */
{
  const points = [[-350, 96], [-250, 122], [-140, 102], [-30, 132], [90, 146], [210, 122], [322, 142], [388, 60], [330, -44], [364, -160], [280, -262], [156, -230], [70, -312], [-60, -346], [-160, -264], [-262, -318], [-370, -260], [-352, -150], [-286, -84], [-300, -20], [-366, 30]]; let dp;
  CARTES.cote = {
    nom: 'Rivage du Mont Cendre', court: 'Côte volcanique', texte: 'Sable noir, basalte et grand large', graine: 311,
    vitrine: { sol: ['#1d1c1d', '#363435'], mouille: 1.1 },
    ambiance: {
      soleil: { azimut: 52, hauteur: 24, couleur: '#fff0d8', force: 6.2 }, ciel: { zenith: '#5a86ba', horizon: '#cfdde6', force: 1.85, halo: '#fff0cf', haloForce: 1.4, pente: 2.6, bas: .06, disque: 1.4, extra: `vec3 extra(vec3 c,vec3 d){vec2 v=vec2(-.7875,-.6163);float a=dot(normalize(d.xz+1e-4),v),s=(d.x*v.y-d.z*v.x)/max(length(d.xz),.01),y=d.y-.285;if(a<.2||y<-.03)return c;float n=fbm(vec2(s*7.+3.,y*6.-1.),5),n2=fbm(vec2(s*19.,y*15.),4),w=.030+max(y,0.)*.62,k=smoothstep(1.05,.25,abs(s+max(y,0.)*.95+n*.10)/w+n2*.35)*smoothstep(-.03,.02,y)*smoothstep(.52,.06,y);vec3 f=mix(vec3(.17,.165,.18),vec3(.74,.72,.72),smoothstep(-.3,.45,n+n2*.6+s*1.5))*uHor*.8;return mix(c,f,k*.86);}` }, nuages: { p: [.55, .10, .32, 1.1], clair: '#ffffff', sombre: '#8ba0b6', force: 1.6 },
      brume: { couleur: '#bfd0dc', force: 1.25, soleil: '#fff0d6', forceSoleil: 2.0, densite: .0019, pente: .004, base: 0, debut: 30, expo: 6 }, sol: '#3a3c34', lisiere: 0,
    },
    etalonnage: { expo: .76, sat: .97, contraste: 1.02, ombres: [.98, 1.0, 1.03], lumieres: [1.02, 1.0, .98], bloom: .05, rayons: .22, grain: .02 },
    sols: { noms: ['sable', 'gravier', 'gravier', 'basalte', 'mousse', 'gravier', 'ecorce'], tuiles: [5.5, 3.2, 3.0, 7, 3.0, 3], teintes: [['#8b8b90', .32], ['#a3a1a4', .42], ['#aaa5a2', .52], ['#98979b', .50], ['#dcdcaa', .80], ['#a09c9c', .5]], melange: [.50, .14, 0, .75], roche: [.20, .36, .10], couv: [1.55, 1.1, .6, .3], relief: [.7, 1.1, 1.1, 1.5, 1.1, 1] },
    base(x, z, n) {
      dp = dp || versPiste(points); const D = Math.max(Math.abs(x), Math.abs(z)) < 560 ? dp(x, z) : 60, zc = 196 + n.f(x / 250 + 3, 1.7, 3) * 105, s = zc - z; if (s < 0) return Math.max(-14, s * .11 - .25 + n.g(x / 30, z / 30) * .3); const pl = .15 + lisse(0, 70, s) * 2.7, haut = lisse(80, 190, s) * 19 + lisse(150, 420, s) * 14, fal = lisse(-.05, .22, n.g(x / 120 + 4, .5)) * lisse(24, 44, s) * lisse(8, 20, D) * lisse(150, 90, s) * 11; return pl + haut + fal + n.f(x / 130, z / 130 + 2, 4) * 13 * lisse(70, 170, s) * lisse(2, 34, D) + n.f(x / 48, z / 48, 3) * 2.6 * lisse(60, 120, s);
    },
    horizon: (x, z, n) => { const r = Math.hypot(x + 1150, z + 900), a = Math.atan2(z + 900, x + 1150), cone = Math.max(0, 1 - r / 1180) ** 1.5 * 640; let h = cone * (1 + .10 * n.g(a * 5, r / 260) + .05 * n.g(a * 13, r / 90)); if (r < 175) h = Math.min(h, 640 * (1 - 175 / 1180) ** 1.5 * (.93 + .05 * n.g(a * 3, 1)) - (175 - r) * .55); return z > 150 ? h * lisse(420, 150, z) : h + n.crete(x / 800, z / 800 + 3, 4) * 110 * lisse(-200, -600, z); },
    couverture(x, z, h, ny, n) { return lisse(7.5, 15, h + n.g(x / 14, z / 14) * 3 + n.g(x / 60, z / 60) * 5) * (.92 + .5 * n.f(x / 40, z / 40, 3)) * lisse(.62, .84, ny) * lisse(330, 150, h); },
    eau: { niveau: 0, couleur: '#0d3f48', absorption: [.42, .15, .11], ondes: [.42, 1.5, 1.0], flux: [0, 0], ecume: 1, mer: true, houle: .52, clair: .92 }, flaque: { couleur: '#3a3a3a', absorption: [2.4, 2.3, 2.2], ondes: [1.2, .12, 1] },
    piste: { points, largeur: 3.2, epaule: 4, ornieres: .09, bosses: .9, humide: .35, adoucir: 14, plancher: .35, nbFlaques: 16 },
    matieres: { base: 'sable', piste: 'gravier', cov: 'herbe', dur: 'gravier' }, vent: [-.5, -.85, 1.1, 1.4],
    vegetation: {
      arbres: [],
      bas: [
        { type: 'buisson', feuille: r => FEUILLES.broussaille(r, 62, 26, 27), modele: { n: 7, T: 1.1, H: .75 }, pas: 6, echelle: [.5, 1.3], ton: [1.05, 1.0, .72], densite: (x, z, h, ny, n) => h < 6 ? 0 : .20 + .7 * n.f(x / 30 + 7, z / 30, 2), portee: 100 },
        { type: 'rosette', feuille: r => FEUILLES.palme(r, 84), modele: { n: 10, L: .9, larg: .24 }, pas: 5, echelle: [.5, 1.1], ton: [1.1, 1.05, .75], trans: .9, densite: (x, z, h, ny, n) => h < 6 ? 0 : .12 + .6 * n.f(x / 22, z / 22, 2), portee: 62, ombre: false },
        { type: 'souche', variantes: 3, pas: 17, echelle: [.6, 1.4], densite: (x, z, h) => h < 4.5 ? .5 : .02, portee: 110, souple: 0, tonBois: [1.45, 1.36, 1.28] },
      ],
      rochers: [
        { pas: 17, variantes: 4, taille: [1.3, 3.4], expo: 1.6, grappe: 3, pente: .62, forme: { colonne: true }, elance: [.8, 1.9], marge: 5.5, densite: (x, z, h, ny, n, d) => (h < 7 ? .10 : .05) + .8 * lisse(.05, .3, n.f(x / 60 + 5, z / 60, 2)), ton: [.46, .46, .50], ech: .5, neige: .5, cov: [.17, .19, .05], eau: 2.5, portee: 600, enfonce: .1 },
        { pas: 9, variantes: 5, taille: [.22, 1.5], expo: 2.4, grappe: 4, densite: (x, z, h, ny, n) => (h < 3 ? .34 : .16) + .5 * n.f(x / 40, z / 40 + 3, 2), ton: [.44, .44, .48], ech: .34, neige: .8, cov: [.17, .19, .05], eau: 1.2 },
        { pas: 5, variantes: 3, taille: [.07, .26], expo: 1.5, densite: (x, z, h, ny, n, d) => h < 4 ? .40 : .12, ton: [.5, .5, .54], ech: .9, neige: .4, cov: [.17, .19, .05], eau: .3, portee: 70, enfonce: .3 },
      ],
      herbe: { n: 58000, rayon: 30, eau: 5.2, palette: [[62, 25, 29], [54, 26, 36], [47, 28, 43], [68, 22, 25]], tonA: [.95, .95, .74], tonB: [1.0, .94, .70], fond: [.20, .19, .07], larg: .24, haut: .46, regle: [.55, 9, .6, .8] },
    },
    boue: '#33302f', voile: '#6a6664', salissure: '#3c3937', poussiere: null, jets: { sable: '#4a484a', poussiere: '#7a7572', eau: '#e2ecf0' }, son: { vent: 1.7, vagues: 1 },
  };
}
CARTES.foret.vitrine = { sol: ['#4b3f38', '#75675d'], mouille: 1 }; CARTES.foret.son = { vent: 1, oiseaux: 1 };
