"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import CartBuyNowRedirect from "@/app/components/cart/CartBuyNowRedirect";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/app/context/CartContext";
import GiftWrapSelect from "@/app/components/cart/GiftWrapSelect";
import { Plus, Minus, Trash2, ChevronDown, ChevronUp, Check, X } from "lucide-react";
import SimilarProduct from "../components/product/SimilarProduct";
import PriceBreakdown from "../components/cart/PriceBreakdown";
import { formatInr } from "@/lib/formatInr";
import { redirectToLogin } from "@/lib/loginRedirect";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { buildCartLineProductDetailUrl } from "@/lib/productDetailUrl";

export default function CartPage() {
  const router = useRouter();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const {
    cartItems,
    updateQuantity,
    removeFromCart,
    subtotal,
    subtotalExclTax,
    basketTax,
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
    setGiftWrapType,
    giftWrapCharge,
    orderNote,
    setOrderNote,
  } = useCart();

  const [discountOpen, setDiscountOpen] = useState(true);
  const discountRef = useRef<HTMLDivElement>(null);
  const [couponInput, setCouponInput] = useState("");
  // const [giftModalOpen, setGiftModalOpen] = useState(false);
  // const [selectedWrap, setSelectedWrap] = useState("pink-box");
  const [couponMessage, setCouponMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (appliedCouponCode) setCouponInput("");
  }, [appliedCouponCode]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(".cart-fadeUp", {
        y: 30,
        opacity: 0,
        duration: 0.8,
        stagger: 0.06,
        ease: "power3.out",
        clearProps: "opacity,transform",
      });
    });
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    const el = discountRef.current;
    if (!el) return;
    if (discountOpen) {
      gsap.fromTo(el, { height: 0, opacity: 0 }, { height: el.scrollHeight, opacity: 1, duration: 0.65, ease: "power3.out" });
    } else {
      gsap.to(el, { height: 0, opacity: 0, duration: 0.5, ease: "power2.out" });
    }
  }, [discountOpen]);

  const displaySubtotal =
    subtotalExclTax > 0 ? subtotalExclTax : subtotal;
  const effectiveCouponDiscount =
    appliedCouponCode && couponDiscount > 0
      ? Math.round(Number(couponDiscount))
      : 0;
  const basketReady = basketTotalInclTax > 0 || basketTax > 0;
  const grandTotal = basketReady
    ? basketTotalInclTax
    : Math.max(
        0,
        displaySubtotal + basketTax - effectiveCouponDiscount + (giftWrap ? giftWrapCharge : 0),
      );
  const freeGoal = 500;
  const remaining = Math.max(freeGoal - grandTotal, 0);
  const progress = Math.min((grandTotal / freeGoal) * 100, 100);

  const handleApplyCoupon = async () => {
    const trimmed = couponInput.trim();
    if (!trimmed) {
      setCouponMessage({ type: "error", text: "Please enter a coupon code" });
      return;
    }
    setCouponMessage(null);
    const res = await applyCoupon(trimmed);
    setCouponMessage({
      type: res.success ? "success" : "error",
      text: res.message || (res.success ? "Coupon applied" : "Could not apply coupon"),
    });
  };

  const handleRemoveCoupon = async () => {
    setCouponMessage(null);
    const res = await removeCoupon();
    if (!res.success) {
      setCouponMessage({ type: "error", text: res.message || "Could not remove coupon" });
    }
  };

  return (
    <>
      <Suspense fallback={null}>
        <CartBuyNowRedirect />
      </Suspense>
      <section className="pt-[12px] pb-12 bg-main-background min-h-screen border-b border-text-secondary/20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* BREADCRUMB */}
          <div className="text-center text-xs tracking-[1px] text-text-secondary mb-10">
            <Link href="/">Home</Link>
            <span className="mx-3">•</span>
            <span>Cart</span>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_550px] gap-14">
            {/* LEFT SIDE */}
            <div>
              {/* TOP BAR */}
              <div className="cart-fadeUp flex flex-col md:flex-row md:items-center md:justify-between mb-10 gap-4">
                <h1 className="heading-font text-xl md:text-3xl leading-none font-light">
                  Your cart
                </h1>

                <Link
                  href="/shop"
                  className="  text-xs tracking-[2px] border-b border-secondary text-secondary w-fit"
                >
                  Continue Shopping
                </Link>
              </div>

              {/* TABLE HEAD */}
              <div className="hidden lg:grid grid-cols-[minmax(0,1fr)_220px_140px] border-b border-text-secondary/20 pb-5 text-sm   tracking-[3px] text-text-primary font-semibold">
                <p>Product</p>
                <p className="text-center">Quantity</p>
                <p className="text-right">Total</p>
              </div>

              {/* PRODUCTS */}
              <div className="cart-fadeUp">
                {cartItems.map((item: any) => {
                  const atMaxQty =
                    item.maxQuantity != null && item.maxQuantity > 0 && item.quantity >= item.maxQuantity;
                  
                    const detailHref = buildCartLineProductDetailUrl(item);
                  return (
                  <div
                    key={item.id}
                    className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_220px_140px] gap-5 border-b border-text-secondary/20 py-7 items-center"
                  >
                    {/* PRODUCT */}
                    <div className="flex gap-4">
                      {detailHref ? (
                        <Link
                          href={detailHref}
                          className="relative w-[90px] h-[90px] bg-white overflow-hidden shrink-0 block"
                          aria-label={`View product: ${item.name}`}
                        >
                          <Image
                            src={item.image}
                            alt={item.name}
                            fill
                            className="object-cover rounded-xl"
                          />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              void removeFromCart(String(item.id));
                            }}
                            className="absolute top-1 right-1 w-6 h-6 bg-white/80 rounded-full flex items-center justify-center lg:hidden"
                          >
                            <Trash2 size={12} className="text-text-secondary" />
                          </button>
                        </Link>
                      ) : (
                        <div className="relative w-[90px] h-[90px] bg-white overflow-hidden shrink-0">
                          <Image
                            src={item.image}
                            alt={item.name}
                            fill
                            className="object-cover rounded-xl"
                          />
                          <button
                            type="button"
                            onClick={() => void removeFromCart(String(item.id))}
                            className="absolute top-1 right-1 w-6 h-6 bg-white/80 rounded-full flex items-center justify-center lg:hidden"
                          >
                            <Trash2 size={12} className="text-text-secondary" />
                          </button>
                        </div>
                      )}

                      <div className="flex-1 min-w-0 flex gap-2">
                        <div className="flex-1 min-w-0">
                          {detailHref ? (
                            <Link href={detailHref} className="block">
                              <h3 className="tracking-[2px] text-xs leading-5 truncate">{item.name}</h3>
                            </Link>
                          ) : (
                            <h3 className="tracking-[2px] text-xs leading-5 truncate">{item.name}</h3>
                          )}

                          <p className="mt-1 text-sm font-semibold text-secondary">{formatInr(item.price)}</p>

                          {item.id === 1 && (
                            <p className="text-sm text-text-secondary mt-1">
                              Denominations: {formatInr(10)}
                            </p>
                          )}

                          {item.id === 2 && <p className="text-sm text-text-secondary mt-1">size: 8</p>}
                        </div>

                        {/* Mobile quantity */}
                        <div className="shrink-0 lg:hidden">
                          <div className="border border-text-secondary/20 rounded-xs h-[38px] flex items-center gap-3 px-2">
                            <button onClick={() => updateQuantity(String(item.id), item.quantity - 1)} className="rounded-xl">
                              <Minus size={14} className="text-text-secondary/60 cursor-pointer" />
                            </button>
                            <span className="text-sm w-4 text-center">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => {
                                if (atMaxQty) return;
                                updateQuantity(String(item.id), item.quantity + 1);
                              }}
                              disabled={atMaxQty}
                              className="rounded-xl disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              <Plus size={14} className="text-text-secondary/60 cursor-pointer" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* QUANTITY (desktop) */}
                    <div className="hidden lg:flex justify-center items-center gap-6">
                      <div className="border border-text-secondary/20 rounded-xs h-[42px] w-[130px] flex items-center justify-between px-4">
                        <button onClick={() => updateQuantity(String(item.id), item.quantity - 1)} className="rounded-xl">
                          <Minus size={15} className="text-text-secondary/60 cursor-pointer" />
                        </button>

                        <span className="text-sm">{item.quantity}</span>

                        <button
                          onClick={() => {
                            if (atMaxQty) return;
                            updateQuantity(String(item.id), item.quantity + 1);
                          }}
                          disabled={atMaxQty}
                          className="rounded-xl disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Plus size={15} className="text-text-secondary/60 cursor-pointer" />
                        </button>
                      </div>

                      <button
                        onClick={() => removeFromCart(String(item.id))}
                        className="rounded-xl text-text-secondary"
                      >
                        <Trash2 size={15} className="text-text-secondary cursor-pointer" />
                      </button>
                    </div>

                    {/* TOTAL (desktop) */}
                    <div className="hidden lg:block text-right text-base">
                      {formatInr(
                        item.price != null && item.price > 0
                          ? item.price * item.quantity : 0,
                      )}
                    </div>
                  </div>
                );
                })}
              </div>

              <GiftWrapSelect
                className="mt-7"
                label="Type of gifting"
                value={giftWrapType}
                onChange={(type) => {
                  void setGiftWrapType(type);
                }}
                selectClassName="w-full border border-text-secondary/20 bg-white h-11 px-4 text-sm text-text-primary cursor-pointer accent-secondary"
              />
            </div>

            {/* RIGHT SIDE */}
            <div className="cart-fadeUp bg-secondary/5 p-7 md:p-8  h-fit sticky top-[110px]">
              {/* SHIPPING BAR */}
              <p className="text-sm mb-3">
                {remaining > 0 ? (
                  <>
                    Spend <span className="font-semibold">{formatInr(remaining)}</span> more and get
                    free shipping!
                  </>
                ) : (
                  <span className="font-semibold text-green-700">
                    You qualify for free shipping.
                  </span>
                )}
              </p>

              <div className="h-[4px] bg-text-secondary/20 mb-7">
                <div className="h-full bg-green-600" style={{ width: `${progress}%` }} />
              </div>

              {/* DISCOUNT */}
              <div className="border-y border-text-secondary/20 py-5 mb-6">
                <button
                  onClick={() => setDiscountOpen(!discountOpen)}
                  className="rounded-xl w-full flex justify-between items-center text-sm"
                >
                  Discounts
                  <div className={`transition-transform duration-500 ${discountOpen ? "rotate-180" : ""}`}>
                    <ChevronDown size={16} />
                  </div>
                </button>

                <div ref={discountRef} className="overflow-hidden" style={{ height: 0, opacity: 0 }}>
                  <div className="pt-5">
                    {appliedCouponCode ? (
                      <div className="flex items-center justify-between gap-3 rounded-md border border-green-500/30 bg-green-50 px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="w-7 h-7 rounded-full bg-green-500 text-white flex items-center justify-center">
                            <Check size={14} />
                          </span>
                          <div>
                            <p className="text-sm font-medium text-green-800">
                              Coupon <span className="font-semibold">{appliedCouponCode}</span>{" "}
                              applied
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
                          aria-label="Remove coupon"
                          title="Remove coupon"
                          className="w-7 h-7 rounded-full bg-white border border-secondary/20 flex items-center justify-center hover:border-red-500 transition disabled:opacity-50"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="flex gap-2">
                          <input
                            placeholder="Discount code"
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
                            className="rounded-xl flex-1 border border-text-secondary/20 h-11 px-4 text-sm disabled:bg-gray-50"
                          />
                          <button
                            type="button"
                            onClick={handleApplyCoupon}
                            disabled={applyCouponLoading || !couponInput.trim()}
                            className="rounded-xl px-6 bg-secondary text-white text-sm tracking-[2px] cursor-pointer btn-hover disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {applyCouponLoading ? "..." : "Apply"}
                          </button>
                        </div>
                        {couponMessage ? (
                          <p
                            className={`text-sm mt-3 ${
                              couponMessage.type === "success" ? "text-green-700" : "text-red-600"
                            }`}
                          >
                            {couponMessage.text}
                          </p>
                        ) : (
                          <p className="text-sm text-text-secondary mt-4">
                            Got a coupon code? Apply it here to see your savings.
                          </p>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>

              <PriceBreakdown
                subtotal={displaySubtotal}
                taxAmount={basketTax}
                discountAmount={effectiveCouponDiscount}
                appliedCouponCode={appliedCouponCode}
                giftWrap={giftWrap}
                giftWrapType={giftWrapType}
                giftWrapName={giftWrapName}
                giftWrapCharge={giftWrapCharge}
                total={grandTotal}
                shippingText="Free"
              />

              {/* <p className="text-sm text-text-secondary mt-5">
              Taxes, Discounts and shipping calculated at checkout
            </p> */}

              {/* DELIVERY / ORDER NOTE */}
              <textarea
                placeholder="Order note (e.g. delivery instructions, gift message)"
                value={orderNote}
                onChange={(e) => setOrderNote(e.target.value)}
                maxLength={500}
                className="rounded-xl w-full mt-6 h-[85px] p-4 bg-main-background outline-none text-sm border border-text-secondary/15 focus:border-secondary"
              />
              {orderNote.trim() ? (
                <p className="text-sm text-text-secondary mt-1">
                  This note will be shown on your order details.
                </p>
              ) : null}

              {/* CHECKOUT */}
              <button
                type="button"
                disabled={cartItems.length === 0}
                onClick={() => {
                  if (cartItems.length === 0) return;
                  if (!isAuthenticated) {
                    redirectToLogin(router);
                    return;
                  }
                  const buyNow =
                    typeof window !== "undefined" &&
                    new URLSearchParams(window.location.search).get("buy_now") === "1";
                  router.push(buyNow ? "/checkout?mode=buy_now" : "/checkout");
                }}
                className="btn-hover rounded-xl block w-full py-3 bg-secondary text-white tracking-[3px] text-sm mt-5 text-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Check Out
              </button>

              {/* PAYMENTS */}
              {/* <div className="text-center mt-8 text-sm text-text-secondary">
              We accept
            </div>

            <div className="grid grid-cols-5 gap-2 mt-4 text-xs text-center">
              <div className="border py-2 bg-[#f8f8f8]">
                VISA
              </div>
              <div className="border py-2 bg-[#f8f8f8]">
                MC
              </div>
              <div className="border py-2 bg-[#f8f8f8]">
                AMEX
              </div>
              <div className="border py-2 bg-[#f8f8f8]">
                PP
              </div>
              <div className="border py-2 bg-[#f8f8f8]">
                DISC
              </div>
            </div> */}

              {/* <p className="text-center text-sm text-text-secondary mt-6">
              120-day free returns · World-class warranty
            </p> */}
            </div>
          </div>
        </div>
      </section>
      <Suspense fallback={null}>
        <SimilarProduct />
      </Suspense>
    </>
  );
}
