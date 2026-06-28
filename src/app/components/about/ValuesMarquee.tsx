"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGetAboutPageQuery } from "@/features/about/aboutApi";

gsap.registerPlugin(ScrollTrigger);

export default function ValuesMarquee() {
  const { data, isLoading } = useGetAboutPageQuery();
  const items = Array.isArray(data?.marquee?.items)
    ? data.marquee.items.map((s) => String(s || "").trim()).filter(Boolean)
    : [];

  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (headingRef.current) {
        gsap.from(headingRef.current.children, {
          opacity: 0,
          y: 30,
          duration: 0.8,
          stagger: 0.1,
          ease: "power2.out",
          scrollTrigger: {
            trigger: headingRef.current,
            start: "top 90%",
            once: true,
          },
        });
      }
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  if (isLoading) {
    return <section className="bg-main-background py-16 min-h-[80px] animate-pulse" />;
  }

  if (!items.length) return null;

  return (
    <section ref={sectionRef} className="bg-main-background py-10 md:py-16 overflow-hidden">
      {/* <div ref={headingRef} className="text-center mb-8 px-4">
        <p className="text-secondary text-[10px] md:text-xs tracking-[0.32em] uppercase mb-3">
          Our Ethos
        </p>
        <h2 className="heading-font text-2xl md:text-4xl text-text-primary">
          What We Stand For
        </h2>
      </div> */}

      <div className="relative w-full">
        <motion.div
          className="flex gap-16 whitespace-nowrap text-3xl md:text-5xl text-secondary/30"
          animate={{ x: ["0%", "-50%"] }}
          transition={{
            repeat: Infinity,
            duration: 20,
            ease: "linear",
          }}
        >
          {[...items, ...items].map((item, i) => (
            <span key={i} className="flex items-center gap-10">
              <span className="text-text-primary/80">{item}</span>
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="text-secondary/40">
                <path d="M7 0L9.5 4.5L14 7L9.5 9.5L7 14L4.5 9.5L0 7L4.5 4.5L7 0Z" fill="currentColor" opacity="0.5" />
              </svg>
            </span>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
