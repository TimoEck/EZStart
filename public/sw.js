// Service Worker: EZStart startet sofort aus dem Speicher und funktioniert offline.
// - Die Seite selbst (index.html) kommt sofort aus dem Speicher und wird im Hintergrund
//   aktualisiert. Neue Versionen erscheinen deshalb beim nächsten Öffnen.
// - Alles andere vom eigenen Server wird einmal geladen und dann aus dem Speicher geliefert.
//   Dateien unter assets/ haben einen Hash im Namen und ändern sich nie.
const CACHE = 'ezstart-v1';
const PAGE = new URL('./', self.registration.scope).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll([PAGE, './favicon.svg', './manifest.webmanifest'])),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  // Speicher früherer Versionen dieses Service Workers entfernen.
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(request.mode === 'navigate' ? page(event) : file(request));
});

/** Seite: sofort aus dem Speicher, im Hintergrund neu laden. */
async function page(event) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(PAGE);
  const fresh = fetch(PAGE, { cache: 'no-cache' })
    .then(async (response) => {
      if (response.ok) {
        await cache.put(PAGE, response.clone());
        await prune(cache, await response.clone().text());
      }
      return response;
    })
    .catch(() => cached);
  if (cached) {
    event.waitUntil(fresh);
    return cached;
  }
  return (await fresh) ?? Response.error();
}

/** Andere Dateien: aus dem Speicher, sonst laden und merken. */
async function file(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

/** Alte Build-Dateien entfernen, die die aktuelle Seite nicht mehr verwendet. */
async function prune(cache, html) {
  const used = new Set([...html.matchAll(/assets\/[^"')\s]+/g)].map((m) => m[0]));
  for (const request of await cache.keys()) {
    const path = new URL(request.url).pathname;
    const asset = path.slice(path.indexOf('assets/'));
    if (path.includes('/assets/') && !used.has(asset)) await cache.delete(request);
  }
}
