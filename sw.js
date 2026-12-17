/* Service worker for the static (GitHub Pages) build. Scope: the whole site (served from /sw.js).
 *
 * - Same-origin GET only. Supabase / any other origin, POST, Range requests (audio / video seeking) and
 *   /api/* are never touched, so login, progress sync, the game and the admin always go to the network.
 * - Pages, scripts, styles and JSON (lessons in /site-data): network first, cache as the offline fallback.
 *   A new deploy is therefore visible on the next load; offline you still get what you opened before.
 * - Fonts and images: cache first (they rarely change).
 * - Audio is not cached (large; seeking uses Range requests).
 * Bump VERSION to drop every old cache.
 */
'use strict';
const VERSION = 'v2';
const CACHE = 'hnx-' + VERSION;
const SHELL = ['/', '/index.html', '/login.html', '/admin.html', '/manifest.webmanifest', '/assets/brand/pwa/icon-192.png'];
const MAX_RUNTIME_ENTRIES = 400;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.allSettled(SHELL.map((u) => c.add(new Request(u, { cache: 'reload' })))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('hnx-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const isMedia = (url) => /\.(mp3|m4a|ogg|wav|mp4|webm|mov)$/i.test(url.pathname) || /^\/(audio|wb-audio|exam-audio|video)\//.test(url.pathname);
const isStaticAsset = (url) => /\.(woff2?|ttf|otf|png|jpe?g|webp|gif|svg|ico)$/i.test(url.pathname);

async function trim(cache) {
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - MAX_RUNTIME_ENTRIES; i++) await cache.delete(keys[i]);
}

async function networkFirst(request, fallbackUrl) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(request, { cache: 'no-cache' }); // revalidate: GitHub Pages lets the HTTP cache keep files for 10 minutes
    if (res && res.ok && res.type === 'basic') { cache.put(request, res.clone()).then(() => trim(cache)).catch(() => {}); }
    return res;
  } catch (err) {
    const hit = await cache.match(request, { ignoreSearch: true });
    if (hit) return hit;
    if (fallbackUrl) { const shell = await cache.match(fallbackUrl); if (shell) return shell; }
    throw err;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res && res.ok && res.type === 'basic') { cache.put(request, res.clone()).then(() => trim(cache)).catch(() => {}); }
  return res;
}

// Pre-rendered speech clips (/tts-static/<sha1>.mp3): immutable, tiny, fetched with fetch() (no Range) -> cache-first in their own cache.
async function ttsFirst(request) {
  const cache = await caches.open('tts-static-v1');
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res && res.ok && res.type === 'basic') cache.put(request, res.clone()).catch(() => {});
  return res;
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/tts-static/')) { event.respondWith(ttsFirst(req)); return; }
  if (url.pathname.startsWith('/api/') || isMedia(url)) return;

  if (req.mode === 'navigate') {
    event.respondWith(networkFirst(req, url.pathname.startsWith('/admin') ? '/admin.html' : url.pathname.startsWith('/login') ? '/login.html' : '/index.html'));
  } else if (isStaticAsset(url)) {
    event.respondWith(cacheFirst(req));
  } else {
    event.respondWith(networkFirst(req));
  }
});
