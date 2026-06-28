"use client";

import { Heart } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

type WishlistButtonProps = {
  wished: boolean;
  onToggle?: () => void | Promise<void>;
  disabled?: boolean;
  className?: string;
};

export default function WishlistButton({
  wished,
  onToggle,
  disabled = false,
  className = "",
}: WishlistButtonProps) {
  return (
    <motion.button
      type="button"
      disabled={disabled}
      aria-busy={disabled}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (disabled) return;
        void onToggle?.();
      }}
      whileTap={{ scale: 0.82 }}
      whileHover={{ scale: 1.08 }}
      transition={{ type: "spring", stiffness: 300 }}
      className={`
        absolute md:top-2 md:right-2 top-1 right-1 z-30
        w-8 h-8 rounded-full
        bg-white/90 backdrop-blur-md
        border border-secondary/30
        shadow-md hover:shadow-xl
        flex items-center justify-center
        overflow-hidden
        group
        ${disabled ? "opacity-50 cursor-not-allowed pointer-events-none" : ""}
        ${className}
      `}
    >
      {/* Glow */}
      <motion.div
        animate={{
          opacity: wished ? 1 : 0,
          scale: wished ? 1 : 0.5,
        }}
        transition={{ duration: 0.35 }}
        className="
          absolute inset-0
          bg-[#caa46d]/20
          blur-xl
          rounded-full
        "
      />

      {/* Fireworks */}
      <AnimatePresence>
        {wished && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            {[...Array(8)].map((_, i) => (
              <motion.span
                key={i}
                initial={{
                  opacity: 1,
                  scale: 0,
                  x: 0,
                  y: 0,
                }}
                animate={{
                  opacity: 0,
                  scale: 1.8,
                  x: Math.cos((i * 45 * Math.PI) / 180) * 18,
                  y: Math.sin((i * 45 * Math.PI) / 180) * 18,
                }}
                transition={{
                  duration: 0.6,
                  ease: "easeOut",
                  delay: i * 0.02,
                }}
                className="absolute w-1.5 h-1.5 rounded-full bg-[#caa46d]"
              />
            ))}
          </div>
        )}
      </AnimatePresence>

      {/* Heart */}
      <motion.div
        animate={
          wished
            ? {
                scale: [1, 1.35, 0.95, 1.15, 1],
                rotate: [0, -8, 8, -4, 0],
              }
            : {
                scale: 1,
                rotate: 0,
              }
        }
        transition={{ duration: 0.6 }}
        className="relative z-10"
      >
        <Heart
          size={18}
          strokeWidth={1.8}
          className={`
            transition-all duration-300
            ${
              wished
                ? "fill-secondary text-secondary"
                : "text-text-secondary group-hover:text-secondary"
            }
          `}
        />
      </motion.div>
    </motion.button>
  );
}