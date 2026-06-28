"use client";

import { ArrowUpDown, ChevronDown } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import gsap from "gsap";
import type { ShopProductsPayload } from "@/features/products/productApi";

type SortOption = ShopProductsPayload["sort"];

type Props = {
  count: number;
  sort?: SortOption;
  onSortChange: (sort: NonNullable<SortOption>) => void;
  onClearSort?: () => void;
};

const SORT_OPTIONS: { label: string; value: NonNullable<SortOption> }[] = [
  { label: "Best selling", value: "best" },
  { label: "Newest", value: "new" },
  { label: "Price low to high", value: "pricelow" },
  { label: "Price high to low", value: "pricehigh" },
  { label: "Top rated", value: "rating" },
  { label: "Best discount", value: "discount" },
];

export default function SortBar({ count, sort, onSortChange, onClearSort }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const el = dropdownRef.current;
    if (!el) return;
    if (open) {
      gsap.fromTo(el, { height: 0, opacity: 0 }, { height: el.scrollHeight, opacity: 1, duration: 0.4, ease: "power3.out" });
    } else {
      gsap.to(el, { height: 0, opacity: 0, duration: 0.35, ease: "power2.out" });
    }
  }, [open]);

  const selectedLabel = sort ? SORT_OPTIONS.find((o) => o.value === sort)?.label : undefined;
  const triggerLabel = selectedLabel ?? "Sort";

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 fadeUp">
      <div className="text-sm text-text-secondary">
        {count > 0 ? `${count} product${count > 1 ? "s" : ""}` : ""}
      </div>

      <div ref={ref} className="relative">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="flex items-center gap-2 border border-text-secondary/40 rounded-xl h-11 px-4 text-sm bg-white min-w-[200px] focus:outline-none"
        >
          <ArrowUpDown size={17} className="text-secondary shrink-0" />
          <span className="flex-1 text-left">{triggerLabel}</span>
          <ChevronDown size={16} className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
        </button>

        <div
          ref={dropdownRef}
          className="absolute top-full left-0 right-0 mt-1 bg-white border border-secondary/15 rounded-sm shadow-lg z-50 overflow-hidden"
          style={{ height: 0, opacity: 0 }}
        >
          <button
            type="button"
            onClick={() => {
              onClearSort?.();
              setOpen(false);
            }}
            className="rounded-xl w-full text-left px-4 py-3 text-sm text-text-secondary hover:bg-gray-50 border-b border-secondary/10"
          >
            Clear sort
          </button>
          {SORT_OPTIONS.map((o) => (
            <button
              key={o.value}
              type="button"
              onClick={() => {
                onSortChange(o.value);
                setOpen(false);
              }}
              className={`rounded-xl w-full text-left px-4 py-3 text-sm transition-colors ${
                sort != null && sort === o.value
                  ? "text-secondary font-semibold bg-secondary/5"
                  : "text-text-primary hover:bg-gray-50"
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
