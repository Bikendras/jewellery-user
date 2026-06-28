"use client";

import Image from "next/image";

const promoImg = "/images/new/promo.webp";

export default function PromoCard() {
  return (
    <div className="relative w-full h-[200px] md:h-[320px] overflow-hidden group cursor-pointer rounded-xl">

      {/* Background Image */}
      <Image
        src={promoImg}
        alt="Free Gift Offer"
        fill
        className="object-cover group-hover:scale-105 duration-700"
      />

      {/* Overlay */}
      <div className="absolute inset-0 bg-black/10" />

      {/* Content */}
      <div className="absolute inset-0 flex flex-col justify-end items-center text-center px-6 text-white py-8">

        <h2 className="text-sm md:text-xs font-medium leading-tight">
          FREE GIFT
         </h2>
         <h2 className="text-xl md:text-3xl font-light heading-font">ON ALL ₹50+ ORDERS</h2>

      </div>
    </div>
  );
}