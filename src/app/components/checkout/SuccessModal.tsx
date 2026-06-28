"use client";

import { AlertTriangle, CheckCircle2, Clock, X } from "lucide-react";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useRouter } from "next/navigation";
import { markCheckoutNavigatingToOrders } from "@/lib/checkoutSuccessSession";

type Props = {
  open: boolean;
  onClose: () => void;
  orderMeta?: {
    orderId: string;
    paymentType: "gateway" | "cash";
    payableAmount?: number;
    currency?: string;
    orderStatus?: string;
    paymentOutcome?: "paid" | "failed" | "dismissed";
  } | null;
};

export default function SuccessModal({
  open,
  onClose,
  orderMeta = null,
}: Props) {
  const modalRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!open || !modalRef.current) return;

    document.body.style.overflow = "hidden";

    const tl = gsap.timeline();

    tl.fromTo(
      ".successOverlay",
      { opacity: 0 },
      { opacity: 1, duration: 0.3 }
    )
      .fromTo(
        modalRef.current,
        {
          y: 60,
          opacity: 0,
          scale: 0.94,
        },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 0.65,
          ease: "power4.out",
        }
      )
      .fromTo(
        ".success-item",
        {
          y: 18,
          opacity: 0,
        },
        {
          y: 0,
          opacity: 1,
          stagger: 0.08,
          duration: 0.55,
          ease: "power3.out",
        },
        "-=0.3"
      )
      .fromTo(
        ".success-icon",
        {
          scale: 0.4,
          rotate: -20,
          opacity: 0,
        },
        {
          scale: 1,
          rotate: 0,
          opacity: 1,
          duration: 0.65,
          ease: "back.out(1.8)",
        },
        "-=0.45"
      );

    return () => {
      document.body.style.overflow = "auto";
    };
  }, [open]);

  if (!open) return null;

  const orderId = orderMeta?.orderId ? String(orderMeta.orderId) : "#AUR-" + Math.floor(10000 + Math.random() * 90000);
  const paymentType = orderMeta?.paymentType ?? "gateway";
  const paymentOutcome = orderMeta?.paymentOutcome ?? (paymentType === "cash" ? "paid" : "paid");
  const isCash = paymentType === "cash";
  const isPaid = isCash || paymentOutcome === "paid";
  const isFailed = !isCash && paymentOutcome === "failed";
  const isPending = !isCash && paymentOutcome === "dismissed";

  const paymentStatus = isCash
    ? "Pay on Delivery"
    : isPaid
      ? "Paid Successfully"
      : isFailed
        ? "Payment Failed"
        : "Payment Pending";

  const orderStatusLabel = isPaid
    ? orderMeta?.orderStatus
      ? String(orderMeta.orderStatus)
      : "Order Confirmed"
    : isFailed
      ? "Payment Unsuccessful"
      : "Payment Not Completed";

  const headingText = isPaid ? "Thank You" : isFailed ? "Payment Failed" : "Payment Pending";

  const subText = isPaid
    ? "Your jewellery order has been placed successfully. Our atelier is preparing it with exceptional care."
    : isFailed
      ? "We couldn't process your payment. Your order has been saved — you can retry the payment from your orders."
      : "You closed the payment window before completing the transaction. Your order has been saved as pending — you can retry from your orders.";

  const amountText =
    typeof orderMeta?.payableAmount === "number" && Number.isFinite(orderMeta.payableAmount)
      ? `₹${Math.round(orderMeta.payableAmount).toLocaleString("en-IN")}`
      : "";

  const accentClass = isPaid
    ? "text-secondary"
    : isFailed
      ? "text-red-600"
      : "text-amber-600";
  const accentBg = isPaid
    ? "bg-secondary/10"
    : isFailed
      ? "bg-red-100"
      : "bg-amber-100";
  const headingColor = isPaid
    ? "text-secondary"
    : isFailed
      ? "text-red-600"
      : "text-amber-700";

  const StatusIcon = isPaid ? CheckCircle2 : isFailed ? AlertTriangle : Clock;

  const primaryCtaLabel = isPaid ? "View Orders" : "Retry Payment";
  const onPrimaryCta = () => {
    markCheckoutNavigatingToOrders();
    router.replace("/account?tab=orders");
  };

  return (
    <div className="successOverlay fixed inset-0 z-[9999] bg-black/45 backdrop-blur-sm flex items-center justify-center px-4">
      {/* BACKDROP */}
      <div
        onClick={onClose}
        className="absolute inset-0 cursor-pointer"
      />

      {/* MODAL */}
      <div
        ref={modalRef}
        className="relative z-10 w-full max-w-[560px] bg-white rounded-xl border border-secondary/10 shadow-[0_35px_90px_rgba(0,0,0,.14)] p-6 md:p-10"
      >
        {/* CLOSE */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 w-10 h-10 rounded-full border border-secondary/20 flex items-center justify-center hover:bg-black/5 transition"
        >
          <X size={18} />
        </button>

        {/* ICON */}
        <div className="flex justify-center mb-6">
          <div className={`success-icon w-20 h-20 rounded-full ${accentBg} flex items-center justify-center`}>
            <StatusIcon size={44} className={accentClass} strokeWidth={1.8} />
          </div>
        </div>

        {/* CONTENT */}
        <div className="text-center">
          <p className="success-item text-sm   tracking-[4px] text-text-secondary mb-3">
            {orderStatusLabel}
          </p>

          <h2 className={`success-item heading-font text-4xl md:text-5xl ${headingColor} font-light`}>
            {headingText}
          </h2>

          <p className="success-item mt-4 text-sm md:text-base text-text-secondary leading-7 max-w-md mx-auto">
            {subText}
          </p>
        </div>

        {/* INFO BOX */}
        <div className="success-item mt-8 rounded-xl bg-main-background border border-secondary/10 p-5 md:p-6 space-y-4">
          <Row
            label="Order Number"
            value={orderId}
          />
          {amountText ? (
            <Row
              label="Amount"
              value={amountText}
            />
          ) : null}
          {isPaid ? (
            <Row
              label="Estimated Delivery"
              value="3–5 Business Days"
            />
          ) : null}
          <Row
            label="Payment Status"
            value={paymentStatus}
          />
        </div>

        {/* CTA */}
        <div className="success-item mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            onClick={() => {
              // Let user purchase again: send them back to the same product if possible.
              try {
                const raw = localStorage.getItem("aurora_buy_now");
                const parsed = raw ? JSON.parse(raw) : null;
                const productId = parsed?.product_id ? String(parsed.product_id) : "";
                router.push(productId ? `/product-details?id=${encodeURIComponent(productId)}` : "/shop");
                onClose();
              } catch {
                router.push("/shop");
                onClose();
              }
            }}
            className="h-14 blob-btn   tracking-[3px] text-sm rounded-xl"
          >
            Continue Shopping
          </button>

          <button
            type="button"
            onClick={onPrimaryCta}
            className={`h-14 text-white   tracking-[3px] text-sm transition flex items-center justify-center btn-hover rounded-xl ${
              isPaid
                ? "bg-secondary"
                : isFailed
                  ? "bg-red-600"
                  : "bg-amber-600"
            }`}
          >
            {primaryCtaLabel}
          </button>
        </div>

        {/* FOOTER NOTE */}
        <p className="success-item text-center text-xs text-text-secondary mt-6 leading-6">
          Need assistance? Our concierge team is available 24/7.
        </p>
      </div>
    </div>
  );
}

function Row({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <span className="text-text-secondary">
        {label}
      </span>

      <span className="text-text-primary font-medium text-right">
        {value}
      </span>
    </div>
  );
}