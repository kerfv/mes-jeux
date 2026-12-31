// Toutes les images du jeu sont peintes ici, au pinceau, par le navigateur : aucun fichier image à charger.
import * as THREE from 'three';
import { graine, choix, mix } from '../hasard.js';

const toile = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const ctx2 = (c) => c.getContext('2d', { willReadFrequently: true });
export const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const melange = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const gris = (v, a = 1) => css([v, v, v], a);

// Répète un dessin de l'autre côté quand il dépasse, pour que la texture se raccorde.
function raccord(g, n, x, y, r, f) {
  for (const dx of [0, -n, n]) for (const dy of [0, -n, n]) {
    if (x + dx > -r && x + dx < n + r && y + dy > -r && y + dy < n + r) { g.save(); g.translate(x + dx, y + dy); f(g); g.restore(); }
  }
}
function trait(g, n, x, y, l, e, a, c) {
  raccord(g, n, x, y, l, () => { g.rotate(a); g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, l / 2, e / 2, 0, 0, 7); g.fill(); });
}

// ---------- Sol : trois matières rangées dans rouge (herbe), vert (terre), bleu (roche) + un bruit dans l'alpha ----------
export function textureSol(taille) {
  const n = taille, r = graine(5), k = n / 512, out = new Uint8Array(n * n * 4);
  const couche = (peint, fond) => { const c = toile(n), g = ctx2(c); g.fillStyle = gris(fond); g.fillRect(0, 0, n, n); peint(g); return g.getImageData(0, 0, n, n).data; };
  const herbe = couche((g) => {
    for (let i = 0; i < 90; i++) trait(g, n, r() * n, r() * n, (60 + r() * 110) * k, (30 + r() * 50) * k, r() * 3, gris(90 + r() * 90, 0.16));
    for (let i = 0; i < 5200; i++) { const v = 70 + r() * 165; trait(g, n, r() * n, r() * n, (7 + r() * 17) * k, (1.6 + r() * 2.4) * k, 1.57 + (r() - 0.5) * 1.5, gris(v, 0.42)); }
    for (let i = 0; i < 260; i++) trait(g, n, r() * n, r() * n, 4 * k, 3 * k, 0, gris(245, 0.5));
  }, 126);
  const terre = couche((g) => {
    for (let i = 0; i < 120; i++) trait(g, n, r() * n, r() * n, (90 + r() * 200) * k, (12 + r() * 30) * k, 1.57 + (r() - 0.5) * 0.25, gris(80 + r() * 110, 0.2));
    for (let i = 0; i < 2600; i++) trait(g, n, r() * n, r() * n, (8 + r() * 34) * k, (2 + r() * 6) * k, 1.57 + (r() - 0.5) * 0.4, gris(60 + r() * 150, 0.24));
    for (let i = 0; i < 520; i++) { const x = r() * n, y = r() * n, t = (1.5 + Math.pow(r(), 3) * 6) * k; trait(g, n, x + k, y + 2 * k, t * 1.3, t, 0, gris(50, 0.5)); trait(g, n, x, y, t * 1.2, t * 0.85, r(), gris(150 + r() * 80, 0.75)); }
  }, 128);
  const roche = couche((g) => {
    for (let i = 0; i < 500; i++) trait(g, n, r() * n, r() * n, (20 + r() * 80) * k, (8 + r() * 26) * k, 0.4 + (r() - 0.5) * 0.9, gris(70 + r() * 140, 0.3));
    for (let i = 0; i < 160; i++) trait(g, n, r() * n, r() * n, (30 + r() * 80) * k, 2.4 * k, 0.5 + (r() - 0.5) * 1.6, gris(40, 0.5));
  }, 132);
  const bruit = couche((g) => {
    for (let i = 0; i < 260; i++) { const t = (24 + r() * 90) * k; trait(g, n, r() * n, r() * n, t, t * (0.5 + r() * 0.5), r() * 3, gris(r() > 0.5 ? 235 : 20, 0.13)); }
    for (let i = 0; i < 2600; i++) { const t = (4 + r() * 13) * k; trait(g, n, r() * n, r() * n, t, t * 0.6, r() * 3, gris(r() > 0.5 ? 245 : 10, 0.16)); }
  }, 128);
  for (let i = 0; i < n * n * 4; i += 4) { out[i] = herbe[i]; out[i + 1] = terre[i]; out[i + 2] = roche[i]; out[i + 3] = bruit[i]; }
  const t = new THREE.DataTexture(out, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

// ---------- Feuillages découpés ----------
function decoupe(c, anis = 4) {
  // Étale la couleur sous les pixels vides : évite les liserés sombres au bord des feuilles.
  const g = ctx2(c), w = c.width, h = c.height, im = g.getImageData(0, 0, w, h), d = im.data;
  let R = 0, V = 0, B = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { R += d[i]; V += d[i + 1]; B += d[i + 2]; n++; }
  R /= n; V /= n; B /= n;
  const out = new Uint8Array(d.length);
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3] / 255; out[i] = d[i] * a + R * (1 - a); out[i + 1] = d[i + 1] * a + V * (1 - a); out[i + 2] = d[i + 2] * a + B * (1 - a); out[i + 3] = d[i + 3];
  }
  const t = new THREE.DataTexture(out, w, h, THREE.RGBAFormat); t.flipY = false;
  t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = anis; t.needsUpdate = true;
  return t;
}
// Branche de sapin : v = 0 au tronc (haut de l'image), v = 1 au bout.
export function brancheSapin(a, b, neige) {
  const c = toile(256, 512), g = ctx2(c), r = graine(3), A = rgb(a), Bb = rgb(b);
  g.translate(128, 0); g.lineCap = 'round';
  const touffe = (x0, y0, x1, y1, l, clair) => {
    const n = 20, an = Math.atan2(y1 - y0, x1 - x0);
    for (let i = 0; i < n; i++) {
      const t = i / n, x = mix(x0, x1, t), y = mix(y0, y1, t), q = l * (1.05 - 0.55 * t);
      for (const s of [-1, 1]) {
        const w = an + s * (0.62 + r() * 0.35);
        g.strokeStyle = css(melange(A, Bb, Math.min(1, clair * 0.6 + r() * 0.5 + (s < 0 ? 0.12 : 0)))); g.lineWidth = 3 + r() * 2.2;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(w) * q, y + Math.sin(w) * q); g.stroke();
      }
    }
  };
  g.strokeStyle = '#4a3524'; g.lineWidth = 8; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 470); g.stroke();
  for (let i = 0; i < 13; i++) {
    const t = i / 13, y = 26 + t * 410, l = (108 * Math.pow(1 - t, 0.7) + 16) * (0.5 + r() * 0.62);
    for (const s of [-1, 1]) if (r() > 0.1) touffe(0, y + r() * 14, s * l, y + l * (0.55 + r() * 0.5), 13 + 4 * (1 - t), t * 0.7 + r() * 0.3);
  }
  touffe(0, 400, 0, 500, 16, 1);
  if (neige) for (let i = 0; i < 260; i++) { const t = r(), y = 20 + t * 440, l = 100 * (1 - t) + 10; g.fillStyle = `rgba(238,245,255,${0.55 + r() * 0.4})`; g.globalCompositeOperation = 'source-atop'; g.beginPath(); g.ellipse((r() * 2 - 1) * l, y + r() * 40, 9 + r() * 15, 4 + r() * 6, 0.5, 0, 7); g.fill(); }
  return decoupe(c);
}
// Bouquet de feuilles rondes (érable, cerisier, olivier…).
export function bouquet(a, b, forme = 1) {
  const c = toile(256), g = ctx2(c), r = graine(9), A = rgb(a), Bb = rgb(b);
  for (let i = 0; i < 330; i++) {
    const t = i / 330, q = Math.sqrt(r()) * 112 * (0.75 + 0.25 * r()), w = r() * 6.28, x = 128 + Math.cos(w) * q, y = 128 + Math.sin(w) * q;
    const l = 7 + r() * 8; g.save(); g.translate(x, y); g.rotate(r() * 6.28);
    g.fillStyle = css(melange(melange(A, [20, 24, 18], 0.45 * (1 - t)), Bb, t * (0.35 + r() * 0.65)));
    g.beginPath(); g.ellipse(0, 0, l * (forme > 1 ? 1.5 : 1.05), l * (forme > 1 ? 0.42 : 0.72), 0, 0, 7); g.fill(); g.restore();
  }
  return decoupe(c);
}
export function palme(a, b) {
  const c = toile(128, 512), g = ctx2(c), r = graine(4), A = rgb(a), Bb = rgb(b);
  g.strokeStyle = css(melange(A, Bb, 0.7)); g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 500); g.stroke();
  for (let i = 0; i < 74; i++) { const t = i / 74, y = 20 + t * 460, l = 58 * Math.sin(Math.min(1, t * 1.25 + 0.22) * Math.PI * 0.86) + 8; for (const s of [-1, 1]) { g.strokeStyle = css(melange(A, Bb, r())); g.lineWidth = 4.5; g.beginPath(); g.moveTo(64, y); g.quadraticCurveTo(64 + s * l * 0.6, y + 6, 64 + s * l, y + 24 + r() * 8); g.stroke(); } }
  return decoupe(c);
}
// Touffe d'herbe, fleurs en épi, petites fleurs : trois cases côte à côte dans une seule image.
export function herbes() {
  const c = toile(768, 256), g = ctx2(c), r = graine(21); g.lineCap = 'round';
  for (let i = 0; i < 78; i++) { // herbe (blanche : la couleur vient de chaque touffe)
    const x = 128 + (r() - 0.5) * 120, h = 90 + r() * 150, p = (x - 128) * 0.9 + (r() - 0.5) * 60, v = 130 + r() * 125;
    g.strokeStyle = gris(v); g.lineWidth = 3.4 + r() * 3; g.beginPath(); g.moveTo(x, 256); g.quadraticCurveTo(x + p * 0.2, 256 - h * 0.6, x + p, 256 - h); g.stroke();
  }
  for (let k = 0; k < 6; k++) { // épis fleuris
    const x = 296 + k * 36 + r() * 12, h = 150 + r() * 90, p = (r() - 0.5) * 36;
    g.strokeStyle = 'rgb(96,120,58)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, 256); g.quadraticCurveTo(x, 256 - h * 0.5, x + p, 256 - h); g.stroke();
    for (let i = 0; i < 44; i++) { const t = 0.36 + 0.62 * (i / 44), y = 256 - h * t, l = 13 * (1.12 - t) + 4; g.fillStyle = gris(185 + r() * 70); g.beginPath(); g.ellipse(x + p * t * t + (r() - 0.5) * l * 2, y, 6 * (1.25 - t) + 2, 5 * (1.25 - t) + 2, r() * 3, 0, 7); g.fill(); }
    for (let i = 0; i < 8; i++) { g.strokeStyle = 'rgb(104,132,62)'; g.lineWidth = 5; const y = 256 - h * 0.33 * r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 50, y - 24); g.stroke(); }
  }
  for (let k = 0; k < 13; k++) { // petites fleurs
    const x = 536 + r() * 208, h = 60 + r() * 130; g.strokeStyle = 'rgb(104,128,60)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 256); g.lineTo(x + 5, 256 - h); g.stroke();
    for (let i = 0; i < 6; i++) { const w = i * 1.05; g.fillStyle = gris(230 + r() * 25); g.beginPath(); g.ellipse(x + 5 + Math.cos(w) * 7, 256 - h + Math.sin(w) * 6, 7, 5, w, 0, 7); g.fill(); }
    g.fillStyle = 'rgb(240,200,90)'; g.beginPath(); g.arc(x + 5, 256 - h, 4, 0, 7); g.fill();
  }
  return decoupe(c);
}

// ---------- Façades : une pile de textures, une par matière ----------
// ECH : taille réelle (en mètres) d'un carreau de chaque matière.
export const M = { crepi: 0, fenetre: 1, grande: 2, arcade: 3, toit: 4, toit2: 5, jardin: 6, pave: 7, boutique: 8, bois: 9, pierre: 10, paroi: 11 };
export const ECH = [[8, 8], [6, 6.4], [9, 9.6], [14, 24], [5, 5], [5, 5], [9, 9], [3.3, 3.3], [6, 3.6], [4, 4], [7, 7], [26, 30]];

export function pileFacades(ville, taille) {
  const n = taille, k = n / 256, nb = ECH.length, data = new Uint8Array(n * n * 4 * nb), r = graine(17);
  const c = toile(n), g = ctx2(c), v = toile(n), q = ctx2(v);
  const base = (val) => { g.fillStyle = gris(val); g.fillRect(0, 0, n, n); q.fillStyle = '#000'; q.fillRect(0, 0, n, n); };
  const rect = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x * k, y * k, w * k, h * k); };
  const taches = (nbt, a, b, op, l = 40, e = 14, ang = 0, va = 3) => { for (let i = 0; i < nbt; i++) trait(g, n, r() * n, r() * n, (l * 0.4 + r() * l) * k, (e * 0.4 + r() * e) * k, ang + (r() - 0.5) * va, gris(a + r() * (b - a), op)); };
  const range = (i) => {
    const a = g.getImageData(0, 0, n, n).data, b = q.getImageData(0, 0, n, n).data, o = i * n * n * 4;
    // La ligne du bas de la toile devient v = 0 : on retourne l'image.
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const s = (y * n + x) * 4, d = o + ((n - 1 - y) * n + x) * 4; data[d] = a[s]; data[d + 1] = a[s + 1]; data[d + 2] = a[s + 2]; data[d + 3] = b[s]; }
  };
  // Une vitre : sombre, avec un reflet de ciel en haut ; blanche dans le masque « lumière allumée ».
  const vitre = (x, y, w, h, arc = 0) => {
    const trace = (z) => { z.beginPath(); if (arc) { z.moveTo(x * k, (y + h) * k); z.lineTo(x * k, (y + arc) * k); z.quadraticCurveTo(x * k, y * k, (x + w / 2) * k, y * k); z.quadraticCurveTo((x + w) * k, y * k, (x + w) * k, (y + arc) * k); z.lineTo((x + w) * k, (y + h) * k); } else z.rect(x * k, y * k, w * k, h * k); z.closePath(); };
    const d = g.createLinearGradient(0, y * k, 0, (y + h) * k); d.addColorStop(0, 'rgb(104,116,128)'); d.addColorStop(0.45, 'rgb(46,52,60)'); d.addColorStop(1, 'rgb(34,36,42)');
    g.fillStyle = d; trace(g); g.fill(); q.fillStyle = '#fff'; trace(q); q.fill();
  };
  const barreau = (x, y, w, h, col = 'rgb(236,232,222)') => { rect(x, y, w, h, col); q.fillStyle = '#000'; q.fillRect(x * k, y * k, w * k, h * k); };
  const f = ville.fenetre;
  const fenetre = (x, y, w, h) => { // un seul dessin de fenêtre par ville, réutilisé partout
    const arc = f === 'arabe' ? h * 0.42 : f === 'grecque' ? 0 : 0;
    g.fillStyle = gris(60, 0.35); g.fillRect((x - 1) * k, (y + 2) * k, (w + 6) * k, (h + 3) * k);
    if (f === 'hublot') { g.fillStyle = gris(250); g.beginPath(); g.arc((x + w / 2) * k, (y + h / 2) * k, w * 0.62 * k, 0, 7); g.fill(); g.fillStyle = 'rgb(50,60,80)'; q.fillStyle = '#fff'; for (const z of [g, q]) { z.beginPath(); z.arc((x + w / 2) * k, (y + h / 2) * k, w * 0.45 * k, 0, 7); z.fill(); } return; }
    if (f === 'shoji') { rect(x - 4, y - 3, w + 8, h + 6, 'rgb(74,50,34)'); rect(x, y, w, h, 'rgb(238,230,208)'); q.fillStyle = '#fff'; q.fillRect(x * k, y * k, w * k, h * k); for (let i = 1; i < 4; i++) barreau(x + (w * i) / 4 - 0.8, y, 1.6, h, 'rgb(84,58,40)'); for (let i = 1; i < 3; i++) barreau(x, y + (h * i) / 3 - 0.8, w, 1.6, 'rgb(84,58,40)'); return; }
    const cadre = f === 'grecque' ? 'rgb(48,104,176)' : f === 'arabe' ? 'rgb(250,226,190)' : 'rgb(250,246,236)';
    if (arc) { g.fillStyle = cadre; g.beginPath(); g.moveTo((x - 3) * k, (y + h + 2) * k); g.lineTo((x - 3) * k, (y + arc) * k); g.quadraticCurveTo((x - 3) * k, (y - 5) * k, (x + w / 2) * k, (y - 5) * k); g.quadraticCurveTo((x + w + 3) * k, (y - 5) * k, (x + w + 3) * k, (y + arc) * k); g.lineTo((x + w + 3) * k, (y + h + 2) * k); g.fill(); } else rect(x - 3, y - 3, w + 6, h + 6, cadre);
    vitre(x, y, w, h, arc);
    if (f === 'arabe') { for (let i = 1; i < 4; i++) barreau(x + (w * i) / 4 - 0.7, y + arc * 0.5, 1.4, h, 'rgb(96,62,40)'); }
    else { barreau(x + w / 2 - 1, y, 2, h, cadre); barreau(x, y + h * (f === 'brique' ? 0.5 : 0.36), w, 2, cadre); }
    rect(x - 5, y + h + 3, w + 10, 4, gris(f === 'brique' ? 236 : 246)); // appui
    if (f === 'croisee' || f === 'grecque') { const vo = f === 'grecque' ? 'rgb(52,112,186)' : choix(r, ['rgb(104,128,104)', 'rgb(126,92,66)', 'rgb(98,116,126)']); if (r() > 0.35) for (const s of [x - 14, x + w + 3]) { rect(s, y - 2, 11, h + 4, vo); for (let i = 0; i < 7; i++) rect(s + 1.5, y + 2 + (i * h) / 7, 8, 1.6, 'rgba(0,0,0,.28)'); } }
    if (f === 'haussmann') { rect(x - 7, y + h - 12, w + 14, 1.6, 'rgb(30,32,38)'); rect(x - 7, y + h + 1, w + 14, 2, 'rgb(30,32,38)'); for (let i = 0; i <= 9; i++) rect(x - 7 + (i * (w + 14)) / 9 - 0.6, y + h - 12, 1.3, 14, 'rgb(34,36,42)'); rect(x - 5, y - 8, w + 10, 4, gris(255)); }
  };
  const mur = () => { base(222); taches(70, 170, 255, 0.12, 90, 40); taches(160, 150, 240, 0.09, 26, 8, 1.57, 0.4); if (f === 'brique') for (let y = 0; y < 256; y += 5) { rect(0, y, 256, 1, gris(255, 0.16)); for (let x = (y % 10) * 1.2; x < 256; x += 12) { rect(x, y, 1, 5, gris(255, 0.14)); if (r() > 0.7) rect(x, y, 12, 5, gris(r() > 0.5 ? 90 : 255, 0.14)); } } };

  mur(); range(M.crepi);
  // Façade courante : 2 fenêtres × 2 étages
  mur(); for (let e = 0; e < 2; e++) { for (let i = 0; i < 2; i++) fenetre(46 + i * 128, 34 + e * 128, 36, 58); rect(0, 122 + e * 128, 256, 4, gris(250, 0.6)); rect(0, 126 + e * 128, 256, 3, gris(60, 0.25)); } range(M.fenetre);
  // Grand immeuble : 3 fenêtres × 3 étages, corniches marquées
  mur(); for (let e = 0; e < 3; e++) { for (let i = 0; i < 3; i++) fenetre(29 + i * 85.33, 20 + e * 85.33, 27, 46); rect(0, 79 + e * 85.33, 256, 4, gris(255, 0.8)); rect(0, 83 + e * 85.33, 256, 3, gris(40, 0.35)); } range(M.grande);
  // Arcades : grandes baies cintrées sur le flanc des poutres
  base(196); taches(120, 120, 235, 0.13, 70, 30); taches(200, 70, 160, 0.09, 60, 7, 1.57, 0.2);
  rect(0, 0, 20, 256, gris(232)); rect(20, 0, 6, 256, gris(70, 0.5)); rect(250, 0, 6, 256, gris(120, 0.5));
  for (const [x, y, w, h, a] of [[52, 96, 76, 126, 44], [160, 96, 76, 126, 44]]) { g.fillStyle = gris(236); g.beginPath(); g.moveTo((x - 7) * k, (y + h) * k); g.lineTo((x - 7) * k, (y + a) * k); g.quadraticCurveTo((x - 7) * k, (y - 9) * k, (x + w / 2) * k, (y - 9) * k); g.quadraticCurveTo((x + w + 7) * k, (y - 9) * k, (x + w + 7) * k, (y + a) * k); g.lineTo((x + w + 7) * k, (y + h) * k); g.fill(); vitre(x, y, w, h, a); for (let i = 1; i < 4; i++) barreau(x + (w * i) / 4 - 1, y, 2, h, gris(120)); for (let i = 1; i < 5; i++) barreau(x, y + (h * i) / 5, w, 1.8, gris(120)); }
  for (let i = 0; i < 6; i++) fenetre(38 + i * 36, 34, 15, 28);
  rect(0, 0, 256, 12, gris(245)); rect(0, 12, 256, 5, gris(50, 0.5)); rect(0, 76, 256, 7, gris(240)); rect(0, 83, 256, 4, gris(50, 0.4)); rect(0, 236, 256, 20, gris(214)); range(M.arcade);
  // Tuiles
  const tuiles = (rang, arrondi) => { base(205); taches(60, 120, 255, 0.16, 80, 40); const p = 256 / rang; for (let y = 0; y < rang; y++) { rect(0, y * p + p - 3, 256, 3, gris(50, 0.42)); for (let x = 0; x < 22; x++) { const X = (x + (y % 2) / 2) * (256 / 22); rect(X, y * p, 1.6, p, gris(60, 0.3)); if (r() > 0.45) rect(X, y * p, 256 / 22, p - 3, gris(r() > 0.5 ? 255 : 80, 0.06 + r() * 0.17)); if (arrondi) rect(X + 3, y * p, 4, p - 3, gris(255, 0.18)); } } };
  tuiles(16, true); range(M.toit);
  if (f === 'haussmann' || f === 'hublot' || f === 'grecque') { base(214); taches(60, 150, 255, 0.18, 90, 40); for (let x = 0; x < 8; x++) { rect(x * 32, 0, 3, 256, gris(255, 0.7)); rect(x * 32 + 3, 0, 3, 256, gris(60, 0.4)); } } else tuiles(11, false);
  range(M.toit2);
  // Jardins suspendus
  base(110); { const A = rgb(ville.arbre[0]), Bb = rgb(ville.arbre[1]); for (let i = 0; i < 1500; i++) { const t = i / 1500; trait(g, n, r() * n, r() * n, (12 + r() * 20) * k, (8 + r() * 12) * k, r() * 3, css(melange(melange(A, [16, 22, 14], 0.6 * (1 - t)), Bb, t * r()), 0.85)); } } range(M.jardin);
  // Pavés
  base(150); for (let y = 0; y < 16; y++) for (let x = 0; x < 13; x++) { const X = (x + (y % 2) / 2) * (256 / 13), Y = y * 16, val = 185 + r() * 65; raccord(g, n, (X + 9.8) * k, (Y + 8) * k, 14 * k, () => { g.fillStyle = gris(val); g.beginPath(); g.ellipse(0, 0, 8.6 * k, 6.6 * k, 0, 0, 7); g.rect(-7.6 * k, -5.8 * k, 15.2 * k, 11.6 * k); g.fill(); g.fillStyle = gris(255, 0.18); g.fillRect(-6 * k, -5 * k, 12 * k, 3 * k); }); } range(M.pave);
  // Boutiques du rez-de-chaussée
  mur(); rect(0, 0, 256, 44, 'rgb(74,56,44)'); rect(0, 44, 256, 212, 'rgb(98,72,54)'); rect(14, 12, 228, 22, 'rgb(236,214,160)'); for (let i = 0; i < 17; i++) rect(28 + i * 12, 17, 7 + r() * 3, 12, 'rgba(70,40,26,.75)');
  vitre(16, 62, 92, 136); vitre(192, 62, 48, 136); rect(124, 58, 56, 198, 'rgb(58,42,34)'); vitre(133, 70, 38, 96); for (let i = 0; i < 22; i++) rect(20 + r() * 80, 150 + r() * 36, 9 + r() * 9, 9 + r() * 12, choix(r, ['#d98f4a', '#c9543f', '#e6c768', '#7f9a55', '#b9698a'])); rect(0, 204, 118, 52, 'rgb(84,60,46)'); rect(184, 204, 72, 52, 'rgb(84,60,46)'); range(M.boutique);
  // Planches
  base(190); for (let i = 0; i < 9; i++) { rect((i * 256) / 9, 0, 256 / 9, 256, gris(140 + r() * 110, 0.5)); rect((i * 256) / 9, 0, 2.4, 256, gris(30, 0.6)); } taches(260, 90, 230, 0.16, 110, 4, 1.57, 0.06); range(M.bois);
  // Pierre de taille
  base(205); for (let y = 0; y < 10; y++) for (let x = 0; x < 6; x++) { const X = (x + (y % 2) / 2) * 42.67; for (const d of [0, -256]) { rect(X + d + 1, y * 25.6 + 1, 40.6, 23.6, gris(150 + r() * 100, 0.55)); rect(X + d, y * 25.6, 42, 1.6, gris(40, 0.45)); rect(X + d, y * 25.6, 1.6, 25.6, gris(40, 0.45)); } } taches(120, 90, 250, 0.1, 60, 26); range(M.pierre);
  // Paroi lointaine des tours : des centaines de petites façades empilées
  base(150); for (let i = 0; i < 95; i++) { const w = 26 + r() * 46, h = 16 + r() * 34, x = r() * 256, y = r() * 256, val = 120 + r() * 125; for (const dx of [0, -256]) for (const dy of [0, -256]) { rect(x + dx, y + dy + 3, w + 2, h + 3, gris(20, 0.4)); q.fillStyle = '#000'; q.fillRect((x + dx) * k, (y + dy) * k, (w + 2) * k, (h + 6) * k); rect(x + dx, y + dy, w, h, gris(val)); for (let a = 3; a < w - 4; a += 7) for (let b = 4; b < h - 5; b += 9) { rect(x + dx + a, y + dy + b, 3.4, 5, 'rgb(44,48,56)'); if (r() > 0.4) { q.fillStyle = '#fff'; q.fillRect((x + dx + a) * k, (y + dy + b) * k, 3.4 * k, 5 * k); } } if (i % 3 === 0) { const A = rgb(ville.arbre[0]); g.fillStyle = css(A); g.fillRect((x + dx - 1) * k, (y + dy - 4) * k, (w + 2) * k, 5 * k); } } }
  range(M.paroi);
  const t = new THREE.DataArrayTexture(data, n, n, nb);
  t.format = THREE.RGBAFormat; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 6; t.needsUpdate = true;
  return t;
}
// Petites textures à texte (panneaux, compteur)
export function textureTexte(w, h, dessine) { const c = toile(w, h), g = ctx2(c); dessine(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.redessine = () => { dessine(g, w, h); t.needsUpdate = true; }; return t; }
