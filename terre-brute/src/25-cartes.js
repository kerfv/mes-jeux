/* ───────── 25 · CARTES : relief, sols, lumière, météo, végétation de chaque lieu ───────── */
const CARTES = {};
CARTES.foret = {
  nom: 'Forêt des Hauts Sapins', court: 'Forêt', texte: 'Piste boueuse, flaques et premières neiges', graine: 41,
  soleil: 'matin voilé',
  ambiance: {
    soleil: { azimut: 128, hauteur: 27, couleur: '#ffe6c4', force: 5.6 },
    ciel: { zenith: '#b4bed0', horizon: '#efe9e6', force: 1.9, halo: '#ffe9c8', haloForce: .9, pente: 2.4, bas: .10, disque: .6 },
    nuages: { p: [.55, .22, .55, 1], clair: '#fffaf2', sombre: '#d0d3dc', force: 1.95 },
    brume: { couleur: '#e2dcde', force: 1.75, soleil: '#fff1dc', forceSoleil: 2.1, densite: .0100, pente: .010, base: 0, debut: 20, expo: 5 },
    sol: '#6b5636', lisiere: .07,
  },
  etalonnage: { expo: .74, sat: .97, contraste: 1.03, ombres: [1.02, 1.0, .985], lumieres: [1.02, 1.0, .985], bloom: .055, rayons: .35, grain: .022 },
  sols: { noms: ['aiguilles', 'herbe', 'boue', 'roche', 'neige', 'gravier', 'ecorce'], tuiles: [2.6, 2.3, 3.4, 5.2, 4.2, 3], teintes: [['#ffffff', 1.18], ['#ffffff', 1.0], ['#f3ecf2', 1.12], ['#fff0d6', 1.05], ['#f4f3ff', 1], ['#ffffff', 1]], melange: [.53, .10, 0, .75], roche: [.20, .34, .10], couv: [1.75, .9, .55, .22], relief: [1.2, 1.1, 1.25, 1.5, .75, 1] },
  base(x, z, n) { const m = lisse(170, 900, x + z * .35); return n.f(x / 240 + 3, z / 240, 4) * 15 + n.f(x / 90, z / 90 + 8, 3) * 3.2 + m * 72 + n.crete(x / 520, z / 520, 4) * 46 * lisse(420, 1100, Math.hypot(x, z)); },
  horizon: (x, z, n) => n.crete(x / 900 + 2, z / 900, 5) * 210,
  neige(x, z, h, n) { return x + z * .35 + n.g(x / 46, z / 46) * 42 + n.g(x / 14, z / 14) * 9; },
  couverture(x, z, h, ny, n) { return lisse(150, 232, this.neige(x, z, h, n)) * (.80 + .3 * n.g(x / 8, z / 8)); },
  piste: {
    points: [[-60, 330], [60, 336], [165, 300], [246, 225], [242, 122], [306, 32], [380, -70], [326, -188], [208, -230], [150, -330], [22, -384], [-108, -334], [-132, -212], [-42, -132], [-60, -30], [-180, 4], [-300, -58], [-392, 30], [-352, 158], [-258, 212], [-186, 306]],
    largeur: 2.9, epaule: 3.6, ornieres: .13, bosses: 1, humide: .56, adoucir: 15, flaques: [[34, 5.6, 2.5, -.5, .34], [58, 4.2, 2.0, 1.2, .28], [84, 6, 2.4, -.4, .3]], nbFlaques: 34,
  },
  matieres: { base: 'herbe', piste: 'boue', cov: 'neige', dur: 'gravier' },
  vent: [.8, .6, 1, 1],
  vegetation: {
    arbres: [
      { type: 'sapin', variantes: 3, pas: 7.4, echelle: [.72, 1.22], tronc: .27, loin: 17, feuille: r => FEUILLES.pin(r, 86), ton: [1.22, 1.16, 1.04], trans: .75, modeles: [{ h: 25, R: 3.5, debut: .34, tombe: .32, rt: .27 }, { h: 21, R: 3.0, debut: .24, tombe: .42, rt: .23 }, { h: 28, R: 3.3, debut: .46, tombe: .22, pas: .7, rt: .30 }],
        densite: (x, z, h, ny, n, d) => ny < .72 ? 0 : (.30 + .75 * n.f(x / 60 + 4, z / 60, 3) + .12) * (d < 9 ? .75 : 1), fixes: [[2, 344.5, .92, 0], [18, 324.5, 1.05, 2], [33, 347, 1.0, 1], [48, 325, .95, 0], [70, 345, 1.1, 2]] },
      { type: 'sapin', variantes: 2, pas: 10, echelle: [.45, 1.15], tronc: .12, feuille: r => FEUILLES.pin(r, 92), ton: [1.05, 1.06, .95], trans: .6, modeles: [{ h: 8.5, R: 2.2, debut: .03, tombe: .30, pas: .42, rt: .11, jeune: true }, { h: 6, R: 1.7, debut: .03, tombe: .22, pas: .36, rt: .09, jeune: true }], densite: (x, z, h, ny, n, d) => ny < .75 ? 0 : .22 + .5 * n.f(x / 34, z / 34 + 9, 2), fixes: [[-6, 341, 1.05, 0], [12, 343, .8, 1]] },
    ],
    bas: [
      { type: 'rosette', feuille: r => FEUILLES.palme(r, 78), modele: { n: 9, L: .85, larg: .26 }, pas: 3.4, echelle: [.5, 1.1], ton: [1.25, 1.1, .8], trans: 1, densite: (x, z, h, ny, n, d) => .16 + .8 * n.f(x / 22, z / 22, 2) - (x + z * .35 > 170 ? .5 : 0), portee: 62, ombre: false },
      { type: 'buisson', feuille: r => FEUILLES.broussaille(r, 66, 24, 27), modele: { n: 6, T: 1.1, H: .8 }, pas: 4.6, echelle: [.5, 1.2], ton: [1.2, 1.05, .8], densite: (x, z, h, ny, n, d) => .14 + .6 * n.f(x / 18 + 7, z / 18, 2), portee: 80 },
      { type: 'souche', variantes: 3, pas: 15, echelle: [.6, 1.1], densite: () => .34, portee: 95, souple: 0, tonBois: [1.1, 1.05, 1] },
    ],
    rochers: [
      { pas: 9, variantes: 5, taille: [.22, 1.55], expo: 2.6, grappe: 4, densite: (x, z, h, ny, n, d) => .26 + .7 * n.f(x / 40, z / 40 + 3, 2) + (d < 7 ? .16 : 0), ton: [1.25, 1.08, .82], ech: .32, neige: .9, fixes: [[-2, 339.6, 1.25, 0], [.5, 341.6, 1.5, 1], [3.6, 339.4, .62, 2], [6, 341, .75, 3], [16.5, 339.8, .55, 4], [23, 340.6, .75, 1], [30, 339.5, .5, 0], [13, 326.5, .8, 2], [20, 328.8, .6, 3], [26, 326, .95, 4], [36, 328.5, .7, 0], [44, 339.6, .8, 2], [56, 330.2, .9, 1]] },
      { pas: 5.5, variantes: 3, taille: [.07, .26], expo: 1.5, densite: (x, z, h, ny, n, d) => d < 6 ? .55 : .20, ton: [1.2, 1.06, .85], ech: .9, portee: 70, enfonce: .3 },
    ],
    herbe: { n: 62000, rayon: 27, palette: [[62, 20, 27], [43, 23, 38], [47, 23, 42], [36, 16, 26]], tonA: [.95, .98, .82], tonB: [.98, .88, .70], fond: [.22, .165, .085], larg: .24, haut: .22, regle: [.62, .12, .5, 1] },
  },
  boue: '#6e5442', voile: '#a88a68', poussiere: null,
};
const ORDRE_CARTES = ['foret', 'desert', 'montagne', 'jungle', 'cote'];
