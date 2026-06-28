"use client";

import Image from "next/image";
import { Gift } from "lucide-react";
import { getGiftWrapOption } from "@/lib/giftWrapOptions";
import { formatInr } from "@/lib/formatInr";

const giftImages: Record<string, string> = {
  classic: "/images/gifts/pink-box.png",
  premium: "/images/gifts/satin-box.png",
  luxury: "/images/gifts/royal-velvet-box.png",
  festive: "/images/gifts/premium-box.png",
};

type Props = {
  type: string | null;
  name: string;
  charge: number;
  className?: string;
};

export default function GiftWrapDisplay({ type, name, charge, className = "" }: Props) {
  const option = type ? getGiftWrapOption(type) : null;
  const imageSrc = type ? giftImages[type] : null;

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="relative w-12 h-12 rounded-md overflow-hidden bg-secondary/10 shrink-0">
        {imageSrc ? (
          <Image src={imageSrc} alt={name} fill className="object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Gift size={16} className="text-secondary/50" />
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs tracking-[1px]   font-medium text-text-primary truncate">
          {option?.name || name || "Gift wrap"}
        </p>
        <p className="text-xs text-secondary font-medium mt-0.5">
          + {formatInr(charge)}
        </p>
      </div>
    </div>
  );
}
