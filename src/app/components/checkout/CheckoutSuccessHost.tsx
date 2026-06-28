"use client";

import { useCallback, useEffect, useState } from "react";
import SuccessModal from "@/app/components/checkout/SuccessModal";
import {
  CHECKOUT_RESET_EVENT,
  CHECKOUT_SUCCESS_EVENT,
  clearCheckoutSuccessPending,
  isCheckoutSuccessPending,
  loadCheckoutSuccessMeta,
  type CheckoutSuccessMeta,
} from "@/lib/checkoutSuccessSession";

/** Renders thank-you modal at page level so it survives cart-empty guard re-renders. */
export default function CheckoutSuccessHost() {
  const [open, setOpen] = useState(false);
  const [orderMeta, setOrderMeta] = useState<CheckoutSuccessMeta | null>(null);

  const syncFromSession = useCallback(() => {
    const pending = isCheckoutSuccessPending();
    setOpen(pending);
    setOrderMeta(pending ? loadCheckoutSuccessMeta() : null);
  }, []);

  useEffect(() => {
    syncFromSession();
    window.addEventListener(CHECKOUT_SUCCESS_EVENT, syncFromSession);
    return () => window.removeEventListener(CHECKOUT_SUCCESS_EVENT, syncFromSession);
  }, [syncFromSession]);

  const handleClose = () => {
    clearCheckoutSuccessPending();
    setOpen(false);
    setOrderMeta(null);
    window.dispatchEvent(new Event(CHECKOUT_RESET_EVENT));
  };

  return <SuccessModal open={open} onClose={handleClose} orderMeta={orderMeta} />;
}
