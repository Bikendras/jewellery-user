"use client";

import { useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAppSelector } from "@/hooks/useAppSelector";
import { readBuyNowCheckoutLines } from "@/lib/syncCheckoutBasket";

export default function CartBuyNowRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const buyNowFlow = searchParams.get("buy_now") === "1";
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const startedRef = useRef(false);

  useEffect(() => {
    if (!buyNowFlow) return;
    if (!isAuthenticated) return;
    if (startedRef.current) return;

    const lines = readBuyNowCheckoutLines();
    if (!lines?.length) return;

    startedRef.current = true;
    router.replace("/checkout?mode=buy_now");
  }, [buyNowFlow, isAuthenticated, router]);

  return null;
}
