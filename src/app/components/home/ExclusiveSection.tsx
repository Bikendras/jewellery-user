"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGetHomeContentQuery } from "@/features/home/homeApi";
import { useRouter } from "next/navigation";

gsap.registerPlugin(ScrollTrigger);

const fallbackImg1 = "/images/home/exclusive3.png";
const fallbackImg2 = "/images/home/exclusive4.png";

type HomeCache = {
  featured?: { image?: string; name?: string }[];
  premium?: { image?: string; name?: string }[];
};

function readHomeCache(): HomeCache | null {
  try {
    const raw =
      typeof window !== "undefined"
        ? window.localStorage.getItem("homeContentCache")
        : null;

    if (!raw) return null;

    return JSON.parse(raw) as HomeCache;
  } catch {
    return null;
  }
}

const staticCards = [
  {
    subtitle: "EVERYDAY ELEGANCE",
    title: "Beaming Hearts",
    image: fallbackImg1,
    description: "designed for the moments that matter most",
  },
  {
    subtitle: "RESTOCKED FAVOURITES",
    title: "Bestselling Designs",
    image: fallbackImg2,
    description: "our most coveted pieces, back by popular demand",
  },
];

export default function ExclusiveSection() {
  const { data: homeData, isLoading, isFetching } =
    useGetHomeContentQuery();

  const [cachedHome, setCachedHome] = useState<HomeCache | null>(null);

  useEffect(() => {
    setCachedHome(readHomeCache());
  }, []);

  useEffect(() => {
    if (!homeData) return;

    try {
      window.localStorage.setItem(
        "homeContentCache",
        JSON.stringify(homeData)
      );
    } catch {
      //
    }
  }, [homeData]);

  const effectiveHome = (homeData ?? cachedHome) as HomeCache | null;

  const featured: any[] = effectiveHome?.featured ?? [];
  const premium: any[] = effectiveHome?.premium ?? [];
  const router = useRouter();

  const resolvedCards = [
    {
      image:
        featured[0]?.image ||
        premium[0]?.image ||
        staticCards[0].image,

      title:
        featured[0]?.name ||
        premium[0]?.name ||
        staticCards[0].title,

      subtitle: staticCards[0].subtitle,
      description: staticCards[0].description,
      seo: featured[0]?.seo ||
        premium[0]?.seo,
    },

    {
      image:
        featured[1]?.image ||
        premium[1]?.image ||
        staticCards[1].image,

      title:
        featured[1]?.name ||
        premium[1]?.name ||
        staticCards[1].title,

      subtitle: staticCards[1].subtitle,
      description: staticCards[1].description,
      seo: featured[1]?.seo ||
        premium[1]?.seo,
    },
  ];

  const sectionRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);

  const cardRefs = useRef<HTMLDivElement[]>([]);
  const contentRefs = useRef<HTMLDivElement[]>([]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // HEADING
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

      // CARDS
      gsap.from(cardRefs.current, {
        opacity: 0,
        y: 90,
        scale: 0.96,
        duration: 1.2,
        stagger: 0.18,
        ease: "power4.out",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 82%",
          once: true,
        },
      });

      // CONTENT
      contentRefs.current.forEach((content) => {
        const items = content.children;

        gsap.from(items, {
          opacity: 0,
          y: 24,
          duration: 0.8,
          stagger: 0.1,
          delay: 0.2,
          ease: "power3.out",
          scrollTrigger: {
            trigger: content,
            start: "top 90%",
            once: true,
          },
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const showSkeleton =
    (isLoading || isFetching) && !effectiveHome;

  if (!showSkeleton && resolvedCards.every((c) => !c.image))
    return null;

  const handleGoToProductDetail = (seo: String)=>{
    router.push(`/product-details?id=${seo || ""}`)
  }

  return (
    <section
      ref={sectionRef}
      className="w-full py-16 md:py-16 bg-main-background overflow-hidden"
    >
      <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-10 rounded-xl">
        {/* HEADING */}
        <div
          ref={headingRef}
          className="text-center mb-12 md:mb-20"
        >
          <p className="text-secondary text-[10px] md:text-xs tracking-[0.32em] uppercase mb-4">
            Curated Collection
          </p>

          <h2 className="heading-font text-4xl md:text-6xl lg:text-7xl text-text-primary tracking-[-0.03em] leading-[0.95]">
            The Exclusive Edit
          </h2>

          {/* PREMIUM DIVIDER */}
          <div className="flex items-center justify-center gap-4 mt-6 mb-5">
            <span className="h-px w-14 bg-gradient-to-r from-transparent via-[#C8A46A] to-[#C8A46A]" />

            <span className="w-2.5 h-2.5 rotate-45 border border-secondary/50 bg-white/40 backdrop-blur-sm" />

            <span className="h-px w-14 bg-gradient-to-l from-transparent via-[#C8A46A] to-[#C8A46A]" />
          </div>

          <p className="text-sm md:text-base text-text-secondary max-w-xl mx-auto leading-relaxed">
            Handpicked treasures that celebrate heritage,
            craftsmanship, and timeless beauty
          </p>
        </div>

        {showSkeleton ? (
          <div className="grid grid-cols-1 md:grid-cols-[1.1fr_0.9fr] gap-5 md:gap-7">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="h-[500px] md:h-[620px] bg-[#f0ede8] animate-pulse rounded-xl"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-[1.1fr_0.9fr] gap-5 md:gap-7">
            {resolvedCards.map((card, i) => (
              <div
                key={i}
                ref={(el) => {
                  if (el) cardRefs.current[i] = el;
                }}
                className="group relative overflow-hidden h-[500px] sm:h-[540px] md:h-[620px] bg-[#f0ede8] rounded-xl"
              >
                {/* IMAGE */}
                <div className="absolute inset-0 overflow-hidden rounded-xl">
                  <Image
                    src={card.image}
                    alt={card.title}
                    fill
                    priority={i === 0}
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover rounded-xl scale-[1.01] transition duration-[2500ms] ease-out group-hover:scale-[1.06]"
                  />
                </div>

                {/* OVERLAY */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 via-40% to-transparent" />

                <div className="absolute inset-0 bg-gradient-to-r from-black/10 to-transparent pointer-events-none" />

                {/* TOP BADGE */}
                <div className="absolute top-6 left-6 md:top-8 md:left-8 z-20">
                  <span className="border border-white bg-white/10 backdrop-blur-md px-5 py-2 text-[10px] tracking-[0.28em] uppercase text-white rounded-xl">
                    Limited Edition
                  </span>
                </div>

                {/* CONTENT */}
                <div
                  ref={(el) => {
                    if (el) contentRefs.current[i] = el;
                  }}
                  className="absolute inset-x-0 bottom-0 z-20 p-6 sm:p-8 md:p-10 lg:p-14"
                >
                  <div className="max-w-[420px]">
                    <p className="text-white text-[10px] md:text-xs tracking-[0.28em] uppercase mb-3">
                      {card.subtitle}
                    </p>

                    <h3 className="text-white heading-font text-[2rem] sm:text-[2.4rem] md:text-[3rem] lg:text-[3rem] leading-[0.92] tracking-[-0.03em] mb-4">
                      {card.title}
                    </h3>

                    <p className="text-white/70 text-sm md:text-[15px] leading-relaxed mb-7 max-w-[320px]">
                      {card.description}
                    </p>

                    <button
                      type="button"
                      className="blob-btn rounded-xl group/btn relative overflow-hidden border border-secondary/50 px-7 py-2.5"
                    >
                      <span className="absolute" />

                      <span className="relative z-10" onClick={()=> handleGoToProductDetail(card.seo)}>
                        Shop The Collection
                      </span>
                    </button>
                  </div>
                </div>

                {/* LUXURY GLOW */}
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition duration-700 pointer-events-none">
                  <div className="absolute -inset-[30%] bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.12),transparent_60%)]" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}