"use client";

import { Truck, RotateCcw, Gem, ShieldCheck } from "lucide-react";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export default function WhyCustomersLoveUs() {
  const sectionRef = useRef(null);
  const itemsRef = useRef<HTMLDivElement[]>([]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(itemsRef.current, {
        opacity: 0,
        y: 40,
        duration: 1,
        stagger: 0.2,
        ease: "power3.out",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 85%",
        },
      });
    });

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="bg-main-background py-16 md:py-12 lg:py-20 text-center"
    >
      <div className="max-w-6xl mx-auto px-6 md:px-10">

        {/* TOP TEXT */}
        <p className="text-xs tracking-[0.25em] text-secondary mb-3">
          WHY CUSTOMERS LOVE US
        </p>

        <h2 className="heading-font text-2xl md:text-3xl lg:text-4xl text-text-secondary mb-5">
         <span className="text-text-secondary">Trusted</span>  by Women Worldwide
        </h2>

        <p className="text-sm md:text-base text-text-secondary] max-w-2xl mx-auto mb-14 leading-relaxed">
          Thousands of women choose our artificial jewellery for its timeless
          elegance and exceptional quality.
        </p>

        {/* FEATURES */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-10 md:gap-12 py-4 md:py-6">

          {/* ITEM 1 */}
          <div
            ref={(el: HTMLDivElement | null) => {
              if (el) itemsRef.current[0] = el;
            }}
            className="flex flex-col items-center gap-4 group"
          >
            <Truck
              size={26}
              className="text-primary transition-transform duration-300 group-hover:-translate-y-1"
            />
            <p className="text-xs tracking-widest text-text-secondary">
            WORLDWIDE SHIPPING
            </p>
          </div>

          {/* ITEM 2 */}
          <div
            ref={(el: HTMLDivElement | null) => {
              if (el) itemsRef.current[1] = el;
            }}
            className="flex flex-col items-center gap-4 group"
          >
            <RotateCcw
              size={26}
              className="text-primary transition-transform duration-300 group-hover:-translate-y-1"
            />
            <p className="text-xs tracking-widest text-text-secondary">
              14 DAY EASY RETURNS
            </p>
          </div>

          {/* ITEM 3 */}
          <div
            ref={(el: HTMLDivElement | null) => {
              if (el) itemsRef.current[2] = el;
            }}
            className="flex flex-col items-center gap-4 group"
          >
            <Gem
              size={26}
              className="text-primary transition-transform duration-300 group-hover:-translate-y-1"
            />
            <p className="text-xs tracking-widest text-text-secondary ">
              PREMIUM QUALITY PIECES
            </p>
          </div>

          {/* ITEM 4 */}
          <div
            ref={(el: HTMLDivElement | null) => {
              if (el) itemsRef.current[3] = el;
            }}
            className="flex flex-col items-center gap-4 group"
          >
            <ShieldCheck
              size={26}
              className="text-primary transition-transform duration-300 group-hover:-translate-y-1"
            />
            <p className="text-xs tracking-widest text-text-secondary ">
              SECURE CHECKOUT
            </p>
          </div>

        </div>
      </div>
    </section>
  );
}