"use client";

import { useEffect } from "react";
import Lenis from "lenis";

let lenisInstance: Lenis | null = null;

export function stopScroll() {
  lenisInstance?.stop();
  document.documentElement.style.overflow = "hidden";
}

export function startScroll() {
  lenisInstance?.start();
  document.documentElement.style.overflow = "";
}

export function scrollToTop() {
  lenisInstance?.scrollTo(0, { immediate: true });
}

export default function SmoothScroll({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      smoothWheel: true,
    });

    lenisInstance = lenis;

    function raf(time: number) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }

    requestAnimationFrame(raf);

    return () => {
      lenis.destroy();
      lenisInstance = null;
    };
  }, []);

  return <>{children}</>;
}
