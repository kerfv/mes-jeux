// Fabrique index.html : un seul fichier autonome (Three.js, police, style et code inclus).
import { build } from 'esbuild'; import { readFileSync, writeFileSync } from 'node:fs'; import { CONFIG } from '../src/config.js';
const R = new URL('..', import.meta.url).pathname, lire = (f) => readFileSync(R + f, 'utf8');
const js = (await build({ entryPoints: [R + 'src/main.js'], bundle: true, minify: true, write: false, format: 'iife', target: 'es2020', legalComments: 'none' })).outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const police = readFileSync(R + 'node_modules/@fontsource-variable/fredoka/files/fredoka-latin-wght-normal.woff2').toString('base64');
const css = `@font-face{font-family:Fredoka;font-weight:300 700;font-display:swap;src:url(data:font/woff2;base64,${police}) format("woff2")}` + lire('src/style.css').replace(/\n/g, '');
const html = lire('src/page.html').replace('/*STYLE*/', () => css).replace('/*SCRIPT*/', () => js);
writeFileSync(R + 'index.html', html); writeFileSync(R + 'donnees.json', JSON.stringify(CONFIG, null, 1)); console.log(`index.html : ${(html.length / 1024).toFixed(0)} Ko`);
