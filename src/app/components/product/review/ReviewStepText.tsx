"use client";

import { motion } from "framer-motion";

interface ReviewStepTextProps {
  value: string;
  onChange: (val: string) => void;
  onSubmit: () => void;
  canSubmit: boolean;
  submitting: boolean;
  error?: string;
}

export default function ReviewStepText({
  value,
  onChange,
  onSubmit,
  canSubmit,
  submitting,
  error,
}: ReviewStepTextProps) {
  return (
    <div className="flex flex-col items-center py-10">
      <motion.h2
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="heading-font text-2xl md:text-3xl text-text-primary font-light tracking-wide"
      >
        Tell us more!
      </motion.h2>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="w-full mt-8"
      >
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Share your experience"
          rows={5}
          className="w-full resize-none rounded-[var(--radius-md)] border border-secondary/30 bg-white px-5 py-4 text-sm text-text-primary placeholder: text-text-secondary focus:outline-none focus:border-secondary transition-colors duration-200"
        />
      </motion.div>

      {error ? (
        <p className="mt-3 w-full text-right text-sm text-red-600">{error}</p>
      ) : null}

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4, delay: 0.2 }}
        className="w-full flex justify-end mt-6"
      >
        <button
          type="button"
          onClick={onSubmit}
          disabled={!canSubmit || submitting}
          className="h-12 px-8 bg-secondary text-white text-xs font-semibold   tracking-[2px] hover:opacity-90 transition disabled:opacity-40 disabled:cursor-not-allowed rounded-[var(--radius-md)] flex items-center justify-center gap-2"
        >
          {submitting ? (
            <>
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Submitting
            </>
          ) : (
            "Submit"
          )}
        </button>
      </motion.div>
    </div>
  );
}
