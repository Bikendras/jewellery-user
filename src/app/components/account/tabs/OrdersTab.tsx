"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import {
  Package,
  Truck,
  CheckCircle2,
  Clock3,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Download,
  Loader2,
  RefreshCcw,
  RotateCcw,
  Search,
  XCircle,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import Script from "next/script";
import { toast } from "sonner";
import { useCancelMyOrderMutation, useCreateReturnRequestMutation, useGetMyOrdersQuery, useGetMyReturnsQuery, MY_ORDERS_PAGE_SIZE } from "@/features/orders/ordersApi";
import {
  isPendingPaymentOrder,
  mapOrderToSummary,
  orderLineDisplayName,
  statusKeyFromOrder,
  type BackendOrder,
} from "@/features/orders/orderMapper";
import CancelOrderDialog from "@/app/components/account/CancelOrderDialog";
import NewReturnDrawer from "@/app/components/account/NewReturnDrawer";
import { resolveMediaUrl } from "@/features/products/productMapper";
import { usePreviewCheckoutLinesMutation } from "@/features/cart/cartApi";
import {
  clearBuyNowSession,
  saveBuyAgainSession,
  type BuyAgainDisplayItem,
} from "@/lib/syncCheckoutBasket";
import {
  clearCheckoutSuccessPending,
  saveCheckoutSuccess,
} from "@/lib/checkoutSuccessSession";
import { downloadOrderInvoice } from "@/lib/orderInvoiceDownload";
import { orderDetailHref } from "@/lib/orderRoutes";
import { openRazorpayCheckout } from "@/lib/razorpayCheckout";
import {
  buildReturnLockedLineIds,
  orderHasReturnableLines,
} from "@/lib/returnEligibility";
import { toDisplayMessage } from "@/lib/utils";
import {
  useRazorpayRetryPaymentMutation,
  useUpdatePaymentResponseMutation,
} from "@/features/payment/paymentApi";
import { useRouter } from "next/navigation";

function formatInr(amount: number): string {
  const n = Number(amount);
  if (!Number.isFinite(n)) return "—";
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

function formatDate(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

/* ------------------------------------------------------- */
/* COMPONENT */
/* ------------------------------------------------------- */

export default function OrdersTab() {
  const router = useRouter();
  const [activeFilter, setActiveFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [cancelConfirm, setCancelConfirm] = useState<BackendOrder | null>(null);
  const [refundOrder, setRefundOrder] = useState<BackendOrder | null>(null);
  const [cancelMyOrder, cancelState] = useCancelMyOrderMutation();
  const [createReturnRequest, { isLoading: createReturnBusy }] = useCreateReturnRequestMutation();

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 400);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    setPage(1);
  }, [activeFilter, debouncedQuery]);

  const { data, isFetching, isLoading } = useGetMyOrdersQuery({
    page,
    limit: MY_ORDERS_PAGE_SIZE,
    statusFilter: activeFilter,
    search: debouncedQuery,
  });

  const listOrders = useMemo(() => {
    const list = data?.orders ?? [];
    return [...list].sort((a, b) => {
      const at = new Date(a.createdAt ?? 0).getTime();
      const bt = new Date(b.createdAt ?? 0).getTime();
      return bt - at;
    });
  }, [data?.orders]);

  const filteredOrders = useMemo(
    () => listOrders.filter((o) => mapOrderToSummary(o)),
    [listOrders],
  );

  const hasDeliveredOnPage = useMemo(
    () =>
      filteredOrders.some(
        (o) => o.isDelivered || statusKeyFromOrder(o) === "delivered",
      ),
    [filteredOrders],
  );

  const { data: allReturnsData } = useGetMyReturnsQuery(
    { statusBucket: "all", search: "", page: 1, limit: 200 },
    { skip: !hasDeliveredOnPage && !refundOrder },
  );

  const returnLockedLineIds = useMemo(
    () => buildReturnLockedLineIds(allReturnsData?.returns ?? []),
    [allReturnsData?.returns],
  );

  const stats = data?.stats ?? {
    total: 0,
    shipped: 0,
    delivered: 0,
    processing: 0,
    failed: 0,
    cancelled: 0,
  };

  const filteredTotal = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(filteredTotal / MY_ORDERS_PAGE_SIZE));

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const handleConfirmCancelOrder = async (cancelPayload: {
    cancelReason: string;
    cancelDescription: string;
  }) => {
    if (!cancelConfirm?._id) return;
    try {
      const res = await cancelMyOrder({
        orderId: String(cancelConfirm._id),
        cancelReason: cancelPayload.cancelReason,
        cancelDescription: cancelPayload.cancelDescription,
      }).unwrap();
      const body = res as { messagge?: string; message?: string; variant?: string };
      const msg = body?.messagge || body?.message || "Order updated.";
      if ((body?.variant || "").toLowerCase() === "error") {
        toast.error(msg);
        return;
      }
      toast.success(msg);
      setCancelConfirm(null);
    } catch (e) {
      toast.error("Could not cancel this order. Please try again.");
    }
  };

  return (
    <section className="space-y-4 md:space-y-8 overflow-x-hidden">
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
      />
      {/* Header */}
      <div className="rounded-xl bg-white border border-secondary/10 shadow-[0_20px_60px_rgba(0,0,0,.05)] p-6 md:p-8">
        <div className="flex flex-col xl:flex-row xl:items-end xl:justify-between gap-6">
          <div>
            <p className="  tracking-[4px] text-sm text-text-secondary mb-3">
              Purchase History
            </p>

            <h2 className="heading-font text-lg md:text-xl text-text-primary">
              Your Orders
            </h2>

            {/* <p className="text-text-secondary mt-3 max-w-2xl leading-7">
              Review active shipments, revisit previous purchases,
              download invoices, and reorder timeless favourites.
            </p> */}
          </div>

          {/* Search */}
          <div className="relative w-full xl:w-[320px]">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
            />

            <input
              type="text"
              placeholder="Search by order or product"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-12 w-full rounded-xl border border-secondary/10 bg-background/30 pl-11 pr-4 outline-none focus:border-secondary"
            />
          </div>
        </div>

        {/* Filters */}
        <div className="mt-7 flex flex-nowrap md:flex-wrap gap-3 overflow-x-auto no-scrollbar">
          <FilterButton
            label="All Orders"
            active={activeFilter === "all"}
            onClick={() => setActiveFilter("all")}
          />

          <FilterButton
            label="Processing"
            active={activeFilter === "processing"}
            onClick={() => setActiveFilter("processing")}
          />

          <FilterButton
            label="Shipped"
            active={activeFilter === "shipped"}
            onClick={() => setActiveFilter("shipped")}
          />

          <FilterButton
            label="Delivered"
            active={activeFilter === "delivered"}
            onClick={() => setActiveFilter("delivered")}
          />

          {/* <FilterButton
            label="Failed"
            active={activeFilter === "failed"}
            onClick={() => setActiveFilter("failed")}
          /> */}

          <FilterButton
            label="Cancelled"
            active={activeFilter === "cancelled"}
            onClick={() => setActiveFilter("cancelled")}
          />
        </div>
      </div>

      {/* Summary Cards */}
      <div className="flex md:grid md:grid-cols-5 md:gap-5 overflow-hidden rounded-xl md:rounded-none border border-secondary/10 md:border-0">
        <MiniCard
          title="Total Orders"
          value={String(stats.total)}
          icon={<Package size={18} />}
        />

        <MiniCard
          title="In Transit"
          value={String(stats.shipped)}
          icon={<Truck size={18} />}
        />

        <MiniCard
          title="Delivered"
          value={String(stats.delivered)}
          icon={<CheckCircle2 size={18} />}
        />

        {/* <MiniCard
          title="Pending"
          value={String(stats.processing)}
          icon={<Clock3 size={18} />}
        /> */}

        <MiniCard
          title="Failed"
          value={String(stats.failed)}
          icon={<XCircle size={18} />}
        />
      </div>

      {/* Orders List */}
      <div className="space-y-5">
        {isLoading || (isFetching && filteredOrders.length === 0) ? (
          <div className="rounded-[30px] bg-white border border-dashed border-secondary/20 p-12 text-center text-text-secondary">
            Loading orders…
          </div>
        ) : filteredOrders.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            {filteredOrders.map((order) => (
              <OrderCard
                key={order._id ?? order.orderNumber}
                order={order}
                onView={() => {
                  const summary = mapOrderToSummary(order);
                  if (!summary) return;
                  router.push(orderDetailHref(summary.orderNumber));
                }}
                onCancel={() => setCancelConfirm(order)}
                cancelBusy={cancelState.isLoading && String(cancelConfirm?._id ?? "") === String(order._id ?? "")}
                canRequestRefund={orderHasReturnableLines(order, returnLockedLineIds)}
                onRefund={() => setRefundOrder(order)}
              />
            ))}

            {filteredTotal > 0 ? (
              <OrdersPaginationBar
                page={page}
                totalPages={totalPages}
                pageSize={MY_ORDERS_PAGE_SIZE}
                totalItems={filteredTotal}
                isBusy={isFetching}
                onPrev={() => setPage((p) => Math.max(1, p - 1))}
                onNext={() => setPage((p) => Math.min(totalPages, p + 1))}
              />
            ) : null}
          </>
        )}
      </div>

      <CancelOrderDialog
        open={cancelConfirm !== null}
        orderNumber={
          cancelConfirm?.orderNumber
            ? String(cancelConfirm.orderNumber)
            : undefined
        }
        busy={cancelState.isLoading}
        onClose={() => {
          if (cancelState.isLoading) return;
          setCancelConfirm(null);
        }}
        onConfirm={handleConfirmCancelOrder}
      />

      <NewReturnDrawer
        open={refundOrder !== null}
        orders={refundOrder ? [refundOrder] : []}
        initialOrderId={refundOrder?._id ? String(refundOrder._id) : null}
        loadingOrders={false}
        busy={createReturnBusy}
        lockedLineIds={returnLockedLineIds}
        onClose={() => setRefundOrder(null)}
        onCreated={async (payload) => {
          await createReturnRequest(payload).unwrap();
          setRefundOrder(null);
        }}
      />
    </section>
  );
}

function OrdersPaginationBar({
  page,
  totalPages,
  pageSize,
  totalItems,
  isBusy,
  onPrev,
  onNext,
}: {
  page: number;
  totalPages: number;
  pageSize: number;
  totalItems: number;
  isBusy: boolean;
  onPrev: () => void;
  onNext: () => void;
}) {
  const from = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, totalItems);

  return (
  <div
    className="
      flex flex-col sm:flex-row
      sm:items-center
      sm:justify-between
      gap-4
      rounded-[22px] md:rounded-[26px]
      border border-secondary/10
      bg-white
      px-4 py-4 md:px-6
    "
  >
    <p className="text-sm text-text-secondary">
      Showing{" "}
      <span className="font-medium text-text-primary">
        {from}–{to}
      </span>{" "}
      of{" "}
      <span className="font-medium text-text-primary">
        {totalItems}
      </span>{" "}
      orders
      {isBusy ? (
        <span className="ml-2 text-xs text-secondary">
          Updating…
        </span>
      ) : null}
    </p>

    <div
      className="
        flex
        w-full sm:w-auto
        items-center
        justify-between
        gap-2
      "
    >
      <button
        type="button"
        disabled={page <= 1 || isBusy}
        onClick={onPrev}
        className="
          inline-flex
          h-10 md:h-11
          items-center
          gap-1.5
          rounded-full
          border border-secondary/20
          bg-main-background
          px-4
          text-sm
          font-medium
          text-text-primary
          transition
          hover:bg-black/[0.03]
          disabled:pointer-events-none
          disabled:opacity-40
        "
      >
        <ChevronLeft size={18} />
        Previous
      </button>

      <span className="min-w-[90px] text-center text-sm text-text-secondary">
        Page {page} of {totalPages}
      </span>

      <button
        type="button"
        disabled={page >= totalPages || isBusy}
        onClick={onNext}
        className="
          inline-flex
          h-10 md:h-11
          items-center
          gap-1.5
          rounded-[14px]
          border border-secondary/20
          bg-main-background
          px-4
          text-sm
          font-medium
          text-text-primary
          transition
          hover:bg-black/[0.03]
          disabled:pointer-events-none
          disabled:opacity-40
        "
      >
        Next
        <ChevronRight size={18} />
      </button>
    </div>
  </div>
);
}

function buildBasketProductsFromOrder(order: BackendOrder) {
  const out: {
    product_id: string;
    selectedVariant: string;
    qty: number;
    seo?: string;
    inventoryBindingKey?: string;
  }[] = [];
  for (const line of order.products ?? []) {
    const pid = line.product?._id;
    const vid = line.variant?._id;
    if (!pid || !vid) continue;
    const inventoryBindingKey =
      typeof line.inventoryBindingKey === "string" && line.inventoryBindingKey.trim()
        ? line.inventoryBindingKey.trim()
        : undefined;
    out.push({
      product_id: String(pid),
      selectedVariant: String(vid),
      qty: Math.max(1, Number(line.qty ?? 1)),
      seo: line.product?.seo ? String(line.product.seo) : undefined,
      ...(inventoryBindingKey ? { inventoryBindingKey } : {}),
    });
  }
  return out;
}

const BUY_AGAIN_ERROR_FALLBACK = "Could not start checkout. Please try again.";

function buildBuyAgainDisplayFromOrder(order: BackendOrder): BuyAgainDisplayItem[] {
  const out: BuyAgainDisplayItem[] = [];
  for (const line of order.products ?? []) {
    const vid = line.variant?._id;
    if (!vid) continue;
    const qty = Math.max(1, Number(line.qty ?? 1));
    out.push({
      id: String(vid),
      name: orderLineDisplayName(line),
      image: resolveMediaUrl(line.lineImage || line.product?.allImages?.[0]?.image || ""),
      price: Math.max(0, Number(line.price ?? 0)),
      quantity: qty,
      ...(line.product?.seo ? { seo: String(line.product.seo) } : {}),
      ...(typeof line.taxName === "string" && line.taxName.trim()
        ? { taxName: line.taxName.trim() }
        : {}),
    });
  }
  return out;
}

function resolveBuyAgainErrorMessage(source: unknown): string {
  const root =
    source && typeof source === "object"
      ? ((source as { data?: unknown }).data ?? source)
      : source;
  const payload =
    root && typeof root === "object"
      ? (root as { message?: unknown; stockError?: unknown })
      : null;
  const msg = toDisplayMessage(payload?.message, BUY_AGAIN_ERROR_FALLBACK);
  const stockError =
    Boolean(payload?.stockError) || /only\s*\d+\s*piece/i.test(msg);

  if (!stockError) return msg;
  if (/only\s*0\s*piece/i.test(msg)) {
    return "This product variant is out of stock.";
  }

  const partial = msg.match(
    /only\s*(\d+)\s*piece\(s\)\s*available\s*for\s*(.+?)\.\s*you\s*requested\s*(\d+)/i,
  );
  if (partial) {
    const available = partial[1];
    const product = partial[2].trim();
    const requested = partial[3];
    if (Number(available) === 0) return `${product} is out of stock.`;
    return `Only ${available} in stock for ${product}. Your previous order had ${requested} — you can add up to ${available} now.`;
  }

  return msg;
}

function OrderCard({
  order,
  onView,
  onCancel,
  cancelBusy,
  canRequestRefund,
  onRefund,
}: {
  order: BackendOrder;
  onView: () => void;
  onCancel: () => void;
  cancelBusy: boolean;
  canRequestRefund: boolean;
  onRefund: () => void;
}) {
  const router = useRouter();
  const [previewCheckoutLines] = usePreviewCheckoutLinesMutation();
  const [razorpayRetryPayment] = useRazorpayRetryPaymentMutation();
  const [updatePaymentResponse] = useUpdatePaymentResponseMutation();
  const [invoiceBusy, setInvoiceBusy] = useState(false);
  const [buyBusy, setBuyBusy] = useState(false);
  const [payAgainBusy, setPayAgainBusy] = useState(false);
  const [buyAgainError, setBuyAgainError] = useState<string | null>(null);
  const [navPending, startNav] = useTransition();

  const summary = mapOrderToSummary(order);
  const statusKey = statusKeyFromOrder(order);

  const firstLine = order.products?.[0];

  const firstProductName = firstLine
    ? (() => {
        const base = firstLine.product?.productName ?? "Order";
        const finish =
          typeof firstLine.finishLabel === "string"
            ? firstLine.finishLabel.trim()
            : "";

        return finish ? `${base} — ${finish}` : base;
      })()
    : "Order";

  const firstSeo = order.products?.[0]?.product?.seo;

  const createdAtLabel = formatDate(order.createdAt ?? null);

  const itemCount =
    order.products?.reduce(
      (acc, p) => acc + Math.max(1, Number(p.qty ?? 1)),
      0
    ) ?? 0;

  const total = Number(
    order.payableAmount ?? order.finalPrice ?? order.price ?? 0
  );

  const orderNumber = String(
    order.orderNumber ?? summary?.orderNumber ?? ""
  ).trim();

  const basketLines = buildBasketProductsFromOrder(order);

  const canBuyAgain =
    statusKey === "delivered" && basketLines.length > 0;

  const orderId = order._id ? String(order._id) : "";
  const isFailed = statusKey === "failed";
  const canPayAgain = isPendingPaymentOrder(order) && Boolean(orderId);
  const canCancel =
    Boolean(orderId) &&
    !order.isDelivered &&
    !order.isCancelled &&
    !isFailed &&
    !canPayAgain;

  const productImage = resolveMediaUrl(
    firstLine?.lineImage || firstLine?.product?.allImages?.[0]?.image || ""
  );

  const onTrack = () => {
    if (!orderNumber) return;

    startNav(() => {
      router.push(orderDetailHref(orderNumber, "#order-tracking"));
    });
  };

  const onInvoice = async () => {
    if (!orderNumber || invoiceBusy) return;

    setInvoiceBusy(true);

    try {
      const ok = await downloadOrderInvoice(orderNumber);

      if (ok) {
        toast.success(
          "Invoice downloaded — check your Downloads folder."
        );
      }
    } finally {
      setInvoiceBusy(false);
    }
  };

  const onBuyAgain = async () => {
    if (!canBuyAgain || buyBusy) return;
    setBuyAgainError(null);
    setBuyBusy(true);
    try {
      const result = await previewCheckoutLines({ products: basketLines });

      if ("error" in result && result.error) {
        setBuyAgainError(resolveBuyAgainErrorMessage(result.error));
        return;
      }

      const data = result.data;
      if (
        !data ||
        typeof data !== "object" ||
        !("success" in data) ||
        (data as { success?: boolean }).success === false
      ) {
        setBuyAgainError(resolveBuyAgainErrorMessage(data));
        return;
      }

      const pricing = (data as { pricing?: {
        subtotalExclTax?: number;
        taxTotal?: number;
        totalInclTax?: number;
      } }).pricing;
      if (!pricing) {
        setBuyAgainError(BUY_AGAIN_ERROR_FALLBACK);
        return;
      }

      const display = buildBuyAgainDisplayFromOrder(order);
      if (!display.length) {
        setBuyAgainError(BUY_AGAIN_ERROR_FALLBACK);
        return;
      }

      clearCheckoutSuccessPending();
      clearBuyNowSession();
      saveBuyAgainSession({
        orderNumber,
        lines: basketLines,
        display,
        pricing: {
          subtotalExclTax: Math.round(Number(pricing.subtotalExclTax ?? 0)),
          taxTotal: Math.round(Number(pricing.taxTotal ?? 0)),
          totalInclTax: Math.round(Number(pricing.totalInclTax ?? 0)),
        },
      });

      startNav(() => {
        router.push("/checkout?mode=buy_again");
      });
    } catch (err) {
      setBuyAgainError(resolveBuyAgainErrorMessage(err));
    } finally {
      setBuyBusy(false);
    }
  };

  const onPayAgain = async () => {
    if (!canPayAgain || payAgainBusy) return;

    setPayAgainBusy(true);
    try {
      const retryRes = await razorpayRetryPayment({ orderId }).unwrap();
      if (!retryRes?.success) {
        toast.error(retryRes?.message || "Could not start payment. Please try again.");
        return;
      }

      const mongoOrderId = String(retryRes.result?.order || orderId);
      const razorpayOrderId = retryRes.result?.paymentGatewayOrderDetails?.id;
      if (!razorpayOrderId) {
        toast.error("Payment session could not be created. Please try again.");
        return;
      }

      const amount =
        Number(retryRes.result?.paymentAmount ?? order.payableAmount ?? total) || undefined;

      const { outcome, orderNumber: resolvedOrderNumber } = await openRazorpayCheckout({
        orderId: mongoOrderId,
        razorpayOrderId: String(razorpayOrderId),
        amount,
        updatePaymentResponse: (args) => updatePaymentResponse(args).unwrap(),
      });

      saveCheckoutSuccess({
        orderId: resolvedOrderNumber || orderNumber || mongoOrderId,
        paymentType: "gateway",
        payableAmount: amount,
        currency: "INR",
        orderStatus: outcome === "paid" ? "Order Confirmed" : undefined,
        paymentOutcome: outcome,
      });
    } catch (err) {
      toast.error(toDisplayMessage(err, "Could not start payment. Please try again."));
    } finally {
      setPayAgainBusy(false);
    }
  };

  const handleCancelClick = () => {
    if (!canCancel || cancelBusy) return;
    onCancel();
  };

  return (
    <div
      className="
        rounded-[26px] md:rounded-[30px]
        bg-white
        border border-secondary/10
        shadow-[0_10px_30px_rgba(0,0,0,.03)]
        md:shadow-[0_18px_50px_rgba(0,0,0,.04)]
        p-4 md:p-8
      "
    >
      {/* ROW 1 — Order ID + date (left) | Price (right) */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <p className="font-semibold text-xs md:text-lg text-text-primary truncate">
              #{orderNumber}
            </p>

            <StatusBadge
              status={statusKey}
              label={summary?.statusLabel ?? ""}
            />
          </div>

          {createdAtLabel ? (
            <p className="text-xs md:text-base text-text-secondary mt-1">
              {createdAtLabel}
            </p>
          ) : null}
        </div>

        <p className="heading-font leading-none text-xl md:text-2xl text-text-primary shrink-0">
          {formatInr(total)}
        </p>
      </div>

      {/* ROW 2 + ROW 3 — Product section + buttons (side by side on desktop) */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:gap-6 mt-4 md:mt-6">
        {/* Product image + title + view details */}
        <div className="flex gap-4 lg:flex-1 lg:min-w-0 items-start">
          {productImage ? (
            <div className="relative w-[72px] h-[72px] md:w-[88px] md:h-[88px] shrink-0 rounded-xl overflow-hidden bg-[#f0ede8]">
              <Image
                src={productImage}
                alt={firstProductName}
                fill
                className="object-cover"
                sizes="88px"
              />
            </div>
          ) : (
            <div className="w-[72px] h-[72px] md:w-[88px] md:h-[88px] shrink-0 rounded-xl bg-[#f0ede8] flex items-center justify-center text-text-secondary">
              <Package size={24} />
            </div>
          )}

          <div className="min-w-0 flex flex-col justify-center">
            {firstSeo ? (
              <Link
                href={`/product-details?id=${encodeURIComponent(firstSeo)}`}
                className="
                  heading-font
                  text-[15px] md:text-xl
                  leading-snug
                  text-text-primary
                  truncate
                "
              >
                {firstProductName}
              </Link>
            ) : (
              <h4
                className="
                  heading-font
                  text-[15px] md:text-xl
                  leading-snug
                  text-text-primary
                  truncate
                "
              >
                {firstProductName}
              </h4>
            )}

            {!isFailed ? (
            <button
              type="button"
              onClick={() => startNav(onView)}
              disabled={navPending || invoiceBusy || buyBusy || payAgainBusy}
              className="
                mt-1
                inline-flex items-center gap-1
                text-secondary
                text-sm
                font-medium
                hover:underline
                self-start
                disabled:opacity-50
                disabled:pointer-events-none
                cursor-pointer
              "
            >
              {navPending ? (
                <Loader2 size={15} className="animate-spin" />
              ) : null}

              View Details

              <ChevronRight size={15} />
            </button>
            ) : null}
          </div>
        </div>

        {/* Buttons */}
        <div className="grid grid-cols-2 gap-2 mt-4 md:mt-4 lg:mt-0 lg:flex lg:flex-nowrap lg:items-center lg:shrink-0">
          {/* PAY AGAIN (pending gateway orders) or TRACK */}
          {canPayAgain ? (
            <button
              type="button"
              onClick={onPayAgain}
              disabled={
                payAgainBusy ||
                navPending ||
                invoiceBusy ||
                buyBusy
              }
              className="
                btn-hover bg-secondary text-white
                h-10 md:h-11
                rounded-[6px]
                px-3 md:px-5
                text- md:text-sm
                flex items-center justify-center gap-2
                disabled:opacity-40
                disabled:pointer-events-none
              "
            >
              {payAgainBusy ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <CreditCard size={15} />
              )}

              {payAgainBusy ? "Processing…" : "Pay Again"}

              <span className="blob-btn__inner">
                <span className="blob-btn__blobs">
                  <span className="blob-btn__blob"></span>
                  <span className="blob-btn__blob"></span>
                  <span className="blob-btn__blob"></span>
                  <span className="blob-btn__blob"></span>
                </span>
              </span>
            </button>
          ) : statusKey !== "delivered" && !isFailed ? (
            <button
              type="button"
              onClick={onTrack}
              disabled={
                !orderNumber ||
                navPending ||
                invoiceBusy ||
                buyBusy ||
                payAgainBusy
              }
              className="
                btn-hover bg-secondary text-white
                h-10 md:h-11
                rounded-[6px]
                px-3 md:px-5
                text- md:text-sm
                flex items-center justify-center gap-2
                disabled:opacity-40
                disabled:pointer-events-none
              "
            >
              {navPending ? (
                <Loader2 size={15} className="animate-spin" />
              ) : null}

              Track

              <span className="blob-btn__inner">
                <span className="blob-btn__blobs">
                  <span className="blob-btn__blob"></span>
                  <span className="blob-btn__blob"></span>
                  <span className="blob-btn__blob"></span>
                  <span className="blob-btn__blob"></span>
                </span>
              </span>
            </button>
          ) : null}

          {/* INVOICE */}
          {!isFailed ? (
          <button
            type="button"
            onClick={onInvoice}
            disabled={
              !orderNumber ||
              invoiceBusy ||
              navPending ||
              buyBusy ||
              payAgainBusy
            }
            className="
              blob-btn
              h-10 md:h-11
              rounded-[16px]
              px-3 md:px-5
              text-[10px] md:text-sm
              flex items-center justify-center gap-2
              disabled:opacity-40
              disabled:pointer-events-none
            "
          >
            {invoiceBusy ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <Download size={15} />
            )}

            {invoiceBusy ? "…" : "Invoice"}

            <span className="blob-btn__inner">
              <span className="blob-btn__blobs">
                <span className="blob-btn__blob"></span>
                <span className="blob-btn__blob"></span>
                <span className="blob-btn__blob"></span>
                <span className="blob-btn__blob"></span>
              </span>
            </span>
          </button>
          ) : null}

          {/* CANCEL */}
          {canCancel ? (

            <button
              type="button"
              onClick={handleCancelClick}
              disabled={cancelBusy || buyBusy || navPending || invoiceBusy || payAgainBusy}
              className="
                blob-btn
                h-10 md:h-11
                rounded-[16px]
                px-3 md:px-5
                text-[10px] md:text-sm
                flex items-center justify-center gap-2
                disabled:opacity-50
                disabled:pointer-events-none
              "
            >
              {cancelBusy ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <XCircle size={15} />
              )}
              {cancelBusy ? "Cancelling…" : "Cancel"}
              <span className="blob-btn__inner">
                <span className="blob-btn__blobs">
                  <span className="blob-btn__blob"></span>
                  <span className="blob-btn__blob"></span>
                  <span className="blob-btn__blob"></span>
                  <span className="blob-btn__blob"></span>
                </span>
              </span>
            </button>
          ) : null}

          {/* BUY AGAIN */}
          {canBuyAgain ? (
            <button
              type="button"
              onClick={onBuyAgain}
              disabled={buyBusy || navPending || invoiceBusy || payAgainBusy}
              className="
                blob-btn
                h-10 md:h-11
                rounded-[16px]
                px-3 md:px-5
                text-[10px] md:text-sm
                flex items-center justify-center gap-2
                disabled:opacity-50
                disabled:pointer-events-none
              "
            >
              {buyBusy || navPending ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <RotateCcw size={15} />
              )}

              {buyBusy ? "Preparing…" : "Buy Again"}

              <span className="blob-btn__inner">
                <span className="blob-btn__blobs">
                  <span className="blob-btn__blob"></span>
                  <span className="blob-btn__blob"></span>
                  <span className="blob-btn__blob"></span>
                  <span className="blob-btn__blob"></span>
                </span>
              </span>
            </button>
          ) : null}

          {/* REFUND / RETURN */}
          {canRequestRefund ? (
            <button
              type="button"
              onClick={onRefund}
              disabled={buyBusy || navPending || invoiceBusy || payAgainBusy}
              className="
                blob-btn
                h-10 md:h-11
                rounded-[16px]
                px-3 md:px-5
                text-[10px] md:text-sm
                flex items-center justify-center gap-2
                disabled:opacity-50
                disabled:pointer-events-none
              "
            >
              <RefreshCcw size={15} />
              Refund

              <span className="blob-btn__inner">
                <span className="blob-btn__blobs">
                  <span className="blob-btn__blob"></span>
                  <span className="blob-btn__blob"></span>
                  <span className="blob-btn__blob"></span>
                  <span className="blob-btn__blob"></span>
                </span>
              </span>
            </button>
          ) : null}
        </div>
      </div>

      {buyAgainError ? (
        <p
          className="mt-4 text-sm font-medium leading-relaxed text-red-600"
          role="alert"
          aria-live="polite"
        >
          {buyAgainError}
        </p>
      ) : null}
    </div>
  );
}

function FilterButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
        className={`
          h-10 md:h-11
          px-5
          whitespace-nowrap
          rounded-full md:rounded-full
          text-[14px] md:text-sm
          transition-all
          cursor-pointer border
          border-secondary/10
          ${
            active
              ? "bg-secondary text-white shadow-md"
              : "bg-main-background text-text-primary hover:bg-black/5"
          }
        `}
    >
      {label}
    </button>
  );
}

function StatusBadge({
  status,
  label,
}: {
  status: string;
  label: string;
}) {
  const styles = {
    processing: "bg-amber-100 text-amber-700",
    shipped: "bg-blue-100 text-blue-700",
    delivered: "bg-emerald-100 text-emerald-700",
    cancelled: "bg-rose-100 text-rose-700",
    refunded: "bg-emerald-100 text-emerald-700",
    failed: "bg-red-100 text-red-700",
  };

  const labels = {
    processing: "Processing",
    shipped: "Shipped",
    delivered: "Delivered",
    cancelled: "Cancelled",
    refunded: "Refund Processed",
    failed: "Failed",
  };

  return (
    <span
      className={`
        px-2.5 md:px-3
        py-1
        rounded-full
        text-[10px] md:text-xs
        font-semibold
        tracking-wide
        whitespace-nowrap
        ${
          styles[status as keyof typeof styles]
        }
      `}
    >
      {label || labels[status as keyof typeof labels]}
    </span>
  );
}

function MiniCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <div
      className="
        flex-1
        flex flex-col md:block
        items-center justify-center text-center md:text-left
        bg-white
        px-2 md:p-6 py-3.5
        border-r border-secondary/10 last:border-r-0 md:border-0
        rounded-none md:rounded-[26px]
        md:shadow-sm
        md:border md:border-secondary/10 
      "
    >
      <div
        className="
          w-8 md:w-10 h-8 md:h-10
          mx-auto md:mx-0
          rounded-xl
          bg-secondary/[0.07] md:bg-main-background
          flex items-center justify-center
          text-secondary
        "
      >
        {icon}
      </div>

      <h4
        className="
          heading-font
          text-[18px] md:text-xl
          leading-none
          text-text-primary
          mt-1.5 md:mt-3
        "
      >
        {value}
      </h4>

      <p
        className="
          text-xs md:text-sm
          
           md:tracking-wide
          text-text-secondary
          mt-0.5 md:mt-4
        "
      >
        {title}
      </p>
    </div>
  );
}

function EmptyState() {
  return (
    <div
      className="
        rounded-[26px] md:rounded-[30px]
        bg-white
        border border-dashed border-secondary/20
        p-8 md:p-12
        text-center
      "
    >
      <h3 className="heading-font text-2xl md:text-3xl text-secondary">
        No Orders Found
      </h3>

      <p className="text-text-secondary mt-3">
        Try another filter or search keyword.
      </p>
    </div>
  );
}