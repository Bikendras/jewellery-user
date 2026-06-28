"use client";

import { useState } from "react";
import { ChevronDown, Gift } from "lucide-react";
import { formatInr } from "@/lib/formatInr";

interface PriceBreakdownProps {
  subtotal: number;
  taxAmount?: number;
  discountAmount: number;
  appliedCouponCode: string | null;
  giftWrap: boolean;
  giftWrapType: string | null;
  giftWrapName: string;
  giftWrapCharge: number;
  total: number;
  shippingText?: string;
}

export default function PriceBreakdown({
  subtotal,
  taxAmount = 0,
  discountAmount,
  appliedCouponCode,
  giftWrap,
  giftWrapType,
  giftWrapName,
  giftWrapCharge,
  total,
  shippingText,
}: PriceBreakdownProps) {
  const [open, setOpen] = useState(true);
  const hasGiftWrap = giftWrap && giftWrapCharge > 0;
  const hasDiscount = discountAmount > 0 && appliedCouponCode;

  return (
    <div className="mb-6">
      <div className="flex justify-between items-start">
        <div className="flex flex-col">
          <div className="text-sm">Estimated total</div>
          <div className=" text-xs text-text-secondary">
            Taxes, Discounts and{" "}
            <span>
              <a href="#" className="cursor-pointer border-b border-text-secondary/20">
                shipping
              </a>
            </span>{" "}
            calculated at checkout
          </div>
        </div>
        <div className="text-xl font-medium text-text-primary">{formatInr(total)}</div>
      </div>

      {open && (
        <div className="mt-4 space-y-2.5 border-t border-secondary/10 pt-4">
          <div className="flex justify-between items-center text-sm">
            <span className="text-text-secondary">Subtotal</span>
            <span className="text-text-primary">{formatInr(subtotal)}</span>
          </div>

          {hasDiscount && appliedCouponCode && (
            <div className="flex justify-between items-center text-sm">
              <span className="text-green-700">Discount</span>
              <span className="text-green-700">- {formatInr(discountAmount)}</span>
            </div>
          )}

          {hasGiftWrap && (
            <div className="flex justify-between items-center text-sm">
              <span className="text-text-secondary flex items-center gap-2">
                <Gift size={14} className="text-secondary" />
                Gift Wrap
              </span>
              <span className="text-text-primary">+ {formatInr(giftWrapCharge)}</span>
            </div>
          )}

          <div className="flex justify-between items-center text-sm">
            <span className="text-text-secondary">Shipping</span>
            <span className="text-text-primary">{shippingText ?? "Calculated at checkout"}</span>
          </div>

          <div className="flex justify-between items-center text-sm">
            <span className="text-text-secondary">Tax</span>
            <span className="text-text-primary">
              {taxAmount > 0 ? formatInr(taxAmount) : "—"}
            </span>
          </div>

          <div className="flex justify-between items-center text-sm font-medium pt-2.5 border-t border-secondary/10">
            <span className="text-text-primary">Estimated total</span>
            <span className="text-text-primary">{formatInr(total)}</span>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1 mt-2 text-xs text-text-secondary hover:text-secondary transition-colors"
      >
        <span>{open ? "Hide" : "View"} details</span>
        <ChevronDown
          size={12}
          className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`}
        />
      </button>
    </div>
  );
}
