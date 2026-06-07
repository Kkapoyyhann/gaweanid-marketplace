self.addEventListener('push', (event) => {
  if (!event.data) return;

  const data = event.data.json();

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: '/favicon.ico',
      data: data.data || {},
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const url = event.notification.data?.url || '/';

  event.waitUntil(
    clients.matchAll({ type: 'window' }).then((wcs) => {
      for (const wc of wcs) {
        if (wc.url === url && 'focus' in wc) return wc.focus();
      }
      if (clients.openWindow) return clients.openWindow(url);
    }),
  );
});
