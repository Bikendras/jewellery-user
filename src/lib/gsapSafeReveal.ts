import gsap from "gsap";

type RevealOptions = {
  y?: number;
  duration?: number;
  stagger?: number;
};

/** Fade/slide reveal that does not set inline styles before the first paint (hydration-safe). */
export function gsapSafeReveal(target: gsap.TweenTarget, options: RevealOptions = {}) {
  const { y = 30, duration = 0.8, stagger = 0.06 } = options;
  return gsap.fromTo(
    target,
    { y, opacity: 0 },
    {
      y: 0,
      opacity: 1,
      duration,
      stagger,
      ease: "power3.out",
      clearProps: "opacity,transform",
      immediateRender: false,
    },
  );
}
