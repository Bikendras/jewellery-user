"use client";

import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGetHomeContentQuery } from "@/features/home/homeApi";
import ProductCard from "../shop/ProductCard";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useAddWishlistMutation, useGetWishlistQuery, useRemoveWishlistMutation } from "@/features/wishlist/wishlistApi";
import {
  isVariantInWishlist,
  resolveWishlistRemoveMetal,
} from "@/features/wishlist/wishlistUtils";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useRouter } from "next/navigation";
import { redirectToLogin } from "@/lib/loginRedirect";

gsap.registerPlugin(ScrollTrigger);

type CarouselProduct = {
  cardKey: string;
  detailSlug: string;
  name: string;
  price: string;
  mrp?: string;
  image: string;
  hoverImage: string;
  rating?: number;
  reviewCount?: number;
  product_id?: string;
  selectedVariant?: string;
  defaultMetalComponentId?: string;
  seo?: string;
};

type HomeCache = {
  bestSellerCarousel?: Array<{
    id: string;
    detailSlug?: string;
    name: string;
    price: string;
    mrp?: string;
    image: string;
    hoverImage: string;
    href: string;
    rating?: number;
    reviewCount?: number;
    product_id?: string;
    selectedVariant?: string;
    defaultMetalComponentId?: string;
    seo?: string;
  }>;
};

function readHomeCache(): HomeCache | null {
  try {
    const raw =
      typeof window !== "undefined" ? window.localStorage.getItem("homeContentCache") : null;
    if (!raw) return null;
    return JSON.parse(raw) as HomeCache;
  } catch {
    return null;
  }
}

export default function TimelessCarousel() {
  const { data: homeData, isLoading, isFetching } = useGetHomeContentQuery();
  const router = useRouter();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);

  const [cachedHome, setCachedHome] = useState<HomeCache | null>(null);
  const [index, setIndex] = useState(0);
  const [isMdUp, setIsMdUp] = useState(false);
  const [wishlistBusyKeys, setWishlistBusyKeys] = useState<Set<string>>(() => new Set());
  const wishlistBusyRef = useRef<Set<string>>(new Set());

  const { data: wishlistItems } = useGetWishlistQuery(undefined, { skip: !isAuthenticated });
  const [addWishlist] = useAddWishlistMutation();
  const [removeWishlist] = useRemoveWishlistMutation();

  useEffect(() => {
    setCachedHome(readHomeCache());
  }, []);

  useEffect(() => {
    if (!homeData) return;
    try {
      window.localStorage.setItem("homeContentCache", JSON.stringify(homeData));
    } catch {
      //
    }
  }, [homeData]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const apply = () => setIsMdUp(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  const effectiveHome = (homeData ?? cachedHome) as HomeCache | null;

  const products = useMemo<CarouselProduct[]>(() => {
    const fromApi = effectiveHome?.bestSellerCarousel ?? [];
    if (fromApi.length === 0) return [];
    return fromApi.map((item, idx) => {
      const detailSlug = (item.detailSlug ?? item.id ?? "").trim() || String(idx);
      return {
        cardKey: `${item.id}-${idx}`,
        detailSlug,
        name: item.name,
        price: item.price || "—",
        mrp: item.mrp,
        image: item.image,
        hoverImage: item.hoverImage,
        rating: item.rating,
        reviewCount: item.reviewCount,
        product_id: item.product_id,
        selectedVariant: item.selectedVariant,
        defaultMetalComponentId: item.defaultMetalComponentId,
        seo: item.seo,
      };
    });
  }, [effectiveHome?.bestSellerCarousel]);

  const handleToggleWishlist = useCallback(
    async (product: CarouselProduct) => {
      if (!isAuthenticated) {
        redirectToLogin(router);
        return;
      }
      const variantId = product.selectedVariant ? String(product.selectedVariant) : "";
      if (!variantId) return;
      if (wishlistBusyRef.current.has(product.cardKey)) return;

      const defaultMetalId = product.defaultMetalComponentId
        ? String(product.defaultMetalComponentId)
        : "";

      wishlistBusyRef.current.add(product.cardKey);
      setWishlistBusyKeys(new Set(wishlistBusyRef.current));
      try {
        if (isVariantInWishlist(wishlistItems, variantId, defaultMetalId || undefined)) {
          const metalForRemove = resolveWishlistRemoveMetal(
            wishlistItems,
            variantId,
            defaultMetalId || undefined,
          );
          await removeWishlist({
            variantId,
            ...(metalForRemove ? { metalComponent: metalForRemove } : {}),
          }).unwrap();
        } else {
          const productId = product.product_id ? String(product.product_id) : "";
          const seo = product.seo ?? product.detailSlug;
          if (!productId) return;
          await addWishlist({
            product_id: productId,
            selectedVariant: variantId,
            seo,
            ...(defaultMetalId ? { metalComponent: defaultMetalId } : {}),
          }).unwrap();
        }
      } finally {
        wishlistBusyRef.current.delete(product.cardKey);
        setWishlistBusyKeys(new Set(wishlistBusyRef.current));
      }
    },
    [addWishlist, isAuthenticated, removeWishlist, router, wishlistItems],
  );

  const sectionRef = useRef(null);
  const cardsRef = useRef<HTMLDivElement[]>([]);

  const visibleCount = 4;

  const next = () => {
    if (index < products.length - visibleCount) {
      setIndex(index + 1);
    }
  };

  const prev = () => {
    if (index > 0) {
      setIndex(index - 1);
    }
  };

  useEffect(() => {
    if (products.length === 0) return;
    const ctx = gsap.context(() => {
      gsap.from(sectionRef.current, {
        opacity: 0,
        y: 60,
        duration: 1.2,
        ease: "power4.out",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 82%",
          once: true,
        },
      });
    }, sectionRef);
    return () => ctx.revert();
  }, [products.length]);

  const showSkeleton = (isLoading || isFetching) && products.length === 0;

  if (!showSkeleton && products.length === 0) return null;

  return (
    <section ref={sectionRef} className="w-full py-12 md:py-20 bg-main-background">
      <div className="mx-auto px-4 sm:px-6 lg:px-8">
        {/* HEADING */}
        <div className="text-center mb-10 md:mb-16">
          <p className="text-secondary text-[10px] md:text-xs tracking-[0.25em] uppercase mb-4">
            Timeless Favourites
          </p>
          <h2 className="heading-font text-3xl md:text-5xl lg:text-6xl text-text-primary tracking-wide leading-tight">
            Best Sellers
          </h2>
          <div className="gold-divider mt-5 mb-4">
            <span className="diamond" />
          </div>
          <p className="text-sm md:text-base text-text-secondary max-w-md mx-auto leading-relaxed">
            Our most loved pieces, crafted for elegance
          </p>
        </div>

        {/* SKELETON */}
        {showSkeleton ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={`sk-${i}`} className="animate-pulse">
                <div className="aspect-square bg-[#f0ede8] rounded-sm" />
                <div className="mt-3 space-y-2">
                  <div className="h-3 w-3/4 bg-[#f0ede8] rounded mx-auto" />
                  <div className="h-4 w-1/3 bg-[#f0ede8] rounded mx-auto" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="relative">
            {/* NAVIGATION BUTTONS - hidden on mobile */}
            <button
              type="button"
              onClick={prev}
              disabled={index === 0}
              className="hidden md:flex absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-10 p-2 rounded-full border border-secondary hover:bg-secondary hover:text-white transition cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
              aria-label="Previous"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              onClick={next}
              disabled={index >= products.length - visibleCount}
              className="hidden md:flex absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-10 p-2 rounded-full border border-secondary hover:bg-secondary hover:text-white transition cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
              aria-label="Next"
            >
              <ChevronRight size={20} />
            </button>

            {/* CAROUSEL */}
            <div className=" overflow-x-hidden">
              <div
                className="flex gap-3 md:gap-6 overflow-x-auto md:overflow-visible no-scrollbar scroll-smooth snap-x snap-mandatory md:transition-transform md:duration-700 md:ease-out"
                style={{
                  transform: isMdUp ? `translateX(-${index * (100 / visibleCount)}%)` : "none",
                }}
              >
                {products.map((product, i) => {
                  const variantId = product.selectedVariant ? String(product.selectedVariant) : "";
                  const defaultMetalId = product.defaultMetalComponentId
                    ? String(product.defaultMetalComponentId)
                    : "";
                  const isWished = isVariantInWishlist(
                    wishlistItems,
                    variantId,
                    defaultMetalId || undefined,
                  );
                  const canWishlist = Boolean(product.product_id && variantId);
                  return (
                    <div
                      key={product.cardKey}
                      ref={(el) => {
                        if (el) cardsRef.current[i] = el;
                      }}
                      className="w-[48%] sm:w-[30%] md:w-[22%] min-w-[48%] sm:min-w-[30%] md:min-w-[22%] flex-shrink-0 snap-start"
                    >
                      <ProductCard
                        id={product.detailSlug}
                        title={product.name}
                        price={product.price}
                        mrp={product.mrp}
                        image={product.image}
                        hoverImage={product.hoverImage}
                        rating={product.rating}
                        reviewCount={product.reviewCount}
                        wished={isWished}
                        wishlistLoading={wishlistBusyKeys.has(product.cardKey)}
                        onToggleWishlist={
                          canWishlist ? () => handleToggleWishlist(product) : undefined
                        }
                        isBestSeller
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}


      </div>
    </section>
  );
}
