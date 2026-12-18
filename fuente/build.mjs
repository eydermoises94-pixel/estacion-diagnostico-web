// build.mjs — compila la web con esbuild y deja el resultado en la raíz del repo.
// Uso: npm install && npm run build
import { build } from 'esbuild';
import fs from 'fs';

const RAIZ = '..';

// 1) limpia los js generados anteriores
for (const f of fs.readdirSync(RAIZ)) {
  if (/\.js$/.test(f)) fs.rmSync(RAIZ + '/' + f);
}

// 2) copia html, css y fuentes a la raíz
fs.copyFileSync('src/index.html', RAIZ + '/index.html');
fs.copyFileSync('src/estilo.css', RAIZ + '/estilo.css');
fs.mkdirSync(RAIZ + '/fonts', { recursive: true });
for (const f of fs.readdirSync('src/fonts')) {
  fs.copyFileSync('src/fonts/' + f, RAIZ + '/fonts/' + f);
}

// 3) empaqueta app.jsx (react incluido) en módulos con hash por caché
await build({
  entryPoints: { app: 'src/app.jsx' },
  bundle: true,
  splitting: true,
  format: 'esm',
  minify: true,
  jsx: 'transform',
  define: { 'process.env.NODE_ENV': '"production"' },
  target: 'es2021',
  outdir: RAIZ,
  chunkNames: '[name]-[hash]',
  charset: 'utf8',
  logLevel: 'info'
});

// 4) sello de versión en index.html para invalidar la caché del navegador
const sello = Date.now().toString(36);
let html = fs.readFileSync(RAIZ + '/index.html', 'utf8');
html = html.replace('src="app.js"', `src="app.js?v=${sello}"`)
           .replace('href="estilo.css"', `href="estilo.css?v=${sello}"`);
fs.writeFileSync(RAIZ + '/index.html', html);
console.log('Web construida en la raíz del repo (sello ' + sello + ').');
