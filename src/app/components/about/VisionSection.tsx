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

export default function VisionSection() {
  const { data, isLoading } = useGetAboutPageQuery();
  const vision = data?.vision;
  const features = Array.isArray(vision?.features)
    ? vision.features.filter((f) => f?.title?.trim() || f?.description?.trim())
    : [];
  const centerSrc = resolveMediaUrl(vision?.centerImage);
  const headingLines = String(vision?.heading || "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const hasLeft = Boolean(
    vision?.label?.trim() || headingLines.length || vision?.linkText?.trim()
  );
  const hasRight = Boolean(
    vision?.rightTitle?.trim() ||
      vision?.rightDescription?.trim() ||
      vision?.featuresHeading?.trim() ||
      features.length
  );

  const sectionRef = useRef<HTMLElement>(null);
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (leftRef.current) {
        gsap.from(leftRef.current.children, {
          opacity: 0,
          y: 40,
          duration: 0.9,
          stagger: 0.12,
          ease: "power3.out",
          scrollTrigger: {
            trigger: leftRef.current,
            start: "top 85%",
            once: true,
          },
        });
      }
      if (imageRef.current) {
        gsap.from(imageRef.current, {
          opacity: 0,
          scale: 0.95,
          duration: 1.2,
          ease: "power3.out",
          scrollTrigger: {
            trigger: imageRef.current,
            start: "top 82%",
            once: true,
          },
        });
      }
      if (rightRef.current) {
        gsap.from(rightRef.current.children, {
          opacity: 0,
          y: 30,
          duration: 0.8,
          stagger: 0.1,
          ease: "power2.out",
          scrollTrigger: {
            trigger: rightRef.current,
            start: "top 85%",
            once: true,
          },
        });
      }
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  if (isLoading) {
    return <section className="bg-main-background py-20 px-6 min-h-[200px] animate-pulse" />;
  }

  if (!hasLeft && !centerSrc && !hasRight) return null;

  const linkInner =
    vision?.linkText?.trim() ? (
      <span className="mt-6 inline-block text-sm tracking-widest border-b border-secondary text-secondary cursor-pointer hover:text-secondary/80 transition">
        {vision.linkText}
      </span>
    ) : null;

  return (
    <section ref={sectionRef} className="bg-main-background py-12 md:py-20 px-6 overflow-hidden">
      <div className="mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-2 xl:grid-cols-3 gap-8 md:gap-8 xl:gap-10 items-start">
        {hasLeft ? (
          <div ref={leftRef}>
            {vision?.label?.trim() ? (
              <p className="text-xs tracking-[3px] text-secondary mb-4">{vision.label}</p>
            ) : null}
            {headingLines.length ? (
              <h2 className="heading-font text-3xl md:text-4xl leading-tight text-text-primary">
                {headingLines.map((line, i) => (
                  <span key={i}>
                    {line}
                    {i < headingLines.length - 1 ? <br /> : null}
                  </span>
                ))}
              </h2>
            ) : null}
            <div className="gold-divider mt-5 mb-4" style={{ justifyContent: "flex-start" }}>
              <span className="diamond" />
            </div>
            {vision?.linkUrl?.trim() && linkInner ? (
              <Link href={vision.linkUrl}>{linkInner}</Link>
            ) : (
              linkInner
            )}
          </div>
        ) : (
          <div className="hidden md:block" />
        )}

        {centerSrc ? (
          <div ref={imageRef} className="relative w-full h-[520px] bg-[#f0ede8] overflow-hidden rounded-xl hidden xl:block xl:order-2">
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
            <Image
              src={centerSrc}
              alt=""
              fill
              className="object-cover"
              unoptimized={centerSrc.startsWith("http")}
            />
          </div>
        ) : (
          <div className="hidden md:block" />
        )}

        {hasRight ? (
          <div ref={rightRef} className="xl:order-3 relative">
            {/* Corner decorations */}
            <svg className="absolute -top-4 -right-4 w-12 h-12 md:w-16 md:h-16 pointer-events-none opacity-60" viewBox="0 0 80 80" fill="none">
              <path d="M80 0H56v2h22v22h2V0z" fill="var(--color-secondary)" opacity="0.3" />
              <path d="M80 0H0v1h79v79h1V0z" fill="var(--color-secondary)" opacity="0.12" />
              <path d="M76 4H62v1.5h14.5V20h1.5V4z" fill="var(--color-secondary)" opacity="0.2" />
            </svg>
            <svg className="absolute -bottom-4 -left-4 w-12 h-12 md:w-16 md:h-16 pointer-events-none opacity-60" viewBox="0 0 80 80" fill="none">
              <path d="M0 80h24v-2H2V56H0v24z" fill="var(--color-secondary)" opacity="0.3" />
              <path d="M0 80V0h1v79h79v1H0z" fill="var(--color-secondary)" opacity="0.12" />
              <path d="M4 76V62h1.5v14.5H20v1.5H4z" fill="var(--color-secondary)" opacity="0.2" />
            </svg>
            {vision?.rightTitle?.trim() ? (
              <h3 className="text-xl md:text-2xl font-semibold mb-3 text-text-primary">{vision.rightTitle}</h3>
            ) : null}
            <div className="gold-divider mb-5" style={{ justifyContent: "flex-start" }}>
              <span className="diamond" />
            </div>
            {vision?.rightDescription?.trim() ? (
              <p className="text-text-secondary mb-6 whitespace-pre-line leading-relaxed">{vision.rightDescription}</p>
            ) : null}
            {vision?.featuresHeading?.trim() ? (
              <h4 className="text-lg md:text-xl font-semibold mb-4 text-text-primary">{vision.featuresHeading}</h4>
            ) : null}
            {features.length ? (
              <ul className="space-y-4">
                {features.map((f, i) => (
                  <li key={i} className="flex items-start gap-3 p-3 rounded-lg bg-secondary/5 border border-secondary/10">
                    <span className="w-2 h-2 rounded-full bg-secondary mt-2 shrink-0" />
                    <span className="text-sm text-text-secondary leading-relaxed">
                      <span className="font-semibold text-text-primary">{f.title}</span>
                      {f.description ? (
                        <span className="text-text-secondary"> — {f.description}</span>
                      ) : ""}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : (
          <div className="hidden md:block" />
        )}
      </div>
    </section>
  );
}
