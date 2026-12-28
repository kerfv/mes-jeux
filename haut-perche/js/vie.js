// ===== La vie : effets des actions, relations, autonomie, travail, école, enfants, fêtes, animaux, trésors =====
const val = (s, k, b, m) => Math.round((b + lvl(s, k) * m) * rnd(.8, 1.25) * (s.emo == 'inspire' ? 1.3 : 1) * (rwd(s, 'negoce') ? 1.25 : 1) * (has(s, 'perfectionniste') ? 1.4 : 1));
const stock = (k, n = 1) => { S.stock[k] = (S.stock[k] || 0) + n; }, keepObj = (t, c = Math.random() * 6 | 0) => S.inv.push({ t, c });
const STOCK = { tomate: ['Tomates', 'plant'], carotte: ['Carottes', 'carrot'], fraise: ['Fraises', 'heart'], piment: ['Piments', 'pepper'], poisson: ['Poissons', 'fish'], miel: ['Miel', 'drop-half-bottom'], bouquet: ['Bouquets', 'flower-tulip'], citrouille: ['Citrouilles', 'plant'], ananas: ['Ananas', 'plant'] };
const SELL = { miel: 38, bouquet: 45, poisson: 12, tomate: 9, carotte: 7, fraise: 11, piment: 16, citrouille: 20, ananas: 28 };
function cashArt(s, v, m) { stat(s, 'artcash', v); gain(v, m); }
const FX = {
  cook(s, o, q) {
    const l = lvl(s, 'cuisine'), r = RECIPES[q.v] || RECIPES.pates; if (o && !isNpc(s) && !S.isle && !rwd(s, 'toque') && Math.random() < (.09 - l * .025) * (has(s, 'gaffeur') ? 2 : 1)) { o.fire = now(); viewObj(o); toast('La cuisine prend feu !', 'bad', 'fire'); sfx('alarm'); return; }
    if (o && !S.isle) o.wear = (o.wear || 0) + .5; stat(s, 'cook'); if (r.l >= 5) stat(s, 'gourmet'); const good = r.m || (l > r.l + 1 ? ['Délicieux', 9] : null), meal = { a: 'eat', val: r.h, good }; rt(s).q.unshift(meal); if (isNpc(s)) return; let n = 0;
    for (const x of S.sims) if (x != s && !x.away && x.needs.hunger < 72 && !(rt(x).cur && ['sleep', 'faint'].includes(rt(x).cur.a))) { rt(x).q.push({ ...meal, auto: 1 }); n++; } toast(`${r.n} : ${n ? 'à table, tout le monde !' : 'bon appétit.'}`, 'good', 'cooking-pot');
  },
  style(s) { if (!isNpc(s)) ui.edit(s.id); }, jobs(s) { ui.jobs(s.id); },
  freelance(s) { const v = val(s, 'tech', 90, 58); gain(v, `Mission livrée : ${eur(v)} plumes.`); },
  write(s, o, q) { const g = GENRES[q.v] || GENRES.roman, v = Math.round(val(s, 'ecriture', 80, 62) * g[2]); cashArt(s, v, `« ${pick(TITRES[q.v] || TITRES.roman)} » rapporte ${eur(v)} plumes.`); if (Math.random() < .07) { log(`Un livre de ${s.name} devient un succès.`); gain(v * 2, 'Réimpression ! Les ventes doublent.'); } },
  homework(s) { s.hw = S.day; s.grade = clamp((s.grade ?? 65) + 12, 0, 100); moodlet(s, 'Devoirs finis', 6, 300, 'fier'); },
  paint(s, o, q) { const g = STYLES[q.v] || STYLES.paysage, v = Math.round(val(s, 'art', 60, 48) * g[2]); cashArt(s, v, `Toile de ${s.name} vendue ${eur(v)} plumes.`); if (Math.random() < .06) gain(v * 3, 'Un collectionneur en offre trois fois plus !'); else if (Math.random() < .2) { keepObj(pick(['frame1', 'frame2'])); toast('Une deuxième toile rejoint votre réserve.', 'good', 'package'); } },
  pottery(s) { if (Math.random() < .3) { keepObj('vase'); toast('Un beau vase rejoint votre réserve.', 'good', 'jar'); } else { const v = val(s, 'art', 45, 40); cashArt(s, v, `Poterie vendue ${eur(v)} plumes.`); } },
  sew(s) { const v = val(s, 'brico', 45, 40); gain(v, `${pick(['Un gilet', 'Une cape', 'Un pyjama', 'Une nappe à pois'])} cousu main : ${eur(v)} plumes.`); if (Math.random() < .2) { keepObj(pick(['bunting', 'tapestry'])); toast('Les chutes de tissu font une jolie déco.', 'good', 'needle'); } },
  photo(s) { flash(); sfx('shutter'); const v = val(s, 'photo', 40, 45); cashArt(s, v, Math.random() < .12 ? `En couverture d’un magazine : ${eur(v)} plumes !` : `Cliché vendu ${eur(v)} plumes.`); if (Math.random() < .12) { keepObj('photos'); toast('Des tirages rejoignent la réserve.', 'good', 'image'); } },
  concert(s) { const v = val(s, 'musique', 60, 50); cashArt(s, v, `Le public envoie ${eur(v)} plumes.`); },
  dj(s) { const g = present().filter(p => p != s); g.forEach(p => { p.needs.fun = Math.min(100, p.needs.fun + 12); }); if (g.length > 2 && !isNpc(s)) gain(20 * g.length + lvl(s, 'musique') * 10, 'La piste en redemande.'); },
  science(s) { if (Math.random() < .75) { const v = val(s, 'logique', 60, 45); gain(v, `Découverte brevetée : ${eur(v)} plumes.`); } else { moodlet(s, 'Explosion au labo', -6, 200, 'gene'); s.needs.hygiene = Math.max(0, s.needs.hygiene - 40); burst(s.x, 1.4, s.z, 16, ['#8d8998', '#c9ced6', '#33304a']); toast('Boum. Beaucoup de fumée, aucun brevet.', 'bad', 'flask'); } },
  craft(s, o, q) { const c = CRAFTS[q.v] || CRAFTS.vendre; if (c[3]) { keepObj(c[3]); toast(`${c[0]} : c’est dans la réserve, à poser où vous voulez.`, 'good', c[1]); sfx('level'); } else { const v = val(s, 'brico', 50, 44); gain(v, `Fait main et vendu ${eur(v)} plumes.`); } },
  robot(s) { if (Math.random() < .45) { S.objs.forEach(o => { o.wear = 0; }); toast('Le robot nettoie toute la maison, puis s’envole.', 'good', 'robot'); S.sims.forEach(x => moodlet(x, 'Maison impeccable', 7, 480)); } else { const v = val(s, 'tech', 130, 55); gain(v, `Robot vendu ${eur(v)} plumes.`); } },
  sport(s) { stat(s, 'sport'); if (has(s, 'sportif')) s.needs.energy = Math.min(100, s.needs.energy + 6); }, swim(s) { if (s.st.swim === 1) moodlet(s, 'Premier plongeon', 6, 200); },
  plant(s, o, q) { if (o) { o.p = PLANTS[q.v] ? q.v : 'tomate'; o.grow = 5; o.wet = 0; viewObj(o); } }, water(s, o) { if (o) { o.wet = 1; o.grow = Math.min(100, o.grow + 6); viewObj(o); } },
  harvest(s, o) { if (!o) return; const p = PLANTS[o.p] || PLANTS.tomate, v = Math.round(p.val * (1 + lvl(s, 'jardin') * .07) * rnd(.85, 1.2) * (has(s, 'vert') ? 1.5 : 1) * (S.fete == 2 ? 2 : 1)); o.grow = 0; viewObj(o); if (STOCK[o.p]) stock(o.p, 2); gain(v, `${p.n} : ${v} plumes${STOCK[o.p] ? ', et deux paniers pour la cuisine' : ''}.`); },
  bouquet(s) { stock('bouquet'); const v = val(s, 'jardin', 25, 20); gain(v, `Un bouquet vendu ${eur(v)} plumes, un autre gardé pour offrir.`); },
  honey(s, o) { if (o) o.next = now() + 1440; stock('miel', 2); if (!has(s, 'vert') && !has(s, 'animaux') && Math.random() < .25) { moodlet(s, 'Piqûre d’abeille', -6, 200, 'tendu'); toast('Aïe. Mais deux pots de miel.', 'bad', 'drop-half-bottom'); } else toast('Deux pots de miel au garde-manger.', 'good', 'drop-half-bottom'); },
  fish(s) {
    const l = lvl(s, 'peche'), m = has(s, 'marin') ? 1 : 0; if (Math.random() > .62 + l * .04 + m * .12) return toast(pick(['Une vieille botte. Encore.', 'Ça mordait, et puis non.', 'Juste un bout de nuage.']), '', 'fish');
    const i = Math.min(9, Math.floor(Math.pow(Math.random(), Math.max(.7, 2 - l * .1 - m * .35)) * (4.5 + l * .6))); stat(s, 'fish'); stock('poisson'); collect(s, 'poisson' + i);
  },
  wish(s) { const r = Math.random(); r < .25 ? gain(rnd(100, 500) | 0, 'Le vœu est exaucé !') : r < .6 ? (moodlet(s, 'Bonne étoile', 12, 400, 'inspire'), toast('Un sentiment de chance.', 'good', 'shooting-star')) : toast('Glouglou. C’est tout.'); },
  fireworks(s, o) { fireworks(o ? center(o) : [s.x, s.z]); present().forEach(p => { p.needs.fun = Math.min(100, p.needs.fun + 18); if (p != s) moodlet(p, 'Oh ! La belle bleue', 8, 300, 'drole'); }); },
  bubbles(s, o) { const c = o ? center(o) : [s.x, s.z]; burst(c[0], 1, c[1], 26, ['#ffffff', '#c9f0f8', '#ffd9ea'], 1); present().forEach(p => { p.needs.fun = Math.min(100, p.needs.fun + 8); }); },
  pinata(s, o) { const c = o ? center(o) : [s.x, s.z]; burst(c[0], 1.5, c[1], 40); sfx('level'); gain(rnd(30, 120) | 0, 'Une pluie de bonbons et quelques plumes.'); present().forEach(p => { p.needs.fun = Math.min(100, p.needs.fun + 12); }); },
  candles(s, o) { const c = o ? center(o) : [s.x, s.z]; burst(c[0], 1.4, c[1], 24); const n = AGE_NEXT[s.age]; if (isNpc(s) || !n) return moodlet(s, 'Joyeux anniversaire', 12, 600, 'drole'); modal('Bougies soufflées', 'cake', `Faut-il fêter l’anniversaire de ${first(s)} pour de bon ? Prochain âge : ${AGES[n].n.toLowerCase()}.`, [['Oui, grandir', () => birthday(s)], ['Non, juste le gâteau', () => moodlet(s, 'Joyeux non-anniversaire', 12, 600, 'drole')]]); },
  baby(s, o, q) { if (!o || !o.baby) return; o.baby.w = clamp(o.baby.w + ACTS[q.a].bb * (has(s, 'familial') ? 1.5 : 1), 0, 100); stat(s, 'fam'); bubble(s, 'baby', 2); hearts(s, 'heart', 4); },
  babygrow(s, o) { if (o && o.baby) growBaby(o); },
  repair(s, o) { if (o) { o.broken = 0; o.wear = 0; viewObj(o); toast(`${OBJ[o.t].n} : comme neuf.`, 'good', 'wrench'); } }, clean(s, o) { if (o) o.wear = 0; if (has(s, 'soigne')) moodlet(s, 'Ça brille', 8, 240); },
  douse(s, o) { if (o) { o.fire = 0; viewObj(o); toast('Feu éteint. Ouf.', 'good', 'fire-extinguisher'); moodlet(s, 'Sang-froid', 10, 300, 'energie'); } },
  souvenir(s) { const t = pick(['gnome', 'flamingo', 'vase', 'worldglobe', 'lavalamp', 'poster', 'bunting', 'teddy', 'books', 'sunmirror']); keepObj(t); toast(`${OBJ[t].n} : à retrouver dans la réserve, à la maison.`, 'good', 'gift'); moodlet(s, 'Souvenir de voyage', 6, 300); },
  broc(s) { if (Math.random() < .2) return gain(rnd(80, 420) | 0, 'Un billet oublié dans un tiroir !'); const t = pick(Object.keys(OBJ).filter(k => OBJ[k].p > 40 && OBJ[k].p < 900 && OBJ[k].cat != 'ile' && OBJ[k].w * OBJ[k].d < 5)); keepObj(t); toast(`Trouvaille : ${OBJ[t].n.toLowerCase()}, d’une valeur de ${eur(OBJ[t].p)} plumes.`, 'good', 'treasure-chest'); },
  selldup() { const [n, v] = dupes(); if (!n) return toast('Aucun double à vendre pour l’instant.'); for (const k in S.col) if (S.col[k] > 1) S.col[k] = 1; gain(v, `${n} double${n > 1 ? 's' : ''} : ${eur(v)} plumes.`); }
};
const dupes = () => Object.entries(S.col).reduce((a, [k, n]) => n > 1 && collName(k) ? [a[0] + n - 1, a[1] + (n - 1) * collName(k)[2]] : a, [0, 0]);

// ----- Trésors -----
const FINDS = { prairie: ['plume', 'papillon'], tropical: ['coquillage', 'plume'], desert: ['cristal', 'plume'], nordique: ['cristal', 'plume'], foret: ['champignon', 'plume'], lune: ['cristal'], bonbon: ['papillon', 'plume'] };
function spawnFinds(n) {
  const k = S.isle ? ISLES[S.isle].finds : FINDS[S.biome] || FINDS.prairie, max = S.isle ? 14 : 8; if (S.sims.some(s => rwd(s, 'chance') || has(s, 'chanceux'))) n *= 2;
  for (let i = 0; i < n * 14 && n > 0 && S.finds.length < max; i++) { const x = Math.random() * W | 0, z = Math.random() * BUILD_D | 0, t = idx(x, z), L = blocked, O = indoor; if (L[t] || O[t] || S.finds.some(f => Math.abs(f.x - x) + Math.abs(f.z - z) < 3)) continue; S.finds.push({ id: pick(k) + Math.floor(Math.pow(Math.random(), 1.9) * 6), x: x + .5, z: z + .5 }); n--; } viewFinds();
}
function collect(s, id) { const c = collName(id); if (!c) return; const n = !S.col[id]; S.col[id] = (S.col[id] || 0) + 1; toast(`${n ? 'Nouveau dans la collection : ' : ''}${c[0]}`, 'good', COLL[id.replace(/\d+$/, '')].ic); if (n) { sfx('wish'); moodlet(s, 'Belle découverte', 7, 240, 'inspire'); s.sat += has(s, 'collec') ? 40 : 10; } else sfx('tap'); const f = COLL[id.replace(/\d+$/, '')], done = f.it.every((_, i) => S.col[id.replace(/\d+$/, '') + i]); if (n && done) { log(`Collection complète : ${f.n.toLowerCase()}.`); modal('Collection complète', f.ic, `Toute la famille « ${f.n.toLowerCase()} » est réunie. Un musée vous remercie.`, [['Recevoir 1 500 plumes', () => gain(1500)]]); } }
function nearFinds(s) { const i = S.finds.findIndex(f => Math.hypot(f.x - s.x, f.z - s.z) < (rwd(s, 'aimant') ? 3 : 1)); if (i < 0) return; const f = S.finds.splice(i, 1)[0]; viewFinds(); burst(f.x, .5, f.z, 10, [collName(f.id)[1], '#ffffff', '#ffe28a']); stat(s, 'find'); collect(s, f.id); }

// ----- Relations -----
const mate = s => [...S.sims, ...S.npcs].find(o => o != s && ['couple', 'marié'].includes((S.rel[rk(s, o)] || {}).st));
function canSoc(a, b, k) {
  const c = SOC[k], r = rel(a, b); if (LOVE.includes(k) && (!isAd(a) || !isAd(b) || r.st == 'famille')) return false; // la romance reste entre adultes, hors famille
  if (c.min && r.f < c.min || c.minr && r.r < c.minr || c.neg && r.f >= 0) return false; if (c.kidt && (!isAd(a) || isAd(b) || isNpc(b))) return false; if (c.askp && (isAd(a) || !isAd(b) || isNpc(a) || isNpc(b))) return false; if (c.fam && r.st != 'famille') return false;
  if (k == 'couple' && (r.st || mate(a) || mate(b))) return false; if (k == 'marry' && r.st != 'couple') return false; if (k == 'breakup' && !['couple', 'marié'].includes(r.st)) return false;
  if (k == 'babyplan' && (!['couple', 'marié'].includes(r.st) || isNpc(a) || isNpc(b) || S.stork || S.isle || S.sims.length >= MAXFAM)) return false; if (k == 'movein' && (!isNpc(b) || !isAd(b) || S.isle || S.sims.length >= MAXFAM)) return false; return true;
}
function endSocial(s, t, k) {
  if (!t) return; if (rt(t).cur && rt(t).cur.with == s.id) rt(t).cur = null; if (!canSoc(s, t, k)) return; const c = SOC[k], r = rel(s, t), a = first(s), b = first(t), love = LOVE.includes(k) && c.r > 0;
  let ch = 1 - (c.risk || 0) - (r.f < 10 && c.risk ? .08 : 0) + lvl(s, 'charisme') * .035 + r.f / 500 + (r.r > 20 && c.r ? .15 : 0) + (rwd(s, 'aura') ? .2 : 0) + (t.mood - 50) / 400; if (c.c == 'drole' && has(s, 'drole')) ch += .3; if (love && (has(s, 'romantique') || has(t, 'romantique'))) ch += .15; if (has(t, 'ronchon')) ch -= .1;
  if (love && [...S.sims, ...S.npcs].some(o => o != s && o != t && ['couple', 'marié'].includes((S.rel[rk(s, o)] || {}).st) && !o.away && (!isNpc(o) || o.here))) ch -= .3;
  const ok = c.mean || !c.risk || Math.random() < ch, gift = ['gift', 'flowers'].includes(k), m = (has(s, 'sociable') ? 1.25 : 1) * (rwd(s, 'aura') ? 1.2 : 1) * (has(s, 'timide') || has(t, 'timide') ? 1.2 : 1) * (has(s, 'bavard') ? 1.2 : 1) * affinity(s, t) * (gift && has(s, 'genereux') ? 1.6 : 1) * (isNpc(s) ? 1 : 1 + .15 * pk('coeur')), free = k == 'flowers' && S.stock.bouquet > 0;
  if (free) S.stock.bouquet--; else if (c.cost && !isNpc(s) && (ok || gift)) S.money -= c.cost;
  if (ok) { r.f = clamp(r.f + (c.f || 0) * (c.f > 0 ? m : 1), -100, 100); if (c.r) r.r = clamp(r.r + c.r, 0, 100); } else { r.f = clamp(r.f - 6, -100, 100); if (c.r) r.r = clamp(r.r - 5, 0, 100); }
  for (const p of [s, t]) { p.needs.social = clamp(p.needs.social + (c.mean ? 5 : 16), 0, 100); p.needs.fun = clamp(p.needs.fun + (ok && !c.mean ? 7 : has(p, 'ronchon') && c.mean ? 18 : -3) + (has(s, 'gaffeur') && c.c == 'drole' ? 6 : 0), 0, 100); if (!ok) moodlet(p, 'Moment gênant', -5, 120, 'gene'); else if (c.emo && !(k == 'boast' && p == t)) moodlet(p, { drole: 'Fou rire', amour: 'Papillons dans le ventre', colere: 'Dispute', fier: 'Un brin de vantardise' }[c.emo], c.emo == 'colere' ? -9 : 9, 240, c.emo); }
  if (ok && ['tease', 'ignore'].includes(k)) moodlet(t, k == 'tease' ? 'Moquerie' : 'Mis de côté', -9, 240, 'triste');
  addXp(s, 'charisme', (c.dur || 10) * .8); bubble(s, ok ? (c.mean ? 'smiley-angry' : love ? 'heart' : 'smiley') : 'smiley-sad', 2.5); bubble(t, ok ? (c.mean ? 'smiley-angry' : love ? 'heart' : 'smiley-wink') : 'smiley-meh', 2.5); floatRel(t, ok ? (c.f || 0) + (c.r || 0) : -6);
  stat(s, 'soc'); if (ok) stat(s, k); if (r.st == 'famille') { stat(s, 'fam'); if (isAd(s) && !isAd(t)) addXp(s, 'famille', (c.dur || 10) * .9); } if (ok && AFTER[k]) AFTER[k](s, t, r, a, b);
}
// conséquences propres à certaines interactions
const AFTER = {
  couple(s, t, r, a, b) { r.st = 'couple'; stat(t, 'couple'); toast(`${a} et ${b} sont en couple.`, 'good', 'heart'); log(`${a} et ${b} forment un couple.`); },
  marry(s, t, r, a, b) { r.st = 'marié'; stat(s, 'married'); stat(t, 'married'); hearts(s); burst(s.x, 1.8, s.z, 50); S.sims.forEach(x => moodlet(x, 'Mariage au foyer', 25, 2880, 'amour')); log(`${a} et ${b} se marient.`); sfx('level'); modal('Vive les mariés', 'diamond', `${a} et ${b} se sont dit oui, au-dessus des nuages.`, [['Lancer les confettis', () => { hearts(t); burst(t.x, 1.8, t.z, 60); }]]); },
  breakup(s, t, r, a, b) { r.st = ''; r.r = 0; moodlet(s, 'Rupture', -14, 1440, 'triste'); moodlet(t, 'Rupture', -20, 2880, 'triste'); log(`${a} et ${b} se séparent.`); },
  babyplan(s, t, r, a, b) { S.stork = { at: now() + 420, par: [s.id, t.id] }; hearts(s); toast(`La cigogne a noté l’adresse. Livraison dans la journée.`, 'good', 'baby'); log(`${a} et ${b} attendent la cigogne.`); },
  movein(s, t, r, a, b) { S.npcs.splice(S.npcs.indexOf(t), 1); t.here = undefined; t.goodbye = false; t.aspi = pick(Object.keys(ASPI)); t.needs = { ...t.needs }; S.sims.push(t); t.wishes = []; fillWishes(t); S.money += 1500; toast(`${b} s’installe avec 1 500 plumes d’économies.`, 'good', 'house-line'); log(`${t.name} rejoint le foyer.`); },
  helphome(s, t) { t.grade = clamp(t.grade + 10, 0, 100); t.hw = S.day; addXp(t, 'logique', 40); moodlet(t, 'Exercices compris', 6, 300, 'fier'); }, bedtime(s, t) { t.needs.energy = Math.min(100, t.needs.energy + 18); moodlet(t, 'Belle histoire', 10, 600, 'detente'); }, proud(s, t) { moodlet(t, 'On croit en moi', 12, 700, 'fier'); },
  scold(s, t) { t.grade = clamp(t.grade + 6, 0, 100); moodlet(t, 'Petite remontrance', -4, 200, 'tendu'); }, allow(s, t) { S.money -= 10; moodlet(s, 'Argent de poche', 10, 400, 'fier'); s.needs.fun = Math.min(100, s.needs.fun + 15); },
  selfie(s) { flash(); sfx('shutter'); addXp(s, 'photo', 14); }, teach(s, t) { const k = Object.keys(SKILLS).sort((x, y) => (s.skills[y] || 0) - (s.skills[x] || 0))[0]; if (lvl(s, k) > lvl(t, k)) { addXp(t, k, 45 + lvl(s, k) * 12); toast(`${first(t)} progresse en ${SKILLS[k][0].toLowerCase()}.`, 'good', SKILLS[k][1]); } else toast('Finalement, chacun a surtout beaucoup ri.'); },
  duo(s, t) { addXp(s, 'danse', 25); addXp(t, 'danse', 25); stat(s, 'dance'); }, skydream(s, t) { [s, t].forEach(p => moodlet(p, 'Tête dans les nuages', 6, 240, 'detente')); }, gift(s, t) { moodlet(t, 'Quel cadeau !', 9, 480); }, flowers(s, t) { moodlet(t, 'Des fleurs !', 8, 400); }, ghost(s, t) { if (isKid(t) && !has(t, 'courageux')) moodlet(t, 'Un peu peur quand même', -3, 180, 'tendu'); }
};

// ----- Autonomie -----
const NOAUTO = ['style', 'jobs', 'wish', 'coldshower', 'prep', 'speech', 'shopclothes', 'shopgift', 'shopbroc', 'sellfinds', 'fireworks', 'pinata', 'candles', 'babygrow', 'freelance'], NPCNO = ['sleep', 'nap', 'shower', 'singshower', 'bath', 'soak', 'cook', 'gourmet', 'grill', 'pizza', 'paint', 'write', 'plant', 'water', 'harvest', 'bees', 'science', 'craft', 'robot', 'concert', 'repair', 'clean', 'dishes', 'laundry', 'homework', 'pottery', 'sew', 'photo', 'babyfeed', 'babycuddle', 'babysing', 'bouquet', 'fish', 'jumpbed'];
const LIKES = { creatif: ['paint', 'piano', 'guitar', 'write', 'doodle', 'pottery', 'violin'], genie: ['chess', 'code', 'study', 'science', 'theory', 'micro'], paresseux: ['tv', 'relax', 'nap', 'sit', 'tan'], geek: ['game', 'pcgame', 'code', 'tvgame', 'pinball'], lecteur: ['read', 'shopbook', 'study'], danseur: ['dance', 'ballet'], bricoleur: ['craft', 'robot', 'repair'], marin: ['fish', 'swim', 'row'], zen: ['yoga', 'admire', 'watchfish', 'bonsai'], vert: ['plant', 'water', 'harvest', 'bouquet'], animaux: ['birds', 'watchfish'], fetard: ['dance', 'karaoke', 'dj', 'darts'], reveur: ['stars', 'swing', 'relax'], perfectionniste: ['bonsai', 'clean', 'sew'], sportif: ['tramp', 'swim'] };
function autonomy(s) {
  const npc = isNpc(s), lv = npc ? 2 : OPT.auto; if (!lv) return; const n = s.needs, L = [], [sx, sz] = tileOf(s), wet = isWet(S.weather), h = S.min / 60, busyFix = present().some(p => rt(p).cur && rt(p).cur.a == 'repair');
  for (const o of S.objs) {
    const d = OBJ[o.t]; if (!d.a.length) continue; const c = center(o), dist = Math.hypot(c[0] - sx, c[1] - sz); if (o.broken && !o.fire && !npc && !busyFix && allowed(s, 'repair')) L.push([55 + (has(s, 'bricoleur') ? 25 : 0), { a: 'repair', o: o.id, auto: 1 }]); if (o.broken || o.fire) continue;
    for (const id of d.a) {
      const a = ACTS[id]; if (NOAUTO.includes(id) || npc && NPCNO.includes(id) || !allowed(s, id) || a.min && lvl(s, a.min[0]) < a.min[1] || a.cond && !a.cond(o) || a.cost && !npc && S.money < a.cost + 50) continue; let v = 0; const g = { ...a.end }; for (const k in a.need || {}) g[k] = (g[k] || 0) + a.need[k] * (a.dur || 300); if (a.fx == 'cook') g.hunger = 65;
      for (const k in g) { const w = 100 - n[k]; if (g[k] > 0) v += Math.min(w, g[k]) * Math.pow(w / 100, 2) * 2.2; else if (n[k] < 40) v += g[k] * .5; }
      if (id == 'sleep') { if (n.energy > 55 || h > 8 && h < 20 && n.energy > 25) v *= .1; else if (h > 21.5 || h < 6) v += 25; if (isKid(s) && (h > 20.5 || h < 6) && n.energy < 80) v += 30; } if (id == 'nap' && n.energy > 45) v *= .15; if (id == 'pee' && n.bladder > 45) v = 0;
      if (['snack', 'juice', 'hotmeal', 'toast', 'popcorn', 'cakeslice', 'icecream', 'shopfood', 'picnic', 'marsh'].includes(id) && n.hunger > 60) v *= .1; if (a.fx == 'cook' && n.hunger > 55) v = 0; if (['shower', 'singshower', 'bath'].includes(id) && n.hygiene > 55) v = 0; if (id == 'coffee' && n.energy > 50) v = 0; if (['wash', 'teeth'].includes(id)) v *= .3; if (id == 'stars' && night < .4) v = 0; if (id == 'warm' && S.weather != 'snow' && night < .3) v *= .4;
      if (lv == 1 && v < 30) continue; if (lv == 2) { if (a.sk) v += 5 + ((CAREERS[s.job && s.job.k] || {}).sk == a.sk ? 8 : 3); for (const t of s.traits) if ((LIKES[t] || []).includes(id) || t == 'sportif' && a.fx == 'sport' || t == 'gourmand' && a.sk == 'cuisine') v += 12; if (id == 'harvest') v += 25; if (id == 'water') v += 12; if (id == 'clean') v += has(s, 'soigne') ? 25 : 9; }
      if (id == 'homework') v += s.hw != S.day && S.day % 7 < 5 && h > 15 && h < 20.5 ? 34 : -20; if (a.bb) v = o.baby.w < 62 ? 20 + (62 - o.baby.w) * 1.5 + (has(s, 'familial') ? 15 : 0) : v * .4; if (S.party && !npc && goalOf(S.party.k, id)) v += 18; if (S.party && npc && goalOf(S.party.k, id)) v += 26;
      if (s.last == id) v *= .45; v = v * rnd(.75, 1.15) - dist * .5; if (d.out && wet) v -= S.weather == 'storm' ? 40 : 14; if (d.flat && !d.a.length) v = 0; if (v > 3) L.push([v, { a: id, o: o.id, auto: 1 }]);
    }
  }
  for (const p of present()) {
    if (p == s || rt(p).joy || rt(p).cur && ['sleep', 'faint', 'work', 'school', 'out', 'leave'].includes(rt(p).cur.a)) continue; const v = Math.pow((100 - n.social) / 100, 1.6) * 60 + (npc ? 14 : 4) + (has(s, 'sociable') ? 8 : 0) - (has(s, 'solitaire') ? 12 : 0), r = rel(s, p), ks = ['talk', 'joke', 'compliment', 'askday', 'hobby', 'story', 'gossip'];
    if (r.f > 40) ks.push('deep', 'hug', 'advice'); if (r.f > 15) ks.push('five', 'rps', 'duo'); if (['couple', 'marié'].includes(r.st)) ks.push('flirt', 'kiss', 'kiss', 'eyes'); if (r.st == 'famille') ks.push('hug', 'proud', 'tickle', 'bedtime'); if (r.f < -25) ks.push('argue', 'tease', 'ignore'); if (has(s, 'drole') || has(s, 'gaffeur')) ks.push('imit', 'prank'); if (has(s, 'ronchon')) ks.push('tease', 'argue');
    const k = pick(ks); if (canSoc(s, p, k)) L.push([v * rnd(.7, 1.15), { k, s: p.id, auto: 1 }]);
  }
  for (const p of S.pets) if (!S.isle || p.trip) L.push([rnd(4, 20) + (100 - n.fun) * .1 + (has(s, 'animaux') ? 14 : 0), { a: pick(['petcuddle', 'petcuddle', 'petplay', 'petfeed']), pet: p.id, auto: 1 }]);
  L.sort((a, b) => b[0] - a[0]); if (L.length && (lv > 1 || L[0][0] > 25)) { const q = L[Math.random() < .8 ? 0 : Math.min(1, L.length - 1)][1]; s.last = q.a; rt(s).q.push(q); }
  else if (Math.random() < .4) { const x = clamp(sx + (rnd(-4, 5) | 0), 0, W - 1), z = clamp(sz + (rnd(-4, 5) | 0), 0, D - 1); if (!blocked[idx(x, z)] && indoor[idx(x, z)] == indoor[idx(sx, sz)]) rt(s).q.push({ a: 'goto', x, z, auto: 1 }); }
}

// ----- Travail et école -----
const needLvl = l => Math.min(9, Math.ceil(l * 1.25)), GRADES = [[85, 'A'], [70, 'B'], [50, 'C'], [30, 'D'], [-1, 'E']], gradeOf = s => GRADES.find(g => (s.grade ?? 65) >= g[0])[1];
function leaveTime(s) {
  if (s.away || s.wd == S.day || S.libre.conge) return; const kid = !isAd(s), c = s.job && CAREERS[s.job.k]; if (!kid && !c) return; const a = kid ? 8 * 60 : c.h[0] * 60 - 25, b = kid ? 11 * 60 : c.h[1] * 60 - 60; if (S.min < a || S.min >= b) return; s.wd = S.day;
  if (S.isle) return toast(`${s.name} prend un jour de congé.`, '', 'compass'); const w = kid ? 'part à l’école' : 'part travailler', i = kid ? 'backpack' : c.ic; if (OPT.work && !rt(s).joy) { stop(s); rt(s).q = [{ a: kid ? 'school' : 'work' }]; toast(`${s.name} ${w}.`, '', i); } else toast(kid ? `C’est l’heure de l’école pour ${s.name}.` : `C’est l’heure du travail pour ${s.name}.`, '', i);
}
function comeBack(s) {
  const k = s.away.k, n = s.needs; s.away = null; s.x = DOCK.x + .5; s.z = DOCK.z + .5; taxiTrip(); rt(s).cur = null;
  if (k == 'work' && s.job) {
    const c = CAREERS[s.job.k], j = s.job, A = ATTITUDES[s.att || 0] || ATTITUDES[0], pay = Math.round(PAY[j.l] * (rwd(s, 'prime') ? 1.25 : 1) * (1 + .1 * pk('poches'))), need = needLvl(j.l); n.energy = clamp(n.energy + A[3], 5, 100); n.fun = clamp(n.fun + A[4], 5, 100); n.social = clamp(n.social + A[5], 0, 100); if (A[5]) { const p = pick(S.npcs.filter(isAd)); if (p) rel(s, p).f = clamp(rel(s, p).f + 6, -100, 100); }
    j.p = clamp(j.p + (s.mood - 35) * .5 * (has(s, 'ambitieux') ? 1.5 : 1) * (has(s, 'paresseux') ? .75 : 1) + lvl(s, c.sk) * 2 + A[2], 0, 100); gain(pay, `${s.name} rentre du travail : +${eur(pay)} plumes.`);
    if (j.p >= 100) { if (j.l >= 7) j.p = 100; else if (lvl(s, c.sk) >= need) { j.l++; j.p = 15; const b = PAY[j.l]; S.money += b; stat(s, 'promo'); sfx('level'); hearts(s, 'star'); log(`${s.name} obtient une promotion : ${c.t[j.l]}.`); modal('Promotion', c.ic, `${s.name} passe à l’échelon « ${c.t[j.l]} ». Prime : ${eur(b)} plumes. Nouveau salaire : ${eur(PAY[j.l])} par jour.`, [['Bravo', () => { burst(s.x, 1.8, s.z, 30); }]]); moodlet(s, 'Promotion', 18, 1440, 'fier'); } else toast(`Pour sa promotion, ${s.name} doit atteindre ${SKILLS[c.sk][0].toLowerCase()} niveau ${need}.`, 'bad', c.ic); }
  } else if (k == 'school') {
    const old = gradeOf(s); s.grade = clamp((s.grade ?? 65) + (s.mood - 50) * .12 + (s.hw == S.day || s.hw == S.day - 1 ? 7 : -7), 0, 100); addXp(s, 'logique', 35); addXp(s, pick(['art', 'musique', 'fitness', 'ecriture', 'charisme', 'danse']), 30); const g = gradeOf(s), f = pick(S.npcs.filter(p => p.age == s.age)); if (f) rel(s, f).f = clamp(rel(s, f).f + 9, -100, 100);
    toast(`${s.name} rentre de l’école. Moyenne : ${g}${f ? `, et une récré avec ${first(f)}` : ''}.`, g < 'D' ? 'good' : 'bad', 'backpack'); if (g != old && g < old) { hearts(s, 'star', 5); moodlet(s, `Moyenne de ${g}`, 12, 900, 'fier'); S.sims.filter(isAd).forEach(p => moodlet(p, 'Fierté de parent', 8, 700, 'fier')); if (g == 'A') gain(80, 'Prix d’excellence : 80 plumes.'); }
  } else if (OUTINGS[k]) { const O = OUTINGS[k]; for (const i in O[4]) n[i] = clamp(n[i] + O[4][i], 0, 100); if (O[5]) addXp(s, O[5], 90); stat(s, 'out'); moodlet(s, O[0], 9, 360); if (Math.random() < .4) { const p = pick(S.npcs.filter(p => isAd(p) == isAd(s))); if (p) { const r = rel(s, p); r.f = clamp(r.f + 10, -100, 100); toast(`${s.name} a croisé ${p.name} : ${O[0].toLowerCase()}.`, 'good', O[1]); } } }
  if (S.isle) { s.away = { k: 'home', until: 1e12 }; dropSim(s); }
}

// ----- Âges, bébés, adoption -----
function reWish(s) { s.wishes = s.wishes.filter(w => canWish(s, WISH.find(x => x[1] == w.k) || w)); fillWishes(s); }
function birthday(s, quiet) {
  const n = AGE_NEXT[s.age]; if (!n) return; s.age = n; s.ad = 0; dropSim(s); reWish(s); moodlet(s, 'Joyeux anniversaire', 18, 1440, 'fier'); burst(s.x, 1.8, s.z, 45); log(`${s.name} fête son anniversaire : ${AGES[n].n.toLowerCase()}.`); if (quiet) return; sfx('level');
  if (n == 'adulte') { (s.par || []).map(simBy).filter(Boolean).forEach(p => stat(p, 'grown')); if (s.grade >= 85) S.money += 800; }
  const o = n == 'senior' && s.look.hc != 6 ? [['Cheveux argentés', () => { s.look = { ...s.look, hc: 6 }; dropSim(s); }], ['Garder sa couleur', () => { }]] : [['Souffler les bougies', () => burst(s.x, 1.8, s.z, 60)], ['Changer de look', () => ui.edit(s.id)]];
  modal('Joyeux anniversaire', 'cake', `${s.name} change d’âge : ${AGES[n].n.toLowerCase()}. ${{ ado: 'Les devoirs se corsent, les émotions aussi.', adulte: 'À l’horizon : un métier, un amour, un chez-soi.' + (s.grade >= 85 ? ' Ses excellentes notes valent une bourse de 800 plumes.' : ''), senior: 'Place aux siestes, aux jardins et aux bonnes histoires.' }[n]}`, o);
}
function freeSpot(t) { let b = null, bd = 1e9; const bed = S.objs.find(o => OBJ[o.t].cat == 'nuit' && OBJ[o.t].lie); for (let r = 0; r < 4; r++) for (let x = 0; x < W; x++) for (let z = 0; z < BUILD_D; z++) { if (!indoor[idx(x, z)] && !OBJ[t].out || canPlace(t, x, z, r)) continue; const f = FRONT[r]; if (!OBJ[t].flat && (!inb(x + f[0], z + f[1]) || !pass(x, z, x + f[0], z + f[1]))) continue; let e = bed ? Math.hypot(bed.x - x, bed.z - z) : Math.hypot(11 - x, 8 - z); for (const [a, c] of FRONT) if (!inb(x + a, z + c) || pass(x, z, x + a, z + c)) e += .7; if (S.objs.some(o => OBJ[o.t].a.length && approach(o).length == 1 && approach(o)[0][0] == x && approach(o)[0][1] == z)) e += 60; if (e < bd) { bd = e; b = { x, z, r }; } } return b; }
function mixLook(P) { const [a, b] = [P[0] || S.sims[0], P[1] || P[0] || S.sims[0]].map(p => p.look), L = randLook('enfant'), h = k => Math.random() < .5 ? a[k] ?? L[k] : b[k] ?? L[k]; return { ...L, skin: h('skin'), hc: a.hc == 6 && b.hc == 6 ? L.hc : h('hc') == 6 ? L.hc : h('hc'), ec: h('ec'), eye: h('eye'), nose: h('nose'), brow: h('brow'), mouth: h('mouth') }; }
function addBaby(name, par) {
  let o = S.objs.find(o => o.t == 'crib' && !o.baby); if (!o) { const p = freeSpot('crib'); if (!p) return toast('Aucune place pour un berceau. Libérez une case dans la maison.', 'bad', 'baby'); o = { id: nid('o'), t: 'crib', c: 2, ...p }; S.objs.push(o); rebuildNav(); }
  const P = (par || []).map(simBy).filter(Boolean); o.baby = { n: name, par: P.map(p => p.id), look: mixLook(P), born: now(), w: 85 }; S.stork = null; viewObj(o); const [x, z] = center(o); burst(x, 1.6, z, 40); sfx('level'); log(`${name} arrive dans le foyer.`); toast(`Bienvenue, ${name}. Le berceau l’attendait.`, 'good', 'baby'); P.forEach(p => stat(p, 'child')); S.sims.forEach(s => moodlet(s, 'Un bébé au foyer', 20, 2880, 'amour')); return true;
}
function addChild(name, look, par, age = 'enfant') {
  const c = mkSim(name, look, [pick(Object.keys(TRAITS)), pick(Object.keys(TRAITS))].filter((t, i, a) => a.indexOf(t) == i), pick(Object.keys(ASPI).filter(k => !ASPI[k].ad)), age), P = (par || []).map(simBy).filter(Boolean); c.par = P.map(p => p.id); S.sims.push(c); fillWishes(c); c.wd = S.day;
  for (const o of S.sims) if (o != c) S.rel[rk(c, o)] = { f: P.includes(o) ? 65 : 45, r: 0, st: P.includes(o) || (o.par || []).some(i => c.par.includes(i)) ? 'famille' : '' }; return c;
}
function growBaby(o) { if (S.sims.length >= MAXFAM) return toast('Le foyer est au complet : huit personnes au maximum.', 'bad', 'baby'); const b = o.baby, [x, z] = center(o), t = approach(o)[0] || [DOCK.x, 14], c = addChild(b.n, b.look, b.par); if (b.w > 70) addXp(c, 'logique', 50); c.x = t[0] + .5; c.z = t[1] + .5; o.baby = null; viewObj(o); burst(x, 1.4, z, 50); sfx('level'); log(`${b.n} fait ses premiers pas.`); modal('Premiers pas', 'footprints', `${b.n} quitte le berceau et court déjà partout. École du lundi au vendredi, jeux le reste du temps.`, [['Quelle énergie', () => { S.sel = c.id; }], ['Choisir son look', () => { S.sel = c.id; ui.edit(c.id); }]]); }
function babies(m) {
  if (S.stork && now() >= S.stork.at && !S.isle && mode == 'live') { const p = S.stork.par; S.stork = { at: now() + 120, par: p }; ui.stork(p); }
  for (const o of S.objs) if (o.baby) {
    const b = o.baby, w = b.w; b.w -= m * .045; if (w >= 30 && b.w < 30) { toast(`${b.n} pleure : biberon, câlin ou berceuse ?`, 'bad', 'baby'); sfx('baby'); } if (b.w <= 0) { b.w = 75; S.money -= 60; toast('La nounou des nuages est passée : 60 plumes.', '', 'baby'); }
    if (w > 0 && Math.floor((now() - b.born) / 1440) == 1 && !b.told) { b.told = 1; toast(`${b.n} tient debout ! Fêtez ses premiers pas depuis le berceau.`, 'good', 'footprints'); }
  }
}

// ----- Visites, fêtes, incendies, surprises -----
function visit(p, mins, msg) { if (!p || p.here || S.isle) return; p.here = true; p.goodbye = false; p.x = DOCK.x + .5; p.z = DOCK.z + .5; p.until = now() + mins; Object.assign(p.needs, { hunger: 70, energy: 80, bladder: 85, hygiene: 90, fun: 55, social: 35 }); R[p.id] = undefined; const [x, z] = [DOCK.x - 2, 14]; if (!blocked[idx(x, z)]) rt(p).q.push({ a: 'goto', x, z, auto: 1 }); taxiTrip(); sfx('bell'); if (msg) toast(msg, 'good', 'door-open'); }
// nom, icône, prix, description, invités, tenue, activité qui fait monter l'ambiance, enfants seulement
const PARTIES = {
  fete: ['Fête à la maison', 'confetti', 150, 'Cinq invités et beaucoup de bruit', 5, '', 'dance'], danse: ['Soirée dansante', 'disco-ball', 180, 'Remplissez la piste', 6, 'fete', 'dance'], costume: ['Bal costumé', 'mask-happy', 220, 'Tout le monde se déguise', 6, 'costume', 'dance'], diner: ['Dîner chic', 'wine', 200, 'Cuisinez un bon repas', 4, 'fete', 'cook'],
  bbq: ['Barbecue', 'campfire', 120, 'Grillades et discussions', 5, '', 'cook'], piscine: ['Pool party', 'swimming-pool', 160, 'Maillots et plongeons', 5, 'bain', 'swim'], jeux: ['Soirée jeux', 'game-controller', 90, 'Console, billard, échecs', 4, '', 'game'], sport: ['Tournoi amical', 'trophy', 110, 'Volley, panier, ping-pong', 5, 'sport', 'sport'], gouter: ['Goûter d’enfants', 'cake', 80, 'Les enfants du quartier débarquent', 5, '', 'toys', 1]
};
const GOALS = { dance: ['dance', 'dj', 'karaoke'], cook: ['cook', 'grill', 'pizza', 'eat', 'cakeslice', 'mixo'], swim: ['swim', 'splash', 'soak', 'volley'], game: ['game', 'pcgame', 'tvgame', 'pool', 'chess', 'foos', 'darts', 'pinball', 'bowl'], sport: ['hoops', 'volley', 'pingpong', 'climb', 'run', 'tramp', 'box'], toys: ['toys', 'dolls', 'swing', 'slide', 'train', 'hide', 'tramp', 'splash', 'sandcastle', 'rockhorse', 'cakeslice', 'bubbles'] };
const goalOf = (k, id) => (GOALS[(PARTIES[k] || PARTIES.fete)[6]] || []).includes(id);
function startParty(k) {
  const P = PARTIES[k], h = sel(); gain(-P[2]); const g = S.npcs.filter(p => !p.here && (P[7] ? !isAd(p) : isAd(p) || p.age == 'ado')).sort((a, b) => rel(h, b).f - rel(h, a).f).slice(0, P[4]); S.party = { h: h.id, g: g.map(p => p.id), q: g.map(p => p.id), nx: now() + 2, end: now() + 290, k, n: 0, at: now() }; toast(`${P[0]} : les invités arrivent.`, 'good', P[1]); log(`${P[0]} chez les ${S.fam}.`); [...S.sims, ...g].forEach(dropSim);
}
function partyTick() {
  const P = S.party; if (!P) return; if (P.q && P.q.length && now() >= P.nx) { P.nx = now() + 4; visit(simBy(P.q.shift()), P.end - now()); } const m = now() - (P.at ?? now()); P.at = now(); for (const p of present()) { const c = rt(p).cur; if (c && c.phase == 'use' && goalOf(P.k, c.a)) P.n = (P.n || 0) + m; } if (now() <= P.end) return;
  const g = P.g.map(simBy).filter(Boolean), T = PARTIES[P.k] || PARTIES.fete, f = g.reduce((a, p) => a + p.needs.fun + p.needs.social, 0) / Math.max(1, g.length * 2) + Math.min(18, (P.n || 0) / 12), h = simBy(P.h); S.party = null; g.forEach(p => h && (rel(h, p).f = clamp(rel(h, p).f + f * .2, -100, 100))); if (h) stat(h, 'party'); [...S.sims, ...g].forEach(dropSim); const st = f > 80 ? 'légendaire' : f > 60 ? 'très réussie' : 'un peu molle';
  modal('Fin de la fête', T[1], `${T[0]} : ambiance ${st}. ${f > 80 ? 'On en parlera longtemps, et les invités laissent 500 plumes de cadeaux.' : f > 60 ? 'Tout le monde repart avec le sourire.' : 'Plus d’activités et de discussions, et la prochaine sera mémorable.'}`, [['Ranger les confettis', () => f > 80 && gain(500)]]);
}
function fires() {
  for (const o of S.objs) if (o.fire) {
    if (now() - o.fire > 100) { S.objs = S.objs.filter(x => x != o); dropObjView(o.id); rebuildNav(); toast(`${OBJ[o.t].n} réduit en cendres.`, 'bad', 'fire'); S.sims.forEach(s => moodlet(s, 'Incendie', -16, 1000, 'triste')); return; }
    if (present().some(s => rt(s).cur && rt(s).cur.a == 'douse' || rt(s).q.some(q => q.a == 'douse'))) continue; const L = S.sims.filter(s => !s.away && !isKid(s) && !rt(s).joy && !(rt(s).cur && rt(s).cur.a == 'faint')), s = L.find(s => has(s, 'courageux')) || L[0]; if (s) { stop(s); rt(s).q.unshift({ a: 'douse', o: o.id }); } else if (now() - o.fire > 45 && !S.sims.some(s => rt(s).joy)) { o.fire = 0; viewObj(o); S.money -= 100; toast('Les pompiers volants éteignent le feu : 100 plumes.', '', 'fire-extinguisher'); }
  }
}
function surprises(m) {
  if (S.isle) return; S.evNext -= m; if (S.evNext <= 0 && OPT.events && S.min > 540 && S.min < 1260 && S.sims.some(s => !s.away)) { S.evNext = rnd(1800, 3600); const e = pick(EVENTS); modal(e.t, e.ic, e.d, e.o); }
  S.visNext -= m; if (S.visNext <= 0 && S.min > 600 && S.min < 1140) { S.visNext = rnd(1500, 3000); const p = pick(S.npcs.filter(p => !p.here)); if (p) visit(p, 200, `${p.name} passe à l’improviste.`); }
}
function festival(se) {
  S.fete = se; const n = SAISONS[se].fete, go = [
    ['Tout l’archipel sort ses jardinières. Vos plantes poussent d’un coup et chacun reçoit un bouquet.', 'Fleurir la maison', () => { S.objs.forEach(o => { if (o.grow) { o.grow = Math.min(100, o.grow + 45); viewObj(o); } }); stock('bouquet', 3); moodAll('Fête des fleurs', 14, 'inspire', 'Trois bouquets à offrir vous attendent.'); }],
    ['Ce soir, des centaines de lanternes s’envolent entre les îles.', 'Lâcher une lanterne', () => { moodAll('Nuit des lanternes', 15, 'detente', 'Levez les yeux à la tombée de la nuit.'); S.sims.forEach(s => { s.sat += 40; }); }],
    ['Marché géant sur les pontons. Aujourd’hui, vos récoltes se vendent le double.', 'Installer un étal', () => { ['tomate', 'carotte', 'fraise'].forEach(k => stock(k, 2)); moodAll('Fête des récoltes', 12, 'fier', 'Des paniers de légumes remplissent le garde-manger.'); }],
    ['Paquets, neige et chocolat chaud. Un cadeau attend chaque personne du foyer.', 'Ouvrir les cadeaux', () => { S.sims.forEach(() => keepObj(pick(['teddy', 'lavalamp', 'globe', 'candles', 'worldglobe', 'vase', 'neon', 'boxes', 'rugheart', 'crystal']))); S.weather = 'snow'; moodAll('Fête de l’hiver', 16, 'fier', 'Les cadeaux sont dans la réserve.'); }]][se];
  modal(n, SAISONS[se].ic, go[0], [[go[1], () => { go[2](); fireworks([DOCK.x, 14]); log(`${n} au village.`); }], ['Journée tranquille', () => moodAll('Calme et volupté', 6, 'detente', 'Rien à faire, et c’est très bien.')]]);
}

// ----- Animaux -----
const PACE = { cat: .8, dog: .95, lapin: 1, canard: .55, renard: .95, tortue: .3, herisson: .4, dragon: .85 };
function addPet(k, c, n) { S.pets.push({ id: nid('p'), k, c: c ?? (Math.random() * 7 | 0), n: n || pick(PETNAMES), x: DOCK.x + .5, z: DOCK.z + .5, love: 20, tr: 0 }); taxiTrip(); S.sims.forEach(s => moodlet(s, 'Nouveau compagnon', 14, 1440)); }
function petDone(s, p, a) { if (!p) return; p.love = Math.min(100, (p.love || 0) + ({ petfeed: 10, petplay: 8 }[a] || 6) * (has(s, 'animaux') ? 2 : 1)); stat(s, 'pet'); bubble(p, 'heart', 1.6); if (a == 'pettrick') { p.tr = Math.min(100, (p.tr || 0) + 18 + Math.random() * 14); if (p.tr >= 100 && !p.star) { p.star = 1; modal('Quel talent', 'magic-wand', `${p.n} sait saluer, tourner et faire le beau. Le cirque des nuages offre 250 plumes pour une représentation.`, [['Applaudir', () => gain(250)]]); } } }
function stepPet(p, dt, walk) {
  p.t = (p.t || 0) + dt; const sp = walk * (PACE[p.k] || .8); if (p.path && p.path.length) { const [x, z] = p.path[0], dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d > .01) p.ry = Math.atan2(dx, dz); if (d <= sp) { p.x = x; p.z = z; p.path.shift(); } else { p.x += dx / d * sp; p.z += dz / d * sp; } return; }
  if (now() < (p.hold || 0)) return; if ((p.w = (p.w || 0) - dt * S.speed) < 0) { p.w = rnd(4, 14); const x = Math.random() * W | 0, z = 1 + Math.random() * (D - 2) | 0, L = present(), t = Math.random() < .25 + (p.love || 0) / 200 ? tileOf(pick(L.length ? L : [p])) : [x, z]; p.path = route(p, around(...t)) || []; }
}
