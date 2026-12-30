// Assemble les fichiers de src/ dans un seul index.html lisible : node outils/construire.mjs
import { readFileSync as lire, writeFileSync as ecrire, readdirSync, existsSync } from 'node:fs';
const R = new URL('..', import.meta.url).pathname, S = R + 'src/';
const essai = process.argv[3] ? lire(process.argv[3], 'utf8') : '';   // code d'essai ajouté à la fin, sans lancer le jeu
let js = readdirSync(S).filter(f => f.endsWith('.js') && (!essai || essai.includes('avec-lancement') || !f.startsWith('99'))).sort().map(f => lire(S + f, 'utf8').trimEnd()).join('\n\n');
let css = lire(S + 'style.css', 'utf8').trimEnd();
// vignettes des cartes (captures du jeu), intégrées en base64
js = js.replace(/'vignette:([a-z]+)'/g, (_, n) => { const f = S + 'vignettes/' + n + '.jpg'; return existsSync(f) ? `'data:image/jpeg;base64,${lire(f).toString('base64')}'` : `''`; });
// sons enregistrés, intégrés en base64 ; boucles.json donne la durée exacte de chaque boucle
js = js.replace(/'son:([a-z0-9]+)'/g, (_, n) => `'${lire(S + 'sons/' + n + '.mp3').toString('base64')}'`).replace("'durees-des-boucles'", () => lire(S + 'sons/boucles.json', 'utf8').replace(/\s+/g, ''));
const sortie = process.argv[2] || R + 'index.html', plus = essai && '\n' + essai;
const html = lire(S + 'index.html', 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => js + plus);
ecrire(sortie, html); console.log(sortie, (html.length / 1024).toFixed(0) + ' Ko');
