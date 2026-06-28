"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const Cta = "/images/home/cta.png";

gsap.registerPlugin(ScrollTrigger);

export default function FindYourPiece() {
  const sectionRef = useRef(null);
  const contentRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(contentRef.current, {
        opacity: 0,
        y: 60,
        duration: 1.2,
        ease: "power3.out",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 85%",
        },
      });
    });

    return () => ctx.revert();
  }, []);

  return (
    <section ref={sectionRef} className="relative w-full overflow-hidden">
      {/* BACKGROUND IMAGE */}
      <div className="absolute inset-0 -z-10">
        <Image src={Cta} alt="Jewelry background" fill priority className="object-cover rounded-xl" />

        {/* GRADIENT OVERLAY */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/40 to-black/30" />
      </div>

      {/* CONTENT */}
      <div
        ref={contentRef}
        className="max-w-4xl mx-auto flex flex-col items-center justify-center text-center px-6 py-24 md:py-32 lg:py-36"
      >
        <h2 className="heading-font text-3xl md:text-4xl lg:text-5xl text-white mb-5 leading-tight">
          FIND YOUR PERFECT PIECE
        </h2>

        <p className="text-sm md:text-base text-text-secondary mb-10 max-w-xl">
          Crafted to elevate every moment
        </p>

        {/* BUTTON */}
        <button
          className="
          bg-secondary text-white
          text-xs md:text-sm
          tracking-[0.2em]
          px-7 py-3 md:px-10 md:py-4
          cursor-pointer
          btn-hover
          rounded-xl
          "
        >
          Explore Collection
        </button>
      </div>
    </section>
  );
}
