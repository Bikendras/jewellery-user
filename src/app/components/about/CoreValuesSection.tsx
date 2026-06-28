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

export default function CoreValuesSection() {
  const { data, isLoading } = useGetAboutPageQuery();
  const cv = data?.coreValues;
  const mainSrc = resolveMediaUrl(cv?.mainImage);
  const floatSrc = resolveMediaUrl(cv?.floatingImage);
  const badge = String(cv?.badgeText || "").trim();
  const badgeRing = badge ? `${badge} • ${badge} • ` : "";
  const descriptionHtml = cv?.descriptionHtml?.trim() || "";

  const hasRight = Boolean(
    cv?.title?.trim() || descriptionHtml || cv?.linkText?.trim()
  );

  const sectionRef = useRef<HTMLElement>(null);
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (leftRef.current) {
        gsap.from(leftRef.current, {
          opacity: 0,
          x: -40,
          duration: 1,
          ease: "power3.out",
          scrollTrigger: {
            trigger: leftRef.current,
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
            start: "top 82%",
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

  if (!mainSrc && !floatSrc && !hasRight && !badge) return null;

  const linkInner =
    cv?.linkText?.trim() ? (
      <span className="text-sm border-b border-secondary tracking-widest text-secondary cursor-pointer hover:text-secondary/80 transition">
        {cv.linkText} ↗
      </span>
    ) : null;

  return (
    <section ref={sectionRef} className="bg-main-background py-12 md:py-20 px-6 overflow-hidden">
      <div className="mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-2 gap-8 md:gap-12 items-center">
        {mainSrc || floatSrc ? (
          <div ref={leftRef} className="relative">
            {mainSrc ? (
              <div className="relative bg-[#f0ede8]">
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
                  src={mainSrc}
                  alt=""
                  width={500}
                  height={600}
                  className="object-cover rounded-xl w-full max-w-[400px] md:max-w-[500px] h-auto"
                  unoptimized={mainSrc.startsWith("http")}
                />
              </div>
            ) : null}
            {floatSrc ? (
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                whileInView={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="absolute bottom-[-20px] md:bottom-[-40px] right-[-10px] md:right-[-20px] w-[100px] md:w-[160px] shadow-lg"
              >
                <Image
                  src={floatSrc}
                  alt=""
                  width={160}
                  height={160}
                  className="rounded-xl"
                  unoptimized={floatSrc.startsWith("http")}
                />
              </motion.div>
            ) : null}
          </div>
        ) : (
          <div className="hidden md:block" />
        )}

        {hasRight || badge ? (
          <div ref={rightRef} className="relative mt-8 md:mt-0">
            {badge ? (
              <motion.div
                className="absolute -top-24 md:-top-36 left-0 w-[100px] md:w-[140px] h-[100px] md:h-[140px] flex items-center justify-center"
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 14, ease: "linear" }}
              >
                <svg viewBox="0 0 200 200" className="w-full h-full absolute">
                  <defs>
                    <path
                      id="circlePath"
                      d="M 100, 100 m -70, 0 a 70,70 0 1,1 140,0 a 70,70 0 1,1 -140,0"
                    />
                  </defs>
                  <text fill="#a76e29" fontSize="14" letterSpacing="4" className="uppercase">
                    <textPath href="#circlePath" startOffset="0%">
                      {badgeRing}
                    </textPath>
                  </text>
                </svg>
                <div className="absolute flex items-center justify-center">
                  <span className="text-secondary text-xl rotate-45">↗</span>
                </div>
              </motion.div>
            ) : null}

            {cv?.title?.trim() ? (
              <h2 className="heading-font text-3xl md:text-4xl mb-4 text-text-primary">{cv.title}</h2>
            ) : null}
            <div className="gold-divider mb-5" style={{ justifyContent: "flex-start" }}>
              <span className="diamond" />
            </div>
            {descriptionHtml ? (
              <div
                className="text-text-secondary mb-6 prose prose-sm max-w-none [&_p]:mb-3 leading-relaxed"
                dangerouslySetInnerHTML={{ __html: descriptionHtml }}
              />
            ) : null}
            {cv?.linkUrl?.trim() && linkInner ? (
              <Link href={cv.linkUrl}>{linkInner}</Link>
            ) : (
              linkInner
            )}
          </div>
        ) : null}
      </div>
    </section>
  );
}
