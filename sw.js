/* Garde l'app utilisable hors ligne. Les données ne passent jamais par ici : stockage.js s'en occupe. */
const CACHE = 'atelier-1';
const FICHIERS = ['./', 'index.html', 'style.css', 'polices.css', 'app.js', 'stockage.js', 'fusion.js', 'manifest.webmanifest', 'icones/icone.svg',
  'fonts/barlow-latin-400-normal.woff2', 'fonts/barlow-latin-500-normal.woff2', 'fonts/barlow-latin-600-normal.woff2',
  'fonts/barlow-semi-condensed-latin-600-normal.woff2', 'fonts/barlow-semi-condensed-latin-700-normal.woff2'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  // les autres apps de la même adresse ont leurs propres caches : on n'efface que les anciens de celle-ci
  for (const n of await caches.keys()) if (n.startsWith('atelier-') && n !== CACHE) await caches.delete(n);
  await self.clients.claim();
})()));
// d'abord le réseau, pour avoir la dernière version ; la copie locale seulement si le réseau manque
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try { const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; }
    catch (err) { return (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && await c.match('index.html')) || Promise.reject(err); }
  })());
});
