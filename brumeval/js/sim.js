/* Brumeval — simulation pure (aucun rendu, testable avec Node). */
if (typeof module !== 'undefined') Object.assign(globalThis, require('./data.js'));

const HEX = 2, RAYON = 9;
const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
const hx = (q, r) => HEX * Math.sqrt(3) * (q + r / 2), hz = r => HEX * 1.5 * r;
const hdist = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.r - b.r) + Math.abs(a.q + a.r - b.q - b.r)) / 2;
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

const FOOD_PM = 3, HEAT_PM = 1.5, LVL = [0, 1, 1.5, 2.1];
const CATN = { brut: 'extraction', vivres: 'vivres', industrie: 'industrie', services: 'services' };

function genMonde(seed) {
  const R = mulberry(seed), tiles = [], at = {};
  const g = {}; const lat = (x, y) => g[x + '_' + y] ??= R();
  const noise = (x, y) => { const a = Math.floor(x), b = Math.floor(y); let u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    return (lat(a, b) * (1 - u) + lat(a + 1, b) * u) * (1 - v) + (lat(a, b + 1) * (1 - u) + lat(a + 1, b + 1) * u) * v; };
  for (let q = -RAYON; q <= RAYON; q++) for (let r = -RAYON; r <= RAYON; r++) {
    if (Math.abs(q + r) > RAYON) continue;
    const x = hx(q, r), z = hz(r), ring = hdist({ q, r }, { q: 0, r: 0 });
    const h = noise(x / 7 + 50, z / 7 + 50) * .7 + noise(x / 3 + 90, z / 3) * .3, m = noise(x / 5 + 200, z / 5 + 20);
    let t = h < .33 ? 'eau' : m > .6 ? 'foret' : 'prairie';
    if (t === 'prairie' && R() < .07) t = 'rocher';
    if (ring < 2) t = 'prairie';
    at[q + ',' + r] = tiles.length;
    tiles.push({ q, r, t, v: ring <= 2 ? 1 : 0, b: 0, p: 0 });
  }
  const ringT = n => tiles.filter(t => hdist(t, { q: 0, r: 0 }) === n);
  // Anneau 2 : toujours une forêt, de la pierre et de l'eau
  const r2 = ringT(2).sort((a, b) => Math.atan2(hz(a.r), hx(a.q, a.r)) - Math.atan2(hz(b.r), hx(b.q, b.r)));
  const o = Math.floor(R() * 12);
  ['foret', 'foret', 'foret', 'prairie', 'rocher', 'prairie', 'prairie', 'eau', 'eau', 'prairie', 'foret', 'prairie'].forEach((t, i) => r2[(i + o) % 12].t = t);
  const patch = (type, a, b, size) => {
    const c = tiles.filter(t => { const d = hdist(t, { q: 0, r: 0 }); return d >= a && d <= b && !t.lock; });
    let s = c[Math.floor(R() * c.length)]; if (!s) return;
    let front = [s]; let n = 0;
    while (n < size && front.length) { s = front.splice(Math.floor(R() * front.length), 1)[0]; if (s.lock) continue; s.t = type; s.lock = 1; n++;
      for (const [dq, dr] of DIRS) { const i = at[(s.q + dq) + ',' + (s.r + dr)]; if (i !== undefined && !tiles[i].lock && hdist(tiles[i], { q: 0, r: 0 }) > 2) front.push(tiles[i]); } }
  };
  patch('fer', 3, 4, 2); patch('charbon', 3, 4, 2); patch('sable', 3, 4, 2); patch('rocher', 3, 4, 2);
  patch('fer', 5, 7, 3); patch('charbon', 5, 7, 3); patch('sable', 5, 7, 3); patch('rocher', 5, 7, 2);
  patch('ether', 5, 6, 2); patch('ether', 7, 9, 3); patch('fer', 7, 9, 3); patch('charbon', 7, 9, 3);
  const pk = Object.keys(POIS);
  for (const t of tiles) { if (!t.v && (t.t === 'prairie' || t.t === 'foret') && R() < .16) t.p = pk[Math.floor(R() * pk.length)]; delete t.lock; }
  return tiles;
}

class Sim {
  constructor(saved) {
    this.h = {};
    if (saved) { this.st = saved; this.index(); this.assign(); }
    else this.fresh(Math.floor(Math.random() * 1e9));
  }
  on(e, f) { (this.h[e] ??= []).push(f); }
  emit(e, ...a) { for (const f of this.h[e] || []) f(...a); }

  fresh(seed) {
    this.st = {
      v: 1, seed, time: 0, season: 0, seasonT: 0, year: 1, era: 1, uid: 1,
      res: Object.fromEntries(RK.map(k => [k, 0])), seen: { bois: 1, pierre: 1, vivres: 1 },
      tiles: genMonde(seed), blds: [], ppl: [], happy: 52, moods: [], boosts: [], techs: {}, objets: {},
      rech: null, craft: null, expl: [], nextEv: 75, ev: null, lastEv: [], hunger: 0, cold: 0, grow: 0, gen: 0, need: 0,
      q: [], qi: 0, phare: 0, don: {}, won: 0, over: 0, log: [],
      stats: { explo: 0, hivers: 0, morts: 0, nes: 0, bat: 0, objets: 0, popMax: 0 },
    };
    Object.assign(this.st.res, { bois: 70, pierre: 30, vivres: 70 });
    this.index();
    const c = this.tileAt(0, 0);
    this.mk('centre', this.st.tiles.indexOf(c), 1);
    for (let i = 0; i < 6; i++) this.newPerson();
    this.assign();
    this.log('Votre montgolfière s’est posée sur un coin de terre, au milieu de la Brume.');
  }
  index() {
    this.at = {}; this.st.tiles.forEach((t, i) => this.at[t.q + ',' + t.r] = i);
    this.byId = {}; for (const b of this.st.blds) this.byId[b.id] = b;
    this.nb = this.st.tiles.map(t => DIRS.map(([q, r]) => this.at[(t.q + q) + ',' + (t.r + r)]).filter(i => i !== undefined));
    this.flow = Object.fromEntries(RK.map(k => [k, 0])); this.net = { ...this.flow };
    this.slow = 0; this.pr = 1; this.refx(); this.joyParts = []; this.calcJoy();
  }
  rnd() { return Math.random(); }
  tileAt(q, r) { return this.st.tiles[this.at[q + ',' + r]]; }
  pop() { return this.st.ppl.length; }
  log(x, k = '') { this.st.log.unshift({ x, k, y: this.st.year, s: this.st.season }); this.st.log.length = Math.min(this.st.log.length, 60); }
  toast(x, k = '') { x = ty(x); this.log(x, k); this.emit('toast', x, k); }

  /* ---- effets cumulés ---- */
  refx() { this.fxc = {}; for (const [src, tab] of [[this.st.techs, TECHS], [this.st.objets, OBJETS]]) for (const k in src) { const f = tab[k]?.fx || {}; for (const e in f) this.fxc[e] = e === 'trade' ? (this.fxc[e] || 0) + f[e] : (this.fxc[e] || 1) * f[e]; } }
  fx(k) { return this.fxc[k] ?? 1; }
  boostM(k) { let m = 1; for (const b of this.st.boosts) if (b.k === k) m *= b.m; return m; }

  /* ---- ressources ---- */
  cap(k) {
    if (k === 'savoir' || k === 'automates') return 99999;
    let s = ERES[this.st.era].stock; for (const b of this.st.blds) if (b.done && BLD[b.k].stock) s += BLD[b.k].stock * LVL[b.l];
    return Math.round(s * this.fx('stock'));
  }
  add(k, n) { const r = this.st.res; if (n > 0) this.st.seen[k] = 1; r[k] = clamp(r[k] + n, 0, Math.max(r[k], this.cap(k))); }
  can(cost) { for (const k in cost) if (Math.floor(this.st.res[k] + 1e-6) < cost[k]) return false; return true; }
  pay(cost) { if (!this.can(cost)) return false; for (const k in cost) this.st.res[k] = Math.max(0, this.st.res[k] - cost[k]); return true; }
  food() { return this.st.res.vivres + this.st.res.pain * 2; }

  /* ---- bâtiments ---- */
  count(k) { let n = 0; for (const b of this.st.blds) if (b.k === k && b.done) n++; return n; }
  active(k) { return this.st.blds.some(b => b.k === k && b.done && b.on && (!BLD[k].w || b.n + b.a > 0)); }
  hab() { let n = 0; for (const b of this.st.blds) if (b.done || b.up) n += BLD[b.k].hab || 0; return n; }
  wmax(b) { const w = BLD[b.k].w || 0; return w ? w + (b.l - 1) : 0; }
  bonus(k, ti) { const D = BLD[k], n = D.near || D.bonus; if (!n) return { n: 0, m: 1 };
    let c = 0; for (const i of this.nb[ti]) { const t = this.st.tiles[i]; if (t.v && t.t === n.t && !(n.t === 'prairie' && t.b)) c++; }
    return { n: c, m: 1 + n.b * (D.near ? Math.max(0, c - 1) : c) }; }
  why(k, ti) { // null si constructible, sinon raison
    const D = BLD[k], t = this.st.tiles[ti];
    if (!t || !t.v) return 'Encore sous la Brume';
    if (t.b) return 'Case occupée';
    const on = D.on || ['prairie', 'sable'];
    if (!on.includes(t.t)) return D.on && !D.on.includes('prairie') ? `À placer sur : ${D.on.map(x => TERRAINS[x].n.toLowerCase()).join(', ')}` : t.t === 'foret' ? 'Défrichez d’abord cette forêt' : `Impossible sur : ${TERRAINS[t.t].n.toLowerCase()}`;
    if (D.near && !this.bonus(k, ti).n) return D.near.t === 'foret' ? 'Doit toucher une forêt' : 'Doit toucher l’eau';
    if (D.uniq && this.st.blds.some(b => b.k === k)) return 'Un seul suffit';
    return null;
  }
  mk(k, ti, done = 0) {
    const b = { id: this.st.uid++, k, ti, l: 1, done, p: done ? 1 : 0, on: 1, want: BLD[k].w || 0, n: 0, a: 0, pri: 0, s: '', acc: 0, at: 0, m: 1 };
    this.st.blds.push(b); this.byId[b.id] = b; this.st.tiles[ti].b = b.id; this.st.tiles[ti].p = 0; return b;
  }
  build(k, ti) { if (BLD[k].era > this.st.era || this.why(k, ti) || !this.pay(BLD[k].cost)) return null; const b = this.mk(k, ti); this.emit('place', b); this.emit('map'); return b; }
  upCost(b) {
    const D = BLD[b.k];
    if (D.up) { const U = BLD[D.up]; return { k: D.up, era: U.era, cost: U.cost, time: U.time }; }
    if (b.k === 'centre' || b.k === 'phare' || b.l >= 3 || !(D.o || D.gen || D.serve || D.heal || D.stock || D.craft)) return null;
    const f = 1 + .3 * (D.era - 1), r = x => Math.round(x * f);
    return b.l === 1 ? { l: 2, era: 3, cost: { planches: r(22), acier: r(9) }, time: 10 } : { l: 3, era: 4, cost: { acier: r(22), engrenages: r(9) }, time: 15 };
  }
  upgrade(b) { const u = this.upCost(b); if (!u || b.up || !b.done || u.era > this.st.era || !this.pay(u.cost)) return false; b.up = u.k ? { k: u.k } : { l: u.l }; b.up.t = 0; b.up.d = u.time; this.emit('up', b); return true; }
  demolish(b) { if (b.k === 'centre') return; const c = BLD[b.k].cost; for (const k in c) this.add(k, Math.floor(c[k] * .5)); this.remove(b); }
  remove(b) { this.st.blds.splice(this.st.blds.indexOf(b), 1); delete this.byId[b.id]; this.st.tiles[b.ti].b = 0; this.assign(); this.emit('gone', b); this.emit('map'); }
  wreck() { const c = this.st.blds.filter(b => b.done && !['centre', 'phare', 'reacteur', 'extracteur', 'optique', 'automaterie'].includes(b.k)); if (c.length < 4) return null; const b = c[Math.floor(this.rnd() * c.length)]; const n = BLD[b.k].n; this.remove(b); return n.toLowerCase(); }
  clear(ti) { const t = this.st.tiles[ti]; if (t.t !== 'foret' || t.b) return; t.t = 'prairie'; t.p = 0; this.add('bois', 25); this.emit('map'); }
  plant(ti) { const t = this.st.tiles[ti]; if (t.t !== 'prairie' || t.b || !this.st.techs.sylvi || !this.pay({ bois: 15, vivres: 10 })) return; t.t = 'foret'; this.emit('map'); }
  eraNext() { return ERES[this.st.era + 1]; }
  canEra() { const e = this.eraNext(); return e && this.pop() >= e.pop && this.can(e.cost); }
  advance() { const e = this.eraNext(); if (!this.canEra()) return false; this.pay(e.cost); this.st.era++; this.mood('Une nouvelle ère', 8, 120); this.log(`La colonie devient : ${e.n}.`, 'era'); this.emit('era', this.st.era); this.emit('map'); return true; }
  deliver() { // Grand Phare : dépose ce qui est disponible
    const s = PHARE[this.st.phare]; if (!s) return 0; let moved = 0;
    for (const k in s.cost) { const n = Math.min(Math.floor(this.st.res[k]), s.cost[k] - (this.st.don[k] || 0)); if (n > 0) { this.st.res[k] -= n; this.st.don[k] = (this.st.don[k] || 0) + n; moved += n; } }
    if (Object.keys(s.cost).every(k => (this.st.don[k] || 0) >= s.cost[k])) {
      this.st.phare++; this.st.don = {}; this.emit('phare', this.st.phare); this.toast(`Grand Phare : ${s.n.toLowerCase()}, terminé.`, 'era');
      if (this.st.phare >= PHARE.length && !this.st.won) { this.st.won = 1; this.st.nextEv = Math.max(this.st.nextEv, 60); const hid = this.st.tiles.map((t, i) => i).filter(i => !this.st.tiles[i].v); this.st.tiles.forEach(t => { t.v = 1; }); this.emit('reveal', hid); this.emit('map'); this.emit('win'); }
    }
    return moved;
  }

  /* ---- habitants ---- */
  newPerson(tr) {
    const R = () => this.rnd(), tk = Object.keys(TRAITS);
    const p = { id: this.st.uid++, n: PRENOMS[Math.floor(R() * PRENOMS.length)] + ' ' + NOMS[Math.floor(R() * NOMS.length)], tr: tr || (R() < .6 ? tk[Math.floor(R() * tk.length)] : ''), j: 0, y: this.st.year, lk: Math.floor(R() * 1e6) };
    this.st.ppl.push(p); this.st.stats.popMax = Math.max(this.st.stats.popMax, this.pop()); return p;
  }
  join(n, tr) { for (let i = 0; i < n; i++) this.newPerson(tr); this.assign(); this.emit('join', n); }
  lose(n, why) { for (let i = 0; i < n && this.pop(); i++) { const p = this.st.ppl.splice(Math.floor(this.rnd() * this.pop()), 1)[0]; this.st.stats.morts++; this.log(`${p.n} nous a quittés (${why}).`, 'bad'); } this.assign(); this.emit('lose', n); if (!this.pop() && !this.st.over) { this.st.over = 1; this.emit('over'); } }
  assign() {
    const L = this.st.blds.filter(b => b.done && BLD[b.k].w).sort((a, b) => b.pri - a.pri || a.id - b.id); // z : bâtiment plein ou hors saison, son équipe est libérée
    let free = this.pop(); const target = {};
    for (const b of L) { const n = b.on && !b.z ? Math.min(b.want, this.wmax(b), free) : 0; target[b.id] = n; free -= n; b.n = 0; }
    const idle = [];
    for (const p of this.st.ppl) { const b = this.byId[p.j]; if (b && target[b.id] > b.n) b.n++; else { p.j = 0; idle.push(p); } }
    for (const b of L) while (b.n < target[b.id]) { const c = BLD[b.k].cat; let i = idle.findIndex(p => TRAITS[p.tr]?.cat === c); if (i < 0) i = idle.findIndex(p => !TRAITS[p.tr]?.cat); if (i < 0) i = 0; idle.splice(i, 1)[0].j = b.id; b.n++; }
    let au = Math.floor(this.st.res.automates);
    for (const b of L) { const n = b.on && !b.z ? Math.min(au, Math.min(b.want, this.wmax(b)) - b.n) : 0; b.a = n; au -= n; }
    this.idle = idle.length; this.autoIdle = au; this.dirtyM = 1;
  }
  strength(b) { if (!this.tw || this.dirtyM) { this.tw = {}; for (const p of this.st.ppl) if (p.j) this.tw[p.j] = (this.tw[p.j] || 0) + (TRAITS[p.tr]?.cat === BLD[this.byId[p.j].k].cat ? 1.2 : 1); this.dirtyM = 0; } return (this.tw[b.id] || 0) + b.a * this.fx('auto'); }
  setWant(b, n) { b.want = clamp(n, 0, this.wmax(b)); this.assign(); }

  /* ---- bonheur ---- */
  mood(l, n, t) { this.st.moods.push({ l, n, t }); }
  boost(l, m, t) { this.st.boosts.push({ l, k: 'all', m, t }); }
  boostOf(k, l, m, t) { this.st.boosts.push({ l, k, m, t }); }
  care() { let c = 0; for (const b of this.st.blds) if (BLD[b.k].heal && b.done && b.n + b.a) c += BLD[b.k].heal * LVL[b.l]; return clamp(c / Math.max(1, this.pop()), 0, 1); }
  calcJoy() {
    const st = this.st, P = [], pop = Math.max(1, this.pop()), put = (l, n) => { n = Math.round(n); if (n) P.push([l, n]); };
    const hab = this.hab(); let q = 0, places = 0, pol = 0, nh = 0, gard = 0;
    for (const b of st.blds) { const D = BLD[b.k]; if (!b.done && !b.up) continue;
      if (D.hab) { q += D.q * D.hab; places += D.hab; if (b.k !== 'centre') { nh++; let x = 0; for (const o of st.blds) if (o.done && BLD[o.k].pol) { const d = hdist(st.tiles[o.ti], st.tiles[b.ti]); if (d <= 2) x += BLD[o.k].pol / d; } pol += Math.min(16, x * 3); } }
      if (D.joy && (!D.w || b.n + b.a)) gard += D.joy * (b.k === 'jardin' && this.nb[b.ti].some(i => { const o = this.byId[st.tiles[i].b]; return o && BLD[o.k].hab; }) ? 2 : 1);
    }
    let tav = 0; for (const b of st.blds) if (BLD[b.k].serve && b.done && b.s === 'ok') tav += BLD[b.k].serve * LVL[b.l];
    put('Qualité des logements', q / Math.max(1, places));
    if (pop > hab) put('Habitants sans toit', -26 * (pop - hab) / pop - 2);
    put('Jardins et monuments', Math.min(14, gard * 14 / Math.max(14, pop * .4)));
    put('Tavernes', 11 * Math.min(1, tav / pop));
    put('Soins', 6 * this.care());
    if (st.res.pain > 1) put('Du pain frais', 7); else if (st.era >= 3) put('Toujours les mêmes repas', -4);
    if (st.res.vetements > 0) put('Bien habillés', 5); else if (st.season === 3) put('Rien de chaud à se mettre', -7);
    if (nh) put('Fumées près des maisons', -pol / nh);
    if (st.era >= 2) put('Attentes d’une cité qui grandit', -7 * (st.era - 1));
    if (st.hunger > 1) put('La faim', -28); if (st.cold > 1) put('Le froid', -20);
    let j = 0; for (const p of st.ppl) { j += TRAITS[p.tr]?.joy || 0; if (p.tr === 'frileux' && st.season === 3) j -= .4; } put('Caractères', clamp(j, -6, 6));
    for (const k in st.objets) if (OBJETS[k].joy) put(OBJETS[k].n, OBJETS[k].joy);
    for (const m of st.moods) put(m.l, m.n);
    this.joyParts = P; this.joyT = clamp(52 + P.reduce((a, p) => a + p[1], 0), 0, 100);
  }
  joyMult() { return .7 + .45 * clamp(this.st.happy / 75, 0, 1.2); }

  /* ---- rendement d'un bâtiment ---- */
  eff(b) {
    const D = BLD[b.k], P = [], st = this.st; let m = 1; const mul = (l, x) => { if (Math.abs(x - 1) > .004) { m *= x; P.push([l, x]); } };
    if (D.s) mul(SAISONS[st.season], D.s[st.season]);
    if (D.near || D.bonus) mul('Voisinage', this.bonus(b.k, b.ti).m);
    mul(`Niveau ${b.l}`, LVL[b.l]);
    mul('Recherches et objets', this.fx(b.k) * this.fx('all'));
    if (D.w) { mul('Moral', this.joyMult()); if (st.res.outils > 0 && st.era >= 3) mul('Outils', 1.2); }
    for (const x of st.boosts) if (x.k === 'all' && D.w || x.k === b.k) mul(x.l, x.m);
    if (D.pw && this.pr < 1) mul('Énergie insuffisante', this.pr);
    return { m, P };
  }

  /* ---- exploration ---- */
  frontier(ti) { return !this.st.tiles[ti].v && this.nb[ti].some(i => this.st.tiles[i].v); }
  explMax() { let n = 1; for (const b of this.st.blds) if (b.k === 'aeroport' && b.done && b.n + b.a) n++; return n; }
  explCost() { return Math.round((10 + 3 * this.st.stats.explo) * this.fx('exploCost') * (this.active('guet') ? .7 : 1)); }
  explTime(ti) { return (13 + hdist(this.st.tiles[ti], { q: 0, r: 0 }) * 2) * this.fx('exploTime'); }
  explore(ti) {
    const c = this.explCost();
    if (!this.frontier(ti) || this.st.expl.some(e => e.ti === ti)) return 'Trop loin : choisissez une case voisine de vos terres.';
    if (this.st.expl.length >= this.explMax()) return 'Le ballon est déjà parti. Attendez son retour.';
    if (this.food() < c) return `Il faut ${c} vivres pour partir.`;
    let left = c; const v = Math.min(this.st.res.vivres, left); this.st.res.vivres -= v; left -= v; this.st.res.pain -= left / 2;
    this.st.expl.push({ ti, t: 0, d: this.explTime(ti) }); this.st.stats.explo++; this.emit('expl', ti); return null;
  }
  reveal(ti) {
    const out = [], msgs = [];
    for (const i of [ti, ...this.nb[ti]]) { const t = this.st.tiles[i]; if (t.v) continue; t.v = 1; out.push(i); if (t.p) msgs.push(t.p); }
    this.emit('reveal', out); this.emit('map');
    for (const p of msgs) this.toast(POIS[p].fx(this), 'good');
    for (const [k, l] of [['fer', 'un filon de fer'], ['charbon', 'une veine de charbon'], ['sable', 'une dune'], ['ether', 'un champ d’éther']]) if (out.some(i => this.st.tiles[i].t === k)) this.toast(`Le ballon signale ${l}.`, 'good');
    return out.length;
  }
  revealRandom(n) { let c = 0; for (let j = 0; j < n; j++) { const f = this.st.tiles.map((_, i) => i).filter(i => this.frontier(i)); if (f.length) { this.reveal(f[Math.floor(this.rnd() * f.length)]); c++; } } return c; }

  /* ---- recherche, atelier, troc ---- */
  startTech(k) { const t = TECHS[k]; if (this.st.techs[k] || t.era > this.st.era || !this.pay({ savoir: t.cost })) return false; this.st.techs[k] = 1; this.refx(); this.toast(`Recherche terminée : ${t.n.toLowerCase()}.`, 'good'); this.emit('tech', k); return true; }
  startCraft(k) { const o = OBJETS[k]; if (this.st.objets[k] || this.st.craft || o.era > this.st.era || !this.count('atelier') || !this.pay(o.cost)) return false; this.st.craft = { k, t: 0, d: o.time }; return true; }
  tradeRate() { return .6 + (this.fxc.trade || 0) + (this.active('aeroport') ? .1 : 0); }
  trade(a, b, n) { if (!this.active('marche') || a === b || this.st.res[a] < n) return 0; const g = n * RES[a].val / RES[b].val * this.tradeRate(), room = this.cap(b) - this.st.res[b]; if (room < 1) return 0; const got = Math.min(g, room); this.st.res[a] -= n * got / g; this.add(b, got); return got; }

  /* ---- boucle ---- */
  tick(dt) {
    const st = this.st; if (st.over || st.ev) return;
    while (dt > 0 && !st.ev && !st.over) { const d = Math.min(dt, .25); this.step(d); dt -= d; }
  }
  step(dt) {
    const st = this.st, res = st.res, before = { ...res }; st.time += dt; st.seasonT += dt;
    if (st.seasonT >= DUREE_SAISON) { st.seasonT -= DUREE_SAISON; st.season = (st.season + 1) % 4; if (st.season === 0) { st.year++; st.stats.hivers++; } this.log(`${SAISONS[st.season]} de l’an ${st.year}.`, 'season'); this.emit('season', st.season); }

    // énergie
    let gen = 0, need = Math.min(Math.floor(res.automates), Math.floor(res.automates) - (this.autoIdle || 0)) * .4;
    for (const b of st.blds) { const D = BLD[b.k]; if (!b.done) continue; if (D.gen) { b.m = this.eff(b).m; const w = D.w ? this.strength(b) / D.w : 1; if (b.on && (!D.w || b.s === 'ok')) gen += D.gen * b.m * w * this.boostM('power'); } if (D.pw && b.on && (!D.w || b.n + b.a)) need += D.pw * (1 + .4 * (b.l - 1)); }
    st.gen = gen; st.need = need; this.pr = need > gen ? gen / need : 1;

    // chantiers
    const sp = this.fx('build') * (1 + Math.min(1.2, (this.idle || 0) * .15));
    for (const b of st.blds) {
      if (!b.done) { b.p += dt * sp / BLD[b.k].time; if (b.p >= 1) { b.p = 1; b.done = 1; st.stats.bat++; this.assign(); this.emit('built', b); this.emit('map'); } }
      else if (b.up) { b.up.t += dt * sp; if (b.up.t >= b.up.d) { if (b.up.k) b.k = b.up.k; else { b.l = b.up.l; b.want++; } b.up = 0; this.assign(); this.emit('built', b); this.emit('map'); } }
    }

    // production
    for (const b of st.blds) {
      const D = BLD[b.k]; if (!b.done || !(D.o || D.i || D.w || D.gen)) continue;
      const w = D.w ? this.strength(b) : 1;
      if (!b.on) { b.s = 'off'; continue; } if (b.z) { b.s = b.z; continue; } if (D.w && !w) { b.s = 'noworker'; continue; }
      if (D.pw && this.pr <= .02) { b.s = 'nopower'; continue; }
      const m = b.m = this.eff(b).m; if (m <= .001) { b.s = 'season'; continue; }
      if (D.craft) { b.s = st.craft ? 'ok' : 'wait'; continue; }
      if (!D.o && !D.i) { b.s = 'ok'; continue; }
      const inM = D.gen || D.serve ? (D.serve ? 1 / D.w : LVL[b.l] / D.w) : Math.max(m, .01); // tavernes et centrales : conso fixe
      let f = w * dt / 60; if (D.serve) f = dt / 60 * LVL[b.l];
      let lim = 1; for (const k in D.i || {}) { const q = D.i[k] * f * (D.gen ? inM * 1 : D.serve ? 1 : inM); if (q > 0) lim = Math.min(lim, res[k] / q); }
      if (lim <= .02) { b.s = 'noinput'; continue; }
      if (D.o) { let full = true; for (const k in D.o) if (res[k] < this.cap(k) - .01) full = false; if (full) { b.s = 'full'; continue; } }
      for (const k in D.i || {}) res[k] = Math.max(0, res[k] - D.i[k] * f * (D.gen ? inM : D.serve ? 1 : inM) * lim);
      let main = 0; for (const k in D.o || {}) { const q = D.o[k] * f * m * lim; const a0 = Math.floor(res.automates); this.add(k, q); if (!main) { main = 1; b.acc += q; b.at += dt; if (b.at > 5 && b.acc >= .5) { this.emit('prod', b, k, b.acc); b.acc = 0; b.at = 0; } } if (k === 'automates' && Math.floor(res.automates) > a0) { this.assign(); this.toast('Un nouvel automate prend son service.', 'good'); this.emit('auto'); } }
      b.s = 'ok';
    }
    if (st.craft) { let w = 0; for (const b of st.blds) if (b.k === 'atelier' && b.done && b.on) w += this.strength(b) * LVL[b.l]; st.craft.t += dt * w / 2 * this.joyMult(); if (st.craft.t >= st.craft.d) { const k = st.craft.k; st.craft = null; st.objets[k] = 1; st.stats.objets++; this.refx(); this.toast(`Objet fabriqué : ${OBJETS[k].n.toLowerCase()}.`, 'good'); this.emit('objet', k); } }

    // repas
    let mouths = this.pop(); for (const p of st.ppl) if (p.tr === 'gourmand') mouths += .6;
    let eat = mouths * FOOD_PM * dt / 60; const half = Math.min(res.pain * 2, eat * .6); res.pain -= half / 2; eat -= half; const v = Math.min(res.vivres, eat); res.vivres -= v; eat -= v; if (eat > 0) { const p2 = Math.min(res.pain * 2, eat); res.pain -= p2 / 2; eat -= p2; }
    if (eat > 1e-6) st.hunger += dt; else st.hunger = Math.max(0, st.hunger - dt * 2);
    if (st.hunger > 18) { st.hunger = 7; this.lose(1, 'la faim'); this.emit('toast', 'La faim emporte un habitant. Il faut des vivres.', 'bad'); }

    // hiver
    if (st.season === 3) {
      let c = this.pop(); if (this.pr > .5) for (const b of st.blds) if (b.k === 'residence' && b.done) c -= 14; c = Math.max(0, c);
      let h = c * HEAT_PM * this.fx('heat') * dt / 60; const w1 = Math.min(res.bois, h); res.bois -= w1; h -= w1; if (h > 0) { const c1 = Math.min(res.charbon, h / 2); res.charbon -= c1; h -= c1 * 2; }
      if (h > 1e-6) st.cold += dt; else st.cold = Math.max(0, st.cold - dt * 2);
      if (st.cold > 20) { st.cold = 8; this.lose(1, 'le froid'); this.emit('toast', 'Le froid emporte un habitant. Il faut du bois.', 'bad'); }
    } else st.cold = Math.max(0, st.cold - dt * 3);
    if (st.era >= 2) res.vetements = Math.max(0, res.vetements - this.pop() * (st.season === 3 ? .14 : .05) * dt / 60);
    if (st.era >= 3) res.outils = Math.max(0, res.outils - (this.pop() - (this.idle || 0)) * .045 * dt / 60);

    // expéditions
    for (const e of [...st.expl]) { e.t += dt; if (e.t >= e.d) { st.expl.splice(st.expl.indexOf(e), 1); this.reveal(e.ti); } }

    for (const k of RK) this.flow[k] += ((res[k] - before[k]) * 60 / dt - this.flow[k]) * Math.min(1, dt / 5);

    this.slow += dt; if (this.slow >= 1) { const d = this.slow; this.slow = 0; this.second(d); }
  }
  second(d) {
    const st = this.st;
    for (const L of ['moods', 'boosts']) { for (const m of st[L]) m.t -= d; st[L] = st[L].filter(m => m.t > 0); }
    let ch = 0;
    for (const b of st.blds) { const D = BLD[b.k]; if (!D.o || !D.w) continue; const k0 = Object.keys(D.o), lv = b.z ? .9 : .998; const z = D.s && !D.s[st.season] ? 'season' : k0.every(k => st.res[k] >= this.cap(k) * lv) ? 'full' : 0; if (z !== (b.z || 0)) { b.z = z; ch = 1; } }
    if (ch) this.assign();
    this.calcJoy(); st.happy += clamp(this.joyT - st.happy, -1, 1) * d * .7;

    // croissance ou départs
    const room = this.hab() - this.pop();
    if (room > 0 && this.food() > this.pop() * 1.2 + 6 && st.happy > 30) {
      st.grow += (1.5 + .038 * this.pop()) * clamp((st.happy - 28) / 30, 0, 1.7) * this.fx('growth') * (st.season === 0 ? 1.25 : 1) * d / 60;
      if (st.grow >= 1) { st.grow -= 1; const p = this.newPerson(); st.stats.nes++; this.assign(); this.emit('join', 1, p); }
    }
    if (st.happy < 22 && this.pop() > 3) { st.leave = (st.leave || 0) + d; if (st.leave > 16) { st.leave = 0; this.lose(1, 'parti chercher mieux ailleurs'); this.emit('toast', 'Un habitant malheureux est parti.', 'bad'); } } else st.leave = 0;

    // objectifs (trois à la fois)
    if (!this.quests) this.refreshQuests();
    for (const i of [...this.quests]) { const [a, b] = QUETES[i].p(this); if (a >= b) { st.q.push(i); for (const k in QUETES[i].r) this.add(k, QUETES[i].r[k]); this.log(`Objectif atteint : ${QUETES[i].t.toLowerCase()}.`, 'good'); this.refreshQuests(); this.emit('quest', i); } }

    // événements
    st.nextEv -= d; if (st.nextEv <= 0) { st.nextEv = 85 + this.rnd() * 55; this.pickEvent(); }
  }
  refreshQuests() { this.quests = QUETES.map((_, i) => i).filter(i => !this.st.q.includes(i)).slice(0, 3); }
  seeking() { const s = new Set(); for (const i of this.quests || []) for (const k of QUETES[i].seek || []) if (!this.st.tiles.some(t => t.v && t.t === k)) s.add(k); if (this.fxc.carte) for (const k of ['fer', 'charbon', 'sable', 'ether', 'rocher']) s.add(k); return s; }
  pickEvent(force) {
    const st = this.st; let L = EVENTS.filter(e => (!e.era || st.era >= e.era) && (e.season === undefined || e.season === st.season) && (!e.minPop || this.pop() >= e.minPop) && (!e.maxJoy || st.happy <= e.maxJoy) && (!e.has || this.count(e.has)) && (!e.need || st.res[e.need] >= 1) && (!e.minTiles || st.tiles.filter(t => t.v).length >= e.minTiles) && !st.lastEv.includes(e.id));
    if (force) L = EVENTS.filter(e => e.id === force); if (!L.length) return;
    let x = this.rnd() * L.reduce((a, e) => a + (e.season !== undefined ? e.w * 1.6 : e.w), 0), e = L[0]; for (const c of L) { x -= c.season !== undefined ? c.w * 1.6 : c.w; if (x <= 0) { e = c; break; } }
    st.lastEv.push(e.id); if (st.lastEv.length > 6) st.lastEv.shift(); st.ev = e.id; this.emit('event', e);
  }
  choose(i) { const e = EVENTS.find(e => e.id === this.st.ev), c = e.c[i]; if (c.cost && !this.pay(c.cost)) return null; this.st.ev = null; const x = ty(c.fx(this)); this.log(`${e.t} : ${x}`, 'event'); return x; }
}

if (typeof module !== 'undefined') Object.assign(module.exports, { Sim, hdist, hx, hz, genMonde });
