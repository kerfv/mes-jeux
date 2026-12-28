// Assemble tout dans un seul fichier HTML autonome : node outils/construire.mjs
import { build } from 'esbuild';
import { readFileSync as lire, writeFileSync as ecrire, mkdirSync } from 'node:fs';
import { CONFIG } from '../src/config.js';
const R = new URL('..', import.meta.url).pathname, b64 = (f) => 'data:font/woff2;base64,' + lire(R + 'node_modules/' + f).toString('base64');
const r = await build({ entryPoints: [R + 'src/main.js'], bundle: true, minify: true, write: false, format: 'iife', target: ['es2021', 'safari15'], legalComments: 'none', charset: 'utf8' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'), css = lire(R + 'src/style.css', 'utf8').replace('/*LILITA*/', b64('@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2')).replace('/*NUNITO*/', b64('@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2'));
const html = lire(R + 'src/index.html', 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => js);
ecrire(R + 'index.html', html); ecrire(R + 'config.json', JSON.stringify(CONFIG, null, 2)); console.log('index.html', (html.length / 1024).toFixed(0) + ' Ko');
