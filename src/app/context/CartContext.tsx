"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, ReactNode } from "react";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import {
  clearCartState,
  removeCartLine,
  removeCartVariants,
  setCartItems,
  setCartLines,
  type CartBasketLine,
  type CartDisplayItem,
} from "@/features/cart/cartSlice";
import {
  basketLineKey,
  cartLineDisplayName,
  clampPurchaseQty,
  findVariantProductForCartLine,
  QTY_SYNC_DEBOUNCE_MS,
} from "@/features/cart/cartUtils";
import {
  useAddCustomerCartMutation,
  useGetCartProductsQuery,
  useGetCustomerCartQuery,
  useUpdateCustomerCartMutation,
} from "@/features/cart/cartApi";
import { basketProductsToCartLines } from "@/features/cart/cartBasketSync";
import {
  useApplyCouponMutation,
  useRemoveCouponMutation,
} from "@/features/coupon/couponApi";
import { toCouponCodeString, toDisplayMessage } from "@/lib/utils";
import {
  isVirtualCheckoutMode,
  resolveCheckoutLinesForSync,
  linesFromLocalProductRows,
  type CheckoutBasketLine,
} from "@/lib/syncCheckoutBasket";

import { GIFT_WRAP_FEE, resolveGiftWrapFromBasket } from "@/lib/giftWrapOptions";
import { redirectToLogin } from "@/lib/loginRedirect";
import { resolveMediaUrl } from "@/features/products/productMapper";

export { GIFT_WRAP_FEE };

type CartItem = CartDisplayItem;

type AddToCartOptions = {
  mode?: "increment" | "set";
  maxQuantity?: number;
  /** When false, do not open the cart drawer after adding (e.g. Buy Now). */
  openDrawer?: boolean;
};

type CartContextType = {
  cartOpen: boolean;
  setCartOpen: (value: boolean) => void;

  cartItems: CartItem[];

  addToCart: (
    product: Omit<CartItem, "quantity"> & { maxQuantity?: number },
    qty?: number,
    options?: AddToCartOptions,
  ) => Promise<void>;
  removeFromCart: (id: string) => Promise<void>;
  updateQuantity: (id: string, qty: number) => void;
  clearCart: () => void;
  /** Optimistically remove specific variants from the local cart (e.g. after a successful order). */
  removeVariantsLocal: (variantIds: string[]) => void;
  /** Force a fresh fetch of the basket from the server. */
  refreshCart: () => void;
  /** Currently applied coupon (if any). null when no coupon is active. */
  appliedCouponCode: string | null;
  /** Discount amount in INR currently provided by the applied coupon. */
  couponDiscount: number;
  /** Apply a coupon to the user's basket. Returns success/message for UI feedback. */
  applyCoupon: (code: string) => Promise<{ success: boolean; message?: string }>;
  /** Remove the currently applied coupon. */
  removeCoupon: () => Promise<{ success: boolean; message?: string }>;
  applyCouponLoading: boolean;
  removeCouponLoading: boolean;

  /** Whether a gift-wrap option is selected on the current basket. */
  giftWrap: boolean;
  /** Selected gift-wrap tier id (classic, premium, luxury, festive), or null. */
  giftWrapType: string | null;
  /** Display name of the selected gift-wrap option. */
  giftWrapName: string;
  /** Persist gift-wrap selection to the basket. Pass null to clear. */
  setGiftWrapType: (type: string | null) => Promise<void>;
  /** Charge for the selected gift-wrap option (0 when none). */
  giftWrapCharge: number;

  /** Free-form delivery note attached to the basket. */
  orderNote: string;
  /** Update the order note (debounced backend persist). */
  setOrderNote: (value: string) => void;

  subtotal: number;
  /** Tax total from server basket (Rs). */
  basketTax: number;
  /** Items subtotal excluding tax (from basket when synced). */
  subtotalExclTax: number;
  /** Checkout total incl. tax before coupon (from basket.finalPrice). */
  basketTotalInclTax: number;
  totalItems: number;
};

const CartContext = createContext<CartContextType | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [cartOpen, setCartOpenState] = useState(false);
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const customerId = useAppSelector((s) => s.auth.user?.id) ?? "";
  const localProducts = useAppSelector((s) => s.cart.lines);

  const setCartOpen = (value: boolean) => {
    // If user is already on /cart, don't open the drawer (avoid double-cart UI).
    if (
      value === true &&
      typeof window !== "undefined" &&
      (window.location.pathname === "/cart" || window.location.pathname.startsWith("/cart/"))
    ) {
      return;
    }
    setCartOpenState(value);
  };

  const { data: basket, refetch: refetchBasket } = useGetCustomerCartQuery(customerId, {
    skip: !isAuthenticated || !customerId,
  });

  type BasketProductRow = CartBasketLine;

  useEffect(() => {
    dispatch(setCartLines(((basket?.products ?? []) as BasketProductRow[]) ?? []));
  }, [basket?.products, dispatch]);

  const variantIds = useMemo(
    () => (localProducts ?? []).map((p: any) => String(p.selectedVariant)).filter(Boolean),
    [localProducts],
  );

  const cartProductLines = useMemo(
    () =>
      (localProducts ?? []).map((p: any) => ({
        selectedVariant: p.selectedVariant ? String(p.selectedVariant) : "",
        inventoryBindingKey:
          typeof p.inventoryBindingKey === "string" && p.inventoryBindingKey.trim()
            ? p.inventoryBindingKey.trim()
            : undefined,
        product_id: p.product_id ? String(p.product_id) : undefined,
      })),
    [localProducts],
  );

  const { data: variantProducts } = useGetCartProductsQuery(
    { variantIds, lines: cartProductLines },
    { skip: !isAuthenticated || variantIds.length === 0 },
  );

  const [addCustomerCart] = useAddCustomerCartMutation();
  const [updateCustomerCart] = useUpdateCustomerCartMutation();
  const [applyCouponMutation, { isLoading: applyCouponLoading }] = useApplyCouponMutation();
  const [removeCouponMutation, { isLoading: removeCouponLoading }] = useRemoveCouponMutation();

  const appliedCouponCode = useMemo(
    () => toCouponCodeString((basket as { couponCode?: unknown } | null)?.couponCode),
    [basket],
  );
  const couponDiscount = useMemo(() => {
    const d = Number((basket as any)?.couponDiscount ?? 0);
    return Number.isFinite(d) ? d : 0;
  }, [basket]);

  const giftWrapResolved = useMemo(
    () => resolveGiftWrapFromBasket(basket as Parameters<typeof resolveGiftWrapFromBasket>[0]),
    [basket],
  );
  const giftWrap = giftWrapResolved.enabled;
  const giftWrapType = giftWrapResolved.enabled ? giftWrapResolved.type : null;
  const giftWrapName = giftWrapResolved.name;
  const giftWrapCharge = giftWrapResolved.charge;

  const setGiftWrapType = async (type: string | null) => {
    if (!isAuthenticated) return;
    const trimmed = type ? String(type).trim() : "";
    try {
      const res = await updateCustomerCart({
        giftWrapType: trimmed,
        giftWrap: Boolean(trimmed),
      }).unwrap();
      if (!res?.success) await refetchBasket();
    } catch {
      await refetchBasket();
    }
  };

  const [orderNote, setOrderNoteLocal] = useState<string>("");
  const lastSyncedNoteRef = useRef<string>("");
  const noteSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const qtySyncTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const maxQtyByLineRef = useRef<Map<string, number>>(new Map());
  const localProductsRef = useRef<BasketProductRow[]>([]);

  useEffect(() => {
    localProductsRef.current = (localProducts ?? []) as BasketProductRow[];
  }, [localProducts]);

  useEffect(() => {
    const serverNote =
      typeof (basket as any)?.note === "string" ? String((basket as any).note) : "";
    setOrderNoteLocal(serverNote);
    lastSyncedNoteRef.current = serverNote;
  }, [(basket as any)?.note]);

  const setOrderNote = (value: string) => {
    const next = typeof value === "string" ? value : "";
    setOrderNoteLocal(next);
    if (!isAuthenticated) return;
    if (noteSyncTimerRef.current) clearTimeout(noteSyncTimerRef.current);
    noteSyncTimerRef.current = setTimeout(async () => {
      if (lastSyncedNoteRef.current === next) return;
      try {
        await updateCustomerCart({ note: next }).unwrap();
        lastSyncedNoteRef.current = next;
      } catch {
        /* noop */
      }
    }, 600);
  };

  useEffect(
    () => () => {
      if (noteSyncTimerRef.current) clearTimeout(noteSyncTimerRef.current);
      for (const timer of qtySyncTimersRef.current.values()) clearTimeout(timer);
      qtySyncTimersRef.current.clear();
    },
    [],
  );

  const removeCoupon = async () => {
    if (!isAuthenticated) return { success: false, message: "Please login first" };
    try {
      const res = await removeCouponMutation().unwrap();
      await refetchBasket();
      return {
        success: Boolean(res?.success),
        message: toDisplayMessage(res?.message, res?.success ? "Coupon removed" : "Could not remove coupon"),
      };
    } catch (err: any) {
      const msg = toDisplayMessage(
        err?.data?.message ?? err?.data,
        "Could not remove coupon. Please try again.",
      );
      return { success: false, message: msg };
    }
  };

  const toBasketPayload = useMemo(
    () =>
      (
        rows: Array<{
          product_id: unknown;
          selectedVariant: unknown;
          qty?: unknown;
          seo?: unknown;
          inventoryBindingKey?: unknown;
        }>,
      ) =>
        rows
          .map((r) => {
            const product_id = r.product_id ? String(r.product_id) : "";
            const selectedVariant = r.selectedVariant ? String(r.selectedVariant) : "";
            const qty = Number(r.qty ?? 1);
            const seo = typeof r.seo === "string" ? r.seo : undefined;
            const inventoryBindingKey =
              typeof r.inventoryBindingKey === "string" && r.inventoryBindingKey.trim()
                ? r.inventoryBindingKey.trim()
                : undefined;
            if (!product_id || !selectedVariant) return null;
            return { product_id, selectedVariant, qty, seo, ...(inventoryBindingKey ? { inventoryBindingKey } : {}) };
          })
          .filter(Boolean) as Array<{
            product_id: string;
            selectedVariant: string;
            qty: number;
            seo?: string;
            inventoryBindingKey?: string;
          }>,
    [],
  );

  const cartItems: CartItem[] = useMemo(() => {
    const rows = (localProducts ?? []) as Array<{
      product_id?: string;
      selectedVariant?: string;
      inventoryBindingKey?: string;
      qty?: number;
      seo?: string;
    }>;
    const basketLines = (basket as { products?: Array<Record<string, unknown>> } | null)?.products ?? [];

    return rows
      .map((r) => {
        const vid = r.selectedVariant ? String(r.selectedVariant) : "";
        const binding =
          typeof r.inventoryBindingKey === "string" ? r.inventoryBindingKey.trim() : "";
        const lineKey = basketLineKey(vid, binding || undefined);
        const qty = Number(r.qty ?? 0);
        if (!vid || qty < 1) return null;

        const basketRow = basketLines.find((bp) => {
          const bvid = bp?.selectedVariant != null ? String(bp.selectedVariant) : "";
          const bb =
            typeof bp?.inventoryBindingKey === "string" ? bp.inventoryBindingKey.trim() : "";
          return basketLineKey(bvid, bb || undefined) === lineKey;
        });

        const variantRow = findVariantProductForCartLine(
          variantProducts,
          vid,
          binding || undefined,
        );

        const lineQty = Math.max(1, qty);
        let unitPriceExclTax = NaN;
        let lineTotalInclTax = 0;
        if (basketRow) {
          const offer = Number((basketRow as { offerPrice?: unknown }).offerPrice);
          const listed = Number((basketRow as { price?: unknown }).price);
          unitPriceExclTax =
            Number.isFinite(offer) && offer > 0
              ? offer
              : Number.isFinite(listed) && listed > 0
                ? listed
                : NaN;
          lineTotalInclTax = Number((basketRow as { total?: unknown }).total) || 0;
        }

        const priceFromVariant = variantRow
          ? Number(
              variantRow.priceExclTax != null && variantRow.priceExclTax > 0
                ? variantRow.priceExclTax
                : variantRow.offerPrice != null && variantRow.offerPrice < variantRow.price
                  ? variantRow.offerPrice
                  : variantRow.price,
            )
          : 0;

        const stockQty = Number(variantRow?.stockQuantity ?? 0);
        const maxQuantity =
          Number.isFinite(stockQty) && stockQty > 0
            ? Math.min(99, Math.floor(stockQty))
            : undefined;

        const baseName =
          (typeof basketRow?.title === "string" && basketRow.title.trim()) ||
          variantRow?.name ||
          "Product";
        const finishLabel =
          (typeof basketRow?.finishLabel === "string" && basketRow.finishLabel.trim()) ||
          variantRow?.finishLabel?.trim() ||
          "";

        const basketImgRaw =
          typeof basketRow?.img === "string" && basketRow.img.trim()
            ? basketRow.img.trim()
            : "";
        const lineImage = basketImgRaw
          ? resolveMediaUrl(basketImgRaw) || basketImgRaw
          : variantRow?.image || "/images/placeholder.webp";

        return {
          id: lineKey,
          product_id: r.product_id ?? variantRow?.product_id,
          selectedVariant: vid,
          inventoryBindingKey: binding || undefined,
          seo: r.seo ?? variantRow?.seo,
          name: cartLineDisplayName(baseName, finishLabel),
          price: Number.isFinite(unitPriceExclTax) ? unitPriceExclTax : priceFromVariant,
          lineTotal:
            lineTotalInclTax > 0
              ? Math.round(lineTotalInclTax)
              : Number.isFinite(unitPriceExclTax)
                ? Math.round(unitPriceExclTax * lineQty)
                : undefined,
          quantity: clampPurchaseQty(qty, maxQuantity),
          maxQuantity,
          image: lineImage,
        } satisfies CartItem;
      })
      .filter(Boolean) as CartItem[];
  }, [localProducts, variantProducts, basket]);

  useLayoutEffect(() => {
    dispatch(setCartItems(cartItems));
  }, [cartItems, dispatch]);

  useEffect(() => {
    const next = new Map<string, number>();
    for (const item of cartItems) {
      if (item.maxQuantity != null && item.maxQuantity > 0) {
        next.set(item.id, item.maxQuantity);
      }
    }
    maxQtyByLineRef.current = next;
  }, [cartItems]);

  const ensureBasketSyncedForCoupon = async (): Promise<{
    ok: boolean;
    message?: string;
    lines?: CheckoutBasketLine[];
  }> => {
    const isVirtualCheckout = isVirtualCheckoutMode();
    let lines = resolveCheckoutLinesForSync({
      isVirtualCheckout,
      cartItems,
      localProductRows: localProducts ?? [],
    });

    if (!lines.length && !isVirtualCheckout) {
      const serverCount = Array.isArray((basket as { products?: unknown[] } | null)?.products)
        ? (basket as { products: unknown[] }).products.length
        : 0;
      if (serverCount === 0) {
        try {
          const fallback = linesFromLocalProductRows(localProducts ?? []);
          if (fallback.length) {
            const syncRes = await updateCustomerCart({ products: fallback, couponCode: null }).unwrap();
            if (
              syncRes &&
              typeof syncRes === "object" &&
              "success" in syncRes &&
              syncRes.success === false
            ) {
              return {
                ok: false,
                message: toDisplayMessage(
                  (syncRes as { message?: unknown }).message,
                  "Could not sync your cart. Please try again.",
                ),
              };
            }
            lines = fallback;
          }
        } catch (err: unknown) {
          return {
            ok: false,
            message: toDisplayMessage(
              (err as { data?: { message?: unknown } })?.data?.message,
              "Could not sync your cart. Please try again.",
            ),
          };
        }
      }
    }

    if (!lines.length) {
      return {
        ok: false,
        message: isVirtualCheckout
          ? "Checkout items not found. Please try again."
          : "Your cart is empty. Add items before applying a coupon.",
      };
    }

    return { ok: true, lines };
  };

  const applyCoupon = async (code: string) => {
    const trimmed = String(code || "").trim();
    if (!trimmed) {
      return { success: false, message: "Please enter a coupon code" };
    }
    if (!isAuthenticated) {
      return { success: false, message: "Please login to apply a coupon" };
    }

    const synced = await ensureBasketSyncedForCoupon();
    if (!synced.ok) {
      return { success: false, message: synced.message };
    }

    const isVirtualCheckout = isVirtualCheckoutMode();

    try {
      const res = await applyCouponMutation({
        couponCode: trimmed,
        products: synced.lines,
        buyNow: isVirtualCheckout,
      }).unwrap();
      if (res?.success) {
        await refetchBasket();
      }
      return {
        success: Boolean(res?.success),
        message: toDisplayMessage(
          res?.message,
          res?.success ? "Coupon applied" : "Could not apply coupon",
        ),
      };
    } catch (err: unknown) {
      const msg = toDisplayMessage(
        (err as { data?: { message?: unknown } })?.data?.message ??
          (err as { data?: unknown })?.data,
        "Could not apply coupon. Please try again.",
      );
      return { success: false, message: msg };
    }
  };

  const resolveLineMaxQty = (lineId: string, overrideMax?: number) => {
    if (overrideMax != null && overrideMax > 0) return Math.min(99, Math.floor(overrideMax));
    const fromItem = maxQtyByLineRef.current.get(lineId);
    if (fromItem != null && fromItem > 0) return fromItem;
    return undefined;
  };

  const persistCartRows = async (rows: BasketProductRow[], silent = true) => {
    try {
      const res = await updateCustomerCart({
        products: toBasketPayload(rows as never),
        silent,
      }).unwrap();
      if (res && typeof res === "object" && "success" in res && res.success === false) {
        await refetchBasket();
        return false;
      }
      return true;
    } catch {
      await refetchBasket();
      return false;
    }
  };

  const flushQuantitySync = async (lineId: string, qty: number) => {
    const max = resolveLineMaxQty(lineId);
    const clamped = clampPurchaseQty(qty, max);
    const rows = (localProductsRef.current ?? []).map((p) => {
      const key = basketLineKey(String(p.selectedVariant), p.inventoryBindingKey);
      return key === lineId ? { ...p, qty: clamped } : p;
    });
    dispatch(setCartLines(rows));
    await persistCartRows(rows);
  };

  const scheduleQuantitySync = (lineId: string, qty: number) => {
    const existing = qtySyncTimersRef.current.get(lineId);
    if (existing) clearTimeout(existing);
    qtySyncTimersRef.current.set(
      lineId,
      setTimeout(() => {
        qtySyncTimersRef.current.delete(lineId);
        void flushQuantitySync(lineId, qty);
      }, QTY_SYNC_DEBOUNCE_MS),
    );
  };

  /* ADD */
  const addToCart = async (
    product: Omit<CartItem, "quantity"> & { maxQuantity?: number },
    qty: number = 1,
    options?: AddToCartOptions,
  ) => {
    if (!isAuthenticated) {
      redirectToLogin(router);
      return;
    }
    const productId = product.product_id ? String(product.product_id) : "";
    const variantId = product.selectedVariant ? String(product.selectedVariant) : product.id.split("::")[0];
    const bindingKey = product.inventoryBindingKey?.trim() || "";
    const lineId = product.id || basketLineKey(variantId, bindingKey || undefined);
    if (!productId || !variantId) return;

    const mode = options?.mode ?? "increment";
    const maxQty = resolveLineMaxQty(lineId, options?.maxQuantity ?? product.maxQuantity);
    const prev = (localProductsRef.current ?? []) as BasketProductRow[];
    const idx = prev.findIndex(
      (p) =>
        basketLineKey(String(p.selectedVariant), p.inventoryBindingKey) ===
        basketLineKey(variantId, bindingKey || undefined),
    );

    let nextRows: BasketProductRow[];
    if (idx === -1) {
      const targetQty = clampPurchaseQty(qty, maxQty);
      nextRows = [
        ...prev,
        {
          product_id: productId,
          selectedVariant: variantId,
          qty: targetQty,
          seo: product.seo,
          ...(bindingKey ? { inventoryBindingKey: bindingKey } : {}),
        },
      ];
    } else {
      const currentQty = Number(prev[idx]?.qty ?? 0);
      const targetQty =
        mode === "set"
          ? clampPurchaseQty(qty, maxQty)
          : clampPurchaseQty(currentQty + qty, maxQty);
      if (targetQty === currentQty) return;
      nextRows = [...prev];
      nextRows[idx] = {
        ...nextRows[idx],
        qty: targetQty,
        ...(bindingKey ? { inventoryBindingKey: bindingKey } : {}),
      };
    }

    dispatch(setCartLines(nextRows));

    if (options?.openDrawer !== false) {
      setCartOpen(true);
    }

    try {
      if (idx === -1) {
        const row = nextRows[nextRows.length - 1];
        const res = await addCustomerCart({
          products: [
            {
              product_id: row.product_id,
              selectedVariant: row.selectedVariant,
              qty: row.qty,
              seo: row.seo,
              ...(row.inventoryBindingKey ? { inventoryBindingKey: row.inventoryBindingKey } : {}),
            },
          ],
        }).unwrap();
        if (res && typeof res === "object" && "success" in res && res.success === false) {
          await refetchBasket();
          return;
        }
        const syncedLines = basketProductsToCartLines(
          (res as { data?: { products?: BasketProductRow[] } })?.data?.products,
        );
        if (syncedLines.length) {
          dispatch(setCartLines(syncedLines));
        }
      } else {
        const ok = await persistCartRows(nextRows);
        if (!ok) return;
      }
    } catch {
      await refetchBasket();
    }
  };

  /* REMOVE */
  const removeFromCart = async (id: string) => {
    if (!isAuthenticated) return;
    const existing = qtySyncTimersRef.current.get(id);
    if (existing) {
      clearTimeout(existing);
      qtySyncTimersRef.current.delete(id);
    }
    const rows = (localProducts ?? []).filter(
      (p) => basketLineKey(String(p.selectedVariant), p.inventoryBindingKey) !== String(id),
    );
    dispatch(removeCartLine(id));
    try {
      await updateCustomerCart({ products: toBasketPayload(rows as never) }).unwrap();
    } catch {
      await refetchBasket();
    }
  };

  /* UPDATE QTY */
  const updateQuantity = (id: string, qty: number) => {
    if (!isAuthenticated) return;
    if (qty < 1) {
      void removeFromCart(id);
      return;
    }
    const max = resolveLineMaxQty(id);
    const clamped = clampPurchaseQty(qty, max);
    const rows = (localProductsRef.current ?? []).map((p) =>
      basketLineKey(String(p.selectedVariant), p.inventoryBindingKey) === String(id)
        ? { ...p, qty: clamped }
        : p,
    );
    dispatch(setCartLines(rows));
    scheduleQuantitySync(id, clamped);
  };

  /* CLEAR */
  const clearCart = () => {
    if (!isAuthenticated) return;
    dispatch(clearCartState());
    void updateCustomerCart({ products: [] }).catch(() => refetchBasket());
  };

  const removeVariantsLocal = (variantIds: string[]) => {
    if (!variantIds || variantIds.length === 0) return;
    dispatch(removeCartVariants(variantIds));
  };

  /* FORCE REFRESH from server. */
  const refreshCart = useCallback(() => {
    if (!isAuthenticated) return;
    void refetchBasket();
  }, [isAuthenticated, refetchBasket]);

  /* TOTALS — prefer server basket (same fields as checkout OrderSummary). */
  const subtotal = useMemo(() => {
    const fromBasket = Number((basket as { priceWithoutGst?: unknown } | null)?.priceWithoutGst ?? 0);
    if (Number.isFinite(fromBasket) && fromBasket > 0) return Math.round(fromBasket);
    return cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
  }, [basket, cartItems]);

  const basketTax = useMemo(() => {
    const g = Number((basket as { gst?: unknown } | null)?.gst ?? 0);
    return Number.isFinite(g) ? Math.round(g) : 0;
  }, [basket]);

  const subtotalExclTax = useMemo(() => {
    const p = Number((basket as { priceWithoutGst?: unknown } | null)?.priceWithoutGst ?? 0);
    if (Number.isFinite(p) && p > 0) return Math.round(p);
    return Math.max(0, subtotal - basketTax);
  }, [basket, subtotal, basketTax]);

  const basketTotalInclTax = useMemo(() => {
    const f = Number((basket as { finalPrice?: unknown } | null)?.finalPrice ?? 0);
    return Number.isFinite(f) && f > 0 ? Math.round(f) : subtotal;
  }, [basket, subtotal]);

  const totalItems = useMemo(() => {
    return cartItems.reduce((acc, item) => acc + item.quantity, 0);
  }, [cartItems]);

  return (
    <CartContext.Provider
      value={{
        cartOpen,
        setCartOpen,
        cartItems,

        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        removeVariantsLocal,
        refreshCart,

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

        subtotal,
        basketTax,
        subtotalExclTax,
        basketTotalInclTax,
        totalItems,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }

  return context;
};
