"use client";

import { useEffect } from "react";
import gsap from "gsap";

export default function useGsapReveal(ref: any) {
  useEffect(() => {
    if (!ref.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        ref.current,
        { opacity: 0, y: 40 },
        {
          opacity: 1,
          y: 0,
          duration: 1,
          ease: "power3.out",
          clearProps: "all", // prevents reset
        }
      );
    }, ref);

    return () => ctx.revert();
  }, [ref]);
}