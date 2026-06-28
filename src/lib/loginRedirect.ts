/** Saved when a guest is sent to login from a protected action (cart, wishlist, etc.). */
export const LOGIN_RETURN_PATH_KEY = "aurora_login_return_path";

const AUTH_ROUTES = ["/login", "/register", "/forgot-password", "/reset-password"];

function isSafeInternalPath(path: string): boolean {
  if (!path.startsWith("/") || path.startsWith("//")) return false;
  return !AUTH_ROUTES.some((route) => path === route || path.startsWith(`${route}?`));
}

/** Persist current URL (or explicit path) so post-login navigation can return here. */
export function saveLoginReturnPath(path?: string): void {
  if (typeof window === "undefined") return;
  const returnPath =
    path ?? `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (!returnPath || !isSafeInternalPath(returnPath)) return;
  try {
    window.localStorage.setItem(LOGIN_RETURN_PATH_KEY, returnPath);
  } catch {
    /* storage disabled */
  }
}

/** Read and clear saved return path; falls back when missing or invalid. */
export function consumeLoginReturnPath(fallback = "/"): string {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(LOGIN_RETURN_PATH_KEY);
    window.localStorage.removeItem(LOGIN_RETURN_PATH_KEY);
    if (raw && isSafeInternalPath(raw)) return raw;
  } catch {
    /* ignore */
  }
  return fallback;
}

type RouterLike = { push: (href: string) => void };

/** Save return path, then navigate to login. */
export function redirectToLogin(router?: RouterLike): void {
  saveLoginReturnPath();
  if (router) {
    router.push("/login");
    return;
  }
  if (typeof window !== "undefined") {
    window.location.href = "/login";
  }
}
