export type CheckoutSuccessMeta = {
  orderId: string;
  paymentType: "gateway" | "cash";
  payableAmount?: number;
  currency?: string;
  orderStatus?: string;
  paymentOutcome?: "paid" | "failed" | "dismissed";
};

/** Set while the post-checkout thank-you modal must stay visible (cart may already be empty). */
export const CHECKOUT_SUCCESS_SESSION_KEY = "aurora_checkout_success";
const CHECKOUT_SUCCESS_META_KEY = "aurora_checkout_success_meta";

export const CHECKOUT_RESET_EVENT = "aurora-checkout-reset";
export const CHECKOUT_SUCCESS_EVENT = "aurora-checkout-success";
const CHECKOUT_NAVIGATING_TO_ORDERS_KEY = "aurora_checkout_nav_orders";

export function markCheckoutNavigatingToOrders() {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(CHECKOUT_NAVIGATING_TO_ORDERS_KEY, "1");
  } catch {
    /* ignore */
  }
}

export function isCheckoutNavigatingToOrders() {
  if (typeof window === "undefined") return false;
  try {
    return sessionStorage.getItem(CHECKOUT_NAVIGATING_TO_ORDERS_KEY) === "1";
  } catch {
    return false;
  }
}

export function clearCheckoutNavigatingToOrders() {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(CHECKOUT_NAVIGATING_TO_ORDERS_KEY);
  } catch {
    /* ignore */
  }
}

export function markCheckoutSuccessPending() {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(CHECKOUT_SUCCESS_SESSION_KEY, "1");
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(CHECKOUT_SUCCESS_EVENT));
}

export function clearCheckoutSuccessPending() {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(CHECKOUT_SUCCESS_SESSION_KEY);
    sessionStorage.removeItem(CHECKOUT_SUCCESS_META_KEY);
    sessionStorage.removeItem(CHECKOUT_NAVIGATING_TO_ORDERS_KEY);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(CHECKOUT_SUCCESS_EVENT));
}

export function isCheckoutSuccessPending() {
  if (typeof window === "undefined") return false;
  try {
    return sessionStorage.getItem(CHECKOUT_SUCCESS_SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveCheckoutSuccess(meta: CheckoutSuccessMeta) {
  if (typeof window === "undefined") return;
  markCheckoutSuccessPending();
  try {
    sessionStorage.setItem(CHECKOUT_SUCCESS_META_KEY, JSON.stringify(meta));
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(CHECKOUT_SUCCESS_EVENT));
}

export function loadCheckoutSuccessMeta(): CheckoutSuccessMeta | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(CHECKOUT_SUCCESS_META_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CheckoutSuccessMeta;
    if (!parsed?.orderId) return null;
    return parsed;
  } catch {
    return null;
  }
}
