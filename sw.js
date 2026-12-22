// sw.js — generado por build.mjs (versión mxz0nzrd). No editar a mano.
const CACHE = 'estacion-mxz0nzrd';
const PRECACHE = ["./","index.html","estilo.css","manifest.webmanifest","app.js","drag-measure-3E5INBNK.js","chunk-XN6KYNM3.js","layout-fetched-WKMX7TVC.js","chunk-YVQOW26Q.js","chunk-CVLJPO7Q.js","escena-7IIZXWOT.js","chunk-7ZLBAM2J.js","chunk-SQE76S5B.js","fonts/archivo.woff2","fonts/mono-400.woff2","fonts/mono-500.woff2","fonts/mono-600.woff2","icons/icon.svg"];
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
  const esNavegacion = e.request.mode === 'navigate' || //(index.html)?$/.test(new URL(e.request.url).pathname);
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
