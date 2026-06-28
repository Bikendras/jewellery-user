"use client";

import Image from "next/image";
import Link from "next/link";
const heroImg = "/images/shop/s2.webp";

export default function BreadCrumb() {
  return (
    <>
      {/* HERO SECTION */}
      <section className="relative w-full h-[260px] md:h-[350px] overflow-hidden">
        {/* Background Image */}
        <Image
          src={heroImg}
          alt="Rings Collection"
          fill
          priority
          className="object-cover rounded-xl"
        />

        {/* Dark Overlay */}
        <div className="absolute inset-0 bg-black/45" />

        {/* Content */}
        <div className="relative z-10 h-full flex items-center">
          <div className="mx-6 w-full px-3 lg:px-6 pt-6">
            <h1 className="heading-font text-white text-4xl md:text-6xl font-light">
              Rings
            </h1>

            {/* Collection Links */}
            {/* <div className="flex flex-wrap gap-5 text-white text-sm md:text-base">
              <Link href="/shop/rings/essentials" className="hover:opacity-70 transition">
                The Essentials
              </Link>

              <Link href="/shop/rings/casablanca" className="hover:opacity-70 transition">
                Casablanca
              </Link>

              <Link href="/shop/rings/botany" className="hover:opacity-70 transition">
                Botany
              </Link>

              <Link href="/shop/rings/18k-gold" className="hover:opacity-70 transition">
                18K Gold
              </Link>
            </div> */}
          </div>
        </div>
      </section>

      {/* BREADCRUMB */}
      {/* <section className="border-b border-gray-200 bg-white">
        <div className="mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-wrap items-center gap-2 text-sm text-gray-500">
            <Link href="/" className="hover:text-black transition">
              Home
            </Link>

            <span>/</span>

            <Link href="/shop" className="hover:text-black transition">
              Collections
            </Link>

            <span>/</span>

            <span className="text-black font-medium">Rings</span>
          </div>
        </div>
      </section> */}
    </>
  );
}