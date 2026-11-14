// Self-unregistering Service Worker to eliminate stale cache & FetchEvent errors
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => caches.delete(cacheName))
      );
    }).then(() => {
      return self.registration.unregister();
    }).then(() => {
      return self.clients.matchAll({ type: 'window' });
    }).then((clients) => {
      // Clients now bypass service worker
    })
  );
});

// Safe fetch handler that never throws unhandled promise rejections
self.addEventListener('fetch', (event) => {
  // Pass through all requests directly to the network without breaking
  event.respondWith(
    fetch(event.request).catch((err) => {
      // Return a standard offline/error response instead of rejecting
      return new Response('', { status: 408, statusText: 'Request timed out or offline' });
    })
  );
});
