/** Fired after buy-now checkout replaces the server basket with a single line. */
export const BUY_NOW_APPLIED_EVENT = "aurora-buy-now-applied";

export function markBuyNowBasketApplied() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem("aurora_buy_now_applied", "1");
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(BUY_NOW_APPLIED_EVENT));
}

export function clearBuyNowBasketApplied() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem("aurora_buy_now_applied");
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(BUY_NOW_APPLIED_EVENT));
}

export type BuyNowDisplayPricing = {
  subtotalExclTax: number;
  taxTotal: number;
  totalInclTax: number;
  taxName?: string;
};

/** Per-unit tax × qty for buy-now checkout display (does not use server cart basket). */
export function resolveBuyNowDisplayPricing(args: {
  unitPriceExclTax: number;
  qty: number;
  unitTaxAmount?: number;
  taxName?: string;
}): BuyNowDisplayPricing {
  const qty = Math.max(1, Number(args.qty) || 1);
  const unitPrice = Math.max(0, Number(args.unitPriceExclTax) || 0);
  const unitTax = Math.max(0, Number(args.unitTaxAmount) || 0);
  const subtotalExclTax = Math.round(unitPrice * qty);
  const taxTotal = Math.round(unitTax * qty);
  return {
    subtotalExclTax,
    taxTotal,
    totalInclTax: subtotalExclTax + taxTotal,
    ...(args.taxName?.trim() ? { taxName: args.taxName.trim() } : {}),
  };
}

/** Read pricing saved with aurora_buy_now (falls back to display block). */
export function readBuyNowDisplayPricing(
  parsed: Record<string, unknown> | null | undefined,
): BuyNowDisplayPricing | null {
  if (!parsed || typeof parsed !== "object") return null;
  const block =
    (parsed.pricing as Record<string, unknown> | undefined) ??
    (parsed.display as Record<string, unknown> | undefined);
  if (!block) return null;
  const subtotalExclTax = Number(block.subtotalExclTax ?? block.total ?? 0);
  const taxTotal = Number(block.taxTotal ?? block.taxAmount ?? 0);
  const totalInclTax = Number(block.totalInclTax ?? subtotalExclTax + taxTotal);
  if (!Number.isFinite(subtotalExclTax) || subtotalExclTax < 0) return null;
  if (!Number.isFinite(taxTotal) || taxTotal < 0) return null;
  if (!Number.isFinite(totalInclTax) || totalInclTax < 0) return null;
  const taxName =
    typeof block.taxName === "string" && block.taxName.trim() ? block.taxName.trim() : undefined;
  return {
    subtotalExclTax: Math.round(subtotalExclTax),
    taxTotal: Math.round(taxTotal),
    totalInclTax: Math.round(totalInclTax),
    ...(taxName ? { taxName } : {}),
  };
}

/** Clear all buy-now session keys (cart is never modified for virtual buy-now). */
export function clearBuyNowSession() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem("aurora_buy_now");
    window.localStorage.removeItem("aurora_buy_now_applied");
    window.localStorage.removeItem("aurora_cart_snapshot");
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(BUY_NOW_APPLIED_EVENT));
}

export function isBuyNowBasketApplied(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem("aurora_buy_now_applied") === "1";
  } catch {
    return false;
  }
}

/** Lines sent to POST /basket/customerUpdate when syncing checkout → server basket. */
export type CheckoutBasketLine = {
  product_id: string;
  selectedVariant: string;
  qty: number;
  seo?: string;
  inventoryBindingKey?: string;
};

export function isBuyNowCheckoutMode(): boolean {
  if (typeof window === "undefined") return false;
  if (!window.location.pathname.includes("/checkout")) return false;
  return new URLSearchParams(window.location.search).get("mode") === "buy_now";
}

export function isBuyAgainCheckoutMode(): boolean {
  if (typeof window === "undefined") return false;
  if (!window.location.pathname.includes("/checkout")) return false;
  return new URLSearchParams(window.location.search).get("mode") === "buy_again";
}

export function isVirtualCheckoutMode(): boolean {
  return isBuyNowCheckoutMode() || isBuyAgainCheckoutMode();
}

export type BuyAgainDisplayItem = {
  id: string;
  name: string;
  image: string;
  price: number;
  quantity: number;
  seo?: string;
  taxName?: string;
};

export type BuyAgainSession = {
  orderNumber?: string;
  lines: CheckoutBasketLine[];
  display: BuyAgainDisplayItem[];
  pricing: BuyNowDisplayPricing;
};

const BUY_AGAIN_STORAGE_KEY = "aurora_buy_again";

export function saveBuyAgainSession(session: BuyAgainSession) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(BUY_AGAIN_STORAGE_KEY, JSON.stringify(session));
  } catch {
    /* ignore */
  }
}

export function readBuyAgainSession(): BuyAgainSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(BUY_AGAIN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as BuyAgainSession;
    if (!Array.isArray(parsed?.lines) || !parsed.lines.length) return null;
    if (!Array.isArray(parsed?.display) || !parsed.display.length) return null;
    if (!parsed?.pricing) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function readBuyAgainCheckoutLines(): CheckoutBasketLine[] | null {
  const session = readBuyAgainSession();
  if (!session?.lines?.length) return null;
  return session.lines;
}

export function clearBuyAgainSession() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(BUY_AGAIN_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

/** Read Buy-It-Now payload saved on the product page (localStorage). */
export function readBuyNowCheckoutLines(): CheckoutBasketLine[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem("aurora_buy_now");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const product_id = parsed?.product_id ? String(parsed.product_id) : "";
    const selectedVariant = parsed?.selectedVariant ? String(parsed.selectedVariant) : "";
    const qty = Number(parsed?.qty ?? 1);
    if (!product_id || !selectedVariant || !Number.isFinite(qty) || qty < 1) return null;
    const seo = typeof parsed?.seo === "string" ? parsed.seo : undefined;
    const inventoryBindingKey =
      typeof parsed?.inventoryBindingKey === "string" &&
      String(parsed.inventoryBindingKey).trim()
        ? String(parsed.inventoryBindingKey).trim()
        : undefined;
    return [
      {
        product_id,
        selectedVariant,
        qty,
        ...(seo ? { seo } : {}),
        ...(inventoryBindingKey ? { inventoryBindingKey } : {}),
      },
    ];
  } catch {
    return null;
  }
}

export function linesFromCartItems(
  cartItems: Array<{
    id: string;
    product_id?: string;
    selectedVariant?: string;
    quantity: number;
    seo?: string;
    inventoryBindingKey?: string;
  }>,
): CheckoutBasketLine[] {
  return cartItems
    .map((x) => {
      const product_id = x.product_id ? String(x.product_id) : "";
      const selectedVariant = x.selectedVariant
        ? String(x.selectedVariant)
        : String(x.id).split("::")[0];
      const qty = Number(x.quantity ?? 1);
      const seo = typeof x.seo === "string" ? x.seo : undefined;
      const inventoryBindingKey =
        typeof x.inventoryBindingKey === "string" && x.inventoryBindingKey.trim()
          ? x.inventoryBindingKey.trim()
          : undefined;
      if (!product_id || !selectedVariant || !Number.isFinite(qty) || qty < 1) return null;
      return {
        product_id,
        selectedVariant,
        qty,
        ...(seo ? { seo } : {}),
        ...(inventoryBindingKey ? { inventoryBindingKey } : {}),
      };
    })
    .filter((row): row is CheckoutBasketLine => row != null);
}

export function linesFromLocalProductRows(
  rows: Array<{
    product_id?: unknown;
    selectedVariant?: unknown;
    qty?: unknown;
    seo?: unknown;
    inventoryBindingKey?: unknown;
  }>,
): CheckoutBasketLine[] {
  return rows
    .map((r) => {
      const product_id = r.product_id ? String(r.product_id) : "";
      const selectedVariant = r.selectedVariant ? String(r.selectedVariant) : "";
      const qty = Number(r.qty ?? 1);
      const seo = typeof r.seo === "string" ? r.seo : undefined;
      const inventoryBindingKey =
        typeof r.inventoryBindingKey === "string" && r.inventoryBindingKey.trim()
          ? r.inventoryBindingKey.trim()
          : undefined;
      if (!product_id || !selectedVariant || !Number.isFinite(qty) || qty < 1) return null;
      return {
        product_id,
        selectedVariant,
        qty,
        ...(seo ? { seo } : {}),
        ...(inventoryBindingKey ? { inventoryBindingKey } : {}),
      };
    })
    .filter((row): row is CheckoutBasketLine => row != null);
}

export function resolveCheckoutLinesForSync(args: {
  isVirtualCheckout?: boolean;
  /** @deprecated use isVirtualCheckout */
  isBuyNow?: boolean;
  cartItems: Array<{
    id: string;
    product_id?: string;
    selectedVariant?: string;
    quantity: number;
    seo?: string;
    inventoryBindingKey?: string;
  }>;
  localProductRows: Array<{
    product_id?: unknown;
    selectedVariant?: unknown;
    qty?: unknown;
    seo?: unknown;
    inventoryBindingKey?: unknown;
  }>;
}): CheckoutBasketLine[] {
  const isVirtual = args.isVirtualCheckout ?? args.isBuyNow ?? false;
  if (isVirtual) {
    const buyAgain = readBuyAgainCheckoutLines();
    if (buyAgain?.length) return buyAgain;
    const buyNow = readBuyNowCheckoutLines();
    if (buyNow?.length) return buyNow;
  }
  const fromCart = linesFromCartItems(args.cartItems);
  if (fromCart.length) return fromCart;
  return linesFromLocalProductRows(args.localProductRows);
}
