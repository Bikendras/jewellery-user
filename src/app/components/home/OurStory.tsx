"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGetHomeContentQuery } from "@/features/home/homeApi";

gsap.registerPlugin(ScrollTrigger);

type StatItem = { label: string; value: string };
type HighlightItem = { title: string; category: string; url: string; image: string };

type HomeCache = {
  ourStory?: {
    title?: string;
    subtitle?: string;
    story?: string;
    image?: string;
    images?: string[];
    stats?: StatItem[];
    highlights?: HighlightItem[];
  } | null;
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

function extractPullQuote(story: string): string {
  const sentences = story.split(/[.!?]+/).filter(Boolean);
  const candidate = sentences[0] || story;
  return candidate.length > 120 ? candidate.slice(0, 117) + "..." : candidate;
}

export default function OurStory() {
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
  const apiStory = effectiveHome?.ourStory ?? null;
  const storyImages = (apiStory?.images ?? []).map((x) => String(x).trim()).filter(Boolean);
  const heroImage = storyImages[0] || (apiStory?.image ? String(apiStory.image).trim() : "");
  const floatLeft = storyImages[1] || "";
  const floatRight = storyImages[2] || "";
  const stats = apiStory?.stats ?? [];
  const highlights = apiStory?.highlights ?? [];
  const storyText = apiStory?.story ? String(apiStory.story) : "";
  const pullQuote = storyText ? extractPullQuote(storyText) : "";
  const showSkeleton = (isLoading || isFetching) && !apiStory;

  const sectionRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);
  const highlightsRef = useRef<HTMLDivElement>(null);
  const quoteRef = useRef<HTMLDivElement>(null);
  const floatingRef = useRef<HTMLDivElement[]>([]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 80%",
          once: true,
        },
      });

      tl.from(imgRef.current, {
        opacity: 0,
        y: 80,
        duration: 1,
        ease: "power3.out",
      });

      tl.from(
        textRef.current,
        { opacity: 0, y: 60, duration: 1, ease: "power3.out" },
        "-=0.5",
      );

      if (quoteRef.current) {
        tl.from(
          quoteRef.current,
          { opacity: 0, x: -20, duration: 0.8, ease: "power2.out" },
          "-=0.3",
        );
      }

      if (statsRef.current) {
        tl.from(
          statsRef.current.children,
          { opacity: 0, y: 30, duration: 0.7, stagger: 0.12, ease: "power2.out" },
          "-=0.2",
        );
      }

      if (highlightsRef.current) {
        tl.from(
          highlightsRef.current.children,
          { opacity: 0, y: 30, duration: 0.7, stagger: 0.15, ease: "power2.out" },
          "-=0.1",
        );
      }

      gsap.from(floatingRef.current, {
        opacity: 0,
        y: 40,
        duration: 1,
        stagger: 0.25,
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 70%",
          once: true,
        },
      });

      gsap.to(floatingRef.current, {
        y: -8,
        repeat: -1,
        yoyo: true,
        duration: 3,
        ease: "sine.inOut",
        stagger: 0.5,
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative w-full py-16 md:py-16 overflow-hidden bg-main-background"
    >
      <div className="mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:grid lg:grid-cols-2 gap-10 lg:gap-14 items-start">

        {/* LEFT — Hero Image */}
        <div ref={imgRef} className="relative w-full order-2 lg:order-none h-[420px] md:h-[520px] lg:h-[640px] rounded-xl overflow-hidden">
          <div className="absolute inset-0 border border-secondary/20 z-10 pointer-events-none" />

          {/* Gold corner ornaments */}
          <svg className="absolute top-0 left-0 z-20 w-16 h-16 md:w-20 md:h-20 pointer-events-none" viewBox="0 0 80 80" fill="none">
            <path d="M0 0h24v2H2v22H0V0z" fill="var(--color-secondary)" opacity="0.3" />
            <path d="M0 0h80v1H1v79H0V0z" fill="var(--color-secondary)" opacity="0.15" />
            <path d="M4 4h14v1.5H5.5V20H4V4z" fill="var(--color-secondary)" opacity="0.25" />
          </svg>
          <svg className="absolute top-0 right-0 z-20 w-16 h-16 md:w-20 md:h-20 pointer-events-none" viewBox="0 0 80 80" fill="none">
            <path d="M80 0H56v2h22v22h2V0z" fill="var(--color-secondary)" opacity="0.3" />
            <path d="M80 0H0v1h79v79h1V0z" fill="var(--color-secondary)" opacity="0.15" />
            <path d="M76 4H62v1.5h14.5V20h1.5V4z" fill="var(--color-secondary)" opacity="0.25" />
          </svg>
          <svg className="absolute bottom-0 left-0 z-20 w-16 h-16 md:w-20 md:h-20 pointer-events-none" viewBox="0 0 80 80" fill="none">
            <path d="M0 80h24v-2H2V56H0v24z" fill="var(--color-secondary)" opacity="0.3" />
            <path d="M0 80V0h1v79h79v1H0z" fill="var(--color-secondary)" opacity="0.15" />
            <path d="M4 76V62h1.5v14.5H20v1.5H4z" fill="var(--color-secondary)" opacity="0.25" />
          </svg>
          <svg className="absolute bottom-0 right-0 z-20 w-16 h-16 md:w-20 md:h-20 pointer-events-none" viewBox="0 0 80 80" fill="none">
            <path d="M80 80H56v-2h22V56h2v24z" fill="var(--color-secondary)" opacity="0.3" />
            <path d="M80 80V0h-1v79H0v1h80z" fill="var(--color-secondary)" opacity="0.15" />
            <path d="M76 76V62h-1.5v14.5H60v1.5h16z" fill="var(--color-secondary)" opacity="0.25" />
          </svg>

          {heroImage ? (
            <Image
              src={heroImage}
              alt="Jewelry story"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover rounded-xl"
              priority
            />
          ) : (
            <div className="absolute inset-0 bg-black/10 animate-pulse rounded-xl" />
          )}
        </div>

        {/* RIGHT — Content */}
        <div ref={textRef} className="relative order-1 lg:order-none">

          {/* Background warmth */}
          <div className="absolute -top-20 -right-20 w-80 h-80 bg-secondary/[0.03] rounded-full blur-3xl pointer-events-none" />

          {/* Heading */}
          <div ref={headingRef} className="mb-8">
            <p className="text-secondary text-[10px] md:text-xs tracking-[0.25em] uppercase mb-3">
              Our Legacy
            </p>
            <h2 className="heading-font text-3xl md:text-4xl lg:text-5xl text-text-primary tracking-wide leading-tight">
              <span className="text-text-secondary">OUR</span> STORY
            </h2>
            <div className="gold-divider mt-4 mb-4" style={{ justifyContent: "flex-start" }}>
              <span className="diamond" />
            </div>
          </div>

          {/* Subtitle */}
          {apiStory?.subtitle ? (
            <p className="text-sm md:text-base tracking-widest text-secondary mb-4 uppercase">
              {String(apiStory.subtitle)}
            </p>
          ) : showSkeleton ?               <div className="h-4 w-48 bg-[#f0ede8] animate-pulse rounded-xl mb-4" /> : null}

          {/* Story */}
          {storyText ? (
            <p className="text-sm md:text-base text-text-secondary max-w-xl leading-relaxed mb-8">
              {storyText}
            </p>
          ) : showSkeleton ? (
            <div className="space-y-2 mb-8">
              <div className="h-3 w-full bg-[#f0ede8] animate-pulse rounded-xl" />
              <div className="h-3 w-5/6 bg-[#f0ede8] animate-pulse rounded-xl" />
              <div className="h-3 w-4/6 bg-[#f0ede8] animate-pulse rounded-xl" />
            </div>
          ) : null}

          {/* Pull Quote */}
          {pullQuote && (
            <div ref={quoteRef} className="border-l-2 border-secondary/40 pl-5 mb-8">
              <p className="heading-font text-base md:text-lg italic text-text-primary/80 leading-relaxed">
                &ldquo;{pullQuote}&rdquo;
              </p>
            </div>
          )}

          {/* Stats */}
          {stats.length > 0 && (
            <div ref={statsRef} className="grid grid-cols-2 gap-4 mb-8">
              {stats.slice(0, 4).map((stat, i) => (
                <div
                  key={i}
                  className="border border-secondary/15 border-t-2 border-t-secondary/40 px-4 py-4 md:px-5 md:py-5 rounded-xl"
                >
                  <p className="heading-font text-xl md:text-2xl lg:text-3xl text-secondary tracking-wide">
                    {stat.value}
                  </p>
                  <p className="text-[10px] md:text-xs text-text-secondary tracking-[0.1em] uppercase mt-1">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Highlights */}
          {highlights.length > 0 && (
            <div ref={highlightsRef} className="flex flex-wrap gap-4 mb-8">
              {highlights.slice(0, 3).map((item, i) => (
                <div
                  key={i}
                  className="group relative overflow-hidden w-[calc(50%-8px)] md:w-[calc(33.33%-11px)] aspect-square rounded-xl"
                >
                  {item.image ? (
                    <Image
                      src={item.image}
                      alt={item.title}
                      fill
                      sizes="(max-width: 768px) 50vw, 16vw"
                      className="object-cover rounded-xl transition duration-700 group-hover:scale-110"
                    />
                  ) : (
                    <div className="absolute inset-0 bg-[#f0ede8]" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-2.5 md:p-3">
                    <p className="text-white/50 text-[7px] md:text-[9px] tracking-[0.15em] uppercase">
                      {item.category}
                    </p>
                    <p className="text-white text-[10px] md:text-xs heading-font leading-tight mt-0.5">
                      {item.title}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* CTA */}
          <Link href="/shop">
            <button
              type="button"
              className="blob-btn rounded-xl text-[10px] md:text-xs tracking-[0.15em] px-6 py-2.5 md:px-8 md:py-3 border border-secondary"
            >
              <span>Explore Collection</span>
            </button>
          </Link>

          {/* Floating Images */}
          {/* {(floatLeft || floatRight) && (
            <div className="relative mt-12 h-[200px] hidden md:block">
              {floatLeft && (
                <div
                  ref={(el: HTMLDivElement | null) => {
                    if (el) floatingRef.current[0] = el;
                  }}
                  className="absolute left-0 -bottom-12"
                >
                  <div className="border border-secondary/20 p-1.5">
                    <Image
                      src={floatLeft}
                      alt=""
                      width={140}
                      height={140}
                      className="w-[100px] md:w-[130px] object-cover"
                    />
                  </div>
                </div>
              )}
              {floatRight && (
                <div
                  ref={(el: HTMLDivElement | null) => {
                    if (el) floatingRef.current[1] = el;
                  }}
                  className="absolute right-20 -top-5 -z-[5]"
                >
                  <div className="border border-secondary/20 p-1.5">
                    <Image
                      src={floatRight}
                      alt=""
                      width={220}
                      height={220}
                      className="w-[150px] md:w-[200px] object-cover"
                    />
                  </div>
                </div>
              )}
            </div>
          )} */}
        </div>
      </div>

      {/* Decorative Lines */}
      <svg
        className="absolute left-0 bottom-40 w-full -z-10 pointer-events-none opacity-40"
        viewBox="0 0 1440 200"
        fill="none"
      >
        <path
          d="M0 150 C400 50 900 200 1440 120"
          stroke="var(--color-secondary)"
          strokeWidth="0.5"
        />
        <path
          d="M0 170 C400 80 900 220 1440 150"
          stroke="var(--color-secondary)"
          strokeWidth="0.5"
        />
      </svg>
    </section>
  );
}
