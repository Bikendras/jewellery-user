"use client";

import { useState } from "react";
import { Tag, ChevronDown, Copy, Check } from "lucide-react";

interface OfferCardProps {
  title: string;
  description?: string;
  couponCode: string;
}

export default function OfferCard({ title, description, couponCode }: OfferCardProps) {
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(couponCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
      const ta = document.createElement("textarea");
      ta.value = couponCode;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="bg-white border border-secondary/15 shadow-sm hover:shadow-md hover:border-secondary/30 transition-all duration-300">
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <span className="w-9 h-9 rounded-xl bg-secondary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
              <Tag size={16} className="text-secondary" />
            </span>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-text-primary">{title}</p>

              {description && (
                <button
                  type="button"
                  onClick={() => setExpanded(!expanded)}
                  className="flex items-center gap-1 mt-1 text-xs text-text-secondary hover:text-secondary transition-colors"
                >
                  <span>View details</span>
                  <ChevronDown
                    size={12}
                    className={`transition-transform duration-300 ${expanded ? "rotate-180" : ""}`}
                  />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <span className="px-2.5 py-1 rounded-md bg-secondary/10 border border-secondary/20 text-xs font-bold tracking-wide text-secondary whitespace-nowrap">
              {couponCode}
            </span>

            <button
              type="button"
              onClick={handleCopy}
              className="w-8 h-8 rounded-xl flex items-center justify-center hover:bg-secondary/10 transition-colors"
            >
              {copied ? (
                <Check size={14} className="text-emerald-600" />
              ) : (
                <Copy size={14} className="text-secondary" />
              )}
            </button>
          </div>
        </div>

        <div
          className={`overflow-hidden transition-all duration-300 ease-in-out ${
            expanded ? "max-h-40 opacity-100 mt-3" : "max-h-0 opacity-0"
          }`}
        >
          <p className="text-xs text-text-secondary leading-relaxed pl-12 pr-2">
            {description}
          </p>
        </div>
      </div>
    </div>
  );
}
