"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { X, Gift, Sparkles, Check } from "lucide-react";
import { formatInr } from "@/lib/formatInr";

type GiftWrapModalProps = {
  open: boolean;
  onClose: () => void;
  selectedWrap: string;
  setSelectedWrap: (value: string) => void;
};

const giftWraps = [
  {
    id: "pink-box",
    name: "Signature Pink Luxury Box",
    price: 199,
    image: "/images/gifts/pink-box.png",
    desc: "Our signature pink box with satin ribbon & luxury finish.",
  },
  {
    id: "silver-wrap",
    name: "Silver Satin Jewellery Wrap",
    price: 299,
    image: "/images/gifts/satin-box.png",
    desc: "Elegant silver wrap with satin bow & keepsake charm.",
  },
  {
    id: "velvet",
    name: "Royal Velvet Gift Packaging",
    price: 499,
    image: "/images/gifts/royal-velvet-box.png",
    desc: "Premium velvet box with luxury detailing.",
  },
  {
    id: "wedding",
    name: "Premium Wedding Edition Wrap",
    price: 799,
    image: "images/gifts/premium-box.png",
    desc: "Exclusive wedding edition luxury packaging.",
  },
];

export default function GiftWrapModal({
  open,
  onClose,
  selectedWrap,
  setSelectedWrap,
}: GiftWrapModalProps) {
  const [giftMessage, setGiftMessage] = useState("");
  const [closing, setClosing] = useState(false);

  const handleClose = () => {
    setClosing(true);
    setTimeout(() => {
      setClosing(false);
      onClose();
    }, 500);
  };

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

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 z-[999] flex items-center justify-center px-4 cursor-pointer ${
        closing
          ? "animate-[fadeOut_0.2s_cubic-bezier(0.165,0.84,0.44,1)_forwards]"
          : "animate-[fadeIn_0.2s_cubic-bezier(0.165,0.84,0.44,1)_forwards]"
      }`}
     style={{
  background: closing ? "rgba(255,255,255,0)" : "rgba(255,250,252,0.82)",
  backdropFilter: "blur(10px)",
}}
      onClick={handleClose}
    >
      <div
        className={`relative bg-white w-full max-w-3xl rounded-[24px] shadow-2xl max-h-[90vh] overflow-y-auto ${
          closing
            ? "animate-[blowUpModalTwo_0.3s_cubic-bezier(0.165,0.84,0.44,1)_forwards]"
            : "animate-[blowUpModal_0.3s_cubic-bezier(0.165,0.84,0.44,1)_forwards]"
        }`}
        onClick={(e) => e.stopPropagation()}
      >

        {/* CLOSE */}
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white shadow-md flex items-center justify-center z-20"
        >
          <X size={16} />
        </button>

        {/* TOP */}
        <div className="bg-gradient-to-r from-[#fff7fa] via-[#fffafb] to-[#fff1f6] px-6 py-5 border-b border-pink/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#ffe8f1] flex items-center justify-center shrink-0">
              <Gift className="text-pink" size={20} />
            </div>

            <div>
              <h2 className="heading-font text-xl md:text-2xl text-text-primary">
                Make Your Gift Extra Special ✨
              </h2>
              <p className="text-text-secondary mt-0.5 text-sm">
                Choose from our premium gift wrapping options.
              </p>
            </div>
          </div>
        </div>

        {/* CONTENT */}
        <div className="px-6 py-5">
          <div className="flex items-center gap-2 text-pink   tracking-[3px] text-xs font-semibold mb-4">
            <Sparkles size={13} />
            Choose Your Gift Wrap
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {giftWraps.map((wrap) => {
              const active = selectedWrap === wrap.id;

              return (
                <button
                  key={wrap.id}
                  onClick={() => setSelectedWrap(wrap.id)}
                  className={`relative text-left border rounded-xl overflow-hidden transition-all duration-300 ${
                    active
                      ? "border-pink shadow-[0_0_0_3px_rgba(255,95,162,0.1)]"
                      : "border-secondary/10 hover:border-pink/30"
                  }`}
                >
                  <div className="p-3.5">
                    <div className="relative h-[110px] rounded-[12px] overflow-hidden mb-3">
                      <Image
                        src={wrap.image}
                        alt={wrap.name}
                        fill
                        className="object-cover"
                      />
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-medium text-text-primary">
                          {wrap.name}
                        </h3>
                        <p className="text-xs text-text-secondary mt-1 leading-relaxed line-clamp-2">
                          {wrap.desc}
                        </p>
                        <div className="mt-2 text-pink font-semibold text-sm">
                          + {formatInr(wrap.price)}
                        </div>
                      </div>

                      <div
                        className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                          active
                            ? "bg-[#ff5fa2] border-pink"
                            : "border-secondary/10"
                        }`}
                      >
                        {active && <Check size={13} className="text-white" />}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* WHAT'S INCLUDED + MESSAGE */}
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-[#fff9fb] border border-pink/20 rounded-xl p-4">
              <div className="text-pink   tracking-[3px] text-xs font-semibold mb-3">
                What's Included
              </div>
              <div className="space-y-2.5">
                {[
                  "Premium jewellery gift box",
                  "Luxury satin ribbon & bow",
                  "Gift message card",
                  "Jewellery care card",
                  "Elegant outer packaging",
                ].map((item) => (
                  <div key={item} className="flex items-center gap-2.5">
                    <div className="w-4 h-4 rounded-full bg-[#ff5fa2] text-white flex items-center justify-center shrink-0">
                      <Check size={10} />
                    </div>
                    <p className="text-xs text-text-secondary">{item}</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="text-pink   tracking-[3px] text-xs font-semibold mb-3">
                Add A Personal Touch
              </div>
              <textarea
                value={giftMessage}
                onChange={(e) => setGiftMessage(e.target.value)}
                placeholder="Write your personalised message here..."
                className="w-full border border-secondary/10 rounded-[14px] p-3.5 h-[100px] outline-none focus:border-pink text-xs resize-none"
              />
            </div>
          </div>

          <button
            onClick={handleClose}
            className="w-full mt-5 h-[48px] rounded-full bg-gradient-to-r from-[#ff85bb] to-[#ffcee3] text-white font-medium tracking-wide text-base hover:opacity-90 transition"
          >
            Save Gift Wrap & Continue
          </button>
        </div>
      </div>
    </div>
  );
}