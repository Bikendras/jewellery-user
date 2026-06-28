"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import CheckoutSteps from "./CheckoutSteps";
import ShippingStep from "./ShippingStep";
import PaymentStep from "./ PaymentStep";
import Script from "next/script";
import { useSearchParams } from "next/navigation";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useGetAddressesQuery, useGetStatesMasterQuery, type AddressItem } from "@/features/profile/profileApi";
import { useUpdateCustomerCartMutation } from "@/features/cart/cartApi";
import {
  useBuyNowMutation,
  usePlaceOrderMutation,
  useUpdatePaymentResponseMutation,
} from "@/features/payment/paymentApi";
import { useCart } from "@/app/context/CartContext";
import { useGetPublicSettingsQuery } from "@/features/settings/settingsApi";
import {
  CHECKOUT_RESET_EVENT,
  clearCheckoutSuccessPending,
  isCheckoutSuccessPending,
  saveCheckoutSuccess,
} from "@/lib/checkoutSuccessSession";
import {
  clearBuyAgainSession,
  clearBuyNowSession,
  readBuyAgainSession,
} from "@/lib/syncCheckoutBasket";
import {
  isValidCityName,
  isValidCountryName,
  isValidIndiaPin,
} from "@/lib/indiaShippingUtils";

declare global {
  interface Window {
    Razorpay?: any;
  }
}

function pickDefaultAddress(addresses: AddressItem[]): AddressItem | null {
  if (!addresses.length) return null;
  return addresses.find((a) => a.defaultAddress) ?? addresses[0] ?? null;
}

export default function CheckoutWrapper() {
  /* ---------------------------------- */
  /* STEP CONTROL */
  /* ---------------------------------- */
  const [step, setStep] = useState(1);
  const searchParams = useSearchParams();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const authUser = useAppSelector((s) => s.auth.user);
  const authCashOnDelivery = useAppSelector((s) => s.auth.cashOnDelivery);
  const { data: publicSettings } = useGetPublicSettingsQuery();
  const cashOnDeliveryEnabled =
    publicSettings?.cashOnDelivery !== undefined
      ? publicSettings.cashOnDelivery !== false
      : authCashOnDelivery !== false;
  const { data: addresses = [] } = useGetAddressesQuery(undefined, { skip: !isAuthenticated });
  const {
    data: statesMaster = [],
    isLoading: statesLoading,
    isError: statesError,
  } = useGetStatesMasterQuery();
  const defaultAddr = useMemo(() => pickDefaultAddress(addresses), [addresses]);
  const [updateBasket] = useUpdateCustomerCartMutation();
  const [placeOrderApi] = usePlaceOrderMutation();
  const [buyNowApi] = useBuyNowMutation();
  const [updatePaymentResponseApi] = useUpdatePaymentResponseMutation();
  const {
    cartItems,
    removeVariantsLocal,
    refreshCart,
    giftWrap,
    giftWrapType,
    orderNote,
    appliedCouponCode,
  } = useCart();
  const [shippingTouched, setShippingTouched] = useState(false);
  const [shippingAttempted, setShippingAttempted] = useState(false);
  const [shippingScrollToErrorTrigger, setShippingScrollToErrorTrigger] = useState(0);
  const [lastOrderMeta, setLastOrderMeta] = useState<{
    orderId: string;
    paymentType: "gateway" | "cash";
    payableAmount?: number;
    currency?: string;
    orderStatus?: string;
    /** Final outcome from the user's perspective. Drives the Thank-You / Failure UI. */
    paymentOutcome?: "paid" | "failed" | "dismissed";
  } | null>(null);

  const checkoutMode = (searchParams.get("mode") ?? "").toLowerCase();
  const isBuyNow = checkoutMode === "buy_now";
  const isBuyAgain = checkoutMode === "buy_again";
  const isVirtualCheckout = isBuyNow || isBuyAgain;
  const checkoutSectionRef = useRef<HTMLElement>(null);
  const isFirstStepRenderRef = useRef(true);
  const lastPaymentOutcomeRef = useRef<"paid" | "failed" | "dismissed" | null>(null);

  /* ---------------------------------- */
  /* SHIPPING DATA */
  /* ---------------------------------- */
  const [shippingData, setShippingData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    address: "",
    apartment: "",
    city: "",
    state: "",
    stateId: "",
    postal: "",
    country: "India",
  });

  useEffect(() => {
    if (!defaultAddr) return;
    if (shippingTouched) return;
    setShippingData((prev) => ({
      ...prev,
      firstName: defaultAddr.firstName ?? prev.firstName,
      lastName: defaultAddr.lastName ?? prev.lastName,
      email: (defaultAddr as any)?.email ?? prev.email,
      phone: defaultAddr.phoneNumber ?? prev.phone,
      address: defaultAddr.address ?? prev.address,
      city: defaultAddr.city ?? prev.city,
      postal: defaultAddr.pinCode ?? prev.postal,
      country: defaultAddr.country ?? prev.country,
      state:
        typeof defaultAddr.state === "object" && defaultAddr.state
          ? defaultAddr.state.name ?? prev.state
          : (defaultAddr.state as string) ?? prev.state,
      stateId:
        typeof defaultAddr.state === "object" && defaultAddr.state
          ? String(defaultAddr.state._id ?? "")
          : "",
    }));
  }, [defaultAddr, shippingTouched]);

  // Prefill email from authenticated user if available and user hasn't touched shipping
  useEffect(() => {
    const email = authUser?.email;
    if (!email) return;
    if (shippingTouched) return;

    setShippingData((prev) => ({
      ...prev,
      email: prev.email || email,
    }));
  }, [authUser?.email, shippingTouched]);

  /* ---------------------------------- */
  /* PAYMENT METHOD */
  /* ---------------------------------- */
  const [paymentMethod, setPaymentMethod] = useState<
    "gateway" | "cash"
  >("gateway");

  useEffect(() => {
    if (!cashOnDeliveryEnabled && paymentMethod === "cash") {
      setPaymentMethod("gateway");
    }
  }, [cashOnDeliveryEnabled, paymentMethod]);

  /* ---------------------------------- */
  /* PAYMENT DATA */
  /* ---------------------------------- */
  const [paymentData, setPaymentData] = useState({
    billingSameAsShipping: true,
    billingAddress: "",
    billingCity: "",
    billingState: "",
    billingPostal: "",
    billingCountry: "",
  });

  /* ---------------------------------- */
  /* VALIDATIONS */
  /* ---------------------------------- */
  const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  const shippingValid =
    shippingData.firstName.trim() !== "" &&
    shippingData.lastName.trim() !== "" &&
    shippingData.email.trim() !== "" &&
    isValidEmail(shippingData.email) &&
    /^(?:\d{10})$/.test(shippingData.phone) &&
    shippingData.address.trim() !== "" &&
    isValidCityName(shippingData.city) &&
    shippingData.stateId.trim() !== "" &&
    shippingData.state.trim() !== "" &&
    isValidIndiaPin(shippingData.postal) &&
    isValidCountryName(shippingData.country);

  const shippingErrors = useMemo(() => {
    const errors: Record<string, string> = {};
    if (!shippingData.firstName.trim()) errors.firstName = "First name field is required";
    if (!shippingData.lastName.trim()) errors.lastName = "Last name field is required";
    if (!shippingData.email.trim()) errors.email = "Email field is required";
    else if (!isValidEmail(shippingData.email)) errors.email = "Please enter a valid email address";
    if (!shippingData.phone.trim()) errors.phone = "Phone number field is required";
    else if (!/^(?:\d{10})$/.test(shippingData.phone)) errors.phone = "Phone number must be 10 digits";
    if (!shippingData.address.trim()) errors.address = "Street address field is required";
    if (!shippingData.city.trim()) errors.city = "City field is required";
    else if (!isValidCityName(shippingData.city)) errors.city = "City must contain only letters";
    if (!shippingData.stateId.trim()) errors.state = "Please select a state";
    else if (!shippingData.state.trim()) errors.state = "State field is required";
    if (!shippingData.postal.trim()) errors.postal = "PIN code field is required";
    else if (!isValidIndiaPin(shippingData.postal)) errors.postal = "PIN code must be 6 digits";
    if (!shippingData.country.trim()) errors.country = "Country field is required";
    else if (!isValidCountryName(shippingData.country)) errors.country = "Country must contain only letters";
    return errors;
  }, [shippingData]);

  const paymentValid = paymentMethod === "gateway" || paymentMethod === "cash";

  /* ---------------------------------- */
  /* FUNCTIONS */
  /* ---------------------------------- */

  const scrollCheckoutToTop = () => {
    const section = checkoutSectionRef.current;
    const headerOffset = 96;
    if (section) {
      const top = section.getBoundingClientRect().top + window.scrollY - headerOffset;
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
      return;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const nextStep = () => setStep((prev) => prev + 1);

  const prevStep = () => setStep((prev) => prev - 1);

  useEffect(() => {
    if (isFirstStepRenderRef.current) {
      isFirstStepRenderRef.current = false;
      return;
    }
    const frame = requestAnimationFrame(() => {
      requestAnimationFrame(scrollCheckoutToTop);
    });
    return () => cancelAnimationFrame(frame);
  }, [step]);

  async function openRazorpayCheckout(params: {
    orderId: string;
    razorpayOrderId: string;
    amount?: number;
  }): Promise<{ outcome: "paid" | "failed" | "dismissed"; orderNumber?: string }> {
    const key = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    if (!key) throw new Error("Missing NEXT_PUBLIC_RAZORPAY_KEY_ID in frontend env");
    if (!window.Razorpay) throw new Error("Razorpay SDK not loaded");

    return await new Promise<{ outcome: "paid" | "failed" | "dismissed"; orderNumber?: string }>((resolve) => {
      let settled = false;
      const settle = (outcome: "paid" | "failed" | "dismissed", orderNumber?: string) => {
        if (settled) return;
        settled = true;
        resolve({ outcome, orderNumber });
      };

      const options = {
        key,
        order_id: params.razorpayOrderId,
        amount: params.amount ? Math.round(Number(params.amount) * 100) : undefined,
        name: "MIVORAA",
        description: `Order ${params.orderId}`,
        handler: async (response: any) => {
          try {
            const res = await updatePaymentResponseApi({
              orderId: params.orderId,
              type: "success",
              result: {
                razorpay_order_id: response?.razorpay_order_id,
                razorpay_payment_id: response?.razorpay_payment_id,
                razorpay_signature: response?.razorpay_signature,
              },
            }).unwrap();
            const orderNumber =
              res?.result?.orderNumber != null ? String(res.result.orderNumber) : undefined;
            // success: true even when message is "Already processed" (webhook beat the client).
            settle(res?.success === false ? "failed" : "paid", orderNumber);
          } catch {
            settle("failed");
          }
        },
        modal: {
          // User closed the Razorpay window without completing payment.
          ondismiss: () => settle("dismissed"),
        },
      };
      const rz = new window.Razorpay(options);
      // Razorpay reports actual gateway-side failures (e.g. card declined) here.
      try {
        rz.on?.("payment.failed", async (resp: any) => {
          try {
            await updatePaymentResponseApi({
              orderId: params.orderId,
              type: "failed",
              result: resp?.error || resp || {},
            }).unwrap();
          } catch {
            // ignore — outcome is already failed
          }
          settle("failed");
        });
      } catch {
        // older Razorpay SDKs may not expose .on; ignore safely
      }
      rz.open();
    });
  }

  const placeOrder = async () => {
    // Track which variants are about to be purchased so we can clear them
    // from the local cart UI immediately on success (prevents waiting for refresh).
    let purchasedVariantIds: string[] = [];

    // Ensure there are items in basket before placing order.
    // Some backends clear purchased items from basket after the first checkout.
    try {
      if (isBuyAgain) {
        const session = readBuyAgainSession();
        purchasedVariantIds = (session?.lines ?? []).map((line) => String(line.selectedVariant));
      } else if (isBuyNow) {
        const raw = localStorage.getItem("aurora_buy_now");
        const parsed = raw ? JSON.parse(raw) : null;
        const selectedVariant = parsed?.selectedVariant ? String(parsed.selectedVariant) : "";
        if (selectedVariant) {
          purchasedVariantIds = [selectedVariant];
        }
      } else {
        const snapshot = (cartItems ?? [])
          .map((x: any) => ({
            product_id: x.product_id ? String(x.product_id) : "",
            selectedVariant: x.selectedVariant
              ? String(x.selectedVariant)
              : String(x.id).split("::")[0],
            qty: Number(x.quantity ?? 1),
            seo: x.seo,
            ...(x.inventoryBindingKey
              ? { inventoryBindingKey: String(x.inventoryBindingKey) }
              : {}),
          }))
          .filter((x) => x.product_id && x.selectedVariant && x.qty > 0);
        if (snapshot.length) {
          purchasedVariantIds = snapshot.map((x) => String(x.selectedVariant));
          await updateBasket({ products: snapshot }).unwrap();
        }
      }
    } catch {
      // ignore
    }

    // Persist selected payment type in basket (backend uses this for order.paymentType).
    try {
      await updateBasket({ paymentType: paymentMethod }).unwrap();
    } catch {
      // ignore
    }

    // Ensure basket has the selected shipping address snapshot before placing order.
    const resolvedStateId =
      (shippingData.stateId || "").trim() ||
      (() => {
        const name = (shippingData.state || "").trim().toLowerCase();
        const hit = (statesMaster ?? []).find((s) => String(s.name ?? "").trim().toLowerCase() === name);
        return hit?._id ? String(hit._id) : "";
      })();

    try {
      await updateBasket({
        shipToDiffAddress: false,
        shipping_address: {
          firstName: shippingData.firstName,
          lastName: shippingData.lastName,
          phoneNumber: shippingData.phone,
          address: shippingData.address + (shippingData.apartment ? `, ${shippingData.apartment}` : ""),
          city: shippingData.city,
          pinCode: shippingData.postal,
          country: shippingData.country,
          state: resolvedStateId || undefined,
          email: shippingData.email,
        },
        billing_address: {
          firstName: shippingData.firstName,
          lastName: shippingData.lastName,
          phoneNumber: shippingData.phone,
          address: shippingData.address + (shippingData.apartment ? `, ${shippingData.apartment}` : ""),
          city: shippingData.city,
          pinCode: shippingData.postal,
          country: shippingData.country,
          state: resolvedStateId || undefined,
          email: shippingData.email,
        },
        paymentType: paymentMethod,
      }).unwrap();
    } catch {
      // continue; backend may still accept order without address in some envs
    }

    const shippingAddressPayload = {
      firstName: shippingData.firstName,
      lastName: shippingData.lastName,
      phoneNumber: shippingData.phone,
      address:
        shippingData.address +
        (shippingData.apartment ? `, ${shippingData.apartment}` : ""),
      city: shippingData.city,
      pinCode: shippingData.postal,
      country: shippingData.country,
      state: resolvedStateId || undefined,
      email: shippingData.email,
    };

    let data: any = null;
    try {
      if (isBuyAgain) {
        const session = readBuyAgainSession();
        if (!session?.lines?.length) {
          alert("Buy-again items not found. Please try again from order history.");
          return;
        }
        data = await buyNowApi({
          products: session.lines,
          paymentType: paymentMethod,
          shipping_address: shippingAddressPayload,
          billing_address: shippingAddressPayload,
          shipToDiffAddress: false,
          ...(appliedCouponCode ? { couponCode: appliedCouponCode } : {}),
          ...(giftWrap && giftWrapType ? { giftWrap: true, giftWrapType } : {}),
          ...(orderNote.trim() ? { note: orderNote.trim() } : {}),
        }).unwrap();
      } else if (isBuyNow) {
        const raw = localStorage.getItem("aurora_buy_now");
        const parsed = raw ? JSON.parse(raw) : null;
        const selectedVariant = parsed?.selectedVariant ? String(parsed.selectedVariant) : "";
        const qty = Number(parsed?.qty ?? 1);
        const inventoryBindingKey =
          typeof parsed?.inventoryBindingKey === "string" && parsed.inventoryBindingKey.trim()
            ? parsed.inventoryBindingKey.trim()
            : undefined;
        if (!selectedVariant || !Number.isFinite(qty) || qty < 1) {
          alert("Buy-now item not found. Please try again from the product page.");
          return;
        }
        data = await buyNowApi({
          selectedVariant,
          qty,
          ...(inventoryBindingKey ? { inventoryBindingKey } : {}),
          paymentType: paymentMethod,
          shipping_address: shippingAddressPayload,
          billing_address: shippingAddressPayload,
          shipToDiffAddress: false,
          ...(appliedCouponCode ? { couponCode: appliedCouponCode } : {}),
          ...(giftWrap && giftWrapType ? { giftWrap: true, giftWrapType } : {}),
          ...(orderNote.trim() ? { note: orderNote.trim() } : {}),
        }).unwrap();
      } else {
        const checkoutLinesPayload = (cartItems ?? [])
          .map((x) => ({
            product_id: x.product_id ? String(x.product_id) : "",
            selectedVariant: x.selectedVariant
              ? String(x.selectedVariant)
              : String(x.id).split("::")[0],
            qty: Number(x.quantity ?? 1),
            seo: x.seo,
            ...(x.inventoryBindingKey
              ? { inventoryBindingKey: String(x.inventoryBindingKey) }
              : {}),
          }))
          .filter((x) => x.product_id && x.selectedVariant && x.qty > 0);

        const placeOrderBody: {
          paymentType: "gateway" | "cash";
          checkoutLines?: typeof checkoutLinesPayload;
          selectedVariant?: string;
          inventoryBindingKey?: string;
        } = { paymentType: paymentMethod };
        if (checkoutLinesPayload.length) {
          placeOrderBody.checkoutLines = checkoutLinesPayload;
          const first = checkoutLinesPayload[0];
          if (first?.selectedVariant) placeOrderBody.selectedVariant = first.selectedVariant;
          if (first?.inventoryBindingKey) {
            placeOrderBody.inventoryBindingKey = first.inventoryBindingKey;
          }
        }
        data = await placeOrderApi(placeOrderBody).unwrap();
      }
    } catch (e: any) {
      const msg = e?.data?.message ?? e?.message ?? "Place order failed";
      alert(msg);
      return;
    }

    if (!data?.success) {
      alert(data?.message ?? "Place order failed");
      return;
    }

    const order = data?.result;
    const paymentDocId = String(order?._id || order?.id || "");
    const mongoOrderId = String(order?.order || order?.orderId || paymentDocId || "");
    const razorpayOrderId = order?.paymentGatewayOrderDetails?.id;
    const paymentType = (String(order?.paymentType ?? paymentMethod) as "gateway" | "cash") || paymentMethod;
    const paymentAmount = Number(order?.payableAmount ?? order?.paymentAmount ?? 0) || undefined;
    const orderStatusRaw =
      typeof order?.status === "string"
        ? order.status
        : typeof order?.orderStatus === "string"
          ? order.orderStatus
          : undefined;
    const orderStatus =
      orderStatusRaw && !/^[a-f0-9]{24}$/i.test(orderStatusRaw) ? orderStatusRaw : undefined;

    // For COD/cash, the order is immediately confirmed by the backend.
    // For gateway, we must wait for the Razorpay outcome before celebrating.
    let paymentOutcome: "paid" | "failed" | "dismissed" = "paid";
    let resolvedOrderNumber = "";

    if (paymentMethod === "gateway" && mongoOrderId && razorpayOrderId) {
      try {
        const result = await openRazorpayCheckout({
          orderId: mongoOrderId,
          razorpayOrderId,
          amount: paymentAmount,
        });
        paymentOutcome = result.outcome;
        if (result.orderNumber) resolvedOrderNumber = result.orderNumber;
      } catch {
        paymentOutcome = "failed";
      }
    }
    lastPaymentOutcomeRef.current = paymentOutcome;

    saveCheckoutSuccess({
      orderId:
        resolvedOrderNumber ||
        mongoOrderId ||
        paymentDocId ||
        "#AUR-" + Math.floor(10000 + Math.random() * 90000),
      paymentType,
      payableAmount: paymentAmount,
      currency: "INR",
      orderStatus,
      paymentOutcome,
    });

    try {
      const cartShouldClear =
        paymentMethod === "cash" || (paymentMethod === "gateway" && paymentOutcome === "paid");
      if (cartShouldClear && purchasedVariantIds.length) {
        if (isVirtualCheckout) {
          const inCart = purchasedVariantIds.filter((vid) =>
            (cartItems ?? []).some(
              (x) =>
                String(x.selectedVariant ?? "") === vid ||
                String(x.id).split("::")[0] === vid,
            ),
          );
          if (inCart.length) removeVariantsLocal(inCart);
          if (isBuyAgain) clearBuyAgainSession();
          else clearBuyNowSession();
        } else {
          removeVariantsLocal(purchasedVariantIds);
        }
      }
      refreshCart();
    } catch {
      // ignore
    }
  };

  const resetCheckout = () => {
    clearCheckoutSuccessPending();
    setStep(1);
    setShippingAttempted(false);
    setShippingScrollToErrorTrigger(0);

    setShippingData({
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      address: "",
      apartment: "",
      city: "",
      state: "",
      stateId: "",
      postal: "",
      country: "India",
    });

    setPaymentMethod("gateway");

    setPaymentData({
      billingSameAsShipping: true,
      billingAddress: "",
      billingCity: "",
      billingState: "",
      billingPostal: "",
      billingCountry: "",
    });

    if (isBuyAgain) {
      clearBuyAgainSession();
    } else if (isBuyNow) {
      clearBuyNowSession();
    }

    lastPaymentOutcomeRef.current = null;
  };

  useEffect(() => {
    const onReset = () => resetCheckout();
    window.addEventListener(CHECKOUT_RESET_EVENT, onReset);
    return () => window.removeEventListener(CHECKOUT_RESET_EVENT, onReset);
  }, []);

  // Leaving virtual checkout without purchasing — clear session keys only (cart untouched).
  useEffect(() => {
    if (!isVirtualCheckout) return;
    if (isCheckoutSuccessPending()) return;

    return () => {
      if (typeof window !== "undefined" && window.location.pathname.includes("/checkout")) {
        return;
      }
      if (isCheckoutSuccessPending()) return;
      if (lastPaymentOutcomeRef.current === "paid") return;
      if (isBuyAgain) clearBuyAgainSession();
      else clearBuyNowSession();
    };
  }, [isVirtualCheckout, isBuyAgain]);

  /* ---------------------------------- */
  /* UI */
  /* ---------------------------------- */

  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
      <section
        ref={checkoutSectionRef}
        className="rounded-[30px] bg-white border border-secondary/10 shadow-[0_25px_70px_rgba(0,0,0,.06)] p-5 md:p-8 lg:p-10 scroll-mt-24"
      >
        {/* STEPS */}
        <CheckoutSteps currentStep={step} />

        {/* STEP 1 : SHIPPING */}
        {step === 1 && (
          <ShippingStep
            data={shippingData}
            setData={(next: any) => {
              setShippingTouched(true);
              setShippingData(next);
            }}
            errors={shippingAttempted ? shippingErrors : {}}
            scrollToErrorTrigger={shippingScrollToErrorTrigger}
            addresses={addresses}
            statesMaster={statesMaster}
            statesLoading={statesLoading}
            statesError={statesError}
            onNext={() => {
              if (shippingValid) {
                setShippingAttempted(false);
                setShippingScrollToErrorTrigger(0);
                nextStep();
              } else {
                setShippingAttempted(true);
                setShippingScrollToErrorTrigger((n) => n + 1);
              }
            }}
          />
        )}

        {/* STEP 2 : PAYMENT (final) */}
        {step === 2 && (
          <PaymentStep
            paymentMethod={paymentMethod}
            setPaymentMethod={setPaymentMethod}
            cashOnDeliveryEnabled={cashOnDeliveryEnabled}
            onBack={prevStep}
            onNext={async () => {
              if (!paymentValid) {
                alert("Please complete your payment details.");
                return;
              }
              await placeOrder();
            }}
          />
        )}
      </section>
    </>
  );
}