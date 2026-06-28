"use client";

import { Truck, RotateCcw, Gem, ShieldCheck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useSubmitContactRequestMutation } from "@/features/contact/contactApi";
import { extractApiMessage } from "@/services/baseApi";

export default function Footer() {
  const sectionRef = useRef<HTMLElement>(null);
  const featuresRef = useRef<HTMLDivElement[]>([]);
  const columnsRef = useRef<HTMLDivElement[]>([]);
  const year = new Date().getFullYear();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const [loggedIn, setLoggedIn] = useState(false);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [newsletterMessage, setNewsletterMessage] = useState("");
  const [submitNewsletter, { isLoading: newsletterLoading }] = useSubmitContactRequestMutation();

  const hasAuthCookie = (): boolean => {
    if (typeof document === "undefined") return false;
    return document.cookie
      .split("; ")
      .some((row) => row.startsWith("access_token_user=") || row.startsWith("auth_token="));
  };

  useEffect(() => {
    setLoggedIn(isAuthenticated || hasAuthCookie());
  }, [isAuthenticated]);

  const helpHref = loggedIn ? "/account?tab=support" : "/help-support";
  const faqHref = loggedIn ? "/account?tab=support#faq-section" : "/help-support#faq-section";
  const returnsHref = loggedIn ? "/account?tab=returns" : "/returns-exchanges";

  const NEWSLETTER_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const getNameFromEmail = (email: string): string => {
    const local = email.split("@")[0] ?? "";
    const cleaned = local.replace(/[._-]+/g, " ").trim();
    if (!cleaned) return "Website User";
    return cleaned
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
      .join(" ");
  };

  const onNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewsletterMessage("");
    const email = newsletterEmail.trim().toLowerCase();
    if (!NEWSLETTER_EMAIL_REGEX.test(email)) {
      setNewsletterMessage("Please enter a valid email address.");
      return;
    }

    try {
      const res = await submitNewsletter({
        name: getNameFromEmail(email),
        email,
        countryCode: "+91",
        phone: "0000000000",
        type: "Footer Newsletter",
        comments:
          "Footer Stay Connected subscription request. Please add this user to newsletter updates and promotional communication.",
      }).unwrap();
      setNewsletterMessage(res.message ?? "Thanks! Your request has been submitted.");
      setNewsletterEmail("");
    } catch (err) {
      const apiErr = err as { data?: unknown };
      setNewsletterMessage(
        extractApiMessage(apiErr.data) ?? "Unable to submit right now. Please try again.",
      );
    }
  };

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        featuresRef.current.filter(Boolean),
        { y: 30, opacity: 0 },
        { y: 0, opacity: 1, stagger: 0.12, duration: 0.8, ease: "power3.out" },
      );
      gsap.fromTo(
        columnsRef.current.filter(Boolean),
        { y: 40, opacity: 0 },
        { y: 0, opacity: 1, stagger: 0.1, duration: 0.8, ease: "power3.out", delay: 0.3 },
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const AppButtons = () => (
    <div className="flex flex-row gap-3 mt-6">
      <a
        href="#"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-3 bg-white/5 hover:bg-white/10 border border-white/15 hover:border-secondary/40 px-4 py-2.5 rounded-xl transition-all duration-300 group"
      >
        <svg
          className="w-5 h-5 text-white group-hover:text-white shrink-0"
          viewBox="0 0 24 24"
          fill="currentColor"
        >
          <path d="M17.523 12.657L5.058 21.014a1.12 1.12 0 0 1-1.057-.084 1.145 1.145 0 0 1-.541-.953v-16.02a1.13 1.13 0 0 1 .541-.958 1.097 1.097 0 0 1 1.057-.079L17.523 11.4a1.135 1.135 0 0 1 0 1.257zm-10.51 1.924l2.235-2.235-2.234-2.234v4.469zm9.207-2.886l-2.34-1.593-2.698 2.698 2.699 2.699 2.34-1.594a.447.447 0 0 0 0-.744z" />
        </svg>
        <div className="text-left">
          <p className="text-[8px] tracking-[0.15em] text-white/50">GET IT ON</p>
          <p className="text-xs tracking-wide text-white/80 group-hover:text-white font-medium">Google Play</p>
        </div>
      </a>
      <a
        href="#"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-3 bg-white/5 hover:bg-white/10 border border-white/15 hover:border-secondary/40 px-4 py-2.5 rounded-xl transition-all duration-300 group"
      >
        <svg
          className="w-5 h-5 text-white group-hover:text-white shrink-0"
          viewBox="0 0 24 24"
          fill="currentColor"
        >
          <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
        </svg>
        <div className="text-left">
          <p className="text-[8px] tracking-[0.15em] text-white/50">Download on the</p>
          <p className="text-xs tracking-wide text-white/80 group-hover:text-white font-medium">App Store</p>
        </div>
      </a>
    </div>
  );

  const SocialLinks = () => (
    <div className="flex items-center gap-4 mt-6">
      <a
        href="https://facebook.com"
        target="_blank"
        rel="noopener noreferrer"
        className="w-9 h-9 flex items-center justify-center border border-white/20 rounded-full text-white/50 hover:text-white hover:border-secondary/50 hover:bg-secondary/10 transition-all duration-300"
        aria-label="Facebook"
      >
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
      </a>
      <a
        href="https://instagram.com"
        target="_blank"
        rel="noopener noreferrer"
        className="w-9 h-9 flex items-center justify-center border border-white/20 rounded-full text-white/50 hover:text-white hover:border-secondary/50 hover:bg-secondary/10 transition-all duration-300"
        aria-label="Instagram"
      >
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
        </svg>
      </a>
    </div>
  );

  const CustomerCareContent = () => (
    <>
      <p className="text-xs tracking-[0.15em] text-white/50 uppercase mb-3">Customer Care</p>
      <ul className="space-y-2 text-sm text-white">
        <li>
          <Link href={helpHref} className="transition hover:text-secondary duration-300">
            Help &amp; Support
          </Link>
        </li>
        <li>
          <Link href={returnsHref} className="transition hover:text-secondary duration-300">
            Returns &amp; Exchanges
          </Link>
        </li>
      </ul>
    </>
  );

  return (
    <footer
      ref={sectionRef}
      className="relative w-full bg-[#3b2f2a] text-white overflow-hidden"
    >
      {/* ring side view — bottom-left */}
      <svg
        className="absolute bottom-0 left-0 w-56 h-56 text-white/[0.04] pointer-events-none -rotate-12 translate-y-1/4 -translate-x-1/4"
        viewBox="0 0 100 100"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      >
        <path d="M28 70 Q28 40 35 28 Q42 18 50 18 Q58 18 65 28 Q72 40 72 70" />
        <path d="M35 28 Q42 12 50 10 Q58 12 65 28" strokeWidth="3" />
        <polygon
          points="50,10 44,20 50,28 56,20"
          fill="currentColor"
          fillOpacity="0.25"
          strokeWidth="1.5"
        />
      </svg>

      {/* necklace with pendant — bottom-right */}
      <svg
        className="absolute bottom-0 right-0 w-64 h-64 text-white/[0.04] pointer-events-none translate-y-1/3 translate-x-1/5"
        viewBox="0 0 100 100" fill="none" stroke="currentColor"
      >
        <path d="M8 35 Q50 5 92 35" strokeWidth="1.5" strokeDasharray="2.5 2.5" />
        <line x1="50" y1="18" x2="50" y2="48" strokeWidth="1.5" />
        <path d="M50 78 Q38 64 50 48 Q62 64 50 78" fill="currentColor" fillOpacity="0.2" strokeWidth="1.5" />
      </svg>

      {/* faceted diamond — top-right */}
      <svg
        className="absolute top-0 right-0 w-60 h-60 text-white/[0.05] pointer-events-none rotate-12 translate-x-1/6 -translate-y-1/4"
        viewBox="0 0 100 100" fill="none" stroke="currentColor"
      >
        <polygon points="50,2 68,32 95,38 72,65 78,98 50,82 22,98 28,65 5,38 32,32" fill="currentColor" fillOpacity="0.08" strokeWidth="1.2" />
        <line x1="50" y1="2" x2="50" y2="82" strokeWidth="0.8" strokeOpacity="0.4" />
        <line x1="68" y1="32" x2="22" y2="98" strokeWidth="0.6" strokeOpacity="0.3" />
        <line x1="32" y1="32" x2="78" y2="98" strokeWidth="0.6" strokeOpacity="0.3" />
      </svg>

      {/* bangle — center-left */}
      <svg
        className="absolute top-1/3 left-0 w-48 h-48 text-white/[0.03] pointer-events-none -translate-x-1/3"
        viewBox="0 0 100 100"
        fill="none"
        stroke="currentColor"
      >
        <circle cx="50" cy="50" r="28" strokeWidth="3" />
        <circle cx="50" cy="50" r="18" strokeWidth="1.5" strokeOpacity="0.5" />
        <circle cx="50" cy="20" r="4" fill="currentColor" fillOpacity="0.15" />
      </svg>

     
     

      {/* ============ TOP FEATURES ============ */}
      <div className="relative z-10 grid grid-cols-2 md:grid-cols-4 gap-10 md:gap-12 pt-24 md:pt-28 pb-14 md:pb-24 border-b border-white/10 px-6 md:px-12">
        <div
          ref={(el: HTMLDivElement | null) => {
            if (el) featuresRef.current[0] = el;
          }}
          className="flex flex-col items-center gap-4 group"
        >
          <Truck
            size={26}
            className="text-white transition-transform duration-300 group-hover:-translate-y-1"
          />
          <p className="text-xs tracking-widest text-white text-center">WORLDWIDE SHIPPING</p>
        </div>
        <div
          ref={(el: HTMLDivElement | null) => {
            if (el) featuresRef.current[1] = el;
          }}
          className="flex flex-col items-center gap-4 group"
        >
          <RotateCcw
            size={26}
            className="text-white transition-transform duration-300 group-hover:-translate-y-1"
          />
          <p className="text-xs tracking-widest text-white text-center">14 DAY EASY RETURNS</p>
        </div>
        <div
          ref={(el: HTMLDivElement | null) => {
            if (el) featuresRef.current[2] = el;
          }}
          className="flex flex-col items-center gap-4 group"
        >
          <Gem
            size={26}
            className="text-white transition-transform duration-300 group-hover:-translate-y-1"
          />
          <p className="text-xs tracking-widest text-white text-center">PREMIUM QUALITY PIECES</p>
        </div>
        <div
          ref={(el: HTMLDivElement | null) => {
            if (el) featuresRef.current[3] = el;
          }}
          className="flex flex-col items-center gap-4 group"
        >
          <ShieldCheck
            size={26}
            className="text-white transition-transform duration-300 group-hover:-translate-y-1"
          />
          <p className="text-xs tracking-widest text-white text-center">SECURE CHECKOUT</p>
        </div>
      </div>

      {/* ============ MAIN FOOTER ============ */}
      <div className="relative z-10 grid grid-cols-2 md:grid-cols-4 gap-10 px-6 md:px-12 py-14">
        {/* COL 1 — Logo + Description */}
        <div
          ref={(el: HTMLDivElement | null) => {
            if (el) columnsRef.current[0] = el;
          }}
          className="col-span-2 md:col-span-1"
        >
          <Link href="/" className="inline-block">
            <Image
              src="/images/home/logo.png"
              alt="Logo"
              width={180}
              height={60}
                className="object-contain brightness-0 invert rounded-xl"
              />
            </Link>
          <p className="text-sm leading-relaxed text-white mt-4 max-w-xs">
            Since our founding in 2009, we&apos;ve been dedicated to creating jewellery that speaks
            to your heart.
          </p>

          {/* App + Social (desktop only — appears at bottom on mobile) */}
          <div className="hidden md:block">
            <AppButtons />
            <SocialLinks />
          </div>
        </div>

        {/* COL 2 — Quick Links */}
        <div
          ref={(el: HTMLDivElement | null) => {
            if (el) columnsRef.current[1] = el;
          }}
        >
          <p className="mb-5 text-xs tracking-[2px] text-white/50">QUICK LINKS</p>
          <ul className="space-y-2.5 text-sm text-white">
            <li>
              <Link href="/shop" className="transition hover:text-secondary duration-300">
                Shop All
              </Link>
            </li>
            <li>
              <Link href="/about" className="transition hover:text-secondary duration-300">
                About Us
              </Link>
            </li>
            <li>
              <Link
                href={faqHref}
                className="transition hover:text-secondary duration-300"
              >
                FAQ
              </Link>
            </li>
            <li>
              <Link href="/contact" className="transition hover:text-secondary duration-300">
                Contact Us
              </Link>
            </li>
          </ul>
        </div>

        {/* COL 3 — Collections */}
        <div
          ref={(el: HTMLDivElement | null) => {
            if (el) columnsRef.current[2] = el;
          }}
        >
          <p className="mb-5 text-xs tracking-[2px] text-white/50">COLLECTIONS</p>
          <ul className="space-y-2.5 text-sm text-white">
            <li>
              <Link
                href="/shop?category=Rings"
                className="transition hover:text-secondary duration-300"
              >
                Rings
              </Link>
            </li>
            <li>
              <Link
                href="/shop?category=Necklaces"
                className="transition hover:text-secondary duration-300"
              >
                Necklaces
              </Link>
            </li>
            <li>
              <Link
                href="/shop?category=Earrings"
                className="transition hover:text-secondary duration-300"
              >
                Earrings
              </Link>
            </li>
            <li>
              <Link
                href="/shop?category=Bracelets"
                className="transition hover:text-secondary duration-300"
              >
                Bracelets
              </Link>
            </li>
          </ul>
        </div>

        {/* COL 4 — Stay Connected */}
        <div
          ref={(el: HTMLDivElement | null) => {
            if (el) columnsRef.current[3] = el;
          }}
        >
          <p className="mb-5 text-xs tracking-[2px] text-white/50">STAY CONNECTED</p>
          <p className="text-sm text-white mb-4 leading-relaxed">
            Subscribe to receive updates &amp; get 10% off your first order.
          </p>
          <form onSubmit={(e) => void onNewsletterSubmit(e)} className="space-y-2">
            <div className="flex border border-white/20 focus-within:border-white transition-colors duration-300">
              <input
                type="email"
                placeholder="Your email"
                autoComplete="email"
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                className="bg-transparent px-4 py-2.5 text-sm w-full outline-none placeholder:text-white/25 rounded-xl"
              />
              <button
                type="submit"
                disabled={newsletterLoading}
                className="px-5 text-secondary hover:text-white transition-colors duration-300 font-medium text-lg rounded-xl disabled:opacity-50"
                aria-label="Subscribe via email"
              >
                {newsletterLoading ? "…" : "→"}
              </button>
            </div>
            {newsletterMessage ? (
              <p className="text-xs text-white/70">{newsletterMessage}</p>
            ) : null}
          </form>

          {/* Customer Care (desktop only) */}
          <div className="hidden md:block mt-6 pt-5 border-t border-white/10">
            <CustomerCareContent />
          </div>
        </div>

        {/* COL 5 — Customer Care (mobile only — same row as Stay Connected) */}
        <div className="md:hidden">
          <CustomerCareContent />
        </div>
      </div>

      {/* App + Social (mobile only — at bottom) */}
      <div className="md:hidden px-6 pb-14">
        <AppButtons />
        <SocialLinks />
      </div>

      {/* ============ COPYRIGHT ============ */}
      <div className="relative z-10 border-t border-white/10 px-6 md:px-12 py-5">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-white/80 tracking-[0.05em]">
          <p>&copy; {year} Jewellery. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link href="/privacy" className="hover:text-white transition duration-300">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-white transition duration-300">
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
