// Assemble tout dans un seul fichier HTML autonome : npm run build
import { build } from 'esbuild';
import { readFileSync as lire, writeFileSync as ecrire } from 'node:fs';
import { logo } from './logo.mjs';
const R = new URL('..', import.meta.url).pathname, police = (p) => 'data:font/woff2;base64,' + lire(R + `node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-${p}-normal.woff2`).toString('base64');
const r = await build({ entryPoints: [R + 'src/main.js'], bundle: true, minify: true, write: false, format: 'iife', target: ['es2021', 'safari15'], legalComments: 'none', charset: 'utf8' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'), css = lire(R + 'src/style.css', 'utf8').replace(/\/\*F(\d+)\*\//g, (_, p) => police(p));
const html = lire(R + 'src/page.html', 'utf8').replace('/*CSS*/', () => css).replace('<!--LOGO-->', () => logo()).replace('/*JS*/', () => js);
ecrire(R + 'index.html', html); console.log('index.html', (html.length / 1024).toFixed(0) + ' Ko');
