"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import {
  ChevronLeft,
  MapPin,
  CreditCard,
  ShieldCheck,
  Lock,
  CheckCircle2,
  Loader2,
} from "lucide-react";

type Props = {
  shippingData: any;
  paymentMethod: string;
  onBack: () => void;
  onPlaceOrder: () => void;
};

export default function ReviewStep({ shippingData, paymentMethod, onBack, onPlaceOrder }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!wrapRef.current) return;

    gsap.fromTo(
      wrapRef.current.children,
      { y: 24, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.7,
        stagger: 0.08,
        ease: "power3.out",
      },
    );
  }, []);

  const paymentLabel =
    paymentMethod === "card"
      ? "Credit / Debit Card"
      : paymentMethod === "upi"
        ? "UPI / Wallet"
        : "PayPal";

  const handlePlaceOrder = () => {
    if (loading) return;

    setLoading(true);

    setTimeout(() => {
      setLoading(false);
      onPlaceOrder();
    }, 2200);
  };

  return (
    <div ref={wrapRef}>
      {/* TITLE */}
      <div className="mb-8 md:mb-10">
        <p className="  tracking-[3px] text-sm text-text-secondary mb-3">
          Almost Complete
        </p>

        <h2 className="heading-font text-4xl md:text-5xl text-secondary leading-none mb-4">
          Final Review
        </h2>

        <p className="text-text-secondary max-w-xl leading-7 text-sm md:text-base">
          Please verify your delivery and payment information before confirming your order.
        </p>
      </div>

      {/* GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* SHIPPING */}
        <div className="rounded-3xl border border-secondary/[0.15] bg-white p-6 hover:-translate-y-1 transition duration-500">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-secondary text-white flex items-center justify-center">
                <MapPin size={17} />
              </div>

              <div>
                <p className="  text-xs tracking-[2px] text-text-secondary">Delivery</p>
                <p className="text-sm font-medium text-text-primary">Shipping Address</p>
              </div>
            </div>

            <button onClick={onBack} className="text-xs text-secondary">
              Edit
            </button>
          </div>

          <div className="space-y-2 text-sm leading-7">
            <p>
              {shippingData.firstName} {shippingData.lastName}
            </p>
            <p>{shippingData.address}</p>
            <p>
              {shippingData.city}, {shippingData.state}
            </p>
            <p>
              {shippingData.postal}, {shippingData.country}
            </p>
            <p className="text-text-secondary">{shippingData.email}</p>
          </div>
        </div>

        {/* PAYMENT */}
        <div className="rounded-3xl border border-secondary/[0.15] bg-white p-6 hover:-translate-y-1 transition duration-500">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-full bg-secondary text-white flex items-center justify-center">
              <CreditCard size={17} />
            </div>

            <div>
              <p className="  text-xs tracking-[2px] text-text-secondary">Payment</p>
              <p className="text-sm font-medium text-text-primary">Selected Method</p>
            </div>
          </div>

          <p className="font-medium">{paymentLabel}</p>

          <p className="text-sm text-text-secondary mt-3 leading-7">
            Payment will be securely processed with encrypted technology.
          </p>

          <div className="pt-4 flex items-center gap-2 text-sm">
            <ShieldCheck size={16} className="text-secondary" />
            Verified & Secure
          </div>
        </div>
      </div>

      {/* SECURITY NOTE */}
      <div className="mt-6 rounded-xl border border-secondary/[0.15] bg-white p-5 flex gap-3">
        <CheckCircle2 size={18} className="text-secondary mt-1" />
        <p className="text-sm text-text-secondary leading-7">
          Your checkout session is protected with bank-level encryption.
        </p>
      </div>

      {/* BUTTONS */}
      <div className="flex flex-col sm:flex-row gap-4 mt-10">
        <button
          onClick={onBack}
          disabled={loading}
          className="h-14 px-8 rounded-xl border border-secondary/20 hover:border-secondary transition flex items-center justify-center gap-2"
        >
          <ChevronLeft size={16} />
          Back
        </button>

        <button
          onClick={handlePlaceOrder}
          disabled={loading}
          className="h-14 px-10 rounded-xl bg-secondary text-white   tracking-[3px] text-sm flex items-center justify-center gap-3 btn-hover"
        >
          {loading ? (
            <>
              <Loader2 className="animate-spin" size={18} />
              Processing...
            </>
          ) : (
            <>🔒 Place Order</>
          )}
        </button>
      </div>
    </div>
  );
}
