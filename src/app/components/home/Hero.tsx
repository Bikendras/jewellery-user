"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import gsap from "gsap";
import { useGetHomeContentQuery } from "@/features/home/homeApi";
import Link from "next/link";
import HeroSplitPanel from "./HeroSplitPanel";

function VideoPanel({ mediaSrc, isActive, onAnimateIn }: {
  mediaSrc: string;
  isActive: boolean;
  onAnimateIn?: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const calledRef = useRef(false);

  useEffect(() => {
    if (!isActive) return;
    calledRef.current = false;

    const el = videoRef.current;
    if (!el) return;

    gsap.fromTo(el,
      { opacity: 0, scale: 1.08 },
      {
        opacity: 1,
        scale: 1,
        duration: 1.4,
        ease: "power4.out",
        onComplete: () => {
          if (!calledRef.current) {
            calledRef.current = true;
            onAnimateIn?.();
          }
        },
      },
    );
  }, [isActive, mediaSrc, onAnimateIn]);

  return (
    <video
      ref={videoRef}
      src={mediaSrc}
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      className="absolute inset-0 w-full h-full object-cover"
    />
  );
}

type HeroSlide = {
  type: "image" | "video";
  mediaSrc: string;
  subTitle: string;
  title: string;
  desc: string;
  contentClass: string;
};

type HomeCache = {
  heroCarouselMedia?: Array<{
    type: "image" | "video";
    src: string;
    subTitle: string;
    title: string;
    desc: string;
    contentClass: string;
  }>;
};

function readHomeCache(): HomeCache | null {
  try {
    const raw =
      typeof window !== "undefined" ? window.localStorage.getItem("homeContentCache") : null;
    if (!raw) return null;
    return JSON.parse(raw) as HomeCache;
  } catch {
    return null;
  }
}

export default function Hero() {
  const [current, setCurrent] = useState(0);
  const [textReady, setTextReady] = useState(false);
  const contentRef = useRef(null);
  const subtitleRef = useRef(null);
  const titleRef = useRef(null);
  const descRef = useRef(null);
  const ctaRef = useRef(null);
  const progressRef = useRef(null);
  const textTlRef = useRef<gsap.core.Timeline | null>(null);
  const { data: home, isLoading, isFetching } = useGetHomeContentQuery();
  const [cachedHome, setCachedHome] = useState<HomeCache | null>(null);

  useEffect(() => {
    setCachedHome(readHomeCache());
  }, []);

  useEffect(() => {
    if (!home) return;
    try {
      window.localStorage.setItem("homeContentCache", JSON.stringify(home));
    } catch {
      // ignore
    }
  }, [home]);

  const effectiveHome = (home ?? cachedHome) as HomeCache | null;

  const slides = useMemo((): HeroSlide[] => {
    const list = effectiveHome?.heroCarouselMedia ?? [];
    return list.map((item) => ({
      type: item.type,
      mediaSrc: item.src,
      subTitle: item.subTitle,
      title: item.title,
      desc: item.desc,
      contentClass: item.contentClass,
    }));
  }, [effectiveHome?.heroCarouselMedia]);

  const slideCount = slides.length;

  const isPlaceholder =
    (isLoading || isFetching) && (effectiveHome?.heroCarouselMedia?.length ?? 0) === 0;

  // AUTO SLIDE
  useEffect(() => {
    if (slideCount < 1) return;
    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % slideCount);
    }, 5000);

    return () => clearInterval(interval);
  }, [slideCount]);

  useEffect(() => {
    if (slideCount < 1) return;
    setCurrent((c) => (c >= slideCount ? 0 : c));
  }, [slideCount]);

  // Reset textReady on slide change
  useEffect(() => {
    setTextReady(false);
  }, [current]);

  // TEXT ANIMATION — runs when textReady becomes true (after panels animate in)
  useEffect(() => {
    if (!textReady) return;

    if (textTlRef.current) {
      textTlRef.current.kill();
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline();
      textTlRef.current = tl;

      const items: (HTMLElement | null)[] = [
        subtitleRef.current,
        titleRef.current,
        descRef.current,
        ctaRef.current,
      ].filter(Boolean);

      tl.fromTo(
        items,
        { y: 50, opacity: 0, scale: 0.96 },
        {
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 0.9,
          stagger: 0.12,
          ease: "power3.out",
        },
      );
    }, contentRef);

    return () => ctx.revert();
  }, [textReady]);

  // PROGRESS BAR ANIMATION
  useEffect(() => {
    if (!progressRef.current) return;

    gsap.fromTo(
      progressRef.current,
      { width: "0%" },
      { width: "100%", duration: 5, ease: "linear" },
    );
  }, [current]);

  const handleNext = useCallback(() => {
    if (slideCount < 1) return;
    setCurrent((prev) => (prev + 1) % slideCount);
  }, [slideCount]);

  const handlePrev = useCallback(() => {
    if (slideCount < 1) return;
    setCurrent((prev) => (prev - 1 + slideCount) % slideCount);
  }, [slideCount]);

  const handlePanelAnimateIn = useCallback(() => {
    setTextReady(true);
  }, []);

  if (slideCount < 1) {
    if (isLoading || isFetching) {
      return (
        <section className="w-full h-[80vh] md:min-h-screen overflow-hidden relative">
          <div className="absolute inset-0 bg-black/10 animate-pulse" />
          <div className="absolute inset-0 bg-black/20" />
        </section>
      );
    }
    return null;
  }

  const active = slides[current];

  return (
    <section className="w-full h-[80vh] md:h-[65vh] overflow-hidden relative">
      {/* SLIDES */}
      {slides.map((slide, index) => (
        <div
          key={`${index}-${slide.mediaSrc}`}
          className={`absolute inset-0 transition-opacity duration-1000 ${
            index === current ? "opacity-100 z-10" : "opacity-0"
          }`}
        >
          {slide.type === "image" && slide.mediaSrc && (
            <HeroSplitPanel
              mediaSrc={slide.mediaSrc}
              type="image"
              isActive={index === current}
              onAnimateIn={index === current ? handlePanelAnimateIn : undefined}
            />
          )}

          {slide.type === "video" && slide.mediaSrc && (
            <VideoPanel
              mediaSrc={slide.mediaSrc}
              isActive={index === current}
              onAnimateIn={index === current ? handlePanelAnimateIn : undefined}
            />
          )}

          <div className="absolute inset-0 bg-black/20" />
        </div>
      ))}

      {/* CONTENT */}
      <div className="absolute bottom-30 md:bottom-44 left-0 w-full z-20">
        <div className="mx-auto px-4 sm:px-6 lg:px-8">
          <div ref={contentRef} className={`flex flex-col ${active.contentClass} text-white`}>
            <div className="max-w-md md:max-w-2xl">
              {active.subTitle.trim() ? (
                <h1
                  ref={subtitleRef}
                  className="text-xs md:text-xs md:mb-6 mb-2 font-semibold tracking-[3px] whitespace-pre-line ml-2 opacity-0"
                >
                  {active.subTitle}
                </h1>
              ) : null}
              {active.title.trim() ? (
                <h1
                  ref={titleRef}
                  className="heading-font font-semibold text-2xl md:text-3xl italic md:mb-6 mb-2 whitespace-pre-line opacity-0"
                >
                  {active.title}
                </h1>
              ) : null}
              {active.desc.trim() ? (
                <p
                  ref={descRef}
                  className="body-font text-base md:mb-6 mb-2 opacity-0"
                >
                  {active.desc}
                </p>
              ) : null}

              <div ref={ctaRef} className="opacity-0">
                <Link href="/shop" className="blob-btn inline-block cursor-pointer px-8 py-3">
                  Shop Now
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ARROWS */}
      <div className="flex absolute bottom-6 left-6 z-30 hidden md:flex gap-2">
        <button
          type="button"
          onClick={handlePrev}
          className="bg-white hover:bg-white/40 p-3 rounded-full text-secondary"
        >
          <ChevronLeft />
        </button>

        <button
          type="button"
          onClick={handleNext}
          className="bg-white hover:bg-white/40 p-3 rounded-full text-secondary"
        >
          <ChevronRight />
        </button>
      </div>

      {/* PROGRESS + COUNTER */}
      <div className="absolute bottom-6 right-6 z-30 w-[120px]">
        {!isPlaceholder ? (
          <div className="text-white text-sm mb-1 text-right">
            {current + 1}/{slideCount}
          </div>
        ) : null}

        <div className="w-full h-[2px] bg-white/30">
          <div ref={progressRef} className="h-full bg-white" />
        </div>
      </div>
    </section>
  );
}
