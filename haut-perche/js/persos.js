// ===== Personnages, animaux, trésors : modèles et animations =====
const COVER = [1, 2, 3, 4, 8, 9, 10, 11, 13, 14, 16, 20, 23, 24]; // chapeaux qui couvrent le crâne
const LONGSL = [1, 2, 4, 5, 7, 8, 9, 11, 12, 14, 15, 18, 20, 21, 22, 23, 24];
const PETB = {}; // compagnons ajoutés dans plus.js
function buildSim(L, age = 'adulte') {
  L = { skin: 1, hair: 0, hc: 0, top: 0, tc: 0, bot: 0, bc: 5, acc: 0, hat: 0, beard: 0, body: 1, tall: 1, mouth: 0, eye: 0, ec: 0, brow: 0, nose: 0, face: 0, shoe: 0, pat: 0, pc: 1, ...L };
  const A = AGES[age] || AGES.adulte, sk = SKINS[L.skin] || SKINS[1], hc = HAIRC[L.hc] || HAIRC[0], tc = CLOTH[L.tc] || CLOTH[0], pc = CLOTH[L.pc] || WHITE, T = L.top, Bt = L.bot, robe = Bt == 3 || Bt == 6;
  const bc = T == 6 && ![2, 3, 5, 6, 9, 10, 11].includes(Bt) ? tc : CLOTH[L.bc] || CLOTH[5], sc = L.sc === undefined ? (L.bc == 4 ? '#ff5f4a' : WHITE) : CLOTH[L.sc], ak = L.ac === undefined ? null : CLOTH[L.ac], hk = L.htc === undefined ? null : CLOTH[L.htc];
  const bw = [.86, 1, 1.24, 1.14][L.body] ?? 1, bd = L.body == 2 ? 1.25 : 1, J = {};
  const G = new THREE.Group(), root = J.root = new THREE.Group(), body = J.body = new THREE.Group(); G.add(root); root.add(body); body.position.y = .72;
  const joint = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
  const put = (g, f) => { const b = new Build(); f(b); if (b.a.p.length || b.g.p.length) g.add(b.done()); };
  const chest = T == 14 ? shade(tc, -.45) : T == 10 ? tc : tc;
  put(body, b => {
    b.sph(0, .04, 0, .17, robe || T == 6 || T == 17 || T == 11 ? tc : bc, { sx: bw, sy: .8, sz: .85 * bw }).box(0, .02, 0, .34 * bw, .46, .24 * bd, chest, { r: .11 }).cyl(0, .44, 0, .065, .075, .12, sk);
    const f = .118 * bd;
    if (T == 1) b.box(0, .06, f, .035, .38, .02, shade(tc, .5), { r: .005 }).box(-.05, .43, .08, .1, .05, .08, shade(tc, .5), { rz: -.4 }).box(.05, .43, .08, .1, .05, .08, shade(tc, .5), { rz: .4 });
    if (T == 2) b.cyl(0, .45, 0, .085, .095, .1, shade(tc, -.12));
    if (T == 4) b.box(0, .08, .115 * bd, .12, .38, .03, WHITE, { r: .01 }).box(-.09, .3, .115 * bd, .06, .2, .04, shade(tc, -.25), { rz: .2 }).box(.09, .3, .115 * bd, .06, .2, .04, shade(tc, -.25), { rz: -.2 });
    if (T == 5) for (let i = 0; i < 4; i++) b.box(0, .09 + i * .09, 0, .347 * bw, .04, .248 * bd, WHITE, { r: .02 });
    if (T == 6) b.box(-.1, .28, .02, .05, .2, .24 * bd, shade(tc, -.3)).box(.1, .28, .02, .05, .2, .24 * bd, shade(tc, -.3)).box(0, .36, .005, .3 * bw, .11, .22 * bd, WHITE, { r: .05 }).sph(-.1, .33, f + .012, .02, GOLD, { seg: 7 }).sph(.1, .33, f + .012, .02, GOLD, { seg: 7 });
    if (T == 7) b.tor(0, .43, -.05, .12, .05, shade(tc, -.12), { rx: 1.4 }).box(0, .08, .115 * bd, .22, .12, .03, shade(tc, -.12), { r: .015 }).cyl(-.04, .24, f + .015, .006, .006, .14, WHITE, { seg: 5 }).cyl(.04, .24, f + .015, .006, .006, .14, WHITE, { seg: 5 });
    if (T == 8) b.box(0, .0, 0, .355 * bw, .07, .255 * bd, shade(tc, -.35), { r: .03 }).box(0, .06, f + .004, .018, .38, .012, STEEL, { r: 0 }).tor(0, .45, 0, .085, .035, shade(tc, -.35), { rx: 1.5708 }).box(-.1 * bw, .2, f + .004, .08, .012, .012, STEEL, { r: 0, rz: .4 }).box(.1 * bw, .2, f + .004, .08, .012, .012, STEEL, { r: 0, rz: -.4 });
    if (T == 9) { b.box(0, .06, f, .1, .4, .02, WHITE, { r: .005 }).box(-.065, .04, f + .008, .04, .42, .025, shade(tc, -.18), { r: .01, rz: .05 }).box(.065, .04, f + .008, .04, .42, .025, shade(tc, -.18), { r: .01, rz: -.05 }); for (let i = 0; i < 3; i++) b.sph(.068, .1 + i * .1, f + .025, .014, GOLD, { seg: 6 }); }
    if (T == 10) { b.box(0, .3, f - .004, .14, .16, .02, WHITE, { r: .005 }).ext('tri', 0, .25, f + .006, .075, .006, WHITE); for (let i = 0; i < 3; i++) b.sph(0, .07 + i * .07, f + .008, .013, GOLD, { seg: 6 }); b.box(-.06, .42, .07, .1, .05, .08, WHITE, { rz: -.4 }).box(.06, .42, .07, .1, .05, .08, WHITE, { rz: .4 }); }
    if (T == 11) b.cyl(0, -.42, 0, .165 * bw, .235 * bw, .5, tc, { seg: 18 }).box(-.08, .26, f, .08, .22, .04, shade(tc, -.22), { rz: .2 }).box(.08, .26, f, .08, .22, .04, shade(tc, -.22), { rz: -.2 }).box(0, .04, 0, .355 * bw, .06, .255 * bd, shade(tc, -.35), { r: .02 }).sph(-.05, .2, f + .02, .018, GOLD, { seg: 6 }).sph(.05, .2, f + .02, .018, GOLD, { seg: 6 }).sph(-.05, .1, f + .02, .018, GOLD, { seg: 6 }).sph(.05, .1, f + .02, .018, GOLD, { seg: 6 });
    if (T == 12) b.cyl(0, -.34, 0, .165 * bw, .215 * bw, .4, tc, { seg: 18 }).box(-.05, .24, f, .06, .27, .025, WHITE, { rz: .42 }).box(.05, .24, f + .008, .06, .27, .025, WHITE, { rz: -.42 }).box(0, .08, 0, .358 * bw, .14, .262 * bd, pc, { r: .03 }).box(0, .06, -.15 * bd, .2, .18, .08, shade(pc, -.15), { r: .03 });
    if (T == 13) b.box(-.165 * bw, .04, 0, .02, .38, .2 * bd, pc, { r: .005 }).box(.165 * bw, .04, 0, .02, .38, .2 * bd, pc, { r: .005 }).box(0, .3, f, .1, .03, .012, WHITE, { r: 0 }).box(.03, .16, f, .03, .15, .012, WHITE, { r: 0, rz: -.25 }).tor(0, .46, 0, .075, .014, pc, { rx: 1.5708 });
    if (T == 14) b.box(0, -.46, -.16 * bd, .5 * bw, .94, .035, tc, { r: .015, rx: .1 }).box(0, .38, -.02, .36 * bw, .08, .26 * bd, tc, { r: .04 }).ext('star', 0, .24, f + .002, .085, .015, pc);
    if (T == 15) b.box(0, .06, f - .006, .12, .4, .02, WHITE, { r: .005 }).box(-.085, .18, f, .075, .28, .035, shade(tc, -.22), { rz: .22 }).box(.085, .18, f, .075, .28, .035, shade(tc, -.22), { rz: -.22 }).box(0, .1, f + .01, .045, .28, .014, pc, { r: .004 }).box(0, .38, f, .055, .05, .03, pc, { r: .01 }).box(-.11 * bw, .3, f + .014, .05, .025, .01, WHITE, { r: 0 });
    if (T == 16) b.cyl(0, -.04, 0, .1, .36 * bw, .46, tc, { seg: 20 }).cyl(0, .02, 0, .322 * bw, .345 * bw, .04, pc, { seg: 20 }).cyl(0, .12, 0, .245 * bw, .272 * bw, .04, WHITE, { seg: 20 });
    if (T == 17) b.box(-.165 * bw, .04, 0, .02, .36, .16 * bd, WHITE, { r: .005 }).box(.165 * bw, .04, 0, .02, .36, .16 * bd, WHITE, { r: .005 }).box(0, .38, 0, .3 * bw, .08, .2 * bd, tc, { r: .04 });
    if (T == 18) { b.box(0, .05, f, .014, .4, .012, WHITE, { r: 0 }).box(-.055, .42, .075, .1, .05, .08, WHITE, { rz: -.4 }).box(.055, .42, .075, .1, .05, .08, WHITE, { rz: .4 }).box(.1 * bw, .27, f, .08, .08, .012, shade(tc, .4), { r: .004 }); for (let i = 0; i < 3; i++) b.sph(.028, .1 + i * .1, f + .01, .012, WHITE, { seg: 6 }); }
    if (T == 19) b.box(0, -.16, f + .004, .27 * bw, .5, .02, pc, { r: .01 }).box(0, .04, 0, .356 * bw, .035, .256 * bd, pc, { r: .01 }).box(-.09, .33, f - .01, .03, .14, .02, pc, { r: 0 }).box(.09, .33, f - .01, .03, .14, .02, pc, { r: 0 }).box(0, .06, f + .02, .17, .1, .012, shade(pc, -.2), { r: .004 });
    if (T == 20) { b.box(0, .07, f, .016, .37, .014, WHITE, { r: 0 }).tor(0, .45, 0, .08, .03, shade(tc, -.2), { rx: 1.5708 }); for (const x of [-1, 1]) for (const i of [0, 1]) b.box(x * (.13 + i * .025) * bw, .05, 0, .012, .39, .25 * bd, pc, { r: 0 }); }
    if (T == 21) for (let i = 0; i < 4; i++) { b.box(0, .05 + i * .11, 0, .35 * bw, .03, .25 * bd, shade(pc, -.1), { r: .012 }); b.box((i - 1.5) * .09 * bw, .05, f + .002, .022, .38, .01, pc, { r: 0 }); }
    if (T == 22) { for (let i = 0; i < 4; i++) b.box(0, .02 + i * .105, 0, .4 * bw, .115, .3 * bd, i % 2 ? tc : shade(tc, .08), { r: .055 }); b.box(0, .03, .152 * bd, .016, .4, .012, STEEL, { r: 0 }).tor(0, .46, 0, .09, .045, shade(tc, -.12), { rx: 1.5708 }); }
    if (T == 23) { b.cyl(0, -.3, 0, .168 * bw, .215 * bw, .4, tc, { seg: 18 }).box(0, .1, f, .09, .36, .02, pc, { r: .005 }).box(-.07, .24, f, .06, .24, .03, shade(tc, -.12), { rz: .2 }).box(.07, .24, f, .06, .24, .03, shade(tc, -.12), { rz: -.2 }).box(-.1 * bw, .26, f + .012, .06, .07, .012, shade(tc, -.12), { r: .004 }).cyl(-.11 * bw, .28, f + .022, .007, .007, .09, '#3a4fb0', { seg: 5 }).cyl(-.09 * bw, .28, f + .022, .007, .007, .08, '#e8452c', { seg: 5 }); }
    if (T == 24) { b.box(0, .1, 0, .37 * bw, .33, .27 * bd, STEEL, { r: .08 }).box(0, .02, 0, .36 * bw, .08, .26 * bd, shade(STEEL, -.25), { r: .03 }).ext('star', 0, .27, .137 * bd, .07, .014, pc); for (const x of [-1, 1]) b.sph(x * .2 * bw, .42, 0, .085, shade(STEEL, .15), { sy: .75 }); }
    // motif du haut
    const z = f + ([4, 8, 9, 10, 11, 12, 15, 19].includes(T) ? .034 : T == 16 ? .12 : T == 22 ? .06 : T == 24 ? .04 : T == 23 ? .036 : .006), P = L.pat, y0 = T == 6 ? .2 : .25;
    if (P == 1) for (let i = 0; i < 4; i++) b.box(0, .06 + i * .1, 0, .348 * bw, .035, .25 * bd, pc, { r: .015 });
    if (P == 2) for (let i = 0; i < 12; i++) { const s = i > 5 ? -1 : 1, k = i % 6; b.cyl((k % 3 - 1) * .095 * bw, .12 + (k / 3 | 0) * .13 + (k % 2) * .05, s * z - .004, .022, .022, .012, pc, { rx: 1.5708, seg: 10 }); }
    if (P == 3) b.ext('heart', 0, y0, z, .072, .012, pc); if (P == 4) b.ext('star', 0, y0, z, .085, .012, pc); if (P == 5) b.ext('bolt', 0, y0, z, .11, .012, pc);
    if (P == 6) for (const [x, y] of [[-.09, .32], [.08, .24], [-.06, .14], [.1, .38], [.02, .06]]) { for (let i = 0; i < 5; i++) b.sph(x * bw + Math.cos(i * 1.257) * .022, y + Math.sin(i * 1.257) * .022, z, .014, pc, { sz: .5, seg: 6 }); b.sph(x * bw, y, z + .004, .011, '#ffd84a', { seg: 6 }); }
    if (P == 7) for (let i = -1; i < 2; i++) b.box(i * .1 * bw, y0 - .06, z - .003, .07, .07, .01, i ? pc : WHITE, { r: 0, rz: .785 });
    if (P == 8) for (const [x, y, r] of [[-.05, 0, .038], [.0, .02, .05], [.055, 0, .036]]) b.sph(x, y0 + y, z, r, pc, { sz: .3, seg: 10 });
    if (P == 10) for (let i = 0; i < 16; i++) if ((i + (i >> 2)) % 2) b.box((i % 4 - 1.5) * .078 * bw, .06 + (i >> 2) * .08, z - .004, .078 * bw, .08, .01, pc, { r: 0 });
    if (P == 11) b.sph(0, y0, z, .055, pc, { sz: .3, seg: 12 }).tor(0, y0, z + .008, .078, .009, shade(pc, .45), { rx: .5, rz: .35, sy: .4 });
    if (P == 12) ['#ff5f4a', '#ffc23c', '#12a89c', '#3a6cf0'].forEach((k, i) => b.tor(0, y0 - .05, z, .1 - i * .018, .01, k, { arc: 3.1416 }));
    if (P == 13) b.ext('moon', 0, y0, z, .085, .012, pc);
    if (P == 9) b.box(0, .015, 0, .347 * bw, .2, .247 * bd, pc, { r: .06 });
    // bas
    if (Bt == 2) b.cyl(0, -.2, 0, .16 * bw, .27 * bw, .28, bc, { seg: 18 });
    if (Bt == 3) b.cyl(0, -.48, 0, .16 * bw, .32 * bw, .56, tc, { seg: 18 }).cyl(0, .05, 0, .175 * bw, .17 * bw, .05, bc, { seg: 18 });
    if (Bt == 5) b.cyl(0, -.54, 0, .165 * bw, .29 * bw, .62, bc, { seg: 18 }).cyl(0, -.5, 0, .282 * bw, .286 * bw, .03, shade(bc, .3), { seg: 18 });
    if (Bt == 6) b.cyl(0, -.24, 0, .165 * bw, .29 * bw, .32, tc, { seg: 18 }).cyl(0, .05, 0, .176 * bw, .172 * bw, .05, bc, { seg: 18 }).cyl(0, -.24, 0, .292 * bw, .292 * bw, .025, bc, { seg: 18 });
    if (Bt == 9) b.cyl(0, -.07, 0, .18 * bw, .37 * bw, .06, bc, { seg: 24 }).cyl(0, -.11, 0, .2 * bw, .35 * bw, .05, shade(bc, .35), { seg: 24 }).cyl(0, -.03, 0, .17 * bw, .33 * bw, .06, shade(bc, .5), { seg: 24 });
    if (Bt == 10) { b.cyl(0, -.24, 0, .16 * bw, .245 * bw, .32, bc, { seg: 18 }); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; b.box(Math.cos(a) * .205 * bw, -.23, Math.sin(a) * .205 * bw, .018, .29, .018, shade(bc, i % 2 ? .4 : -.3), { r: 0, ry: -a, rz: Math.cos(a) * .27, rx: -Math.sin(a) * .27 }); } b.box(0, .06, 0, .35 * bw, .04, .25 * bd, DARK, { r: .012 }); }
    if (Bt == 11) for (let i = 0; i < 4; i++) b.cyl(0, -.02 - i * .1, 0, (.17 + i * .03) * bw, (.23 + i * .035) * bw, .12, i % 2 ? shade(bc, .3) : bc, { seg: 20 });
    // accessoires de cou et de dos
    if (L.acc == 17) for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; b.sph(Math.cos(a) * .135, .4 + (Math.sin(a) < 0 ? .05 : -.06 * Math.sin(a)), Math.sin(a) * .13 * bd, .036, [ak || '#ff8fb4', '#ffc23c', WHITE][i % 3], { seg: 7, sy: .8 }); }
    if (L.acc == 18) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.ext('leaf', s * (.12 + i * .055), .4 - i * .035, -.17 - i * .006, .24 - i * .03, .02, i % 2 ? shade(ak || '#ffffff', -.05) : ak || '#ffffff', { rz: -s * (2.4 + i * .1), sx: .8 });
    if (L.acc == 20) b.box(0, .12, f + .006, .03, .5, .014, ak || '#a9683c', { r: .004, rz: .72 }).box(.19 * bw, -.1, .05, .09, .17, .2, ak || '#a9683c', { r: .03 }).box(.238 * bw, -.04, .05, .012, .1, .2, shade(ak || '#a9683c', -.25), { r: .004 });
    if (L.acc == 21) b.sph(0, -.02, -.24, .08, ak || '#f07a2b', { sz: 1.7, rx: .5 }).sph(0, .08, -.37, .1, ak || '#f07a2b', { sy: 1.5, rx: -.4 }).sph(0, .23, -.41, .065, WHITE, { sy: 1.4 });
    if (L.acc == 3) b.tor(0, .47, 0, .1, .045, ak || '#ffc23c', { rx: 1.5708 }).box(.08, .2, .13 * bd, .08, .26, .04, ak || '#ffc23c');
    if (L.acc == 6) b.box(0, .06, -.2, .28, .36, .16, ak || '#ff5f4a', { r: .07 }).box(0, .1, -.29, .18, .14, .05, ak ? shade(ak, .35) : '#ffc23c', { r: .02 }).box(-.1, .1, f - .005, .04, .34, .02, ak || '#ff5f4a', { r: .005 }).box(.1, .1, f - .005, .04, .34, .02, ak || '#ff5f4a', { r: .005 });
    if (L.acc == 8) b.ext('tri', -.05, .43, f - .01, .045, .03, ak || '#e8304a', { rz: 1.5708 }).ext('tri', .05, .43, f - .01, .045, .03, ak || '#e8304a', { rz: -1.5708 }).sph(0, .43, f + .012, .018, shade(ak || '#e8304a', -.25), { seg: 8 });
    if (L.acc == 9) for (let i = 0; i < 11; i++) { const a = -.2 + i / 10 * 3.54; b.sph(Math.cos(a) * .1, .45 - Math.sin(a) * .1, .07 + Math.sin(a) * .055 * bd, .02, ak || '#fbf3ea', { seg: 7 }); }
    if (L.acc == 12) for (const s of [-1, 1]) b.ext('leaf', s * .22, .42, -.16, .26, .015, ak || '#ff9fb8', { rz: -s * .9, sx: .9 }).ext('leaf', s * .18, .14, -.16, .18, .015, shade(ak || '#ff9fb8', .35), { rz: -s * 2.1, sx: .9 }).cyl(s * .22, .4, -.15, .05, .05, .012, '#ffc23c', { rx: 1.5708, seg: 12 });
    if (L.acc == 15) b.box(-.045, .26, f - .002, .03, .2, .012, ak || '#3a4fb0', { r: 0, rz: .22 }).box(.045, .26, f - .002, .03, .2, .012, ak || '#3a4fb0', { r: 0, rz: -.22 }).cyl(0, .18, f + .004, .055, .055, .02, GOLD, { rx: 1.5708, seg: 18 }).ext('star', 0, .19, f + .028, .028, .006, WHITE);
  });
  const head = J.head = joint(body, 0, .52, 0); head.scale.setScalar(A.h);
  const grey = age == 'senior';
  put(head, b => {
    b.sph(0, .2, 0, .235, sk, { sy: 1.02, seg: 22 }).sph(-.235, .19, 0, .05, sk).sph(.235, .19, 0, .05, sk);
    const nk = shade(sk, -.1); if (L.nose == 0) b.sph(0, .165, .235, .028, nk); if (L.nose == 1) b.sph(0, .165, .234, .018, nk); if (L.nose == 2) b.cyl(0, .13, .245, .005, .03, .075, nk, { rx: 1.25, seg: 8 }); if (L.nose == 3) b.sph(0, .16, .23, .034, nk, { sx: 1.45, sy: .85 }); if (L.nose == 4) b.sph(0, .17, .24, .024, nk, { sy: .9 }).sph(0, .188, .226, .018, nk, { sy: 1.6 });
    const pink = '#' + new THREE.Color(sk).lerp(new THREE.Color('#ff5a5a'), L.face == 3 ? .6 : .38).getHexString(), bk = L.hair == 9 && !grey ? '#5a3524' : shade(hc, -.2);
    for (const x of [-1, 1]) {
      b.sph(x * .135, .125, .188, L.face == 3 ? .048 : .036, pink, { sz: .25, ry: x * .6 });
      if (L.brow == 3) b.box(x * .066, .287, .206, .042, .014, .02, bk, { r: .006, rz: x * .35, ry: x * .3 }).box(x * .104, .288, .194, .042, .014, .02, bk, { r: .006, rz: x * -.45, ry: x * .4 });
      else b.box(x * .085, L.brow == 1 ? .279 : .285, .2, .075, [.018, .032, .009, 0, .021][L.brow] || .018, .02, bk, { r: L.brow == 2 ? .004 : .008, rz: x * (L.brow == 4 ? .3 : -.12), ry: x * .35 });
      if (grey) b.box(x * .155, .2, .172, .03, .006, .01, shade(sk, -.22), { r: 0, rz: x * -.3, ry: x * .8 }).box(x * .155, .185, .174, .028, .006, .01, shade(sk, -.22), { r: 0, rz: x * .25, ry: x * .8 });
    }
    if (L.face == 1) for (const [x, y] of [[-.09, .15], [-.115, .165], [-.07, .168], [.09, .15], [.115, .165], [.07, .168], [-.1, .182], [.1, .182]]) b.sph(x, y, Math.sqrt(.0555 - x * x - (y - .2) * (y - .2)), .0085, shade(sk, -.32), { seg: 5 });
    if (L.face == 2) b.sph(.075, .1, .205, .011, '#4a2b1d', { seg: 6 });
    if (L.face == 4) for (const x of [-1, 1]) b.sph(x * .085, .243, .192, .044, '#22a7a0', { sy: .42, sz: .4, ry: x * .35 });
    if (L.face == 5) b.box(-.13, .125, .19, .075, .028, .012, '#f1dcb8', { r: .006, rz: .5, ry: -.6 }).box(-.13, .125, .196, .024, .026, .012, '#e0c08c', { r: 0, rz: .5, ry: -.6 });
    if (L.face == 6) for (const x of [-1, 1]) b.box(x * .13, .145, .19, .075, .014, .012, '#12a89c', { r: 0, rz: x * .15, ry: x * .6 }).box(x * .13, .122, .188, .075, .014, .012, '#ffc23c', { r: 0, rz: x * .15, ry: x * .6 }).box(x * .13, .099, .184, .07, .014, .012, '#ff5f4a', { r: 0, rz: x * .15, ry: x * .6 });
    if (L.face == 8) for (const x of [-1, 1]) for (let i = 0; i < 3; i++) b.box(x * .15, .1 + i * .024, .19, .09, .006, .006, '#33304a', { r: 0, rz: x * (i - 1) * .2, ry: x * .75 });
    if (L.face == 9) b.ext('star', .125, .135, .2, .036, .008, '#ffc23c', { ry: .6, rz: .2 });
    if (L.face == 10) for (const x of [-1, 1]) for (let i = 0; i < 3; i++) b.sph(x * (.09 + i * .008), .148 - i * .026, .214 - i * .006, .0115 - i * .002, GOLD, { seg: 7, sy: 1.3 });
    if (L.face == 11) for (const x of [-1, 1]) b.box(x * .115, .14, .198, .1, .018, .012, '#e8304a', { r: 0, rz: x * -.2, ry: x * .55 });
    if (L.face == 7) for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, x = s * (.1 + (i * 7 % 5) * .014), y = .13 + (i * 5 % 6) * .014; b.sph(x, y, Math.sqrt(Math.max(.02, .0565 - x * x - (y - .2) * (y - .2))), .0075, ['#ffe28a', '#ffffff', '#ff9fd8'][i % 3], { glow: 1, seg: 5 }); }
    const mo = '#a83a3f', M = L.mouth;
    if (M == 0) b.tor(0, .115, .212, .042, .009, mo, { rz: 3.5, rx: -.15, arc: 2.4 }); if (M == 1) b.tor(0, .11, .213, .028, .009, mo, { rz: 3.6, rx: -.15, arc: 2.1 }); if (M == 2) b.box(0, .078, .214, .06, .013, .015, mo, { r: .005 }); if (M == 3) b.sph(0, .085, .2, .05, mo, { sy: .6, sz: .4 }).box(0, .092, .215, .06, .014, .01, WHITE, { r: .004 });
    if (M == 4) b.tor(0, .058, .212, .034, .009, mo, { rz: .45, rx: -.15, arc: 2.2 }); if (M == 5) b.sph(0, .083, .208, .022, mo, { sz: .5 }); if (M == 6) b.sph(0, .09, .2, .046, mo, { sy: .5, sz: .4 }).sph(.012, .068, .216, .024, '#ff8f9f', { sy: 1.3, sz: .4 });
    if (M == 7) b.sph(-.016, .092, .211, .023, '#d92f4a', { sy: .6, sz: .5, rz: .2 }).sph(.016, .092, .211, .023, '#d92f4a', { sy: .6, sz: .5, rz: -.2 }).sph(0, .078, .211, .032, '#e8455f', { sy: .5, sz: .5 }); if (M == 8) b.sph(0, .083, .2, .056, mo, { sy: .62, sz: .4 }).box(-.014, .088, .217, .022, .024, .01, WHITE, { r: .003 }).box(.014, .088, .217, .022, .024, .01, WHITE, { r: .003 });

    if (M == 9) b.tor(.012, .1, .212, .036, .009, mo, { rz: 4, rx: -.15, arc: 1.7 });
    if (M == 10) b.box(0, .088, .212, .075, .012, .014, mo, { r: .004 }).cyl(-.024, .068, .218, .008, 0, .022, WHITE, { seg: 5 }).cyl(.024, .068, .218, .008, 0, .022, WHITE, { seg: 5 });
    // coiffures
    const cov = COVER.includes(L.hat), h = cov && [3, 6, 13, 17, 19, 21, 26, 28].includes(L.hair) ? 8.5 : L.hair, cap = (r = .252) => b.sph(0, .245, -.035, r, hc, { seg: 20 }), el = (x, y, z, k = '#ff5f4a') => b.tor(x, y, z, .05, .02, k);
    if (cov) b.add = function (g, x, y, ...r) { return y > (h == 7 ? .3 : .37) ? b : Build.prototype.add.call(b, g, x, y, ...r); }; // rien ne traverse le chapeau
    if (h == 8.5) cap(.25);
    if (h == 0) { cap(); for (const x of [-.13, -.04, .06, .14]) b.sph(x, .4, .12 - Math.abs(x) * .3, .075, hc, { sy: .7, rz: x }); }
    if (h == 1) { cap(.262); b.box(0, -.14, -.13, .44, .44, .18, hc, { r: .09 }).sph(-.2, .16, .0, .09, hc, { sy: 2 }).sph(.2, .16, 0, .09, hc, { sy: 2 }).sph(.09, .4, .1, .11, hc, { sy: .55, rz: -.5 }); }
    if (h == 2) { cap(.262); b.box(0, .02, -.06, .54, .3, .32, hc, { r: .11 }).box(0, .33, .15, .36, .09, .12, hc, { r: .04, rx: .35 }); }
    if (h == 3) { cap(); b.sph(0, .53, -.08, .12, hc).tor(0, .45, -.07, .07, .02, '#ffc23c', { rx: 1.4 }); }
    if (h == 4) cov ? b.sph(0, .22, -.12, .29, hc, { seg: 20 }) : b.sph(0, .37, -.125, .33, hc, { seg: 20 }); // sous un chapeau, l’afro se tasse
    if (h == 5) { cap(); b.sph(0, .36, -.29, .09, hc).sph(0, .18, -.36, .1, hc, { sy: 2.1, rx: .25 }).tor(0, .35, -.25, .05, .02, '#ff5f4a'); }
    if (h == 6) for (let i = 0; i < 6; i++) { const a = -.6 + i * .42; b.cyl(0, .4 + Math.cos(a) * .04 - Math.max(0, i - 3) * .07, .15 - i * .075, .01, .06, .22, hc, { rx: -a + .5, seg: 8 }); }
    if (h == 7) { b.sph(0, .25, -.05, .25, hc); for (let i = 0; i < 26; i++) { const a = i * 2.4, y = .18 + (i / 26) * .28, r = Math.sqrt(Math.max(0, .075 - (y - .2) * (y - .2))); const z = Math.sin(a) * r - .03; if (z < .12 || y > .36) b.sph(Math.cos(a) * r, y, z, .085, hc, { seg: 8 }); } }
    if (h == 8) b.sph(0, .235, -.02, .238, shade(hc, .08), { seg: 20 });
    if (h == 10) { cap(); for (const x of [-1, 1]) for (let i = 0; i < 5; i++) b.sph(x * (.2 + i * .008), .1 - i * .085, -.05 + i * .02, .06 - i * .004, hc, { seg: 8 }); for (const x of [-1, 1]) b.sph(x * .235, -.32, .04, .035, '#ff5f4a'); }
    if (h == 11) { cap(); b.sph(-.08, .4, .1, .17, hc, { sy: .5, rz: .45, sz: .9 }).sph(-.19, .3, .1, .08, hc, { sy: 1.3 }); }
    if (h == 12) { cap(); b.sph(-.09, .39, .1, .1, hc, { sy: .55, rz: .5 }).sph(.09, .39, .1, .1, hc, { sy: .55, rz: -.5 }); for (const x of [-1, 1]) b.sph(x * .27, .27, -.04, .08, hc).tor(x * .225, .26, -.03, .04, .018, '#ffc23c', { ry: 1.5708 }).sph(x * .33, .1, -.03, .085, hc, { sy: 2, rz: x * .25 }); }
    if (h == 13) { cap(); for (const x of [-1, 1]) b.sph(x * .17, .46, -.04, .115, hc).tor(x * .13, .4, -.035, .06, .016, '#ff8fb4', { rx: 1.4, ry: x * .5 }); b.sph(-.08, .39, .12, .09, hc, { sy: .5, rz: .3 }).sph(.08, .39, .12, .09, hc, { sy: .5, rz: -.3 }); }
    if (h == 14) { cap(.262); b.sph(.07, .4, .1, .13, hc, { sy: .55, rz: -.45 }); for (const x of [-1, 1]) for (let i = 0; i < 6; i++) b.sph(x * (.21 + (i % 2) * .035), .2 - i * .085, -.03 + (i % 2) * .03, .085 - i * .004, hc, { seg: 9 }); for (let i = 0; i < 15; i++) b.sph((i % 3 - 1) * .13, .1 - (i / 3 | 0) * .1, -.2 + (i % 2) * .03, .1, hc, { seg: 9 }); }
    if (h == 15) { cap(.262); b.box(0, .285, .14, .38, .1, .13, hc, { r: .04 }).box(0, -.06, -.13, .46, .4, .2, hc, { r: .08 }).box(-.23, -.02, .0, .07, .36, .18, hc, { r: .03 }).box(.23, -.02, .0, .07, .36, .18, hc, { r: .03 }); }
    if (h == 16) { cap(.258); for (let i = 0; i < 16; i++) { const a = 2.6 + i / 15 * 4.23, r = .245; b.cyl(Math.cos(a) * r, -.16 - (i % 3) * .03, Math.sin(a) * r * .95 - .02, .032, .026, .42 + (i % 3) * .03, i % 4 ? hc : shade(hc, .18), { seg: 7 }).sph(Math.cos(a) * r, .24, Math.sin(a) * r * .95 - .02, .04, hc, { seg: 7 }); } b.cyl(-.21, -.1, .1, .02, .02, .04, GOLD, { seg: 8 }); }
    if (h == 17) { b.sph(0, .235, -.03, .245, hc, { seg: 20 }).sph(0, .45, .1, .17, hc, { sx: 1.15, sy: .72, sz: 1.05, rx: -.25 }).sph(0, .43, -.06, .17, hc, { sx: 1.1, sy: .6 }); }
    if (h == 18) { b.sph(0, .27, -.015, .272, hc, { sy: .84, seg: 22 }).cyl(0, .235, -.02, .268, .272, .08, hc, { seg: 24 }).box(0, .24, .17, .4, .1, .12, hc, { r: .03 }).box(0, .1, -.13, .5, .2, .26, hc, { r: .08 }); }
    if (h == 19) { cap(); for (let i = 0; i < 13; i++) { const a = i * 2.4, r = i ? .16 : 0, x = Math.cos(a) * r, z = Math.sin(a) * r - .04; b.cyl(x * 1.25, .38 + (i ? 0 : .04), z * 1.25, .005, .07, .2, hc, { rz: -x * 4.2, rx: (z + .04) * 4.2, seg: 7 }); } }
    if (h == 20) { cap(.258); b.sph(-.07, .4, .1, .14, hc, { sy: .5, rz: .4 }).sph(.2, .18, .02, .1, hc, { sy: 1.3 }); for (let i = 0; i < 7; i++) b.sph(.2 - i * .008, .06 - i * .075, .06 + Math.min(i, 3) * .032, .062 - i * .005, i % 2 ? hc : shade(hc, .1), { seg: 8 }); b.sph(.145, -.46, .155, .03, '#12a89c', { seg: 8 }).cyl(.143, -.56, .155, .03, .01, .08, hc, { seg: 7 }); }
    if (h == 21) { cap(); b.tor(0, .47, -.03, .045, .02, '#ffc23c', { rx: 1.5708 }); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; b.sph(Math.cos(a) * .08, .56, Math.sin(a) * .08 - .03, .09, hc, { sx: 1.1, sy: .5, sz: .5, ry: -a, rz: .5, seg: 8 }); } b.sph(0, .57, -.03, .06, hc); }
    if (h == 22) { b.sph(0, .232, -.022, .238, shade(hc, .3), { seg: 20 }).sph(0, .39, -.03, .2, hc, { sy: .5, seg: 16 }).box(0, .38, .1, .28, .08, .12, hc, { r: .03 }); }
    if (h == 23) { cap(.266); b.box(0, -.5, -.16, .5, .78, .15, hc, { r: .07 }).sph(.09, .41, .09, .13, hc, { sy: .5, rz: -.5 }); for (const x of [-1, 1]) for (let i = 0; i < 8; i++) b.sph(x * (.21 + (i % 2) * .03), .18 - i * .095, .0 - i * .008, .08, i % 3 ? hc : shade(hc, .16), { seg: 8 }); b.ext('star', -.2, .36, .12, .045, .02, '#ffd84a', { ry: -.7 }); }
    if (h == 24) { b.sph(0, .232, -.022, .238, shade(hc, .3), { seg: 20 }).sph(-.04, .37, 0, .2, hc, { sy: .55, rz: .25, sz: 1.1 }).sph(-.17, .32, .08, .11, hc, { sy: 1.1, rz: .5 }).sph(-.215, .22, .07, .07, hc, { sy: 1.4 }); }
    if (h == 25) { cap(.264); b.box(0, -.68, -.15, .46, .98, .13, hc, { r: .065 }).box(0, .29, .16, .36, .09, .1, hc, { r: .035 }).box(-.225, -.42, -.0, .08, .7, .12, hc, { r: .035 }).box(.225, -.42, -.0, .08, .7, .12, hc, { r: .035 }).box(0, -.69, -.15, .47, .1, .135, shade(hc, .35), { r: .04 }); }
    if (h == 26) { cap(); for (let i = 0; i < 12; i++) { const a = i * 2.4, r = .05 + (i % 4) * .045, x = Math.cos(a) * r, z = Math.sin(a) * r - .04; b.cyl(x, .4, z, 0, .075, .3 - r * .6 + (i % 3) * .06, i % 3 ? hc : shade(hc, .35), { rz: -x * 2, rx: z * 1.6 - .15, seg: 6 }); } }
    if (h == 27) { cap(.262); for (const x of [-1, 1]) for (let i = 0; i < 6; i++) b.sph(x * (.215 + (i % 2) * .015), .2 - i * .08, -.02, .085 - i * .003, i < 3 ? hc : shade(hc, x > 0 ? .45 : -.4), { seg: 9 }); b.box(0, -.2, -.14, .42, .5, .16, hc, { r: .07 }).sph(.07, .4, .1, .13, hc, { sy: .5, rz: -.45 }); }
    if (h == 28) { b.sph(0, .232, -.022, .238, shade(hc, .25), { seg: 20 }); for (let i = 0; i < 18; i++) { const a = -.75 + (i / 17) * 2.9; b.sph(((i * 7) % 3 - 1) * .055, .22 + Math.cos(a) * .26, -Math.sin(a) * .24, .08, i % 3 ? hc : shade(hc, .14), { seg: 8 }); } }
    if (h == 29) { cap(.258); b.box(0, -.1, -.13, .44, .4, .17, hc, { r: .08 }).sph(0, .44, -.12, .1, hc).tor(0, .4, -.1, .06, .018, '#ff5f4a', { rx: 1.1 }).sph(-.17, .3, .13, .06, hc, { sy: 1.6, rz: -.3 }).sph(.17, .3, .13, .06, hc, { sy: 1.6, rz: .3 }); for (const x of [-1, 1]) b.box(x * .225, -.02, .02, .06, .3, .1, hc, { r: .028 }); }
    delete b.add;
    // barbes
    if (L.beard == 1 || L.beard == 6) b.sph(-.035, .13, .218, .042, hc, { sy: .4, rz: .35, sz: .5 }).sph(.035, .13, .218, .042, hc, { sy: .4, rz: -.35, sz: .5 });
    if (L.beard == 2 || L.beard == 3) { b.sph(0, .055, .05, .19, hc, { sy: L.beard == 3 ? .95 : .55, sz: .9 }); if (L.beard == 3) b.sph(0, -.07, .13, .11, hc, { sy: 1.3 }); }
    if (L.beard == 4) b.sph(0, .022, .175, .05, hc, { sy: 1.1, sz: .8 }).sph(-.028, .128, .22, .032, hc, { sy: .35, rz: .3, sz: .5 }).sph(.028, .128, .22, .032, hc, { sy: .35, rz: -.3, sz: .5 });
    if (L.beard == 5) for (const x of [-1, 1]) b.sph(x * .2, .12, .09, .055, hc, { sy: 1.8, sz: .9 });
    if (L.beard == 6) for (const x of [-1, 1]) b.tor(x * .085, .148, .205, .024, .009, hc, { ry: x * .4, rz: x > 0 ? 3.6 : 4.2, arc: 3.6 });
    if (L.beard == 7) { b.sph(0, .055, .05, .19, hc, { sy: .6, sz: .9 }); for (let i = 0; i < 4; i++) b.sph(0, -.06 - i * .065, .18 - i * .012, .048 - i * .005, i % 2 ? hc : shade(hc, .05), { seg: 8 }); b.tor(0, -.27, .14, .024, .012, GOLD, { rx: 1.5708 }); }
    // lunettes, bijoux, casque
    const ink = ak || '#33304a';
    if (L.acc == 1) { for (const x of [-1, 1]) b.tor(x * .09, .2, .235, .058, .01, ink, { ry: x * .25 }); b.box(0, .2, .245, .05, .012, .012, ink, { r: 0 }); }
    if (L.acc == 2) b.box(-.09, .15, .222, .14, .09, .03, ak || '#2b2740', { r: .025, ry: -.25 }).box(.09, .15, .222, .14, .09, .03, ak || '#2b2740', { r: .025, ry: .25 }).box(0, .2, .24, .08, .015, .02, GOLD, { r: 0 });
    if (L.acc == 4) b.tor(0, .22, 0, .28, .02, '#33304a', { arc: 3.1416 }).cyl(-.29, .13, 0, .08, .08, .07, ak || '#ff5f4a', { rz: 1.5708 }).cyl(.21, .13, 0, .08, .08, .07, ak || '#ff5f4a', { rz: 1.5708 });
    if (L.acc == 5) b.tor(-.25, .1, .02, .035, .009, ak || GOLD, { ry: 1.2 }).tor(.25, .1, .02, .035, .009, ak || GOLD, { ry: -1.2 });
    if (L.acc == 7) for (const x of [-1, 1]) b.ext('heart', x * .092, .2, .228, .068, .018, ak || '#ff4b6e', { ry: x * .25 }); if (L.acc == 7) b.box(0, .2, .24, .05, .014, .014, ak || '#ff4b6e', { r: 0 });
    if (L.acc == 10) b.cyl(-.088, .18, .205, .056, .056, .025, ink, { rx: 1.5708, ry: -.35, seg: 16 }).tor(0, .24, 0, .247, .008, ink, { rx: 1.5708, ry: .0, rz: .0 });
    if (L.acc == 11) b.tor(.09, .2, .235, .06, .011, ak || GOLD, { ry: .25 }).cyl(.14, -.02, .2, .004, .004, .18, ak || GOLD, { seg: 4, rz: -.1 });
    if (L.acc == 13) b.tor(0, .3, -.01, .238, .03, ak || '#ff5f4a', { rx: 1.5 }).sph(.12, .28, -.23, .04, ak || '#ff5f4a').box(.14, .12, -.25, .06, .16, .02, ak || '#ff5f4a', { rz: .2 }).box(.08, .13, -.26, .05, .14, .02, ak || '#ff5f4a', { rz: -.1 });
    if (L.acc == 14) for (const x of [-1, 1]) b.box(x * .09, .148, .234, .125, .015, .016, ink, { r: 0, ry: x * .25 }).box(x * .09, .238, .234, .125, .015, .016, ink, { r: 0, ry: x * .25 }).box(x * .035, .148, .245, .014, .1, .016, ink, { r: 0 }).box(x * .148, .148, .216, .014, .1, .016, ink, { r: 0 }); if (L.acc == 14) b.box(0, .2, .247, .06, .014, .014, ink, { r: 0 });
    if (L.acc == 16) { for (const x of [-1, 1]) b.ext('star', x * .092, .2, .228, .078, .018, ak || '#ffc23c', { ry: x * .25 }); b.box(0, .2, .24, .05, .014, .014, ak || '#ffc23c', { r: 0 }); }
    if (L.acc == 19) { for (const x of [-1, 1]) b.tor(x * .085, .2, .226, .056, .022, ak || '#8f5fae', { ry: x * .3, sy: .8 }).ext('leaf', x * .2, .28, .17, .1, .012, shade(ak || '#8f5fae', .3), { rz: -x * .8, ry: x * .6 }); b.box(0, .185, .238, .05, .04, .02, ak || '#8f5fae', { r: .008 }).sph(0, .235, .245, .016, GOLD, { seg: 7 }); }
    // chapeaux
    const t = L.hat, afro = h == 4, big = h == 7 ? (cov ? 1.05 : 1.14) : [1, 2, 14, 15, 18, 20, 23, 16].includes(h) ? 1.04 : 1, up = cov ? (h == 7 ? .02 : 0) : afro ? .25 : h == 7 ? .04 : h == 3 || h == 21 ? .03 : 0;
    if (t == 1) b.sph(0, .31 + up, -.03, .265 * big, hk || '#ff5f4a', { sy: .82 }).tor(0, .3 + up, -.03, .24 * big, .04, hk ? shade(hk, .35) : '#ffc23c', { rx: 1.45 }).sph(0, .56 + up * 1.4, -.05, .06, WHITE);
    if (t == 2) b.sph(0, .3 + up, -.02, .268 * big, hk || '#3a4fb0', { sy: .75 }).box(0, .3 + up, .25, .3, .03, .2, hk || '#3a4fb0', { r: .012, rx: .12 });
    if (t == 3) b.sph(.03, .42, -.04, .29 * big, hk || '#e8452c', { sy: .32, rz: -.18 }).cyl(.05, .5, -.04, .012, .012, .06, hk || '#e8452c');
    if (t == 4) b.cyl(0, .39, -.03, .4, .4, .025, hk || '#f0d493', { seg: 26 }).cyl(0, .4, -.03, .22, .24, .15, hk || '#f0d493', { seg: 22 }).cyl(0, .41, -.03, .243, .245, .05, hk ? shade(hk, -.35) : '#e8452c', { seg: 22 });
    if (t == 5) for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; b.sph(Math.cos(a) * .24 * (afro ? 1.34 : big), afro ? .44 : .37, Math.sin(a) * .24 * (afro ? 1.34 : big) - (afro ? .125 : .03), .055, [hk || '#ff8fb4', '#ffc23c', WHITE, '#3fa65a'][i % 4], { seg: 8 }); }
    if (t == 6) for (const x of [-1, 1]) b.cyl(x * .14, .4 + up, afro ? -.08 : 0, 0, .08, .16, hk || hc, { seg: 4, rz: -x * .2 }).cyl(x * .14, .41 + up, afro ? -.055 : .025, 0, .045, .1, '#ff8fb4', { seg: 4, rz: -x * .2 });
    if (t == 7) { const k = hk || GOLD, y = .4 + up; b.cyl(0, y, -.03, .2, .185, .07, k, { seg: 20 }); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; b.cyl(Math.cos(a) * .185, y + .06, Math.sin(a) * .185 - .03, 0, .05, .11, k, { seg: 5 }).sph(Math.cos(a) * .185, y + .18, Math.sin(a) * .185 - .03, .02, ['#e8304a', '#5fe0c8'][i % 2], { seg: 6 }); } }
    if (t == 8) b.cyl(0, .39, -.03, .32, .32, .025, hk || DARK, { seg: 26 }).cyl(0, .41, -.03, .21, .2, .34, hk || DARK, { seg: 22 }).cyl(0, .42, -.03, .206, .206, .06, hk ? shade(hk, -.4) : '#e8304a', { seg: 22 });
    if (t == 9) b.cyl(0, .38, -.03, .4, .38, .03, hk || '#a9683c', { seg: 26, sz: .82 }).tor(-.0, .41, -.03, .37, .03, hk || '#a9683c', { rx: 1.5708, sy: .8 }).cyl(0, .4, -.03, .17, .22, .2, hk || '#a9683c', { seg: 18 }).box(0, .56, -.03, .06, .06, .26, shade(hk || '#a9683c', -.3), { r: .02 }).cyl(0, .41, -.03, .222, .224, .04, hk ? shade(hk, -.4) : '#5a3524', { seg: 18 });
    if (t == 10) b.cyl(0, .4, -.03, .2 * big, .245 * big, .16, hk || '#a9e0d2', { seg: 22 }).cyl(0, .32, -.03, .25 * big, .37 * big, .1, hk ? shade(hk, -.12) : '#8fd0c0', { seg: 24 });
    if (t == 11) b.cyl(0, .37, -.03, .4, .4, .025, hk || '#4b3a8c', { seg: 26 }).cyl(.02, .39, -.03, .1, .22, .26, hk || '#4b3a8c', { seg: 18 }).cyl(.05, .63, -.05, .0, .1, .26, hk || '#4b3a8c', { seg: 14, rz: -.25, rx: -.2 }).cyl(0, .39, -.03, .222, .224, .05, '#ffc23c', { seg: 18 }).ext('star', 0, .52, .15, .05, .02, '#ffd84a', { rx: -.4 }).ext('moon', -.1, .46, .14, .035, .02, '#ffd84a', { ry: -.5, rx: -.3 });
    if (t == 12) { const k = hk || '#ff5f4a', y = .46 + up; b.ext('tri', -.1, y, -.02, .11, .07, k, { rz: 1.5708 }).ext('tri', .1, y, -.02, .11, .07, k, { rz: -1.5708 }).sph(0, y, .015, .042, shade(k, -.25)); }
    if (t == 13) b.sph(0, .27 + up, -.03, .268 * big, hk || '#8d5633', { sy: .95, seg: 20 }).box(-.24, .06, -.02, .07, .2, .16, hk || '#8d5633', { r: .03 }).box(.24, .06, -.02, .07, .2, .16, hk || '#8d5633', { r: .03 }).tor(-.085, .4, .18, .058, .018, GOLD, { rx: -.5 }).tor(.085, .4, .18, .058, .018, GOLD, { rx: -.5 }).sph(-.085, .4, .175, .05, '#bfeaf5', { sz: .4, rx: -.5 }).sph(.085, .4, .175, .05, '#bfeaf5', { sz: .4, rx: -.5 }).tor(0, .37, -.03, .262 * big, .016, DARK, { rx: 1.35 });
    if (t == 14) { b.cyl(0, .38, -.03, .21, .21, .12, hk || WHITE, { seg: 22 }); for (let i = 0; i < 6; i++) b.sph(Math.cos(i * 1.047) * .14, .56, Math.sin(i * 1.047) * .14 - .03, .13, hk || WHITE, { seg: 10 }); b.sph(0, .6, -.03, .15, hk || WHITE); }
    if (t == 15) b.tor(0, .6 + up, -.03, .18, .025, hk || '#ffe28a', { rx: 1.5, glow: 1 });
    if (t == 16) b.sph(0, .33 + up, -.03, .262 * big, hk || '#e8304a', { sy: .7 }).cyl(.05, .46, -.05, .05, .19, .2, hk || '#e8304a', { rz: -.35, seg: 14 }).cyl(.17, .5, -.06, .03, .07, .18, hk || '#e8304a', { rz: -1.5, seg: 10 }).sph(.29, .55, -.06, .06, WHITE).tor(0, .33 + up, -.03, .245 * big, .045, WHITE, { rx: 1.45 });
    if (t == 17) for (const x of [-1, 1]) b.cyl(x * .1, .42 + up, 0, .009, .009, .22, DARK, { rz: -x * .3, seg: 6 }).sph(x * .135, .66 + up, 0, .045, hk || '#ffc23c', { glow: 1, seg: 10 }); if (t == 17) b.tor(0, .24, -.01, .25 * big, .014, DARK, { arc: 3.1416 });
    if (t == 19) for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, q = (afro ? .3 : .25) * big; b.ext('star', Math.sin(a) * q, .42 + up, Math.cos(a) * q - .03, i ? .05 : .075, .016, hk || '#ffd84a', { ry: a }); } if (t == 19) b.tor(0, .39 + up, -.03, (afro ? .3 : .245) * big, .012, GOLD, { rx: 1.5708 });
    if (t == 20) { const k = hk || DARK; b.sph(0, .39, -.03, .25, k, { sy: .7 }).cyl(0, .37, -.03, .36, .36, .025, k, { seg: 3, ry: 0 }); for (let i = 0; i < 3; i++) { const a = i * 2.0944 + 3.1416; b.box(Math.sin(a) * .22, .37, Math.cos(a) * .22 - .03, .46, .15, .035, k, { ry: a, rx: 0, r: .015 }).box(Math.sin(a) * .222, .51, Math.cos(a) * .222 - .03, .47, .018, .042, GOLD, { ry: a, r: 0 }); } b.sph(0, .455, .15, .035, WHITE, { seg: 8 }).box(0, .43, .16, .1, .012, .012, WHITE, { r: 0, rz: .5 }).box(0, .43, .16, .1, .012, .012, WHITE, { r: 0, rz: -.5 }); }
    if (t == 21) for (const x of [-1, 1]) for (let i = 0; i < 4; i++) b.cyl(x * (.14 + i * .022 - (i > 2 ? .012 : 0)), .39 + up + i * .06, .02, .036 - i * .009, .045 - i * .009, .075, i % 2 ? shade(hk || '#f1e3c8', -.12) : hk || '#f1e3c8', { rz: -x * (.5 - i * .25), seg: 9 });
    if (t == 22) { const y = .42 + up, X = -.15; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; b.sph(X + Math.cos(a) * .075, y + Math.sin(a) * .075, .11, .058, hk || '#ff8fb4', { sz: .5, seg: 9 }); } b.sph(X, y, .135, .04, '#ffc23c', { seg: 9 }).ext('leaf', X - .12, y - .07, .08, .08, .012, LEAF, { rz: 1.9 }); }
    if (t == 23) b.sph(0, .31, -.03, .275, hk || '#ffc23c', { sy: .85, seg: 20 }).cyl(0, .315, .02, .33, .33, .022, hk || '#ffc23c', { seg: 24 }).box(0, .37, -.03, .05, .185, .5, shade(hk || '#ffc23c', .25), { r: .02 }).cyl(0, .4, .2, .05, .05, .05, '#fff3c0', { rx: 1.5708, glow: 1 });
    if (t == 24) { const k = hk || '#7ab648'; b.sph(0, .355, -.035, .262 * big, k, { sy: .74, seg: 20 }).tor(0, .34, -.035, .25 * big, .024, shade(k, -.15), { rx: 1.5708 }); for (const x of [-1, 1]) b.sph(x * .13, .52, .03, .075, k).sph(x * .13, .53, .085, .045, WHITE, { seg: 9 }).sph(x * .13, .53, .118, .024, DARK, { seg: 7 }); b.tor(0, .46, .205, .055, .008, shade(k, -.45), { rz: 3.4, arc: 2.6, rx: -.5 }); }
    if (t == 25) { const y = .37 + up; b.tor(0, y, -.03, (afro ? .3 : .25) * big, .012, hk || '#dfe5ee', { rx: 1.5708 }); for (let i = -2; i < 3; i++) { const q = (afro ? .3 : .25) * big; b.cyl(Math.sin(i * .3) * q, y, Math.cos(i * .3) * q - .03, 0, .028, .13 - Math.abs(i) * .028, hk || '#dfe5ee', { seg: 4 }).sph(Math.sin(i * .3) * q, y + .13 - Math.abs(i) * .028, Math.cos(i * .3) * q - .03, .017, ['#5fd0ff', '#ff8fb4'][i & 1], { seg: 6 }); } }
    if (t == 18) for (const x of [-1, 1]) b.sph(x * .1, .6 + up, -.02, .062, hk || WHITE, { sy: 3, sz: .6, rz: -x * .16 }).sph(x * .1, .6 + up, .012, .035, '#ff9fb8', { sy: 3.6, sz: .4, rz: -x * .16 });
  });
  // yeux : à part, pour cligner
  const eyes = J.eyes = joint(head, 0, .2, .212), ek = EYEC[L.ec] || EYEC[0];
  put(eyes, b => {
    for (const x of [-1, 1]) {
      const X = x * .085; if (L.acc == 10 && x < 0) continue; const iris = (r, sy, z = 0) => { b.sph(X, 0, z, r, ek, { sy, sz: .5, seg: 12 }); if (L.ec) b.sph(X, 0, z + r * .3, r * .56, '#1b1430', { sy, sz: .5, seg: 10 }); b.sph(X + .012, .018, z + .016, .011, '#fff', { seg: 6 }); };
      if (L.eye == 0 || L.eye == 5) iris(.036, 1.35); if (L.eye == 1) { b.sph(X, 0, -.004, .054, '#fff', { sy: 1.2, sz: .4, seg: 14 }); iris(.037, 1.2, .012); } if (L.eye == 2) { b.sph(X, 0, -.002, .05, '#fff', { sx: 1.15, sy: .72, sz: .4, rz: x * .18, seg: 14 }); iris(.031, 1.05, .01); }
      if (L.eye == 3) b.tor(X, -.018, 0, .034, .0105, L.ec ? ek : '#241a33', { arc: 3.1416 }); if (L.eye == 4) { iris(.038, 1.15); b.sph(X, .022, .0, .046, shade(sk, -.08), { sy: .62, sz: .62, seg: 12 }); }
      if (L.eye == 5) for (let i = 0; i < 3; i++) b.box(X + x * (.022 + i * .013), .036 - i * .012, .004, .028, .007, .008, '#1b1430', { r: 0, rz: x * (1 - i * .42) });
      if (L.eye == 7) { b.sph(X, 0, -.002, .05, L.ec ? ek : '#9ccc3c', { sx: 1.1, sy: .85, sz: .4, rz: x * .25, seg: 14 }).sph(X, 0, .016, .036, '#1b1430', { sx: .32, sz: .3, seg: 9 }).sph(X + .012, .018, .022, .009, '#fff', { seg: 6 }); }
      if (L.eye == 8) b.ext('heart', X, 0, -.004, .05, .022, L.ec ? ek : '#ff4b6e').sph(X + .014, .016, .022, .009, '#fff', { seg: 6 });
      if (L.eye == 6) { b.sph(X, 0, 0, .046, ek, { sy: 1.25, sz: .5, seg: 14 }).sph(X + .014, .022, .02, .014, '#fff', { seg: 7 }).sph(X - .012, -.014, .022, .008, '#fff', { seg: 6 }).ext('star', X - .012, .02, .022, .011, .004, '#fff'); }
    }
  });
  // bras et jambes
  const none = T == 3 || T == 17, up = none ? sk : T == 6 || T == 10 ? WHITE : tc, fore = T == 10 ? WHITE : LONGSL.includes(T) ? tc : sk, aw = L.body == 3 ? .068 : .054;
  const bare = [2, 3, 5, 6, 10, 11].includes(Bt), tight = Bt == 9 ? shade(bc, .55) : null, thigh = tight || (bare ? sk : bc), shin = tight || (Bt == 0 || Bt == 4 || Bt == 7 || Bt == 8 ? bc : sk), wide = Bt == 4 ? 1.35 : Bt == 8 ? .88 : 1;
  for (const [s, x] of [['L', -1], ['R', 1]]) {
    const a = J['a' + s] = joint(body, x * (.17 * bw + .045), .4, 0), e = J['e' + s] = joint(a, 0, -.21, 0);
    put(a, b => { b.sph(0, -.01, 0, aw * 1.15, up).cyl(0, -.21, 0, aw, aw * .92, .2, up); if (T == 13) b.cyl(0, -.2, 0, aw * 1.02, aw * 1.02, .03, pc); });
    put(e, b => { b.sph(0, 0, 0, aw * .92, fore).cyl(0, -.2, 0, aw * .9, aw * .78, .2, fore).sph(0, -.24, 0, .055, sk); if (T == 12) b.cyl(0, -.2, 0, .06, .105, .22, tc, { seg: 12 }); if (T == 8 || T == 15) b.cyl(0, -.2, 0, aw * .86, aw * .86, .03, T == 15 ? WHITE : shade(tc, -.35)); });
    const g = J['l' + s] = joint(root, x * .085 * bw, .72, 0), k = J['k' + s] = joint(g, 0, -.33, 0);
    put(g, b => b.sph(0, 0, 0, .085 * bw, thigh).cyl(0, -.33, 0, .084 * bw, .068 * wide, .33, thigh));
    put(k, b => {
      b.sph(0, 0, 0, .068 * wide, shin).cyl(0, -.32, 0, .066 * wide, .055 * wide * wide, .32, shin); const S0 = L.shoe;
      if (Bt == 7) b.cyl(0, -.27, 0, .07, .07, .07, shade(bc, .45), { seg: 12 });
      if (S0 == 0) b.box(0, -.39, .035, .12, .09, .22, sc, { r: .04 }).box(0, -.39, .035, .125, .03, .225, DARK, { r: .01 });
      if (S0 == 1) b.box(0, -.39, .035, .122, .1, .22, sc, { r: .035 }).cyl(0, -.32, 0, .078, .07, .2, sc).cyl(0, -.14, 0, .082, .08, .03, shade(sc, -.25)).box(0, -.39, .035, .125, .025, .225, DARK, { r: .01 });
      if (S0 == 2) b.box(0, -.375, .035, .1, .06, .2, sk, { r: .028 }).box(0, -.39, .035, .12, .022, .225, '#a9683c', { r: .01 }).box(0, -.345, .075, .112, .035, .035, sc, { r: .01 }).box(0, -.33, -.02, .115, .03, .06, sc, { r: .01 });
      if (S0 == 3) b.box(0, -.388, .03, .115, .072, .21, sc, { r: .034 }).box(0, -.39, .03, .12, .02, .215, DARK, { r: .008 }).box(0, -.325, .06, .06, .016, .04, shade(sc, -.35), { r: .004 });
      if (S0 == 4) b.box(0, -.39, .035, .13, .1, .23, sc, { r: .045 }).cyl(0, -.34, 0, .085, .078, .26, sc).cyl(0, -.1, 0, .088, .088, .03, WHITE).box(0, -.39, .035, .135, .025, .235, shade(sc, -.35), { r: .01 });
      if (S0 == 5) b.box(0, -.388, .035, .1, .07, .2, sk, { r: .032 });
      if (S0 == 6) { b.box(0, -.35, .03, .12, .1, .2, sc, { r: .035 }).cyl(0, -.28, 0, .074, .07, .1, sc).box(0, -.36, .03, .1, .02, .22, STEEL, { r: .005 }); for (const [i, j] of [[-.04, -.05], [.04, -.05], [-.04, .11], [.04, .11]]) b.cyl(i, -.39, j, .028, .028, .026, '#ff8a3c', { rz: 1.5708, seg: 10 }); }
      if (S0 == 8) b.box(0, -.395, .03, .125, .09, .23, shade(sc, -.4), { r: .02 }).box(0, -.325, .035, .115, .075, .2, sc, { r: .034 }).box(0, -.27, .02, .118, .018, .06, GOLD, { r: .004 });
      if (S0 == 9) b.box(0, -.39, .035, .122, .1, .22, sc, { r: .035 }).cyl(0, -.32, 0, .076, .07, .15, sc).ext('star', x * .072, -.23, 0, .04, .01, '#ffd84a', { ry: x * 1.5708 }).box(0, -.39, .035, .125, .022, .225, '#ffd84a', { r: .008 });
      if (S0 == 10) b.box(0, -.385, .03, .1, .06, .2, sc, { r: .028 }).box(0, -.392, .19, .19, .02, .26, sc, { r: .01 }).box(-.045, -.378, .19, .018, .014, .25, shade(sc, -.25), { r: 0 }).box(.045, -.378, .19, .018, .014, .25, shade(sc, -.25), { r: 0 });
      if (S0 == 7) { b.sph(0, -.345, .05, .072, sc, { sy: .75, sz: 1.5 }).sph(0, -.325, .165, .028, WHITE, { seg: 8 }); for (const i of [-1, 1]) b.sph(i * .03, -.265, .06, .022, sc, { sy: 2.4, rx: -.4, seg: 8 }).sph(i * .028, -.31, .135, .009, DARK, { seg: 5 }); }
    });
  }
  const hs = J.hs = [.93, 1, 1.07][L.tall] * A.s; root.scale.setScalar(hs);
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, 1.8, 8), new THREE.MeshBasicMaterial({ visible: false })); hit.scale.setScalar(Math.max(.75, A.s)); hit.position.y = .9 * Math.max(.75, A.s); G.add(hit);
  J.prop = joint(J.eR, 0, -.27, .05); J.propL = joint(J.eL, 0, -.27, .03); J.hold = joint(body, 0, 0, 0); J.feet = joint(J.root, 0, 0, 0); J.umb = joint(body, .2, .32, .16); G.userData.J = J; return G;
}
// Accessoires tenus en main selon la pose
const PROP = { eat: 'eat', eatsit: 'eat', read: 'read', readsit: 'read', paint: 'paint', cook: 'cook', garden: 'garden', lift: 'lift', guitar: 'guitar', violin: 'violin', drums: 'sticks', sing: 'mic', fish: 'rod', selfie: 'phone', phone: 'phone', cradle: 'baby', pong: 'bat', dj: '', cast: 'wand', stir: 'cook', archer: 'bowarc', golf: 'club', kite: 'kite', knit: 'needles', skate: 'board' };
function buildProp(k) {
  const b = new Build();
  if (k == 'eat') b.cyl(0, 0, .04, .11, .07, .04, WHITE).sph(0, .05, .04, .07, '#ff8a3c', { sy: .6 });
  if (k == 'read') b.box(-.1, 0, .06, .3, .04, .22, '#e8452c', { r: .01, rx: .6 }).box(-.1, .03, .06, .27, .02, .2, WHITE, { r: 0, rx: .6 });
  if (k == 'paint') b.cyl(0, 0, 0, .012, .018, .24, WOOD, { rx: 1.2 }).sph(0, .15, .13, .025, '#12a89c');
  if (k == 'cook') b.cyl(0, -.12, 0, .012, .016, .26, WOOD).sph(0, -.12, 0, .04, WOOD, { sy: .4 });
  if (k == 'garden') b.cyl(0, -.05, .1, .09, .1, .16, '#12a89c').cyl(0, 0, .22, .015, .02, .16, '#12a89c', { rx: 1 });
  if (k == 'lift') b.cyl(0, -.14, 0, .02, .02, .28, STEEL, { rz: 1.57 }).cyl(-.13, -.07, 0, .08, .08, .07, DARK, { rz: 1.57 }).cyl(.13, -.07, 0, .08, .08, .07, DARK, { rz: 1.57 });
  if (k == 'guitar') { // contre le torse, manche vers le haut
    const at = (n, z = .2, h = 0) => [-.07 + n * .939, .15 + n * .343 - h / 2, z], o = { rz: .35, r: .008 };
    b.sph(...at(0), .165, '#e0a030', { sz: .34 }).sph(...at(.17), .125, '#e0a030', { sz: .4 }).sph(...at(.09, .252), .05, DARK, { sz: .2 }).box(...at(-.07, .256, .12), .025, .12, .014, DARK, o).box(...at(.43, .235, .046), .4, .046, .035, WOOD, o).box(...at(.67, .235, .07), .1, .07, .03, DARK, o);
  }
  if (k == 'violin') { // sous le menton
    const at = n => [.07 + n * .639, .45, .14 + n * .769], o = { sy: .3, sz: 1.12, ry: .69 };
    b.sph(...at(.05), .085, '#b8532a', o).sph(...at(.18), .068, '#b8532a', o).box(...at(.27), .32, .022, .028, DARK, { ry: -.877, r: .006 }).sph(...at(.45), .024, '#b8532a', { seg: 8 });
  }
  if (k == 'bow') b.box(.18, -.085, .08, .5, .012, .012, WOOD, { r: .003, rz: -.42, ry: -.42 });
  if (k == 'sticks') b.cyl(0, -.02, .1, .01, .014, .32, WOOD, { rx: 1.3, seg: 6 });
  if (k == 'mic') b.cyl(0, -.04, .02, .018, .024, .15, DARK).sph(0, .13, .02, .04, STEEL);
  if (k == 'rod') b.cyl(0, -1.07, .47, .006, .018, 1.3, WOOD, { rx: 2.35, seg: 6 }).cyl(0, -1.7, .1, .004, .004, 1.66, WHITE, { rx: 1.5708, seg: 4 }).sph(0, -.87, -.74, .05, '#ff5f4a');
  if (k == 'phone') b.box(0, -.04, .04, .1, .18, .02, DARK, { r: .012 }).box(0, -.03, .052, .08, .14, .006, '#8cecdc', { r: 0, glow: 1 });
  if (k == 'bat') b.cyl(0, -.02, .1, .095, .095, .018, '#e8304a', { rz: 1.5708, seg: 18 }).box(0, .0, .02, .024, .03, .1, WOOD, { r: .006 });
  if (k == 'wand') b.cyl(0, 0, .1, .008, .014, .3, '#5a3524', { rx: 1.4, seg: 7 }).ext('star', 0, .17, .24, .05, .02, '#ffd84a', { glow: 1 });
  if (k == 'bowarc') b.tor(0, .28, .03, .3, .016, WOOD, { ry: 1.5708, rz: 3.1416, arc: 3.1416 }).cyl(0, -.02, .03, .004, .004, .6, WHITE, { rx: 1.5708, seg: 4 }).cyl(0, -.12, .03, .008, .008, .46, '#e8452c', { seg: 5 });
  if (k == 'board') b.box(0, .03, .02, .84, .03, .24, '#ff8a3c', { r: .012 }).box(.44, .045, .02, .14, .03, .22, '#ff8a3c', { r: .012, rz: .4 }).box(-.44, .045, .02, .14, .03, .22, '#ff8a3c', { r: .012, rz: -.4 }).cyl(-.27, -.08, .02, .035, .035, .22, WHITE, { rx: 1.5708, seg: 9 }).cyl(.27, -.08, .02, .035, .035, .22, WHITE, { rx: 1.5708, seg: 9 });
  if (k == 'club') b.cyl(0, -.62, .1, .01, .012, .72, STEEL, { seg: 6 }).box(0, -.64, .15, .05, .05, .13, DARK, { r: .015 });
  if (k == 'kite') b.cyl(0, 0, .02, .035, .035, .12, WOOD, { rz: 1.5708 }).cyl(0, -.1, .75, .003, .003, 1.9, WHITE, { rx: .85, seg: 4 }).ext('leaf', 0, 1.6, 1.5, .34, .015, '#ff5f4a', { rx: -.4 }).ext('leaf', 0, 1.6, 1.51, .2, .018, '#ffc23c', { rx: -.4 }).ext('tri', 0, 1.18, 1.42, .06, .012, '#12a89c').ext('tri', .03, 1.02, 1.36, .05, .012, '#ffc23c');
  if (k == 'needles') b.cyl(-.03, -.05, .06, .006, .008, .26, WOOD, { rx: 1, rz: .5, seg: 5 }).cyl(-.1, -.05, .06, .006, .008, .26, WOOD, { rx: 1, rz: -.5, seg: 5 }).box(-.07, -.1, .1, .16, .16, .02, '#ff8a3c', { r: .008 });
  if (k == 'baby') b.sph(-.14, .02, .1, .11, '#fff3e6', { sx: 1.7 }).sph(.05, .06, .1, .075, '#ffdcc4').sph(.08, .1, .08, .03, '#a9683c');
  return b.done();
}
function buildUmbrella(col) { const b = new Build(); b.cyl(0, -.3, 0, .01, .01, 1.05, STEEL, { seg: 6 }); for (let i = 0; i < 8; i++) b.add(geo('umb', () => new THREE.ConeGeometry(.52, .24, 2, 1, true, 0, .7854).toNonIndexed()), -.14, .78, -.12, i % 2 ? shade(col, .35) : col, { ry: i / 8 * 6.283 }); return b.done(); }

// Pose : angles cibles des articulations selon l'activité et le temps (gt : démarche)
function poseSim(J, p, t, dt, still, gt = 0) {
  const T = { root: [0, 0, 0], body: [0, 0, 0], head: [0, 0, 0], aL: [0, 0, -.12], aR: [0, 0, .12], eL: [-.15, 0, 0], eR: [-.15, 0, 0], lL: [0, 0, 0], lR: [0, 0, 0], kL: [0, 0, 0], kR: [0, 0, 0] };
  const s = Math.sin, hs = J.hs || 1, up = (a, b = 0) => Math.max(b, a); let y = 0, x = 0, wheel = null; // y : décalage vertical des hanches
  const seated = (lift = .11) => { y = lift - .72 * hs; T.lL[0] = T.lR[0] = -1.5; T.kL[0] = T.kR[0] = 1.45; T.lL[2] = -.06; T.lR[2] = .06; }, floor = () => { y = .13 - .72 * hs; T.lL = [-1.5, 0, -.42]; T.lR = [-1.5, 0, .42]; T.kL[0] = T.kR[0] = .3; };
  switch (p) {
    case 'walk': {
      const f = [9, 10.5, 7, 9, 8, 6.5][gt] || 9, w = [.65, .8, .55, .6, .5, .5][gt] || .65, k = s(t * f); T.lL[0] = k * w; T.lR[0] = -k * w; T.kL[0] = up(s(t * f - 1.4)) * .9; T.kR[0] = up(-s(t * f - 1.4)) * .9; T.aL[0] = -k * w * .92; T.aR[0] = k * w * .92; T.eL[0] = T.eR[0] = -.45; y = Math.abs(k) * .035; T.body[1] = k * .08;
      if (gt == 1) { T.eL[0] = T.eR[0] = -1.1; y = Math.abs(k) * .06; } if (gt == 2) { T.body[0] = -.1; T.head[0] = .12 + k * .08; T.eL[0] = T.eR[0] = -.2; } if (gt == 3) { T.body[2] = k * .16; T.aL[2] = -.5; T.aR[2] = .5; T.eL[0] = T.eR[0] = -1; y = Math.abs(k) * .09; T.head[2] = -k * .12; } if (gt == 4) { T.head[0] = -.12; T.lL[2] = .05; T.lR[2] = -.05; T.body[2] = k * .07; T.aL[0] *= .4; T.aR[0] *= .4; T.aR[2] = .35; T.eR[0] = -.9; } if (gt == 5) { T.kL[0] = up(s(t * f - 1.4)) * 1.5; T.kR[0] = up(-s(t * f - 1.4)) * 1.5; T.aL = [-.9, 0, -.2]; T.aR = [-.9, 0, .2]; T.eL[0] = T.eR[0] = -1.3; T.body[0] = .16; y = Math.abs(k) * .05; } break;
    }
    case 'run': { const k = s(t * 13); T.lL[0] = k * .95; T.lR[0] = -k * .95; T.kL[0] = .3 + up(s(t * 13 - 1.4)) * 1.3; T.kR[0] = .3 + up(-s(t * 13 - 1.4)) * 1.3; T.aL[0] = -k; T.aR[0] = k; T.eL[0] = T.eR[0] = -1.5; T.body[0] = .14; y = Math.abs(s(t * 13)) * .08; break; }
    case 'sit': seated(); T.aL[0] = T.aR[0] = -.55; T.eL[0] = T.eR[0] = -.5; T.head[1] = s(t * .5) * .15; break;
    case 'soak': seated(); T.aL = [-.2, 0, -1.1]; T.aR = [-.2, 0, 1.1]; T.head[0] = -.15; T.kL[0] = T.kR[0] = .5; break;
    case 'splash': seated(); T.aL = [-1 + s(t * 9) * .6, 0, -.5]; T.aR = [-1 - s(t * 9) * .6, 0, .5]; T.kL[0] = .6 + s(t * 8) * .4; T.kR[0] = .6 - s(t * 8) * .4; T.head[0] = -.1; break;
    case 'type': seated(); T.aL[0] = T.aR[0] = -.95; T.eL[0] = -.55 + s(t * 13) * .1; T.eR[0] = -.55 + s(t * 11 + 1) * .1; T.head[0] = .08; break;
    case 'typesit': seated(); T.aL = [-.75, 0, .1]; T.aR = [-.75, 0, -.1]; T.eL[0] = -.9 + s(t * 10) * .1; T.eR[0] = -.9 + s(t * 8.7 + 1) * .12; T.body[0] = .06; T.head[0] = .1 + s(t * 1.3) * .04; break;
    case 'eatsit': seated(); T.aL[0] = -.7; T.eL[0] = -.7; T.aR[0] = -.8 - up(s(t * 2.4)) * .3; T.eR[0] = -1 - up(s(t * 2.4)); T.head[0] = .1; break;
    case 'eat': T.aR[0] = -.8; T.eR[0] = -1.1 - up(s(t * 3)) * .7; T.aL[0] = -.7; T.eL[0] = -.9; break;
    case 'read': T.aR = [-.75, 0, -.1]; T.eR[0] = -1; T.aL = [-.75, 0, .1]; T.eL[0] = -1; T.head[0] = .3; break;
    case 'readsit': seated(); T.aR = [-.7, 0, -.15]; T.aL = [-.7, 0, .15]; T.eR[0] = T.eL[0] = -1; T.head[0] = .3; break;
    case 'sitfloor': floor(); T.aL = [-.3, 0, -.25]; T.aR = [-.3, 0, .25]; T.eL[0] = T.eR[0] = -.7; T.kL[0] = T.kR[0] = 1; T.head[1] = s(t * .6) * .2; break;
    case 'floorplay': floor(); T.body[0] = .22; T.aL = [-1 + s(t * 5) * .2, 0, .1]; T.aR = [-1 + s(t * 4.3 + 1) * .25, 0, -.1]; T.eL[0] = T.eR[0] = -.5; T.head[0] = .2; T.head[1] = s(t * 1.1) * .15; break;
    case 'liefloor': case 'lie': T.root[0] = -Math.PI / 2; T.aL[2] = -.3; T.aR[2] = .3; y = .08 + s(t * 1.6) * .008; break;
    case 'swim': T.root[0] = Math.PI / 2; T.aL[0] = -t * 4 % 6.283; T.aR[0] = -(t * 4 + 3.14) % 6.283; T.lL[0] = s(t * 12) * .35; T.lR[0] = -s(t * 12) * .35; T.head[0] = -.6; y = .1; break;
    case 'cook': T.aR = [-.85 + s(t * 5) * .1, 0, s(t * 5 + 1) * .15]; T.eR[0] = -.8; T.aL[0] = -.7; T.eL[0] = -.6; T.head[0] = .25; break;
    case 'use': T.aR[0] = -1 + s(t * 4) * .12; T.eR[0] = -.6; T.aL[0] = -1 - s(t * 3.3) * .12; T.eL[0] = -.6; T.head[0] = .1; break;
    case 'paint': T.aR = [-1.25 + s(t * 2.3) * .25, 0, s(t * 3.1) * .3]; T.eR[0] = -.5; T.aL[0] = -.5; T.eL[0] = -1.2; T.body[1] = s(t * .7) * .1; break;
    case 'guitar': { const k = s(t * 9) * .5 + .5; T.aL = [-.53 + k * .14, .33 + k * .08, -.1 - k * .15]; T.eL = [-.52 - k * .67, 0, .57 - k * .09]; T.aR = [.05, .17, .55]; T.eR = [-1.71, 0, .18]; T.body[2] = s(t * 2.5) * .05; T.head = [.15 + s(t * 5) * .06, .18, 0]; break; }
    case 'violin': { const k = s(t * 3.4) * .5 + .5; T.aR = [-.93, -.09, .27]; T.eR = [-1.08, 0, .02]; T.aL = [-1.44 + k * .32, .52 - k * .27, .23 - k * .42]; T.eL = [-1.04 - k * .17, 0, .27 - k * .04]; T.head = [.06, .3, -.14]; T.body[2] = s(t * 1.7) * .05; break; }
    case 'drums': seated(); T.aL = [-.75 - up(s(t * 11)) * .5, 0, -.25]; T.aR = [-.75 - up(-s(t * 11)) * .5, 0, .25]; T.eL[0] = T.eR[0] = -.9; T.lL[2] = -.35; T.lR[2] = .35; T.head[0] = s(t * 11) * .1; break;
    case 'dj': T.aL = [-.95, 0, .1]; T.eL[0] = -.5 + s(t * 7) * .15; if (t % 7 > 4.5) { T.aR = [0, 0, 2.6]; T.eR[0] = s(t * 7) * .3; } else { T.aR = [-.95, 0, -.1]; T.eR[0] = -.5 - s(t * 7) * .15; } T.head[0] = .1 + s(t * 7) * .12; T.body[1] = s(t * 3.5) * .12; y = -Math.abs(s(t * 3.5)) * .03; T.kL[0] = T.kR[0] = Math.abs(s(t * 3.5)) * .2; T.lL[0] = T.lR[0] = -Math.abs(s(t * 3.5)) * .1; break;
    case 'sing': T.aR = [-1, 0, -.15]; T.eR = [-1.75, 0, -.25]; T.aL = [-.6 + s(t * 2) * .5, 0, -.7]; T.eL[0] = -.5; T.body[2] = s(t * 2.4) * .09; T.head[0] = -.18 + s(t * 4.8) * .05; T.kL[0] = up(s(t * 2.4)) * .3; T.lL[0] = -up(s(t * 2.4)) * .15; break;
    case 'talk': T.aR = [-.6 + s(t * 2.7) * .35, 0, .3]; T.eR[0] = -1 + s(t * 3.9) * .3; T.aL = [-.35 + s(t * 2.1 + 2) * .3, 0, -.2]; T.eL[0] = -.8; T.head = [s(t * 4) * .06, s(t * 1.3) * .12, s(t * 2) * .05]; break;
    case 'listen': T.head = [s(t * 3) * .07, 0, .06]; T.aL[0] = T.aR[0] = -.3; T.eL = [-1.2, 0, .5]; T.eR = [-1.2, 0, -.5]; break;
    case 'phone': T.aR = [-.5, 0, .35]; T.eR = [-2.3, 0, -.3]; T.head[2] = -.12; break;
    case 'laugh': T.body[0] = .2 + s(t * 14) * .06; T.head[0] = -.3; T.aL[0] = T.aR[0] = -.5; T.eL[0] = T.eR[0] = -1.5; break;
    case 'angry': T.aL = [-.2 + s(t * 9) * .15, 0, -.6]; T.aR = [-1.3 + s(t * 9) * .2, 0, .2]; T.eL[0] = -1.4; T.eR[0] = -.3; T.head[0] = .15; T.body[0] = .1; break;
    case 'hug': T.aL = [-1.4, 0, .35]; T.aR = [-1.4, 0, -.35]; T.eL[0] = T.eR[0] = -.7; T.head[2] = .2; break;
    case 'five': T.aR = [-1.9 + up(s(t * 5)) * .5, 0, .1]; T.eR[0] = -.5; T.body[1] = .15; break;
    case 'dance': { const k = s(t * 6); T.aL = [-1.8 + k * .7, 0, -.5]; T.aR = [-1.8 - k * .7, 0, .5]; T.eL[0] = T.eR[0] = -.8; T.lL[0] = up(k) * -.5; T.kL[0] = up(k) * .9; T.lR[0] = up(-k) * -.5; T.kR[0] = up(-k) * .9; T.body[2] = s(t * 3) * .14; T.body[1] = s(t * 3) * .3; y = Math.abs(k) * .06; break; }
    case 'disco': { const k = Math.floor(t * 2) % 4, r = k % 2; T.aR = r ? [0, 0, 2.5] : [-.7, 0, -.55]; T.eR[0] = 0; T.aL = [-.3, 0, -.8]; T.eL[0] = -1.9; T.body[2] = (r ? .14 : -.14); T.body[1] = r ? -.3 : .25; T.head[1] = r ? -.5 : .3; T.lL[2] = -.2; T.lR[2] = .2; T.kR[0] = r ? .1 : .5; T.lR[0] = r ? 0 : -.3; y = -.03 + Math.abs(s(t * 6.28)) * .04; break; }
    case 'robot': { const k = Math.floor(t * 1.9) % 6, q = [[-1.5, 0, 0, -1.57], [-1.5, -1.57, 0, 0], [0, -1.5, -1.57, 0], [-1.5, -1.5, -1.57, -1.57], [0, 0, -1.57, -1.57], [-1.5, 0, -1.57, 0]][k]; T.aL[0] = q[0]; T.aR[0] = q[1]; T.eL[0] = q[2]; T.eR[0] = q[3]; T.head[1] = [0, .7, -.7, 0, .7, -.7][k]; T.body[1] = [.3, -.3, 0, .3, 0, -.3][k]; T.kL[0] = k % 2 * .5; T.lL[0] = -(k % 2) * .5; break; }
    case 'twist': { const k = s(t * 7); T.body[1] = k * .5; T.root[1] = -k * .25; T.aL = [-.5 + k * .3, 0, -.6]; T.aR = [-.5 - k * .3, 0, .6]; T.eL[0] = T.eR[0] = -1.5; T.lL[0] = T.lR[0] = -.45; T.kL[0] = T.kR[0] = .8; T.lL[2] = -.12; T.lR[2] = .12; y = -.1 - Math.abs(s(t * 1.6)) * .12; T.lL[0] -= Math.abs(s(t * 1.6)) * .3; T.lR[0] -= Math.abs(s(t * 1.6)) * .3; T.kL[0] += Math.abs(s(t * 1.6)) * .55; T.kR[0] += Math.abs(s(t * 1.6)) * .55; break; }
    case 'ballet': { const k = (s(t * 1.3) + 1) / 2; T.aL = [-.3, 0, -1.2]; T.eL[0] = -.3; T.aR = [0, 0, .6 + k * 2]; T.eR = [0, 0, .5]; T.lR = [0, 0, .2 + k * .95]; T.lL[2] = -.02; T.head[1] = .3; T.body[2] = -k * .12; y = k * .03; break; }
    case 'toss': { const k = t % 2.2; T.aR = k < 1.3 ? [.6, 0, .3] : [-2.4 + Math.min(1, (k - 1.3) * 5) * 1.5, 0, .1]; T.eR[0] = k < 1.3 ? -1.4 : -.2; T.body[1] = k < 1.3 ? -.3 : .3; T.aL[0] = k < 1.3 ? -.8 : .2; T.lL[0] = -.2; T.lR[0] = .25; T.kR[0] = .3; break; }
    case 'pong': { const k = s(t * 5); T.aR = [-.9, 0, .3 + k * .7]; T.eR[0] = -.7; T.aL = [-.4, 0, -.5]; T.eL[0] = -1; T.body = [.18, k * .3, 0]; T.lL = [-.35, 0, -.15]; T.lR = [-.35, 0, .15]; T.kL[0] = T.kR[0] = .6; y = -.06 + Math.abs(s(t * 5)) * .04; break; }
    case 'box': { const k = s(t * 8); T.aL[0] = k > 0 ? -1.5 : -.8; T.eL[0] = k > 0 ? -.1 : -2; T.aR[0] = k < 0 ? -1.5 : -.8; T.eR[0] = k < 0 ? -.1 : -2; T.body[1] = k * .3; T.lL[0] = -.25; T.lR[0] = .25; y = Math.abs(k) * .03; break; }
    case 'lift': { const k = (s(t * 2.2) + 1) / 2; T.aR = [-.2 - k * .3, 0, .15]; T.eR[0] = -.3 - k * 1.9; T.aL[2] = -.3; T.eL[0] = -.4; break; }
    case 'bike': { seated(.13); const k = s(t * 9), c = Math.cos(t * 9); T.lL[0] = -1.05 + k * .45; T.lR[0] = -1.05 - k * .45; T.kL[0] = 1.15 - c * .5; T.kR[0] = 1.15 + c * .5; T.aL = [-1.1, 0, -.1]; T.aR = [-1.1, 0, .1]; T.eL[0] = T.eR[0] = -.35; T.body[0] = .2; break; }
    case 'row': { const k = (s(t * 2.6) + 1) / 2; y = .13 - .72 * hs; T.lL[0] = T.lR[0] = -1.5 - (1 - k) * .45; T.kL[0] = T.kR[0] = .25 + (1 - k) * 1.1; T.body[0] = .3 - k * .6; T.aL = [-1.35 + k * .7, 0, .05]; T.aR = [-1.35 + k * .7, 0, -.05]; T.eL[0] = T.eR[0] = -.1 - k * 1.5; break; }
    case 'climb': { const k = s(t * 3.2); y = .3 + s(t * .55) * .3; T.aL = [-2.7 + up(k) * .7, 0, -.25]; T.aR = [-2.7 + up(-k) * .7, 0, .25]; T.eL[0] = -.3 - up(k) * .8; T.eR[0] = -.3 - up(-k) * .8; T.lL = [-.4 - up(-k) * .8, 0, -.3]; T.lR = [-.4 - up(k) * .8, 0, .3]; T.kL[0] = .7 + up(-k) * .8; T.kR[0] = .7 + up(k) * .8; T.head[0] = -.4; break; }
    case 'yoga': { const k = Math.floor(t / 5) % 4; if (k == 0) { T.aL = [0, 0, -2.8]; T.aR = [0, 0, 2.8]; T.eL[0] = T.eR[0] = 0; T.lR = [-.9, 0, .9]; T.kR[0] = 2; } if (k == 1) { T.aL = [0, 0, -1.5]; T.aR = [0, 0, 1.5]; T.eL[0] = T.eR[0] = 0; T.lL = [-.7, 0, -.2]; T.kL[0] = .9; T.lR[0] = .7; y = -.1; } if (k == 2) { T.body[0] = 1.5; T.aL[0] = T.aR[0] = -1.4; T.eL[0] = T.eR[0] = 0; } if (k == 3) { floor(); T.kL[0] = T.kR[0] = 1.3; T.aL = [-.5, 0, -.5]; T.aR = [-.5, 0, .5]; T.eL[0] = T.eR[0] = -.3; } break; }
    case 'shower': T.aL = [-2.5, 0, -.2]; T.aR = [-2.5, 0, .2]; T.eL[0] = -1.4 + s(t * 8) * .3; T.eR[0] = -1.4 - s(t * 8) * .3; T.head[0] = .1; break;
    case 'garden': y = -.3 * hs; T.lL[0] = -1.4; T.kL[0] = 1.5; T.lR[0] = .25; T.kR[0] = 1.25; T.body[0] = .45; T.aR[0] = -.9 + s(t * 4) * .2; T.aL[0] = -.8; T.eR[0] = -.5; break;
    case 'fish': { const k = t % 6 > 5 ? s(t * 16) * .15 : 0; T.aR = [-.85 + k, 0, -.12]; T.eR[0] = -.75; T.aL = [-.75, 0, .2]; T.eL[0] = -.95; T.body[0] = -.04 + k * .4; T.head[0] = .12; break; }
    case 'jump': { const k = Math.abs(s(t * 5)); y = k * .42; T.aL = [0, 0, -.6 - k * 1.7]; T.aR = [0, 0, .6 + k * 1.7]; T.lL[0] = T.lR[0] = -(1 - k) * .5; T.kL[0] = T.kR[0] = (1 - k) * .9; T.lL[2] = -k * .25; T.lR[2] = k * .25; break; }
    case 'hop': { const k = Math.abs(s(t * 6)); y = k * .34; T.aL = [-k * 1.2, 0, -.5]; T.aR = [-k * 1.2, 0, .5]; T.lL[0] = T.lR[0] = -(1 - k) * .4 - k * .3; T.kL[0] = T.kR[0] = (1 - k) * .7 + k * .7; break; }
    case 'slide': { const k = Math.min(1, (t % 2.6) / 1.7), e = k * k; seated(); y += 1.2 - e * 1.02; T.kL[0] = T.kR[0] = .3; T.lL[0] = T.lR[0] = -1.3; T.aL = [0, 0, -2.4]; T.aR = [0, 0, 2.4]; T.body[0] = -.15; T._z = -1 + e * 2.1; break; }
    case 'cheer': { const k = Math.abs(s(t * 7)); y = k * .12; T.aL = [0, 0, -2.5 + s(t * 14) * .2]; T.aR = [0, 0, 2.5 - s(t * 14) * .2]; T.head[0] = -.15; T.kL[0] = T.kR[0] = (1 - k) * .35; T.lL[0] = T.lR[0] = -(1 - k) * .18; break; }
    case 'clap': { const k = up(s(t * 13)); T.aL = [-1.05, 0, .18 - k * .3]; T.aR = [-1.05, 0, -.18 + k * .3]; T.eL = [-.9, 0, .3 - k * .3]; T.eR = [-.9, 0, -.3 + k * .3]; T.head[0] = -.05; y = Math.abs(s(t * 6.5)) * .02; break; }
    case 'cry': T.aL = [-1.15, 0, .15]; T.aR = [-1.15, 0, -.15]; T.eL = [-2.1, 0, .15]; T.eR = [-2.1, 0, -.15]; T.head[0] = .4; T.body[0] = .2 + s(t * 11) * .035; break;
    case 'heart': T.aL = [-.2, 0, -2.45]; T.aR = [-.2, 0, 2.45]; T.eL = [0, 0, 1.55]; T.eR = [0, 0, -1.55]; T.body[2] = s(t * 3) * .08; T.head[2] = s(t * 3) * .1; break;
    case 'think': T.aR = [-.7, 0, -.35]; T.eR = [-2.1, 0, -.2]; T.aL = [-.5, 0, .45]; T.eL = [-1.4, 0, .6]; T.head = [.05, s(t * .9) * .2, .12]; break;
    case 'bow': { const k = (1 - Math.cos(Math.min(6.283, (t % 4) * 1.7))) / 2; T.body[0] = k * .95; T.head[0] = k * .2; T.aR = [-.6 * k, 0, -.5 * k]; T.eR[0] = -1.6 * k - .15; T.aL = [.2 * k, 0, -.12 - 1.1 * k]; T.lR[0] = .25 * k; T.lL[0] = -.1 * k; break; }
    case 'blow': { const k = up(s(t * 2.2)); T.body[0] = .1 + k * .35; T.head[0] = -.15 - k * .1; T.aL = [.3 * k, 0, -.3]; T.aR = [.3 * k, 0, .3]; T.eL[0] = T.eR[0] = -.8; break; }
    case 'cradle': T.aL = [-.75, 0, .3]; T.aR = [-.75, 0, -.3]; T.eL = [-1.25, 0, .5]; T.eR = [-1.25, 0, -.5]; T.head = [.35, .15, 0]; T.body[2] = s(t * 1.8) * .08; T.body[1] = s(t * 1.8) * .1; break;
    case 'duck': { const k = s(t * 9); T.aL = [0, 0, -.85 - k * .4]; T.aR = [0, 0, .85 + k * .4]; T.eL = [0, 0, 2.3]; T.eR = [0, 0, -2.3]; T.lL[0] = T.lR[0] = -.75; T.kL[0] = T.kR[0] = 1.25; y = -.2 * hs; T.body[0] = .3; T.body[2] = s(t * 4.5) * .16; T.head[0] = -.3; break; }
    case 'selfie': T.aR = [-1.75, 0, .35]; T.eR[0] = -.2; T.head = [-.08, .15, .16 + s(t * 2) * .04]; T.aL = [-.6, 0, -.9]; T.eL = [-2.1, 0, .3]; T.body[2] = -.07; break;
    case 'wheel': { const a = (t * 5.2) % 6.283; wheel = a; T.aL = [0, 0, -2.7]; T.aR = [0, 0, 2.7]; T.eL[0] = T.eR[0] = 0; T.lL = [0, 0, -.55]; T.lR = [0, 0, .55]; break; }
    case 'cast': { const k = t % 2.4, q = k < 1.5 ? 0 : Math.min(1, (k - 1.5) * 6); T.aR = [-1.35 - (1 - q) * .45 + s(t * 6) * .16, 0, .35 * (1 - q) + s(t * 6 + 1.5) * .28 * (1 - q)]; T.eR[0] = -.35 * (1 - q); T.aL = [-.5, 0, -.8]; T.eL[0] = -.9; T.body[1] = (1 - q) * -.2; T.lL[0] = -.2 * q; T.lR[0] = .2 * q; T.head[0] = -.08; break; }
    case 'stir': { const a = t * 3.2; T.aR = [-1.05 + s(a) * .16, 0, Math.cos(a) * .26]; T.eR[0] = -.55; T.aL = [-1.05 + s(a) * .16, 0, .12 + Math.cos(a) * .2]; T.eL[0] = -.7; T.body = [.14 + s(a) * .04, Math.cos(a) * .12, 0]; T.head[0] = .28; break; }
    case 'archer': { const k = Math.min(1, (t % 3) / 1.6), g = t % 3 > 2.2 ? 0 : k; T.body[1] = -1.1; T.head[1] = 1.05; T.aR = [-1.45, -.9, .35]; T.eR[0] = 0; T.aL = [-1.45, .55 + g * .3, 0]; T.eL = [-.6 - g * 1.5, 0, 0]; T.lL[2] = -.16; T.lR[2] = .16; break; }
    case 'golf': { const k = t % 3.2, a = k < 1.6 ? s(k * 1.6) * -.9 : k < 2 ? -.6 + (k - 1.6) * 4.6 : 1.2 * Math.max(0, 1 - (k - 2)); T.body = [.38, a * .7, 0]; T.aR = [-.75, 0, -.28 + a * .7]; T.aL = [-.75, 0, .28 + a * .7]; T.eL[0] = T.eR[0] = -.12; T.head[0] = .15; T.head[1] = -a * .5; T.lL = [-.15, 0, -.14]; T.lR = [-.15, 0, .14]; T.kL[0] = T.kR[0] = .3; y = -.02; break; }
    case 'kite': T.aR = [-1.9 + s(t * 1.7) * .25, 0, .1 + s(t * 1.1) * .2]; T.eR[0] = -.3; T.aL = [-1.2, 0, .15]; T.eL[0] = -.9; T.head = [-.35, s(t * .9) * .15, 0]; T.body[0] = -.08; T.lL[0] = s(t * 1.7) * .1; break;
    case 'knit': seated(); T.aL = [-.65, 0, .15 + s(t * 9) * .05]; T.aR = [-.65, 0, -.15 - s(t * 9) * .05]; T.eL = [-1.15 + s(t * 9) * .1, 0, .2]; T.eR = [-1.15 - s(t * 9) * .1, 0, -.2]; T.head[0] = .28; break;
    case 'skate': { const a = t * 2.4; x = s(a) * .55; y = .06 + (1 - Math.cos(a * 2)) * .13; T.body = [.12, 0, s(a) * .12]; T.aL = [-.2, 0, -1.25 - s(a) * .25]; T.aR = [-.2, 0, 1.25 - s(a) * .25]; T.lL = [-.45, 0, -.34]; T.lR = [-.45, 0, .34]; T.kL[0] = .8; T.kR[0] = .8; T.head[1] = Math.cos(a) * .9; break; }
    case 'meditate': floor(); y += .16 + s(t * 1.2) * .06; T.lL = [-1.5, 0, -.75]; T.lR = [-1.5, 0, .75]; T.kL = [.12, 0, 2.15]; T.kR = [.12, 0, -2.15]; T.aL = [-.45, 0, -.5]; T.aR = [-.45, 0, .5]; T.eL[0] = T.eR[0] = -.5; T.head[0] = -.04; break;
    case 'moonwalk': { const k = s(t * 5); T.lL[0] = k * .5; T.lR[0] = -k * .5; T.kL[0] = up(k) * 1; T.kR[0] = up(-k) * 1; T.body = [-.1, 0, 0]; T.head[0] = .3; T.aL = [-k * .3, 0, -.2]; T.aR = [-2.3, 0, -.3]; T.eR[0] = -1.4; T.root[1] = s(t * .7) * .5; break; }
    case 'dab': { const k = t % 1.6 < 1.1 ? 1 : 0; T.aL = [-1.4 * k, 0, k ? -1.9 : -.2]; T.aR = [-1.9 * k, 0, -.7 * k]; T.eR[0] = -1.5 * k; T.head = [.55 * k, -.5 * k, 0]; T.body[2] = -.16 * k; T.lR[2] = .16 * k; break; }
    case 'salute': T.aR = [-.35, 0, 1.3]; T.eR = [0, 0, 2.25]; T.head[0] = -.06; T.aL[2] = -.04; break;
    case 'zombie': { const k = s(t * 3); T.aL = [-1.5 + s(t * 2) * .1, 0, .05]; T.aR = [-1.4 - s(t * 2.3) * .1, 0, -.05]; T.eL[0] = T.eR[0] = -.1; T.lL[0] = k * .3; T.lR[0] = -k * .3; T.body[2] = k * .12; T.head = [.15, 0, .35 + k * .1]; break; }
    case 'hero': T.aL = [.1, 0, -.95]; T.aR = [.1, 0, .95]; T.eL = [-.3, 0, 1.6]; T.eR = [-.3, 0, -1.6]; T.lL[2] = -.22; T.lR[2] = .22; T.body[0] = -.1; T.head = [-.14, s(t * .8) * .3, 0]; break;
    case 'kungfu': { const k = Math.floor(t * 1.4) % 3; if (k == 0) { T.lR[0] = -1.35; T.kR[0] = .2; T.body[0] = -.25; T.aL = [-1.2, 0, -.2]; T.eL[0] = -1.2; T.aR = [-.4, 0, .7]; T.eR[0] = -1; } else { T.aL[0] = k == 1 ? -1.5 : -.6; T.eL[0] = k == 1 ? 0 : -2; T.aR[0] = k == 1 ? -.6 : -1.5; T.eR[0] = k == 1 ? -2 : 0; T.lL = [-.7, 0, -.25]; T.lR = [.45, 0, .25]; T.kL[0] = .9; T.kR[0] = .25; y = -.13; T.body[1] = k == 1 ? -.4 : .4; } break; }
    case 'spin': T.aL = [0, 0, -2.75]; T.aR = [0, 0, 2.75]; T.eL = [0, 0, .5]; T.eR = [0, 0, -.5]; T.lR[0] = -.5; T.kR[0] = 1.3; break;
    case 'panic': T.aL = [0, 0, -2.6 + s(t * 14) * .3]; T.aR = [0, 0, 2.6 - s(t * 14) * .3]; T.head[1] = s(t * 10) * .4; break;
    case 'wave': T.aR = [0, 0, 2.5 + s(t * 8) * .3]; T.eR[0] = 0; T.head[2] = .1; break;
    default: T.body[1] = s(t * .8) * .05; T.head[1] = s(t * .45) * .25; T.body[0] = s(t * 1.8) * .012; T.aL[0] = s(t * 1.8) * .04;
  }
  if (J.umbOn && ['walk', 'run', 'idle', 'talk', 'listen', 'use'].includes(p)) { T.aR = [-.75, 0, .05]; T.eR = [-1.35, 0, 0]; }
  const k = still ? 1 : 1 - Math.exp(-11 * dt), z = T._z || 0; delete T._z;
  for (const n in T) {
    const r = J[n].rotation, a = T[n];
    if (p == 'swim' && (n == 'aL' || n == 'aR')) { r.x = a[0]; continue; }
    if (Math.abs(r.x) > 3.3) r.x = 0; if (n == 'root' && Math.abs(r.z) > Math.PI) r.z -= Math.sign(r.z) * 2 * Math.PI;
    if (n == 'root' && p == 'spin') { r.set(0, t * 8 % 6.283, 0); continue; }
    if (n == 'root' && wheel !== null) { r.set(0, 0, -wheel); continue; }
    r.x += (a[0] - r.x) * k; r.y += (a[1] - r.y) * k; r.z += (a[2] - r.z) * k;
  }
  if (wheel !== null) { const c = .82 * hs; J.root.position.y = c - c * Math.cos(wheel); J.root.position.x = -c * Math.sin(wheel); } else { J.root.position.y += (y - J.root.position.y) * k; J.root.position.x += (x - J.root.position.x) * k; }
  J.slide = z; J.eyes.scale.y = ['lie', 'liefloor', 'yoga', 'hug', 'cry', 'violin', 'cradle'].includes(p) ? .12 : (t % 3.7 < .12 ? .1 : 1);
}

// ----- Animaux de compagnie -----
function buildPet(k, col, acc) {
  const b = new Build(), c = HAIRC[col] || HAIRC[2], G = new THREE.Group(), collar = '#ff5f4a';
  if (PETB[k]) PETB[k](b, c, collar);
  else if (k == 'lapin') { b.sph(0, .2, -.02, .16, c, { sz: 1.25 }).sph(0, .36, .16, .125, c).sph(0, .33, .27, .05, WHITE).sph(0, .355, .315, .018, '#ff8fb4').sph(-.06, .39, .25, .018, DARK, { seg: 6 }).sph(.06, .39, .25, .018, DARK, { seg: 6 }).sph(0, .22, -.23, .065, WHITE); for (const x of [-1, 1]) b.sph(x * .05, .56, .12, .04, c, { sy: 3, sz: .6, rz: -x * .12 }).sph(x * .05, .56, .14, .022, '#ffb8c6', { sy: 3.6, sz: .5, rz: -x * .12 }).sph(x * .09, .05, .12, .045, WHITE, { sz: 1.5 }).sph(x * .1, .07, -.12, .06, c, { sz: 1.6 }); }
  else if (k == 'canard') { b.sph(0, .22, -.02, .16, c, { sz: 1.35 }).sph(0, .43, .15, .11, c).cyl(0, .28, .1, .06, .09, .1, c).box(0, .385, .24, .1, .03, .12, '#ffb02b', { r: .012 }).sph(-.055, .46, .23, .016, DARK, { seg: 6 }).sph(.055, .46, .23, .016, DARK, { seg: 6 }).cyl(0, .26, -.26, .0, .07, .14, c, { rx: -1, seg: 6 }).tor(0, .33, .11, .075, .016, WHITE, { rx: 1.35 }); for (const x of [-1, 1]) b.sph(x * .14, .24, -.03, .11, shade(c, -.15), { sx: .35, sz: 1.4, sy: .7 }).cyl(x * .06, .02, .02, .012, .012, .1, '#ffb02b', { seg: 5 }).box(x * .06, 0, .05, .07, .02, .11, '#ffb02b', { r: .008 }); }
  else if (k == 'tortue') { b.sph(0, .16, 0, .22, '#4f9e58', { sy: .72, sz: 1.15 }).cyl(0, .08, 0, .22, .23, .05, '#d8c98a', { seg: 16, sz: 1.12 }).sph(0, .22, .3, .075, '#9ccc66').sph(-.035, .25, .355, .014, DARK, { seg: 6 }).sph(.035, .25, .355, .014, DARK, { seg: 6 }); for (let i = 0; i < 7; i++) { const a = i / 6 * 6.283, r = i == 6 ? 0 : .13; b.cyl(Math.cos(a) * r, .275 - r * .5, Math.sin(a) * r, .045, .055, .03, '#3a7f48', { seg: 6 }); } for (const x of [-1, 1]) for (const z of [-.15, .16]) b.sph(x * .18, .05, z, .06, '#9ccc66', { sy: .8, sz: 1.3 }); b.cyl(0, .06, -.3, .0, .025, .1, '#9ccc66', { rx: -1.4, seg: 6 }); }
  else if (k == 'herisson') { b.sph(0, .17, -.02, .16, '#8a5a3c', { sz: 1.3 }).sph(0, .14, .14, .1, '#f3dcb8', { sz: 1.3 }).sph(0, .15, .27, .025, DARK).sph(-.045, .19, .215, .016, DARK, { seg: 6 }).sph(.045, .19, .215, .016, DARK, { seg: 6 }); for (let i = 0; i < 46; i++) { const y = i / 46, a = i * 2.4, r = Math.sqrt(1 - y * y), x = Math.cos(a) * r, z = Math.sin(a) * r; if (z > .62) continue; b.cyl(x * .155, .15 + y * .15, z * .2 - .03, .0, .018, .1, i % 2 ? '#5a3524' : '#c9a27a', { rz: -x * 1.3, rx: z * 1.3, seg: 4 }); } for (const x of [-1, 1]) for (const z of [-.1, .12]) b.sph(x * .08, .03, z, .03, '#f3dcb8'); }
  else if (k == 'dragon') { const g = c; b.sph(0, .25, -.02, .16, g, { sz: 1.35 }).sph(0, .2, .02, .13, '#ffe28a', { sz: 1.3 }).sph(0, .5, .2, .14, g).sph(0, .46, .32, .08, g, { sz: 1.2 }).sph(-.03, .49, .41, .012, DARK, { seg: 5 }).sph(.03, .49, .41, .012, DARK, { seg: 5 }).sph(-.07, .55, .3, .028, WHITE, { seg: 8 }).sph(.07, .55, .3, .028, WHITE, { seg: 8 }).sph(-.07, .55, .322, .015, DARK, { seg: 6 }).sph(.07, .55, .322, .015, DARK, { seg: 6 }).cyl(0, .28, .13, .08, .11, .18, g, { rx: .5 }); for (const x of [-1, 1]) b.cyl(x * .07, .6, .14, .0, .025, .12, '#ffc23c', { rx: -.6, seg: 6 }).ext('leaf', x * .28, .46, -.06, .24, .012, '#ff8a3c', { rz: -x * 1.05, ry: x * .3, sx: 1.05 }).cyl(x * .09, .0, .1, .035, .04, .16, g, { seg: 8 }).cyl(x * .1, .0, -.13, .04, .045, .16, g, { seg: 8 }); for (let i = 0; i < 6; i++) b.sph(0, .22 - i * .025, -.24 - i * .065, .07 - i * .009, g, { seg: 8 }); b.cyl(0, .06, -.66, .0, .06, .1, '#ff5f4a', { rx: -1.4, seg: 4 }); for (let i = 0; i < 4; i++) b.cyl(0, .38 - Math.abs(i - 1) * .02, .08 - i * .1, .0, .03, .07, '#ffc23c', { seg: 4 }); }
  else {
    const cat = k == 'cat', fox = k == 'renard', f = fox ? '#f07a2b' : c;
    b.sph(0, .26, 0, .16, f, { sz: 1.5, sx: .9 }).sph(0, .42, .24, .15, f).sph(0, .38, .37, cat ? .05 : .075, WHITE).sph(0, .41, cat ? .41 : .44, .025, DARK).sph(-.06, .46, .365, .02, DARK, { seg: 6 }).sph(.06, .46, .365, .02, DARK, { seg: 6 });
    for (const x of [-1, 1]) { cat || fox ? b.cyl(x * .08, .52, .23, 0, .06, fox ? .16 : .12, fox ? '#7a3a1c' : f, { seg: 4 }) : b.sph(x * .14, .42, .22, .06, shade(f, -.25), { sy: 1.8, sx: .5 }); for (const z of [-.14, .14]) b.cyl(x * .08, 0, z, .035, .035, .2, fox ? '#5a2c1a' : z > 0 ? WHITE : f, { seg: 8 }); if (fox) b.sph(x * .08, .39, .32, .06, WHITE); }
    if (fox) b.sph(0, .3, -.36, .1, f, { sz: 2, rx: .4 }).sph(0, .38, -.53, .07, WHITE); else b.cyl(0, .28, -.3, .025, .035, cat ? .4 : .24, f, { rx: -.6, seg: 8 });
    b.tor(0, .32, .17, .1, .02, collar, { rx: .5 });
  }
  if (acc) petAcc(b, k, acc);
  G.add(b.done()); return G;
}
// ----- Trésors posés au sol -----
function buildFind(id) {
  const m = id.match(/^([a-z]+)(\d+)$/), k = m[1], c = COLL[k].it[+m[2]][1], b = new Build(), G = new THREE.Group();
  if (k == 'plume') b.ext('leaf', 0, .3, 0, .24, .02, c, { rz: .4, sx: .55 }).ext('leaf', .03, .24, .004, .15, .022, shade(c, .4), { rz: .4, sx: .5 }).box(.03, .0, 0, .014, .5, .034, WHITE, { r: 0, rz: .4 });
  if (k == 'coquillage') { for (let i = 0; i < 6; i++) b.sph(Math.cos(i * .55 + .2) * .09, .16 + Math.sin(i * .55 + .2) * .1, 0, .07, i % 2 ? c : shade(c, .35), { sz: .5, rz: i * .55 - 1.3, sx: .6, sy: 1.2, seg: 8 }); b.sph(0, .1, 0, .06, shade(c, -.2)); }
  if (k == 'champignon') b.cyl(0, 0, 0, .045, .06, .18, '#f6ecd8', { seg: 9 }).sph(0, .18, 0, .15, c, { sy: .7 }).sph(.06, .26, .07, .025, WHITE, { seg: 6 }).sph(-.07, .24, .06, .02, WHITE, { seg: 6 }).sph(0, .28, -.03, .022, WHITE, { seg: 6 });
  if (k == 'papillon') { for (const s of [-1, 1]) b.ext('leaf', s * .1, .36, 0, .13, .01, c, { rz: -s * .8, ry: s * .5, sx: 1.3 }).ext('leaf', s * .075, .24, 0, .085, .01, shade(c, -.2), { rz: -s * 2, ry: s * .5, sx: 1.3 }); b.sph(0, .3, 0, .022, DARK, { sy: 4, seg: 7 }); }
  if (k == 'cristal') b.cyl(0, 0, 0, .07, .055, .24, c, { seg: 6, glow: 1 }).cyl(0, .24, 0, 0, .07, .1, shade(c, .4), { seg: 6, glow: 1 }).cyl(.1, 0, .02, .04, .035, .13, shade(c, .2), { seg: 6, rz: -.35, glow: 1 }).cyl(-.09, 0, .03, .035, .03, .1, shade(c, .2), { seg: 6, rz: .4, glow: 1 });
  if (k == 'etoile') b.ext('star', 0, .24, -.03, .2, .06, c, { glow: 1 }).ext('star', 0, .24, -.04, .11, .08, shade(c, .5), { glow: 1 });
  if (k == 'piece') b.cyl(0, .22, 0, .17, .17, .04, c, { rx: 1.5708, seg: 22 }).tor(0, .24, .02, .14, .012, shade(c, -.25)).ext('star', 0, .24, .02, .08, .012, shade(c, -.25));
  if (k == 'friandise') b.sph(0, .2, 0, .12, c, { sx: 1.2 }).tor(0, .2, 0, .1, .02, WHITE, { ry: 1.3 }).cyl(-.2, .14, 0, .02, .09, .12, shade(c, .3), { rz: -1.5708, seg: 6 }).cyl(.2, .14, 0, .09, .02, .12, shade(c, .3), { rz: -1.5708, seg: 6 });
  if (k == 'poisson') b.sph(0, .2, 0, .13, c, { sx: 1.5, sz: .6 }).cyl(-.24, .13, 0, .0, .1, .14, shade(c, -.2), { rz: -1.57, seg: 4 }).sph(.12, .23, .06, .02, DARK, { seg: 6 });
  G.add(b.done()); return G;
}
