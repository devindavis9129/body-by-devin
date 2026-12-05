// Phone buzzes for Body By Devin reminders. Loaded into the app's service worker
// (see importScripts in vite.config.ts). The push server sends { title, body, link, tag }.
self.addEventListener('push', (event) => {
  let n = { title: 'Body By Devin', body: 'You have a reminder.', link: '/reminders', tag: '' };
  try {
    if (event.data) n = { ...n, ...event.data.json() };
  } catch {
    // Not JSON. Show the generic reminder.
  }
  event.waitUntil(
    self.registration.showNotification(n.title, {
      body: n.body,
      tag: n.tag || undefined,
      renotify: Boolean(n.tag),
      icon: 'icons/icon-192.png',
      badge: 'icons/icon-192.png',
      data: { link: n.link || '/reminders' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const link = (event.notification.data && event.notification.data.link) || '/reminders';
  const target = new URL(self.registration.scope).href + '#' + link;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ('focus' in c) {
          c.navigate(target).catch(() => {});
          return c.focus();
        }
      }
      return self.clients.openWindow(target);
    }),
  );
});
