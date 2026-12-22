/*
 * Service worker for the admin PWA — push notifications only.
 *
 * Deliberately NO fetch handler and NO caching. The public site shares this
 * origin, and a caching service worker here would start intercepting its
 * requests too. This worker exists to receive pushes and open /admin; nothing
 * about how any page loads changes because it is registered.
 */

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (err) {
    data = { title: 'The Pharma Generic House', body: event.data ? event.data.text() : '' };
  }

  const title = data.title || 'The Pharma Generic House';
  const options = {
    body: data.body || '',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    // Lets a later alert replace an earlier one instead of stacking five deep.
    tag: data.tag || 'tpgh-admin',
    renotify: true,
    data: { url: data.url || '/admin' },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || '/admin';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      // Focus an admin tab if one is already open rather than piling up tabs.
      for (const client of windowClients) {
        if (client.url.includes('/admin') && 'focus' in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow(target);
      return undefined;
    })
  );
});
