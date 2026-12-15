const CACHE_NAME = 'at-prospect-v9';
const APP_SHELL = [
  '/',
  '/index.html',
  '/config.js',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/apple-touch-icon.png'
  ,'/icons/at-logo.svg','/at-ui.css','/at-core.js','/at-crm.js','/at-assistant.js','/at-pwa.js','/at-app.js','/chat-v7.js','/chat-v8.js','/export-v7.js'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(APP_SHELL.map(async path => {
      try { await cache.add(new Request(path, { cache: 'reload' })); }
      catch (error) { /* O arquivo poderá ser carregado na próxima abertura online. */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith('at-prospect-') && name !== CACHE_NAME).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // Never cache authentication, cloud database, Worker, or any other cross-origin response.
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put('/index.html', response.clone());
        }
        return response;
      } catch (error) {
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match('/index.html')) || new Response('AT PROSPECT está sem conexão. Conecte-se à internet para acessar os dados da equipe.', {status: 503, headers: {'Content-Type':'text/plain; charset=utf-8'}});
      }
    })());
    return;
  }

  if (url.pathname === '/config.js') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request, {cache:'no-store'});
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match(request)) || new Response('Configuração indisponível offline.', {status:503});
      }
    })());
    return;
  }

  if (['/manifest.webmanifest','/icons/icon-192.png','/icons/icon-512.png','/icons/apple-touch-icon.png','/icons/at-logo.svg','/at-ui.css','/at-core.js','/at-crm.js','/at-assistant.js','/at-pwa.js','/at-app.js','/chat-v7.js','/chat-v8.js','/export-v7.js'].includes(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request);
      const network = fetch(request).then(r => { if (r.ok) cache.put(request, r.clone()); return r; }).catch(() => null);
      if (cached) { event.waitUntil(network); return cached; }
      return (await network) || new Response('', {status:503});
    })());
  }
});
