"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useGetHomeContentQuery } from "@/features/home/homeApi";

const FALLBACK_VIDEO = "/images/home/best-seller.mp4";
const ROTATE_MS = 12000;

export default function VideoHero() {
  const tickerRef = useRef<HTMLDivElement>(null);
  const { data: home } = useGetHomeContentQuery();
  const sources =
    home?.videoSectionSources?.length && home.videoSectionSources.length > 0
      ? home.videoSectionSources
      : [FALLBACK_VIDEO];
  const [clipIndex, setClipIndex] = useState(0);

  useEffect(() => {
    if (sources.length <= 1) return;
    const t = setInterval(() => {
      setClipIndex((i) => (i + 1) % sources.length);
    }, ROTATE_MS);
    return () => clearInterval(t);
  }, [sources.length]);

  useEffect(() => {
    setClipIndex((i) => (sources.length ? Math.min(i, sources.length - 1) : 0));
  }, [sources.length]);

  useEffect(() => {
    const ticker = tickerRef.current;
    if (!ticker) return;

    let scrollAmount = 0;
    let frameId: number;

    const animate = () => {
      scrollAmount += 0.5;
      if (scrollAmount >= ticker.scrollWidth / 2) {
        scrollAmount = 0;
      }
      ticker.style.transform = `translateX(-${scrollAmount}px)`;
      frameId = requestAnimationFrame(animate);
    };

    animate();
    return () => cancelAnimationFrame(frameId);
  }, []);

  const activeSrc = sources[clipIndex] ?? FALLBACK_VIDEO;

  return (
    <section className="relative w-full h-[50vh] sm:h-[55vh] md:h-[65vh] lg:h-[75vh] overflow-hidden">

      {/* Gold top border accent */}
      <div className="absolute top-0 left-0 right-0 h-px bg-secondary/30 z-20" />

      {/* VIDEO BACKGROUND */}
      <video
        key={activeSrc}
        autoPlay
        muted
        loop
        playsInline
        className="absolute inset-0 w-full h-full object-cover"
      >
        <source src={activeSrc} type="video/mp4" />
      </video>

      {/* OVERLAY */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/30 to-black/20" />
      <div className="absolute inset-0 bg-gradient-to-r from-black/20 to-transparent" />

      {/* Gold corner decorations */}
      <svg className="absolute top-4 left-4 z-10 w-12 h-12 pointer-events-none" viewBox="0 0 48 48" fill="none">
        <path d="M0 0h48v1H1v47H0V0z" stroke="var(--color-secondary)" strokeWidth="0.5" opacity="0.3" />
        <path d="M4 4h12v1H5v11H4V4z" stroke="var(--color-secondary)" strokeWidth="0.5" opacity="0.4" />
      </svg>
      <svg className="absolute top-4 right-4 z-10 w-12 h-12 pointer-events-none" viewBox="0 0 48 48" fill="none">
        <path d="M48 0H0v1h47v47h1V0z" stroke="var(--color-secondary)" strokeWidth="0.5" opacity="0.3" />
        <path d="M44 4H32v1h11v11h1V4z" stroke="var(--color-secondary)" strokeWidth="0.5" opacity="0.4" />
      </svg>

      {/* CONTENT */}
      <div className="relative z-10 flex flex-col items-center justify-center text-center h-full px-5 sm:px-6 pt-8 pb-20 md:pb-24">

        <div className="w-8 h-px bg-secondary/60 mb-5" />

        <p className="text-white/90 text-[10px] sm:text-xs md:text-sm lg:text-base tracking-[0.25em] uppercase mb-4">
          Everyone is Loving
        </p>

        <h1 className="heading-font text-white text-4xl md:text-6xl lg:text-7xl leading-[1.05] mb-4 tracking-wide">
          Make{" "}
          <span className="italic relative inline-block">
            her
            <span className="absolute left-0 bottom-0 w-full h-[1px] bg-secondary"></span>
          </span>{" "}
          Day
        </h1>

        <p className="text-white text-xs sm:text-sm md:text-base max-w-[320px] sm:max-w-md md:max-w-xl leading-relaxed mb-8">
          Shop our best-selling collection and discover the favorites everyone
          is raving about!
        </p>

        <Link href="/shop" className="blob-btn text-[10px] sm:text-xs md:text-sm lg:text-base tracking-[0.15em] px-6 py-2.5 md:px-8 md:py-3 lg:px-10 lg:py-4">
          <span>Shop Now</span>
        </Link>
      </div>

      {/* TICKER */}
      <div className="absolute bottom-0 w-full bg-gradient-to-r from-[#2a1a0a] via-secondary to-[#2a1a0a] py-3 md:py-3.5 overflow-hidden">
        <div className="absolute left-0 top-0 bottom-0 w-12 bg-gradient-to-r from-[#2a1a0a] to-transparent z-10 pointer-events-none" />
        <div className="absolute right-0 top-0 bottom-0 w-12 bg-gradient-to-l from-[#2a1a0a] to-transparent z-10 pointer-events-none" />
        <div
          ref={tickerRef}
          className="flex whitespace-nowrap text-white/90 text-[11px] md:text-xs tracking-[0.08em] font-medium will-change-transform"
        >
          {[...Array(2)].map((_, i) => (
            <div key={i} className="flex items-center">
              <span className="mx-5 md:mx-8">✦ Timeless pieces to treasure forever</span>
              <span className="mx-5 md:mx-8">✦ Ethical sourcing and manufacturing</span>
              <span className="mx-5 md:mx-8">✦ Sustainable heirlooms</span>
              <span className="mx-5 md:mx-8">✦ Hallmarked purity guaranteed</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
