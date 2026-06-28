"use client";

import Image, { StaticImageData } from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import WishlistButton from "../ui/WishlistButton";
import BestsellerBadge from "../ui/BestsellerBadge";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { buildProductDetailUrl } from "@/lib/productDetailUrl";

type Props = {
  title: string;
  price: string;
  mrp?: string;
  discountPercent?: number;
  inStock?: boolean;
  wished?: boolean;
  onToggleWishlist?: () => void | Promise<void>;
  wishlistLoading?: boolean;
  onAddToCart?: () => void;
  inCart?: boolean;
  image: StaticImageData | string;
  hoverImage?: StaticImageData | string;
  id?: string;
  variantId?: string;
  metalComponentId?: string;
  rating?: number;
  reviewCount?: number;
  isBestSeller?: boolean;
  showViewProduct?: boolean;
};

function isGifUrl(src: string | StaticImageData): boolean {
  if (typeof src !== "string") return false;
  return /\.gif(\?|#|$)/i.test(src);
}

export default function ProductCard({
  title,
  price,
  mrp,
  inStock = true,
  wished = false,
  onToggleWishlist,
  wishlistLoading = false,
  onAddToCart,
  inCart = false,
  image,
  hoverImage,
  id,
  variantId,
  metalComponentId,
  rating,
  reviewCount,
  isBestSeller,
  showViewProduct = false,
}: Props) {
  const router = useRouter();
  const [localWished, setLocalWished] = useState(wished);
  useEffect(() => {
    setLocalWished(wished);
  }, [wished]);

  const handleWishlist = async () => {
    if (!onToggleWishlist || wishlistLoading) return;
    const previous = localWished;
    setLocalWished(!previous);
    try {
      await onToggleWishlist();
    } catch {
      setLocalWished(previous);
    }
  };

  const displayReviewCount = reviewCount;
  const productDetailHref = useMemo(
    () =>
      buildProductDetailUrl({
        id: id || "",
        variantId,
        metalComponentId,
      }),
    [id, variantId, metalComponentId],
  );
  const onProductDetail = () => {
    router.push(productDetailHref);
  };
  return (
    <motion.div
      className="group flex flex-col h-full"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      whileHover={{ y: -6 }}
    >
      {/* IMAGE AREA */}
      <div className="relative aspect-square overflow-hidden bg-[#f6f6f6] rounded-xl">
        <Link href={productDetailHref}>
          {/* Main Image */}
          <motion.div
            whileHover={{ scale: 1.05 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="h-full w-full rounded-xl"
          >
            <Image
              src={image}
              alt={title}
              fill
              unoptimized={isGifUrl(image)}
              className={`object-cover rounded-xl transition-all duration-700 ease-out
                ${hoverImage ? "opacity-100 group-hover:opacity-0" : ""}`}
            />
          </motion.div>

          {/* Hover Image */}
          {hoverImage && (
            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
              <Image
                src={hoverImage}
                alt={title}
                fill
                unoptimized={isGifUrl(hoverImage)}
                className="object-cover rounded-xl"
              />
            </div>
          )}
        </Link>

        {isBestSeller && <BestsellerBadge />}

        {/* RATINGS */}
        {rating !== undefined && (
          <div
            className="
      absolute bottom-0 left-0 z-20
      bg-white/95 backdrop-blur-sm
      rounded-tr-2xl 
      px-2 py-1
      flex items-center gap-1
      shadow-sm
      lg:opacity-100
      lg:group-hover:opacity-0
      lg:transition-all lg:duration-300
    "
          >
            <span className="text-[12px] md:text-xs font-medium text-text-primary">
              {rating.toFixed(1)}
            </span> 

            <span className="text-xs text-amber-500">★</span>

            {displayReviewCount !== undefined && (
              <>
                <span className="text-text-secondary text-xs">|</span>

                <span className="text-[12px] md:text-xs text-text-primary">{displayReviewCount}</span>
              </>
            )}
          </div>
        )}

        {/* VIEW PRODUCT - DESKTOP */}
        {(inStock || showViewProduct) && (
          <div className="hidden lg:block">
            <motion.button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onProductDetail();
              }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              transition={{ duration: 0.3 }}
              className="
        blob-btn rounded-xl
        absolute left-1/2 -translate-x-1/2 bottom-16
        w-[90%] h-[46px]
        text-sm tracking-[2px]  
        opacity-0 translate-y-8 pointer-events-none
        transition-all duration-500 ease-out
        group-hover:opacity-100 group-hover:translate-y-0
        group-hover:pointer-events-auto
        z-20
      "
            >
              View Product
              <span className="blob-btn__inner">
                <span className="blob-btn__blobs">
                  <span className="blob-btn__blob"></span>
                  <span className="blob-btn__blob"></span>
                  <span className="blob-btn__blob"></span>
                  <span className="blob-btn__blob"></span>
                </span>
              </span>
            </motion.button>
          </div>
        )}

        <WishlistButton
          wished={localWished}
          onToggle={handleWishlist}
          disabled={wishlistLoading}
        />
      </div>

      {/* CONTENT */}
      <div className="pt-3 flex flex-col flex-1">
        <h3 className="text-sm md:text-base leading-tight truncate">{title}</h3>
        <div className="mt-1 flex items-center  gap-2 flex-wrap">
          <p className="text-sm text-text-primary">{price}</p>
          {mrp && mrp !== price ? (
            <p className="text-xs text-text-secondary line-through">{mrp}</p>
          ) : null}
        </div>
      </div>
    </motion.div>
  );
}
