"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGetAboutPageQuery } from "@/features/about/aboutApi";
import { resolveMediaUrl } from "@/lib/mediaUrl";

gsap.registerPlugin(ScrollTrigger);

export default function AboutTimeline() {
  const { data, isLoading } = useGetAboutPageQuery();
  const timelineData = Array.isArray(data?.timeline)
    ? data.timeline.filter((item) => item?.year?.trim())
    : [];

  const [activeIndex, setActiveIndex] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeIndex >= timelineData.length) setActiveIndex(0);
  }, [timelineData.length, activeIndex]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (headingRef.current) {
        gsap.from(headingRef.current.children, {
          opacity: 0,
          y: 40,
          duration: 0.9,
          stagger: 0.12,
          ease: "power3.out",
          scrollTrigger: {
            trigger: headingRef.current,
            start: "top 88%",
            once: true,
          },
        });
      }
    }, sectionRef);
    return () => ctx.revert();
  }, [timelineData.length]);

  if (isLoading) {
    return <section className="bg-main-background py-16 md:py-24 min-h-[200px] animate-pulse" />;
  }

  if (!timelineData.length) return null;

  const active = timelineData[activeIndex];
  const imageSrc = resolveMediaUrl(active?.image);

  return (
    <section ref={sectionRef} className="bg-main-background py-12 md:py-24 overflow-hidden">
      <div className="max-w-6xl mx-auto px-4">
        {/* Heading */}
        <div ref={headingRef} className="text-center mb-8 md:mb-16">
          <p className="text-secondary text-[10px] md:text-xs tracking-[0.32em] uppercase mb-4">
            Our Journey
          </p>
          <h2 className="heading-font text-3xl md:text-5xl lg:text-6xl text-text-primary tracking-wide leading-tight">
            The Timeline
          </h2>
          <div className="gold-divider mt-5 mb-4">
            <span className="diamond" />
          </div>
          <p className="text-sm md:text-base text-text-secondary max-w-md mx-auto leading-relaxed">
            Tracing the milestones that shaped our legacy
          </p>
        </div>

        {/* Year Tabs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="flex justify-start md:justify-center gap-4 md:gap-10 mb-8 md:mb-12 border-b border-secondary/15 pb-4 overflow-x-auto no-scrollbar"
        >
          {timelineData.map((item, index) => (
            <button
              key={`${item.year}-${index}`}
              type="button"
              onClick={() => setActiveIndex(index)}
              className={`shrink-0 text-sm md:text-base tracking-wide transition-all duration-300 pb-2 px-3 ${
                activeIndex === index
                  ? "text-secondary font-semibold border-b-2 border-secondary"
                  : "text-text-secondary hover:text-text-primary border-b-2 border-transparent"
              }`}
            >
              {item.year}
            </button>
          ))}
        </motion.div>

        {/* Content */}
        <div className="grid md:grid-cols-2 gap-10 md:gap-16 items-center">
          {imageSrc ? (
            <div className="relative w-full h-[260px] md:h-[420px] overflow-hidden bg-[#f0ede8]">
              {/* Corner ornaments */}
              <svg className="absolute top-0 left-0 z-10 w-16 h-16 md:w-20 md:h-20 pointer-events-none" viewBox="0 0 80 80" fill="none">
                <path d="M0 0h24v2H2v22H0V0z" fill="var(--color-secondary)" opacity="0.35" />
                <path d="M0 0h80v1H1v79H0V0z" fill="var(--color-secondary)" opacity="0.15" />
                <path d="M4 4h14v1.5H5.5V20H4V4z" fill="var(--color-secondary)" opacity="0.25" />
              </svg>
              <svg className="absolute top-0 right-0 z-10 w-16 h-16 md:w-20 md:h-20 pointer-events-none" viewBox="0 0 80 80" fill="none">
                <path d="M80 0H56v2h22v22h2V0z" fill="var(--color-secondary)" opacity="0.35" />
                <path d="M80 0H0v1h79v79h1V0z" fill="var(--color-secondary)" opacity="0.15" />
                <path d="M76 4H62v1.5h14.5V20h1.5V4z" fill="var(--color-secondary)" opacity="0.25" />
              </svg>
              <svg className="absolute bottom-0 left-0 z-10 w-16 h-16 md:w-20 md:h-20 pointer-events-none" viewBox="0 0 80 80" fill="none">
                <path d="M0 80h24v-2H2V56H0v24z" fill="var(--color-secondary)" opacity="0.35" />
                <path d="M0 80V0h1v79h79v1H0z" fill="var(--color-secondary)" opacity="0.15" />
                <path d="M4 76V62h1.5v14.5H20v1.5H4z" fill="var(--color-secondary)" opacity="0.25" />
              </svg>
              <svg className="absolute bottom-0 right-0 z-10 w-16 h-16 md:w-20 md:h-20 pointer-events-none" viewBox="0 0 80 80" fill="none">
                <path d="M80 80H56v-2h22V56h2v24z" fill="var(--color-secondary)" opacity="0.35" />
                <path d="M80 80V0h-1v79H0v1h80z" fill="var(--color-secondary)" opacity="0.15" />
                <path d="M76 76V62h-1.5v14.5H60v1.5h16z" fill="var(--color-secondary)" opacity="0.25" />
              </svg>
              <AnimatePresence mode="wait">
                <motion.div
                  key={imageSrc}
                  initial={{ opacity: 0, scale: 1.05 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.6 }}
                  className="absolute inset-0"
                >
                  <Image
                    src={imageSrc}
                    alt={active?.title || "Timeline"}
                    fill
                    className="object-cover rounded-xl"
                    unoptimized={imageSrc.startsWith("http")}
                  />
                </motion.div>
              </AnimatePresence>
            </div>
          ) : (
            <div className="hidden md:block" />
          )}

          <div>
            <AnimatePresence mode="wait">
              <motion.div
                key={`${active?.title}-${activeIndex}`}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.5 }}
              >
                {active?.title?.trim() ? (
                  <h2 className="heading-font text-2xl md:text-4xl text-text-primary mb-4 leading-tight">
                    {active.title}
                  </h2>
                ) : null}
                {active?.description?.trim() ? (
                  <p className="text-text-secondary text-sm md:text-base leading-relaxed whitespace-pre-line">
                    {active.description}
                  </p>
                ) : null}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
