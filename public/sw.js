// Service worker: EZStart starts instantly from the cache and works offline.
// - The page itself (index.html) comes straight from the cache and is refreshed in the
//   background, so new versions appear the next time it opens.
// - Everything else from our own server is fetched once and then served from the cache.
//   Files in assets/ have a hash in their name and never change.
const CACHE = 'ezstart-v1';
const PAGE = new URL('./', self.registration.scope).href;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll([PAGE, './favicon.svg', './manifest.webmanifest'])),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  // Remove caches of earlier versions of this service worker.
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

/** Page: straight from the cache, refreshed in the background. */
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

/** Other files: from the cache, otherwise fetch and keep. */
async function file(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

/** Remove old build files the current page no longer uses. */
async function prune(cache, html) {
  const used = new Set([...html.matchAll(/assets\/[^"')\s]+/g)].map((m) => m[0]));
  for (const request of await cache.keys()) {
    const path = new URL(request.url).pathname;
    const asset = path.slice(path.indexOf('assets/'));
    if (path.includes('/assets/') && !used.has(asset)) await cache.delete(request);
  }
}
