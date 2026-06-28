import { resolveMediaUrl } from "@/features/products/productMapper";

export type BackendOrderStatus = {
  _id?: string;
  title?: string;
  type?: string;
  colorCode?: string;
};

export type BackendOrderLineReturn = {
  _id?: string;
  returnNumber?: string | number;
  reason?: string;
  description?: string;
  total_price?: number;
  isRefunded?: boolean;
  isCancelled?: boolean;
  returnStatus?: { _id?: string; type?: string; title?: string };
  createdAt?: string;
};

export type BackendOrderProductLine = {
  _id?: string;
  qty?: number;
  price?: number;
  total?: number;
  gst?: number;
  taxName?: string;
  inventoryBindingKey?: string;
  finishLabel?: string;
  lineImage?: string;
  orderReturn?: BackendOrderLineReturn | null;
  product?: {
    _id?: string;
    productName?: string;
    seo?: string;
    allImages?: Array<{ image?: string }>;
  };
  variant?: { _id?: string };
};

/** Product title plus selected finish when present (e.g. "Hollow Gold Chain — White Gold"). */
export function orderLineDisplayName(line: BackendOrderProductLine): string {
  const base = line.product?.productName?.trim() || "Item";
  const finish = typeof line.finishLabel === "string" ? line.finishLabel.trim() : "";
  return finish ? `${base} — ${finish}` : base;
}

export type BackendOrder = {
  _id?: string;
  orderNumber?: string;
  createdAt?: string;
  updatedAt?: string;
  listedPrice?: number;
  finalPrice?: number;
  payableAmount?: number;
  price?: number;
  gst?: number;
  priceWithoutGst?: number;
  shippingCharge?: number;
  couponCode?: string | null;
  couponDiscount?: number;
  giftWrap?: boolean;
  giftWrapType?: string;
  giftWrapName?: string;
  giftWrapCharge?: number;
  note?: string;
  paymentType?: string;
  isDelivered?: boolean;
  isCancelled?: boolean;
  cancelledOn?: string;
  cancelledBy?: "user" | "admin";
  cancelReason?: string;
  cancelDescription?: string;
  isRefunded?: boolean;
  refundProcessedOn?: string;
  isShipped?: boolean;
  packedOn?: string;
  deliveredOn?: string;
  directShipment?: boolean;
  waybill?: string;
  orderStatus?: BackendOrderStatus | string;
  products?: BackendOrderProductLine[];
  address?: unknown;
  payment?: unknown;
};

export type OrderUiStatus =
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded"
  | "failed";

export function statusKeyFromOrder(order: BackendOrder): OrderUiStatus {
  if (order.isCancelled && order.isRefunded) return "refunded";
  if (order.isCancelled) return "cancelled";
  if (order.isDelivered) return "delivered";
  if (order.isShipped || Boolean(order.waybill?.trim())) return "shipped";
  const t = getOrderStatusType(order);
  if (t === "failed" || t.includes("fail")) return "failed";
  if (t === "cancelled" || t.includes("cancel")) return "cancelled";
  if (t === "delivered" || t.includes("deliver")) return "delivered";
  if (t.includes("ship") || t.includes("transit") || t === "packed") return "shipped";
  return "processing";
}

export type OrderSummary = {
  id: string;
  orderNumber: string;
  createdAt: string | null;
  total: number;
  statusLabel: string;
  statusTone: "success" | "warning" | "muted" | "danger";
  statusType: string;
  itemCount: number;
  thumbUrl: string;
};

export type OrderLineDisplay = {
  id: string;
  name: string;
  finishLabel?: string;
  qty: number;
  lineTotal: number;
  image: string;
  seo?: string;
};

export function getOrderStatusType(order: BackendOrder): string {
  const s = order.orderStatus;
  if (s && typeof s === "object" && typeof s.type === "string") {
    return s.type.toLowerCase();
  }
  if (typeof s === "string") return s.toLowerCase();
  if (order.isCancelled) return "cancelled";
  if (order.isDelivered) return "delivered";
  return "";
}

export function getOrderStatusLabel(order: BackendOrder): string {
  const s = order.orderStatus;
  if (order.isCancelled && order.isRefunded) return "Refund Processed";
  if (s && typeof s === "object" && s.title) return s.title;
  if (order.isCancelled) return "Cancelled";
  if (order.isDelivered) return "Delivered";
  return "Processing";
}

export function getOrderStatusTone(order: BackendOrder): OrderSummary["statusTone"] {
  if (order.isCancelled && order.isRefunded) return "success";
  if (order.isCancelled) return "danger";
  if (order.isDelivered) return "success";
  const t = getOrderStatusType(order);
  // Treat payment failures as a hard error — same tone as cancelled.
  if (t === "failed" || t.includes("fail")) return "danger";
  if (t.includes("pending") || t.includes("process")) return "warning";
  return "muted";
}

/** Gateway order awaiting payment (orderStatus.type === "pending"). */
export function isPendingPaymentOrder(order: BackendOrder): boolean {
  if (order.isCancelled || order.isDelivered) return false;
  if (getOrderStatusType(order) !== "pending") return false;
  if (String(order.paymentType || "") !== "gateway") return false;
  const payment = order.payment as { isPaymentAmountPaid?: boolean } | null | undefined;
  if (payment?.isPaymentAmountPaid === true) return false;
  return Number(order.payableAmount ?? 0) > 0;
}

function firstProductThumb(products?: BackendOrderProductLine[]): string {
  const line = products?.[0];
  const img =
    line?.lineImage ||
    line?.product?.allImages?.[0]?.image;
  return resolveMediaUrl(img);
}

export function mapOrderToSummary(order: BackendOrder): OrderSummary | null {
  const orderNumber = order.orderNumber ?? "";
  if (!orderNumber) return null;
  const id = order._id ? String(order._id) : orderNumber;
  const orderTax = Number(order.gst ?? 0);
  const itemsSubtotal = Number(order.priceWithoutGst ?? order.price ?? 0);
  const giftWrapCharge = Number(order.giftWrapCharge ?? 0);
  const shippingCharge = Number(order.shippingCharge ?? 0);
  const couponDiscount = Number(order.couponDiscount ?? 0);
  const computedTotal = Math.max(
    0,
    itemsSubtotal + orderTax + giftWrapCharge + shippingCharge - couponDiscount,
  );
  const storedTotal = Number(order.payableAmount ?? order.finalPrice ?? order.price ?? 0);
  const total =
    orderTax > 0 && storedTotal > 0 && storedTotal < computedTotal - 0.5
      ? computedTotal
      : storedTotal || computedTotal;
  return {
    id,
    orderNumber,
    createdAt: order.createdAt ?? null,
    total,
    statusLabel: getOrderStatusLabel(order),
    statusTone: getOrderStatusTone(order),
    statusType: getOrderStatusType(order),
    itemCount: order.products?.length ?? 0,
    thumbUrl: firstProductThumb(order.products),
  };
}

export function parseOrderLineReturn(
  orderReturn: BackendOrderProductLine["orderReturn"] | unknown,
): BackendOrderLineReturn | null {
  if (!orderReturn || typeof orderReturn !== "object") return null;
  return orderReturn as BackendOrderLineReturn;
}

export function resolveReturnLineAmount(line: BackendOrderProductLine): number {
  const total = Number(line.total ?? line.price ?? 0);
  const gst = Number(line.gst ?? 0);
  return Math.max(0, Math.round(total - gst));
}

export function mapOrderLines(products?: BackendOrderProductLine[]): OrderLineDisplay[] {
  if (!products?.length) return [];
  return products.map((line, index) => {
    const pid = line.product?._id ?? line._id ?? `line-${index}`;
    const img = line.lineImage || line.product?.allImages?.[0]?.image;
    const finishLabel =
      typeof line.finishLabel === "string" ? line.finishLabel.trim() : undefined;
    return {
      id: String(line._id ?? pid),
      name: orderLineDisplayName(line),
      finishLabel,
      qty: Math.max(1, Number(line.qty ?? 1)),
      lineTotal: Math.round(Number(line.total ?? line.price ?? 0)),
      image: resolveMediaUrl(img),
      seo: line.product?.seo,
    };
  });
}
