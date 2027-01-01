// Assemble tout dans un seul fichier HTML autonome : node outils/construire.mjs
import { build } from 'esbuild';
import { readFileSync as lire, writeFileSync as ecrire } from 'node:fs';
const R = new URL('..', import.meta.url).pathname;
const r = await build({ entryPoints: [R + 'src/main.js'], bundle: true, minify: true, write: false, format: 'iife', target: ['es2021', 'safari15'], legalComments: 'none', charset: 'utf8' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'), police = 'data:font/woff2;base64,' + lire(R + 'node_modules/@fontsource-variable/overpass/files/overpass-latin-wght-normal.woff2').toString('base64');
const css = lire(R + 'src/style.css', 'utf8').replace('/*OVERPASS*/', police), html = lire(R + 'src/index.html', 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => js);
ecrire(R + 'index.html', html); console.log('index.html', (html.length / 1024).toFixed(0) + ' Ko');
