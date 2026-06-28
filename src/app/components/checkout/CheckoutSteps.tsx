"use client";

import { Check } from "lucide-react";
import { useEffect, useRef } from "react";
import { gsapSafeReveal } from "@/lib/gsapSafeReveal";

type Props = {
  currentStep?: number;
};

export default function CheckoutSteps({
  currentStep = 1,
}: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);

  const steps = ["Shipping", "Secure Payment"];

  useEffect(() => {
    if (!wrapRef.current) return;

    gsapSafeReveal(wrapRef.current.children, { y: 18, duration: 0.65, stagger: 0.08 });
  }, [currentStep]);

  return (
    <div className="mb-10 md:mb-12">
      {/* DESKTOP + MOBILE */}
      <div
        ref={wrapRef}
        className="flex items-center gap-3 md:gap-5 overflow-x-auto p-2 scrollbar-hide"
      >
        {steps.map((item, i) => {
          const stepNumber = i + 1;

          const active = currentStep === stepNumber;
          const completed = currentStep > stepNumber;

          return (
            <div
              key={item}
              className="flex items-center gap-3 shrink-0"
            >
              {/* STEP BLOCK */}
              <div className="flex items-center gap-3">
                {/* CIRCLE */}
                <div
                  className={`relative w-10 h-10 rounded-full border flex items-center justify-center text-sm font-medium transition-all duration-500
                  ${
                    active
                      ? "bg-secondary border-secondary text-white  scale-105"
                      : completed
                        ? "bg-secondary border-secondary text-white"
                        : "border-secondary/20 text-text-secondary bg-white"
                  }`}
                >
                  {completed ? (
                    <Check size={16} strokeWidth={2.5} />
                  ) : (
                    stepNumber
                  )}

                  {/* ACTIVE GLOW */}
                  {active && (
                    <span className="absolute inset-0 rounded-full scale-125 animate-pulse" />
                  )}
                </div>

                {/* TEXT */}
                <div className="leading-tight">
                  {/* <p
                    className={`  text-xs tracking-[2.5px]
                    ${
                      active || completed
                        ? "text-secondary"
                        : "text-black/35"
                    }`}
                  >
                    Step {stepNumber}
                  </p> */}

                  <p
                    className={`text-sm whitespace-nowrap transition
                    ${
                      active
                        ? "text-text-primary font-medium"
                        : completed
                          ? "text-text-primary"
                          : "text-black/40"
                    }`}
                  >
                    {item}
                  </p>
                </div>
              </div>

              {/* CONNECTOR */}
              {i < steps.length - 1 && (
                <div className="w-10 md:w-20 h-[2px] rounded-full bg-black/8 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-700
                    ${
                      completed
                        ? "w-full bg-secondary"
                        : "w-0 bg-secondary"
                    }`}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* MOBILE LABEL */}
      <div className="mt-4 md:hidden text-xs tracking-[2px]   text-text-secondary">
        Secure Checkout Process
      </div>
    </div>
  );
}