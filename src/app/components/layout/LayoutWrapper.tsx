"use client";

import { useRef, useEffect } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";
import { gsapSafeReveal } from "@/lib/gsapSafeReveal";
import Navbar from "./Navbar";
import Footer from "./Footer";
import SmoothScroll, { scrollToTop } from "../providers/SmoothScroll";
import GlobalLoader from "../ui/GlobalLoader";

export default function LayoutWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const pageRef = useRef<HTMLDivElement>(null);

  const hideLayout =
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/forgot-password" ||
    pathname === "/reset-password";

  useEffect(() => {
    scrollToTop();
    if (!pageRef.current) return;
    const ctx = gsap.context(() => {
      if (pageRef.current) {
        gsapSafeReveal(pageRef.current, { y: 20, duration: 0.7, stagger: 0 });
      }
    });
    return () => ctx.revert();
  }, [pathname]);

  return (
    <div id="site-wrapper" style={hideLayout ? { paddingTop: 0 } : undefined}>
      <GlobalLoader />
      <SmoothScroll>
        {!hideLayout && <Navbar />}

        <div ref={pageRef}>
          {children}
        </div>

        {!hideLayout && <Footer />}
      </SmoothScroll>
    </div>
  );
}
