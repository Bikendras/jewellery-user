"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { useIsClientMounted } from "@/hooks/useIsClientMounted";
import { gsapSafeReveal } from "@/lib/gsapSafeReveal";
import {
  Gift,
  ShieldCheck,
  ChevronDown,
  Check,
  X,
} from "lucide-react";
import { useCart } from "@/app/context/CartContext";
import { useSearchParams } from "next/navigation";
import { toDisplayMessage } from "@/lib/utils";
import GiftWrapDisplay from "@/app/components/cart/GiftWrapDisplay";
import { readBuyAgainSession, readBuyNowDisplayPricing } from "@/lib/syncCheckoutBasket";

function formatInr(amount: unknown): string {
  const n = Number(amount);
  if (!Number.isFinite(n)) return "—";
  return `₹${Math.round(n).toLocaleString("en-IN")}`;
}

export default function OrderSummary() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const mounted = useIsClientMounted();
  const {
    cartItems,
    subtotal,
    basketTax,
    subtotalExclTax,
    basketTotalInclTax,
    appliedCouponCode,
    couponDiscount,
    applyCoupon,
    removeCoupon,
    applyCouponLoading,
    removeCouponLoading,
    giftWrap,
    giftWrapType,
    giftWrapName,
    giftWrapCharge,
    orderNote,
  } = useCart();
  const searchParams = useSearchParams();
  const checkoutMode = (searchParams.get("mode") ?? "").toLowerCase();
  const isBuyNow = checkoutMode === "buy_now";
  const isBuyAgain = checkoutMode === "buy_again";
  const isVirtualCheckout = isBuyNow || isBuyAgain;

  const [itemsVisible, setItemsVisible] = useState(true);
  const [couponInput, setCouponInput] = useState("");
  const [couponMessage, setCouponMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (appliedCouponCode) setCouponInput("");
  }, [appliedCouponCode]);

  const handleApplyCoupon = async () => {
    const trimmed = couponInput.trim();
    if (!trimmed) {
      setCouponMessage({ type: "error", text: "Please enter a coupon code" });
      return;
    }
    setCouponMessage(null);
    const res = await applyCoupon(trimmed);
    if (res.success) {
      setCouponMessage({
        type: "success",
        text: toDisplayMessage(res.message, "Coupon applied"),
      });
    } else {
      setCouponMessage({
        type: "error",
        text: toDisplayMessage(res.message, "Could not apply coupon"),
      });
    }
  };

  const handleRemoveCoupon = async () => {
    setCouponMessage(null);
    const res = await removeCoupon();
    if (res.success) {
      setCouponMessage(null);
    } else {
      setCouponMessage({
        type: "error",
        text: toDisplayMessage(res.message, "Could not remove coupon"),
      });
    }
  };

  const [buyNowFallback, setBuyNowFallback] = useState<null | {
    items: Array<{ id: string; image: string; name: string; seo?: string; price: number; quantity: number }>;
    total: number;
    taxTotal: number;
    totalInclTax: number;
    taxName?: string;
  }>(null);
  const [buyAgainFallback, setBuyAgainFallback] = useState<null | {
    items: Array<{ id: string; image: string; name: string; seo?: string; price: number; quantity: number }>;
    total: number;
    taxTotal: number;
    totalInclTax: number;
    taxName?: string;
  }>(null);
  // Read localStorage only after mount to avoid hydration mismatch.
  useEffect(() => {
    if (isBuyAgain) {
      const session = readBuyAgainSession();
      if (!session) {
        setBuyAgainFallback(null);
        return;
      }
      setBuyAgainFallback({
        items: session.display.map((item) => ({
          id: item.id,
          image: item.image,
          name: item.name,
          seo: item.seo,
          price: item.price,
          quantity: item.quantity,
        })),
        total: session.pricing.subtotalExclTax,
        taxTotal: session.pricing.taxTotal,
        totalInclTax: session.pricing.totalInclTax,
        taxName: session.pricing.taxName,
      });
      setBuyNowFallback(null);
      return;
    }
    setBuyAgainFallback(null);
    if (!isBuyNow) {
      setBuyNowFallback(null);
      return;
    }
    try {
      const raw = localStorage.getItem("aurora_buy_now");
      if (!raw) {
        setBuyNowFallback(null);
        return;
      }
      const parsed = JSON.parse(raw);
      const d = parsed?.display;
      if (!d) {
        setBuyNowFallback(null);
        return;
      }
      const price = Number(d.price ?? parsed?.price ?? 0);
      const quantity = Number(d.quantity ?? parsed?.qty ?? 1);
      if (!Number.isFinite(price) || !Number.isFinite(quantity)) {
        setBuyNowFallback(null);
        return;
      }
      const pricing =
        readBuyNowDisplayPricing(parsed as Record<string, unknown>) ??
        readBuyNowDisplayPricing({
          display: {
            subtotalExclTax: price * Math.max(1, quantity),
            taxTotal: 0,
            totalInclTax: price * Math.max(1, quantity),
          },
        });
      if (!pricing) {
        setBuyNowFallback(null);
        return;
      }
      setBuyNowFallback({
        items: [
          {
            id: String(d.id ?? parsed?.selectedVariant ?? "buy-now"),
            image: String(d.image ?? "/images/placeholder.webp"),
            name: String(d.name ?? "Item"),
            seo: typeof d.seo === "string" ? d.seo : "",
            price,
            quantity,
          },
        ],
        total: pricing.subtotalExclTax,
        taxTotal: pricing.taxTotal,
        totalInclTax: pricing.totalInclTax,
        taxName: pricing.taxName,
      });
    } catch {
      setBuyNowFallback(null);
    }
  }, [isBuyNow, isBuyAgain]);

  const virtualFallback = buyAgainFallback ?? buyNowFallback;
  const basketReady = basketTotalInclTax > 0 || basketTax > 0;

  const items = useMemo(() => {
    if (!mounted) return [];
    if (isVirtualCheckout && virtualFallback?.items?.length) {
      return virtualFallback.items as any[];
    }
    if (cartItems?.length) return cartItems;
    return [];
  }, [mounted, isVirtualCheckout, virtualFallback, cartItems]);

  const taxTotal = useMemo(() => {
    if (isVirtualCheckout && virtualFallback) {
      return Math.max(0, virtualFallback.taxTotal);
    }
    return basketTax > 0 ? basketTax : 0;
  }, [isVirtualCheckout, virtualFallback, basketTax]);

  /** Server basket.finalPrice already includes tax, coupon, gift wrap, and shipping. */
  const effectiveCouponDiscount =
    appliedCouponCode && couponDiscount > 0 ? Math.round(Number(couponDiscount)) : 0;

  const grandTotal = useMemo(() => {
    if (isVirtualCheckout && virtualFallback) {
      const wrap = giftWrap ? Number(giftWrapCharge || 0) : 0;
      const base = virtualFallback.totalInclTax;
      return Math.max(0, base + wrap - effectiveCouponDiscount);
    }
    if (basketReady) {
      return basketTotalInclTax;
    }
    const base =
      (subtotalExclTax > 0 ? subtotalExclTax : subtotal ?? 0) + taxTotal;
    const wrap = giftWrap ? Number(giftWrapCharge || 0) : 0;
    return Math.max(0, base + wrap);
  }, [
    basketReady,
    basketTotalInclTax,
    isVirtualCheckout,
    virtualFallback,
    subtotalExclTax,
    subtotal,
    taxTotal,
    giftWrap,
    giftWrapCharge,
    effectiveCouponDiscount,
  ]);

  useEffect(() => {
    if (!mounted || !wrapRef.current) return;

    gsapSafeReveal(wrapRef.current.children, { y: 22, duration: 0.65, stagger: 0.08 });
  }, [mounted]);

  return (
    <div
      ref={wrapRef}
      className="bg-white rounded-xl p-6 md:p-8 border border-secondary/10 shadow-[0_20px_60px_rgba(0,0,0,.06)] lg:sticky lg:top-8"
    >
      {/* HEADING */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="  tracking-[3px] text-xs text-text-secondary mb-2">
            Checkout
          </p>

          <h3 className="heading-font text-2xl text-secondary">
            Order Summary
          </h3>
        </div>

        <button
          type="button"
          onClick={() => setItemsVisible((v) => !v)}
          className="w-10 h-10 rounded-full border border-secondary/[0.15] flex items-center justify-center hover:border-secondary transition"
        >
          <ChevronDown
            size={16}
            className={`transition-transform duration-300 ${itemsVisible ? "" : "rotate-180"}`}
          />
        </button>
      </div>

      {/* ITEMS */}
      {itemsVisible && (
        <div className="space-y-5 border-b border-secondary/[0.15] pb-6">
          {!mounted ? (
            <p className="text-sm text-text-secondary">Loading order summary…</p>
          ) : items.length ? (
            items.map((item: any) => (
              <Row
                key={item.id}
                image={item.image}
                name={item.name}
                meta={
                  item.seo
                    ? `SKU: ${
                        typeof item.seo === "string"
                          ? item.seo.trim()
                          : toDisplayMessage(item.seo, "")
                      }`
                    : ""
                }
                qty={Number(item.quantity ?? 1)}
                price={formatInr((Number(item.price) || 0) * (Number(item.quantity ?? 1) || 1))}
              />
            ))
          ) : (
            <p className="text-sm text-text-secondary">Your cart is empty.</p>
          )}
        </div>
      )}

      {/* COUPON */}
      <div className="py-6 border-b border-secondary/[0.15]">
        {appliedCouponCode ? (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-green-500/30 bg-green-50 px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-full bg-green-500 text-white flex items-center justify-center">
                <Check size={16} />
              </span>
              <div>
                <p className="text-sm font-medium text-green-800">
                  Coupon <span className="font-semibold">{appliedCouponCode}</span> applied
                </p>
                {effectiveCouponDiscount > 0 ? (
                  <p className="text-xs text-green-700 mt-0.5">
                    You saved {formatInr(effectiveCouponDiscount)}
                  </p>
                ) : null}
              </div>
            </div>
            <button
              type="button"
              onClick={handleRemoveCoupon}
              disabled={removeCouponLoading}
              className="w-8 h-8 rounded-full bg-white border border-secondary/[0.15] flex items-center justify-center hover:border-red-500 transition disabled:opacity-50"
              aria-label="Remove coupon"
              title="Remove coupon"
            >
              <X size={14} />
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <div className="flex gap-3">
              <input
                placeholder="Gift card or promo code"
                value={couponInput}
                onChange={(e) => {
                  setCouponInput(e.target.value);
                  if (couponMessage) setCouponMessage(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (!applyCouponLoading) handleApplyCoupon();
                  }
                }}
                disabled={applyCouponLoading}
                className="flex-1 h-12 rounded-xl border border-secondary/20 px-4 outline-none focus:border-secondary transition disabled:bg-gray-50 disabled:text-text-secondary"
              />
              <button
                type="button"
                onClick={handleApplyCoupon}
                disabled={applyCouponLoading || !couponInput.trim()}
                className="px-5 rounded-xl bg-secondary text-white text-sm   tracking-[2px] btn-hover disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {applyCouponLoading ? "..." : "Apply"}
              </button>
            </div>
            {couponMessage ? (
              <p
                className={`text-xs ${
                  couponMessage.type === "success" ? "text-green-700" : "text-red-600"
                }`}
              >
                {couponMessage.text}
              </p>
            ) : null}
          </div>
        )}
      </div>

      {/* TOTALS */}
      <div className="space-y-4 py-6 text-sm md:text-base border-b border-secondary/[0.15]">
        <Line
          label="Subtotal"
          value={formatInr(
            isVirtualCheckout && virtualFallback?.total
              ? virtualFallback.total
              : subtotalExclTax > 0
                ? subtotalExclTax
                : Math.max(0, (subtotal ?? 0) - taxTotal),
          )}
        />
        {effectiveCouponDiscount > 0 ? (
          <Line
            label={`Coupon discount${appliedCouponCode ? ` (${appliedCouponCode})` : ""}`}
            value={`- ${formatInr(effectiveCouponDiscount)}`}
            highlight
          />
        ) : null}
        {giftWrap ? (
          <GiftWrapDisplay type={giftWrapType} name={giftWrapName} charge={giftWrapCharge} />
        ) : null}
        <Line label="Shipping" value="Free" />
        <Line
          label={isVirtualCheckout && virtualFallback?.taxName ? virtualFallback.taxName : "Taxes"}
          value={taxTotal > 0 ? formatInr(taxTotal) : "—"}
        />
      </div>

      {/* ORDER NOTE PREVIEW */}
      {orderNote.trim() ? (
        <div className="mt-5 rounded-xl bg-main-background border border-secondary/10 px-4 py-3">
          <p className="text-sm   tracking-[2px] text-text-secondary mb-1">
            Order note
          </p>
          <p className="text-sm text-text-primary whitespace-pre-wrap break-words">
            {orderNote.trim()}
          </p>
        </div>
      ) : null}

      {/* GRAND TOTAL */}
      <div className="flex justify-between items-end pt-6">
        <div>
          <p className="heading-font text-2xl text-secondary">
            Total
          </p>
          <p className="text-xs text-text-secondary mt-1">
            Inclusive of secure processing
          </p>
        </div>

        <span className="text-secondary text-2xl font-semibold">
          {formatInr(grandTotal)}
        </span>
      </div>

      {/* BENEFITS */}
      {/* <div className="mt-6 space-y-3">
        <Benefit
          icon={<Gift size={16} />}
          text="Luxury gift wrapping included"
        />

        <Benefit
          icon={<ShieldCheck size={16} />}
          text="Fully insured shipment protection"
        />
      </div> */}
    </div>
  );
}

/* ---------------- ITEM ROW ---------------- */

function Row({
  image,
  name,
  meta,
  qty,
  price,
}: {
  image: string;
  name: string;
  meta: string;
  qty: number;
  price: string;
}) {
  return (
    <div className="flex justify-between gap-4">
      {/* LEFT */}
      <div className="flex gap-4">
        <div className="relative w-[78px] h-[78px] rounded-xl overflow-hidden bg-main-background shrink-0 border border-secondary/10">
          <Image
            src={image}
            alt={name}
            fill
            className="object-cover"
          />
        </div>

        <div>
          <p className="text-text-primary text-sm md:text-base font-medium leading-6">
            {toDisplayMessage(name, "Item")}
          </p>

          {meta ? <p className="text-sm text-text-secondary mt-1">{meta}</p> : null}

          <p className="text-xs   tracking-[2px] text-text-secondary mt-2">
            Qty: {qty}
          </p>
        </div>
      </div>

      {/* PRICE */}
      <span className="text-text-primary font-semibold whitespace-nowrap text-sm md:text-base">
        {price}
      </span>
    </div>
  );
}

/* ---------------- TOTAL LINE ---------------- */

function Line({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="flex justify-between gap-4">
      <span className={highlight ? "text-green-700" : "text-text-primary"}>
        {label}
      </span>

      <span
        className={`font-medium text-right ${highlight ? "text-green-700" : "text-text-primary"}`}
      >
        {value}
      </span>
    </div>
  );
}

/* ---------------- BENEFIT ---------------- */

// function Benefit({
//   icon,
//   text,
// }: {
//   icon: React.ReactNode;
//   text: string;
// }) {
//   return (
//     <div className="rounded-xl bg-main-background px-4 py-3 flex items-center gap-3 text-sm text-text-secondary">
//       <span className="text-secondary">
//         {icon}
//       </span>
//       {text}
//     </div>
//   );
// }