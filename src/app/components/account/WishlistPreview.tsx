"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import {
  Heart,
  ShoppingBag,
  ArrowRight,
  X,
} from "lucide-react";
import { formatInr } from "@/lib/formatInr";

const wishlist = [
  {
    id: 1,
    title: "Celestial Emerald Necklace",
    category: "High Jewellery",
    price: 12400,
    image: "/images/new/c1.webp",
  },
  {
    id: 2,
    title: "Diamond Eternity Ring",
    category: "Bridal Collection",
    price: 8950,
    image: "/images/new/c2.webp",
  },
  {
    id: 3,
    title: "Artisanal Gold Band",
    category: "Signature Line",
    price: 3850,
    image: "/images/new/c3.webp",
  },
];

export default function WishlistPreview() {
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!wrapRef.current) return;

    gsap.fromTo(
      wrapRef.current.querySelectorAll(".wish-item"),
      { y: 26, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.8,
        stagger: 0.08,
        ease: "power3.out",
      }
    );
  }, []);

  return (
    <section
      ref={wrapRef}
      className="rounded-[30px] border border-secondary/10 bg-white shadow-[0_20px_60px_rgba(0,0,0,.04)] p-6 md:p-8 lg:p-10"
    >
      {/* HEADER */}
      <div className="wish-item flex flex-col sm:flex-row sm:items-end sm:justify-between gap-5 mb-8 md:mb-10">
        <div>
          <p className="  tracking-[4px] text-sm text-text-secondary mb-3">
            Curated Collection
          </p>

          <h3 className="heading-font text-3xl md:text-4xl text-secondary leading-none">
            Wishlist
          </h3>
        </div>

        <button className="group inline-flex items-center gap-2 rounded-xl text-secondary   tracking-[3px] text-sm font-medium">
          View All
          <ArrowRight
            size={15}
            className="transition-transform duration-300 group-hover:translate-x-1"
          />
        </button>
      </div>

      {/* GRID */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
        {wishlist.map((item) => (
          <Card key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}

function Card({ item }: any) {
  return (
    <article className="wish-item group rounded-[26px] border border-secondary/10 bg-main-background overflow-hidden hover:shadow-[0_20px_50px_rgba(0,0,0,.05)] transition-all duration-500">
      {/* IMAGE */}
      <div className="relative aspect-[4/5] overflow-hidden">
        <Image
          src={item.image}
          alt={item.title}
          fill
          className="object-cover rounded-xl transition-transform duration-700 group-hover:scale-105"
        />

        {/* REMOVE */}
        <button className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/85 backdrop-blur-sm flex items-center justify-center text-text-primary opacity-0 group-hover:opacity-100 transition">
          <X size={16} />
        </button>

        {/* HEART */}
        <div className="absolute top-4 left-4 w-10 h-10 rounded-full bg-white/85 backdrop-blur-sm flex items-center justify-center text-secondary">
          <Heart size={16} fill="currentColor" />
        </div>
      </div>

      {/* CONTENT */}
      <div className="p-5 md:p-6">
        <p className="  tracking-[3px] text-xs text-text-secondary mb-3">
          {item.category}
        </p>

        <h4 className="text-lg font-medium text-text-primary leading-snug min-h-[56px]">
          {item.title}
        </h4>

        <div className="flex items-end justify-between gap-4 mt-5">
          <span className="text-secondary heading-font text-2xl">
            {formatInr(item.price)}
          </span>

          <button className="h-11 px-4 rounded-xl bg-secondary text-white text-sm   tracking-[3px] flex items-center gap-2 btn-hover">
            <ShoppingBag size={14} />
            Add
          </button>
        </div>
      </div>
    </article>
  );
}