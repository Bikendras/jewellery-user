"use client";

import OrderSummary from "@/app/components/checkout/OrderSummary";
// import TrustBadges from "@/app/components/checkout/TrustBadges";
import CheckoutWrapper from "../components/checkout/CheckoutWrapper";
import CheckoutRouteGuard from "@/app/components/checkout/CheckoutRouteGuard";
import CheckoutSuccessHost from "@/app/components/checkout/CheckoutSuccessHost";
import { Suspense, useEffect } from "react";
import gsap from "gsap";
import { useIsClientMounted } from "@/hooks/useIsClientMounted";
import { gsapSafeReveal } from "@/lib/gsapSafeReveal";

export default function CheckoutPage() {
  const mounted = useIsClientMounted();

  useEffect(() => {
    if (!mounted) return;
    const ctx = gsap.context(() => {
      gsapSafeReveal(".checkout-fadeUp");
    });
    return () => ctx.revert();
  }, [mounted]);

  return (
    <main className="min-h-screen bg-main-background text-text-primary">
      <CheckoutSuccessHost />
      <Suspense fallback={null}>
        <CheckoutRouteGuard>
          <div className="mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-12 grid grid-cols-1 lg:grid-cols-[1.35fr_.85fr] gap-8 lg:gap-12">
            <section className={mounted ? "checkout-fadeUp" : undefined}>
              <Suspense fallback={null}>
                <CheckoutWrapper />
              </Suspense>
            </section>

            <aside className={mounted ? "checkout-fadeUp" : undefined}>
              <Suspense fallback={null}>
                <OrderSummary />
              </Suspense>
              {/* <TrustBadges /> */}
            </aside>
          </div>
        </CheckoutRouteGuard>
      </Suspense>
    </main>
  );
}
