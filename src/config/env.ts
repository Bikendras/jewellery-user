export const env = {
  apiUrl: (() => {
    const raw = process.env.NEXT_PUBLIC_API_URL ?? "";
    const trimmed = raw.trim().replace(/\/+$/, "");
    if (!trimmed) return "";
    return trimmed.endsWith("/api") ? trimmed : `${trimmed}/api`;
  })(),
  serverUrl: (() => {
    const raw = process.env.NEXT_PUBLIC_API_URL ?? "";
    const trimmed = raw.trim().replace(/\/+$/, "");
    if (!trimmed) return "";
    return trimmed.endsWith("/api") ? trimmed.slice(0, -"/api".length) : trimmed;
  })(),
  // For local testing only. Prefer cookie-based auth in production.
  userToken: process.env.NEXT_PUBLIC_USER_TOKEN ?? "",
  /** Web Push / FCM VAPID key (public). Same project as admin app. */
  fcmVapidKey: (() => {
    const raw = process.env.NEXT_PUBLIC_FCM_VAPID_KEY?.trim();
    if (raw) return raw.replace(/^"|"$/g, "");
    return "BLdDWzPUVN9md5N-L8Cqetxmmhc-vUBOEReuTQFiswnpZSPqlmj5zXaaCmGqpAKObJVFJPDnaCn2au7zTQLSLBA";
  })(),
};
