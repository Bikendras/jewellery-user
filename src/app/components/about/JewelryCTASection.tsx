"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { motion } from "framer-motion";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGetAboutPageQuery } from "@/features/about/aboutApi";
import { resolveMediaUrl } from "@/lib/mediaUrl";

gsap.registerPlugin(ScrollTrigger);

function FloatingImg({
  src,
  className,
  w,
  h,
}: {
  src?: string;
  className: string;
  w: number;
  h: number;
}) {
  const resolved = resolveMediaUrl(src);
  if (!resolved) return null;
  return (
    <Image
      src={resolved}
      alt=""
      width={w}
      height={h}
      className={className}
      unoptimized={resolved.startsWith("http")}
    />
  );
}

export default function JewelryCTASection() {
  const { data, isLoading } = useGetAboutPageQuery();
  const cta = data?.cta;
  const titleLines = String(cta?.title || "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const hasCopy = Boolean(
    cta?.eyebrow?.trim() ||
      titleLines.length ||
      cta?.description?.trim() ||
      cta?.buttonText?.trim()
  );
  const hasImages = Boolean(
    cta?.imageTopLeft ||
      cta?.imageTopRight ||
      cta?.imageBottomRight ||
      cta?.imageBottomLeft
  );

  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (contentRef.current) {
        gsap.from(contentRef.current.children, {
          opacity: 0,
          y: 40,
          duration: 0.9,
          stagger: 0.12,
          ease: "power3.out",
          scrollTrigger: {
            trigger: contentRef.current,
            start: "top 85%",
            once: true,
          },
        });
      }
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  if (isLoading) {
    return <section className="relative bg-main-background py-28 min-h-[200px] animate-pulse mb-8" />;
  }

  if (!hasCopy && !hasImages) return null;

  const button =
    cta?.buttonText?.trim() ? (
      <span className="btn-hover bg-secondary rounded-xl text-white inline-block px-8 py-3 text-sm tracking-widest">
        <span>{cta.buttonText} ↗</span>
      </span>
    ) : null;

  return (
    <section ref={sectionRef} className="relative bg-main-background py-16 md:py-28 text-center overflow-hidden mb-8">
      {/* Decorative background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-secondary/[0.03] rounded-full blur-3xl pointer-events-none" />

      {/* Floating decorative images */}
      <FloatingImg
        src={cta?.imageTopLeft}
        w={120}
        h={120}
        className="absolute left-4 md:left-10 top-10 md:top-20 hidden md:block shadow-lg rounded-xl w-[80px] md:w-[120px]"
      />
      <FloatingImg
        src={cta?.imageTopRight}
        w={100}
        h={100}
        className="absolute right-4 md:right-10 top-5 md:top-10 hidden md:block shadow-lg rounded-xl w-[70px] md:w-[100px]"
      />
      <FloatingImg
        src={cta?.imageBottomRight}
        w={200}
        h={200}
        className="absolute -right-5 md:-right-10 bottom-5 md:bottom-10 hidden md:block shadow-lg rounded-xl w-[140px] md:w-[200px]"
      />
      <FloatingImg
        src={cta?.imageBottomLeft}
        w={200}
        h={200}
        className="absolute -left-5 md:-left-10 -bottom-5 md:-bottom-10 hidden md:block shadow-lg rounded-xl w-[140px] md:w-[200px]"
      />

      {hasCopy ? (
        <div ref={contentRef} className="max-w-2xl mx-auto px-4 relative z-10">
          {cta?.eyebrow?.trim() ? (
            <p className="text-xs tracking-[3px] text-secondary mb-4">{cta.eyebrow}</p>
          ) : null}

          <div className="flex items-center justify-center gap-3 mb-6">
            <span className="h-px w-12 bg-gradient-to-r from-transparent via-[#C8A46A] to-[#C8A46A]" />
            <span className="w-2 h-2 rotate-45 border border-secondary/50" />
            <span className="h-px w-12 bg-gradient-to-l from-transparent via-[#C8A46A] to-[#C8A46A]" />
          </div>

          {titleLines.length ? (
            <h2 className="heading-font text-2xl md:text-5xl mb-6 text-text-primary leading-tight">
              {titleLines.map((line, i) => (
                <span key={i}>
                  {line}
                  {i < titleLines.length - 1 ? <br /> : null}
                </span>
              ))}
            </h2>
          ) : null}
          {cta?.description?.trim() ? (
            <p className="text-text-secondary mb-6 md:mb-8 whitespace-pre-line leading-relaxed max-w-xl mx-auto">{cta.description}</p>
          ) : null}
          {cta?.buttonUrl?.trim() && button ? (
            <Link href={cta.buttonUrl}>{button}</Link>
          ) : (
            button
          )}
        </div>
      ) : null}

      {/* Decorative SVG lines */}
      <svg
        className="absolute left-0 bottom-10 w-full -z-10 pointer-events-none opacity-30"
        viewBox="0 0 1440 100"
        fill="none"
      >
        <path
          d="M0 50 C400 0 900 100 1440 50"
          stroke="var(--color-secondary)"
          strokeWidth="0.5"
        />
      </svg>
    </section>
  );
}
