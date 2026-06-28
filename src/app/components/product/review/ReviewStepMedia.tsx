"use client";

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { ImagePlus, Video, X } from "lucide-react";

interface ReviewStepMediaProps {
  photos: File[];
  videos: File[];
  onAddPhotos: (files: FileList | null) => void;
  onAddVideo: (files: FileList | null) => void;
  onRemovePhoto: (index: number) => void;
  onRemoveVideo: (index: number) => void;
}

export default function ReviewStepMedia({
  photos,
  videos,
  onAddPhotos,
  onAddVideo,
  onRemovePhoto,
  onRemoveVideo,
}: ReviewStepMediaProps) {
  const photoInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex flex-col items-center py-8">
      <motion.h2
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="heading-font text-2xl md:text-3xl text-text-primary font-light tracking-wide"
      >
        Show it off
      </motion.h2>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="text-sm text-text-secondary mt-2"
      >
        We&apos;d love to see it in action!
      </motion.p>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.15 }}
        className="w-full max-w-sm mt-8 rounded-xl border border-secondary/20 bg-[#faf8f5] p-6"
      >
        <p className="text-center text-sm text-text-secondary mb-5">
          Get <span className="font-semibold text-secondary">₹200 off</span> your next purchase
        </p>

        <div className="space-y-3">
          <button
            type="button"
            onClick={() => photoInputRef.current?.click()}
            className="w-full h-12 border-2 border-secondary bg-white text-secondary text-xs font-semibold   tracking-[2px] hover:bg-secondary hover:text-white transition-all duration-300 flex items-center justify-center gap-2 rounded-[var(--radius-md)]"
          >
            <ImagePlus size={16} />
            Add photos
          </button>
          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden rounded-xl"
            onChange={(e) => onAddPhotos(e.target.files)}
          />

          <button
            type="button"
            onClick={() => videoInputRef.current?.click()}
            className="w-full h-12 border-2 border-secondary bg-white text-secondary text-xs font-semibold   tracking-[2px] hover:bg-secondary hover:text-white transition-all duration-300 flex items-center justify-center gap-2 rounded-[var(--radius-md)]"
          >
            <Video size={16} />
            Add video
          </button>
          <input
            ref={videoInputRef}
            type="file"
            accept="video/*"
            className="hidden rounded-xl"
            onChange={(e) => onAddVideo(e.target.files)}
          />
        </div>

        {photos.length > 0 && (
          <div className="mt-5">
            <p className="text-xs text-text-secondary mb-2   tracking-[1px]">
              Photos ({photos.length})
            </p>
            <div className="flex flex-wrap gap-2">
              {photos.map((file, i) => (
                <div key={i} className="relative w-16 h-16 rounded-xl overflow-hidden border border-secondary/20 group">
                  <img
                    src={URL.createObjectURL(file)}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => onRemovePhoto(i)}
                    className="rounded-xl absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
                  >
                    <X size={14} className="text-white" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {videos.length > 0 && (
          <div className="mt-3">
            <p className="text-xs text-text-secondary mb-2   tracking-[1px]">
              Videos ({videos.length})
            </p>
            <div className="flex flex-wrap gap-2">
              {videos.map((file, i) => (
                <div key={i} className="relative w-16 h-16 rounded-xl overflow-hidden border border-secondary/20 group bg-black/5 flex items-center justify-center">
                  <Video size={20} className="text-text-secondary" />
                  <button
                    type="button"
                    onClick={() => onRemoveVideo(i)}
                    className="rounded-xl absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
                  >
                    <X size={14} className="text-white" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
