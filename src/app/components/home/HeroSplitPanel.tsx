"use client";

import { useRef, useEffect, useCallback } from "react";
import gsap from "gsap";

const PANEL_COUNT = 5;

interface HeroSplitPanelProps {
  mediaSrc: string;
  type: "image" | "video";
  isActive: boolean;
  onAnimateIn?: () => void;
}

export default function HeroSplitPanel({ mediaSrc, type, isActive, onAnimateIn }: HeroSplitPanelProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const panelsRef = useRef<(HTMLDivElement | null)[]>([]);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const onCompleteRef = useRef(onAnimateIn);

  onCompleteRef.current = onAnimateIn;

  const setPanelRef = useCallback((el: HTMLDivElement | null, i: number) => {
    panelsRef.current[i] = el;
  }, []);

  useEffect(() => {
    if (tlRef.current) {
      tlRef.current.kill();
      tlRef.current = null;
    }

    if (!isActive) return;

    const panels = panelsRef.current.filter(Boolean) as HTMLDivElement[];
    if (panels.length !== PANEL_COUNT) return;

    const tl = gsap.timeline({ paused: true });
    tlRef.current = tl;

    const fromMap = [
      { x: "-120%", y: "0%", scale: 0.85 },
      { x: "0%", y: "-120%", scale: 0.85 },
      { x: "0%", y: "0%", scale: 0.3 },
      { x: "0%", y: "120%", scale: 0.85 },
      { x: "120%", y: "0%", scale: 0.85 },
    ];

    gsap.set(panels, { opacity: 0, x: 0, y: 0, scale: 1 });
    gsap.set(panels[2], { scale: 0.3 });
    gsap.set(panels, {
      x: (i: number) => fromMap[i].x,
      y: (i: number) => fromMap[i].y,
    });

    tl.to(panels[2], {
      x: "0%",
      y: "0%",
      scale: 1,
      opacity: 1,
      duration: 1.2,
      ease: "power3.out",
    })
      .to([panels[1], panels[3]], {
        x: "0%",
        y: "0%",
        scale: 1,
        opacity: 1,
        duration: 1.3,
        ease: "power4.out",
      }, "-=0.5")
      .to([panels[0], panels[4]], {
        x: "0%",
        y: "0%",
        scale: 1,
        opacity: 1,
        duration: 1.3,
        ease: "power4.out",
      }, "-=0.7")
      .call(() => {
        onCompleteRef.current?.();
      });

    tl.play();

    return () => {
      if (tlRef.current) {
        tlRef.current.kill();
        tlRef.current = null;
      }
    };
  }, [isActive, mediaSrc, type]);

  if (!mediaSrc) return null;

  return (
    <div ref={containerRef} className="absolute inset-0 overflow-hidden" style={{ transform: "translateZ(0)" }}>
      {Array.from({ length: PANEL_COUNT }, (_, i) => (
        <div
          key={i}
          ref={(el) => setPanelRef(el, i)}
          className="absolute top-0 h-full overflow-hidden will-change-transform"
          style={{
            width: `calc(20% + 1px)`,
            left: i === 0 ? "0" : `calc(${i * 20}% - 1px)`,
          }}
        >
          {type === "image" ? (
            <div
              className="absolute top-0 h-full"
              style={{
                width: `${PANEL_COUNT * 100}%`,
                left: `${-i * 100}%`,
                backgroundImage: `url(${mediaSrc})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
                backgroundRepeat: "no-repeat",
              }}
            />
          ) : (
            <video
              src={mediaSrc}
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              className="absolute top-0 h-full pointer-events-none"
              style={{
                width: `${PANEL_COUNT * 100}%`,
                left: `${-i * 100}%`,
                objectFit: "cover",
              }}
            />
          )}
        </div>
      ))}
    </div>
  );
}
