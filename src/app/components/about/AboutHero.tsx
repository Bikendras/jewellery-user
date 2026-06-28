"use client";

import { useRef } from "react";
import Image from "next/image";
import AboutHeroContent from "./AboutHeroContent";
import useGsapReveal from "@/hooks/useGsapReveal";
import { useGetAboutPageQuery } from "@/features/about/aboutApi";
import { resolveMediaUrl } from "@/lib/mediaUrl";

export default function AboutHero() {
  const sectionRef = useRef(null);
  const { data, isLoading } = useGetAboutPageQuery();
  const hero = data?.hero;
  const bgSrc = resolveMediaUrl(hero?.backgroundImage);
  const hasText = Boolean(
    hero?.eyebrow?.trim() ||
      hero?.titleBefore?.trim() ||
      hero?.titleHighlight?.trim() ||
      hero?.description?.trim()
  );

  useGsapReveal(sectionRef);

  if (isLoading) {
    return (
      <section className="relative w-full min-h-[40vh] bg-[#1C1F1F]/10 animate-pulse" />
    );
  }

  if (!bgSrc && !hasText) return null;

  return (
    <section
      ref={sectionRef}
      className="relative w-full min-h-[80vh] md:min-h-screen flex items-center justify-center overflow-hidden bg-[#1C1F1F]"
    >
      {bgSrc ? (
        <div className="absolute inset-0">
          <Image
            src={bgSrc}
            alt="Luxury Jewellery"
            fill
            priority
            sizes="100vw"
            className="object-cover rounded-xl object-[65%_center] md:object-center scale-[1.02]"
            unoptimized={bgSrc.startsWith("http")}
          />
        </div>
      ) : null}

      <div className="absolute inset-0 bg-[#1C1F1F]/40" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#1C1F1F]/70 via-[#1C1F1F]/20 via-40% to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#1C1F1F]/30 to-transparent" />

      {/* Gold corner ornaments */}
      <svg className="absolute top-0 left-0 z-20 w-24 h-24 md:w-32 md:h-32 pointer-events-none" viewBox="0 0 120 120" fill="none">
        <path d="M0 0h30v2H2v28H0V0z" fill="#C8A46A" opacity="0.4" />
        <path d="M0 0h120v1H1v119H0V0z" fill="#C8A46A" opacity="0.2" />
        <path d="M6 6h18v2H8v16H6V6z" fill="#C8A46A" opacity="0.3" />
      </svg>
      <svg className="absolute top-0 right-0 z-20 w-24 h-24 md:w-32 md:h-32 pointer-events-none" viewBox="0 0 120 120" fill="none">
        <path d="M120 0H90v2h28v28h2V0z" fill="#C8A46A" opacity="0.4" />
        <path d="M120 0H0v1h119v119h1V0z" fill="#C8A46A" opacity="0.2" />
        <path d="M114 6H96v2h16v16h2V6z" fill="#C8A46A" opacity="0.3" />
      </svg>
      <svg className="absolute bottom-0 left-0 z-20 w-24 h-24 md:w-32 md:h-32 pointer-events-none" viewBox="0 0 120 120" fill="none">
        <path d="M0 120h30v-2H2V90H0v30z" fill="#C8A46A" opacity="0.4" />
        <path d="M0 120V0h1v119h119v1H0z" fill="#C8A46A" opacity="0.2" />
        <path d="M6 114V96h2v16h16v2H6z" fill="#C8A46A" opacity="0.3" />
      </svg>
      <svg className="absolute bottom-0 right-0 z-20 w-24 h-24 md:w-32 md:h-32 pointer-events-none" viewBox="0 0 120 120" fill="none">
        <path d="M120 120H90v-2h28V90h2v30z" fill="#C8A46A" opacity="0.4" />
        <path d="M120 120V0h-1v119H0v1h120z" fill="#C8A46A" opacity="0.2" />
        <path d="M114 114V96h-2v16H96v2h18z" fill="#C8A46A" opacity="0.3" />
      </svg>

      {hasText ? (
        <div className="relative z-10 w-full flex justify-center px-4">
          <AboutHeroContent
            eyebrow={hero?.eyebrow?.trim() || ""}
            titleBefore={hero?.titleBefore?.trim() || ""}
            titleHighlight={hero?.titleHighlight?.trim() || ""}
            description={hero?.description?.trim() || ""}
          />
        </div>
      ) : null}
    </section>
  );
}
