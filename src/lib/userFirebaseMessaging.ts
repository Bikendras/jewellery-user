import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getMessaging, getToken, isSupported, onMessage, type Messaging, type MessagePayload } from "firebase/messaging";
import { env } from "@/config/env";

const firebaseConfig = {
  apiKey: "AIzaSyCEf7F7tISXqqkDX9Zv7p0idY7rNS2S-UY",
  authDomain: "jewellery-1639f.firebaseapp.com",
  projectId: "jewellery-1639f",
  storageBucket: "jewellery-1639f.firebasestorage.app",
  messagingSenderId: "1018010189185",
  appId: "1:1018010189185:web:4b5492e176d6b5b3487c80",
};

function getFirebaseApp(): FirebaseApp {
  if (getApps().length) return getApps()[0]!;
  return initializeApp(firebaseConfig);
}

async function ensureFcmServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined") return null;
  if (!("serviceWorker" in navigator)) return null;
  const reg = await navigator.serviceWorker
    .register("/firebase-messaging-sw.js")
    .catch((e) => {
      console.warn("[FCM] service worker register failed:", e);
      return null;
    });
  if (!reg) return null;
  try {
    await navigator.serviceWorker.ready;
  } catch {
    /* ignore */
  }
  return reg;
}

/**
 * Obtain an FCM device token after notification permission (customer web app).
 * Used on login so the backend can target this browser with `sendGenericFcmNotification`.
 */
export async function getCustomerFcmToken(): Promise<string> {
  if (typeof window === "undefined") return "";
  const supported = await isSupported().catch(() => false);
  if (!supported) return "";

  const permission = await Notification.requestPermission().catch(() => "denied");
  if (permission !== "granted") return "";

  const swReg = await ensureFcmServiceWorker();
  if (!swReg) return "";

  const app = getFirebaseApp();
  const messaging = getMessaging(app);
  const token = await getToken(messaging, {
    vapidKey: env.fcmVapidKey,
    serviceWorkerRegistration: swReg,
  }).catch((err) => {
    console.warn("[FCM] getToken failed:", err);
    return "";
  });
  return typeof token === "string" ? token : "";
}

export async function initUserForegroundMessaging(
  onForegroundMessage: (payload: MessagePayload) => void,
): Promise<() => void> {
  if (typeof window === "undefined") return () => {};
  const supported = await isSupported().catch(() => false);
  if (!supported) return () => {};

  let messaging: Messaging;
  try {
    messaging = getMessaging(getFirebaseApp());
  } catch (e) {
    console.warn("[FCM] getMessaging failed:", e);
    return () => {};
  }

  return onMessage(messaging, onForegroundMessage);
}
