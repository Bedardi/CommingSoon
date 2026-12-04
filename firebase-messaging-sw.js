importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js");

firebase.initializeApp({
  apiKey: "AIzaSyCWKkhTOUUIopMdfjXw3JDMcMncUYbx1Nw",
  authDomain: "mistahub-store.firebaseapp.com",
  projectId: "mistahub-store",
  storageBucket: "mistahub-store.firebasestorage.app",
  messagingSenderId: "78011056923",
  appId: "1:78011056923:web:1bfa60a947eb9608cb09be"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || "MistaHub Coaching";
  const options = {
    body: payload.notification?.body || "New update available!",
    icon: payload.notification?.icon || "/icon-192.png",
    image: payload.notification?.image || undefined,
    data: { link: payload.fcmOptions?.link || "https://coaching.mistahub.in/home.html" }
  };
  self.registration.showNotification(title, options);
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.link || "https://coaching.mistahub.in/home.html";
  event.waitUntil(clients.openWindow(targetUrl));
});
