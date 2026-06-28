"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import gsap from "gsap";

import ProfilePersonalEditor from "@/app/components/profile/ProfilePersonalEditor";
import ProfileAddressesManager from "@/app/components/profile/ProfileAddressesManager";

type Props = {
  open: boolean;
  onClose: () => void;
};

export default function ProfileEditModal({ open, onClose }: Props) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  // LOCK BODY SCROLL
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

  // OPEN ANIMATION
  useEffect(() => {
    if (!open) return;

    gsap.set(drawerRef.current, {
      x: "100%",
    });

    gsap.set(overlayRef.current, {
      opacity: 0,
    });

    const tl = gsap.timeline();

    tl.to(overlayRef.current, {
      opacity: 1,
      duration: 0.5,
      ease: "power2.out",
    }).to(
      drawerRef.current,
      {
        x: 0,
        duration: 1.0,
        ease: "power4.out",
      },
      "-=0.15",
    );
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

  // CLOSE ANIMATION
  const handleClose = () => {
    const tl = gsap.timeline({
      onComplete: onClose,
    });

    tl.to(drawerRef.current, {
      x: "100%",
      duration: 0.7,
      ease: "power3.inOut",
    }).to(
      overlayRef.current,
      {
        opacity: 0,
        duration: 0.4,
      },
      "-=0.2",
    );
  };

  if (!open) return null;

  return createPortal(
    <div
      className="
  fixed inset-0 z-[999999]
  overflow-hidden
  touch-none
  "
    >
      {" "}
      {/* OVERLAY */}
      <div
        ref={overlayRef}
        onClick={handleClose}
        className="
        absolute inset-0
        bg-[#000]/30
        backdrop-blur-[3px]
        cursor-pointer
        "
      />
      {/* DRAWER */}
      <div
        ref={drawerRef}
        onWheel={(e) => e.stopPropagation()}
        onTouchMove={(e) => e.stopPropagation()}
        className="
  fixed right-0 top-0
  h-screen
  w-full md:w-[760px]

  bg-background

  flex flex-col

  border-l border-secondary/20

  shadow-[-10px_0_50px_rgba(181,157,120,0.08)]

  overflow-hidden

  touch-auto
  "
        style={{
          willChange: "transform",
        }}
      >
        {/* HEADER */}
        <div
          className="
          sticky top-0 z-20
          bg-background/95
          backdrop-blur-md
          border-b border-secondary/20
          px-4 md:px-8
          py-4 md:py-6
          "
        >
          {/* CLOSE */}
          <button
            onClick={handleClose}
            className="
            absolute right-5 top-5
            flex items-center justify-center
            w-11 h-11
            rounded-full

            border border-secondary/30
            bg-white/80

            hover:bg-white
            hover:border-secondary/30

            transition-all duration-300
            "
          >
            <X size={18} className="text-secondary" />
          </button>

          <div className="pr-16">
            <h2 className="heading-font text-2xl leading-none text-secondary">Edit profile</h2>

            <p className="mt-2 text-sm text-text-secondary">
              Update your personal information and delivery addresses.
            </p>
          </div>
        </div>

        {/* SCROLLABLE CONTENT */}
        <div
          className="
  flex-1
  overflow-y-scroll

  overscroll-contain

  p-3 md:p-8
  space-y-4 md:space-y-6

  touch-auto

  [scrollbar-width:thin]
  [scrollbar-color:#d6c7ae_transparent]
  "
          style={{
            WebkitOverflowScrolling: "touch",
          }}
        >
          <div className="rounded-xl border border-secondary/20 bg-white shadow-[0_10px_30px_rgba(181,157,120,0.04)] p-2 md:p-5">
            <ProfilePersonalEditor compact />
          </div>

          <div className="rounded-xl border border-secondary/20 bg-white shadow-[0_10px_30px_rgba(181,157,120,0.04)] p-2 md:p-5">
            <ProfileAddressesManager compact />
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
