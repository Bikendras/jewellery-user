"use client";

import Image from "next/image";
import React from "react";

type Props = {
  children: React.ReactNode;
};

export default function AuthLayout({ children }: Props) {
  return (
    <section className="min-h-screen bg-white flex items-center justify-center px-4 py-8">
      {/* MAIN BOX */}
      <div className="w-full max-w-[1080px] min-h-[600px] md:min-h-[650px] bg-main-background rounded-[6px] overflow-hidden shadow-[0_0_35px_rgba(0,0,0,0.14)] grid grid-cols-1 lg:grid-cols-2">
        {/* LEFT IMAGE SECTION */}
        <div className="relative hidden lg:block">
          <Image
            src="/images/new/login.webp"
            alt="Luxury Jewellery"
            fill
            priority
            className="object-cover rounded-xl"
          />

          <div className="absolute inset-0 bg-black/10" />

          {/* TEXT AT BOTTOM */}
          <div className="absolute bottom-0 left-0 w-full p-10 text-white">
            <p className="text-xs tracking-[4px]   mb-6">Established 1924</p>

            <h2 className="heading-font text-4xl leading-[1] font-light">
              Crafting
              <br />
              Eternal Legacies
            </h2>

            <p className="mt-6 text-base text-white/90">
              Step into our private vault of timeless craftsmanship and rare jewels, curated for
              true connoisseurs.
            </p>

            {/* <p className="mt-10 text-xs tracking-[5px]   text-[#c99a4a]">
              A Private Experience
            </p> */}
          </div>
        </div>

        {/* RIGHT FORM SECTION */}
        <div className="flex items-center justify-center px-6 sm:px-10 py-10">
          <div className="w-full max-w-[430px]">{children}</div>
        </div>
      </div>
    </section>
  );
}
