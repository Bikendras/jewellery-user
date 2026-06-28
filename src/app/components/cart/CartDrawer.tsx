"use client";

import { useCart } from "@/app/context/CartContext";
import GiftWrapSelect from "@/app/components/cart/GiftWrapSelect";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { stopScroll, startScroll } from "@/app/components/providers/SmoothScroll";
import { X, Plus, Minus, ChevronLeft, ChevronRight, Package, Tag, FileText, Gift } from "lucide-react";
import PriceBreakdown from "./PriceBreakdown";
import { useEffect, useMemo, useState } from "react";
import gsap from "gsap";
import { SafeArea } from "capacitor-plugin-safe-area";
import { useGetShopProductsQuery } from "@/features/products/productApi";
import { formatInr } from "@/lib/formatInr";
import { redirectToLogin } from "@/lib/loginRedirect";
import { useAppSelector } from "@/hooks/useAppSelector";
import { buildCartLineProductDetailUrl, buildProductDetailUrl } from "@/lib/productDetailUrl";

const FREE_SHIPPING_THRESHOLD = 500;

function useSafeAreaInsets() {
  const [insets, setInsets] = useState({ top: 0, right: 0, bottom: 0, left: 0 });

  useEffect(() => {
    SafeArea.getSafeAreaInsets()
      .then(({ insets }) => setInsets(insets))
      .catch(() => {});

    SafeArea.addListener("safeAreaChanged", (data) => {
      setInsets(data.insets);
    });
  }, []);

  return insets;
}

const img1 = "/images/shop/5.webp";
const img2 = "/images/shop/6.webp";
const img3 = "/images/shop/7.webp";

export default function CartDrawer() {
  const pathname = usePathname();
  const router = useRouter();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const {
    cartOpen,
    setCartOpen,
    cartItems,
    removeFromCart,
    updateQuantity,
    addToCart,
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
  const insets = useSafeAreaInsets();

  const [sheet, setSheet] = useState<null | "note" | "shipping" | "discount">(null);
  const [slide, setSlide] = useState(0);
  const [visible, setVisible] = useState(false);
  const [discountCode, setDiscountCode] = useState("");
  const [couponMessage, setCouponMessage] = useState<{ type: "success" | "error"; text: string } | null>(
    null,
  );

  const { data: shopData } = useGetShopProductsQuery(
    { sort: "best", limit: 24, skip: 0 },
    { skip: !cartOpen },
  );
  const inCartSet = useMemo(() => new Set(cartItems.map((x: any) => String(x.id))), [cartItems]);
  const recommendations = useMemo(() => {
    const products = shopData?.data ?? [];
    const rows = products
      .filter((p: any) => {
        const vid = p?.selectedVariant ? String(p.selectedVariant) : "";
        return Boolean(vid) && !inCartSet.has(vid);
      })
      .slice(0, 6)
      .map((p: any) => {
        const vid = String(p.selectedVariant);
        const productId = p.product_id ? String(p.product_id) : "";
        const price = Number(p.offerPrice && p.offerPrice < p.price ? p.offerPrice : p.price);
        const oldPrice = Number(
          p.mrp && p.mrp > price ? p.mrp : p.price && p.price > price ? p.price : 0,
        );
        const image = p.image || "/images/placeholder.webp";
        // detailSlug = same as ShopPage ProductCard: id={product.seo ?? product.id}
        const detailSlug = String(p.seo ?? p.id ?? "").trim();
        return {
          variantId: vid,
          productId,
          detailSlug,
          name: p.name,
          price,
          oldPrice,
          image,
        };
      });
    return rows.length
      ? rows
      : [
          {
            variantId: "fallback-1",
            productId: "",
            detailSlug: "",
            name: "18K GOLD-PLATED NECKLACE",
            price: 57,
            oldPrice: 65,
            image: img1,
          },
          {
            variantId: "fallback-2",
            productId: "",
            detailSlug: "",
            name: "CLASSIC PEARL STUDS",
            price: 49,
            oldPrice: 59,
            image: img2,
          },
          {
            variantId: "fallback-3",
            productId: "",
            detailSlug: "",
            name: "LUXURY GOLD CHAIN",
            price: 72,
            oldPrice: 89,
            image: img3,
          },
        ];
  }, [shopData?.data, inCartSet]);

  const goToShopProductDetail = (detailSlug: string) => {
    const slug = detailSlug.trim();
    if (!slug) return;
    setCartOpen(false);
    setSlide(0);
    router.push(buildProductDetailUrl({ id: slug }));
  };

  const goToCartItemDetail = (item: {
    seo?: string;
    product_id?: string;
    selectedVariant?: string;
    inventoryBindingKey?: string;
  }) => {
    const href = buildCartLineProductDetailUrl(item);
    if (!href) return;
    setCartOpen(false);
    setSlide(0);
    router.push(href);
  };

  const displaySubtotal = subtotalExclTax > 0 ? subtotalExclTax : subtotal;
  const discountAmount =
    appliedCouponCode && couponDiscount > 0 ? Math.round(Number(couponDiscount)) : 0;
  const basketReady = basketTotalInclTax > 0 || basketTax > 0;
  const payableTotal = basketReady
    ? basketTotalInclTax
    : Math.max(
        0,
        displaySubtotal + basketTax - discountAmount + (giftWrap ? giftWrapCharge : 0),
      );
  const shippingRemaining = Math.max(FREE_SHIPPING_THRESHOLD - payableTotal, 0);
  const shippingProgress = Math.min((payableTotal / FREE_SHIPPING_THRESHOLD) * 100, 100);

  useEffect(() => {
    if (cartOpen) stopScroll();
    else startScroll();

    return () => startScroll();
  }, [cartOpen]);

  useEffect(() => {
    if (!cartOpen) {
      setSheet(null);
      setDiscountCode("");
      setCouponMessage(null);
    }
  }, [cartOpen]);

  // When the applied coupon changes (e.g. after server refresh), clear the input.
  useEffect(() => {
    if (appliedCouponCode) setDiscountCode("");
  }, [appliedCouponCode]);

  const handleApplyCoupon = async () => {
    const trimmed = discountCode.trim();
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

  useEffect(() => {
    if (sheet) {
      gsap.fromTo(".bottomSheet", { y: "100%" }, { y: "0%", duration: 0.5, ease: "power3.out" });
    }
  }, [sheet]);

  useEffect(() => {
  if (cartOpen) {
    setVisible(true);

    // wait for DOM render
    setTimeout(() => {
      const tl = gsap.timeline();

      tl.fromTo(
        ".cartBackdrop",
        {
          opacity: 0,
        },
        {
          opacity: 1,
          duration: 0.6,
          ease: "power2.out",
        },
      );

      tl.fromTo(
        ".drawerPanel",
        {
          x: "100%",
        },
        {
          x: "0%",
          duration: 1.2,
          ease: "expo.out",
        },
        0,
      );
    }, 20);
  } else if (visible) {
    const tl = gsap.timeline({
      onComplete: () => {
        setVisible(false);
      },
    });

    tl.to(".cartBackdrop", {
      opacity: 0,
      duration: 0.6,
      ease: "power2.inOut",
    });

    tl.to(
      ".drawerPanel",
      {
        x: "100%",
        duration: 1.0,
        ease: "expo.inOut",
      },
      0,
    );
  }
}, [cartOpen]);
  useEffect(() => {
    if (pathname === "/cart" && cartOpen) setCartOpen(false);
  }, [pathname, cartOpen, setCartOpen]);

  // Never show drawer on /cart page.
  if (pathname === "/cart" || !visible) return null;

  console.log('------cartItems0-------',cartItems);
  
  return (
    <>
      <div
        className="cartBackdrop fixed inset-0 z-[9999] bg-black/40 cursor-pointer"
        onClick={() => setCartOpen(false)}
        onWheel={(e) => e.stopPropagation()}
        onTouchMove={(e) => e.stopPropagation()}
      >
        {" "}
        {/* Drawer */}
        <div className="relative h-full w-full max-w-[500px] ml-auto">
          <div
            className="drawerPanel will-change-transform absolute inset-0 bg-main-background shadow-2xl overflow-y-auto scrollbar-hide"
            style={{
              paddingBottom: insets.bottom ? `${insets.bottom}px` : "env(safe-area-inset-bottom)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
          {/* HEADER FIXED */}
          <div
            className="sticky top-0 z-20 bg-main-background px-7 py-6 border-b border-text-secondary/20 flex items-center justify-between"
          >
            <h2 className="text-lg heading-font font-light text-text-primary">
              Your cart
              <span className="body-font bg-secondary text-white text-xs rounded-full px-2 py-[4px] ml-2">
                {cartItems.length}
              </span>
            </h2>

            <button onClick={() => setCartOpen(false)} className="rounded-xl">
              <X size={22} className="text-text-secondary/70" />
            </button>
          </div>

          {/* SCROLLABLE CONTENT */}
          <div className="px-7 py-5">
            {/* SHIPPING */}
            <div className="pb-5">
              <p className="text-sm mb-3 text-text-primary">
                {shippingRemaining > 0 ? (
                  <>
                    Spend <span className="font-semibold">{formatInr(shippingRemaining)}</span> more and get free
                    shipping!
                  </>
                ) : (
                  <span className="font-semibold text-green-700">You qualify for free shipping.</span>
                )}
              </p>

              <div className="h-[4px] bg-text-secondary/20 rounded-full">
                <div className="h-full bg-green-600 transition-[width] duration-300" style={{ width: `${shippingProgress}%` }} />
              </div>
            </div>

            {/* ITEMS */}
            <div className="space-y-7 pt-6">
              {cartItems.map((item: any) => {
                const atMaxQty =
                  item.maxQuantity != null && item.maxQuantity > 0 && item.quantity >= item.maxQuantity;
                return (
                <div key={item.id} className="flex gap-4">
                  <div
                    className="relative w-[82px] h-[82px] bg-[#f7f7f7] cursor-pointer"
                    role="button"
                    tabIndex={0}
                    onClick={() => goToCartItemDetail(item)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") goToCartItemDetail(item);
                    }}
                  >
                    <Image src={item.image} alt={item.name} fill className="object-cover rounded-xl" />
                  </div>

                  <div className="flex-1">
                    <button
                      type="button"
                      onClick={() => goToCartItemDetail(item)}
                      className="w-full text-left"
                    >
                      <h4 className="text-xs tracking-[2px]   leading-5 text-text-primary">
                        {item.name}
                      </h4>
                    </button>

                    {/* <p className="mt-2 text-sm">${item.price}</p> */}

                    <div className="flex items-center gap-3 mt-3">
                      <div className="border border-text-secondary/20 rounded-xs h-[38px] w-[92px] flex items-center justify-between px-3">
                        <button
                          className="cursor-pointer rounded-xl"
                          onClick={() => updateQuantity(String(item.id), item.quantity - 1)}
                        >
                          <Minus size={14} />
                        </button>

                        <span>{item.quantity}</span>

                        <button
                          type="button"
                          className="cursor-pointer rounded-xl disabled:opacity-40 disabled:cursor-not-allowed"
                          disabled={atMaxQty}
                          onClick={() => {
                            if (atMaxQty) return;
                            updateQuantity(String(item.id), item.quantity + 1);
                          }}
                        >
                          <Plus size={14} />
                        </button>
                      </div>

                      <button
                        onClick={() => removeFromCart(String(item.id))}
                        className="rounded-xl text-xs underline text-text-secondary cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>

                  <div className="text-sm font-medium text-text-primary">
                    {formatInr(
                      item.price != null && item.price > 0
                        ? item.price * item.quantity : 0,
                    )}
                  </div>
                </div>
              );
              })}
            </div>
          </div>

          {/* COMPLETE WITH */}
          <div className="border-t border-text-secondary/20 mt-8 pt-7 pb-10 px-7">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-light heading-font">Complete with</h3>

              <div className="flex gap-2">
                <button
                  onClick={() => setSlide((p) => (p === 0 ? recommendations.length - 1 : p - 1))}
                  className="w-9 h-9 rounded-full bg-secondary/10 flex items-center justify-center text-text-primary cursor-pointer"
                >
                  <ChevronLeft size={18} />
                </button>

                <button
                  onClick={() => setSlide((p) => (p === recommendations.length - 1 ? 0 : p + 1))}
                  className="w-9 h-9 rounded-full bg-secondary/10 flex items-center justify-center text-text-primary cursor-pointer"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="relative w-[90px] h-[90px] bg-[#f8f8f8]">
                <Image src={recommendations[slide].image} alt="" fill className="object-cover rounded-xl" />
              </div>

              <div className="flex-1 flex flex-col justify-between min-h-[90px]">
                <div>
                  <p className="text-xs tracking-[2px] leading-5">
                    {recommendations[slide].name}
                  </p>

                  <div className="mt-2">
                    <span className="text-red-500 mr-2">{formatInr(recommendations[slide].price)}</span>

                    {recommendations[slide].oldPrice > 0 ? (
                      <span className="line-through text-text-secondary">{formatInr(recommendations[slide].oldPrice)}</span>
                    ) : null}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const row = recommendations[slide];
                    if (!row?.detailSlug) return;
                    goToShopProductDetail(row.detailSlug);
                  }}
                  className="blob-btn rounded-xl px-5 h-9 text-xs tracking-[3px] w-fit"
                >
                  View Product
                </button>
              </div>
            </div>
          </div>

          {/* FOOTER FIXED */}
          <div className="sticky bottom-0 z-20 bg-background px-7 py-5">
            <GiftWrapSelect
              className="mb-5"
              label="Type of gifting"
              value={giftWrapType}
              onChange={(type) => {
                void setGiftWrapType(type);
              }}
              selectClassName="w-full border border-text-secondary/20 bg-white h-10 px-3 text-sm text-text-primary cursor-pointer accent-secondary"
            />

            <div className="grid grid-cols-3 mb-6 text-sm">
              <button
                onClick={() => setSheet("note")}
                className="rounded-xl flex items-center justify-center gap-2 border-r border-text-secondary/20 py-3"
              >
                <FileText size={15} />
                Order Note
              </button>

              <button
                onClick={() => setSheet("shipping")}
                className="rounded-xl flex items-center justify-center gap-2 border-r border-text-secondary/20 py-3"
              >
                <Package size={15} />
                Shipping
              </button>

              <button
                onClick={() => setSheet("discount")}
                className="rounded-xl flex items-center justify-center gap-2 py-3"
              >
                <Tag size={15} />
                Discount
              </button>
            </div>

            <PriceBreakdown
              subtotal={displaySubtotal}
              taxAmount={basketTax}
              discountAmount={discountAmount}
              appliedCouponCode={appliedCouponCode}
              giftWrap={giftWrap}
              giftWrapType={giftWrapType}
              giftWrapName={giftWrapName}
              giftWrapCharge={giftWrapCharge}
              total={payableTotal}
              shippingText="Free"
            />

            <div className="grid grid-cols-[110px_1fr] gap-4 items-center">
              <Link
                href="/cart"
                onClick={() => setCartOpen(false)}
                className="h-8 border-b border-secondary text-secondary flex items-center justify-center text-xs tracking-[2px]   cursor-pointer "
              >
                View Cart
              </Link>

              <button
                type="button"
                disabled={cartItems.length === 0}
                className="btn-hover rounded-xl relative overflow-hidden py-2.5 bg-secondary text-white tracking-[3px] text-sm cursor-pointer flex justify-center items-center disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={() => {
                  if (cartItems.length === 0) return;
                  setCartOpen(false);
                  if (!isAuthenticated) {
                    redirectToLogin(router);
                    return;
                  }
                  router.push("/checkout");
                }}
              >
                <span className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 bg-gradient-to-r from-transparent via-white/30 to-transparent skew-x-12" />
                Check Out
              </button>
            </div>
          </div>
        </div>

        {/* BOTTOM SHEET (over drawer) */}
        {sheet && (
          <div className="absolute inset-0 z-[60]">
            {/* inside-drawer backdrop */}
            <div className="absolute inset-0 bg-black/40 cursor-pointer" onClick={() => setSheet(null)} />

            <div className="bottomSheet absolute bottom-0 left-0 w-full bg-main-background rounded-t-[28px] p-6 max-h-[75vh] overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="w-14 h-1 bg-gray-300 rounded-full mx-auto mb-6" />

              {sheet === "note" && (
                <>
                  <h3 className="text-xl mb-4">Order Note</h3>
                  <textarea
                    rows={5}
                    value={orderNote}
                    onChange={(e) => setOrderNote(e.target.value)}
                    className="rounded-xl w-full border border-secondary/40 p-4 outline-none"
                    placeholder="Write a note for your order…"
                  />
                </>
              )}

              {sheet === "shipping" && (
                <>
                  <h3 className="text-xl mb-4">Shipping Info</h3>
                  <p>
                    Free shipping above {formatInr(FREE_SHIPPING_THRESHOLD)}. Delivery in 3–7 days.
                  </p>
                </>
              )}

              {sheet === "discount" && (
                <>
                  <h3 className="text-xl mb-4">Coupon Code</h3>

                  {appliedCouponCode ? (
                    <div className="flex items-center justify-between gap-3 rounded-md border border-green-500/30 bg-green-50 px-4 py-3">
                      <div>
                        <p className="text-sm font-medium text-green-800">
                          Coupon <span className="font-semibold">{appliedCouponCode}</span> applied
                        </p>
                        {discountAmount > 0 ? (
                          <p className="text-xs text-green-700 mt-0.5">
                            You saved {formatInr(discountAmount)}
                          </p>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        onClick={handleRemoveCoupon}
                        disabled={removeCouponLoading}
                        className="text-xs px-3 py-1 rounded-xl border border-secondary/20 hover:border-red-500 disabled:opacity-50"
                      >
                        {removeCouponLoading ? "..." : "Remove"}
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex gap-3">
                        <input
                          className="rounded-xl flex-1 border border-secondary/40 h-12 px-4 disabled:bg-gray-50 focus:outline-none focus:ring-1 focus:ring-secondary"
                          placeholder="Enter code"
                          value={discountCode}
                          onChange={(e) => {
                            setDiscountCode(e.target.value);
                            if (couponMessage) setCouponMessage(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              if (!applyCouponLoading) handleApplyCoupon();
                            }
                          }}
                          disabled={applyCouponLoading}
                        />
                        <button
                          type="button"
                          className="rounded-xl px-6 bg-secondary text-white btn-hover disabled:opacity-50 disabled:cursor-not-allowed"
                          onClick={handleApplyCoupon}
                          disabled={applyCouponLoading || !discountCode.trim()}
                        >
                          {applyCouponLoading ? "..." : "Apply"}
                        </button>
                      </div>
                      {couponMessage ? (
                        <p
                          className={`text-xs mt-3 ${
                            couponMessage.type === "success" ? "text-green-700" : "text-red-600"
                          }`}
                        >
                          {couponMessage.text}
                        </p>
                      ) : null}
                    </>
                  )}
                </>
              )}

              <button onClick={() => setSheet(null)} className="blob-btn rounded-xl mt-6 w-full h-12 border ">
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
    </>
  );
}
