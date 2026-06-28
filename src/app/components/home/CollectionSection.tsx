"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGetHomeContentQuery } from "@/features/home/homeApi";
import Link from "next/link";

gsap.registerPlugin(ScrollTrigger);

type CategoryTile = { id: string; name: string; image: string; seo?: string };

type HomeCache = {
  categoryTiles?: CategoryTile[];
};

function readHomeCache(): HomeCache | null {
  try {
    const raw = typeof window !== "undefined" ? window.localStorage.getItem("homeContentCache") : null;
    if (!raw) return null;
    return JSON.parse(raw) as HomeCache;
  } catch {
    return null;
  }
}

const ROTATE_MS = 4000;

export default function CollectionsSection() {
  const { data: homeData, isLoading, isFetching } = useGetHomeContentQuery();
  const [cachedHome, setCachedHome] = useState<HomeCache | null>(null);

  useEffect(() => {
    setCachedHome(readHomeCache());
  }, []);

  useEffect(() => {
    if (!homeData) return;
    try {
      window.localStorage.setItem("homeContentCache", JSON.stringify(homeData));
    } catch {
      // ignore
    }
  }, [homeData]);

  const effectiveHome = (homeData ?? cachedHome) as HomeCache | null;
  const tiles = useMemo(() => {
    return (effectiveHome?.categoryTiles ?? []).slice(0, 6);
  }, [effectiveHome?.categoryTiles]);

  const [activeIndex, setActiveIndex] = useState(0);
  const showSkeleton = (isLoading || isFetching) && tiles.length === 0;

  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const progressRef = useRef<HTMLDivElement>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval>>(undefined);

  const goTo = useCallback((i: number) => {
    if (i === activeIndex || !tiles[i]) return;
    setActiveIndex(i);
  }, [activeIndex, tiles]);

  useEffect(() => {
    if (tiles.length <= 1) return;
    intervalRef.current = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % tiles.length);
    }, ROTATE_MS);
    return () => clearInterval(intervalRef.current);
  }, [tiles.length]);

  useEffect(() => {
    if (!tiles.length || !imageRef.current || !contentRef.current) return;

    const imgEl = imageRef.current;
    const contentEl = contentRef.current;

    gsap.timeline()
      .to(imgEl, { opacity: 0, duration: 0.35, ease: "power2.in" })
      .set(imgEl, { backgroundImage: `url(${tiles[activeIndex].image})` })
      .to(imgEl, { opacity: 1, duration: 0.6, ease: "power2.out" }, "+=0.05")
      .fromTo(contentEl.children,
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.5, stagger: 0.08, ease: "power2.out", clearProps: "opacity,transform" },
        "-=0.3",
      );

    if (progressRef.current) {
      gsap.fromTo(progressRef.current,
        { scaleX: 0 },
        { scaleX: 1, duration: ROTATE_MS / 1000, ease: "none", transformOrigin: "left center" },
      );
    }

    thumbRefs.current.forEach((el, i) => {
      if (!el) return;
      gsap.to(el, {
        borderColor: i === activeIndex ? "var(--color-secondary)" : "rgba(167,110,41,0.15)",
        duration: 0.4,
        ease: "power2.out",
      });
    });
  }, [activeIndex, tiles]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (headingRef.current) {
        gsap.from(headingRef.current.children, {
          opacity: 0,
          y: 40,
          duration: 0.9,
          stagger: 0.15,
          ease: "power3.out",
          scrollTrigger: {
            trigger: headingRef.current,
            start: "top 88%",
            once: true,
          },
        });
      }
      if (heroRef.current) {
        gsap.from(heroRef.current, {
          opacity: 0,
          y: 60,
          scale: 0.97,
          duration: 1.2,
          ease: "power4.out",
          scrollTrigger: {
            trigger: heroRef.current,
            start: "top 82%",
            once: true,
          },
        });
      }
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  if (!showSkeleton && tiles.length === 0) return null;

  const current = tiles[activeIndex];

  return (
    <section
      ref={sectionRef}
      className="w-full bg-main-background pt-8 md:pt-14 pb-14 md:pb-28 overflow-hidden"
    >
      <div className="mx-auto px-4 sm:px-6 lg:px-8">

        {/* HEADER */}
        <div ref={headingRef} className="text-center mb-8 md:mb-12">
          <p className="text-secondary text-[10px] md:text-xs tracking-[0.25em] uppercase mb-3">
            Collections
          </p>
          <h2 className="heading-font text-3xl md:text-5xl lg:text-6xl text-text-primary tracking-wide leading-tight">
            Shop by Category
          </h2>
          <div className="gold-divider mt-4 mb-3">
            <span className="diamond" />
          </div>
        </div>

        {showSkeleton ? (
          <div className="flex flex-col lg:flex-row gap-0 lg:gap-4">
            <div className="flex-1 h-[380px] lg:h-[500px] bg-[#f0ede8] animate-pulse rounded-sm" />
            <div className="hidden lg:block w-[280px] xl:w-[320px] h-[500px] bg-[#f0ede8] animate-pulse rounded-sm" />
          </div>
        ) : (
          <div ref={heroRef} className="relative w-full overflow-hidden">
            {/* HERO — flex on desktop */}
            <div className="flex flex-col lg:flex-row h-auto lg:h-[500px] xl:h-[560px]">
              {/* LEFT — Rotating Category */}
              <div className="relative h-[380px] lg:flex-1 lg:h-full overflow-hidden bg-[#f0ede8]">
                {/* Background Image */}
                <div
                  ref={imageRef}
                  className="absolute inset-0 bg-cover bg-center"
                  style={{ backgroundImage: `url(${current?.image || ""})` }}
                />

                {/* Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 via-50% to-black/10" />
                <div className="absolute inset-0 bg-gradient-to-r from-black/30 to-transparent" />

                {/* Gold border frame */}
                <div className="absolute inset-0 border border-secondary/20 z-10 pointer-events-none m-4 md:m-6" />

                {/* Content */}
                <div className="absolute bottom-0 left-0 right-0 z-10 p-6 md:p-10 lg:p-14">
                  <div ref={contentRef}>
                    <div className="w-10 h-px bg-secondary/60 mb-3" />
                    <h3 className="text-white heading-font text-2xl md:text-4xl lg:text-5xl tracking-wide leading-tight max-w-md">
                      {current?.name || ""}
                    </h3>
                    <p className="text-white/50 text-xs tracking-[0.15em] uppercase mt-3 mb-5">
                      Explore the collection
                    </p>
                    <Link
                      href={current?.seo ? `/shop?category=${encodeURIComponent(current.seo)}` : "/shop"}
                      className="blob-btn inline-block text-[10px] md:text-xs tracking-[0.15em] px-6 py-2.5 md:px-8 md:py-3"
                    >
                      <span>Shop Now</span>
                    </Link>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-white/10 z-10">
                  <div
                    ref={progressRef}
                    className="h-full bg-secondary origin-left"
                    style={{ transform: "scaleX(0)" }}
                  />
                </div>
              </div>

              {/* RIGHT — Offer Panel (desktop only) */}
              <div className="hidden lg:flex flex-col justify-center w-[280px] xl:w-[320px] bg-gradient-to-br from-[#2a1a0a] to-[#1a0f05] p-8 xl:p-10 relative overflow-hidden">
                {/* Decorative jewellery vectors — necklace (top-right) */}
                <svg className="absolute -top-4 -right-4 w-32 h-32 xl:w-36 xl:h-36 opacity-[0.12] pointer-events-none" viewBox="0 0 35.35 34.54" fill="none" stroke="var(--color-secondary)" strokeWidth="0.6">
                  <path d="M24.69,22.42c-1.68.55-6.54.83-6.74-1.57.12-1.56,1.39-2.69,2.46-3.69.79-.66,1.66-1.31,2.73-1.42,4.04-.37,5.37,5.25,1.55,6.69h0ZM24.41,21.74c1.61-.71,2.06-2.89.98-4.22-1.2-1.53-3.26-1.11-4.65.06-1.1.81-3.71,3.11-1.83,4.3,1.65.77,3.85.45,5.5-.14h0Z"/>
                  <path d="M19,27.99c-1.01-1.45-2.71-6.01-.46-6.91,1.52-.34,2.98.55,4.25,1.27.86.56,1.74,1.2,2.16,2.2,1.54,3.75-3.45,6.67-5.94,3.44h0ZM19.57,27.53c1.15,1.33,3.36,1.13,4.32-.3,1.11-1.6.11-3.44-1.42-4.43-1.1-.82-4.06-2.64-4.65-.49-.25,1.81.69,3.82,1.74,5.22h0Z"/>
                  <path d="M12.01,24.19c1.09-1.39,4.96-4.35,6.47-2.46.77,1.36.35,3.01.03,4.43-.29.99-.64,2.01-1.47,2.71-3.14,2.57-7.39-1.35-5.03-4.68h0ZM12.61,24.6c-.94,1.49-.1,3.55,1.55,4.05,1.85.59,3.32-.9,3.82-2.65.46-1.29,1.34-4.65-.89-4.59-1.8.29-3.45,1.78-4.48,3.19h0Z"/>
                  <ellipse cx="18.07" cy="10.72" rx="1.68" ry="1.89" strokeWidth="0.8"/>
                  <path d="M35.35.52c-.14,3.94-3.41,6.74-6.71,8.28-7.89,3.52-19.21,3.14-25.62-3.16C1.76,4.27.85,2.47.79.52.78.24.99,0,1.27,0c.28,0,.52.22.52.5-.02,1.66.69,3.3,1.81,4.61,6.06,6.27,17.18,6.66,24.76,3.1,3.01-1.46,6.02-4.16,5.99-7.7-.02-.67,1.02-.68,1,0h0Z"/>
                </svg>

                {/* Earrings (bottom-left) */}
                <svg className="absolute bottom-10 left-5 w-14 h-14 opacity-[0.15] pointer-events-none" viewBox="0 0 32.74 40.99" fill="none" stroke="var(--color-secondary)" strokeWidth="0.7" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="3.97" cy="39.64" r=".89"/>
                  <circle cx=".63" cy="31.39" r=".63"/>
                  <circle cx="16.1" cy="39.01" r=".63"/>
                  <path d="M32.24,35.15c0,2.95-2.46,5.34-5.48,5.34s-5.48-2.39-5.48-5.34,2.46-12.06,5.48-12.06,5.48,9.11,5.48,12.06Z"/>
                  <path d="M29.94,30.08c0,1.71-1.42,3.1-3.18,3.1s-3.18-1.39-3.18-3.1,1.42-6.99,3.18-6.99,3.18,5.28,3.18,6.99Z"/>
                  <ellipse cx="26.76" cy="21.01" rx="2.63" ry="1.82"/>
                  <ellipse cx="26.76" cy="16.31" rx="1.82" ry="2.63"/>
                  <path d="M28.88,7.04c-.54-1.31-1.87-2.01-2.98-1.55-.56.23-.96.71-1.15,1.31-.27.86.11,1.79.8,2.38.46.4,1.03,1.06,1.34,2.02.37,1.2.11,2.18.01,2.48"/>
                  <path d="M18.08,30.3c0,2.95-2.46,5.34-5.48,5.34s-5.48-2.39-5.48-5.34,2.46-12.06,5.48-12.06,5.48,9.11,5.48,12.06Z"/>
                  <path d="M15.77,25.24c0,1.71-1.42,3.1-3.18,3.1s-3.18-1.39-3.18-3.1,1.42-6.99,3.18-6.99,3.18,5.28,3.18,6.99Z"/>
                </svg>

                <div className="absolute -top-10 -right-10 w-32 h-32 bg-secondary/[0.06] rounded-full blur-2xl" />
                <div className="absolute -bottom-10 -left-10 w-32 h-32 bg-white/[0.03] rounded-full blur-2xl" />

                <div className="exclusive-badge mb-5 self-start">Limited Offer</div>

                <h4 className="heading-font text-white text-xl xl:text-2xl tracking-wide leading-tight mb-3">
                  Free <br className="hidden xl:block" />Shipping
                </h4>

                <div className="w-8 h-px bg-secondary/50 mb-3" />

                <p className="text-white text-xs leading-relaxed mb-6">
                  On all prepaid orders above ₹999. Use code <span className="text-secondary tracking-[0.1em]">FREESHIP</span>
                </p>

                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 30.16 35.39" fill="none" stroke="var(--color-secondary)" strokeWidth="0.7" strokeLinecap="round">
                      <circle cx="14.82" cy="23.89" r="11" />
                      <circle cx="14.82" cy="23.89" r="8.03" />
                      <circle cx="14.82" cy="9.89" r="3" />
                      <path d="M20.2,9.39c0,1.93-2.41,3.5-5.38,3.5s-5.38-1.57-5.38-3.5" />
                    </svg>
                    <p className="text-white text-[10px] tracking-[0.08em] uppercase">
                      Hallmarked Jewellery
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 30.16 35.39" fill="none" stroke="var(--color-secondary)" strokeWidth="0.7" strokeLinecap="round">
                      <circle cx="14.82" cy="23.89" r="11" />
                      <circle cx="14.82" cy="23.89" r="8.03" />
                      <circle cx="14.82" cy="9.89" r="3" />
                      <path d="M20.2,9.39c0,1.93-2.41,3.5-5.38,3.5s-5.38-1.57-5.38-3.5" />
                    </svg>
                    <p className="text-white text-[10px] tracking-[0.08em] uppercase">
                      Easy 30-Day Returns
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                   <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 30.16 35.39" fill="none" stroke="var(--color-secondary)" strokeWidth="0.7" strokeLinecap="round">
                      <circle cx="14.82" cy="23.89" r="11" />
                      <circle cx="14.82" cy="23.89" r="8.03" />
                      <circle cx="14.82" cy="9.89" r="3" />
                      <path d="M20.2,9.39c0,1.93-2.41,3.5-5.38,3.5s-5.38-1.57-5.38-3.5" />
                    </svg>
                    <p className="text-white text-[10px] tracking-[0.08em] uppercase">
                      Secure Checkout
                    </p>
                  </div>
                </div>

                <div className="mt-6 pt-5 border-t border-white/5">
                  <p className="text-secondary text-[10px] tracking-[0.2em] uppercase">
                    Trusted by 10K+ Customers
                  </p>
                </div>
              </div>
            </div>

            {/* THUMBNAIL STRIP */}
            <div className="flex gap-2 md:gap-3 mt-3 md:mt-4 overflow-x-auto no-scrollbar pb-1">
              {tiles.map((tile, i) => (
                <button
                  key={tile.id}
                  type="button"
                  ref={(el) => { thumbRefs.current[i] = el; }}
                  onClick={() => goTo(i)}
                  className={`relative flex-shrink-0 w-[60px] h-[60px] md:w-[80px] md:h-[80px] overflow-hidden rounded-xl border-2 transition-all duration-300 cursor-pointer
                    ${i === activeIndex ? "border-secondary" : "border-secondary/15 hover:border-secondary/40"}`}
                >
                  {tile.image ? (
                    <Image
                      src={tile.image}
                      alt={tile.name}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="absolute inset-0 bg-[#f0ede8]" />
                  )}
                  {i === activeIndex && (
                    <div className="absolute inset-0 bg-secondary/10" />
                  )}
                </button>
              ))}
            </div>

            {/* Dots */}
            <div className="flex justify-center gap-2 mt-4 md:hidden">
              {tiles.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => goTo(i)}
                  className={`w-1.5 h-1.5 rounded-full transition-all duration-300 cursor-pointer
                    ${i === activeIndex ? "bg-secondary w-4" : "bg-secondary/30"}`}
                />
              ))}
            </div>
          </div>
        )}

      </div>
    </section>
  );
}
