import {
  parseOrderLineReturn,
  type BackendOrder,
  type BackendOrderProductLine,
} from "@/features/orders/orderMapper";
import type { MyReturnRecord } from "@/features/orders/ordersApi";

export function lineHasReturn(line: BackendOrderProductLine): boolean {
  return Boolean(parseOrderLineReturn(line.orderReturn));
}

export function buildReturnLockedLineIds(returns: MyReturnRecord[]): Set<string> {
  const locked = new Set<string>();
  for (const ret of returns) {
    if (ret.isCancelled) continue;
    const statusType = (ret.returnStatus?.type ?? "").toLowerCase();
    if (statusType === "cancelled") continue;

    for (const line of ret.lineItems ?? []) {
      if (line?._id) locked.add(String(line._id));
    }
  }
  return locked;
}

export function orderHasReturnableLines(
  order: BackendOrder,
  lockedLineIds: Set<string>,
): boolean {
  if (!order.isDelivered) return false;
  const lines = order.products ?? [];
  return lines.some((line) => {
    const lineId = line?._id ? String(line._id) : "";
    if (lineId && lockedLineIds.has(lineId)) return false;
    return !lineHasReturn(line);
  });
}

export function filterEligibleDeliveredOrders(
  orders: BackendOrder[],
  lockedLineIds: Set<string>,
): BackendOrder[] {
  return orders.filter((order) => orderHasReturnableLines(order, lockedLineIds));
}
