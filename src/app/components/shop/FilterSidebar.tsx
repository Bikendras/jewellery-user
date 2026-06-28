"use client";

import { useState, useCallback, useRef, useEffect, forwardRef, useImperativeHandle } from "react";
import { SlidersHorizontal, X, ChevronDown } from "lucide-react";
import gsap from "gsap";
import { useGetShopFiltersQuery, type ShopProductsPayload } from "@/features/products/productApi";

type ActiveFilters = Omit<ShopProductsPayload, "sort" | "limit" | "skip">;

type Props = {
  activeFilters: ActiveFilters;
  onFiltersChange: (filters: ActiveFilters) => void;
  hideMobileTrigger?: boolean;
};

export type FilterSidebarHandle = { openMobile: () => void };

const FilterSection = ({
  title,
  sectionKey,
  isOpen,
  onToggle,
  children,
}: {
  title: string;
  sectionKey: string;
  isOpen: boolean;
  onToggle: (key: string) => void;
  children: React.ReactNode;
}) => {
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    if (isOpen) {
      gsap.fromTo(el, { height: 0, opacity: 0 }, { height: el.scrollHeight, opacity: 1, duration: 0.4, ease: "power3.out" });
    } else {
      gsap.to(el, { height: 0, opacity: 0, duration: 0.35, ease: "power2.out" });
    }
  }, [isOpen]);

  return (
    <div className="border-b border-secondary/15 py-5">
      <button
        onClick={() => onToggle(sectionKey)}
        className="rounded-xl w-full flex items-center justify-between group"
      >
        <span className="text-sm tracking-[3px]   font-medium">
          {title}
        </span>

        <div
          className={`transition-transform duration-500 ease-out ${
            isOpen ? "rotate-180" : "rotate-0"
          }`}
        >
          <ChevronDown size={16} />
        </div>
      </button>

      <div ref={contentRef} className="overflow-hidden" style={{ height: 0, opacity: 0 }}>
        <div className="pt-4">
          {children}
        </div>
      </div>
    </div>
  );
};

const FilterSidebar = forwardRef<FilterSidebarHandle, Props>(({ activeFilters, onFiltersChange, hideMobileTrigger }, ref) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  useImperativeHandle(ref, () => ({ openMobile: () => setMobileOpen(true) }), []);
  const desktopRef = useRef<HTMLElement>(null);


  useEffect(() => {
    const el = desktopRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      const { scrollTop, scrollHeight, clientHeight } = el;
      const atTop = scrollTop === 0 && e.deltaY < 0;
      const atBottom = scrollTop + clientHeight >= scrollHeight && e.deltaY > 0;

      // Only intercept when the sidebar still has room to scroll
      if (!atTop && !atBottom) {
        e.preventDefault();
        e.stopPropagation();
        el.scrollTop += e.deltaY;
      }
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});

  const { data: filterGroups = [] } = useGetShopFiltersQuery();

  /* ── helpers ── */
  const toggle = useCallback((key: string) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] })), []);

  const isChecked = useCallback(
    (shortName: keyof ActiveFilters, value: string) => {
      const current = activeFilters[shortName];
      if (shortName === "rating") {
        const arr = current as number[] | undefined;
        const n = Number(value);
        return Number.isFinite(n) ? (arr?.includes(n) ?? false) : false;
      }
      const arr = current as string[] | undefined;
      return arr?.includes(value) ?? false;
    },
    [activeFilters],
  );

  const handleCheck = useCallback(
    (shortName: keyof ActiveFilters, value: string, checked: boolean) => {
      if (shortName === "rating") {
        const prev = (activeFilters.rating as number[] | undefined) ?? [];
        const n = Number(value);
        const next = checked ? [...prev, n] : prev.filter((v) => v !== n);
        onFiltersChange({
          ...activeFilters,
          rating: next.length ? next : undefined,
        });
        return;
      }

      // Category nav uses one selection at a time (avoid stacking every category in the payload).
      if (shortName === "categories") {
        onFiltersChange({
          ...activeFilters,
          categories: checked ? [value] : undefined,
        });
        return;
      }

      const prev = (activeFilters[shortName] as string[] | undefined) ?? [];
      const next = checked ? [...prev, value] : prev.filter((v) => v !== value);
      onFiltersChange({
        ...activeFilters,
        [shortName]: next.length ? next : undefined,
      });
    },
    [activeFilters, onFiltersChange],
  );

  const clearAll = () => onFiltersChange({});

  const totalActive = Object.values(activeFilters).reduce<number>((sum, v) => {
    if (Array.isArray(v)) return sum + v.length;
    return sum;
  }, 0);

  const FilterContent = () => (
    <div className="pb-8">
      {filterGroups.map((group) => {
        const key = group.shortName as keyof ActiveFilters;

        return (
          <FilterSection
            key={group.shortName}
            title={group.name}
            sectionKey={group.shortName}
            isOpen={openSections[group.shortName] ?? false}
            onToggle={toggle}
          >
            <div className="space-y-3 text-sm text-text-primary">
              {group.options.map((opt) => (
                <label key={opt.value} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isChecked(key, String(opt.value))}
                    onChange={(e) => handleCheck(key, String(opt.value), e.target.checked)}
                    className="accent-[#8B6B3E] rounded-xl"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </FilterSection>
        );
      })}
    </div>
  );

  return (
    <>
      {/* MOBILE TRIGGER */}
      {!hideMobileTrigger && (
        <div className="lg:hidden px-4 py-4 border-b flex items-center justify-between">
          <button
            onClick={() => setMobileOpen(true)}
            className="rounded-xl flex items-center gap-2 text-sm font-medium"
          >
            <SlidersHorizontal size={18} />
            Filters
            {totalActive > 0 && (
              <span className="ml-1 bg-[#8B6B3E] text-white text-xs rounded-full px-1.5 py-0.5">
                {totalActive}
              </span>
            )}
          </button>
          {totalActive > 0 && (
            <button onClick={clearAll} className="rounded-xl text-xs text-text-secondary">
              Clear all
            </button>
          )}
        </div>
      )}

      {/* DESKTOP SIDEBAR */}
      {!hideMobileTrigger && (
          <aside ref={desktopRef} className="hidden lg:flex flex-col w-[280px] pr-10 h-[calc(100vh-140px)] overflow-y-auto overscroll-contain filter-scroll">
          {totalActive > 0 && (
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-text-secondary">{totalActive} filter{totalActive > 1 ? "s" : ""} active</span>
              <button onClick={clearAll} className="rounded-xl text-xs  text-text-secondary">
              Clear all
            </button>
          </div>
        )}
        {FilterContent()}
      </aside>
      )}

      {/* MOBILE DRAWER */}
      <div
        className={`fixed inset-0 z-[9999] transition-opacity duration-500 ${
          mobileOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      >
        <div className="absolute inset-0 bg-black/50 cursor-pointer" onClick={() => setMobileOpen(false)} />
        <div
          className={`absolute top-0 left-0 h-[100dvh] w-[85%] max-w-[380px] bg-white flex flex-col shadow-xl transition-transform duration-500 ease-out ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-secondary/20">
            <h3 className="text-base font-semibold">
              Filters
              <span className="block text-xs font-normal text-text-secondary">
                {totalActive > 0 ? `${totalActive} active` : ""}
              </span>
            </h3>
            <button onClick={() => setMobileOpen(false)} className="p-1 rounded-xl">
              <X size={24} className="text-text-secondary"/>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-2">
            {FilterContent()}
          </div>

          <div className="grid grid-cols-2 gap-3 p-4 border-t bg-white">
            <button
              onClick={() => { clearAll(); setMobileOpen(false); }}
              className="rounded-xl h-11 text-sm"
            >
              Clear All
            </button>
            <button
              onClick={() => setMobileOpen(false)}
              className="rounded-xl bg-[linear-gradient(135deg,#3b2000_0%,#6b4515_50%,#a76e29_100%)] text-white h-11 text-sm font-medium tracking-wide"
            >
              APPLY
            </button>
          </div>
        </div>
      </div>
    </>
  );
});

export default FilterSidebar;
