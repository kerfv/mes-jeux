// Moteur du jeu : clients, personnel, commandes, événements. Aucun code 3D ici.
import { CONFIG as C, TOUS_PLATS } from './config.js';
import * as eco from './economie.js';
import { creerPlan, itineraire, decaler } from './plan.js';
import { etatNeuf, reparer } from './sauvegarde.js';

const R = Math.random;
const entre = (a, b) => a + R() * (b - a);
const choix = (l) => l[Math.floor(R() * l.length)];
const T = C.temps;
let idc = 1;

export class Jeu {
  constructor(etat) {
    this.s = etat ? reparer(etat) : etatNeuf();
    this.ev = [];
    this.pret();
  }

  // (Re)construit la salle pour l'étape courante.
  pret() {
    const s = this.s;
    this.P = creerPlan(s.etape);
    this.clients = []; this.equipe = []; this.commandes = []; this.file = [];
    this.occPlan = []; this.occFour = []; this.occPasse = []; this.occPlace = [];
    this.tArrivee = 0.6; this.offre = null; this.geante = null; this.duel = null; this.affluence = 0; this.encTemps = 0; this.encRecharge = 0;
    this.attentes = []; this.gagneSec = 0; this.tSec = 0; this.t = 0; this.fenetre = []; s.minuteries.duel = Math.max(s.minuteries.duel || 0, 45); this.chat = null; this.pointe = null;
    this.heros = this.agent('heros', this.lieuCaisse()); this.equipe.push(this.heros);
    this.synchroEquipe();
    this.completerMissions();
    if (!this.auto()) for (let i = 0; i < 2; i++) this.arriver('normal', true);
  }
  emettre(type, d = {}) { d.type = type; this.ev.push(d); }
  auto() { return this.s.objets.cuisinier.n > 0 && this.s.objets.serveur.n > 0; }

  // ---------------------------------------------------------------- lieux
  cuis(x, z) { return { x, z, via: { x, z: this.P.zC }, noeuds: ['gk'], cuisine: true }; }
  lieuCaisse() { const P = this.P; return { ...this.cuis(P.xCaisse, P.zB - 0.85), dir: 0 }; }
  lieuFrigo(x) { const f = this.P.frigos.reduce((a, b) => (Math.abs(a.x - x) <= Math.abs(b.x - x) ? a : b)); return { ...this.cuis(f.x + entre(-0.25, 0.25), f.z + 0.95), dir: Math.PI }; }
  lieuFour(i) { const f = this.P.fours[i]; return { ...this.cuis(f.x, f.z + 0.92), dir: Math.PI }; }
  lieuPlan(i) { const f = this.P.plans[i]; return { ...this.cuis(f.x, f.z - 0.82), dir: 0 }; }
  lieuPasseN(i) { const f = this.P.passe[i]; return { ...this.cuis(f.x, f.z - 0.82), dir: 0 }; }
  lieuPasseS(i) { const f = this.P.passe[i], P = this.P, c = P.colX.length - 1; return { x: f.x, z: f.z + 0.74, via: { x: f.x, z: P.zS }, noeuds: [...this.voisinsService(f.x)], dir: Math.PI }; }
  voisinsService(x) { const P = this.P; let g = 0; while (g < P.colX.length - 1 && P.colX[g + 1] < x) g++; return g >= P.colX.length - 1 ? [P.bout] : g === P.colX.length - 2 ? [`${g},0`, 'gs'] : [`${g},0`, `${g + 1},0`]; }
  lieuReposServeur(i) { const P = this.P, x = Math.max(P.x0 + 0.9, P.passeDe - 0.35 - i * 0.85); return { x, z: P.zB + 0.76, via: { x, z: P.zS }, noeuds: this.voisinsService(x), dir: 0 }; }
  lieuCaisseServ() { const p = this.P.caisseServ; return { x: p.x, z: p.z, noeuds: [this.P.bout], dir: Math.PI / 2 }; }
  lieuServir(pl) { return { x: pl.serv.x, z: pl.serv.z, via: pl.servVia, noeuds: pl.servNoeuds, dir: 0 }; }
  lieuScooter(i) { const p = this.P.scooters[i] || { x: this.P.x0 - 1, z: this.P.zScooter }; return { x: p.x, z: p.z - 0.75, via: { x: this.P.sortie.x, z: p.z - 0.75 }, noeuds: ['out'], dir: 0 }; }

  // ---------------------------------------------------------------- personnages
  agent(role, p) { return { id: idc++, role, x: p.x, z: p.z, px: p.x, pz: p.z, ox: 0, oz: 0, dir: p.dir || 0, vers: p.dir || 0, lieu: p, chemin: null, seg: 0, anim: 'repos', etapes: [], t: 0, v: 0, ralenti: 0, ne: 0 }; }
  synchroEquipe() {
    const s = this.s, P = this.P, roles = { cuisinier: (i) => ({ ...this.lieuPlan(i % P.plans.length), dir: 0 }), serveur: (i) => this.lieuReposServeur(i), livreur: (i) => this.lieuScooter(i) };
    for (const r in roles) {
      let n = this.equipe.filter((a) => a.role === r).length;
      while (n < s.objets[r].n) {
        const a = this.agent(r, roles[r](n)); a.i = n; a.repos = r === 'cuisinier' ? this.cuis(P.passeDe + 0.2 + n * 0.45, P.zB - 0.82) : roles[r](n);
        if (r === 'cuisinier') { a.repos.dir = 0; const l = n < P.plans.length ? this.lieuPlan(n) : a.repos; a.repos = l; }
        if (r === 'livreur') a.commande = null;
        this.equipe.push(a); n++;
      }
    }
  }
  vitesse(role) {
    const s = this.s, b = this.encTemps > 0 ? C.encourager.x : 1;
    if (role === 'heros') return 1.25 * b;
    const o = C.objets[role]; return (1 + s.objets[role].l * o.bonus) * b;
  }
  pas(role) { return role === 'heros' ? C.vitesses.heros : C.vitesses.personnel * (1 + this.s.objets[role].l * 0.022) * (this.encTemps > 0 ? 1.25 : 1); }

  aller(a, vers, v) {
    const P = this.P, de = a.lieu || { x: a.px, z: a.pz };
    let pts;
    if (de.cuisine && vers.cuisine) pts = Math.abs(de.x - vers.x) < 0.9 && Math.abs(de.z - vers.z) < 0.4 ? [de, vers] : [de, { x: de.x, z: P.zC }, { x: vers.x, z: P.zC }, vers];
    else pts = itineraire(P, de, vers);
    a.chemin = decaler([{ x: a.px, z: a.pz }, ...pts.slice(1)], 0.24); a.seg = 0; a.v = v; a.lieu = vers; a.vers = vers.dir ?? a.vers; a.ralenti = 0;
  }
  tracer(a, pts, v, dir) { a.chemin = pts.map((p) => ({ x: p.x, z: p.z })); a.chemin.unshift({ x: a.px, z: a.pz }); a.seg = 0; a.v = v; a.lieu = null; a.vers = dir ?? a.vers; a.ralenti = 0; }

  bouger(a, dt) {
    if (!this.s.tuto) dt *= 2; // la toute première vente va plus vite
    if (!a.chemin) return true;
    let reste = a.v * dt * (a.lent || 1);
    while (reste > 0) {
      const q = a.chemin[a.seg + 1];
      if (!q) { a.chemin = null; return true; }
      const dx = q.x - a.px, dz = q.z - a.pz, d = Math.hypot(dx, dz);
      if (d <= reste) { a.px = q.x; a.pz = q.z; a.seg++; reste -= d; } else { a.px += (dx / d) * reste; a.pz += (dz / d) * reste; a.cap = Math.atan2(dx, dz); reste = 0; }
    }
    return false;
  }
  // Évitement doux : on s'écarte sur le côté sans jamais s'arrêter, donc personne ne reste coincé.
  eviter(dt) {
    const L = this.tousMobiles();
    for (const a of L) {
      let tx = 0, tz = 0; a.lent = 1;
      if (a.chemin && !a.roule) {
        const c = a.cap ?? a.dir, hx = Math.sin(c), hz = Math.cos(c);
        for (const b of L) {
          if (b === a || b.assis || b.roule || b.cache) continue;
          const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
          if (d > 0.95 || d < 1e-4) continue;
          const av = dx * hx + dz * hz, co = dx * hz - dz * hx; // devant / côté
          if (av < -0.25) continue;
          const f = (0.95 - d) * 0.75, sens = Math.abs(co) < 0.06 ? (a.id > b.id ? 1 : -1) : -Math.sign(co);
          tx += hz * sens * f; tz += -hx * sens * f;
          if (av > 0.2 && d < 0.7 && b.chemin && a.ralenti < 1.2 && Math.cos((b.cap ?? 0) - c) > 0.6 && a.id > b.id) { a.lent = 0.45; a.ralenti += dt; }
        }
        const m = Math.hypot(tx, tz); if (m > 0.42) { tx *= 0.42 / m; tz *= 0.42 / m; }
      }
      const k = Math.min(1, dt * 7); a.ox += (tx - a.ox) * k; a.oz += (tz - a.oz) * k;
      a.x = a.px + a.ox; a.z = a.pz + a.oz;
      const but = a.chemin ? a.cap ?? a.dir : a.vers; let dd = but - a.dir; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); a.dir += dd * Math.min(1, dt * 11);
    }
  }
  tousMobiles() { return this.chat ? [...this.clients, ...this.equipe, this.chat] : [...this.clients, ...this.equipe]; }

  // ---------------------------------------------------------------- carte et clients
  carte() {
    const s = this.s; const l = Object.keys(s.plats).sort((a, b) => TOUS_PLATS[b].prix - TOUS_PLATS[a].prix).slice(0, C.carte);
    if (s.secrets.length) l.push(s.secrets[Math.floor((s.temps / C.dureeJour) % s.secrets.length)]);
    return l;
  }
  meteo() { return C.meteo.types.find((m) => m.id === this.s.meteo) || C.meteo.types[0]; }
  choisirPlat(c) {
    const l = this.carte(), m = this.meteo();
    if (c?.type === 'habitue') { const h = c.habitue; if (this.s.plats[h.aime] !== undefined) return h.aime; }
    if (c?.type === 'vip' || c?.type === 'critique') return l[0];
    const w = l.map((id) => (TOUS_PLATS[id].t === m.t ? 1.8 : 1)); let r = R() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < l.length; i++) { r -= w[i]; if (r <= 0) return l[i]; }
    return l[0];
  }
  tauxArrivee() {
    const s = this.s, E = C.etapes[s.etape - 1];
    let r = E.arrivee * (1 + s.etoiles * C.etoile.clients);
    if (!this.auto()) r = Math.min(r, 0.24);
    if (this.pointe) r *= C.pointeX; if (this.affluence > 0) r *= C.etoile.affluenceX;
    return Math.min(r, 1.9);
  }
  arriver(type = 'normal', surPlace = false) {
    const P = this.P;
    if (this.file.length >= P.file.length || this.clients.length >= C.clientsMax) return null;
    const i = this.file.length, x = Math.min(P.rueD, P.W / 2 + 15), a = this.agent('client', { x, z: P.zTrottoir });
    a.type = type; a.etat = 'file'; a.rang = i; a.patienceMax = this.patienceMax(type); a.patience = a.patienceMax; a.attente = 0; a.lieu = null;
    a.look = { peau: R(), haut: R(), bas: R(), cheveux: R(), coupe: R(), acc: R(), taille: type === 'habitue' ? 1 : entre(0.92, 1.07) };
    if (type === 'habitue') {
      const libres = C.habitues.filter((h) => !this.clients.some((c) => c.habitue === h));
      a.habitue = choix(libres.slice(0, 3 + this.s.etape)); if (!a.habitue) return null;
      if (a.habitue.id === 'zoe') a.look.taille = 0.74;
    }
    if (surPlace) { const f = P.file[i]; a.px = a.x = f.x; a.pz = a.z = f.z; a.dir = a.vers = f.dir; } else this.versFile(a, i);
    this.clients.push(a); this.file.push(a);
    this.emettre('arrive', { client: a });
    return a;
  }
  patienceMax(type) { const o = this.s.objets.deco; return T.patienceFile * (1 + o.n * 0.01 + o.l * 0.01) * (C.clientsSpeciaux[type]?.patience || 1); }
  versFile(a, i) {
    const P = this.P, f = P.file[i], pts = [];
    if (a.pz > P.zTrottoir - 0.25 && f.z < P.zTrottoir - 0.3) pts.push({ x: P.xFile, z: P.zTrottoir });
    pts.push(f); a.rang = i; this.tracer(a, pts, C.vitesses.client, f.dir);
  }
  avancerFile() { this.file.forEach((c, i) => { if (c.rang !== i) this.versFile(c, i); }); }
  placeAuHasard() { // on remplit toute la salle, pas seulement les tables proches de la cuisine
    const n = this.s.objets.table.n * 2, l = []; for (let i = 0; i < n; i++) if (!this.occPlace[i]) l.push(i); return l.length ? l[Math.floor(Math.random() * Math.min(l.length, 1 + l.length * 0.75))] : -1;
  }
  placeLibre() { const n = this.s.objets.table.n * 2; for (let i = 0; i < n; i++) if (!this.occPlace[i]) return i; return -1; }
  clientEnCaisse() { const c = this.file[0]; return c && !c.chemin && c.rang === 0 && c.etat === 'file' ? c : null; }

  prendreCommande(c) {
    const p = this.placeAuHasard(); c.pris = null;
    if (c.etat !== 'file' || p < 0) return;
    const pl = this.P.places[p]; this.occPlace[p] = c; c.place = pl; this.file.shift(); c.etat = 'versTable';
    c.lieu = { x: c.px, z: c.pz, noeuds: [this.P.bout] };
    const o = this.creerCommande('salle', this.choisirPlat(c)); o.client = c; c.commande = o; o.prio = c.type === 'vip' || c.type === 'critique' || c.cheri ? 2 : 1;
    c.patience = c.patienceMax = this.patienceMax(c.type) * (T.patienceTable / T.patienceFile);
    this.aller(c, { x: pl.x, z: pl.z, via: pl.via, noeuds: pl.noeuds, dir: pl.dir }, C.vitesses.client);
    this.avancerFile(); this.emettre('commande', { client: c, plat: o.plat });
  }
  creerCommande(type, plat) { const o = { id: idc++, type, plat, etat: 'attente', phase: null, idx: 0, prog: 0, mult: 1, t: this.t, prio: 1 }; this.commandes.push(o); return o; }

  partir(c, humeur) {
    const P = this.P; c.humeur = humeur; c.etat = 'part'; c.assis = false;
    const i = this.file.indexOf(c);
    if (i >= 0) { this.file.splice(i, 1); this.avancerFile(); this.tracer(c, [{ x: c.px - 0.75, z: c.pz }, { x: c.px - 0.75, z: P.zTrottoir + 0.7 }, { x: P.rueG + 4, z: P.zTrottoir + 0.7 }], C.vitesses.client * 1.15, -Math.PI / 2); return; }
    if (c.place) {
      this.occPlace[c.place.i] = null; c.lieu = { x: c.place.x, z: c.place.z, via: c.place.via, noeuds: c.place.noeuds };
      this.aller(c, { x: P.sortie.x, z: P.zf + 0.9, noeuds: ['out'] }, C.vitesses.client);
      c.chemin.push({ x: P.sortie.x - 0.3, z: P.zTrottoir + 0.35 + (c.id % 3) * 0.3 }, { x: P.rueG + 4 + (c.id % 5), z: P.zTrottoir + 0.35 + (c.id % 3) * 0.3 }); c.lieu = null;
    }
  }
  fache(c) {
    const s = this.s, perdu = Math.ceil(s.serie * C.serie.perte); s.serie -= perdu; s.stats.mecontents++;
    if (c.commande) { c.commande.annule = true; if (c.commande.etat === 'attente') this.commandes.splice(this.commandes.indexOf(c.commande), 1); else if (c.commande.etat === 'pret' && !c.commande.service) this.recycler(c.commande); }
    this.emettre('mecontent', { client: c, perdu, x: c.x, z: c.z }); this.partir(c, 'fache');
  }

  majClient(c, dt) {
    const arrive = this.bouger(c, dt); c.ne += dt;
    switch (c.etat) {
      case 'file':
        c.anim = arrive ? 'attente' : 'marche'; if (!this.s.tuto && !this.auto()) break;
        c.attente += dt; if (arrive && !c.pris) { c.patience -= dt * (c.rang < 3 ? 1 : 0.6); if (c.patience <= 0) this.fache(c); }
        break;
      case 'versTable':
        c.anim = 'marche'; c.attente += dt; if (arrive) { c.etat = 'table'; c.assis = true; c.anim = 'assis'; }
        break;
      case 'table': {
        c.anim = 'assis'; c.attente += dt; const o = c.commande;
        if (o.phase !== 'main' || !o.service) { if (this.auto() || this.s.tuto) c.patience -= dt; if (c.patience <= 0) this.fache(c); }
        break;
      }
      case 'mange': c.anim = 'mange'; c.t += dt; c.commande.mange = Math.min(1, c.t / c.duree); if (c.t >= c.duree) this.finRepas(c); break;
      case 'joie': c.anim = 'joie'; c.t += dt; if (c.t > 0.9) this.partir(c, 'content'); break;
      case 'part': c.anim = 'marche'; if (arrive) c.fini = true; break;
    }
  }

  // ---------------------------------------------------------------- ventes
  gagner(v) { const s = this.s; s.argent += v; s.stats.gagne += v; s.gagneIci += v; this.gagneSec += v; }
  multMoment(plat) { return (this.pointe ? C.pointePrix : 1) * (TOUS_PLATS[plat].t === this.meteo().t ? 1 + C.meteo.bonus : 1); }
  servir(o) {
    const c = o.client, s = this.s; const i = this.commandes.indexOf(o); if (i >= 0) this.commandes.splice(i, 1);
    if (o.annule || c.etat !== 'table') { if (c.etat === 'versTable') { this.commandes.push(o); return false; } return true; }
    const x = c.type === 'normal' ? 1 : C.clientsSpeciaux[c.type].x;
    const v = Math.max(1, Math.round(eco.prixPlat(s, o.plat) * eco.multVentes(s) * o.mult * x * this.multMoment(o.plat)));
    c.paye = v; this.gagner(v); s.stats.servis++; s.renommee += C.renommee.client; this.fenetre.push(this.t);
    c.etat = 'mange'; c.t = 0; c.duree = T.repas * (s.etape === 1 ? 0.7 : 1) * entre(0.85, 1.15); o.phase = 'table'; o.mange = 0;
    this.emettre('vente', { client: c, plat: o.plat, montant: v, x: c.place.plat.x, z: c.place.plat.z, flambe: o.mult > 1 });
    if (!s.tuto && s.stats.servis >= 1) s.tuto = 1;
    if (c.type === 'vip') { s.stats.vip++; s.renommee += C.renommee.vip; }
    return true;
  }
  finRepas(c) {
    const s = this.s; s.serie++; s.stats.maxSerie = Math.max(s.stats.maxSerie, s.serie);
    const p = Math.round(c.paye * C.pourboire); if (p > 0) this.gagner(p);
    c.etat = 'joie'; c.t = 0; c.assis = false; c.commande.phase = 'fini';
    this.emettre('content', { client: c, pourboire: p, x: c.x, z: c.z });
    if (c.type === 'critique') {
      if (c.attente <= C.clientsSpeciaux.critique.attenteMax * (this.auto() ? 1 : 1.6)) {
        s.etoiles++; s.stats.etoiles++; s.renommee += C.renommee.etoile; this.affluence = C.etoile.affluence;
        this.emettre('etoile', { client: c, x: c.x, z: c.z });
      } else this.emettre('critiqueRate', { client: c });
    }
    if (c.type === 'habitue') {
      const h = c.habitue, av = eco.niveauAmitie(s.coeurs[h.id] || 0), n = c.commande.plat === h.aime ? 2 : 1;
      s.coeurs[h.id] = (s.coeurs[h.id] || 0) + n; s.stats.coeurs += n; const ap = eco.niveauAmitie(s.coeurs[h.id]);
      this.emettre('coeur', { client: c, habitue: h, n, x: c.x, z: c.z, palier: ap > av ? ap : 0 });
    }
  }

  // ---------------------------------------------------------------- travail
  // Chaque employé suit une liste d'étapes : aller quelque part, faire un geste, ou attendre une place libre.
  travailCuisine(a, o) {
    const P = this.P, s = this.s, O = C.objets, v = () => this.vitesse(a.role);
    let ip = this.libre(this.occPlan, s.objets.plan.n, a.i); this.occPlan[ip] = a; o.pris = a; o.etat = 'cuisine'; a.commande = o;
    const vite = !s.tuto ? T.premierPlat : 1; let jf = -1, js = -1;
    a.etapes = [
      { va: this.lieuFrigo(P.plans[ip].x) },
      { fait: () => T.frigo * vite / v(), anim: 'prendre', debut: () => this.emettre('frigo', { o }), fin: () => { o.phase = 'main'; o.etapeC = 'cru'; o.par = a; } },
      { va: this.lieuPlan(ip) },
      { fait: () => T.preparation * vite / v() / (1 + s.objets.plan.l * O.plan.bonus), anim: 'couper', debut: () => { o.phase = 'plan'; o.idx = ip; o.prog = 0; this.emettre('coupe', { o, x: P.plans[ip].x, z: P.plans[ip].z }); }, prog: (p) => { o.prog = p; } },
      { attend: () => { jf = this.libre(this.occFour, s.objets.four.n, ip); if (jf < 0) return false; this.occFour[jf] = a; this.occPlan[ip] = null; o.phase = 'main'; o.etapeC = 'prep'; a.etapes[1].va = this.lieuFour(jf); return true; } },
      { va: null },
      {
        fait: () => { const d = T.cuisson * vite / v() / (1 + s.objets.four.l * O.four.bonus); if (o.flambee) return Math.max(d, C.flambee.fenetre + 0.5); return d; }, anim: 'cuire',
        debut: () => {
          o.phase = 'four'; o.idx = jf; o.prog = 0;
          if (s.minuteries.flambee <= 0 && s.stats.servis >= 4) { o.flambee = 1; s.minuteries.flambee = entre(...C.flambee.delai); this.emettre('flambeePrete', { o, x: P.fours[jf].x, z: P.fours[jf].z }); }
          this.emettre('cuisson', { o, x: P.fours[jf].x, z: P.fours[jf].z });
        }, prog: (p) => { o.prog = p; }, fin: () => { if (o.flambee === 1) o.flambee = 0; },
      },
      { attend: () => { js = this.libre(this.occPasse, P.passe.length, Math.min(P.passe.length - 1, jf)); if (js < 0) return false; this.occPasse[js] = o; this.occFour[jf] = null; o.phase = 'main'; o.etapeC = 'cuit'; a.etapes[1].va = this.lieuPasseN(js); return true; } },
      { va: null },
      { fait: () => T.dressage * vite / v(), anim: 'dresser', debut: () => { o.phase = 'passe'; o.idx = js; o.prog = 0; }, prog: (p) => { o.prog = p; }, fin: () => this.platPret(o, js) },
    ];
  }
  platPret(o, js) {
    const s = this.s; o.etat = 'pret'; o.pris = null; s.stats.cuisines = (s.stats.cuisines || 0) + 1;
    const pos = this.P.passe[js];
    if (o.annule && !this.recycler(o)) return;
    if (o.type === 'geante') {
      this.jeter(o); const g = this.geante; if (!g) return;
      const v = Math.round(eco.prixPlat(s, o.plat) * eco.multVentes(s) * C.geante.x * o.mult); this.gagner(v); g.fait++;
      this.emettre('geantePlat', { x: pos.x, z: pos.z, plat: o.plat, montant: v }); if (g.fait >= g.n) this.finGeante(true); return;
    }
    this.emettre('pret', { o, x: pos.x, z: pos.z });
  }
  // Le client est parti : son plat sert à quelqu'un d'autre, sinon le chat se régale.
  recycler(o) {
    const autre = o.type === 'salle' && this.commandes.find((q) => q !== o && q.type === 'salle' && q.plat === o.plat && q.etat === 'attente' && !q.annule);
    if (!autre) { this.jeter(o); return false; }
    o.client = autre.client; o.client.commande = o; o.annule = false; this.commandes.splice(this.commandes.indexOf(autre), 1); return true;
  }
  jeter(o) { const j = this.occPasse.indexOf(o); if (j >= 0) this.occPasse[j] = null; const i = this.commandes.indexOf(o); if (i >= 0) this.commandes.splice(i, 1); }
  travailCommande(a, c) {
    c.pris = a; const l = a.role === 'heros' ? this.lieuCaisse() : this.lieuCaisseServ();
    a.etapes = [{ va: l }, { fait: () => T.commande / this.vitesse(a.role) * (this.s.tuto ? 1 : 0.4), anim: 'noter', fin: () => this.prendreCommande(c) }];
  }
  travailService(a, o) {
    o.pris = a; const js = this.occPasse.indexOf(o);
    a.etapes = [
      { va: this.lieuPasseS(js) },
      { fait: () => 0.18, anim: 'prendre', fin: () => { this.occPasse[js] = null; o.phase = 'main'; o.etapeC = 'plat'; o.par = a; o.service = true; } },
      { va: this.lieuServir(o.client.place) },
      { attend: () => o.client.etat !== 'versTable' },
      { fait: () => T.service / this.vitesse(a.role), anim: 'poser', fin: () => { this.servir(o); } },
    ];
  }
  travailLivraison(a, o) {
    o.pris = a; const js = this.occPasse.indexOf(o), P = this.P, zr = P.zRue - 0.7, v = C.vitesses.scooter * (1 + this.s.objets.livreur.l * 0.02), park = P.scooters[a.i];
    a.etapes = [
      { va: this.lieuPasseS(js) },
      { fait: () => 0.2, anim: 'prendre', fin: () => { this.occPasse[js] = null; o.phase = 'main'; o.etapeC = 'plat'; o.par = a; } },
      { va: this.lieuScooter(a.i) },
      { fait: () => 0.35, anim: 'prendre', fin: () => { o.phase = 'sac'; a.roule = true; a.px = park.x; a.pz = park.z; this.emettre('scooter', { x: a.px, z: a.pz }); } },
      { trace: [{ x: park.x - 2.5, z: zr }, { x: P.rueG - 8, z: zr }], v, dir: -Math.PI / 2 },
      { fait: () => T.livraison / (1 + this.s.objets.livreur.l * 0.03), anim: 'conduit', debut: () => { a.cache = true; }, fin: () => { a.cache = false; a.px = P.rueD + 8; a.pz = zr; } },
      { trace: [{ x: park.x + 2.5, z: zr }, { x: park.x, z: park.z }], v, dir: -Math.PI / 2 },
      { fait: () => 0.2, anim: 'conduit', fin: () => { a.roule = false; const l = this.lieuScooter(a.i); a.px = l.x; a.pz = l.z; a.lieu = l; a.vers = 0; this.livre(o, a); } },
    ];
  }
  livre(o, a) {
    const s = this.s, i = this.commandes.indexOf(o); if (i >= 0) this.commandes.splice(i, 1); a.commande = null;
    const v = Math.round(eco.prixPlat(s, o.plat) * eco.multVentes(s) * o.mult * C.livraisonPrix * (1 + s.objets.livreur.l * C.objets.livreur.bonus) * this.multMoment(o.plat));
    this.gagner(v); s.stats.livres++; s.renommee += C.renommee.livraison; this.fenetre.push(this.t);
    this.emettre('livre', { x: a.px, z: a.pz, montant: v });
  }
  libre(occ, n, pref = 0) { if (pref !== undefined && pref < n && !occ[pref]) return pref; for (let i = 0; i < n; i++) if (!occ[i]) return i; return -1; }

  majEmploye(a, dt) {
    if (a.etapes.length) {
      const e = a.etapes[0];
      if ('va' in e || e.trace) {
        if (!e.ok) { e.ok = 1; if (e.trace) this.tracer(a, e.trace, e.v, e.dir); else this.aller(a, e.va, this.pas(a.role)); }
        a.anim = a.roule ? 'conduit' : 'marche';
        if (this.bouger(a, dt)) a.etapes.shift();
      } else if (e.attend) { a.anim = 'repos'; if (e.attend()) a.etapes.shift(); }
      else {
        if (!e.ok) { e.ok = 1; e.t = 0; e.debut?.(); e.d = Math.max(0.05, e.fait()); }
        a.anim = e.anim; e.t += dt; a.prog = Math.min(1, e.t / e.d); e.prog?.(a.prog);
        if (e.t >= e.d) { a.etapes.shift(); e.fin?.(); }
      }
      a.inactif = 0; return;
    }
    // Rien à faire : on cherche du travail.
    if (a.chemin) this.bouger(a, dt);
    a.anim = a.chemin ? 'marche' : 'repos'; a.inactif = (a.inactif || 0) + dt;
    if (a.role === 'cuisinier') { const o = this.aCuisiner(); if (o) return this.travailCuisine(a, o); }
    else if (a.role === 'serveur') {
      const c = this.clientEnCaisse(), o = this.aServir(), pc = c && !c.pris && this.placeLibre() >= 0;
      const qqn = this.equipe.some((b) => b !== a && b.etapes.length && b.etapes.some((e) => e.anim === 'noter'));
      if (pc && (!qqn && (!o || a.i === 0 || this.file.length > 3))) return this.travailCommande(a, c);
      if (o) return this.travailService(a, o);
      if (pc) return this.travailCommande(a, c);
    } else if (a.role === 'livreur') {
      if (!a.commande && this.aCuisinerN() < Math.max(2, this.s.objets.cuisinier.n) && this.s.objets.cuisinier.n) { a.commande = this.creerCommande('livraison', this.choisirPlat()); a.commande.livreur = a; }
      if (a.commande && a.commande.etat === 'pret') return this.travailLivraison(a, a.commande);
      return;
    } else if (a.role === 'heros') {
      if (this.actionSuivante) { const k = !this.s.tuto ? null : this.actionPossible() === 'servir' ? 'servir' : this.actionSuivante; this.actionSuivante = null; if (this.agirHeros(k)) return; }
      if (a.inactif > 1.2 && !a.chemin && a.lieu !== a.maison) { a.maison = this.lieuCaisse(); this.aller(a, a.maison, this.pas('heros')); }
      return;
    }
    if (a.inactif > 0.7 && a.repos && a.lieu !== a.repos && !a.chemin) this.aller(a, a.repos, this.pas(a.role));
  }
  aCuisinerN() { let n = 0; for (const o of this.commandes) if (o.etat === 'attente') n++; return n; }
  aCuisiner() {
    if (this.libre(this.occPlan, this.s.objets.plan.n) < 0) return null;
    let m = null; for (const o of this.commandes) if (o.etat === 'attente' && !o.pris && (!m || o.prio > m.prio || (o.prio === m.prio && o.t < m.t))) m = o;
    return m;
  }
  aServir() { let m = null; for (const o of this.commandes) if (o.etat === 'pret' && !o.pris && o.type === 'salle' && !o.annule && o.client.etat !== 'part' && (!m || o.prio > m.prio || (o.prio === m.prio && o.t < m.t))) m = o; return m; }

  // ---------------------------------------------------------------- actions du joueur
  actionPossible() {
    if (this.aServir()) return 'servir';
    const c = this.clientEnCaisse(); if (c && !c.pris && this.placeLibre() >= 0) return 'commande';
    if (this.aCuisiner()) return 'cuisiner';
    return null;
  }
  agirHeros(k) {
    const a = this.heros; if (a.etapes.length) return false;
    a.chemin = null; if (a.lieu) { /* reprend de là où il est */ }
    if (k === 'servir') { const o = this.aServir(); if (o) { this.travailService(a, o); return true; } }
    if (k === 'commande') { const c = this.clientEnCaisse(); if (c && !c.pris && this.placeLibre() >= 0) { this.travailCommande(a, c); return true; } }
    if (k === 'cuisiner') { const o = this.aCuisiner(); if (o) { this.travailCuisine(a, o); return true; } }
    return false;
  }
  // Le gros bouton : fait la prochaine chose utile, sinon encourage l'équipe.
  agir() {
    const a = this.heros, k = this.actionPossible();
    if (a.etapes.length || a.chemin) { if (a.etapes.length) { this.actionSuivante = k || 'cuisiner'; if (k) return 'note'; } }
    if (!a.etapes.length && k) { if (a.chemin) { a.chemin = null; a.lieu = this.herosLieu(); } if (this.agirHeros(k)) return k; }
    if (this.auto() && this.encRecharge <= 0) { this.encTemps = C.encourager.duree; this.encRecharge = C.encourager.recharge; this.emettre('encourager', { x: a.x, z: a.z }); return 'encourager'; }
    return null;
  }
  herosLieu() { const a = this.heros, P = this.P; return a.pz < P.zB ? this.cuis(a.px, a.pz) : { x: a.px, z: a.pz, noeuds: this.voisinsService(a.px) }; }
  flamber(o) {
    if (!o || o.flambee !== 1 || o.phase !== 'four') return false;
    o.flambee = 2; o.mult = C.flambee.x; const s = this.s; s.stats.flambees++; const p = this.P.fours[o.idx];
    this.emettre('flambee', { o, x: p.x, z: p.z }); return true;
  }
  toucherClient(c) { // « chouchouter » un client : il devient prioritaire et reprend patience
    if (c.cheri || c.etat === 'part' || c.etat === 'mange') return false;
    c.cheri = true; c.patience = Math.min(c.patienceMax, c.patience + c.patienceMax * 0.3); if (c.commande) c.commande.prio = 2;
    this.emettre('cheri', { client: c, x: c.x, z: c.z }); return true;
  }

  // ---------------------------------------------------------------- achats
  peut(c) { return this.s.argent >= c; }
  payer(c) { if (this.s.argent < c) return false; this.s.argent -= c; this.s.stats.achats++; return true; }
  acheterUnite(k) {
    const s = this.s; if (s.objets[k].n >= eco.maxUnites(s, k) || !this.payer(eco.coutUnite(s, k))) return false;
    s.objets[k].n++; this.synchroEquipe(); this.emettre('achat', { quoi: k, unite: true, i: s.objets[k].n - 1 }); return true;
  }
  acheterNiveau(k) {
    const s = this.s; if (s.objets[k].l >= eco.maxNiveau(s) || !this.payer(eco.coutNiveau(s, k))) return false;
    s.objets[k].l++; this.emettre('achat', { quoi: k, niveau: s.objets[k].l }); return true;
  }
  platsDispo() { const s = this.s, p = C.pays[s.pays].id; return [...C.plats, ...C.platsLocaux.filter((l) => l.pays === p)].filter((q) => q.etape <= s.etape).sort((a, b) => a.prix - b.prix); }
  acheterPlat(id) {
    const s = this.s, p = TOUS_PLATS[id];
    if (s.plats[id] !== undefined || p.etape > s.etape || p.secret || !this.payer(eco.coutPlat(s, id))) return false;
    s.plats[id] = 0; const neuf = !s.livre[id]; s.livre[id] = 1; s.stats.plats++; this.emettre('plat', { plat: id, neuf }); return true;
  }
  ameliorerPlat(id) {
    const s = this.s; if (s.plats[id] === undefined || s.plats[id] >= C.platNiveauMax || !this.payer(eco.coutNiveauPlat(s, id))) return false;
    s.plats[id]++; this.emettre('achat', { quoi: 'plat', plat: id, niveau: s.plats[id] }); return true;
  }
  platsManquants() { const s = this.s; return C.plats.filter((p) => p.etape === s.etape && s.plats[p.id] === undefined); }
  peutAgrandir() { const s = this.s; return s.etape < 6 && !this.platsManquants().length && s.argent >= eco.coutEtape(s, s.etape + 1); }
  agrandir() {
    const s = this.s; if (!this.peutAgrandir() || !this.payer(eco.coutEtape(s, s.etape + 1))) return false;
    s.etape++; s.renommee += C.renommee.etape;
    s.objets.deco.n = Math.max(s.objets.deco.n, C.objets.deco.max[s.etape - 2]); // le déménagement offre les décorations manquantes
    const g = { pointe: this.pointe }; this.pret(); this.pointe = g.pointe; this.emettre('etape', { etape: s.etape }); return true;
  }
  peutVoyager(i) { const s = this.s; return s.etape === 6 && s.argent >= eco.coutVoyage(s, i) && eco.paysSuivants(s).includes(i); }
  voyager(i) {
    const s = this.s; if (!this.peutVoyager(i)) return false;
    const n = etatNeuf(), bonus = s.bonusPays * eco.bonusVoyage(s, i);
    for (const k of ['livre', 'secrets', 'essais', 'indices', 'etoiles', 'succes', 'coeurs', 'trophees', 'renommee', 'ligue', 'rivaux', 'stats', 'missions', 'missionSuiv', 'missionTour', 'missionsFaites', 'reglages', 'temps', 'heure', 'jourCadeau']) n[k] = s[k];
    n.pays = i; n.voyages = s.voyages + 1; n.bonusPays = bonus; n.finMonde = s.finMonde || i === C.pays.length - 1; n.stats.voyages++; n.tuto = 2; n.livre.hotdog = 1;
    n.minuteries.duel = 0; this.s = n; this.pret(); this.emettre('voyage', { pays: i, bonus }); return true;
  }

  // ---------------------------------------------------------------- laboratoire de recettes
  ingredientsDispo() { return C.ingredients.filter((i) => i.etape <= this.s.etape || this.s.voyages > 0); }
  essayer(l) {
    const s = this.s, cle = [...l].sort().join('+'), trouve = C.secrets.find((r) => [...r.combo].sort().join('+') === cle);
    if (trouve && !s.secrets.includes(trouve.id)) {
      s.secrets.push(trouve.id); s.livre[trouve.id] = 1; s.stats.secrets++; s.renommee += C.renommee.secret; s.essais[cle] = 3; this.emettre('secret', { recette: trouve }); return { ok: true, recette: trouve };
    }
    if (trouve) return { deja: true, recette: trouve };
    let m = 0; for (const r of C.secrets) if (!s.secrets.includes(r.id)) m = Math.max(m, r.combo.filter((x) => l.includes(x)).length);
    s.essais[cle] = m; return { bons: m };
  }

  // ---------------------------------------------------------------- événements
  finGeante(ok) {
    const g = this.geante, s = this.s; this.geante = null;
    for (const o of [...this.commandes]) if (o.type === 'geante') { if (o.etat === 'attente') this.commandes.splice(this.commandes.indexOf(o), 1); else o.annule = true; }
    if (ok) { const v = Math.max(50, Math.round(s.taux * C.geante.bonusSecondes)); this.gagner(v); s.stats.geantes++; s.renommee += C.renommee.geante; this.emettre('geanteFin', { ok, montant: v, n: g.n }); } else this.emettre('geanteFin', { ok, fait: g.fait, n: g.n });
  }
  accepterGeante() { if (!this.offre) return; const n = this.offre.n; this.offre = null; this.geante = { n, fait: 0, t: C.geante.temps, max: C.geante.temps, plat: this.carte()[0] }; this.emettre('geanteDebut', { n }); }
  refuserGeante() { this.offre = null; }
  classement() {
    const s = this.s, k = Math.pow(C.ligueX, s.ligue);
    const l = C.rivaux.map((r, i) => ({ ...r, points: Math.floor(s.rivaux[i]), i })); l.push({ moi: true, nom: 'Toi', points: Math.floor(s.renommee), couleur: '#e5432d' });
    l.sort((a, b) => b.points - a.points); l.k = k; return l;
  }
  rivalDevant() { const l = this.classement(), i = l.findIndex((x) => x.moi); return i > 0 ? l[i - 1] : l[1]; }
  parMinute() { return this.fenetre.length * 60 / Math.min(60, Math.max(15, this.t)); }
  peutDefier() { return this.s.etape >= C.duel.des && !this.duel && this.s.minuteries.duel <= 0; }
  defier() {
    if (!this.peutDefier()) return false; const r = this.rivalDevant();
    this.duel = { rival: r, moi: 0, lui: 0, but: Math.max(C.duel.minimum, Math.ceil(this.parMinute() * C.duel.exigence)), t: C.duel.duree, base: this.s.stats.servis + this.s.stats.livres, rythme: entre(0.85, 1.05) };
    this.emettre('duelDebut', { rival: r }); return true;
  }
  tick(dt) { // une fois par petite étape : minuteries et événements
    const s = this.s, M = s.minuteries, sp = C.clientsSpeciaux; s.temps += dt; s.heure = (s.heure + dt * 24 / C.dureeJour) % 24;
    for (const k in M) M[k] -= dt;
    this.affluence = Math.max(0, this.affluence - dt); this.encTemps = Math.max(0, this.encTemps - dt); this.encRecharge = Math.max(0, this.encRecharge - dt);
    while (this.fenetre.length && this.fenetre[0] < this.t - 60) this.fenetre.shift();
    // heure de pointe
    const h = C.heuresDePointe.find((q) => s.heure >= q.de && s.heure < q.a) || null;
    if (h !== this.pointe) { if (h && s.stats.servis > 5) { this.pointe = h; this.emettre('pointe', { nom: h.nom }); } else if (!h) this.pointe = null; }
    // clients
    this.tArrivee -= dt;
    if (this.tArrivee <= 0) {
      this.tArrivee = entre(0.6, 1.4) / this.tauxArrivee(); let type = 'normal';
      if (s.stats.servis >= 5) {
        if (M.critique <= 0 && this.file.length < this.P.file.length - 1) type = 'critique';
        else if (M.vip <= 0 && s.etape >= sp.vip.des) type = 'vip'; else if (M.habitue <= 0) type = 'habitue';
      }
      const c = this.arriver(type);
      if (c && type !== 'normal') { M[type] = entre(...sp[type].delai); this.emettre('special', { client: c, genre: type }); }
    }
    // commande géante
    if (this.offre) { this.offre.t -= dt; if (this.offre.t <= 0) this.offre = null; }
    else if (!this.geante && M.geante <= 0 && s.etape >= C.geante.des && this.auto()) { M.geante = entre(...C.geante.delai); this.offre = { n: C.geante.plats[s.etape - 1], t: 25 }; this.emettre('offre', { n: this.offre.n }); }
    if (this.geante) {
      const g = this.geante; g.t -= dt; const enCours = this.commandes.filter((o) => o.type === 'geante').length;
      if (g.t <= 0) this.finGeante(false); else if (enCours < Math.min(1 + this.s.objets.cuisinier.n * 0.6, g.n - g.fait)) { const o = this.creerCommande('geante', g.plat); o.prio = 1.5; }
    }
    // météo
    if (M.meteo <= 0) { M.meteo = entre(...C.meteo.delai); const l = C.meteo.types.filter((m) => m.id !== s.meteo); s.meteo = choix(l).id; this.emettre('meteo', { meteo: this.meteo() }); }
    // duel
    if (this.duel) {
      const d = this.duel; d.t -= dt; d.moi = s.stats.servis + s.stats.livres - d.base; d.lui = Math.min(d.but, d.but * (1 - Math.max(0, d.t) / C.duel.duree) * d.rythme * 1.02);
      if (d.moi >= d.but) { this.duel = null; M.duel = C.duel.recharge; s.stats.duels++; s.trophees++; s.renommee += C.renommee.duel; this.emettre('duelFin', { ok: true, rival: d.rival }); }
      else if (d.t <= 0) { this.duel = null; M.duel = C.duel.recharge * 0.5; this.emettre('duelFin', { ok: false, rival: d.rival, d }); }
    }
    // rivaux (ordinateur) et ligues
    const k = Math.pow(C.ligueX, s.ligue); C.rivaux.forEach((r, i) => { s.rivaux[i] += r.vitesse * k * dt / 60; });
    if (s.renommee > Math.max(...s.rivaux) && this.t > 5) {
      s.ligue++; const k2 = Math.pow(C.ligueX, s.ligue); s.rivaux = C.rivaux.map((r) => s.renommee + r.depart * k2); this.emettre('ligue', { ligue: s.ligue });
    }
    this.majChat(dt);
    // revenu moyen
    this.tSec += dt; if (this.tSec >= 1) { const a = s.taux < 1 ? 0.06 : 0.02; s.taux += (this.gagneSec / this.tSec - s.taux) * a; this.gagneSec = 0; this.tSec = 0; this.verifier(); }
  }
  majChat(dt) {
    const s = this.s, M = s.minuteries, P = this.P;
    if (!this.chat) { if (s.temps > C.chat.premier && s.etape >= C.chat.des) { this.chat = this.agent('chat', { x: P.sortie.x, z: P.zf + 0.9, noeuds: ['out'] }); this.chat.pause = 0; if (!s.chatVu) { s.chatVu = 1; this.emettre('chatArrive', {}); } } return; }
    const c = this.chat; c.calin = Math.max(0, (c.calin || 0) - dt);
    if (this.bouger(c, dt)) {
      c.anim = 'chatAssis'; c.pause -= dt;
      if (c.pause <= 0) { const l = Object.keys(P.N).filter((n) => n !== 'gk' && n !== 'gs'), n = choix(l); if (P.N[n].x !== c.px || P.N[n].z !== c.pz) { this.aller(c, { x: P.N[n].x + entre(-0.3, 0.3), z: P.N[n].z + entre(-0.2, 0.2), noeuds: [n], via: P.N[n] }, 1.5); c.pause = entre(4, 11); } }
    } else c.anim = 'chatMarche';
    if (!c.cadeau && M.chat <= 0) { M.chat = entre(...C.chat.delai); c.cadeau = true; this.emettre('chatCadeau', {}); }
  }
  caresser() {
    const s = this.s, c = this.chat; if (!c || c.calin > 0) return null; c.calin = 6; s.stats.caresses++; c.pause = 2.5; c.chemin = null; c.lieu = null; c.lieu = this.pointProche(c);
    this.clients.forEach((q) => { q.patience = Math.min(q.patienceMax, q.patience + q.patienceMax * 0.2); });
    let r = { simple: true };
    if (c.cadeau) {
      c.cadeau = false; const dispo = this.ingredientsDispo().map((i) => i.id);
      const cible = C.secrets.find((q) => !s.secrets.includes(q.id) && !s.indices[q.id] && q.combo.every((i) => dispo.includes(i)));
      if (cible && R() < 0.6) { s.indices[cible.id] = choix(cible.combo); r = { indice: cible, ingredient: s.indices[cible.id] }; } else { const v = Math.max(15, Math.round(s.taux * C.chat.cadeauSecondes)); this.gagner(v); r = { montant: v }; }
    }
    this.emettre('chat', { ...r, x: c.x, z: c.z }); return r;
  }
  pointProche(c) { const P = this.P; let m = null, d = 1e9; for (const n in P.N) { if (n === 'gk') continue; const q = Math.hypot(P.N[n].x - c.px, P.N[n].z - c.pz); if (q < d) { d = q; m = n; } } return { x: c.px, z: c.pz, via: P.N[m], noeuds: [m] }; }

  // ---------------------------------------------------------------- missions, succès, objectif
  completerMissions() {
    const s = this.s;
    while (s.missions.length < 3) {
      const m = C.missions[s.missionSuiv]; if (s.missions.some((q) => q.i === s.missionSuiv)) break;
      const n = Math.max(1, Math.round(m.n * Math.pow(C.missionsBoucle, s.missionTour))); let base = m.abs ? 0 : s.stats[m.s];
      let cible = n; if (m.s === 'secrets') { cible = Math.min(n, C.secrets.length - s.stats.secrets); }
      s.missionSuiv++; if (s.missionSuiv >= C.missions.length) { s.missionSuiv = 0; s.missionTour++; }
      if (cible <= 0 || (m.abs && s.stats[m.s] >= n)) continue;
      s.missions.push({ i: s.missionSuiv === 0 ? C.missions.length - 1 : s.missionSuiv - 1, n: cible, base });
    }
  }
  missionInfo(m) {
    const d = C.missions[m.i], s = this.s, v = Math.min(m.n, (d.abs ? s.serie : s.stats[d.s]) - m.base), max = d.abs ? Math.min(m.n, Math.max(v, s.stats.maxSerie >= m.n ? m.n : v)) : v;
    return { texte: d.t.replace('{n}', eco.format(m.n)), v: Math.max(0, max), n: m.n, fini: max >= m.n, gain: Math.max(d.min * Math.pow(6, s.missionTour), Math.round(s.taux * d.gain)) };
  }
  reclamer(j) {
    const s = this.s, m = s.missions[j]; if (!m) return false; const i = this.missionInfo(m); if (!i.fini) return false;
    s.missions.splice(j, 1); s.missionsFaites++; this.gagner(i.gain); this.completerMissions(); this.emettre('mission', { montant: i.gain, texte: i.texte }); return true;
  }
  verifier() {
    const s = this.s;
    for (const a of C.succes) if (!s.succes[a.id] && s.stats[a.s] >= a.n) { s.succes[a.id] = 1; this.emettre('succes', { succes: a }); }
    if (!this.missionsVues) this.missionsVues = {};
    s.missions.forEach((m) => { const cle = m.i + ':' + s.missionsFaites; if (this.missionInfo(m).fini && !this.missionsVues[m.i + ':' + m.base]) { this.missionsVues[m.i + ':' + m.base] = cle; this.emettre('missionPrete', {}); } });
  }
  // Tout ce qu'on peut acheter maintenant, du moins cher au plus cher.
  achats() {
    const s = this.s, l = [];
    for (const k in C.objets) {
      const o = C.objets[k];
      if (s.objets[k].n < eco.maxUnites(s, k)) l.push({ t: 'unite', k, cout: eco.coutUnite(s, k), nom: k === 'deco' ? C.decorations[s.objets.deco.n] : `${k === 'cuisinier' || k === 'serveur' || k === 'livreur' ? 'Embaucher' : 'Acheter'} ${o.unite}` });
      if (s.objets[k].l < eco.maxNiveau(s) && (s.objets[k].n > 0 || k === 'deco')) l.push({ t: 'niveau', k, cout: eco.coutNiveau(s, k), nom: `${o.nom} niveau ${s.objets[k].l + 1}` });
    }
    for (const p of this.platsDispo()) {
      if (s.plats[p.id] === undefined) l.push({ t: 'plat', k: p.id, cout: eco.coutPlat(s, p.id), nom: `Nouveau plat : ${p.nom}` });
    }
    const carte = this.carte(); for (const id of carte) if (!TOUS_PLATS[id].secret && s.plats[id] < C.platNiveauMax) l.push({ t: 'recette', k: id, cout: eco.coutNiveauPlat(s, id), nom: `${TOUS_PLATS[id].nom} niveau ${s.plats[id] + 1}` });
    return l.sort((a, b) => a.cout - b.cout);
  }
  // Achète tout ce qui est abordable, du moins cher au plus cher. Avec « essai », ne fait que compter.
  toutAcheter(genre, essai) {
    const s = this.s, o = {}; for (const k in s.objets) o[k] = { ...s.objets[k] }; const f = { ...s, objets: o, plats: { ...s.plats } }, l = [], ids = this.carte().filter((id) => !TOUS_PLATS[id].secret && s.plats[id] !== undefined); let total = 0;
    while (l.length < 200) {
      let m = null; const voir = (t, k, cout) => { if (!m || cout < m.cout) m = { t, k, cout }; };
      if (genre === 'carte') { for (const id of ids) if (f.plats[id] < C.platNiveauMax) voir('recette', id, eco.coutNiveauPlat(f, id)); }
      else for (const k in o) { if (o[k].n < eco.maxUnites(f, k)) voir('unite', k, eco.coutUnite(f, k)); if (o[k].l < eco.maxNiveau(f) && (o[k].n > 0 || k === 'deco')) voir('niveau', k, eco.coutNiveau(f, k)); }
      if (!m || total + m.cout > s.argent) break; total += m.cout; l.push(m); if (m.t === 'recette') f.plats[m.k]++; else if (m.t === 'unite') o[m.k].n++; else o[m.k].l++;
    }
    let n = l.length; if (!essai) { n = 0; for (const a of l) if (this.acheter(a)) n++; } return { n, cout: total };
  }
  // Un petit cadeau par jour. La date vient de l'interface pour que le moteur reste indépendant.
  cadeauPret(jour) { return this.s.jourCadeau !== jour && this.s.stats.servis >= C.cadeauDuJour.apresClients; }
  prendreCadeau(jour) { if (!this.cadeauPret(jour)) return 0; this.s.jourCadeau = jour; const v = Math.max(C.cadeauDuJour.minimum, Math.round(this.s.taux * C.cadeauDuJour.secondes)); this.gagner(v); return v; }
  acheter(a) { return a.t === 'unite' ? this.acheterUnite(a.k) : a.t === 'niveau' ? this.acheterNiveau(a.k) : a.t === 'plat' ? this.acheterPlat(a.k) : a.t === 'recette' ? this.ameliorerPlat(a.k) : a.t === 'etape' ? this.agrandir() : false; }
  objectif() {
    const s = this.s, l = this.achats(), o = s.objets, trouve = (t, k) => l.find((a) => a.t === t && (!k || a.k === k));
    if (o.four.l === 0) return trouve('niveau', 'four');
    if (!o.cuisinier.n) return trouve('unite', 'cuisinier');
    if (!o.serveur.n) return trouve('unite', 'serveur');
    if (s.etape < 6 && !this.platsManquants().length) { const c = eco.coutEtape(s, s.etape + 1); if (s.argent >= c * 0.4) return { t: 'etape', k: s.etape + 1, cout: c, nom: `Agrandir : ${C.etapes[s.etape].nom}` }; }
    const plats = l.filter((a) => a.t === 'plat'), autres = l.filter((a) => a.t === 'unite'), moins = l[0];
    const c = [plats[0], autres[0]].filter(Boolean).sort((a, b) => a.cout - b.cout)[0];
    if (c && moins && moins.cout < c.cout * 0.35 && s.argent < c.cout * 0.5) return moins;
    return c || moins || (s.etape < 6 ? { t: 'etape', k: s.etape + 1, cout: eco.coutEtape(s, s.etape + 1), nom: `Agrandir : ${C.etapes[s.etape].nom}` } : null);
  }

  // ---------------------------------------------------------------- hors ligne et boucle
  horsLigne(maintenant) {
    const s = this.s; if (!s.dernier) return null;
    const sec = Math.min(C.horsLigne.heuresMax * 3600, Math.max(0, (maintenant - s.dernier) / 1000));
    if (sec < C.horsLigne.minimumSecondes || !this.auto()) return null;
    const v = Math.floor(sec * s.taux * C.horsLigne.rendement); return v > 0 ? { sec, montant: v, plein: sec >= C.horsLigne.heuresMax * 3600 } : null;
  }
  avancer(dt) {
    dt = Math.min(dt, 0.25);
    while (dt > 1e-6) {
      const d = Math.min(dt, 0.05); dt -= d; this.t += d; this.tick(d);
      for (const c of [...this.clients]) this.majClient(c, d);
      for (const a of this.equipe) this.majEmploye(a, d);
      this.eviter(d);
      if (this.clients.some((c) => c.fini)) this.clients = this.clients.filter((c) => !c.fini);
    }
  }
}
