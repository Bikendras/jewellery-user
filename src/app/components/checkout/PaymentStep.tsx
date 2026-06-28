"use client";

import { useEffect, useRef, useState } from "react";
import { gsapSafeReveal } from "@/lib/gsapSafeReveal";
import {
  CreditCard,
  Banknote,
  ChevronLeft,
  Lock,
  Check,
  Loader2,
} from "lucide-react";

type Props = {
  paymentMethod: "gateway" | "cash";
  setPaymentMethod: (value: "gateway" | "cash") => void;
  cashOnDeliveryEnabled?: boolean;
  onBack: () => void;
  onNext: () => void | Promise<void>;
};

export default function PaymentStep({
  paymentMethod,
  setPaymentMethod,
  cashOnDeliveryEnabled = true,
  onBack,
  onNext,
}: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!wrapRef.current) return;

    gsapSafeReveal(wrapRef.current.children, { y: 26, duration: 0.7, stagger: 0.08 });
  }, []);

  const methods = [
    {
      id: "gateway",
      title: "Credit / Debit Card / UPI / Wallet",
      desc: "Powered by Razorpay (you’ll choose options in the secure popup)",
      icon: CreditCard,
    },
    ...(cashOnDeliveryEnabled
      ? [
          {
            id: "cash",
            title: "Cash on Delivery/Pay on Deliver (cash and UPI accepted)",
            desc: "Pay when you receive your order",
            icon: Banknote,
          },
        ]
      : []),
  ];

  const canContinue = Boolean(paymentMethod);

  const handleNext = async () => {
    if (!canContinue || loading) return;

    setLoading(true);
    try {
      await onNext();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div ref={wrapRef}>
      {/* TITLE */}
      <div className="mb-8 md:mb-10">
        <p className="  tracking-[3px] text-sm text-text-secondary mb-3">
          Protected Checkout
        </p>

        <h2 className="heading-font text-4xl md:text-5xl text-secondary leading-none mb-4">
          Secure Payment
        </h2>

        <p className="text-text-secondary max-w-xl leading-7 text-sm md:text-base">
          Choose your preferred payment method and complete your purchase with confidence.
        </p>
      </div>

      {/* METHODS */}
      <div className="space-y-4">
        {methods.map((item) => {
          const Icon = item.icon;
          const active = paymentMethod === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() =>
                setPaymentMethod(item.id as "gateway" | "cash")
              }
              className={`w-full rounded-xl border p-5 text-left transition-all duration-500 flex items-center gap-4 hover:-translate-y-1
              ${
                active
                  ? "bg-secondary/5 border-secondary"
                  : "border-secondary/10 bg-white"
              }`}
            >
              <div
                className={`w-12 h-12 rounded-full flex items-center justify-center
                ${
                  active
                    ? "bg-secondary text-white"
                    : "bg-black/5 text-text-primary"
                }`}
              >
                <Icon size={18} />
              </div>

              <div className="flex-1">
                <p className="text-sm md:text-base font-medium text-text-primary">
                  {item.title}
                </p>
                <p className="text-xs text-text-secondary mt-1">
                  {item.desc}
                </p>
              </div>

              {active && (
                <div className="w-6 h-6 rounded-full bg-secondary text-white flex items-center justify-center">
                  <Check size={14} />
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* DETAILS */}
      <div className="mt-7 rounded-xl bg-white border border-secondary/[0.15] px-5 py-4 text-sm text-text-secondary leading-7">
        {paymentMethod === "gateway" ? (
          <p>
            You’ll see Razorpay’s secure checkout popup where you can choose Cards, UPI, Netbanking, Wallets, or Pay Later.
          </p>
        ) : (
          <p>
            Pay on delivery. Cash and UPI are accepted at the time of delivery.
          </p>
        )}
      </div>

      {/* SECURITY */}
      <div className="mt-4 rounded-xl bg-white border border-secondary/[0.15] px-5 py-4 flex items-center gap-3 text-sm text-text-secondary">
        <Lock size={16} className="text-secondary shrink-0" />
        All transactions are encrypted and PCI compliant.
      </div>

      {/* ACTIONS */}
      <div className="flex flex-col sm:flex-row gap-4 mt-10">
        <button
          onClick={onBack}
          disabled={loading}
          className="blob-btn h-14 px-8 transition flex items-center justify-center gap-2"
        >
          <ChevronLeft size={16} />
          Back
        </button>

        <button
          onClick={handleNext}
          disabled={!canContinue || loading}
          className={`h-14 px-10 rounded-xl text-white tracking-[3px] text-sm transition-all duration-500 flex items-center justify-center gap-3 btn-hover
          ${
            canContinue
              ? "bg-secondary"
              : "cursor-not-allowed opacity-40"
          }`}
        >
          {loading ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              Processing...
            </>
          ) : (
            <>{paymentMethod === "gateway" ? "Pay Now" : "Place Order"}</>
          )}
        </button>
      </div>
    </div>
  );
}