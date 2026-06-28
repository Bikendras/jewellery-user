"use client";

import { useEffect, useRef, useState } from "react";
import ProductCard from "../components/shop/ProductCard";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import {
  useGetWishlistPageQuery,
  useRemoveWishlistMutation,
} from "@/features/wishlist/wishlistApi";
import { clearWishlist } from "@/features/wishlist/wishlistSlice";
import { parseWishlistEntryKey } from "@/features/wishlist/wishlistUtils";
import gsap from "gsap";

export default function WishlistPage() {
  const dispatch = useAppDispatch();
  const [mounted, setMounted] = useState(false);
  const initialLoadDone = useRef(false);

  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  const wishlistItems = useAppSelector((s) => s.wishlist.items);
  const displayProducts = useAppSelector((s) => s.wishlist.products);

  const { isFetching } = useGetWishlistPageQuery(undefined, {
    skip: !mounted || !isAuthenticated,
    refetchOnMountOrArgChange: true,
  });

  const [removeWishlist] = useRemoveWishlistMutation();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    if (!isAuthenticated) {
      dispatch(clearWishlist());
    }
  }, [dispatch, isAuthenticated, mounted]);

  useEffect(() => {
    if (!mounted || !isAuthenticated) return;
    if (!isFetching) {
      initialLoadDone.current = true;
    }
  }, [isAuthenticated, isFetching, mounted]);

  useEffect(() => {
    if (!mounted || displayProducts.length === 0) return;
    const ctx = gsap.context(() => {
      gsap.from(".wishlist-fadeUp", {
        y: 30,
        opacity: 0,
        duration: 0.8,
        stagger: 0.06,
        ease: "power3.out",
        clearProps: "opacity,transform",
      });
    });
    return () => ctx.revert();
  }, [displayProducts.length, mounted]);

  const isInitialLoading = mounted && isAuthenticated && !initialLoadDone.current && isFetching;
  const itemCount = wishlistItems.length;

  if (!mounted) {
    return (
      <section className="space-y-6 md:space-y-8 py-6 md:py-8 px-2 md:px-4">
        <div>
          <h1 className="text-xl font-medium text-text-primary heading-font">Wishlist</h1>
          <p className="mt-1 text-sm md:text-base text-text-secondary">&nbsp;</p>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-6 md:space-y-8 py-6 md:py-8 px-2 md:px-4">
      <div className="wishlist-fadeUp">
        <h1 className="text-xl font-medium text-text-primary heading-font">Wishlist</h1>
        <p className="mt-1 text-sm md:text-base text-text-secondary">
          {isAuthenticated ? itemCount : 0} {itemCount === 1 ? "Item" : "Items"}
        </p>
      </div>

      {!isAuthenticated ? (
        <div className="wishlist-fadeUp rounded-[24px] md:rounded-xl bg-white border border-dashed border-secondary/20 p-8 md:p-12 text-center">
          <h3 className="heading-font text-2xl md:text-3xl text-secondary">
            Please login to use Wishlist
          </h3>
          <p className="mt-3 text-sm md:text-base text-text-secondary">
            Login required to save items to your account.
          </p>
        </div>
      ) : isInitialLoading ? null : itemCount === 0 ? (
        <EmptyWishlist />
      ) : (
        <div className="wishlist-fadeUp grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
          {displayProducts.map((p) => {
            const mainImg = p.image || "/images/placeholder.webp";
            const hoverImg = p.hoverImage;
            const sellPrice =
              p.offerPrice && p.offerPrice < p.price ? p.offerPrice : p.price;
            const priceStr = sellPrice
              ? `₹${Number(sellPrice).toLocaleString("en-IN")}`
              : "";
            const mrpStr =
              p.mrp && p.mrp > sellPrice
                ? `₹${Number(p.mrp).toLocaleString("en-IN")}`
                : undefined;
            const entryKey = p.wishlistEntryKey ?? String(p.selectedVariant ?? p.id);
            const { selectedVariant, metalComponentId } = parseWishlistEntryKey(entryKey);

            return (
              <div key={entryKey}>
                <ProductCard
                  id={p.seo ?? p.id}
                  variantId={selectedVariant || undefined}
                  metalComponentId={metalComponentId || undefined}
                  title={p.name}
                  price={priceStr}
                  mrp={mrpStr}
                  rating={p.rating}
                  reviewCount={p.reviewCount}
                  discountPercent={p.discountPercent}
                  inStock={p.inStock}
                  showViewProduct
                  wished
                  onToggleWishlist={() => {
                    if (!selectedVariant) return;
                    void removeWishlist({
                      variantId: selectedVariant,
                      ...(metalComponentId ? { metalComponent: metalComponentId } : {}),
                    });
                  }}
                  image={mainImg}
                  hoverImage={hoverImg}
                />
                <p className="sr-only">Click heart icon to remove from wishlist</p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function EmptyWishlist() {
  return (
    <div className="wishlist-fadeUp rounded-[24px] md:rounded-xl bg-white border border-dashed border-secondary/20 p-8 md:p-12 text-center">
      <h3 className="heading-font text-2xl md:text-3xl text-secondary">Your Wishlist is Empty</h3>
      <p className="mt-3 text-sm md:text-base text-text-secondary">
        Save jewellery pieces you love for later.
      </p>
    </div>
  );
}
