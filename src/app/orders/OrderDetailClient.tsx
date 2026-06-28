"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  BadgeCheck,
  ChevronDown,
  ChevronUp,
  Circle,
  Download,
  FileText,
  MapPin,
  MapPinned,
  Package,
  Receipt,
  RotateCcw,
  Sparkles,
  Truck,
  XCircle,
} from "lucide-react";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useCancelMyOrderMutation, useGetMyOrderDetailQuery } from "@/features/orders/ordersApi";
import {
  getOrderStatusLabel,
  getOrderStatusTone,
  isPendingPaymentOrder,
  mapOrderLines,
  orderLineDisplayName,
  parseOrderLineReturn,
  resolveReturnLineAmount,
  statusKeyFromOrder,
  type BackendOrder,
  type BackendOrderLineReturn,
  type BackendOrderProductLine,
} from "@/features/orders/orderMapper";
import { formatInr } from "@/lib/formatInr";
import { downloadOrderInvoice } from "@/lib/orderInvoiceDownload";
import GiftWrapDisplay from "@/app/components/cart/GiftWrapDisplay";
import CancelOrderDialog from "@/app/components/account/CancelOrderDialog";
import { toast } from "sonner";

const ACCOUNT_ORDER_HISTORY = "/account?tab=orders";

function toneClass(tone: ReturnType<typeof getOrderStatusTone>) {
  switch (tone) {
    case "success":
      return "bg-secondary/10 text-secondary ring-secondary/20";
    case "warning":
      return "bg-amber-50 text-amber-800 ring-amber-200/70";
    case "danger":
      return "bg-red-50 text-red-800 ring-red-200/70";
    default:
      return "bg-secondary/5 text-text-secondary ring-text-secondary/10";
  }
}

function formatDateTime(iso: string | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

type TrackStep = {
  key: string;
  title: string;
  done: boolean;
  active: boolean;
  subtitle: string | null;
  icon: "delivered" | "out" | "shipped" | "ordered" | "cancelled";
};

function parseMs(iso: string | undefined): number | null {
  if (!iso) return null;
  const ms = new Date(iso).getTime();
  return Number.isFinite(ms) ? ms : null;
}

function milestoneMs(order: BackendOrder): {
  ordered: number;
  shipped: number;
  out: number;
  delivered: number;
  synthetic: boolean;
} {
  const ordered = parseMs(order.createdAt) ?? Date.now();
  const shippedAt = parseMs(order.packedOn);
  const deliveredAt = parseMs(order.deliveredOn);
  const hasShipped = Boolean(order.isShipped) || Boolean(order.waybill?.trim());
  const hasDelivered = Boolean(order.isDelivered);

  if (hasShipped && shippedAt != null) {
    if (hasDelivered && deliveredAt != null) {
      const hasWaybill = Boolean(order.waybill?.trim());
      const out =
        hasWaybill && deliveredAt > shippedAt
          ? Math.round(shippedAt + (deliveredAt - shippedAt) * 0.55)
          : deliveredAt;
      return {
        ordered,
        shipped: shippedAt,
        out,
        delivered: deliveredAt,
        synthetic: false,
      };
    }
    return {
      ordered,
      shipped: shippedAt,
      out: shippedAt,
      delivered: shippedAt,
      synthetic: false,
    };
  }

  const updated = parseMs(order.updatedAt) ?? ordered;
  const span = Math.max(5 * 60 * 1000, updated - ordered);
  const synthetic = updated <= ordered + 90 * 1000;
  if (synthetic) {
    return {
      ordered,
      shipped: ordered + Math.round(span * 0.28),
      out: ordered + Math.round(span * 0.58),
      delivered: ordered + Math.round(span * 0.92),
      synthetic: true,
    };
  }
  return {
    ordered,
    shipped: Math.round(ordered + (updated - ordered) * 0.22),
    out: Math.round(ordered + (updated - ordered) * 0.58),
    delivered: updated,
    synthetic: true,
  };
}

function fmtMs(ms: number): string {
  return formatDateTime(new Date(ms).toISOString()) ?? "";
}

function buildTrackingSteps(order: BackendOrder): TrackStep[] {
  const waybill = Boolean(order.waybill?.trim());
  const cancelled = Boolean(order.isCancelled);
  const delivered = !cancelled && Boolean(order.isDelivered);
  const shipped =
    Boolean(order.isShipped) || waybill || statusKeyFromOrder(order) === "shipped" || delivered;
  const pendingPayment = isPendingPaymentOrder(order);
  const orderedDone = !pendingPayment;
  const ms = milestoneMs(order);

  const cancelledAt = formatDateTime(order.cancelledOn) ?? formatDateTime(order.updatedAt) ?? null;
  const shippedDone = shipped;
  const outDone = delivered;
  let activeKey: "ordered" | "shipped" | "out" | null = null;
  if (cancelled) {
    activeKey = null;
  } else if (pendingPayment) {
    activeKey = "ordered";
  } else if (!shippedDone) {
    activeKey = "shipped";
  } else if (!delivered && waybill) {
    activeKey = "out";
  }

  const outSubtitle = delivered
    ? fmtMs(ms.out)
    : shippedDone && waybill && !delivered
      ? "With delivery partner — awaiting delivery scan"
      : null;

  const base: TrackStep[] = [
    {
      key: "ordered",
      title: "Ordered",
      done: orderedDone,
      active: activeKey === "ordered",
      subtitle: orderedDone ? fmtMs(ms.ordered) : null,
      icon: "ordered",
    },
  ];

  const shippedStep: TrackStep = {
    key: "shipped",
    title: "Shipped",
    done: shippedDone,
    active: activeKey === "shipped",
    subtitle: shippedDone ? fmtMs(ms.shipped) : null,
    icon: "shipped",
  };

  const outStep: TrackStep = {
    key: "out",
    title: "Out for delivery",
    done: outDone,
    active: activeKey === "out",
    subtitle: outSubtitle,
    icon: "out",
  };

  const deliveredStep: TrackStep = {
    key: "delivered",
    title: "Delivered",
    done: delivered,
    active: false,
    subtitle: delivered ? fmtMs(ms.delivered) : null,
    icon: "delivered",
  };

  if (cancelled) {
    const cancelledStep: TrackStep = {
      key: "cancelled",
      title: "Cancelled",
      done: true,
      active: true,
      subtitle: cancelledAt,
      icon: "cancelled",
    };

    if (shippedDone) return [...base, shippedStep, cancelledStep];
    return [...base, cancelledStep];
  }

  return [...base, shippedStep, outStep, deliveredStep];
}

function StepGlyph({ kind, done, active }: { kind: TrackStep["icon"]; done: boolean; active: boolean }) {
  const Icon =
    kind === "cancelled"
      ? XCircle
      : kind === "delivered"
        ? BadgeCheck
        : kind === "out"
          ? MapPinned
          : kind === "shipped"
            ? Truck
            : Package;
  if (done) {
    return (
      <span
        className={`flex h-11 w-11 items-center justify-center rounded-full text-white shadow-lg ring-4 ${
          kind === "cancelled"
            ? "bg-red-600 shadow-red-600/25 ring-red-200/70"
            : "bg-secondary shadow-secondary/30 ring-secondary/20"
        }`}
      >
        <Icon className="h-5 w-5" strokeWidth={2.2} aria-hidden />
      </span>
    );
  }
  if (active) {
    return (
      <span
        className={`flex h-11 w-11 items-center justify-center rounded-full border-2 shadow-md ring-4 ${
          kind === "cancelled"
            ? "border-red-600 bg-red-50 text-red-700 ring-red-200/70"
            : "border-secondary bg-secondary/10 text-secondary ring-secondary/20"
        }`}
      >
        <Icon className="h-5 w-5" strokeWidth={2.2} aria-hidden />
      </span>
    );
  }
  return (
    <span className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-text-secondary/20 bg-white text-text-secondary/30 shadow-sm">
      <Circle className="h-5 w-5" strokeWidth={1.5} aria-hidden />
    </span>
  );
}

function returnStatusPillClass(ret: BackendOrderLineReturn): string {
  if (ret.isCancelled) return "bg-rose-100 text-rose-700";
  const t = (ret.returnStatus?.type ?? "").toLowerCase();
  if (ret.isRefunded || t === "refunded") return "bg-emerald-100 text-emerald-700";
  if (t === "pending") return "bg-amber-100 text-amber-700";
  if (t === "cancelled") return "bg-rose-100 text-rose-700";
  return "bg-blue-100 text-blue-700";
}

function ReturnStatusBadge({ ret }: { ret: BackendOrderLineReturn }) {
  const label =
    ret.returnStatus?.title ??
    ret.returnStatus?.type ??
    (ret.isCancelled ? "Cancelled" : "Return in progress");
  return (
    <span
      className={`inline-flex w-fit rounded-full px-2 md:px-2.5 py-1 text-[10px] md:text-xs font-semibold tracking-wide ${returnStatusPillClass(ret)}`}
    >
      {label}
    </span>
  );
}

function OrderReturnsPanel({ products }: { products: BackendOrderProductLine[] }) {
  const rows = products
    .map((line) => ({ line, ret: parseOrderLineReturn(line.orderReturn) }))
    .filter((x): x is { line: BackendOrderProductLine; ret: BackendOrderLineReturn } => x.ret !== null);

  if (!rows.length) return null;

  return (
    <div className="mt-5 rounded-xl border border-secondary/20 bg-gradient-to-br from-secondary/5 via-white to-secondary/[0.02] p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary/15 text-secondary ring-1 ring-secondary/20">
            <RotateCcw className="h-4 w-4" strokeWidth={2.2} aria-hidden />
          </span>
          <div>
            <p className="text-sm font-bold   tracking-[0.22em] text-secondary/80">Return & refund</p>
            <p className="mt-0.5 text-xs text-text-secondary">Only items you returned or exchanged appear here.</p>
          </div>
        </div>
      </div>
      <ul className="space-y-3">
        {rows.map(({ line, ret }) => {
          const name = orderLineDisplayName(line);
          const amt = resolveReturnLineAmount(line);
          return (
            <li
              key={String(line._id ?? name)}
              className="rounded-xl border border-text-secondary/10 bg-white p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="min-w-0 flex-1 text-sm font-semibold text-text-primary">{name}</p>
                <ReturnStatusBadge ret={ret} />
              </div>
              <dl className="mt-3 space-y-1.5 text-xs text-text-secondary">
                {ret.reason ? (
                  <div className="flex gap-2">
                    <dt className="shrink-0 font-medium text-text-secondary/70">Reason</dt>
                    <dd className="min-w-0 break-words">{ret.reason}</dd>
                  </div>
                ) : null}
                {ret.returnNumber != null && String(ret.returnNumber).length ? (
                  <div className="flex gap-2">
                    <dt className="shrink-0 font-medium text-text-secondary/70">Request</dt>
                    <dd className="font-mono text-text-primary">#{ret.returnNumber}</dd>
                  </div>
                ) : null}
                {Number.isFinite(amt) && amt > 0 ? (
                  <div className="flex gap-2">
                    <dt className="shrink-0 font-medium text-text-secondary/70">Line amount</dt>
                    <dd className="font-semibold text-secondary">{formatInr(amt)}</dd>
                  </div>
                ) : null}
                {ret.isRefunded || (ret.returnStatus?.type ?? "").toLowerCase() === "refunded" ? (
                  <p className="pt-1 text-sm font-semibold   tracking-wide text-secondary">Refund processed for this line</p>
                ) : null}
              </dl>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function OrderTrackingPanel({ order, syntheticTimes }: { order: BackendOrder; syntheticTimes: boolean }) {
  const steps = useMemo(() => buildTrackingSteps(order), [order]);

  return (
    <div className="mt-4 rounded-xl border border-secondary/15 bg-gradient-to-br from-secondary/[0.03] via-white to-secondary/[0.02] p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
        <p className="text-sm font-bold   tracking-[0.22em] text-secondary/70">Shipment progress</p>
        {syntheticTimes ? (
          <p className="text-xs font-medium   tracking-wider text-text-secondary/60">Milestone times are estimated</p>
        ) : null}
      </div>
      <ol className="relative pl-1">
        {steps.map((step, idx) => {
          const lineDone = step.done;
          return (
            <li key={step.key} className="relative flex gap-4 pb-9 last:pb-0">
              {idx < steps.length - 1 ? (
                <span
                  className={`absolute left-[21px] top-[44px] bottom-0 w-[3px] rounded-full ${
                    lineDone ? "bg-gradient-to-b from-secondary/60 to-secondary" : "bg-text-secondary/10"
                  }`}
                  aria-hidden
                />
              ) : null}
              <div className="relative z-10 shrink-0">
                <StepGlyph kind={step.icon} done={step.done} active={step.active} />
              </div>
              <div className="min-w-0 flex-1 pb-1">
                <p
                  className={`text-sm font-medium tracking-tight ${
                    step.done ? "text-text-primary" : step.active ? "text-secondary" : "text-text-secondary/40"
                  }`}
                >
                  {step.title}
                  {step.done ? (
                    <span className="ml-2 inline-flex items-center rounded-full bg-secondary/10 px-2 py-0.5 text-xs font-medium   tracking-wide text-secondary">
                      Done
                    </span>
                  ) : null}
                  {step.active ? (
                    <span className="ml-2 inline-flex items-center rounded-full bg-secondary/10 px-2 py-0.5 text-xs font-medium   tracking-wide text-secondary">
                      Current
                    </span>
                  ) : null}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-text-secondary/70">
                  {step.subtitle ?? (!step.done ? "Pending" : "")}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default function OrderDetailClient() {
  const searchParams = useSearchParams();
  const params = useParams() as { orderNumber?: string | string[] };
  const qRaw = searchParams.get("order") ?? searchParams.get("orderNumber") ?? "";
  const fromQuery = qRaw ? decodeURIComponent(qRaw.trim()) : "";
  const p = params?.orderNumber;
  const fromParam = Array.isArray(p)
    ? decodeURIComponent(String(p[0] ?? ""))
    : typeof p === "string" && p
      ? decodeURIComponent(p)
      : "";
  const orderNumber = fromQuery || fromParam;

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const [trackOpen, setTrackOpen] = useState(false);
  const [invoiceBusy, setInvoiceBusy] = useState(false);
  const [cancelMyOrder, cancelState] = useCancelMyOrderMutation();
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const autoOpenedTracking = useRef(false);

  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);

  const { data, isLoading, isError } = useGetMyOrderDetailQuery(orderNumber, {
    skip: !mounted || !isAuthenticated || !orderNumber,
  });

  const timeMeta = useMemo(() => {
    if (!data) {
      return { ordered: 0, shipped: 0, out: 0, delivered: 0, synthetic: false };
    }
    return milestoneMs(data);
  }, [data]);

  useEffect(() => {
    if (!data) return;
    if (typeof window === "undefined") return;
    if (window.location.hash !== "#order-tracking") return;
    requestAnimationFrame(() => {
      document.getElementById("order-tracking")?.scrollIntoView({ behavior: "smooth", block: "start" });
      setTrackOpen(true);
    });
  }, [orderNumber, data]);

  useEffect(() => {
    if (!data || autoOpenedTracking.current) return;
    const hasReturn = (data.products ?? []).some((p) => parseOrderLineReturn(p.orderReturn));
    if (data.isDelivered || data.isShipped || Boolean(data.waybill?.trim()) || hasReturn) {
      setTrackOpen(true);
      autoOpenedTracking.current = true;
    }
  }, [data]);

  const onInvoice = async () => {
    if (!orderNumber || invoiceBusy) return;
    setInvoiceBusy(true);
    try {
      const ok = await downloadOrderInvoice(orderNumber);
      if (ok) {
        toast.success("Invoice downloaded — check your Downloads folder.");
      }
    } finally {
      setInvoiceBusy(false);
    }
  };

  const onCancel = async (cancelPayload: {
    cancelReason: string;
    cancelDescription: string;
  }): Promise<boolean> => {
    if (!data?._id || cancelState.isLoading) return false;
    if (data.isDelivered || data.isCancelled) return false;
    try {
      const res = await cancelMyOrder({
        orderId: String(data._id),
        cancelReason: cancelPayload.cancelReason,
        cancelDescription: cancelPayload.cancelDescription,
      }).unwrap();
      const body = res as { messagge?: string; message?: string; variant?: string };
      const msg = body?.messagge || body?.message || "Order updated.";
      if ((body?.variant || "").toLowerCase() === "error") {
        toast.error(msg);
        return false;
      }
      toast.success(msg);
      return true;
    } catch (e) {
      toast.error("Could not cancel this order. Please try again.");
      return false;
    }
  };

  if (!mounted) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-text-secondary">
        Loading…
      </div>
    );
  }

  if (!orderNumber) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="heading-font text-2xl font-light text-text-primary">Missing order</h1>
        <p className="mt-3 text-sm text-text-secondary">Open an order from your order history.</p>
        <Link
          href={ACCOUNT_ORDER_HISTORY}
          className="mt-6 inline-block btn-hover bg-secondary px-6 py-2.5 text-sm font-semibold text-white"
        >
          Order history
        </Link>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="heading-font text-3xl font-light text-text-primary">Order</h1>
        <p className="mt-3 text-sm text-text-secondary">Sign in to view this order.</p>
        <Link href="/login" className="mt-6 inline-block btn-hover bg-secondary px-6 py-2.5 text-sm font-semibold text-white">
          Login
        </Link>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-10">
        <div className="h-8 w-40 animate-pulse rounded-xl bg-secondary/10" />
        <div className="h-48 animate-pulse rounded-3xl bg-gradient-to-br from-secondary/5 to-secondary/10" />
        <div className="h-32 animate-pulse rounded-xl bg-secondary/5" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="heading-font text-2xl font-light text-text-primary">Order not found</h1>
        <p className="mt-3 text-sm text-text-secondary">We could not load this order. Check the order number or try again later.</p>
        <Link
          href={ACCOUNT_ORDER_HISTORY}
          className="mt-6 inline-block btn-hover bg-secondary px-6 py-2.5 text-sm font-semibold text-white"
        >
          Back to order history
        </Link>
      </div>
    );
  }

  const order = data;
  const lines = mapOrderLines(order.products);
  const tone = getOrderStatusTone(order);
  const status = getOrderStatusLabel(order);
  const statusKey = statusKeyFromOrder(order);
  const pendingPayment = isPendingPaymentOrder(order);
  const canCancelOrder =
    !order.isDelivered && !order.isCancelled && statusKey !== "failed" && !pendingPayment;

  const orderTax = Number(order.gst ?? 0);
  const itemsSubtotal = Number(order.priceWithoutGst ?? order.price ?? 0);
  const couponDiscount = Number(order.couponDiscount ?? 0);
  const couponCode = order.couponCode ? String(order.couponCode) : "";
  const giftWrapEnabled = Boolean(order.giftWrap);
  const giftWrapType =
    typeof order.giftWrapType === "string" && order.giftWrapType.trim()
      ? order.giftWrapType.trim()
      : null;
  const giftWrapCharge = Number(order.giftWrapCharge ?? 0);
  const giftWrapName =
    typeof order.giftWrapName === "string" && order.giftWrapName.trim()
      ? order.giftWrapName.trim()
      : "";
  const shippingCharge = Number(order.shippingCharge ?? 0);
  const computedTotal = Math.max(
    0,
    itemsSubtotal + orderTax + giftWrapCharge + shippingCharge - couponDiscount,
  );
  const storedTotal = Number(order.payableAmount ?? order.finalPrice ?? 0);
  const total =
    orderTax > 0 && storedTotal > 0 && storedTotal < computedTotal - 0.5
      ? computedTotal
      : storedTotal || computedTotal;
  const orderNote = order.note ? String(order.note).trim() : "";
  const paymentType = order.paymentType ? String(order.paymentType) : "";
  const paymentLabel =
    paymentType === "cash"
      ? "Cash on Delivery"
      : paymentType === "gateway"
        ? "Online (Card / UPI / Wallet)"
        : paymentType || "—";

  const addr = (() => {
    const raw = order.address as
      | undefined
      | null
      | {
          firstName?: string;
          lastName?: string;
          address?: string;
          city?: string;
          pinCode?: string;
          type?: string;
          state?: { name?: string } | string;
        }
      | Array<{
          firstName?: string;
          lastName?: string;
          address?: string;
          city?: string;
          pinCode?: string;
          type?: string;
          state?: { name?: string } | string;
        }>;

    if (!raw) return undefined;
    const list = Array.isArray(raw) ? raw : [raw];
    const shipping = list.find((a) => String(a?.type ?? "").toLowerCase() === "shipping");
    const billing = list.find((a) => String(a?.type ?? "").toLowerCase() === "billing");
    return shipping ?? billing ?? list[0];
  })();

  const stateName =
    addr?.state && typeof addr.state === "object" ? addr.state.name : typeof addr?.state === "string" ? addr.state : "";

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:py-10 overflow-hidden">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
        <Link
          href={ACCOUNT_ORDER_HISTORY}
          className="group inline-flex items-center gap-2 rounded-full border border-text-secondary/20 bg-white px-4 py-2 text-sm font-medium text-secondary shadow-sm transition hover:border-secondary/40"
        >
          <ArrowLeft className="h-4 w-4 transition group-hover:-translate-x-0.5" />
          All orders
        </Link>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.05 }}
        className="relative mt-6 overflow-visible rounded-xl border border-text-secondary/20 bg-gradient-to-br from-white via-secondary/[0.02] to-secondary/[0.04] p-5 sm:p-8"
      >
        <div className="pointer-events-none absolute -right-20 -top-20 z-0 h-56 w-56 rounded-full bg-secondary/5 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-0 z-0 h-32 w-32 rounded-full bg-secondary/[0.03] blur-2xl" />

        <div className="relative z-10 space-y-4">
          <div className="flex gap-3 flex-row flex-wrap items-start justify-between">
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-xs font-semibold   tracking-[0.14em] text-secondary">
                <Sparkles className="h-3.5 w-3.5" />
                Order detail
              </p>
              <h1 className="mt-2 heading-font text-xl md:text-2xl font-light tracking-tight text-text-primary">
                #{order.orderNumber}
              </h1>
              <p className="mt-2 text-sm text-text-secondary">
                {order.createdAt
                  ? new Date(order.createdAt).toLocaleString("en-IN", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : ""}
              </p>
            </div>
            <span className={`inline-flex w-fit shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ring-1 ${toneClass(tone)}`}>
              {status}
            </span>
          </div>

          <div className="flex flex-wrap gap-3 border-t border-text-secondary/10 pt-4">
            <button
              type="button"
              onClick={() => setTrackOpen((v) => !v)}
              className="btn-hover inline-flex min-h-[44px] min-w-[120px] flex-1 items-center justify-center gap-2 rounded-xl bg-secondary px-5 text-sm font-semibold   tracking-wide text-white shadow-sm transition hover:bg-secondary/90 sm:flex-none sm:px-6"
            >
              <Truck className="h-4 w-4 shrink-0" />
              Track
              {trackOpen ? <ChevronUp className="h-4 w-4 shrink-0 opacity-90" /> : <ChevronDown className="h-4 w-4 shrink-0 opacity-90" />}
            </button>
            <button
              type="button"
              onClick={onInvoice}
              disabled={invoiceBusy}
              className="blob-btn inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-text-secondary/20 bg-white px-5 text-sm font-semibold   tracking-wide text-text-primary shadow-sm transition hover:border-secondary/40 disabled:opacity-50 sm:flex-none sm:px-6"
            >
              <Download className="h-4 w-4 shrink-0" />
              {invoiceBusy ? "…" : "Invoice"}
            </button>
            {canCancelOrder ? (
              <button
                type="button"
                onClick={() => setCancelConfirmOpen(true)}
                disabled={cancelState.isLoading}
                className="blob-btn inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-text-secondary/20 bg-white px-5 text-sm font-semibold   tracking-wide text-text-primary shadow-sm transition hover:border-secondary/40 disabled:opacity-50 sm:flex-none sm:px-6"
              >
                <XCircle className="h-4 w-4 shrink-0" />
                {cancelState.isLoading ? "Cancelling…" : "Cancel"}
              </button>
            ) : null}
          </div>
        </div>

        <div className="relative z-10 mt-6 grid gap-4 sm:grid-cols-2">
          <div
            id="order-tracking"
            className="rounded-xl border border-text-secondary/20 bg-white p-4 scroll-mt-24"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-text-secondary">
                <Truck className="h-4 w-4 text-secondary" />
                <span className="text-xs font-semibold   tracking-wider">Shipping & tracking</span>
              </div>
              {/* <button
                type="button"
                onClick={() => setTrackOpen(true)}
                className="shrink-0 rounded-xl bg-secondary px-3 py-1.5 text-xs font-bold   tracking-wider text-white shadow-sm transition hover:bg-secondary/90 sm:hidden"
              >
                Track
              </button> */}
            </div>
            {order.isCancelled ? (
              <div className={`mt-3 rounded-xl px-3 py-2 ${order.isRefunded ? "bg-emerald-50" : "bg-red-50"}`}>
                <p className="text-sm font-semibold text-text-primary">
                  {order.isRefunded ? "Refund processed" : "Order cancelled"}
                </p>
                <p className="mt-0.5 text-xs text-text-secondary">
                  {order.isRefunded
                    ? formatDateTime(order.refundProcessedOn) ??
                      formatDateTime(order.updatedAt) ??
                      formatDateTime(order.createdAt)
                    : formatDateTime(order.cancelledOn) ??
                      formatDateTime(order.updatedAt) ??
                      formatDateTime(order.createdAt)}
                </p>
                {order.isRefunded ? (
                  <p className="mt-2 text-xs leading-relaxed text-text-secondary">
                    Your payment refund has been processed. It may take 5–7 business days to
                    reflect in your account.
                  </p>
                ) : null}
                {!order.isRefunded && order.cancelReason ? (
                  <div className="mt-2 border-t border-red-100 pt-2">
                    <p className="text-xs font-medium text-text-primary">
                      Reason: {order.cancelReason}
                    </p>
                    {order.cancelDescription ? (
                      <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                        {order.cancelDescription}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : order.isDelivered ? (
              <div className="mt-3 rounded-xl bg-secondary/5 px-3 py-2">
                <p className="text-sm font-semibold text-text-primary">Delivered to your address</p>
                <p className="mt-0.5 text-xs text-text-secondary">
                  {formatDateTime(order.deliveredOn) ??
                    formatDateTime(order.updatedAt) ??
                    formatDateTime(order.createdAt)}
                </p>
              </div>
            ) : order.waybill ? (
              <p className="mt-2 font-mono text-xs text-text-primary">
                Waybill: <span className="font-semibold">{order.waybill}</span>
              </p>
            ) : order.isShipped ? (
              <div className="mt-3 rounded-lg bg-secondary/5 px-3 py-2">
                <p className="text-sm font-semibold text-text-primary">Shipped</p>
                <p className="mt-0.5 text-xs text-text-secondary">
                  {formatDateTime(order.packedOn) ?? "On the way to you"}
                </p>
              </div>
            ) : (
              <p className="mt-2 text-sm text-text-secondary">Tracking will appear when shipped.</p>
            )}
            {(order.products ?? []).some((p) => parseOrderLineReturn(p.orderReturn)) ? (
              <p className="mt-3 rounded-xl bg-secondary/5 px-3 py-2 text-xs leading-relaxed text-text-primary">
                <span className="font-semibold">Return or refund on this order.</span> Open{" "}
                <span className="font-semibold">Track</span> below to see status per returned item.
              </p>
            ) : null}
          </div>
          <div className="rounded-xl border border-text-secondary/20 bg-white p-4">
            <div className="flex items-center gap-2 text-text-secondary">
              <Package className="h-4 w-4 text-secondary" />
              <span className="text-xs font-semibold   tracking-wider">Total</span>
            </div>
            <p className="mt-2 text-2xl font-semibold text-secondary">{formatInr(total)}</p>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {trackOpen ? (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="relative overflow-hidden"
            >
              <OrderTrackingPanel order={order} syntheticTimes={timeMeta.synthetic} />
              <OrderReturnsPanel products={order.products ?? []} />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </motion.div>

      {addr ? (
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mt-6 rounded-xl border border-text-secondary/20 bg-white p-5"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-text-secondary">
            <MapPin className="h-4 w-4 text-secondary" />
            Delivery address
          </div>
          <p className="mt-3 text-sm leading-relaxed text-text-primary">
            {[addr.firstName, addr.lastName].filter(Boolean).join(" ")}
            <br />
            {[addr.address, addr.city, stateName, addr.pinCode].filter(Boolean).join(", ")}
          </p>
        </motion.section>
      ) : null}

      {orderNote ? (
        <section className="mt-6 rounded-xl border border-text-secondary/20 bg-white p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-text-primary">
            <FileText className="h-4 w-4 text-secondary" />
            Order note
          </div>
          <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-text-primary">
            {orderNote}
          </p>
        </section>
      ) : null}

      <section className="mt-6 rounded-xl border border-text-secondary/20 bg-white p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-text-secondary">
          <Receipt className="h-4 w-4 text-secondary" />
          Payment summary
        </div>
        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex items-center justify-between">
            <dt className="text-text-primary/90">Items subtotal</dt>
            <dd className="font-medium text-text-primary">{formatInr(itemsSubtotal)}</dd>
          </div>
          {couponDiscount > 0 ? (
            <div className="flex items-center justify-between text-secondary">
              <dt>
                Coupon discount{couponCode ? ` (${couponCode})` : ""}
              </dt>
              <dd className="font-medium">- {formatInr(couponDiscount)}</dd>
            </div>
          ) : null}
          {giftWrapEnabled ? (
            <GiftWrapDisplay type={giftWrapType} name={giftWrapName} charge={giftWrapCharge} />
          ) : null}
          <div className="flex items-center justify-between">
            <dt className="text-text-primary/90">Shipping</dt>
            <dd className="font-medium text-text-primary">
              {shippingCharge > 0 ? formatInr(shippingCharge) : "Free"}
            </dd>
          </div>
          {orderTax > 0 ? (
            <div className="flex items-center justify-between">
              <dt className="text-text-primary/90">
                {(order.products ?? []).find((p) => p?.taxName && String(p.taxName).trim())
                  ?.taxName?.trim() || "Taxes"}
              </dt>
              <dd className="font-medium text-text-primary">{formatInr(orderTax)}</dd>
            </div>
          ) : null}
          <div className="mt-3 flex items-center justify-between border-t border-text-secondary/10 pt-3 text-base">
            <dt className="font-semibold text-text-primary">Total paid</dt>
            <dd className="font-semibold text-secondary">{formatInr(total)}</dd>
          </div>
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <dt>Payment method</dt>
            <dd>{paymentLabel}</dd>
          </div>
        </dl>
      </section>

      <section className="mt-8">
        <h2 className="heading-font text-xl font-light text-text-primary">Items in this order</h2>
        {lines.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-text-secondary/20 bg-white px-4 py-8 text-center text-sm text-text-secondary">
            Line items could not be loaded for this order.
          </p>
        ) : (
          <ul className="mt-4 space-y-4">
            {lines.map((line, i) => {
              const prod = order.products?.find((p) => String(p._id ?? "") === line.id);
              const ret = prod ? parseOrderLineReturn(prod.orderReturn) : null;
              return (
              <motion.li
                key={line.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 * Math.min(i, 6) }}
                className={`group flex gap-3 rounded-[14px] border bg-white p-3 transition sm:gap-4 sm:rounded-xl sm:p-5 sm:hover:border-secondary/30 ${
                  ret
                    ? ret.isCancelled
                      ? "border-secondary/20"
                      : (ret.returnStatus?.type ?? "").toLowerCase() === "pending"
                        ? "border-secondary/20"
                        : ret.isRefunded || (ret.returnStatus?.type ?? "").toLowerCase() === "refunded"
                          ? "border-secondary/20"
                          : "border-secondary/20"
                    : "border-text-secondary/20"
                }`}
              >
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-secondary/5 sm:h-24 sm:w-24">
                  {line.image ? (
                    <Image src={line.image} alt="" fill className="object-cover transition duration-500 group-hover:scale-105" sizes="96px" />
                  ) : (
                    <div className="grid h-full place-items-center text-text-secondary">
                      <Package className="h-6 w-6 sm:h-8 sm:w-8" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      {line.seo ? (
                        <Link
                          href={`/product-details?id=${encodeURIComponent(line.seo)}`}
                          className="text-sm sm:text-base font-semibold text-text-primary transition hover:text-secondary line-clamp-2"
                        >
                          {line.name}
                        </Link>
                      ) : (
                        <p className="text-sm sm:text-base font-semibold text-text-primary line-clamp-2">{line.name}</p>
                      )}
                    </div>
                    {ret ? (
                      <div className="shrink-0">
                        <ReturnStatusBadge ret={ret} />
                      </div>
                    ) : null}
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-text-secondary">
                    <span>Qty {line.qty}</span>
                    {prod && Number(prod.gst ?? 0) > 0 ? (
                      <>
                        <span className="text-text-secondary/80">|</span>
                        <span>{(prod.taxName && String(prod.taxName).trim()) || "Tax"}: {formatInr(Number(prod.gst))}</span>
                      </>
                    ) : null}
                  </div>
                  <p className="mt-2 text-sm sm:text-lg font-semibold text-secondary">
                    {formatInr(ret && prod ? resolveReturnLineAmount(prod) : line.lineTotal)}
                  </p>
                </div>
              </motion.li>
            );
            })}
          </ul>
        )}
      </section>

      <CancelOrderDialog
        open={cancelConfirmOpen}
        orderNumber={order.orderNumber ? String(order.orderNumber) : undefined}
        busy={cancelState.isLoading}
        onClose={() => {
          if (cancelState.isLoading) return;
          setCancelConfirmOpen(false);
        }}
        onConfirm={async (payload) => {
          const ok = await onCancel(payload);
          if (ok) setCancelConfirmOpen(false);
        }}
      />
    </div>
  );
}
