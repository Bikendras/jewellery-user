"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import { Loader2, X } from "lucide-react";
import { toast } from "sonner";
import {
  orderLineDisplayName,
  type BackendOrder,
  type BackendOrderProductLine,
} from "@/features/orders/orderMapper";
import { lineHasReturn } from "@/lib/returnEligibility";

function formatInr(amount?: number): string {
  const n = Number(amount);
  if (!Number.isFinite(n)) return "—";
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

export type NewReturnDrawerProps = {
  open: boolean;
  orders: BackendOrder[];
  loadingOrders: boolean;
  busy: boolean;
  onClose: () => void;
  onCreated: (args: {
    orderId: string;
    products: string[];
    reason: string;
    description: string;
    images: string[];
  }) => Promise<void>;
  /** Pre-select order and hide the order dropdown (Order History refund flow). */
  initialOrderId?: string | null;
  lockedLineIds?: Set<string>;
};

export default function NewReturnDrawer({
  open,
  orders,
  loadingOrders,
  busy,
  onClose,
  onCreated,
  initialOrderId = null,
  lockedLineIds,
}: NewReturnDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const lockOrderSelect = Boolean(initialOrderId);

  const [orderId, setOrderId] = useState<string>("");
  const [selectedLines, setSelectedLines] = useState<Record<string, boolean>>({});
  const [reason, setReason] = useState("Size issue");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (!open) return;
    setOrderId(initialOrderId ? String(initialOrderId) : "");
    setSelectedLines({});
    setReason("Size issue");
    setDescription("");
  }, [open, initialOrderId]);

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

  const selectedOrder = orders.find((o) => String(o._id) === orderId);
  const eligibleLines = (selectedOrder?.products ?? []).filter((line) => {
    if (!line._id || lineHasReturn(line)) return false;
    const lineId = String(line._id);
    if (lockedLineIds?.size && lockedLineIds.has(lineId)) return false;
    return true;
  });

  const toggleLine = (id: string) => {
    setSelectedLines((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const submit = async () => {
    if (!orderId) {
      toast.error("Select an order.");
      return;
    }
    const ids = Object.entries(selectedLines)
      .filter(([, v]) => v)
      .map(([k]) => k);
    if (!ids.length) {
      toast.error("Select at least one product line to return.");
      return;
    }
    if (!reason.trim()) {
      toast.error("Please enter a reason.");
      return;
    }
    try {
      await onCreated({
        orderId,
        products: ids,
        reason: reason.trim(),
        description: description.trim() || reason.trim(),
        images: [],
      });
      handleClose();
    } catch {
      /* baseApi toast; keep drawer open */
    }
  };

  const inputClass =
    "h-12 w-full rounded-xl border border-secondary/30 bg-white px-3 text-sm text-text-primary outline-none transition focus:border-secondary/40";

  const showLoading = loadingOrders && !lockOrderSelect;

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[999999] overflow-hidden touch-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-return-drawer-title"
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
        <div className="sticky top-0 z-20 border-b border-secondary/20 bg-[#FAF7F2]/95 px-6 py-6 backdrop-blur-md md:px-8">
          <button
            type="button"
            onClick={handleClose}
            className="absolute right-5 top-5 flex h-11 w-11 items-center justify-center rounded-full border border-secondary/30 bg-white/80 transition-all duration-300 hover:border-secondary/30 hover:bg-white"
            aria-label="Close"
          >
            <X size={18} className="text-secondary" />
          </button>
          <div className="pr-16">
            <h2 id="new-return-drawer-title" className="heading-font text-3xl leading-none text-secondary">
              New return request
            </h2>
            <p className="mt-2 text-sm text-text-secondary">
              Only delivered orders are eligible. Select items to return; our team will review your request and you will
              get updates by email and notifications.
            </p>
          </div>
        </div>

        <div
          className="flex-1 space-y-6 overflow-y-scroll overscroll-contain p-5 touch-auto [scrollbar-color:#d6c7ae_transparent] [scrollbar-width:thin] md:p-8"
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          <div className="rounded-xl border border-secondary/20 bg-white p-4 shadow-[0_10px_30px_rgba(181,157,120,0.04)] md:p-5">
            <div className="space-y-2 md:space-y-4">
              {showLoading ? (
                <div className="flex items-center justify-center gap-2 py-10 text-text-secondary">
                  <Loader2 className="animate-spin" size={22} />
                  Loading your delivered orders…
                </div>
              ) : (
                <>
                  <div>
                    <p className="text-xs font-semibold   tracking-wider text-text-secondary">Order</p>
                    {lockOrderSelect && selectedOrder ? (
                      <p className={`${inputClass} mt-2 flex items-center bg-main-background/50`}>
                        #{selectedOrder.orderNumber} —{" "}
                        {formatInr(
                          Number(
                            selectedOrder.payableAmount ??
                              selectedOrder.finalPrice ??
                              selectedOrder.price ??
                              0,
                          ),
                        )}
                      </p>
                    ) : (
                      <select
                        value={orderId}
                        onChange={(e) => {
                          setOrderId(e.target.value);
                          setSelectedLines({});
                        }}
                        className={`${inputClass} mt-2`}
                      >
                        <option value="">Select delivered order…</option>
                        {orders.map((o) => (
                          <option key={String(o._id)} value={String(o._id)}>
                            #{o.orderNumber} —{" "}
                            {formatInr(Number(o.payableAmount ?? o.finalPrice ?? o.price ?? 0))}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  {selectedOrder ? (
                    <div className="space-y-3 rounded-xl border border-secondary/20 bg-[#FAF7F2]/80 p-4">
                      <p className="text-xs font-semibold   tracking-wider text-text-secondary">Items</p>
                      {eligibleLines.length === 0 ? (
                        <p className="text-sm text-text-secondary">No returnable lines left on this order.</p>
                      ) : (
                        eligibleLines.map((line: BackendOrderProductLine) => {
                          const id = String(line._id);
                          return (
                            <label key={id} className="flex cursor-pointer items-start gap-3">
                              <input
                                type="checkbox"
                                className="mt-1 rounded-xl accent-[#8F6A3A]"
                                checked={Boolean(selectedLines[id])}
                                onChange={() => toggleLine(id)}
                              />
                              <span className="text-sm text-text-primary">
                                {orderLineDisplayName(line)}{" "}
                                <span className="text-text-secondary">× {line.qty ?? 1}</span>
                              </span>
                            </label>
                          );
                        })
                      )}
                    </div>
                  ) : null}

                  <div>
                    <p className="text-xs font-semibold   tracking-wider text-text-secondary">Reason</p>
                    <select value={reason} onChange={(e) => setReason(e.target.value)} className={`${inputClass} mt-2`}>
                      <option>Size issue</option>
                      <option>Defective / damaged</option>
                      <option>Wrong item received</option>
                      <option>Not satisfied</option>
                      <option>Exchange — different variant</option>
                      <option>Other</option>
                    </select>
                  </div>

                  <div>
                    <p className="text-xs font-semibold   tracking-wider text-text-secondary">Details (optional)</p>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      rows={4}
                      placeholder="Add any extra context for our team…"
                      className="mt-2 w-full rounded-xl border border-secondary/30 bg-white px-3 py-2 text-sm text-text-primary outline-none transition focus:border-secondary/40"
                    />
                  </div>

                  <div className="flex flex-wrap justify-end gap-3 border-t border-secondary/20 pt-5">
                    <button
                      type="button"
                      onClick={handleClose}
                      className="h-11 rounded-xl border border-secondary/30 bg-white px-5 text-sm font-medium text-text-primary transition hover:border-secondary/30"
                    >
                      Close
                    </button>
                    <button
                      type="button"
                      onClick={() => void submit()}
                      disabled={busy || showLoading}
                      className="btn-hover inline-flex h-11 items-center gap-2 rounded-xl bg-secondary px-6 text-sm font-semibold text-white transition disabled:opacity-50"
                    >
                      {busy ? <Loader2 size={16} className="animate-spin" /> : null}
                      Submit Request
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
