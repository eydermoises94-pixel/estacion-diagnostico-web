// build.mjs — compila la web con esbuild: prerenderiza el HTML, genera el
// service worker (PWA offline) y deja el resultado listo para GitHub Pages.
// Uso: npm install && npm run build          → raíz del repo (como siempre)
//      BUILD_OUT=../dist npm run build       → carpeta dist/ (lo usa CI)
import { build } from 'esbuild';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const RAIZ = process.env.BUILD_OUT || '..';
fs.mkdirSync(RAIZ, { recursive: true });

// 1) limpia los js generados anteriores
for (const f of fs.readdirSync(RAIZ)) {
  if (/\.js$/.test(f)) fs.rmSync(path.join(RAIZ, f));
}

// 2) copia html, css, fuentes, manifest e iconos
fs.copyFileSync('src/index.html', path.join(RAIZ, 'index.html'));
fs.copyFileSync('src/estilo.css', path.join(RAIZ, 'estilo.css'));
fs.copyFileSync('src/manifest.webmanifest', path.join(RAIZ, 'manifest.webmanifest'));
for (const dir of ['fonts', 'icons']) {
  fs.mkdirSync(path.join(RAIZ, dir), { recursive: true });
  for (const f of fs.readdirSync('src/' + dir)) {
    fs.copyFileSync(`src/${dir}/${f}`, path.join(RAIZ, dir, f));
  }
}

// 3) empaqueta app.tsx (react incluido) en módulos con hash por caché
const resultado = await build({
  entryPoints: { app: 'src/app.tsx' },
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
  metafile: true,
  logLevel: 'info'
});
const jsGenerados = Object.keys(resultado.metafile.outputs)
  .map(f => path.relative(RAIZ, f).split(path.sep).join('/'));

// 4) prerender: renderiza <App/> a HTML en Node y lo incrusta en #root.
//    Sin JavaScript la guía se lee entera; con JavaScript, React toma el relevo.
const ssrTmp = path.join(RAIZ, '.ssr-tmp.cjs');
await build({
  stdin: {
    contents: `import React from 'react';
      import { renderToString } from 'react-dom/server';
      import { App } from './src/app.tsx';
      export const html = renderToString(React.createElement(App));`,
    resolveDir: '.',
    loader: 'js'
  },
  bundle: true,
  platform: 'node',
  format: 'cjs',
  jsx: 'transform',
  define: { 'process.env.NODE_ENV': '"production"' },
  target: 'node20',
  outfile: ssrTmp,
  charset: 'utf8',
  logLevel: 'warning'
});
const { html: prerender } = createRequire(import.meta.url)(path.resolve(ssrTmp));
fs.rmSync(ssrTmp);
if (!prerender || prerender.length < 5000) throw new Error('Prerender sospechosamente corto: ' + (prerender || '').length);

// 5) sello de versión + prerender en index.html
const sello = Date.now().toString(36);
let html = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8');
html = html.replace('src="app.js"', `src="app.js?v=${sello}"`)
           .replace('href="estilo.css"', `href="estilo.css?v=${sello}"`)
           .replace('<div id="root"></div>', `<div id="root">${prerender}</div>`);
fs.writeFileSync(path.join(RAIZ, 'index.html'), html);

// 6) service worker: precache de todo lo generado → offline tras la 1ª visita
const precache = [
  './', 'index.html', 'estilo.css', 'manifest.webmanifest',
  ...jsGenerados,
  ...fs.readdirSync(path.join(RAIZ, 'fonts')).map(f => 'fonts/' + f),
  ...fs.readdirSync(path.join(RAIZ, 'icons')).map(f => 'icons/' + f),
];
const sw = `// sw.js — generado por build.mjs (versión ${sello}). No editar a mano.
const CACHE = 'estacion-${sello}';
const PRECACHE = ${JSON.stringify(precache)};
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(claves => Promise.all(claves.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const esNavegacion = e.request.mode === 'navigate' || /\/(index\.html)?$/.test(new URL(e.request.url).pathname);
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(enCache => {
      const red = fetch(e.request).then(r => {
        if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); }
        return r;
      }).catch(() => enCache || caches.match('index.html'));
      return esNavegacion ? red : (enCache || red);
    })
  );
});
`;
fs.writeFileSync(path.join(RAIZ, 'sw.js'), sw);
console.log(`Web construida en ${RAIZ} (sello ${sello}, prerender ${(prerender.length / 1024).toFixed(0)} KB, precache ${precache.length} ficheros).`);
