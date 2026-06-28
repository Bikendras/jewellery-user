"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGetHomeContentQuery } from "@/features/home/homeApi";
import { Star, ChevronLeft, ChevronRight, Quote } from "lucide-react";

gsap.registerPlugin(ScrollTrigger);

type TestimonialItem = { quote: string; name: string; title: string };

type HomeCache = {
  testimonials?: TestimonialItem[];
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

export default function TestimonialsSection() {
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
  const testimonials: TestimonialItem[] = effectiveHome?.testimonials ?? [];

  const [index, setIndex] = useState(0);

  const next = () => setIndex((i) => (i + 1) % testimonials.length);
  const prev = () => setIndex((i) => (i - 1 + testimonials.length) % testimonials.length);

  const sectionRef = useRef(null);
  const contentRef = useRef(null);

  useEffect(() => {
    if (testimonials.length === 0) return;
    const ctx = gsap.context(() => {
      gsap.from(contentRef.current, {
        opacity: 0,
        y: 60,
        duration: 1,
        ease: "power3.out",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 85%",
          once: true,
        },
      });
    }, sectionRef);
    return () => ctx.revert();
  }, [testimonials.length]);

  const showSkeleton = (isLoading || isFetching) && testimonials.length === 0;
  if (!showSkeleton && testimonials.length === 0) return null;

  const current = testimonials[index];

  return (
    <section ref={sectionRef} className="w-full bg-bg py-16 md:py-24 overflow-hidden">
      <div className="mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl">
        <div ref={contentRef}>
          <div className="text-center mb-10">
            <p className="text-xs tracking-[0.25em] text-secondary mb-4">
              WHAT OUR CUSTOMERS SAY
            </p>
            <h2 className="heading-font text-3xl md:text-4xl lg:text-5xl text-text-primary leading-tight">
              <span className="text-secondary">Loved</span> by Thousands
            </h2>
            <div className="w-12 h-px bg-secondary/40 mx-auto mt-6" />
          </div>

          {showSkeleton ? (
            <div className="space-y-4 text-center">
              <div className="h-4 w-3/4 bg-[#f0ede8] animate-pulse rounded mx-auto" />
              <div className="h-4 w-1/2 bg-[#f0ede8] animate-pulse rounded mx-auto" />
              <div className="h-3 w-1/4 bg-[#f0ede8] animate-pulse rounded mx-auto mt-8" />
            </div>
          ) : (
            <div className="relative">
              <Quote className="absolute -top-6 -left-2 w-10 h-10 text-secondary/10" />

              <div className="flex items-start gap-4 mb-6 justify-center">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    size={18}
                    className="text-secondary fill-[#C4A35A]"
                  />
                ))}
              </div>

              <blockquote className="text-center">
                <p className="text-lg md:text-xl lg:text-2xl text-text-primary leading-relaxed italic font-light">
                  &ldquo;{current?.quote}&rdquo;
                </p>
              </blockquote>

              <div className="mt-8 text-center">
                <p className="text-sm font-medium text-text-primary">
                  {current?.name}
                </p>
                <p className="text-xs text-text-secondary mt-1">
                  {current?.title}
                </p>
              </div>

              {testimonials.length > 1 && (
                <div className="flex items-center justify-center gap-6 mt-10">
                  <button
                    type="button"
                    onClick={prev}
                    className="p-2 rounded-full border border-secondary/30 text-secondary hover:bg-secondary hover:text-white transition cursor-pointer"
                    aria-label="Previous testimonial"
                  >
                    <ChevronLeft size={18} />
                  </button>

                  <div className="flex gap-2">
                    {testimonials.map((_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setIndex(i)}
                        className={`w-2 h-2 rounded-full transition-all duration-300 ${
                          i === index ? "bg-secondary w-6" : "bg-secondary/30"
                        }`}
                        aria-label={`Go to testimonial ${i + 1}`}
                      />
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={next}
                    className="p-2 rounded-full border border-secondary/30 text-secondary hover:bg-secondary hover:text-white transition cursor-pointer"
                    aria-label="Next testimonial"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
