"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import { X, FileText } from "lucide-react";
import RefundPolicyContent from "./RefundPolicyContent";

type Props = {
  open: boolean;
  onClose: () => void;
};

export default function RefundPolicyDrawer({ open, onClose }: Props) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
    }
    return () => {
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const scrollY = window.scrollY;
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.left = "0";
    document.body.style.right = "0";
    document.body.style.width = "100%";
    return () => {
      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.left = "";
      document.body.style.right = "";
      document.body.style.width = "";
      window.scrollTo(0, scrollY);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    gsap.set(drawerRef.current, { x: "100%" });
    gsap.set(overlayRef.current, { opacity: 0 });
    const tl = gsap.timeline();
    tl.to(overlayRef.current, { opacity: 1, duration: 0.5, ease: "power2.out" }).to(
      drawerRef.current,
      { x: 0, duration: 1.0, ease: "power4.out" },
      "-=0.15",
    );
  }, [open]);

  const handleClose = () => {
    const tl = gsap.timeline({ onComplete: onClose });
    tl.to(drawerRef.current, { x: "100%", duration: 0.7, ease: "power3.inOut" }).to(
      overlayRef.current,
      { opacity: 0, duration: 0.4 },
      "-=0.2",
    );
  };

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[999999] overflow-hidden touch-none" role="dialog" aria-modal="true" aria-labelledby="refund-policy-title">
      <div
        ref={overlayRef}
        role="presentation"
        onClick={handleClose}
        className="absolute inset-0 bg-[#000]/30 backdrop-blur-[3px] cursor-pointer"
      />
      <div
        ref={drawerRef}
        onWheel={(e) => e.stopPropagation()}
        onTouchMove={(e) => e.stopPropagation()}
        className="fixed right-0 top-0 flex h-screen w-full touch-auto flex-col overflow-hidden border-l border-secondary/20 bg-[#FAF7F2] shadow-[-10px_0_50px_rgba(181,157,120,0.08)] md:w-[760px]"
        style={{ willChange: "transform" }}
      >
        <button
          type="button"
          onClick={handleClose}
          className="absolute right-5 top-5 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-secondary/30 bg-white/90 transition-all duration-300 hover:border-secondary/30 hover:bg-white"
          aria-label="Close"
        >
          <X size={18} className="text-secondary" />
        </button>

        <div className="sticky top-0 z-20 border-b border-secondary/20 bg-[#FAF7F2]/95 px-6 py-6 backdrop-blur-md md:px-8">
          <div className="flex items-start gap-3 pr-14">
            <span className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/90 ring-1 ring-[#E8DED0]">
              <FileText className="h-5 w-5 text-secondary" aria-hidden />
            </span>
            <div>
              <h2 id="refund-policy-title" className="heading-font text-2xl leading-none text-secondary">
                Refund policy
              </h2>
              <p className="mt-2 text-sm text-text-secondary">
                Returns & exchanges for jewellery purchased from us. Please read before raising a request.
              </p>
            </div>
          </div>
        </div>

        <div
          className="flex-1 overflow-y-scroll overscroll-contain p-5 touch-auto [scrollbar-color:#d6c7ae_transparent] [scrollbar-width:thin] md:p-8"
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          <RefundPolicyContent />

          <div className="mx-auto mt-6 max-w-2xl flex justify-end pb-6">
            <button
              type="button"
              onClick={handleClose}
              className="h-11 rounded-xl bg-secondary px-8 text-sm font-semibold text-white transition hover:opacity-95"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
