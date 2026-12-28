// ===== Simulation : état, déplacements, file d'actions, pas de temps, sauvegarde =====
// Les effets des actions, l'autonomie et les relations sont dans vie.js, les maisons et les îles dans lieux.js
let S = null; const R = {}; // S : état sauvegardé, R : état d'exécution par personnage
const OPT = Object.assign({ auto: 2, diff: 1, gfx: 2, music: .35, sfx: .6, skip: 1, work: 1, events: 1, joy: 1, side: innerWidth < 760 ? 0 : 1, jsize: 1, run: 1, follow: 1, arrows: 0, fits: 1, filter: 0, tune: 0, bubbles: 1, quest: 1, surp: 1, slot: 0, lazyui: 0 }, (() => { try { return JSON.parse(localStorage.getItem('hp-options')) || {}; } catch (e) { return {}; } })());
const saveOpt = () => { try { localStorage.setItem('hp-options', JSON.stringify(OPT)); } catch (e) { } };
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const seaOf = () => (Math.floor(S.day / 7) + (S.sea || 0)) % 4, now = () => S.day * 1440 + S.min, byId = id => S.objs.find(o => o.id == id), simBy = id => S.sims.find(s => s.id == id) || S.npcs.find(s => s.id == id);
const isNpc = s => S.npcs.includes(s), present = () => [...S.sims.filter(s => !s.away), ...S.npcs.filter(s => s.here)], sel = () => simBy(S.sel) || S.sims[0];
const has = (s, t) => s.traits.includes(t), rwd = (s, r) => s.rw.includes(r), first = s => s.name.split(' ')[0];
const isAd = s => s.age == 'adulte' || s.age == 'senior', isKid = s => s.age == 'enfant';
const XPN = l => 45 + l * 40; function lvl(s, k) { let x = s.skills[k] || 0, l = 0; while (l < 10 && x >= XPN(l)) x -= XPN(l++); return l; }
function lvlPct(s, k) { let x = s.skills[k] || 0, l = 0; while (l < 10 && x >= XPN(l)) x -= XPN(l++); return l >= 10 ? 100 : x / XPN(l) * 100; }
const rk = (a, b) => [a.id, b.id].sort().join('|'), rel = (a, b) => S.rel[rk(a, b)] || (S.rel[rk(a, b)] = { f: 0, r: 0, st: '' });
const friends = s => [...S.sims, ...S.npcs].filter(o => o != s && S.rel[rk(s, o)] && S.rel[rk(s, o)].f >= 50).length;
const eur = n => Math.round(n).toLocaleString('fr-FR'), MAXFAM = 8;

let uid = 1; const nid = p => p + Date.now().toString(36) + (uid++).toString(36);
function mkSim(name, look, traits, aspi, age = 'adulte') {
  return { id: nid('s'), sg: Math.random() * 12 | 0, name, look, traits, aspi: aspi || 'fortune', age, ad: 0, fits: {}, ag: 0, sat: 0, rw: [], needs: { hunger: 78, energy: 86, bladder: 82, hygiene: 84, fun: 66, social: 62 }, skills: {}, job: null, att: 0, grade: 65, st: {}, moods: [], wishes: [], x: DOCK.x + .5, z: DOCK.z + .5, wd: -1 };
}
// allure au hasard, en restant sur des teintes naturelles
const randLook = (age = 'adulte') => {
  const r = n => Math.random() * n | 0, p = (k, n) => Math.random() < k ? 1 + r(n) : 0;
  return { skin: pick([0, 1, 2, 3, 4, 5, 8, 9, 10, 11]), hair: pick([0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 27, 28, 29]), hc: age == 'senior' ? pick([6, 11, 15, 4]) : r(11), top: pick([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 13, 15, 20, 21, 22, 0, 7]), tc: r(18), pat: p(.4, 13), pc: r(18), bot: pick([0, 0, 1, 2, 3, 4, 5, 6, 7, 8]), bc: pick([5, 3, 5, 15, 8, 14, 2, 12, 16]), shoe: pick([0, 0, 0, 1, 2, 3, 4]), sc: r(18), acc: p(.45, 15), hat: p(.25, 18), beard: age == 'adulte' || age == 'senior' ? p(.2, 6) : 0, body: age == 'enfant' ? 1 : r(4), tall: r(3), mouth: pick([0, 0, 1, 2, 3, 3, 4, 8]), eye: r(7), ec: pick([0, 0, 1, 2, 3, 4, 5]), brow: r(5), nose: r(5), face: p(.35, 3), voice: r(3), gait: pick([0, 0, 0, 1, 2, 3, 4]) };
};
// Tenues : à défaut d'un choix du joueur, une tenue assortie aux couleurs du personnage
function defFit(s, k) {
  const L = s.look, c = L.tc ?? 0, d = L.bc ?? 5;
  return {
    nuit: { top: 18, tc: c == 4 ? 9 : c, pat: 0, pc: 4, bot: 0, bc: c == 4 ? 9 : c, shoe: 7, sc: 6, acc: 0, hat: 0 }, sport: { top: 13, tc: c, pat: 0, pc: 4, bot: 1, bc: 5, shoe: 0, sc: c, acc: L.acc == 1 || L.acc == 14 ? L.acc : 0, hat: 0 },
    bain: { top: 17, tc: c, pat: 0, pc: 4, bot: 1, bc: c, shoe: 5, sc: 4, acc: 0, hat: 0 }, fete: { top: isKid(s) ? 10 : 15, tc: d == 5 ? 12 : d, pat: 0, pc: c, bot: L.bot == 3 || L.bot == 2 || L.bot == 5 || L.bot == 6 ? 5 : 0, bc: d == 5 ? 12 : d, shoe: 3, sc: 5, acc: 8, hat: 0 }
  }[k];
}
const COSTUMES = [{ hat: 11, top: 14, tc: 12, pc: 17, hc: 12 }, { hat: 9, top: 10, tc: 8, bc: 3, acc: 0 }, { hat: 7, top: 14, tc: 0, pc: 1 }, { hat: 18, top: 7, tc: 6, bc: 6 }, { hat: 13, top: 8, tc: 8, bc: 14 }, { hat: 17, top: 7, tc: 16, bc: 16 }, { hat: 6, top: 2, tc: 5, bc: 5 }, { hat: 15, top: 12, tc: 4, bc: 4, acc: 12 }, { hat: 8, top: 15, tc: 5, bc: 5, acc: 11 }, { hat: 14, top: 19, tc: 4, pc: 0 }];
const lookOf = (s, k) => !k ? s.look : k == 'costume' ? { ...s.look, pat: 0, ...COSTUMES[(s.id.charCodeAt(s.id.length - 1) + s.id.charCodeAt(s.id.length - 2) + S.day) % COSTUMES.length] } : { ...s.look, ...defFit(s, k), ...(s.fits || {})[k] };

function newGame(name, sims, house, relst, biome) {
  const H = HOUSES[house], p = preset(house);
  S = { v: 1, nk: NPCS.length, fam: name, house, biome: biome || H.b || 'prairie', money: H.m, day: 0, min: 8 * 60, speed: 1, weather: 'sun', wnext: 900, sims, npcs: NPCS.map(n => { const s = mkSim(n[0], n[1], n[2], null, n[3]); s.here = false; return s; }), rel: {}, pets: [], ...p, sel: sims[0].id, log: [], evNext: 60 * 26, visNext: 60 * 16, party: null, aging: 1, roof: H.r || 0, inv: [], stock: {}, col: {}, finds: [], isle: null, home: null, stork: null, libre: {} };
  if (relst && sims.length > 1) sims.forEach((a, i) => sims.slice(i + 1).forEach((b, j) => {
    const duo = i == 0 && j == 0 && (relst == 'couple' || relst == 'parents') && isAd(a) && isAd(b), fam = relst == 'famille' || relst == 'parents';
    S.rel[rk(a, b)] = duo ? { f: 65, r: 70, st: relst == 'parents' ? 'marié' : 'couple' } : { f: fam ? 60 : 45, r: 0, st: fam ? 'famille' : '' };
  }));
  if (relst == 'parents' || relst == 'famille') { const P = sims.filter(isAd).slice(0, 2).map(s => s.id); sims.forEach(s => { if (!isAd(s)) s.par = P; }); }
  sims.forEach((s, i) => { s.x = 8.5 + (i % 4); s.z = 13.5 + (i > 3 ? 1 : 0); fillWishes(s); }); log('Bienvenue à bord. Le foyer ' + name + ' s’installe.');
}

// ----- Navigation -----
let blocked = new Uint8Array(W * D); const PASS = ['door', 'arch', 'gate'];
function rebuildNav() { blocked.fill(0); for (const o of S.objs) { if (lay(o.t)) continue; const [w, d] = foot(o.t, o.r); for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) if (inb(o.x + i, o.z + j)) blocked[idx(o.x + i, o.z + j)] = 1; } }
const edge = (x, z, nx, nz) => nx > x ? `v,${nx},${z}` : nx < x ? `v,${x},${z}` : nz > z ? `h,${x},${nz}` : `h,${x},${z}`;
function wallBetween(x, z, nx, nz) { const w = S.walls[edge(x, z, nx, nz)]; return w && !PASS.includes(w.k); }
const pass = (x, z, nx, nz) => inb(nx, nz) && !blocked[idx(nx, nz)] && !wallBetween(x, z, nx, nz);
function flow(sx, sz) {
  const dist = new Float32Array(W * D).fill(1e9), prev = new Int16Array(W * D).fill(-1), st = idx(sx, sz); dist[st] = 0; const q = [st];
  while (q.length) {
    let bi = 0; for (let i = 1; i < q.length; i++) if (dist[q[i]] < dist[q[bi]]) bi = i; const c = q.splice(bi, 1)[0], x = c % W, z = c / W | 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nx = x + dx, nz = z + dz; if (!inb(nx, nz) || blocked[idx(nx, nz)]) continue;
      if (dx && dz) { if (blocked[idx(nx, z)] || blocked[idx(x, nz)] || S.walls[`v,${Math.max(x, nx)},${z}`] || S.walls[`v,${Math.max(x, nx)},${nz}`] || S.walls[`h,${x},${Math.max(z, nz)}`] || S.walls[`h,${nx},${Math.max(z, nz)}`]) continue; } else if (wallBetween(x, z, nx, nz)) continue;
      const n = idx(nx, nz), nd = dist[c] + (dx && dz ? 1.41 : 1); if (nd < dist[n] - .001) { if (dist[n] > 1e8) q.push(n); dist[n] = nd; prev[n] = c; }
    }
  }
  return { dist, prev };
}
function pathTo(f, x, z) { const p = []; let c = idx(x, z); if (f.dist[c] > 1e8) return null; while (c >= 0) { p.unshift([c % W + .5, (c / W | 0) + .5]); c = f.prev[c]; } p.shift(); return p; }
const tileOf = s => [clamp(Math.floor(s.x), 0, W - 1), clamp(Math.floor(s.z), 0, D - 1)], FRONT = [[0, 1], [1, 0], [0, -1], [-1, 0]];
function approach(o, slot) { // cases d'où l'on peut utiliser l'objet, l'avant d'abord
  const O = OBJ[o.t], [w, d] = foot(o.t, o.r), L = [], f = FRONT[o.r];
  if (O.flat) { const s = slot || { x: 0, z: 0 }, [x, z] = toWorld(o, s.x, s.z); return [[Math.floor(x), Math.floor(z), 0]]; }
  if (O.wall) { for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) { let x = o.x + i, z = o.z + j; for (let k = 0; k < 4; k++) { if (!inb(x, z)) break; if (!blocked[idx(x, z)]) { L.push([x, z, k]); break; } if (wallBetween(x, z, x + f[0], z + f[1])) break; x += f[0]; z += f[1]; } } return L; }
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) for (const [dx, dz] of FRONT) {
    const x = o.x + i + dx, z = o.z + j + dz; if (x >= o.x && x < o.x + w && z >= o.z && z < o.z + d) continue; if (!inb(x, z) || blocked[idx(x, z)] || wallBetween(o.x + i, o.z + j, x, z)) continue;
    const fr = dx == f[0] && dz == f[1]; let pen = fr ? 0 : O.slots ? 1.5 : 5; if (slot) { const [sx, sz] = toWorld(o, slot.x, slot.z); pen += Math.hypot(sx - x - .5, sz - z - .5) * .8; } L.push([x, z, pen]);
  }
  return L;
}
function route(s, tiles) { const f = flow(...tileOf(s)); let b = null, bd = 1e8; for (const [x, z, p = 0] of tiles) { const d = f.dist[idx(x, z)] + p; if (d < bd) { bd = d; b = [x, z]; } } return b ? pathTo(f, b[0], b[1]) : null; }
const around = (x, z) => [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => [x + a, z + b]).filter(([a, b]) => inb(a, b) && !blocked[idx(a, b)] && !(S.walls[`v,${Math.max(a, x)},${z}`] && a != x) && !(S.walls[`h,${x},${Math.max(b, z)}`] && b != z)).map(([a, b]) => [a, b, a != x && b != z ? .5 : 0]);
function unstick(s) { const [x, z] = tileOf(s); if (!blocked[idx(x, z)]) return; for (let r = 1; r < 12; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (inb(x + i, z + j) && !blocked[idx(x + i, z + j)]) { s.x = x + i + .5; s.z = z + j + .5; return; } }

// ----- Déplacement libre, au joystick : glisse le long des murs et des meubles -----
const JOY = { x: 0, y: 0 }, BODY = .24; // manche, de -1 à 1 ; rayon du personnage
function walkBy(s, mx, mz) {
  const n = Math.max(1, Math.ceil(Math.hypot(mx, mz) / .12)), x0 = s.x, z0 = s.z; mx /= n; mz /= n; if (blocked[idx(...tileOf(s))]) unstick(s);
  for (let i = 0; i < n; i++) {
    let [tx, tz] = tileOf(s), x = s.x + mx, z = s.z + mz;
    if (Math.floor(x) != tx && !pass(tx, tz, Math.floor(x), tz)) x = mx > 0 ? tx + 1 - BODY : tx + BODY; s.x = clamp(x, .3, W - .3); tx = Math.floor(s.x);
    if (Math.floor(z) != tz && !pass(tx, tz, tx, Math.floor(z))) z = mz > 0 ? tz + 1 - BODY : tz + BODY; s.z = clamp(z, .3, D - .3); tz = Math.floor(s.z);
    if (s.x - tx < BODY && !pass(tx, tz, tx - 1, tz)) s.x = tx + BODY; if (tx + 1 - s.x < BODY && !pass(tx, tz, tx + 1, tz)) s.x = tx + 1 - BODY;
    if (s.z - tz < BODY && !pass(tx, tz, tx, tz - 1)) s.z = tz + BODY; if (tz + 1 - s.z < BODY && !pass(tx, tz, tx, tz + 1)) s.z = tz + 1 - BODY;
    // on se recentre en franchissant une porte
    const near = (k, ax, c) => { const w = S.walls[k]; if (w && PASS.includes(w.k)) s[ax] += (c - s[ax]) * .22; };
    if (Math.abs(mx) > Math.abs(mz)) { if (s.x - tx < .34) near(`v,${tx},${tz}`, 'z', tz + .5); if (tx + 1 - s.x < .34) near(`v,${tx + 1},${tz}`, 'z', tz + .5); } else { if (s.z - tz < .34) near(`h,${tx},${tz}`, 'x', tx + .5); if (tz + 1 - s.z < .34) near(`h,${tx},${tz + 1}`, 'x', tx + .5); }
  }
  return Math.hypot(s.x - x0, s.z - z0);
}
function steer(s, dt) {
  const r = rt(s), m = Math.min(1, Math.hypot(JOY.x, JOY.y)); if (m < .16) { if (r.joy) { r.joy = 0; r.idle = -9; r.run = 0; } return false; } if (r.cur && r.cur.a == 'faint') return false;
  if (!r.joy) { r.joy = 1; halt(s); r.q = []; } const c = Math.cos(V.az), n = Math.sin(V.az), dx = c * JOY.x + n * JOY.y, dz = -n * JOY.x + c * JOY.y, h = Math.hypot(dx, dz) || 1, sp = (m > .82 ? 4.6 : 1.3 + m * 1.9) * [.75, 1, 1.35][OPT.run] * (rwd(s, 'vent') ? 1.4 : 1) * (1 + .06 * pk('vent')) * (s.age == 'senior' ? .85 : 1);
  s.ry = Math.atan2(dx, dz); const l = walkBy(s, dx / h * sp * dt, dz / h * sp * dt); r.run = m > .82 ? 2 : 1; r.stuck = l < sp * dt * .2; r.idle = -9; nearFinds(s); return true;
}

// ----- Humeur, argent, journal -----
function moodlet(s, n, v, dur, emo) { const m = s.moods.find(m => m.n == n); if (m) { m.until = now() + dur; m.v = v; } else s.moods.push({ n, v, until: now() + dur, emo: emo || null }); }
const moodAll = (n, v, emo, msg) => { S.sims.forEach(s => moodlet(s, n, v, 360, emo)); toast(msg); };
function gain(n, msg) { S.money += n; sfx(n >= 0 ? 'cash' : 'pay'); if (msg) toast(msg, n >= 0 ? 'good' : 'bad'); }
function log(t) { S.log.unshift({ d: S.day, m: S.min, t }); S.log.length = Math.min(S.log.length, 80); }
function moodOf(s) {
  let v = 0, low = 100; for (const k in NEEDS) { const n = s.needs[k]; v += n < 25 ? (n - 25) * .9 : (n - 45) * .18; low = Math.min(low, n); }
  let env = 0; if (!s.away) for (const o of S.objs) { const d = OBJ[o.t].deco; if (d) { const c = center(o); if (Math.abs(c[0] - s.x) + Math.abs(c[1] - s.z) < 5) env += d; } } env = Math.min(14, env * .9); s.env = env;
  let emo = null, ev = 0; for (const m of s.moods) { v += m.v; if (m.emo && Math.abs(m.v) > ev) { ev = Math.abs(m.v); emo = m.emo; } }
  v += env + (has(s, 'optimiste') ? 10 : 0) - (has(s, 'ronchon') ? 8 : 0) + (has(s, 'noctambule') && (S.min > 1260 || S.min < 300) ? 10 : 0) + plusMood(s) + (has(s, 'aventurier') && S.isle ? 14 : 0) + (has(s, 'soigne') && !S.objs.some(o => (o.wear || 0) > 3) ? 4 : 0); s.mood = clamp(50 + v * .55, 0, 100);
  s.emo = low < 12 ? (s.mood < 30 ? 'triste' : 'tendu') : emo && s.mood > 25 ? emo : s.needs.fun < 22 && s.mood < 60 ? 'ennui' : s.mood > 82 ? 'rayonnant' : s.mood > 62 ? 'heureux' : s.mood > 42 ? 'bien' : s.mood > 25 ? 'tendu' : 'triste';
}
const TALENT = { gourmand: ['cuisine'], sportif: ['fitness'], creatif: ['art', 'musique', 'ecriture'], genie: ['logique', 'tech'], vert: ['jardin'], geek: ['tech'], familial: ['famille'], danseur: ['danse'], bricoleur: ['brico'], marin: ['peche'], lecteur: ['ecriture'] };
const ELAN = { focus: ['logique', 'tech', 'brico', 'ecriture'], inspire: ['art', 'musique', 'ecriture', 'cuisine', 'photo'], energie: ['fitness', 'danse'], detente: ['jardin', 'peche'], fier: ['charisme'], drole: ['charisme'] };
function addXp(s, k, x) {
  if (!k) return; let m = (rwd(s, 'savant') ? 1.5 : 1) * (isKid(s) ? 1.25 : s.age == 'senior' ? .9 : 1); for (const t of s.traits) if ((TALENT[t] || []).includes(k)) m *= 1.4; if (has(s, 'timide') && k == 'charisme') m *= .65; if ((ELAN[s.emo] || []).includes(k)) m *= 1.35; m *= signXp(s, k); if (!isNpc(s)) m *= 1 + .1 * pk('talent');
  const a = lvl(s, k); s.skills[k] = (s.skills[k] || 0) + x * m; const b = lvl(s, k); if (b > a && !isNpc(s)) { sfx('level'); toast(`${s.name} : ${SKILLS[k][0].toLowerCase()} niveau ${b}`, 'good', SKILLS[k][1]); log(`${s.name} atteint le niveau ${b} en ${SKILLS[k][0].toLowerCase()}.`); bubble(s, SKILLS[k][1], 3); moodlet(s, 'Nouveau palier', 8, 240, 'fier'); }
}

// ----- Vœux et aspirations -----
// libellé, compteur attendu, points, action ou échange qui doit être permis à cet âge
const WISH = [['Cuisiner un plat', 'cook', 60], ['Danser', 'dance', 45], ['Lire un roman', 'read', 45], ['Discuter avec quelqu’un', 'soc', 40], ['Faire rire quelqu’un', 'joke', 55], ['Peindre une toile', 'paint', 75], ['Faire du sport', 'sport', 60], ['Bien dormir', 'sleep', 40], ['Prendre l’air en ville', 'out', 60], ['Jouer', 'game', 45], ['Jouer de la musique', 'music', 55], ['Regarder la télé', 'tv', 40], ['Prendre un café', 'coffee', 35], ['Récolter au potager', 'harvest', 80], ['Admirer quelque chose de beau', 'admire', 45], ['Avoir un nouvel objet', 'buy', 50], ['Nager', 'swim', 60], ['Câliner un animal', 'pet', 50],
  ['Pêcher un poisson', 'fish', 60], ['Trouver un trésor', 'find', 55], ['Chanter au karaoké', 'karaoke', 55], ['Visiter une île', 'isle', 90], ['Faire une émote', 'emote', 25], ['Prendre une photo d’art', 'photo', 60], ['Composer un bouquet', 'bouquet', 60], ['S’éclabousser', 'splash', 45], ['Se balancer', 'swing', 40, 'swing'], ['Finir ses devoirs', 'homework', 60], ['Serrer quelqu’un dans ses bras', 'hug', 50], ['Offrir un cadeau', 'gift', 60, 0, 1], ['Faire un vœu', 'wish', 40], ['Escalader un mur', 'climb', 65], ['Prendre le thé', 'tea', 35], ['Pique-niquer', 'picnic', 55], ['Faire un strike', 'bowl', 55], ['Tourner un pot', 'pottery', 65], ['Prendre un selfie à deux', 'selfie', 45], ['Jouer aux figurines', 'toys', 40], ['Descendre le toboggan', 'slide', 40], ['Dessiner', 'doodle', 40], ['Parler à cœur ouvert', 'deep', 60, 0, 1], ['Manger une glace', 'icecream', 40], ['Porter une nouvelle tenue', 'style', 40]];
const canWish = (s, w) => !(s.age != 'adulte' && s.age != 'senior' && w[4]) && (!ACTS[w[1]] || w[1] == 'out' || w[1] == 'emote' || allowed(s, w[1]));
function fillWishes(s) { while (s.wishes.length < 3) { const w = pick(WISH.filter(w => canWish(s, w) && !s.wishes.some(x => x.k == w[1]))); s.wishes.push({ t: w[0], k: w[1], p: w[2] }); } }
function stat(s, k, n = 1) {
  if (k != 'isles') s.st[k] = (s.st[k] || 0) + n; if (isNpc(s)) return; defiStat(k, n); const i = s.wishes.findIndex(w => w.k == k);
  if (i >= 0) { const w = s.wishes.splice(i, 1)[0], p = Math.round(w.p * (has(s, 'reveur') ? 1.5 : 1)); s.sat += p; fillWishes(s); toast(`Vœu exaucé : ${w.t.toLowerCase()} (+${p})`, 'good', 'shooting-star'); moodlet(s, 'Vœu exaucé', 7, 240); sfx('wish'); }
}
function checkAspi(s) { const A = ASPI[s.aspi] || ASPI.populaire, g = A.g[s.ag]; if (g && g[1](s) >= g[2]) { s.ag++; const p = s.ag * 150; s.sat += p; sfx('level'); toast(`${s.name}, étape accomplie : ${g[0]} (+${p})`, 'good', A.ic); log(`${s.name} : « ${g[0]} » accompli.`); if (s.ag >= A.g.length) { s.st.dreams = (s.st.dreams || 0) + 1; modal(A.n, A.ic, `${s.name} a accompli tout son rêve de vie. Choisissez une nouvelle aspiration dans l’onglet Rêves pour continuer.`, [['Magnifique', () => { hearts(s, 'star'); }]]); } } }

// ----- Choix détaillés : recettes, graines, genres, styles, fabrications -----
const MENUS = {
  recipes: { L: a => Object.keys(RECIPES).filter(k => RECIPES[k].tag == a.tag), d: k => { const r = RECIPES[k], f = r.ing && S.stock[r.ing] > 0; return { n: r.n, ic: 'cooking-pot', sk: 'cuisine', l: r.l, dur: r.t, cost: f ? 0 : r.cost, sub: f ? 'Avec vos réserves' : `${r.cost} plumes`, c: r.c }; } },
  seeds: { L: () => Object.keys(PLANTS), d: k => { const p = PLANTS[k]; return { n: p.n, ic: 'plant', sk: 'jardin', l: p.l, cost: p.cost, sub: `${p.cost} plumes, rapporte ${p.val}`, c: p.c }; } },
  genres: { L: () => Object.keys(GENRES), d: k => ({ n: GENRES[k][0], ic: GENRES[k][1], sk: 'ecriture', l: GENRES[k][3], sub: 'Vente × ' + String(GENRES[k][2]).replace('.', ',') }) },
  styles: { L: () => Object.keys(STYLES), d: k => ({ n: STYLES[k][0], ic: STYLES[k][1], sk: 'art', l: STYLES[k][3], sub: 'Vente × ' + String(STYLES[k][2]).replace('.', ',') }) },
  crafts: { L: () => Object.keys(CRAFTS), d: k => ({ n: CRAFTS[k][0], ic: CRAFTS[k][1], sk: 'brico', l: CRAFTS[k][2], sub: CRAFTS[k][3] ? 'Rejoint la réserve' : 'Rapporte des plumes' }) }
};
const detail = q => { const m = ACTS[q.a] && ACTS[q.a].menu; return m && q.v ? MENUS[m].d(q.v) : null; };
function autoPick(s, a) { const M = MENUS[a.menu], L = M.L(a).filter(k => { const d = M.d(k); return d.l <= lvl(s, d.sk) && (d.cost || 0) <= Math.max(0, S.money - 40); }); if (!L.length) return M.L(a)[0]; return Math.random() < .5 ? L[L.length - 1] : pick(L); }
function allowed(s, id) { const a = ACTS[id]; if (!a) return false; if (a.sc) return !isAd(s); if (a.kid) return isKid(s); if (a.ad && !isAd(s)) return false; return !isKid(s) || !!a.k; }

// ----- File d'actions -----
const rt = s => R[s.id] || (R[s.id] = { q: [], cur: null, idle: 0, t: Math.random() * 9 });
function order(s, q, front) { const r = rt(s); if (r.cur && r.cur.auto && !q.auto) stop(s); r.q = r.q.filter(x => !x.auto); if (r.q.length >= 7) return toast('La file d’actions est pleine.'); front ? r.q.unshift(q) : r.q.push(q); sfx('tap'); }
const actName = q => { if (q.k) return SOC[q.k].n.replace(/ \(\d+\)/, '') + (simBy(q.s) ? ' · ' + first(simBy(q.s)) : ''); if (q.a == 'out') return OUTINGS[q.o2][0]; if (q.a == 'emote') return EMOTES[q.e][0]; const d = detail(q); return d ? d.n : ACTS[q.a].n; };
const actIcon = q => q.k ? SOC[q.k].ic : q.a == 'out' ? OUTINGS[q.o2][1] : q.a == 'emote' ? EMOTES[q.e][1] : (detail(q) || ACTS[q.a]).ic;
function used(oid, slot, me) { return present().some(p => p != me && rt(p).cur && rt(p).cur.on == oid && (slot === undefined || rt(p).cur.slot == slot)); }
function freeSlot(o, me) { const L = OBJ[o.t].slots; if (!L) return used(o.id, undefined, me) ? -1 : 0; for (let i = 0; i < L.length; i++) if (!used(o.id, i, me)) return i; return -1; }
function findSeat(s, tv) {
  let b = null, bd = tv ? 6.5 : 12; for (const o of S.objs) {
    const d = OBJ[o.t]; if (!d.slots || !d.a.includes('sit') && !d.a.includes('relax')) continue; const i = freeSlot(o, s); if (i < 0) continue; const c = center(o), ref = tv ? center(tv) : [s.x, s.z]; let dd = Math.hypot(c[0] - ref[0], c[1] - ref[1]); if (indoor[idx(...tileOf({ x: c[0], z: c[1] }))] != indoor[idx(...tileOf({ x: ref[0], z: ref[1] }))]) dd += 9;
    if (tv) { const f = FRONT[tv.r]; if ((c[0] - ref[0]) * f[0] + (c[1] - ref[1]) * f[1] < .8) continue; if (d.a[0] == 'relax') dd -= 1; } else if (d.a[0] != 'sit') dd += 2; if (dd < bd) { bd = dd; b = { o, i }; }
  } return b;
}
function fail(s, m, auto) { rt(s).cur = null; if (!auto && !isNpc(s)) { toast(`${s.name} : ${m}`, 'bad'); sfx('no'); } else rt(s).idle = -2; }
const SPECIAL = ['repair', 'clean', 'douse'];
function begin(s, q) {
  const r = rt(s); r.cur = q; q.phase = 'walk'; q.t = 0; r.path = null;
  if (q.k) { const t = simBy(q.s); if (!t || t.away || isNpc(t) && !t.here) return fail(s, 'cette personne n’est plus là.', q.auto); const c = SOC[q.k].cost; if (c && S.money < c) return fail(s, 'pas assez de plumes.', q.auto); return walkToSim(s, t, q); }
  if (q.pet) { const p = S.pets.find(p => p.id == q.pet); if (!p) return fail(s, 'l’animal a filé.', q.auto); r.path = route(s, around(Math.floor(p.x), Math.floor(p.z))); return r.path ? 0 : fail(s, 'impossible de l’atteindre.', q.auto); }
  const a = ACTS[q.a]; if (!q.auto && !allowed(s, q.a)) return fail(s, 'pas encore l’âge pour ça.', q.auto);
  if (q.a == 'emote') { r.path = []; return; }
  if (q.a == 'faint' || q.a == 'eat' && !q.o) { if (q.a == 'eat') { const st = findSeat(s); if (st) { q.on = st.o.id; q.slot = st.i; r.path = route(s, approach(st.o, OBJ[st.o.t].slots[st.i])); if (r.path) return; q.on = null; } } r.path = []; return; }
  if (q.a == 'goto') { r.path = route(s, [[q.x, q.z]]); return r.path ? 0 : fail(s, 'le chemin est bloqué.', q.auto); }
  if (q.dock) { r.path = route(s, [[DOCK.x - 1, DOCK.z], [DOCK.x + 1, DOCK.z, .1], [DOCK.x, DOCK.z, .2]]); return r.path ? 0 : fail(s, 'le ponton est inaccessible.', q.auto); }
  if (['work', 'school', 'out', 'leave'].includes(q.a)) { r.path = route(s, [[DOCK.x, DOCK.z]]); if (!r.path) { s.x = DOCK.x + .5; s.z = DOCK.z + .5; r.path = []; } return; }
  const o = byId(q.o); if (!o) return fail(s, 'l’objet a disparu.', q.auto);
  if (o.broken && q.a != 'repair') return fail(s, OBJ[o.t].n.toLowerCase() + ' en panne. À réparer d’abord.', q.auto);
  if (o.fire && q.a != 'douse') return fail(s, 'ça brûle !', q.auto);
  if (a.min && lvl(s, a.min[0]) < a.min[1]) return fail(s, `il faut ${SKILLS[a.min[0]][0].toLowerCase()} niveau ${a.min[1]}.`, q.auto);
  if (a.menu && !q.v) q.v = autoPick(s, a); const cost = (detail(q) || a).cost ?? a.cost;
  if (a.cond && !a.cond(o)) return fail(s, 'plus rien à faire ici.', q.auto); if (cost && !isNpc(s) && S.money < cost) return fail(s, 'pas assez de plumes.', q.auto);
  if (a.near) { const st = findSeat(s, o); q.on = st ? st.o.id : null; q.slot = st ? st.i : 0; q.view = o.id; if (st) { r.path = route(s, approach(st.o, OBJ[st.o.t].slots[st.i])); if (r.path) return; q.on = null; } r.path = route(s, approach(o)); return r.path ? 0 : fail(s, 'impossible d’y accéder.', q.auto); }
  const special = SPECIAL.includes(q.a), i = special ? 0 : freeSlot(o, s); if (i < 0) return fail(s, 'la place est prise.', q.auto);
  q.on = o.id; q.slot = i; q.noslot = special; r.path = route(s, approach(o, !special && OBJ[o.t].slots ? OBJ[o.t].slots[i] : null)); if (!r.path) fail(s, 'impossible d’y accéder, le chemin est bloqué.', q.auto);
}
function walkToSim(s, t, q) { const [x, z] = tileOf(t); q.tx = x; q.tz = z; rt(s).path = route(s, around(x, z)); if (!rt(s).path) fail(s, 'impossible de rejoindre cette personne.', q.auto); }
function depart(s, k, until) { taxiTrip(); sfx('fly'); s.away = { k, until: Math.max(until, now() + 60) }; rt(s).cur = null; rt(s).q = []; dropSim(s); }
function arrive(s, q) {
  const r = rt(s);
  if (q.k) {
    const t = simBy(q.s), tr = rt(t); if (!t || t.away || isNpc(t) && !t.here) return fail(s, 'cette personne n’est plus là.', q.auto); if (Math.hypot(t.x - s.x, t.z - s.z) > 1.9 && (q.tries = (q.tries || 0) + 1) < 6) return walkToSim(s, t, q);
    if (tr.joy) { q.wait = (q.wait || 0) + 1; if (q.wait > 120) return fail(s, 'cette personne n’arrête pas de bouger.', q.auto); return; }
    if (tr.cur && tr.cur.with && tr.cur.with != s.id || tr.cur && (tr.cur.k && tr.cur.phase == 'use') || tr.cur && ['sleep', 'faint'].includes(tr.cur.a)) { q.wait = (q.wait || 0) + 1; if (q.wait > 400 || q.auto || tr.cur.a == 'sleep') return fail(s, 'cette personne n’est pas disponible.', q.auto); return; }
    if (tr.cur && !tr.cur.auto && !isNpc(t) && tr.cur.phase == 'use' && tr.cur.a != 'emote') { const { a, o, val, good, pet, v, dock } = tr.cur; tr.q.unshift({ a, o, val, good, pet, v, dock }); } stop(t); tr.cur = { a: 'listen', with: s.id, phase: 'use', t: 0, auto: 1 }; q.phase = 'use'; q.next = 0; face2(s, t); face2(t, s); return;
  }
  if (q.pet) { q.phase = 'use'; const p = S.pets.find(p => p.id == q.pet); if (p) { p.hold = now() + ACTS[q.a].dur + 6; p.path = []; face2(s, p); p.ry = Math.atan2(s.x - p.x, s.z - p.z); } if (ACTS[q.a].cost && !isNpc(s)) S.money -= ACTS[q.a].cost; return; }
  if (q.a == 'goto') { r.cur = null; return; } if (q.a == 'leave') { s.here = false; r.cur = null; dropSim(s); taxiTrip(); return; }
  if (q.a == 'work') return depart(s, 'work', S.day * 1440 + CAREERS[s.job.k].h[1] * 60); if (q.a == 'school') return depart(s, 'school', S.day * 1440 + 15 * 60);
  if (q.a == 'out') { const O = OUTINGS[q.o2]; if (S.money < O[2]) return fail(s, 'pas assez de plumes.'); S.money -= O[2]; return depart(s, q.o2, now() + O[3]); }
  q.phase = 'use'; const a = ACTS[q.a], o = byId(q.o), d = detail(q); r.back = [s.x, s.z]; r.place = null; if (q.a == 'emote') { q.sec = 0; return; }
  if (!isNpc(s)) { const c = (d || a).cost ?? a.cost; if (c) S.money -= c; if (a.menu == 'recipes' && RECIPES[q.v].ing && S.stock[RECIPES[q.v].ing] > 0) S.stock[RECIPES[q.v].ing]--; } if (d && d.dur) q.dur = d.dur; if (q.a == 'faint') return;
  if (q.dock) { s.ry = 0; return; }
  const u = q.on && byId(q.on), sl = u && !q.noslot && OBJ[u.t].slots && OBJ[u.t].slots[q.slot];
  if (sl) { const lie = a.pose == 'lie' && OBJ[u.t].lie, k = lie || sl, [x, z] = toWorld(u, k.x, k.z); r.place = { x, z, y: k.y, ry: u.r * Math.PI / 2 + (k.ry || 0), sl: k, o: u }; if (OBJ[u.t].flat && k.ry === undefined) r.place.ry = 0; } else if (u || o) { const O = u || o, c = center(O); s.ry = OBJ[O.t].wall ? O.r * Math.PI / 2 + Math.PI : Math.atan2(c[0] - s.x, c[1] - s.z); }
  if (q.view && !sl && byId(q.view)) face2(s, { x: center(byId(q.view))[0], z: center(byId(q.view))[1] });
  if (o) { o._use = (o._use || 0) + 1; q.held = o.id; if (OBJ[o.t].scr) viewObj(o); }
}
const face2 = (a, b) => { a.ry = Math.atan2(b.x - a.x, b.z - a.z); };
function release(s) { const r = rt(s), q = r.cur; if (q && q.held) { const o = byId(q.held); if (o) { o._use = Math.max(0, (o._use || 1) - 1); if (OBJ[o.t].scr) viewObj(o); } } r.place = null; }
function halt(s) { const r = rt(s), q = r.cur; release(s); if (q && q.k) { const t = simBy(q.s); if (t && rt(t).cur && rt(t).cur.with == s.id) rt(t).cur = null; } r.cur = null; r.path = null; }
function stop(s) { halt(s); const [x, z] = tileOf(s); s.x = x + .5; s.z = z + .5; }
const ALSO = { pcgame: 'game', pool: 'game', chess: 'game', pinball: 'game', foos: 'game', bowl: 'game', tvgame: 'game', darts: 'game', piano: 'music', guitar: 'music', violin: 'music', drums: 'music', concert: 'music', dj: 'music', tvcook: 'tv', tvsport: 'tv', tvkid: 'tv', tvdoc: 'tv', tvhorror: 'tv', yoga: 'sport', tan: 'rest', relax: 'rest', ballet: 'dance', gourmet: 'cook', singshower: 'karaoke' };
function finish(s) {
  const r = rt(s), q = r.cur; release(s); r.cur = null; r.idle = 0; if (q.k) return endSocial(s, simBy(q.s), q.k);
  if (q.pet) petDone(s, S.pets.find(p => p.id == q.pet), q.a);
  const a = ACTS[q.a], o = byId(q.o); for (const k in a.end || {}) s.needs[k] = clamp(s.needs[k] + a.end[k], 0, 100); if (a.mood) moodlet(s, ...a.mood);
  if (q.a == 'eat') { s.needs.hunger = clamp(s.needs.hunger + (q.val || 40), 0, 100); if (q.good) moodlet(s, ...(Array.isArray(q.good) ? [q.good[0], q.good[1], 300] : [q.good, 10, 300])); }
  if (q.a == 'dance' && (has(s, 'danseur') || has(s, 'fetard'))) moodlet(s, 'Le rythme dans la peau', 8, 240, 'energie');
  if (!['cook', 'grill', 'pizza', 'gourmet', 'fish'].includes(q.a)) stat(s, q.a); if (ALSO[q.a]) stat(s, ALSO[q.a]);
  if (o && a.wear && !S.isle && !rwd(s, 'fees')) { o.wear = (o.wear || 0) + 1; if (o.wear > 3 && ['toilet', 'goldtoilet', 'shower', 'showerxl'].includes(o.t)) moodlet(s, 'Sanitaires douteux', has(s, 'soigne') ? -12 : -5, 90, 'gene'); if (o.wear > 6 && Math.random() < (has(s, 'gaffeur') ? .3 : .12)) { o.broken = 1; viewObj(o); toast(`${OBJ[o.t].n} en panne.`, 'bad', 'wrench'); sfx('no'); } }
  if (a.fx) FX[a.fx](s, o, q);
}

// ----- Pas de simulation -----
const MPS = [0, 1.3, 4.5, 14], WALK = [0, 2.7, 7, 18];
function stepSim(s, dt, m, walk) {
  const r = rt(s), n = s.needs, npc = isNpc(s); r.t += dt * Math.min(2.2, [0, 1, 1.5, 2.2][S.speed]); if (rwd(s, 'vent')) walk *= 1.4;
  if (s.away) {
    if (now() >= s.away.until) comeBack(s); else if (s.away.k == 'home') { for (const k in n) n[k] += (72 - n[k]) * Math.min(1, m * .004); } else { const w = s.away.k == 'work', c = s.away.k == 'school'; n.hunger = Math.max(30, n.hunger - m * .04); n.energy = Math.max(12, n.energy - m * .06); n.fun = Math.max(20, n.fun - m * (w ? .04 : 0)); n.bladder = Math.max(40, n.bladder - m * .03); if (w || c) n.social = Math.min(100, n.social + m * .05); } return;
  }
  const q = r.cur, a = q && q.phase == 'use' && ACTS[q.a], g = (a && a.need) || {}, dm = npc ? .5 : [.6, 1, 1.45][OPT.diff] * (has(s, 'zen') ? .8 : 1) * (isKid(s) ? .85 : 1) * (1 - .07 * pk('zen'));
  for (const k in NEEDS) {
    let d = NEEDS[k].d * dm; if (k == 'social') d *= has(s, 'solitaire') ? .4 : has(s, 'sociable') ? 1.3 : 1; if (k == 'hunger' && rwd(s, 'frugal') || k == 'bladder' && rwd(s, 'vessie')) d *= .5; if (k == 'hygiene') d *= (rwd(s, 'frais') ? .33 : 1) * (has(s, 'soigne') ? .7 : 1); if (k == 'energy' && has(s, 'sportif')) d *= .85; if (!npc && S.libre.needs) d = 0;
    let up = g[k]; if (up > 0) up *= (k == 'energy' && rwd(s, 'dormeur') ? 2 : 1) * (k == 'fun' ? (has(s, 'paresseux') ? 1.2 : 1) * (has(s, 'lecteur') && ['read', 'shopbook'].includes(q.a) || has(s, 'geek') && ['game', 'pcgame', 'tvgame', 'pinball'].includes(q.a) || has(s, 'danseur') && a.sk == 'danse' ? 2 : 1) * (has(s, 'fetard') && crowd(s) > 2 ? 1.6 : 1) : 1);
    n[k] = clamp(n[k] + m * (up > 0 ? up : (up || 0) - d), 0, 100);
  }
  s.moods = s.moods.filter(x => x.until > now()); r.mt = (r.mt || 0) - dt; if (r.mt <= 0) { r.mt = .5; moodOf(s); if (!npc) { checkAspi(s); emergencies(s); nearFinds(s); } }
  if (!npc && s.id == S.sel && steer(s, dt)) return;
  if (!q) { if (r.q.length) return begin(s, r.q.shift()); if (s.goodbye) { r.q.push({ a: 'leave', auto: 1 }); return; } r.idle += dt * Math.max(1, S.speed * .8); if (r.idle > (npc ? 2.5 : 3.5)) { r.idle = 0; autonomy(s); } return; }
  if (q.phase == 'walk') {
    if (!r.path) { r.cur = null; return; } let left = walk * (s.age == 'senior' ? .85 : 1); while (left > 0 && r.path.length) { const [x, z] = r.path[0], dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz); if (d > .01) s.ry = Math.atan2(dx, dz); if (d <= left) { s.x = x; s.z = z; r.path.shift(); left -= d; } else { s.x += dx / d * left; s.z += dz / d * left; left = 0; } }
    if (!r.path.length) arrive(s, q); return;
  }
  if (q.a == 'emote') { q.sec += dt; q.p = q.sec / EMOTES[q.e][3]; if (q.p >= 1) finish(s); return; }
  q.t += m; if (q.a == 'listen') { const w = simBy(q.with); if (!w || !rt(w).cur || rt(w).cur.s != s.id) r.cur = null; return; }
  if (q.k) { const c = SOC[q.k]; q.next -= dt; if (q.next <= 0) { q.next = 1.5; const me = (q.turn = !q.turn); bubble(me ? s : simBy(q.s), c.r > 0 ? pick(['heart', 'flower', 'moon-stars', 'sparkle']) : c.mean ? pick(['skull', 'lightning', 'thumbs-down', 'smiley-angry']) : Math.random() < .5 ? c.ic : pick(TOPICS), 1.3); voice(me ? s : simBy(q.s)); } q.p = q.t / c.dur; if (q.t >= c.dur) finish(s); return; }
  const o = byId(q.o); if (q.o && !o) { stop(s); return; } if (a.sk) addXp(s, a.sk, m * .62 * (a.skm || 1)); if (a.snd) { r.nt = (r.nt || 0) - dt; if (r.nt <= 0) { r.nt = a.snd == 'tambour' ? .2 : .28; note(lvl(s, 'musique'), a.snd); } }
  const du = (q.dur || a.dur) * (has(s, 'perfectionniste') && ['paint', 'write', 'pottery', 'craft', 'sew'].includes(q.a) ? 1.25 : 1) * (q.a == 'repair' && has(s, 'bricoleur') ? .3 : 1); q.p = a.until ? n[a.until] / 100 : q.t / du;
  if (a.until ? n[a.until] >= 99.5 || q.t > 900 : q.t >= du) finish(s); else if (q.auto && !a.until && (n.bladder < 12 || n.hunger < 10 || n.energy < 8) && !['eat', 'faint', 'snack', 'nap'].includes(q.a)) stop(s);
}
const crowd = s => present().filter(p => p != s && Math.hypot(p.x - s.x, p.z - s.z) < 6).length;
function emergencies(s) {
  const n = s.needs, r = rt(s), q = r.cur; if (q && q.a == 'faint' || S.libre.needs) return;
  if (n.bladder <= 0 && !(q && q.a == 'pee')) { n.bladder = 60; n.hygiene = Math.min(n.hygiene, 8); moodlet(s, 'Petit accident', -14, 300, 'gene'); toast(`${s.name} n’a pas tenu jusqu’aux toilettes.`, 'bad', 'drop'); }
  if (n.energy <= 0 && !(q && ['sleep', 'nap'].includes(q.a))) { stop(s); r.q = []; r.cur = { a: 'faint', phase: 'use', t: 0 }; r.place = { x: s.x, z: s.z, y: .16, ry: s.ry || 0 }; toast(`${s.name} s’endort par terre, à bout de forces.`, 'bad', 'moon'); }
  if (n.hunger <= 0) { n.hunger = 45; S.money -= 60; moodlet(s, 'Livraison d’urgence', -6, 200); toast(`${s.name} avait trop faim : repas livré en urgence, 60 plumes.`, 'bad', 'pizza'); }
  if (!s.warn && Math.min(...Object.values(n)) < 14) { s.warn = 1; const k = Object.keys(n).sort((a, b) => n[a] - n[b])[0]; toast(`${s.name}, besoin urgent : ${NEEDS[k].n.toLowerCase()}`, 'bad', NEEDS[k].ic); } if (Math.min(...Object.values(n)) > 25) s.warn = 0;
}
function newDay() {
  S.day++; const se = seaOf(); if (se != season) { buildStatic(se); S.objs.forEach(o => OBJ[o.t].leaf && viewObj(o)); toast(`Nouvelle saison : ${SAISONS[se].n.toLowerCase()}`, 'good', SAISONS[se].ic); }
  if (S.day % 7 == 3) { const O = S.home ? S.home.objs : S.objs, v = O.reduce((a, o) => a + OBJ[o.t].p, 0), b = Math.round((60 + v * .035 + Object.keys(S.home ? S.home.walls : S.walls).length * 2) * (S.sims.some(s => has(s, 'econome')) ? .67 : 1)); S.money -= b; sfx('pay'); toast(`Factures de la semaine : ${eur(b)} plumes`, 'bad', 'receipt'); log(`Factures réglées : ${eur(b)} plumes.`); if (S.money < 0) S.sims.forEach(s => moodlet(s, 'Dettes', -12, 1440, 'tendu')); }
  const keep = S.sims.some(s => rwd(s, 'carnet')); if (!keep) for (const k in S.rel) { const r = S.rel[k]; if (!r.st && r.f > 0) r.f = Math.max(0, r.f - 1); }
  if (S.aging) for (const s of [...S.sims]) { s.ad = (s.ad || 0) + 1; if (AGE_NEXT[s.age] && s.ad >= AGES[s.age].days * S.aging) birthday(s); }
  newDefis(); spawnFinds(3); S.fete = null; if (S.day % 7 == 6) festival(se); if (oHome().some(o => o.t == 'x_arbre')) gain(60, 'L’arbre à plumes a donné : 60 plumes.'); avDay();
}
function step(dt) {
  if (!S || !S.speed) return; let mps = MPS[S.speed]; const home = S.sims.filter(s => !(s.away && s.away.k == 'home')); if (OPT.skip && !(Math.hypot(JOY.x, JOY.y) > .16) && home.every(s => s.away || rt(s).cur && rt(s).cur.phase == 'use' && rt(s).cur.a == 'sleep') && !(present().some(isNpc) && !S.isle)) mps = 45; const m = dt * mps, walk = dt * WALK[S.speed]; step.fast = mps == 45;
  S.min += m; if (S.min >= 1440) { S.min -= 1440; newDay(); } if (S.libre.money) S.money = Math.max(S.money, 999999);
  for (const s of [...S.sims, ...S.npcs.filter(p => p.here)]) stepSim(s, dt, m, walk); if (!S.isle) for (const p of S.npcs) if (p.here && now() > p.until && !p.goodbye) { p.goodbye = true; stop(p); rt(p).q = []; bubble(p, 'hand-waving', 2.5); }
  if (S.day % 7 < 5) for (const s of S.sims) leaveTime(s);
  growAll(S.objs, m, true); if (S.home) growAll(S.home.objs, m, false); fires(); babies(m);
  for (const p of S.pets) if (!S.isle || p.trip) stepPet(p, dt, walk);
  weather(m, dt); surprises(m); partyTick(); plusTick(dt);
}
function growAll(O, m, show) { for (const o of O) if (o.grow && o.grow < 100) { const g = o.grow; o.grow = Math.min(100, o.grow + m * (o.wet || isWet(S.weather) ? .055 : .018) * (S.sims.some(s => rwd(s, 'pousse')) ? 2 : 1) * (1 + .15 * pk('pouce')) * ((PLANTS[o.p] || {}).g || 1)); if (Math.floor(g / 20) != Math.floor(o.grow / 20)) { o.wet = 0; if (show) viewObj(o); } } }
function weather(m, dt) {
  S.wnext -= m; if (S.wnext <= 0) { S.wnext = rnd(300, 1000); if (S.libre.meteo) return; const w = SAISONS[Math.max(0, season)].w; let t = Math.random() * Object.values(w).reduce((a, b) => a + b); for (const j in w) if ((t -= w[j]) <= 0) { const k = fitWeather(j); if (S.weather != k) { S.weather = k; toast(METEO[k][0], '', METEO[k][1]); } break; } }
  if (S.weather == 'storm' && (weather.t = (weather.t || 6) - dt) < 0) { weather.t = rnd(5, 14); flash(); sfx('thunder'); if (Math.random() < .25) for (const s of S.sims) if (!s.away && !has(s, 'courageux') && (isKid(s) || Math.random() < .3)) { moodlet(s, 'Peur de l’orage', -5, 120, 'tendu'); bubble(s, 'cloud-lightning', 2); } }
}

// ----- Sauvegarde : trois emplacements, le premier est celui des anciennes parties -----
const SLOTS = ['hp-partie', 'hp-partie-2', 'hp-partie-3'], clean = () => JSON.stringify(S, (k, v) => k[0] == '_' || k == 'path' ? undefined : v);
function save(quiet) { if (!S) return; try { localStorage.setItem(SLOTS[OPT.slot] || SLOTS[0], clean()); if (!quiet) toast('Partie sauvegardée.', 'good', 'floppy-disk'); } catch (e) { if (!quiet) toast('Ce navigateur refuse la sauvegarde. Utilisez le code de partie.', 'bad'); } }
const readSave = i => { try { return JSON.parse(localStorage.getItem(SLOTS[i])); } catch (e) { return null; } };
const okPlace = d => d && Array.isArray(d.objs) && Array.isArray(d.floors) && d.floors.length == W * D && d.walls && d.objs.every(o => o && Object.hasOwn(OBJ, o.t));
function valid(d) { return !!(d && d.v === 1 && Array.isArray(d.sims) && d.sims.length && Array.isArray(d.npcs) && okPlace(d) && (!d.home || okPlace(d.home))); }
function migrate(d) { // les parties d'avant n'ont pas tous les champs
  const def = { biome: 'prairie', aging: 0, roof: 0, inv: [], stock: {}, col: {}, finds: [], isle: null, home: null, stork: null, libre: {}, pets: [], log: [], rel: {} }; for (const k in def) if (d[k] === undefined || d[k] === null && def[k]) d[k] = def[k];
  plusMigrate(d); avInit(d); NPCS.slice(d.nk ?? 8).forEach(n => { const s = mkSim(n[0], n[1], n[2], null, n[3]); s.here = false; d.npcs.push(s); }); d.nk = Math.max(NPCS.length, d.nk || 0);
  for (const s of [...d.sims, ...d.npcs]) { const m = mkSim('', {}, []); for (const k in m) if (s[k] === undefined) s[k] = m[k]; for (const k in NEEDS) if (!isFinite(s.needs[k])) s.needs[k] = 60; if (!AGES[s.age]) s.age = 'adulte'; if (!ASPI[s.aspi]) s.aspi = 'populaire'; s.traits = s.traits.filter(t => TRAITS[t]); if (s.job && !CAREERS[s.job.k]) s.job = null; }
  for (const o of [...d.objs, ...(d.home ? d.home.objs : [])]) { o._use = 0; if (o.t == 'planter' && o.grow && !PLANTS[o.p]) o.p = 'tomate'; }
  d.pets.forEach((p, i) => { if (!p.n) p.n = PETNAMES[(i * 5 + d.day) % PETNAMES.length]; if (!PETS[p.k]) p.k = 'cat'; }); if (d.isle && !ISLES[d.isle]) d.isle = null; if (!d.isle && d.home) { Object.assign(d, d.home); d.home = null; } return d;
}
