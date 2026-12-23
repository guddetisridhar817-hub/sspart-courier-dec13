/* eslint-disable no-restricted-globals */
// Sspart Courier — Captain Live Booking Alert Service Worker (Pre-Play Store Link Flow)

const DEFAULT_CAPTAIN_URL = 'https://www.sspartcourier.online/?role=captain&view=sarathi';
const DEFAULT_ICON = '/pwa-192x192.png';
const URGENT_VIBRATION = [300, 120, 300, 120, 450, 120, 300];

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

function buildBookingClickUrl(data) {
  const baseUrl =
    (data && typeof data.url === 'string' && data.url.startsWith('http')
      ? data.url
      : DEFAULT_CAPTAIN_URL);
  const bookingId =
    data && (data.bookingId || data.orderId || data.id)
      ? String(data.bookingId || data.orderId || data.id)
      : '';
  if (!bookingId) return baseUrl;
  try {
    const u = new URL(baseUrl);
    u.searchParams.set('role', 'captain');
    u.searchParams.set('view', 'sarathi');
    u.searchParams.set('bookingId', bookingId);
    return u.toString();
  } catch {
    return `${DEFAULT_CAPTAIN_URL}&bookingId=${encodeURIComponent(bookingId)}`;
  }
}

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = {
      title: 'Sspart Courier — కొత్త బుకింగ్!',
      body: event.data ? event.data.text() : 'New pending booking available. Tap to Accept.',
    };
  }

  const notifData = payload.data || payload;
  const title =
    (payload.notification && payload.notification.title) ||
    notifData.title ||
    '🚨 Sspart Courier — కొత్త బుకింగ్!';
  const body =
    (payload.notification && payload.notification.body) ||
    notifData.body ||
    'New pending booking received. Tap to Accept or Skip.';
  const clickUrl = buildBookingClickUrl(notifData);

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: DEFAULT_ICON,
      badge: DEFAULT_ICON,
      vibrate: URGENT_VIBRATION,
      requireInteraction: true,
      renotify: true,
      tag: notifData.bookingId ? `sspart-booking-${notifData.bookingId}` : 'sspart-booking-alert',
      data: {
        url: clickUrl,
        bookingId: notifData.bookingId || '',
      },
      actions: [
        {action: 'accept', title: 'Accept / చూడండి'},
        {action: 'dismiss', title: 'Skip'},
      ],
    })
  );
});

self.addEventListener('message', (event) => {
  const msg = event.data || {};
  if (msg.type === 'SHOW_BOOKING_ALERT') {
    const clickUrl = buildBookingClickUrl(msg);
    event.waitUntil(
      self.registration.showNotification(
        msg.title || '🚨 Sspart Courier — కొత్త బుకింగ్!',
        {
          body: msg.body || 'New pending booking received. Tap to open.',
          icon: DEFAULT_ICON,
          badge: DEFAULT_ICON,
          vibrate: URGENT_VIBRATION,
          requireInteraction: true,
          renotify: true,
          tag: msg.bookingId ? `sspart-booking-${msg.bookingId}` : 'sspart-booking-alert',
          data: {url: clickUrl, bookingId: msg.bookingId || ''},
        }
      )
    );
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  if (event.action === 'dismiss') return;

  const targetUrl =
    (event.notification.data && event.notification.data.url) || DEFAULT_CAPTAIN_URL;

  event.waitUntil(
    self.clients.matchAll({type: 'window', includeUncontrolled: true}).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client && client.url.includes('sspart')) {
          if ('navigate' in client) {
            return client.navigate(targetUrl).then(() => client.focus());
          }
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
