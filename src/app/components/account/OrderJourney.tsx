"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import {
  ArrowRight,
  ShieldCheck,
  Truck,
  PackageCheck,
} from "lucide-react";

export default function OrderJourney() {
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!wrapRef.current) return;

    gsap.fromTo(
      wrapRef.current.querySelectorAll(".journey-item"),
      { y: 28, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        stagger: 0.08,
        duration: 0.85,
        ease: "power3.out",
      }
    );
  }, []);

  return (
    <section
      ref={wrapRef}
      className="rounded-[30px] overflow-hidden border border-secondary/10 bg-white shadow-[0_20px_60px_rgba(0,0,0,.04)] grid grid-cols-1 xl:grid-cols-2"
    >
      {/* LEFT */}
      <div className="p-6 md:p-8 lg:p-10 flex flex-col justify-center">
        <p className="journey-item   tracking-[4px] text-sm text-text-secondary mb-4">
          Private Orders
        </p>

        <h3 className="journey-item heading-font text-4xl md:text-5xl text-secondary leading-none mb-5">
          Your Order Journey
        </h3>

        <p className="journey-item text-text-secondary leading-7 text-sm md:text-base max-w-xl mb-8">
          Track active masterpieces in transit, revisit previous acquisitions,
          and access certificates of authenticity anytime.
        </p>

        {/* MINI FEATURES */}
        <div className="journey-item space-y-4 mb-8">
          <MiniRow
            icon={Truck}
            text="Live delivery updates & tracking"
          />

          <MiniRow
            icon={PackageCheck}
            text="View completed luxury purchases"
          />

          <MiniRow
            icon={ShieldCheck}
            text="Digital certificates & secure invoices"
          />
        </div>

        {/* CTA */}
        <button className="journey-item group w-fit h-14 px-7 rounded-xl bg-secondary text-white   tracking-[3px] text-sm font-medium flex items-center gap-3 btn-hover">
          Explore Orders
          <ArrowRight
            size={15}
            className="transition-transform duration-300 group-hover:translate-x-1"
          />
        </button>
      </div>

      {/* RIGHT IMAGE PANEL */}
      <div className="relative min-h-[320px] xl:min-h-full bg-main-background overflow-hidden">
          <Image
            src="/images/new/certificate.webp"
            alt="Luxury order certificate"
            fill
            className="object-cover rounded-xl"
          />

        {/* overlay */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/10 via-transparent to-transparent" />

        {/* floating status card */}
        <div className="absolute left-5 right-5 bottom-5 rounded-xl bg-white/90 backdrop-blur-md border border-white/50 p-5 shadow-lg">
          <p className="  tracking-[3px] text-xs text-text-secondary mb-2">
            Latest Order
          </p>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-text-primary">
                Emerald Veridian Drop
              </p>

              <p className="text-xs text-text-secondary mt-1">
                Dispatching in 24 hours
              </p>
            </div>

            <span className="px-3 h-8 rounded-full bg-secondary text-white text-xs   tracking-[2px] flex items-center">
              Processing
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

function MiniRow({
  icon: Icon,
  text,
}: {
  icon: any;
  text: string;
}) {
  return (
    <div className="flex items-center gap-3 text-sm text-text-primary">
      <div className="w-10 h-10 rounded-full bg-main-background flex items-center justify-center">
        <Icon size={16} className="text-secondary" />
      </div>

      <span>{text}</span>
    </div>
  );
}