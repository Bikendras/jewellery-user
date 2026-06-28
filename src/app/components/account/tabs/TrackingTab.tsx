"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import {
  Truck,
  ShieldCheck,
  PackageCheck,
  MapPin,
  Phone,
  Clock3,
  ChevronRight,
} from "lucide-react";

const steps = [
  { label: "Order Confirmed", done: true, date: "12 Apr, 10:42 AM" },
  { label: "Crafted & Packed", done: true, date: "13 Apr, 02:10 PM" },
  { label: "Quality Checked", done: true, date: "14 Apr, 09:25 AM" },
  { label: "Dispatched", done: true, date: "14 Apr, 07:45 PM" },
  { label: "In Transit", active: true, date: "Currently moving" },
  { label: "Out For Delivery" },
  { label: "Delivered" },
];

export default function TrackingTab() {
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!wrapRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from(".track-load", {
        y: 40,
        opacity: 0,
        stagger: 0.08,
        duration: 0.85,
        ease: "power3.out",
      });
    }, wrapRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={wrapRef} className="space-y-8">
      {/* HERO */}
      <div className="track-load rounded-xl border border-secondary/10 bg-white p-6 md:p-8 shadow-[0_20px_60px_rgba(0,0,0,.05)]">
        <div className="grid gap-8 lg:grid-cols-[1.3fr_.7fr] items-center">
          <div>
            <p className="text-sm   tracking-[4px] text-text-secondary">
              Secure Shipment
            </p>

            <h2 className="heading-font mt-3 text-2xl md:text-4xl lg:text-5xl text-secondary leading-none">
              Track Shipment
            </h2>

            <p className="mt-4 max-w-2xl text-sm md:text-base leading-7 text-text-secondary">
              Your jewellery piece is securely insured and currently in transit.
              Every movement is monitored with signature-protected delivery.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Badge text="Order #JWL-2048" />
              <Badge text="Tracking ID LX-882914" />
              <Badge text="Insured Delivery" />
            </div>
          </div>

          <div className="rounded-xl bg-main-background p-6 border border-secondary/10">
            <p className="text-sm   tracking-[4px] text-text-secondary">
              Estimated Arrival
            </p>

            <h3 className="heading-font mt-3 text-2xl md:text-4xl text-secondary">
              18 Apr
            </h3>

            <p className="mt-2 text-sm text-text-secondary">
              Between 10:00 AM – 4:00 PM
            </p>

            <div className="mt-5 flex items-center gap-3 text-sm text-text-primary">
              <Truck size={18} className="text-secondary" />
              Luxury Express Logistics
            </div>
          </div>
        </div>
      </div>

      {/* MAIN GRID */}
      <div className="grid gap-8 xl:grid-cols-[1.2fr_.8fr]">
        {/* TIMELINE */}
        <div className="track-load rounded-xl border border-secondary/10 bg-white p-6 md:p-8 shadow-[0_20px_60px_rgba(0,0,0,.05)]">
          <div className="flex items-center justify-between gap-4 mb-8">
            <div>
              <p className="text-sm   tracking-[4px] text-text-secondary">
                Live Progress
              </p>

              <h3 className="heading-font mt-2 text-xl md:text-3xl text-secondary">
                Shipment Journey
              </h3>
            </div>

            <PackageCheck size={24} className="text-secondary" />
          </div>

          <div className="space-y-7">
            {steps.map((item, index) => {
              const done = item.done;
              const active = item.active;

              return (
                <div key={item.label} className="flex gap-4 relative">
                  {/* line */}
                  {index !== steps.length - 1 && (
                    <span className="absolute left-[15px] top-8 h-[calc(100%+14px)] w-px bg-black/8" />
                  )}

                  {/* dot */}
                  <div
                    className={`relative z-10 mt-1 h-8 w-8 rounded-full flex items-center justify-center border ${
                      done
                        ? "bg-secondary border-secondary text-white"
                        : active
                        ? "border-secondary bg-secondary/10"
                        : "border-secondary/20 bg-white"
                    }`}
                  >
                    {done ? (
                      <ShieldCheck size={15} />
                    ) : active ? (
                      <span className="h-2.5 w-2.5 rounded-full bg-secondary" />
                    ) : null}
                  </div>

                  {/* text */}
                  <div className="pb-2">
                    <p
                      className={`font-medium ${
                        active || done
                          ? "text-text-primary"
                          : "text-text-secondary"
                      }`}
                    >
                      {item.label}
                    </p>

                    {item.date && (
                      <p className="mt-1 text-sm text-text-secondary">
                        {item.date}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* SIDE CARDS */}
        <div className="space-y-8">
          {/* ADDRESS */}
          <div className="track-load rounded-xl border border-secondary/10 bg-white p-6 shadow-[0_20px_60px_rgba(0,0,0,.05)]">
            <div className="flex items-center gap-3">
              <MapPin size={18} className="text-secondary" />
              <h4 className="heading-font text-2xl text-secondary">
                Delivery Address
              </h4>
            </div>

            <div className="mt-5 text-sm leading-7 text-text-secondary">
              Julian Delacroix <br />
              42 Avenue Montaigne <br />
              Paris 75008 <br />
              France
            </div>

            <div className="mt-5 rounded-xl bg-main-background p-4 text-sm text-text-primary">
              Signature required upon delivery.
            </div>
          </div>

          {/* HELP */}
          <div className="track-load rounded-xl bg-secondary p-6 text-white shadow-[0_20px_60px_rgba(0,0,0,.08)]">
            <p className="text-sm   tracking-[4px] text-white/70">
              Premium Assistance
            </p>

            <h4 className="heading-font mt-2 text-3xl">
              Need Help?
            </h4>

            <p className="mt-3 text-sm leading-7 text-white/80">
              Our concierge team can help with rescheduling,
              secure handover requests or delivery questions.
            </p>

            <button className="mt-6 h-12 w-full rounded-xl bg-white text-sm   tracking-[3px] text-secondary transition hover:scale-[1.02]">
              Contact Concierge
            </button>

            <button className="mt-3 h-12 w-full rounded-xl border border-white/20 text-sm   tracking-[3px] text-white transition hover:bg-white/10">
              Reschedule Delivery
            </button>
          </div>

          {/* CONTACT */}
          <div className="track-load rounded-xl border border-secondary/10 bg-white p-6 shadow-[0_20px_60px_rgba(0,0,0,.05)]">
            <div className="flex items-center gap-3 mb-4">
              <Phone size={18} className="text-secondary" />
              <h4 className="heading-font text-2xl text-secondary">
                Courier Contact
              </h4>
            </div>

            <div className="space-y-3 text-sm text-text-secondary">
              <div className="flex items-center justify-between">
                <span>Luxury Express</span>
                <ChevronRight size={16} />
              </div>

              <div className="flex items-center justify-between">
                <span>+33 800 458 882</span>
                <Phone size={15} />
              </div>

              <div className="flex items-center justify-between">
                <span>Support Hours</span>
                <span className="flex items-center gap-1">
                  <Clock3 size={14} />
                  24/7
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Badge({ text }: { text: string }) {
  return (
    <span className="rounded-full bg-main-background px-4 py-2 text-sm   tracking-[3px] text-text-primary">
      {text}
    </span>
  );
}