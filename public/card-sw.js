/*
 * Service worker for the customer loyalty card — reminder notifications only.
 *
 * Registered with scope /card/, so it is separate from the admin worker
 * (scope /) and each has its own push subscription. Like the admin worker it
 * has NO fetch handler and NO caching: nothing about how any page loads
 * changes because it is registered.
 */

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (err) {
    data = { body: event.data ? event.data.text() : '' };
  }

  const title = data.title || 'The Pharma Generic House';
  const options = {
    body: data.body || '',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: data.tag || 'pgh-card',
    renotify: true,
    data: { url: data.url || '/card' },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || '/card';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      // The card this reminder is for may not be the one that is open (a
      // phone can hold several family cards): show the right one.
      const cards = windowClients.filter((client) => client.url.includes('/card/'));
      const exact = cards.find((client) => new URL(client.url).pathname === target);
      if (exact && 'focus' in exact) return exact.focus();
      const other = cards[0];
      if (other && 'navigate' in other) {
        return other
          .navigate(target)
          .then((client) => (client && 'focus' in client ? client.focus() : undefined))
          .catch(() => (clients.openWindow ? clients.openWindow(target) : undefined));
      }
      if (clients.openWindow) return clients.openWindow(target);
      return undefined;
    })
  );
});
