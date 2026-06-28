"use client";

import { useEffect, useMemo } from "react";
import { motion } from "framer-motion";

interface ReviewThankYouProps {
  onContinue: () => void;
  rating?: number;
  reviewText?: string;
  photoCount?: number;
  videoCount?: number;
  photos?: File[];
  videos?: File[];
}

export default function ReviewThankYou({
  onContinue,
  rating = 0,
  reviewText = "",
  photoCount = 0,
  videoCount = 0,
  photos = [],
  videos = [],
}: ReviewThankYouProps) {
  const photoPreviews = useMemo(
    () => photos.map((file) => ({ name: file.name, url: URL.createObjectURL(file) })),
    [photos],
  );
  const videoPreviews = useMemo(
    () => videos.map((file) => ({ name: file.name, url: URL.createObjectURL(file) })),
    [videos],
  );

  useEffect(() => {
    return () => {
      photoPreviews.forEach((item) => URL.revokeObjectURL(item.url));
      videoPreviews.forEach((item) => URL.revokeObjectURL(item.url));
    };
  }, [photoPreviews, videoPreviews]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] py-10 px-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="text-center"
      >
        <h2 className="heading-font text-4xl md:text-5xl text-text-primary font-light tracking-wide">
          Thank you
        </h2>
        <p className="text-sm text-text-secondary mt-3">
          Your review was submitted
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.15, ease: "easeOut" }}
        className="w-full max-w-sm mt-6 rounded-xl border border-secondary/20 bg-white p-4 text-left"
      >
        <p className="text-xs   tracking-[2px] text-text-secondary">Your review</p>
        <p className="mt-2 text-sm text-text-primary">
          Rating: <span className="font-semibold">{rating}/5</span>
        </p>
        {reviewText.trim() ? (
          <p className="mt-2 line-clamp-3 text-sm text-text-secondary">{reviewText.trim()}</p>
        ) : null}
        {photoCount || videoCount ? (
          <p className="mt-2 text-xs text-text-secondary">
            Uploaded {photoCount} photo{photoCount === 1 ? "" : "s"}
            {videoCount ? ` and ${videoCount} video${videoCount === 1 ? "" : "s"}` : ""}
          </p>
        ) : null}
        {(photoPreviews.length > 0 || videoPreviews.length > 0) && (
          <div className="mt-3 flex flex-wrap gap-2">
            {photoPreviews.map((item) => (
              <div
                key={item.url}
                className="h-16 w-16 overflow-hidden rounded-xl border border-secondary/20 bg-gray-100"
              >
                {/* Blob preview is local-only before closing the submitted modal. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.url} alt={item.name} className="h-full w-full object-cover" />
              </div>
            ))}
            {videoPreviews.map((item) => (
              <video
                key={item.url}
                src={item.url}
                controls
                muted
                playsInline
                className="h-16 w-24 rounded-xl border border-secondary/20 bg-black object-cover"
                aria-label={item.name || "Uploaded review video"}
              />
            ))}
          </div>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4, delay: 0.4 }}
        className="w-full flex justify-end mt-8"
      >
        <button
          type="button"
          onClick={onContinue}
          className="h-12 px-8 bg-secondary text-white text-xs font-semibold   tracking-[2px] hover:opacity-90 transition rounded-[var(--radius-md)]"
        >
          Continue
        </button>
      </motion.div>
    </div>
  );
}
