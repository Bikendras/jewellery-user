"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { X, Gift, Sparkles, Check } from "lucide-react";
import { GIFT_WRAP_OPTIONS, getGiftWrapOption } from "@/lib/giftWrapOptions";
import { formatInr } from "@/lib/formatInr";
import { stopScroll, startScroll } from "@/app/components/providers/SmoothScroll";

type Props = {
  value: string | null;
  onChange: (type: string | null) => void;
  label?: string;
  className?: string;
  selectClassName?: string;
};

const giftImages: Record<string, string> = {
  classic: "/images/gifts/pink-box.png",
  premium: "/images/gifts/satin-box.png",
  luxury: "/images/gifts/royal-velvet-box.png",
  festive: "/images/gifts/premium-box.png",
};

const giftDescriptions: Record<string, string> = {
  classic: "Elegant classic wrapping with satin ribbon for a timeless presentation.",
  premium: "Luxurious premium wrap with delicate detailing and a sophisticated finish.",
  luxury: "Opulent velvet box packaging with premium craftsmanship and refined elegance.",
  festive: "Celebratory festive wrap with vibrant accents for special occasions.",
};

export default function GiftWrapSelect({
  value,
  onChange,
  label = "Type of gifting",
  className = "",
  selectClassName = "",
}: Props) {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const selectedOption = value ? getGiftWrapOption(value) : null;

  const handleOpen = () => setOpen(true);

  const handleClose = () => {
    setClosing(true);
    setTimeout(() => {
      setClosing(false);
      setOpen(false);
    }, 500);
  };

  const handleSelect = (id: string | null) => {
    onChange(id);
    setClosing(true);
    setTimeout(() => {
      setClosing(false);
      setOpen(false);
    }, 500);
  };

  useEffect(() => {
    if (!open) return;
    const scrollY = window.scrollY;
    stopScroll();
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.left = "0";
    document.body.style.right = "0";
    document.body.style.width = "100%";
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.left = "";
      document.body.style.right = "";
      document.body.style.width = "";
      document.body.style.overflow = "";
      window.scrollTo(0, scrollY);
      startScroll();
    };
  }, [open]);

  return (
    <>
      <div className={className}>
        {!value && (
          <button
            type="button"
            onClick={handleOpen}
            className="w-full border border-dashed border-secondary/40 bg-secondary/[0.02] rounded-xl p-3 flex items-center gap-3 hover:bg-secondary/5 hover:border-secondary/60 transition-all duration-300"
          >
            <div className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center shrink-0">
              <Gift size={18} className="text-secondary" />
            </div>
            <div className="text-left">
              <p className="text-sm font-medium text-text-primary">Add Gift Wrap</p>
              <p className="text-xs text-text-secondary mt-0.5">Make it extra special</p>
            </div>
          </button>
        )}

        {selectedOption && (
          <div className="flex items-center gap-3 border border-secondary/30 bg-white rounded-xl p-3">
            <div className="relative w-14 h-14 rounded-md overflow-hidden bg-secondary/10 shrink-0">
              <Image
                src={giftImages[selectedOption.id]}
                alt={selectedOption.name}
                fill
                className="object-cover"
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs tracking-[1px]   font-medium text-text-primary truncate">
                {selectedOption.name}
              </p>
              <p className="text-xs text-secondary font-medium mt-0.5">
                + {formatInr(selectedOption.charge)}
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpen}
              className="text-xs text-secondary underline whitespace-nowrap shrink-0 hover:text-secondary/70 transition"
            >
              Change
            </button>
          </div>
        )}
      </div>

      {open && (
        <div
          data-lenis-prevent
          className={`fixed inset-0 z-[999] flex items-center justify-center px-4 cursor-pointer ${
            closing
              ? "animate-[fadeOut_0.2s_cubic-bezier(0.165,0.84,0.44,1)_forwards]"
              : "animate-[fadeIn_0.2s_cubic-bezier(0.165,0.84,0.44,1)_forwards]"
          }`}
          style={{
            background: closing ? "rgba(0,0,0,0)" : "rgba(0,0,0,0.75)",
            backdropFilter: "blur(8px)",
          }}
          onClick={handleClose}
        >
          <div
            className={`relative bg-white w-full max-w-2xl rounded-[24px] shadow-2xl max-h-[90vh] overflow-y-auto overscroll-contain ${
              closing
                ? "animate-[blowUpModalTwo_0.3s_cubic-bezier(0.165,0.84,0.44,1)_forwards]"
                : "animate-[blowUpModal_0.3s_cubic-bezier(0.165,0.84,0.44,1)_forwards]"
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={handleClose}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white shadow-md flex items-center justify-center z-20"
            >
              <X size={16} />
            </button>

            <div className="bg-gradient-to-r from-secondary/5 via-secondary/10 to-secondary/5 px-6 py-6 border-b border-secondary/10">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-secondary/15 flex items-center justify-center shrink-0">
                  <Gift className="text-secondary" size={22} />
                </div>
                <div>
                  <h2 className="heading-font text-xl md:text-2xl text-text-primary">
                    Gift Wrapping
                  </h2>
                  <p className="text-text-secondary mt-0.5 text-sm">
                    Make your gift extra special with our premium wrapping.
                  </p>
                </div>
              </div>
            </div>

            <div className="px-6 py-5">
              <button
                onClick={() => handleSelect(null)}
                className={`w-full text-left border rounded-[16px] p-4 mb-3 transition-all duration-300 ${
                  !value
                    ? "border-secondary shadow-[0_0_0_2px_rgba(202,164,109,0.15)] bg-secondary/5"
                    : "border-text-secondary/10 hover:border-secondary/40"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      !value ? "bg-secondary text-white" : "bg-text-secondary/10 text-text-secondary"
                    }`}>
                      <X size={16} />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-text-primary">No Gift Wrap</p>
                      <p className="text-xs text-text-secondary mt-0.5">Skip gift wrapping</p>
                    </div>
                  </div>
                  {!value && (
                    <div className="w-6 h-6 rounded-full bg-secondary flex items-center justify-center">
                      <Check size={14} className="text-white" />
                    </div>
                  )}
                </div>
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {GIFT_WRAP_OPTIONS.map((opt) => {
                  const active = value === opt.id;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => handleSelect(opt.id)}
                      className={`relative text-left border rounded-[16px] overflow-hidden transition-all duration-300 ${
                        active
                          ? "border-secondary shadow-[0_0_0_2px_rgba(202,164,109,0.15)]"
                          : "border-text-secondary/10 hover:border-secondary/40"
                      }`}
                    >
                      <div className="p-3">
                        <div className="relative h-[100px] rounded-[10px] overflow-hidden mb-3 bg-secondary/5">
                          <Image
                            src={giftImages[opt.id]}
                            alt={opt.name}
                            fill
                            className="object-cover"
                          />
                        </div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <h3 className="text-sm font-medium text-text-primary truncate">
                              {opt.name}
                            </h3>
                            <p className="text-xs text-text-secondary mt-1 leading-relaxed line-clamp-2">
                              {giftDescriptions[opt.id]}
                            </p>
                            <div className="mt-2 text-secondary font-semibold text-sm">
                              + {formatInr(opt.charge)}
                            </div>
                          </div>
                          <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 transition-all duration-300 ${
                            active
                              ? "bg-secondary border-secondary"
                              : "border-text-secondary/20"
                          }`}>
                            {active && <Check size={13} className="text-white" />}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 bg-secondary/5 border border-secondary/10 rounded-[16px] p-4">
                <div className="flex items-center gap-2 text-secondary   tracking-[2px] text-xs font-semibold mb-3">
                  <Sparkles size={13} />
                  What's Included
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    "Premium jewellery gift box",
                    "Luxury satin ribbon & bow",
                    "Gift message card",
                    "Elegant outer packaging",
                  ].map((item) => (
                    <div key={item} className="flex items-center gap-2.5">
                      <div className="w-4 h-4 rounded-full bg-secondary/20 text-secondary flex items-center justify-center shrink-0">
                        <Check size={10} />
                      </div>
                      <p className="text-xs text-text-secondary">{item}</p>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        </div>
      )}
    </>
  );
}
