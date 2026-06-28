"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCart } from "@/app/context/CartContext";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useGetCustomerCartQuery } from "@/features/cart/cartApi";
import {
  CHECKOUT_SUCCESS_EVENT,
  isCheckoutNavigatingToOrders,
  isCheckoutSuccessPending,
} from "@/lib/checkoutSuccessSession";

type Props = {
  children: React.ReactNode;
};

export default function CheckoutRouteGuard({ children }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const mode = (searchParams.get("mode") ?? "").toLowerCase();
  const isVirtualCheckout = mode === "buy_now" || mode === "buy_again";
  const { cartItems } = useCart();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const customerId = useAppSelector((s) => s.auth.user?.id) ?? "";
  const [successPending, setSuccessPending] = useState(false);

  const { isLoading } = useGetCustomerCartQuery(customerId, {
    skip: !isAuthenticated || !customerId,
  });

  const cartLoading = isAuthenticated && isLoading;
  const hasCartItems = (cartItems?.length ?? 0) > 0;

  useEffect(() => {
    setSuccessPending(isCheckoutSuccessPending());
    const sync = () => setSuccessPending(isCheckoutSuccessPending());
    window.addEventListener(CHECKOUT_SUCCESS_EVENT, sync);
    return () => window.removeEventListener(CHECKOUT_SUCCESS_EVENT, sync);
  }, []);

  useEffect(() => {
    if (isVirtualCheckout) return;
    if (cartLoading) return;
    if (hasCartItems) return;
    if (successPending) return;
    if (isCheckoutNavigatingToOrders()) return;
    router.replace("/cart");
  }, [isVirtualCheckout, cartLoading, hasCartItems, successPending, router]);

  // Virtual checkout modes use localStorage session — empty cart is OK.
  if (isVirtualCheckout) return <>{children}</>;

  if (cartLoading) return null;

  if (!hasCartItems && !successPending) return null;

  return <>{children}</>;
};
