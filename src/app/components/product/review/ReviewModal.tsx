"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, X } from "lucide-react";
import ReviewStepRating from "./ReviewStepRating";
import ReviewStepMedia from "./ReviewStepMedia";
import ReviewStepText from "./ReviewStepText";
import ReviewThankYou from "./ReviewThankYou";
import { usePostProductReviewMutation } from "@/features/products/productApi";
import { toDisplayMessage } from "@/lib/utils";

interface ReviewModalProps {
  open: boolean;
  onClose: () => void;
  productId: string;
  onSubmitted?: () => void;
}

type Step = 0 | 1 | 2 | 3;

const stepVariants = {
  enter: (dir: number) => ({
    x: dir > 0 ? 200 : -200,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (dir: number) => ({
    x: dir > 0 ? -200 : 200,
    opacity: 0,
  }),
};

export default function ReviewModal({ open, onClose, productId, onSubmitted }: ReviewModalProps) {
  const [closing, setClosing] = useState(false);
  const [step, setStep] = useState<Step>(0);
  const [direction, setDirection] = useState(1);
  const [rating, setRating] = useState(0);
  const [photos, setPhotos] = useState<File[]>([]);
  const [videos, setVideos] = useState<File[]>([]);
  const [reviewText, setReviewText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [postProductReview] = usePostProductReviewMutation();
  const modalRef = useRef<HTMLDivElement>(null);

  const triggerClose = useCallback(() => {
    setClosing(true);
    setTimeout(() => {
      onClose();
      setClosing(false);
      setStep(0);
      setRating(0);
      setPhotos([]);
      setVideos([]);
      setReviewText("");
      setSubmitting(false);
      setSubmitError("");
    }, 500);
  }, [onClose]);

  const goTo = useCallback((s: Step, dir: number) => {
    setDirection(dir);
    setStep(s);
  }, []);

  const nextStep = useCallback(() => {
    if (step < 2) {
      goTo((step + 1) as Step, 1);
    }
  }, [step, goTo]);

  const prevStep = useCallback(() => {
    if (step > 0) {
      goTo((step - 1) as Step, -1);
    }
  }, [step, goTo]);

  const handleRate = useCallback(
    (val: number) => {
      setRating(val);
      setTimeout(() => nextStep(), 400);
    },
    [nextStep],
  );

  const handleAddPhotos = useCallback((files: FileList | null) => {
    if (!files) return;
    setPhotos((prev) => [...prev, ...Array.from(files)]);
    setTimeout(() => goTo(2, 1), 400);
  }, [goTo]);

  const handleAddVideo = useCallback((files: FileList | null) => {
    if (!files) return;
    setVideos((prev) => [...prev, ...Array.from(files)]);
    setTimeout(() => goTo(2, 1), 400);
  }, [goTo]);

  const handleRemovePhoto = useCallback((index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const handleRemoveVideo = useCallback((index: number) => {
    setVideos((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const canSubmit = rating > 0 && Boolean(productId);

  const handleSubmit = useCallback(async () => {
    if (!productId || !rating) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const formData = new FormData();
      formData.append("rating", String(rating));
      formData.append("review", reviewText.trim());
      photos.forEach((file) => formData.append("media", file));
      videos.forEach((file) => formData.append("media", file));

      const response = await postProductReview({ productId, data: formData }).unwrap();
      if (response?.variant === "error") {
        setSubmitError(response.messagge || response.message || "Could not submit review");
        return;
      }
      onSubmitted?.();
      goTo(3, 1);
    } catch (err) {
      setSubmitError(toDisplayMessage(err, "Could not submit review"));
    } finally {
      setSubmitting(false);
    }
  }, [goTo, onSubmitted, photos, postProductReview, productId, rating, reviewText, videos]);

  const handleSkip = useCallback(() => {
    if (step === 2) return;
    nextStep();
  }, [step, nextStep]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") triggerClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [open, triggerClose]);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    if (open && modalRef.current) {
      const firstFocusable = modalRef.current.querySelector<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      firstFocusable?.focus();
    }
  }, [open, step]);

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 z-[999] flex items-center justify-center px-4 ${
        closing
          ? "animate-[fadeOut_0.2s_cubic-bezier(0.165,0.84,0.44,1)_forwards]"
          : "animate-[fadeIn_0.2s_cubic-bezier(0.165,0.84,0.44,1)_forwards]"
      }`}
      style={{
        background: closing ? "rgba(0,0,0,0)" : "rgba(0,0,0,0.75)",
        backdropFilter: "blur(8px)",
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Review form"
    >
      <div
        ref={modalRef}
        className={`relative w-full max-w-lg overflow-hidden rounded-xl bg-white shadow-2xl ${
          closing
            ? "animate-[blowUpModalTwo_0.3s_cubic-bezier(0.165,0.84,0.44,1)_forwards]"
            : "animate-[blowUpModal_0.3s_cubic-bezier(0.165,0.84,0.44,1)_forwards]"
        }`}
      >
        {/* CLOSE */}
        <button
          type="button"
          onClick={triggerClose}
          className="rounded-xl absolute right-5 top-5 z-20 text-text-secondary hover:text-black transition"
          aria-label="Close review modal"
        >
          <X size={20} />
        </button>

        {/* STEP CONTENT */}
        <div className="px-6 pt-8 pb-4 min-h-[360px] overflow-y-auto max-h-[70vh]">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={step}
              custom={direction}
              variants={stepVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.3, ease: "easeInOut" }}
            >
              {step === 0 && <ReviewStepRating rating={rating} onRate={handleRate} />}
              {step === 1 && (
                <ReviewStepMedia
                  photos={photos}
                  videos={videos}
                  onAddPhotos={handleAddPhotos}
                  onAddVideo={handleAddVideo}
                  onRemovePhoto={handleRemovePhoto}
                  onRemoveVideo={handleRemoveVideo}
                />
              )}
              {step === 2 && (
                <ReviewStepText
                  value={reviewText}
                  onChange={setReviewText}
                  onSubmit={handleSubmit}
                  canSubmit={canSubmit}
                  submitting={submitting}
                  error={submitError}
                />
              )}
              {step === 3 && (
                <ReviewThankYou
                  onContinue={triggerClose}
                  rating={rating}
                  reviewText={reviewText}
                  photoCount={photos.length}
                  videoCount={videos.length}
                  photos={photos}
                  videos={videos}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* BOTTOM NAV */}
        {step < 3 && (
          <div className="flex items-center justify-between px-6 pb-6 pt-2 border-t border-secondary/10">
            <div className="w-20">
              {step > 0 && (
                <button
                  type="button"
                  onClick={prevStep}
                  className="rounded-xl flex items-center gap-1 text-xs text-text-secondary hover:text-text-primary transition   tracking-[1px]"
                >
                  <ChevronLeft size={14} />
                  Back
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              {[0, 1, 2].map((s) => (
                <div
                  key={s}
                  className={`h-1.5 rounded-full transition-all duration-500 ${
                    s === step
                      ? "w-6 bg-secondary"
                      : s < step
                        ? "w-1.5 bg-secondary/40"
                        : "w-1.5 bg-black/10"
                  }`}
                />
              ))}
            </div>

            <div className="w-20 flex justify-end">
              {step === 1 && (
                <button
                  type="button"
                  onClick={handleSkip}
                  className="rounded-xl text-xs text-text-secondary hover:text-text-primary transition   tracking-[1px]"
                >
                  Skip
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
