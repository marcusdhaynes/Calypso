// A versioned public offline shell. Never cache another app's paths or workspace data.
const scope = new URL(self.registration.scope);
const prefix = "calypso-web-v3:" + encodeURIComponent(scope.href) + ':';
const current = prefix + 'SOMNIEL_SHELL_BUILD';
const index = new URL('./index.html', scope).href;
const files = ["./", "./index.html", "./styles.css", "./app.js?v=20261125-engine", "./store.js?v=20261125-engine", "./icon.svg", "./manifest.webmanifest", "./updates.js"].map(name => new URL(name, scope).href);
const staticPaths = new Set(files);
self.addEventListener('install', event => {
  event.waitUntil(caches.open(current).then(cache => cache.addAll(files)));
  // Existing sessions keep their worker until the browser can activate normally.
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(name => name.startsWith(prefix) && name !== current)
    .map(name => caches.delete(name)))));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const publicAsset = staticPaths.has(url.href);
  const view = request.mode === 'navigate' && [index, scope.href].includes(url.origin + url.pathname);
  if (!publicAsset && !view) return;
  event.respondWith((async () => {
    const cache = await caches.open(current);
    try {
      const response = await fetch(request, { cache: 'no-cache' });
      if (publicAsset && response.ok && response.type === 'basic' && !response.redirected) {
        try { await cache.put(request, response.clone()); } catch { /* Keep browsing if quota is full. */ }
      }
      return response;
    } catch (error) {
      const saved = await cache.match(request) || (view ? await cache.match(index) : undefined);
      if (saved) return saved;
      throw error;
    }
  })());
});
