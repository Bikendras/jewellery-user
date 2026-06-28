"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGetHomeContentQuery } from "@/features/home/homeApi";

gsap.registerPlugin(ScrollTrigger);

type BrandItem = { name: string; image: string };

type HomeCache = {
  brands?: BrandItem[];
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

export default function BrandsShowcase() {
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
  const brands: BrandItem[] = effectiveHome?.brands ?? [];

  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = trackRef.current;
    if (!el || brands.length === 0) return;

    const ctx = gsap.context(() => {
      const totalWidth = el.scrollWidth / 2;

      if (headingRef.current) {
        gsap.from(headingRef.current.children, {
          opacity: 0,
          y: 30,
          duration: 0.8,
          stagger: 0.12,
          ease: "power3.out",
          scrollTrigger: {
            trigger: headingRef.current,
            start: "top 90%",
            once: true,
          },
        });
      }

      gsap.to(el, {
        x: -totalWidth,
        duration: brands.length * 4,
        ease: "none",
        repeat: -1,
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [brands]);

  const showSkeleton = (isLoading || isFetching) && brands.length === 0;
  if (!showSkeleton && brands.length === 0) return null;

  const doubled = [...brands, ...brands];

  return (
    <section ref={sectionRef} className="w-full bg-main-background pt-10 md:pt-16 pb-12 md:pb-20 overflow-hidden">
      <div className="mx-auto px-4 sm:px-6 lg:px-8">
        <div ref={headingRef} className="text-center mb-8 md:mb-10">
          <p className="text-secondary text-[10px] md:text-xs tracking-[0.25em] uppercase mb-3">
            As Seen In
          </p>
          <div className="gold-divider">
            <span className="diamond" />
          </div>
        </div>
      </div>

      {showSkeleton ? (
        <div className="flex gap-10 justify-center">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="w-28 h-10 bg-[#f0ede8] animate-pulse rounded" />
          ))}
        </div>
      ) : (
        <div className="relative overflow-hidden">
          <div className="absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-main-background to-transparent z-10 pointer-events-none" />
          <div className="absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-main-background to-transparent z-10 pointer-events-none" />

          <div
            ref={trackRef}
            className="flex gap-16 md:gap-20 items-center"
          >
            {doubled.map((brand, i) => (
              <div
                key={`${brand.name}-${i}`}
                className="flex-shrink-0 flex items-center justify-center"
                style={{ width: 140 }}
              >
                <div className="relative h-8 md:h-10 w-full opacity-40 grayscale hover:opacity-80 hover:grayscale-0 transition-all duration-700">
                  <Image
                    src={brand.image}
                    alt={brand.name}
                    fill
                    className="object-contain rounded-xl"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
