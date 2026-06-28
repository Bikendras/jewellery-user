"use client";

import { useState } from "react";
import { Gift } from "lucide-react";
import OfferCard from "./OfferCard";

interface Offer {
  id: string;
  title: string;
  description?: string;
  couponCode: string;
}

const defaultOffers: Offer[] = [
  {
    id: "1",
    title: "10% Off on Your First Order",
    description:
      "Sign up and get 10% off on your first purchase. Applicable on all jewellery categories. Minimum order value ₹2,500.",
    couponCode: "FIRST10",
  },
  {
    id: "2",
    title: "Free Shipping Across India",
    description:
      "Enjoy complimentary shipping on all orders. No minimum purchase required. Offer valid on standard delivery only.",
    couponCode: "FREESHIP",
  },
  {
    id: "3",
    title: "Extra ₹500 Off on Orders Above ₹5,000",
    description:
      "Get an additional ₹500 off when your order value exceeds ₹5,000. Cannot be clubbed with other discount coupons.",
    couponCode: "SAVE500",
  },
  {
    id: "4",
    title: "5% Extra Off on Bank Cards",
    description:
      "Use your credit or debit card to get an extra 5% discount. Applicable on all leading bank cards. Maximum discount ₹2,000.",
    couponCode: "BANK5",
  },
];

interface ProductOffersSectionProps {
  offers?: Offer[];
}

const VISIBLE_COUNT = 2;

export default function ProductOffersSection({ offers }: ProductOffersSectionProps) {
  const [showAll, setShowAll] = useState(false);
  const items = (offers ?? defaultOffers).slice(0, showAll ? undefined : VISIBLE_COUNT);
  const hiddenCount = (offers ?? defaultOffers).length - VISIBLE_COUNT;

  return (
    <div className="bg-gradient-to-b from-secondary/[0.04] to-transparent border border-secondary/15 p-5 md:p-6">
      <div className="flex items-baseline gap-2 mb-5">
        <span className="w-8 h-8 rounded-xl bg-secondary/15 flex items-center justify-center">
          <Gift size={16} className="text-secondary" />
        </span>
        <h3 className="text-base font-semibold text-text-primary">Offers For You</h3>
        <span className="text-[11px] text-text-secondary hidden sm:inline">(Can be applied at checkout)</span>
      </div>

      <div className="space-y-3">
        {items.map((offer) => (
          <OfferCard
            key={offer.id}
            title={offer.title}
            description={offer.description}
            couponCode={offer.couponCode}
          />
        ))}
      </div>

      {showAll ? (
        <button
          type="button"
          onClick={() => setShowAll(false)}
          className="w-full mt-3 py-3 text-xs font-medium text-text-secondary hover:text-secondary transition-colors border border-dashed border-secondary/25 hover:border-secondary/50 hover:bg-secondary/5"
        >
          Close
        </button>
      ) : hiddenCount > 0 ? (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="w-full mt-3 py-3 text-xs font-medium text-secondary hover:text-primary transition-colors  border border-dashed border-secondary/25 hover:border-secondary/50 hover:bg-secondary/5"
        >
          +{hiddenCount} more offer{hiddenCount > 1 ? "s" : ""}
        </button>
      ) : null}
    </div>
  );
}
