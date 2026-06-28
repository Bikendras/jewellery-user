"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Bell, ChevronLeft, ChevronRight, Loader2, Package } from "lucide-react";
import {
  MY_NOTIFICATIONS_PAGE_SIZE,
  useGetMyNotificationsQuery,
  useMarkNotificationReadMutation,
} from "@/features/notifications/notificationsApi";
import type { CustomerNotification } from "@/features/notifications/notificationsApi";
import { orderDetailHref } from "@/lib/orderRoutes";
import { useAppSelector } from "@/hooks/useAppSelector";

function formatDate(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function orderNumberFromData(data?: Record<string, unknown>): string | undefined {
  const on = data?.orderNumber;
  return typeof on === "string" && on.trim() ? on.trim() : undefined;
}

export default function NotificationsTab() {
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const [page, setPage] = useState(1);

  const queryArg = useMemo(
    () => ({ page, limit: MY_NOTIFICATIONS_PAGE_SIZE }),
    [page],
  );

  const { data, isLoading, isFetching } = useGetMyNotificationsQuery(queryArg, {
    skip: !isAuthenticated,
  });

  const notifications = data?.notifications ?? [];
  const listTotal = data?.total ?? 0;
  const pageLimit = data?.limit ?? MY_NOTIFICATIONS_PAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(listTotal / pageLimit) || 1);

  const [markRead, { isLoading: markBusy }] = useMarkNotificationReadMutation();

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  if (!isAuthenticated) {
    return (
      <section className="rounded-xl bg-white border border-secondary/10 shadow-[0_20px_60px_rgba(0,0,0,.05)] p-8 md:p-10 text-center">
        <h2 className="heading-font text-3xl text-secondary">Sign in required</h2>
        <p className="text-text-secondary mt-3">Please log in to view your notifications.</p>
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
    <section className="space-y-8">
      <div className="rounded-xl bg-white border border-secondary/10 shadow-[0_20px_60px_rgba(0,0,0,.05)] p-6 md:p-8">
        <div className="flex gap-4 flex-row sm:items-start justify-between">
          <div>
            <p className="  tracking-[4px] text-sm text-text-secondary mb-3">Stay informed</p>
            <h2 className="heading-font text-xl md:text-2xl  text-text-primary">Notifications</h2>
            {/* <p className="text-text-secondary mt-3 max-w-2xl leading-7">
              Order updates, shipping alerts, and account messages appear here. We keep a clear history so you never
              miss a milestone.
            </p> */}
          </div>
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-secondary/10 text-secondary ring-1 ring-secondary/20">
            <Bell size={26} strokeWidth={1.5} aria-hidden />
          </div>
        </div>
      </div>

      <div className="space-y-5">
        {isLoading && !data ? (
          <div className="rounded-[30px] bg-white border border-dashed border-secondary/20 p-12 text-center text-text-secondary flex flex-col items-center gap-3">
            <Loader2 className="animate-spin" size={28} />
            Loading your notifications…
          </div>
        ) : notifications.length === 0 ? (
          <div className="rounded-[30px] bg-white border border-secondary/10 shadow-[0_18px_50px_rgba(0,0,0,.04)] p-12 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-main-background text-secondary ring-1 ring-black/[0.06]">
              <Bell size={28} strokeWidth={1.5} aria-hidden />
            </div>
            <h3 className="heading-font text-2xl text-text-primary">You&apos;re all caught up</h3>
            <p className="text-text-secondary mt-3 max-w-md mx-auto leading-relaxed">
              When something important happens with your orders or account, it will show up in this list.
            </p>
          </div>
        ) : (
          notifications.map((n) => (
            <NotificationRow
              key={String(n._id)}
              item={n}
              markBusy={markBusy}
              onMarkRead={async () => {
                if (n.isRead) return;
                try {
                  await markRead(String(n._id)).unwrap();
                } catch {
                  /* toast from baseApi */
                }
              }}
            />
          ))
        )}

        {listTotal > 0 ? (
          <NotificationsPagination
            page={page}
            totalPages={totalPages}
            total={listTotal}
            limit={pageLimit}
            busy={isFetching}
            onPage={setPage}
          />
        ) : null}
      </div>
    </section>
  );
}

function NotificationsPagination({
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
      aria-label="Notifications pagination"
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

function NotificationRow({
  item,
  onMarkRead,
  markBusy,
}: {
  item: CustomerNotification;
  onMarkRead: () => void;
  markBusy: boolean;
}) {
  const unread = !item.isRead;
  const orderNo = orderNumberFromData(item.data);
  const typeLabel = (item.type ?? "update").replace(/_/g, " ");

  return (
    <article
      className={[
        "rounded-xl border bg-white p-5 md:p-6 shadow-[0_18px_50px_rgba(0,0,0,.04)] transition",
        unread ? "border-l-[4px] border-l-secondary border-y border-r border-secondary/10" : "border-secondary/10",
      ].join(" ")}
    >
      <div className="flex gap-4 flex-row items-start justify-between">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {unread ? (
              <span className="inline-flex items-center rounded-full bg-secondary/12 px-2.5 py-0.5 text-sm font-semibold   tracking-wide text-secondary">
                New
              </span>
            ) : null}
            <span className="text-sm font-medium   tracking-wider text-text-secondary">{typeLabel}</span>
            {item.channel ? (
              <span className="text-sm text-text-secondary/80">· {item.channel}</span>
            ) : null}
          </div>
          <h3 className="heading-font text-lg md:text-xl text-text-primary">{item.title}</h3>
          <p className="text-text-secondary leading-relaxed whitespace-pre-wrap">{item.body}</p>
          <p className="text-xs text-text-secondary/90">{formatDate(item.createdAt)}</p>
          {orderNo ? (
            <Link
              href={orderDetailHref(orderNo)}
              className="inline-flex items-center gap-2 text-sm font-semibold text-secondary underline-offset-4 hover:underline"
            >
              <Package size={16} aria-hidden />
              View order #{orderNo}
            </Link>
          ) : null}
        </div>
        {unread ? (
          <button
            type="button"
            disabled={markBusy}
            onClick={onMarkRead}
            className="shrink-0 self-start rounded-xl border border-secondary/20 bg-main-background px-4 py-2.5 text-sm font-semibold text-text-primary transition hover:bg-black/[0.04] disabled:opacity-50 cursor-pointer"
          >
            Mark read
          </button>
        ) : null}
      </div>
    </article>
  );
}
