"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Star } from "lucide-react";

interface ReviewStepRatingProps {
  rating: number;
  onRate: (val: number) => void;
}

const labels = ["Dislike it", "", "", "", "Love it!"];

export default function ReviewStepRating({ rating, onRate }: ReviewStepRatingProps) {
  const [hover, setHover] = useState(0);

  return (
    <div className="flex flex-col items-center justify-center min-h-[320px] py-10">
      <motion.h2
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="heading-font text-2xl md:text-3xl text-text-primary font-light tracking-wide text-center"
      >
        How would you rate this item?
      </motion.h2>

      <motion.div
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, delay: 0.15, ease: "easeOut" }}
        className="flex items-center gap-2 mt-10 mb-6"
      >
        {[1, 2, 3, 4, 5].map((val) => {
          const filled = val <= (hover || rating);
          return (
            <button
              key={val}
              type="button"
              onClick={() => onRate(val)}
              onMouseEnter={() => setHover(val)}
              onMouseLeave={() => setHover(0)}
              className="rounded-xl transition-transform duration-150 hover:scale-110 active:scale-90 focus:outline-none"
              aria-label={`Rate ${val} star${val > 1 ? "s" : ""}`}
            >
              <Star
                size={40}
                className={`transition-all duration-200 ${
                  filled
                    ? "fill-secondary text-secondary drop-shadow-[0_0_6px_rgba(167,110,41,0.3)]"
                    : "fill-none text-text-secondary"
                }`}
                strokeWidth={filled ? 0 : 1.5}
              />
            </button>
          );
        })}
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3, delay: 0.3 }}
        className="flex items-center justify-between w-full max-w-[260px] text-xs text-text-secondary tracking-wide"
      >
        <span className={hover >= 3 ? "opacity-40" : ""}>Dislike it</span>
        <span className={hover <= 3 && hover !== 0 ? "opacity-40" : ""}>Love it!</span>
      </motion.div>
    </div>
  );
}
