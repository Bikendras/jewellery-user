"use client";

import { motion } from "framer-motion";

type Props = {
  eyebrow: string;
  titleBefore: string;
  titleHighlight: string;
  description: string;
};

export default function AboutHeroContent({
  eyebrow,
  titleBefore,
  titleHighlight,
  description,
}: Props) {
  return (
    <motion.div
      initial={false}
      animate={{ opacity: 1 }}
      className="relative z-10 max-w-3xl text-center px-4"
    >
      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="text-sm md:text-xs tracking-[3px] text-white/80 mb-4"
      >
        {eyebrow}
      </motion.p>

      <motion.div
        initial={{ opacity: 0, scaleX: 0 }}
        animate={{ opacity: 1, scaleX: 1 }}
        transition={{ duration: 0.8, delay: 0.25 }}
        className="flex items-center justify-center gap-3 mb-6"
      >
        <span className="h-px w-12 bg-gradient-to-r from-transparent via-[#C8A46A] to-[#C8A46A]" />
        <span className="w-2 h-2 rotate-45 border border-secondary/50" />
        <span className="h-px w-12 bg-gradient-to-l from-transparent via-[#C8A46A] to-[#C8A46A]" />
      </motion.div>

      <motion.h1
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.3 }}
        className="heading-font text-3xl md:text-5xl lg:text-6xl text-white leading-tight"
      >
        {titleBefore} <br />
        <span className="text-secondary">{titleHighlight}</span>
      </motion.h1>

      <motion.p
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.5 }}
        className="mt-6 text-sm md:text-base text-white/85 leading-relaxed max-w-2xl mx-auto"
      >
        {description}
      </motion.p>
    </motion.div>
  );
}
