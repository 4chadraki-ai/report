/* Offline shell for Congregation Records. All URLs are resolved from this SW's own scope. */
const APP_ID = 'krebris-aghritskhva';
const SCOPE_URL = new URL('./', self.registration.scope);
const SCOPE_PATH = new URL(self.registration.scope).pathname;
const PATH_KEY = SCOPE_PATH.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '') || 'root';
const CACHE_PREFIX = APP_ID + ':' + PATH_KEY + ':';
const CACHE_NAME = CACHE_PREFIX + 'v1.5.16';
const SHELL = ['./', './index.html', './manifest.webmanifest', './version.json', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-512-maskable.png'];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const urls = SHELL.map(path => new URL(path, SCOPE_URL).href);
    await cache.addAll(urls);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith(SCOPE_PATH)) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const copy = response.clone();
          await cache.put(new URL('./index.html', SCOPE_URL).href, copy);
          return response;
        }
        return (await cache.match(new URL('./index.html', SCOPE_URL).href)) || response;
      } catch (_) {
        return (await cache.match(new URL('./index.html', SCOPE_URL).href)) ||
               (await cache.match(new URL('./', SCOPE_URL).href)) ||
               new Response('აპლიკაცია ჯერ არ არის ქეშირებული. ერთხელ გახსენით ინტერნეტით და სცადეთ თავიდან.', {status:503, headers:{'Content-Type':'text/plain; charset=utf-8'}});
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok) await cache.put(request, response.clone());
      return response;
    } catch (_) {
      return new Response('', {status:504, statusText:'Offline'});
    }
  })());
});
