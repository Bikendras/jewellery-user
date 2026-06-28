
importScripts(
  "https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js"
);
importScripts(
  "https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js"
);

firebase.initializeApp({
  apiKey: "AIzaSyCEf7F7tISXqqkDX9Zv7p0idY7rNS2S-UY",
  authDomain: "jewellery-1639f.firebaseapp.com",
  projectId: "jewellery-1639f",
  storageBucket: "jewellery-1639f.firebasestorage.app",
  messagingSenderId: "1018010189185",
  appId: "1:1018010189185:web:4b5492e176d6b5b3487c80",
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title =
    payload?.notification?.title ||
    payload?.data?.title ||
    "New notification";
  const body =
    payload?.notification?.body ||
    payload?.data?.body ||
    payload?.data?.message ||
    "";
  const tag = payload?.data?.notificationId
    ? `notif-${payload.data.notificationId}`
    : undefined;
  self.registration.showNotification(title, {
    body,
    icon: "/favicon.ico",
    badge: "/favicon.ico",
    tag,
    data: payload?.data || {},
  });
});

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim())
);

self.addEventListener("notificationclick", (event) => {
  event.notification?.close?.();
  const targetUrl = event?.notification?.data?.url || "/account?tab=notifications";
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientsArr) => {
        if (clientsArr && clientsArr.length > 0) {
          const client = clientsArr[0];
          client.focus?.();
          try {
            client.navigate?.(targetUrl);
          } catch {
            /* navigate may fail across origins */
          }
          return;
        }
        return self.clients.openWindow?.(targetUrl);
      })
  );
});
