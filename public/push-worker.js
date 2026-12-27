self.addEventListener('push', event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (_) {}
  event.waitUntil(self.registration.showNotification('Pikkukala', {
    body: typeof data.body === 'string' ? data.body : 'You have an upcoming lesson.',
    icon: '/icon-192.png', badge: '/icon-192.png',
    data: {url:'/'}
  }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(windows => {
    for (const window of windows) if (new URL(window.url).origin === self.location.origin) return window.focus();
    return clients.openWindow('/');
  }));
});
