"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Package } from "lucide-react";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useGetMyOrdersQuery, MY_ORDERS_PAGE_SIZE } from "@/features/orders/ordersApi";
import { mapOrderToSummary, type OrderSummary } from "@/features/orders/orderMapper";
import { orderDetailHref } from "@/lib/orderRoutes";
import { formatInr } from "@/lib/formatInr";

function StatusPill({ item }: { item: OrderSummary }) {
  const tones = {
    success: "bg-emerald-50 text-emerald-800 ring-emerald-200/70",
    warning: "bg-amber-50 text-amber-900 ring-amber-200/70",
    muted: "bg-stone-100 text-stone-700 ring-stone-200/80",
    danger: "bg-red-50 text-red-800 ring-red-200/70",
  } as const;
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-sm font-semibold ring-1 ${tones[item.statusTone]}`}>
      {item.statusLabel}
    </span>
  );
}

export default function OrdersHistoryPage() {
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const [page, setPage] = useState(1);
  const { data, isLoading } = useGetMyOrdersQuery(
    { page, limit: MY_ORDERS_PAGE_SIZE, statusFilter: "all", search: "" },
    { skip: !isAuthenticated },
  );

  const rawOrders = data?.orders ?? [];
  const orders = rawOrders.map((o) => mapOrderToSummary(o)).filter((x): x is OrderSummary => x !== null);
  const totalItems = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalItems / MY_ORDERS_PAGE_SIZE));

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="font-luxury text-3xl">Orders</h1>
        <p className="mt-3 text-sm text-[var(--color-muted-text)]">Sign in to view your order history.</p>
        <Link
          href="/login"
          className="mt-6 inline-block rounded-full bg-secondary px-6 py-2.5 text-sm font-semibold text-white btn-hover"
        >
          Login
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 md:px-8 md:py-12">
      {isLoading ? (
        <div className="rounded-xl border border-dashed border-[var(--color-border)] p-12 text-center text-[var(--color-muted-text)]">
          Loading orders…
        </div>
      ) : orders.length === 0 && totalItems === 0 ? (
        <div className="card-luxury rounded-xl border border-dashed border-[var(--color-border)] p-12 text-center">
          <Package className="mx-auto h-12 w-12 text-[var(--color-gold)]/40" />
          <p className="mt-4 text-lg font-semibold">No orders yet</p>
          <p className="mt-2 text-sm text-[var(--color-muted-text)]">Explore our collections and your orders will show up here.</p>
          <Link
            href="/products"
            className="mt-6 inline-flex rounded-full bg-secondary px-6 py-2.5 text-sm font-semibold text-white btn-hover"
          >
            Shop now
          </Link>
        </div>
      ) : (
        <>
          <ul className="space-y-4">
            {orders.map((order, i) => (
              <motion.li
                key={order.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.05, 0.35) }}
              >
                <Link
                  href={orderDetailHref(order.orderNumber)}
                  className="group flex gap-4 rounded-xl border border-[var(--color-border)] bg-white p-4 shadow-[0_8px_24px_rgba(34,20,8,0.06)] transition hover:-translate-y-0.5 hover:border-[var(--color-gold)]/35 hover:shadow-[0_14px_32px_rgba(34,20,8,0.1)] sm:p-5"
                >
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-stone-100 sm:h-24 sm:w-24">
                    {order.thumbUrl ? (
                      <Image src={order.thumbUrl} alt="" fill className="object-cover transition duration-500 group-hover:scale-105" sizes="96px" />
                    ) : (
                      <div className="grid h-full place-items-center text-[var(--color-muted-text)]">
                        <Package className="h-8 w-8" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-semibold">Order #{order.orderNumber}</h2>
                      <StatusPill item={order} />
                    </div>
                    <p className="mt-1 text-xs text-[var(--color-muted-text)] sm:text-sm">
                      {order.createdAt
                        ? new Date(order.createdAt).toLocaleString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "Date unavailable"}
                      {order.itemCount > 0 ? ` · ${order.itemCount} item(s)` : ""}
                    </p>
                    <p className="mt-3 text-xl font-semibold text-[var(--color-gold)]">{formatInr(order.total)}</p>
                    <p className="mt-2 text-xs font-medium text-[var(--color-gold)] group-hover:underline">View details →</p>
                  </div>
                </Link>
              </motion.li>
            ))}
          </ul>

          {totalPages > 1 ? (
            <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-xl border border-[var(--color-border)] bg-white px-4 py-4 sm:flex-row sm:px-6">
              <p className="text-sm text-[var(--color-muted-text)]">
                Showing {(page - 1) * MY_ORDERS_PAGE_SIZE + 1}–{Math.min(page * MY_ORDERS_PAGE_SIZE, totalItems)} of{" "}
                {totalItems}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex h-10 items-center gap-1 rounded-full border border-[var(--color-border)] px-4 text-sm font-medium disabled:opacity-40"
                >
                  <ChevronLeft size={18} />
                  Previous
                </button>
                <span className="min-w-[88px] text-center text-sm text-[var(--color-muted-text)]">
                  Page {page} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex h-10 items-center gap-1 rounded-full border border-[var(--color-border)] px-4 text-sm font-medium disabled:opacity-40"
                >
                  Next
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
