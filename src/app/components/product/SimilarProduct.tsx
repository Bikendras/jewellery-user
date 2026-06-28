"use client";

import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import gsap from "gsap";
import { useSearchParams, useRouter } from "next/navigation";
import { ScrollTrigger } from "gsap/ScrollTrigger";

import { getProductListDisplayPrice } from "@/features/products/productMapper";
import {
  useGetProductByIdQuery,
  useGetProductsByCategoryQuery,
  PDP_CATEGORY_PRODUCTS_LIMIT,
  PDP_COMPLETE_THE_SET_COUNT,
  PDP_SIMILAR_PRODUCTS_COUNT,
  selectPdpRelatedProducts,
} from "@/features/products/productApi";
import { useAddWishlistMutation, useGetWishlistQuery, useRemoveWishlistMutation } from "@/features/wishlist/wishlistApi";
import {
  isVariantInWishlist,
  resolveWishlistRemoveMetal,
} from "@/features/wishlist/wishlistUtils";
import { useAppSelector } from "@/hooks/useAppSelector";
import { redirectToLogin } from "@/lib/loginRedirect";
import ProductCard from "../shop/ProductCard";

gsap.registerPlugin(ScrollTrigger);

export default function SimilarProduct() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const productKey = (searchParams.get("id") ?? "").trim();

  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);

  const { data: current } = useGetProductByIdQuery(productKey, { skip: !productKey });
  const categoryId = current?.categoryId ? String(current.categoryId) : "";

  const { data: rows } = useGetProductsByCategoryQuery(
    { categoryId, limit: PDP_CATEGORY_PRODUCTS_LIMIT },
    { skip: !categoryId || !current },
  );

  const products = useMemo(
    () =>
      selectPdpRelatedProducts(
        rows,
        current?.product_id ?? current?.id,
        PDP_COMPLETE_THE_SET_COUNT,
        PDP_SIMILAR_PRODUCTS_COUNT,
      ),
    [rows, current?.product_id, current?.id],
  );

  const { data: wishlistItems } = useGetWishlistQuery(undefined, { skip: !isAuthenticated });
  const [addWishlist] = useAddWishlistMutation();
  const [removeWishlist] = useRemoveWishlistMutation();

  const handleToggleWishlist = useCallback(
    async (product: (typeof products)[number], cardKey: string) => {
      if (!isAuthenticated) {
        redirectToLogin(router);
        return;
      }
      if (wishlistBusyRef.current.has(cardKey)) return;

      const variantId = product.selectedVariant ? String(product.selectedVariant) : "";
      if (!variantId) return;

      const defaultMetalId = product.defaultMetalComponentId
        ? String(product.defaultMetalComponentId)
        : "";

      wishlistBusyRef.current.add(cardKey);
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
          const seo = product.seo ?? product.id;
          if (!productId) return;
          await addWishlist({
            product_id: productId,
            selectedVariant: variantId,
            seo,
            ...(defaultMetalId ? { metalComponent: defaultMetalId } : {}),
          }).unwrap();
        }
      } finally {
        wishlistBusyRef.current.delete(cardKey);
        setWishlistBusyKeys(new Set(wishlistBusyRef.current));
      }
    },
    [addWishlist, isAuthenticated, removeWishlist, router, wishlistItems],
  );

  const [index, setIndex] = useState(0);
  const [isMdUp, setIsMdUp] = useState(false);
  const [wishlistBusyKeys, setWishlistBusyKeys] = useState<Set<string>>(() => new Set());
  const wishlistBusyRef = useRef<Set<string>>(new Set());
  const sectionRef = useRef(null);
  const cardsRef = useRef<HTMLDivElement[]>([]);

  const visibleCount = 3;

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const apply = () => setIsMdUp(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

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
    setIndex(0);
  }, [productKey, products.length]);

  useEffect(() => {
    if (!products.length) return;
    const ctx = gsap.context(() => {
      gsap.from(sectionRef.current, {
        opacity: 0,
        y: 80,
        duration: 1.2,
        ease: "power4.out",
        clearProps: "opacity,transform",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 80%",
        },
      });

      gsap.from(cardsRef.current, {
        opacity: 0,
        y: 60,
        duration: 1,
        stagger: 0.15,
        ease: "power3.out",
        clearProps: "opacity,transform",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 75%",
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [products.length, productKey]);

  if (!productKey || products.length === 0) return null;

  return (
    <section ref={sectionRef} className="w-full py-0 md:py-24 lg:py-28 bg-main-background">
      <div className="mx-auto px-2 sm:px-6 lg:px-8 py-18 md:py-2 relative">
        {/* HEADER */}
        <div className="text-center mb-10 md:mb-4">
          <p className="text-secondary text-[10px] md:text-xs tracking-[0.25em] uppercase mb-4">
            Similar Pieces
          </p>
          <h2 className="heading-font text-3xl md:text-5xl lg:text-6xl text-text-primary tracking-wide leading-tight">
            <span className="text-text-secondary">YOU</span> MIGHT LOVE{" "}
          </h2>
          <div className="gold-divider mt-5 mb-4">
            <span className="diamond" />
          </div>
          <p className="text-sm md:text-base text-text-secondary max-w-md mx-auto leading-relaxed">
            Complete your look with these handpicked selections
          </p>
        </div>

        {/* NAVIGATION */}
        <div className="hidden md:flex justify-between items-center mb-8">
          <button
            type="button"
            onClick={prev}
            className="p-2 rounded-full border border-secondary hover:bg-secondary hover:text-white transition cursor-pointer"
          >
            <ChevronLeft size={20} />
          </button>

          <button
            type="button"
            onClick={next}
            className="p-2 rounded-full border border-secondary hover:bg-secondary hover:text-white transition cursor-pointer"
          >
            <ChevronRight size={20} />
          </button>
        </div>

        {/* CAROUSEL */}
        <div className="overflow-hidden md:overflow-hidden px-4">
          <div
            className="
          flex gap-6 md:gap-8
          overflow-x-auto md:overflow-visible
          no-scrollbar
          scroll-smooth snap-x snap-mandatory
          md:transition-transform md:duration-700 md:ease-out
        "
            style={{
              transform: isMdUp ? `translateX(-${index * (100 / visibleCount)}%)` : "none",
            }}
          >
            {products.map((product, i) => {
              const mainImg = product.image || "/images/placeholder.webp";
              const hoverImg = product.hoverImage;
              const cardKey = `${product.product_id ?? product.id}-${product.selectedVariant ?? i}`;
              const { sellPrice, mrp } = getProductListDisplayPrice(product);
              const priceStr = sellPrice
                ? `₹${Number(sellPrice).toLocaleString("en-IN")}`
                : "";
              const mrpStr = mrp
                ? `₹${Number(mrp).toLocaleString("en-IN")}`
                : undefined;

              return (
                <div
                  key={`${product.id}-${i}`}
                  ref={(el) => {
                    if (el) cardsRef.current[i] = el;
                  }}
                  className="
                    min-w-[80%] sm:min-w-[60%] 
                    md:min-w-[31%]
                    flex-shrink-0
                    snap-start
                  "
                >
                  <ProductCard
                    id={product.seo ?? product.id}
                    title={product.name}
                    price={priceStr}
                    mrp={mrpStr}
                    rating={product.rating}
                    reviewCount={product.reviewCount}
                    discountPercent={product.discountPercent}
                    inStock={product.inStock}
                    wished={
                      product.selectedVariant
                        ? isVariantInWishlist(
                            wishlistItems,
                            String(product.selectedVariant),
                            product.defaultMetalComponentId
                              ? String(product.defaultMetalComponentId)
                              : undefined,
                          )
                        : false
                    }
                    wishlistLoading={wishlistBusyKeys.has(cardKey)}
                    onToggleWishlist={() => handleToggleWishlist(product, cardKey)}
                    image={mainImg}
                    hoverImage={hoverImg}
                    isBestSeller={product.features?.includes("bestSeller")}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
