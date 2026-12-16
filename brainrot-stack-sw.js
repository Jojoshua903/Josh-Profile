/* WidR Stack service worker: offline play + install support.
   Scope is the folder that holds this file. All URLs that are not part of
   WidR Stack pass through untouched, so other pages on the site are safe. */
'use strict';

const VERSION = 'v3';
const CACHE = 'brainrot-stack-' + VERSION;
const SCOPE = new URL('./', self.location.href);
const GAME_URL = new URL('BrainrotStack.html', SCOPE).href;
const MANIFEST_PATH = new URL('brainrot-stack.webmanifest', SCOPE).pathname;
const ICON_DIR = new URL('brainrot-stack/', SCOPE).pathname;
const ASSETS = [
  './BrainrotStack.html',
  './brainrot-stack.webmanifest',
  './brainrot-stack/icon-192.png',
  './brainrot-stack/icon-512.png',
  './brainrot-stack/icon-maskable-512.png',
  './brainrot-stack/apple-touch-icon.png',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(ASSETS.map(url => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.indexOf('brainrot-stack-') === 0 && key !== CACHE)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(
      value => { clearTimeout(timer); resolve(value); },
      error => { clearTimeout(timer); reject(error); }
    );
  });
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await withTimeout(fetch(request), 4500);
    if (response && response.ok) {
      cache.put(GAME_URL, response.clone());
      return response;
    }
    const cached = await cache.match(GAME_URL);
    return cached || response;
  } catch (error) {
    const cached = await cache.match(GAME_URL);
    if (cached) return cached;
    throw error;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.ok) cache.put(request, response.clone());
  return response;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate' && url.pathname === SCOPE.pathname + 'BrainrotStack.html') {
    event.respondWith(networkFirst(request));
    return;
  }
  if (url.pathname === MANIFEST_PATH || url.pathname.indexOf(ICON_DIR) === 0) {
    event.respondWith(cacheFirst(request));
  }
});
