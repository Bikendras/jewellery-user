"use client";

import { useState } from "react";
import { Star, Verified, Video } from "lucide-react";
import Image from "next/image";
import type { ProductReview } from "@/features/products/productApi";
import { resolveMediaUrl } from "@/features/products/productMapper";

function formatReviewDate(value: string): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const diffMs = Date.now() - date.getTime();
  const day = 24 * 60 * 60 * 1000;
  if (diffMs < day) return "Today";
  const days = Math.floor(diffMs / day);
  if (days < 7) return `${days} day${days > 1 ? "s" : ""} ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks} week${weeks > 1 ? "s" : ""} ago`;
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function ReviewCard({ review }: { review: ProductReview }) {
  const images = review.images ?? [];
  const videos = review.videos ?? [];
  const [expanded, setExpanded] = useState(false);
  const isLongText = review.text.trim().length > 180;

  return (
    <div className="break-inside-avoid mb-4 rounded-xl border border-secondary/[0.15] bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2 mb-2">
        <div className="w-8 h-8 rounded-full bg-secondary/10 flex items-center justify-center text-xs font-semibold text-secondary">
          {review.name.charAt(0)}
        </div>
        <div>
          <div className="flex items-center gap-1">
            <span className="text-sm font-medium text-text-primary">{review.name}</span>
            {review.verified && <Verified size={12} className="text-secondary" />}
          </div>
          <span className="text-xs text-text-secondary">{formatReviewDate(review.date)}</span>
        </div>
      </div>

      <div className="flex items-center gap-0.5 mb-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <Star
            key={i}
            size={12}
            className={i < review.rating ? "fill-secondary text-secondary" : "fill-none text-text-secondary"}
            strokeWidth={i < review.rating ? 0 : 1.5}
          />
        ))}
      </div>

      {(images.length > 0 || videos.length > 0) && (
        <div className="flex gap-1.5 mb-2">
          {images.map((media, i) => (
            <div
              key={`${media.url}-${i}`}
              className="relative w-14 h-14 rounded-xl overflow-hidden bg-gray-100 border border-secondary/10"
            >
              <Image
                src={resolveMediaUrl(media.url)}
                alt=""
                fill
                sizes="56px"
                className="object-cover rounded-xl"
              />
            </div>
          ))}
          {videos.map((media, i) => (
            <a
              key={`${media.url}-${i}`}
              href={resolveMediaUrl(media.url)}
              target="_blank"
              rel="noreferrer"
              className="w-14 h-14 rounded-xl overflow-hidden bg-black/5 border border-secondary/10 flex items-center justify-center"
              aria-label="Open review video"
            >
              <Video size={18} className="text-text-secondary" />
            </a>
          ))}
        </div>
      )}

      {review.text ? (
        <div>
          <p className={`text-xs text-text-secondary leading-6 ${expanded ? "" : "line-clamp-4"}`}>
            {review.text}
          </p>
          {isLongText ? (
            <button
              type="button"
              onClick={() => setExpanded((value) => !value)}
              className="rounded-xl mt-1 text-xs font-medium text-secondary underline hover:no-underline"
            >
              {expanded ? "less" : "see"}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export default function CustomerReviews({
  reviews,
  loading = false,
  maxItems,
}: {
  reviews: ProductReview[];
  loading?: boolean;
  maxItems?: number;
}) {
  if (loading) {
    return <p className="text-sm text-text-secondary">Loading reviews...</p>;
  }

  if (!reviews.length) {
    return <p className="text-sm text-text-secondary">No reviews yet. Be the first to review this item.</p>;
  }

  return (
    <div>
      {/* <h3 className="text-sm   tracking-[3px] text-text-primary mb-5">
        Customer Reviews
      </h3> */}

      <div className="columns-1 sm:columns-2 gap-4">
        {(maxItems ? reviews.slice(0, maxItems) : reviews).map((review) => (
          <ReviewCard key={review.id} review={review} />
        ))}
      </div>
    </div>
  );
}
