import type { CartBasketLine } from "@/features/cart/cartSlice";

/** Basket row shape stored in RTK Query `getCustomerCart` cache. */
export type CustomerBasketRow = {
  _id?: string;
  customer_id?: string;
  products?: CartBasketLine[];
  shipping_address?: Record<string, unknown>;
  billing_address?: Record<string, unknown>;
  shipToDiffAddress?: boolean;
  couponCode?: string | null;
  couponId?: string | null;
  couponDiscount?: number | null;
  giftWrap?: boolean;
  giftWrapType?: string;
  giftWrapName?: string;
  giftWrapCharge?: number;
  note?: string;
  finalPrice?: number | null;
  payableAmount?: number | null;
  paymentType?: string | null;
  gst?: number | null;
  priceWithoutGst?: number | null;
  price?: number | null;
  listedPrice?: number | null;
  shippingCharge?: number | null;
  isShippable?: boolean;
};

/** POST /basket/customer returns `{ data }`; POST /basket/customerUpdate returns `{ result }`. */
export function extractBasketFromMutation(response: unknown): CustomerBasketRow | null {
  if (!response || typeof response !== "object") return null;
  const root = response as Record<string, unknown>;
  const payload = root.data ?? root.result;
  if (!payload || typeof payload !== "object") return null;
  const basket = payload as CustomerBasketRow;
  if (!Array.isArray(basket.products)) return null;
  return basket;
}

export function mergeCustomerBasketCache(
  existing: CustomerBasketRow | null | undefined,
  incoming: CustomerBasketRow,
): CustomerBasketRow {
  return {
    ...existing,
    ...incoming,
    products: incoming.products ?? existing?.products ?? [],
    shipping_address: incoming.shipping_address ?? existing?.shipping_address,
    billing_address: incoming.billing_address ?? existing?.billing_address,
    _id: incoming._id ?? existing?._id,
    customer_id: incoming.customer_id ?? existing?.customer_id,
  };
}

export function basketProductsToCartLines(
  products: CustomerBasketRow["products"],
): CartBasketLine[] {
  if (!Array.isArray(products)) return [];
  return products
    .map((p) => {
      const product_id = p?.product_id ? String(p.product_id) : "";
      const selectedVariant = p?.selectedVariant ? String(p.selectedVariant) : "";
      const qty = Number(p?.qty ?? 0);
      if (!product_id || !selectedVariant || qty < 1) return null;
      const seo = typeof p?.seo === "string" ? p.seo : undefined;
      const inventoryBindingKey =
        typeof p?.inventoryBindingKey === "string" && p.inventoryBindingKey.trim()
          ? p.inventoryBindingKey.trim()
          : undefined;
      return {
        product_id,
        selectedVariant,
        qty,
        ...(seo ? { seo } : {}),
        ...(inventoryBindingKey ? { inventoryBindingKey } : {}),
      };
    })
    .filter(Boolean) as CartBasketLine[];
}
