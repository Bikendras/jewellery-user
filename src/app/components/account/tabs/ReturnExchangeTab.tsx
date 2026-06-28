"use client";

import { useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { createPortal, flushSync } from "react-dom";
import gsap from "gsap";
import {
  Package,
  RefreshCcw,
  CheckCircle2,
  Clock3,
  ChevronLeft,
  ChevronRight,
  Plus,
  FileText,
  Search,
  Loader2,
  X,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  useGetMyReturnsQuery,
  useGetMyOrdersQuery,
  useCreateReturnRequestMutation,
  useCancelUserReturnMutation,
  MY_RETURNS_PAGE_SIZE,
} from "@/features/orders/ordersApi";
import {
  orderLineDisplayName,
  type BackendOrder,
  type BackendOrderProductLine,
} from "@/features/orders/orderMapper";
import { resolveMediaUrl } from "@/features/products/productMapper";
import type { MyReturnLineItem, MyReturnRecord } from "@/features/orders/ordersApi";
import { orderDetailHref } from "@/lib/orderRoutes";
import { useAppSelector } from "@/hooks/useAppSelector";
import RefundPolicyDrawer from "@/app/components/account/tabs/RefundPolicyDrawer";
import ConfirmDialog from "@/app/components/account/ConfirmDialog";
import NewReturnDrawer from "@/app/components/account/NewReturnDrawer";
import {
  buildReturnLockedLineIds,
  filterEligibleDeliveredOrders,
} from "@/lib/returnEligibility";

function formatDate(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function formatInr(amount?: number): string {
  const n = Number(amount);
  if (!Number.isFinite(n)) return "—";
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

function inferKind(reason?: string): "return" | "exchange" {
  return /exchange/i.test(String(reason ?? "")) ? "exchange" : "return";
}

function uiBucket(item: Pick<MyReturnRecord, "returnStatus" | "isCancelled">): "pending" | "approved" | "completed" | "cancelled" {
  if (item.isCancelled) return "cancelled";
  const t = (item.returnStatus?.type ?? "").toLowerCase();
  if (t === "pending") return "pending";
  if (t === "cancelled") return "cancelled";
  if (t === "refunded") return "completed";
  if (["confirmed", "packed", "received"].includes(t)) return "approved";
  return "approved";
}

function returnLineDisplayName(line: MyReturnLineItem | BackendOrderProductLine): string {
  return orderLineDisplayName(line as BackendOrderProductLine);
}

function returnLineThumb(line: MyReturnLineItem): string {
  const img = line.lineImage;
  return img ? resolveMediaUrl(img) : "";
}

export default function ReturnExchangeTab() {
  const router = useRouter();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "completed" | "cancelled">("all");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [detail, setDetail] = useState<MyReturnRecord | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [policyOpen, setPolicyOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [navPending, startNav] = useTransition();

  useEffect(() => {
    setPage(1);
  }, [filter, debouncedSearch]);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(searchInput.trim()), 350);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  const returnsQueryArg = useMemo(
    () => ({
      statusBucket: filter,
      search: debouncedSearch,
      page,
      limit: MY_RETURNS_PAGE_SIZE,
    }),
    [filter, debouncedSearch, page],
  );

  const { data, isLoading, isFetching, refetch } = useGetMyReturnsQuery(returnsQueryArg, {
    skip: !isAuthenticated,
  });
  const returns = data?.returns ?? [];
  const stats = data?.stats ?? { total: 0, pending: 0, completed: 0 };
  const listTotal = data?.total ?? 0;
  const pageLimit = data?.limit ?? MY_RETURNS_PAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(listTotal / pageLimit) || 1);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const { data: ordersData, isFetching: ordersFetching } = useGetMyOrdersQuery(
    { page: 1, limit: 40, statusFilter: "delivered", search: "" },
    { skip: !isAuthenticated || !newOpen },
  );
  const { data: allReturnsData, isFetching: allReturnsFetching } = useGetMyReturnsQuery(
    { statusBucket: "all", search: "", page: 1, limit: 200 },
    { skip: !isAuthenticated || !newOpen },
  );

  const returnLockedLineIds = useMemo(
    () => buildReturnLockedLineIds(allReturnsData?.returns ?? []),
    [allReturnsData?.returns],
  );

  const eligibleDeliveredOrders = useMemo(
    () => filterEligibleDeliveredOrders(ordersData?.orders ?? [], returnLockedLineIds),
    [ordersData?.orders, returnLockedLineIds],
  );

  const [createReturnRequest, { isLoading: createBusy }] = useCreateReturnRequestMutation();
  const [cancelReturn, { isLoading: cancelBusy }] = useCancelUserReturnMutation();
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [cancelConfirm, setCancelConfirm] = useState<MyReturnRecord | null>(null);

  const handleConfirmCancelReturn = async () => {
    if (!cancelConfirm) return;
    const returnId = String(cancelConfirm._id);
    setCancellingId(returnId);
    try {
      await cancelReturn(returnId).unwrap();
      setCancelConfirm(null);
    } catch {
      /* toast from baseApi */
    } finally {
      setCancellingId(null);
    }
  };

  if (!isAuthenticated) {
    return (
      <section className="rounded-xl bg-white border border-secondary/10 shadow-[0_20px_60px_rgba(0,0,0,.05)] p-8 md:p-10 text-center">
        <h2 className="heading-font text-3xl text-secondary">Sign in required</h2>
        <p className="text-text-secondary mt-3">Please log in to view returns and exchanges.</p>
        <Link
          href="/login"
          className="mt-6 inline-flex h-12 items-center justify-center rounded-full bg-secondary px-8 text-sm font-semibold text-white"
        >
          Login
        </Link>
      </section>
    );
  }

  return (
    <section className="space-y-4 md:space-y-8">
      <div className="rounded-xl bg-white border border-secondary/10 shadow-[0_20px_60px_rgba(0,0,0,.05)] p-6 md:p-8">
        <div className="flex flex-col xl:flex-row xl:items-end xl:justify-between gap-6">
          <div>
            <p className="  tracking-[4px] text-sm text-text-secondary mb-3">After Sales</p>
            <h2 className="heading-font text-lg md:text-xl text-text-primary">Returns & Exchanges</h2>
            {/* <p className="text-text-secondary mt-3 max-w-2xl leading-7">
              Request a return for delivered orders, track status, and cancel while your request is still pending
              with our team.
            </p> */}
          </div>

          <div className="flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap xl:w-auto xl:items-center xl:justify-end">
            <div className="relative w-full xl:w-[320px]">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary" />
              <input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Order ID, return ID, or product ID"
                className="h-12 w-full rounded-xl border border-secondary/10 bg-background/30 pl-11 pr-4 outline-none focus:border-secondary"
              />
            </div>
            <div className="flex flex-wrap gap-2 sm:shrink-0">
              <button
                type="button"
                onClick={() => setPolicyOpen(true)}
                className="blob-btn h-12 inline-flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-secondary bg-transparent px-5 text-sm font-semibold whitespace-nowrap text-secondary transition hover:bg-main-background sm:flex-none cursor-pointer"
              >
                <FileText size={18} />
                Refund policy
              </button>
              <button
                type="button"
                onClick={() => setNewOpen(true)}
                className="btn-hover h-12 inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-secondary px-6 text-sm font-semibold whitespace-nowrap text-white shadow-md transition hover:opacity-95 sm:flex-none cursor-pointer"
              >
                <Plus size={18} />
                New request
              </button>
            </div>
          </div>
        </div>

        <div className="mt-7 flex flex-nowrap md:flex-wrap gap-3 overflow-x-auto no-scrollbar">
          <Filter label="All" active={filter === "all"} onClick={() => setFilter("all")} />
          <Filter label="Pending" active={filter === "pending"} onClick={() => setFilter("pending")} />
          <Filter label="Approved" active={filter === "approved"} onClick={() => setFilter("approved")} />
          <Filter label="Completed" active={filter === "completed"} onClick={() => setFilter("completed")} />
          <Filter label="Cancelled" active={filter === "cancelled"} onClick={() => setFilter("cancelled")} />
        </div>
      </div>

      <div className="flex md:grid md:grid-cols-3 md:gap-5 overflow-hidden rounded-xl md:rounded-none border border-secondary/10 md:border-0 md:pb-1">
        <Mini title="Total Requests" value={String(stats.total)} icon={<Package size={18} />} />
        <Mini title="Pending review" value={String(stats.pending)} icon={<Clock3 size={18} />} />
        <Mini title="Completed" value={String(stats.completed)} icon={<CheckCircle2 size={18} />} />
      </div>

      <div className="space-y-2 md:space-y-4">
        {isLoading && !data ? (
          <div className="rounded-[30px] bg-white border border-dashed border-secondary/20 p-12 text-center text-text-secondary flex flex-col items-center gap-3">
            <Loader2 className="animate-spin" size={28} />
            Loading your requests…
          </div>
        ) : returns.length === 0 ? (
          stats.total === 0 ? (
            <Empty onStart={() => setNewOpen(true)} />
          ) : (
            <div className="rounded-[30px] bg-white border border-secondary/10 shadow-[0_18px_50px_rgba(0,0,0,.04)] p-12 text-center">
              <h3 className="heading-font text-2xl text-secondary">No matching requests</h3>
              <p className="text-text-secondary mt-3 max-w-md mx-auto leading-relaxed">
                Try another status tab, or search by order number, return number, product name, or product ID.
              </p>
            </div>
          )
        ) : (
          returns.map((r) => (
            <RequestCard
              key={String(r._id)}
              item={r}
              cancelBusy={cancelBusy && cancellingId === String(r._id)}
              navPending={navPending}
              onDetail={() => setDetail(r)}
              onTrack={() => {
                const on = r.order?.orderNumber;
                if (!on) {
                  toast.error("Order number missing for this request.");
                  return;
                }
                startNav(() => router.push(orderDetailHref(on)));
              }}
              onProcess={() => {
                const on = r.order?.orderNumber;
                if (!on) return;
                startNav(() => router.push(orderDetailHref(on)));
              }}
              onCancel={() => setCancelConfirm(r)}
            />
          ))
        )}
        {listTotal > 0 ? (
          <ReturnsPagination
            page={page}
            totalPages={totalPages}
            total={listTotal}
            limit={pageLimit}
            busy={isFetching}
            onPage={setPage}
          />
        ) : null}
      </div>

      <ReturnRequestDetailDrawer open={detail !== null} item={detail} onClose={() => setDetail(null)} />

      <NewReturnDrawer
        open={newOpen}
        orders={eligibleDeliveredOrders}
        loadingOrders={ordersFetching || allReturnsFetching}
        busy={createBusy}
        lockedLineIds={returnLockedLineIds}
        onClose={() => setNewOpen(false)}
        onCreated={async (payload) => {
          await createReturnRequest(payload).unwrap();
          flushSync(() => setPage(1));
          void refetch();
        }}
      />

      <RefundPolicyDrawer open={policyOpen} onClose={() => setPolicyOpen(false)} />

      <ConfirmDialog
        open={cancelConfirm !== null}
        title="Cancel return request?"
        message="This will cancel your return request. You can submit a new request later if needed."
        confirmLabel="OK"
        cancelLabel="Cancel"
        busy={cancelBusy && cancellingId === String(cancelConfirm?._id ?? "")}
        onClose={() => {
          if (cancelBusy) return;
          setCancelConfirm(null);
        }}
        onConfirm={handleConfirmCancelReturn}
      />
    </section>
  );
}

function ReturnsPagination({
  page,
  totalPages,
  total,
  limit,
  busy,
  onPage,
}: {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  busy: boolean;
  onPage: (p: number) => void;
}) {
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  return (
    <nav
      className="flex flex-col gap-4 rounded-xl border border-secondary/10 bg-white px-4 py-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-6"
      aria-label="Return requests pagination"
    >
      <p className="text-center text-sm text-text-secondary sm:text-left">
        Showing{" "}
        <span className="font-semibold text-text-primary">{from}</span>–
        <span className="font-semibold text-text-primary">{to}</span> of{" "}
        <span className="font-semibold text-text-primary">{total}</span>
        <span className="text-text-secondary"> · {limit} per page</span>
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-end">
        <button
          type="button"
          disabled={page <= 1 || busy}
          onClick={() => onPage(page - 1)}
          className="inline-flex h-10 min-h-[44px] items-center gap-1.5 rounded-xl border border-secondary/20 bg-main-background px-4 text-sm font-medium text-text-primary transition hover:bg-black/[0.04] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ChevronLeft size={18} aria-hidden />
          Previous
        </button>
        <span className="inline-flex min-h-[44px] min-w-[8.5rem] items-center justify-center rounded-xl bg-main-background px-3 text-sm font-semibold tabular-nums text-text-primary ring-1 ring-black/[0.06]">
          Page {page} of {totalPages}
        </span>
        <button
          type="button"
          disabled={page >= totalPages || busy}
          onClick={() => onPage(page + 1)}
          className="inline-flex h-10 min-h-[44px] items-center gap-1.5 rounded-xl border border-secondary/20 bg-main-background px-4 text-sm font-medium text-text-primary transition hover:bg-black/[0.04] disabled:cursor-not-allowed disabled:opacity-45"
        >
          Next
          <ChevronRight size={18} aria-hidden />
        </button>
      </div>
    </nav>
  );
}

function RequestCard({
  item,
  onTrack,
  onProcess,
  onCancel,
  onDetail,
  cancelBusy,
  navPending,
}: {
  item: MyReturnRecord;
  onTrack: () => void;
  onProcess: () => void;
  onCancel: () => void;
  onDetail: () => void;
  cancelBusy: boolean;
  navPending: boolean;
}) {
  const bucket = uiBucket(item);
  const kind = inferKind(item.reason);
  const orderNo = item.order?.orderNumber ?? "—";
  const lines = item.lineItems ?? [];
  const title =
    lines.length === 1
      ? returnLineDisplayName(lines[0]!)
      : lines.length > 1
        ? `${lines.length} items`
        : "Return request";
  const multiLineSummary =
    lines.length > 1 ? lines.map((l) => returnLineDisplayName(l)).join(" · ") : null;

  let rightText = formatInr(item.total_price);
  if (item.isRefunded || item.returnStatus?.type?.toLowerCase() === "refunded") {
    rightText = `${formatInr(item.total_price)} refunded`;
  } else if (bucket === "approved" && kind === "exchange") {
    rightText = "Exchange in progress";
  }

  const st = item.returnStatus?.type?.toLowerCase() ?? "";
  const canCancel = (st === "pending" || st === "confirmed") && !item.isCancelled;
  const showProcess = bucket === "approved" && kind === "exchange";

  const firstLine = lines[0];

  return (
    <div className="rounded-xl bg-white border border-secondary/10 shadow-[0_18px_50px_rgba(0,0,0,.04)] p-4 md:p-8 transition hover:shadow-[0_22px_55px_rgba(0,0,0,.06)]">
      {/* ROW 1 — desktop: ID + Badge + Reason (left) | Amount (right) */}
      <div className="hidden lg:flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <p className="font-semibold text-lg text-text-primary truncate">
              #{item.returnNumber ?? item._id}
            </p>
            <Badge type={kind} bucket={bucket} label={item.returnStatus?.title} />
          </div>
          <p className="text-base text-text-secondary mt-1">
            Reason: {item.reason ?? "—"}
          </p>
        </div>
        <p className="heading-font text-xl text-text-primary shrink-0 text-right leading-snug">
          {rightText}
        </p>
      </div>

      {/* ROW 1 — mobile: ID (left) | Badge (right) */}
      <div className="flex lg:hidden items-start justify-between gap-4">
        <p className="font-semibold text-[15px] text-text-primary truncate">
          #{item.returnNumber ?? item._id}
        </p>
        <Badge type={kind} bucket={bucket} label={item.returnStatus?.title} />
      </div>

      {/* ROW 2 — Product image + title + buttons */}
      <div className="flex flex-col lg:flex-row lg:items-start lg:gap-6 mt-4 md:mt-6">
        {/* Image + title + view details (desktop) / reason (mobile) */}
        <div className="flex gap-4 lg:flex-1 lg:min-w-0 items-start">
          {firstLine && returnLineThumb(firstLine) ? (
            <div className="relative w-[72px] h-[72px] md:w-[88px] md:h-[88px] shrink-0 rounded-xl overflow-hidden bg-[#f0ede8] border border-secondary/20">
              <img
                src={returnLineThumb(firstLine)}
                alt=""
                className="h-full w-full object-cover"
              />
            </div>
          ) : null}

          <div className="min-w-0 flex flex-col justify-center">
            <h4 className="heading-font text-lg md:text-xl leading-snug text-text-primary truncate">
              {title}
            </h4>
            {multiLineSummary ? (
              <p className="hidden md:flex text-xs md:text-sm leading-snug text-secondary mt-0.5 truncate">{multiLineSummary}</p>
            ) : null}
            <p className="text-xs md:text-sm text-text-secondary mt-0.5">
              Requested on {formatDate(item.createdAt)}
            </p>
            {/* Reason on mobile (replaces View Details) */}
            <p className="hidden md:flex text-xs text-text-secondary mt-0.5 lg:hidden">
              Reason: {item.reason ?? "—"}
            </p>
          </div>
        </div>

        {/* Buttons + View Details — mobile */}
        <div className="flex lg:hidden items-center justify-between gap-2 mt-4">
          <button
            type="button"
            onClick={onDetail}
            className="md:blob-btn inline-flex items-center gap-1 text-secondary text-xs font-medium hover:underline disabled:opacity-50 cursor-pointer"
          >
            View Details <ChevronRight size={14} />
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onTrack}
              disabled={navPending}
              className="btn-hover bg-secondary text-white h-9 px-3 rounded-xl border border-secondary/20 hover:bg-main-background transition flex items-center justify-center gap-2 whitespace-nowrap text-xs disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
            >
              {navPending ? <Loader2 size={14} className="animate-spin" /> : null}
              Track
            </button>
            {canCancel ? (
              <button
                type="button"
                onClick={onCancel}
                disabled={cancelBusy}
                className="h-9 px-3 rounded-xl bg-red-500 text-white hover:opacity-90 transition flex items-center gap-2 whitespace-nowrap text-xs disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
              >
                {cancelBusy ? <Loader2 size={14} className="animate-spin" /> : <XCircle size={14} />}
                Cancel
              </button>
            ) : null}
            {showProcess ? (
              <button
                type="button"
                onClick={onProcess}
                disabled={navPending}
                className="h-9 px-3 rounded-xl bg-secondary text-white flex items-center gap-2 whitespace-nowrap text-xs disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
              >
                {navPending ? <Loader2 size={14} className="animate-spin" /> : <RefreshCcw size={14} />}
                Process
              </button>
            ) : null}
          </div>
        </div>

        {/* Buttons — desktop */}
        <div className="hidden lg:flex flex-wrap justify-end gap-2 mt-4 lg:mt-0 lg:flex-nowrap lg:items-center lg:shrink-0">
          <button
            type="button"
            onClick={onDetail}
            className="blob-btn h-11 px-5 rounded-xl border border-secondary/20 hover:bg-main-background transition flex items-center gap-2 whitespace-nowrap text-sm font-medium text-secondary disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
          >
            View Details <ChevronRight size={16} />
          </button>
          <button
            type="button"
            onClick={onTrack}
            disabled={navPending}
            className="btn-hover bg-secondary text-white h-11 px-5 rounded-xl border border-secondary/20 hover:bg-main-background transition flex items-center justify-center gap-2 whitespace-nowrap text-sm disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
          >
            {navPending ? <Loader2 size={15} className="animate-spin" /> : null}
            Track
          </button>
          {canCancel ? (
            <button
              type="button"
              onClick={onCancel}
              disabled={cancelBusy}
              className="h-11 px-5 rounded-xl bg-red-500 text-white hover:opacity-90 transition flex items-center gap-2 whitespace-nowrap text-sm disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
            >
              {cancelBusy ? <Loader2 size={15} className="animate-spin" /> : <XCircle size={15} />}
              Cancel
            </button>
          ) : null}
          {showProcess ? (
            <button
              type="button"
              onClick={onProcess}
              disabled={navPending}
              className="h-11 px-5 rounded-xl bg-secondary text-white flex items-center gap-2 whitespace-nowrap text-sm disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
            >
              {navPending ? <Loader2 size={15} className="animate-spin" /> : <RefreshCcw size={15} />}
              Process
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}


function DetailSummaryRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-6 border-b border-secondary/30 py-3.5 last:border-b-0">
      <span className="shrink-0 text-sm font-semibold   tracking-[0.18em] text-text-secondary">{label}</span>
      <span className="max-w-[58%] text-right text-sm font-medium leading-snug text-text-primary">{value}</span>
    </div>
  );
}

function detailDrawerEyebrow(item: MyReturnRecord): string {
  const kind = inferKind(item.reason);
  const status = String(item.returnStatus?.title ?? item.returnStatus?.type ?? "Update").trim();
  return `${kind === "exchange" ? "EXCHANGE REQUEST" : "RETURN REQUEST"} • ${status.toUpperCase()}`;
}

function detailDrawerHeadline(item: MyReturnRecord): string {
  const b = uiBucket(item);
  if (b === "pending") return "We're on it";
  if (b === "cancelled") return "Request closed";
  if (b === "completed") return "Thank you";
  return "In progress";
}

function detailDrawerSubcopy(item: MyReturnRecord): string {
  const b = uiBucket(item);
  if (b === "pending") {
    return "Our atelier team is reviewing your return. You'll receive email and app updates as soon as there is news.";
  }
  if (b === "cancelled") {
    return "This return request is no longer active. If you need help, our concierge can assist you.";
  }
  if (b === "completed") {
    return "Your after-sales request has been processed. A summary of your return is below for your records.";
  }
  return "Your return is moving through our workflow. Track the original order anytime for shipment and payment context.";
}

function ReturnRequestDetailDrawer({
  open,
  item,
  onClose,
}: {
  open: boolean;
  item: MyReturnRecord | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const drawerRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
    }
    return () => {
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const scrollY = window.scrollY;
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.left = "0";
    document.body.style.right = "0";
    document.body.style.width = "100%";

    return () => {
      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.left = "";
      document.body.style.right = "";
      document.body.style.width = "";
      window.scrollTo(0, scrollY);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    gsap.set(drawerRef.current, { x: "100%" });
    gsap.set(overlayRef.current, { opacity: 0 });

    const tl = gsap.timeline();
    tl.to(overlayRef.current, {
      opacity: 1,
      duration: 0.5,
      ease: "power2.out",
    }).to(
      drawerRef.current,
      {
        x: 0,
        duration: 1.0,
        ease: "power4.out",
      },
      "-=0.15",
    );
  }, [open]);

  const handleClose = () => {
    const tl = gsap.timeline({
      onComplete: onClose,
    });
    tl.to(drawerRef.current, {
      x: "100%",
      duration: 0.7,
      ease: "power3.inOut",
    }).to(
      overlayRef.current,
      {
        opacity: 0,
        duration: 0.4,
      },
      "-=0.2",
    );
  };

  if (!open || !item) return null;

  const bucket = uiBucket(item);
  const orderNo = item.order?.orderNumber;
  const statusLabel = item.returnStatus?.title ?? item.returnStatus?.type ?? "—";

  const heroIcon =
    bucket === "completed" ? (
      <CheckCircle2 className="text-secondary" size={40} strokeWidth={1.25} />
    ) : bucket === "pending" ? (
      <Clock3 className="text-secondary" size={40} strokeWidth={1.25} />
    ) : bucket === "cancelled" ? (
      <XCircle className="text-secondary" size={40} strokeWidth={1.25} />
    ) : (
      <RefreshCcw className="text-secondary" size={38} strokeWidth={1.25} />
    );

  const btnOutline =
    "inline-flex h-12 min-w-[140px] flex-1 items-center justify-center rounded-xl border-2 border-secondary bg-transparent px-4 font-semibold text-secondary transition hover:bg-white/80 sm:flex-none sm:px-8";
  const btnSolid =
    "btn-hover inline-flex h-12 min-w-[140px] flex-1 items-center justify-center rounded-xl bg-secondary px-4 font-semibold text-white shadow-md transition hover:opacity-95 sm:flex-none sm:px-8";

  return createPortal(
    <div
      className="fixed inset-0 z-[999999] overflow-hidden touch-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="return-detail-drawer-title"
    >
      <div
        ref={overlayRef}
        role="presentation"
        onClick={handleClose}
        className="absolute inset-0 bg-[#000]/30 backdrop-blur-[3px] cursor-pointer"
      />
      <div
        ref={drawerRef}
        onWheel={(e) => e.stopPropagation()}
        onTouchMove={(e) => e.stopPropagation()}
        className="fixed right-0 top-0 flex h-screen w-full touch-auto flex-col overflow-hidden border-l border-secondary/20 bg-[#FAF7F2] shadow-[-10px_0_50px_rgba(181,157,120,0.08)] md:w-[760px]"
        style={{ willChange: "transform" }}
      >
        <button
          type="button"
          onClick={handleClose}
          className="absolute right-5 top-5 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-secondary/30 bg-white/90 transition-all duration-300 hover:border-secondary/30 hover:bg-white"
          aria-label="Close"
        >
          <X size={18} className="text-secondary" />
        </button>

        <div
          className="flex-1 overflow-y-scroll overscroll-contain px-5 pb-10 pt-14 touch-auto [scrollbar-color:#d6c7ae_transparent] [scrollbar-width:thin] md:px-10 md:pb-12 md:pt-16"
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          <div className="mx-auto max-w-lg text-center">
            <div className="mx-auto flex h-[88px] w-[88px] items-center justify-center rounded-full border-2 border-secondary/40 bg-white shadow-[0_8px_28px_rgba(181,157,120,0.12)]">
              {heroIcon}
            </div>
            <p className="mt-6 text-sm font-semibold   tracking-[0.35em] text-secondary">{detailDrawerEyebrow(item)}</p>
            <h2 id="return-detail-drawer-title" className="heading-font mt-3 text-3xl leading-tight text-secondary">
              {detailDrawerHeadline(item)}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-text-secondary">{detailDrawerSubcopy(item)}</p>
          </div>

          <div className="mx-auto mt-10 max-w-lg rounded-[24px] border border-secondary/30 bg-[#F5EFE6] p-5 shadow-inner md:p-7">
            <DetailSummaryRow label="Return number" value={<span className="break-all">{item.returnNumber ?? item._id}</span>} />
            <DetailSummaryRow label="Order number" value={orderNo ? `#${orderNo}` : "—"} />
            <DetailSummaryRow label="Status" value={statusLabel} />
            <DetailSummaryRow label="Reason" value={item.reason ?? "—"} />
            <DetailSummaryRow
              label="Description"
              value={<span className="break-words">{item.description?.trim() ? item.description : "—"}</span>}
            />
            <DetailSummaryRow label="Amount" value={formatInr(item.total_price)} />
            {item.waybill ? <DetailSummaryRow label="Waybill" value={<span className="break-all">{item.waybill}</span>} /> : null}
          </div>

          <div className="mx-auto mt-5 max-w-lg rounded-[24px] border border-secondary/30 bg-[#F5EFE6] p-5 md:p-7">
            <p className="text-sm font-semibold   tracking-[0.2em] text-text-secondary">Items in this request</p>
            <ul className="mt-3 space-y-0 divide-y divide-[#E5D9C8]/90">
              {(item.lineItems ?? []).length ? (
                item.lineItems!.map((l) => {
                  const thumb = returnLineThumb(l);
                  return (
                    <li key={String(l._id)} className="flex items-center gap-3 py-3 first:pt-0">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt=""
                          className="h-12 w-12 shrink-0 rounded-xl border border-secondary/30 object-cover"
                        />
                      ) : null}
                      <div className="min-w-0 flex-1">
                        <p className="text-left text-sm font-medium text-text-primary">
                          {returnLineDisplayName(l)}
                        </p>
                        {l.finishLabel && !returnLineDisplayName(l).includes("—") ? (
                          <p className="mt-0.5 text-xs text-secondary">Variant: {l.finishLabel}</p>
                        ) : null}
                      </div>
                      <span className="shrink-0 text-sm tabular-nums text-text-secondary">× {l.qty ?? 1}</span>
                    </li>
                  );
                })
              ) : (
                <li className="py-3 text-sm text-text-secondary">No line items linked.</li>
              )}
            </ul>
          </div>

          <div className="mx-auto mt-10 flex max-w-lg flex-row gap-3 sm:justify-center sm:gap-4">
            <button type="button" onClick={handleClose} className={btnOutline}>
              Close
            </button>
            {orderNo ? (
              <button
                type="button"
                className={btnSolid}
                onClick={() => {
                  router.push(orderDetailHref(String(orderNo)));
                  onClose();
                }}
              >
                View order
              </button>
            ) : (
              <span className={`${btnSolid} pointer-events-none opacity-40`}>View order</span>
            )}
          </div>

          <p className="mx-auto mt-8 max-w-lg text-center text-xs leading-relaxed text-text-secondary">
            Need assistance? Our concierge team is available 24/7.
          </p>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Filter({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-11 px-5 rounded-full text-sm transition cursor-pointer ${
        active ? "bg-secondary text-white shadow-md" : "bg-main-background text-text-primary hover:bg-black/5 border border-secondary/10"
      }`}
    >
      {label}
    </button>
  );
}

function Mini({ title, value, icon }: { title: string; value: string; icon: React.ReactNode }) {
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
          mt-1.5 md:mt-2
        "
      >
        {value}
      </h4>

      <p
        className="
          text-xs md:text-sm        
          
          text-text-secondary
          mt-0.5 md:mt-0
        "
      >
        {title}
      </p>
    </div>
  );
}

function Badge({
  type,
  bucket,
  label,
}: {
  type: "return" | "exchange";
  bucket: "pending" | "approved" | "completed" | "cancelled";
  label?: string;
}) {
  const base =
    "w-auto shrink-0 block text-center px-2.5 md:px-3 py-1 rounded-full text-[11px] md:text-xs font-semibold tracking-wide";
  const bucketStyles: Record<string, string> = {
    pending: "bg-amber-50 text-amber-700",
    approved: "bg-blue-50 text-blue-700",
    completed: "bg-emerald-50 text-emerald-700",
    cancelled: "bg-rose-50 text-rose-700",
  };
  const statusLabel = label || bucket.toUpperCase();
  return (
    <span className={`${base} ${bucketStyles[bucket]}`}>
      {type.toUpperCase()} • {statusLabel}
    </span>
  );
}

function Empty({ onStart }: { onStart: () => void }) {
  return (
    <div className="rounded-[30px] bg-white border border-dashed border-secondary/20 p-12 text-center">
      <h3 className="heading-font text-2xl md:text-3xl text-secondary">No return requests yet</h3>
      <p className="text-text-secondary mt-3 max-w-md mx-auto">
        When you raise a return from a delivered order, it will appear here with live status updates.
      </p>
      <button
        type="button"
        onClick={onStart}
        className="mt-6 inline-flex h-12 items-center justify-center rounded-full bg-secondary px-8 text-sm font-semibold text-white"
      >
        Start a return
      </button>
    </div>
  );
}
