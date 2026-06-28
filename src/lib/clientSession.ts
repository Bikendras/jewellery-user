/**
 * Wipe ALL client-side artefacts of the current user session so the next
 * sign-in starts from a clean slate.
 *
 * What it clears:
 *  - Auth cookies the frontend writes (`access_token_user`, `auth_token`).
 *  - User-specific localStorage keys (cart snapshots, buy-now data, legacy
 *    cart slice items).
 *
 * What it does NOT clear:
 *  - RTK Query cache (caller is expected to dispatch `baseApi.util.resetApiState`).
 *  - Redux auth slice (caller is expected to dispatch `logout`).
 *  - Caches that are not user-specific (e.g. `homeContentCache`).
 */
export function clearClientSession(): void {
  if (typeof document !== "undefined") {
    // Match the cookie attributes used in `LoginForm.tsx` so the browser actually
    // expires them. `Max-Age=0` triggers immediate deletion.
    document.cookie = "access_token_user=; Max-Age=0; path=/; samesite=lax";
    document.cookie = "auth_token=; Max-Age=0; path=/; samesite=lax";
  }

  if (typeof window !== "undefined") {
    try {
      // Buy-now / partial-checkout flow.
      window.localStorage.removeItem("aurora_buy_now");
      window.localStorage.removeItem("aurora_buy_now_applied");
      window.localStorage.removeItem("aurora_buy_again");
      window.localStorage.removeItem("aurora_cart_snapshot");
      // Legacy guest-cart slice (kept for hygiene even though server-side
      // basket is the source of truth for logged-in users).
      window.localStorage.removeItem("cart_items");
    } catch {
      /* ignore – storage may be disabled in some browsers */
    }
  }
}
