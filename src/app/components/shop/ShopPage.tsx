"use client";

import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import type { Product } from "@/data/products";
import gsap from "gsap";

import { SlidersHorizontal, ArrowUpDown, X, Search } from "lucide-react";

import ProductCard from "./ProductCard";
import PromoCard from "./PromoCard";
import FilterSidebar, { type FilterSidebarHandle } from "./FilterSidebar";
import SortBar from "./SortBar";

import {
  useGetShopProductsQuery,
  type FilterGroup,
  type ShopProductsPayload,
} from "@/features/products/productApi";
import { useAddWishlistMutation, useGetWishlistQuery, useRemoveWishlistMutation } from "@/features/wishlist/wishlistApi";
import { wishlistEntryKey, wishlistItemMetalId } from "@/features/wishlist/wishlistUtils";
import { useAppSelector } from "@/hooks/useAppSelector";
import { useRouter, useSearchParams } from "next/navigation";
import { useGetShopFiltersQuery } from "@/features/products/productApi";
import { hasShopQueryFilters, parseShopSearchParams } from "@/lib/shopUrlFilters";
import { redirectToLogin } from "@/lib/loginRedirect";
import {
  buildBestSellerCarouselMatchSets,
  productMatchesHomeBestSellerSets,
  useGetHomeContentQuery,
} from "@/features/home/homeApi";

const PAGE_SIZE = 24;
const EMPTY_FILTER_GROUPS: FilterGroup[] = [];
type SortOption = ShopProductsPayload["sort"];
type ActiveFilters = Omit<ShopProductsPayload, "sort" | "limit" | "skip">;
const SHOP_FILTER_STORAGE_KEY = "mivoraa_shop_filters_v1";
const SORT_VALUES: NonNullable<SortOption>[] = [
  "best",
  "new",
  "pricelow",
  "pricehigh",
  "rating",
  "discount",
];

function sanitizeShopFilters(filters: ActiveFilters): ActiveFilters {
  const { weight: _weight, offers: _offers, ...rest } = filters as ActiveFilters & {
    weight?: string[];
    offers?: string[];
  };
  return rest;
}

function readSavedShopState(): { sort?: SortOption; filters: ActiveFilters } {
  if (typeof window === "undefined") return { sort: undefined, filters: {} };
  try {
    const raw = window.localStorage.getItem(SHOP_FILTER_STORAGE_KEY);
    if (!raw) return { sort: undefined, filters: {} };
    const parsed = JSON.parse(raw) as {
      sort?: SortOption;
      filters?: ActiveFilters;
    };
    return {
      sort:
        parsed.sort && SORT_VALUES.includes(parsed.sort as NonNullable<SortOption>)
          ? (parsed.sort as NonNullable<SortOption>)
          : undefined,
      filters: sanitizeShopFilters(
        parsed.filters && typeof parsed.filters === "object" ? parsed.filters : {},
      ),
    };
  } catch {
    return { sort: undefined, filters: {} };
  }
}

function hasActiveFilters(filters: ActiveFilters): boolean {
  return Object.values(filters).some((value) => Array.isArray(value) && value.length > 0);
}

export function ProductSkeleton() {
  return (
    <div>
      <div className="h-[320px] bg-gray-100 animate-pulse rounded" />
      <div className="mt-4 space-y-2">
        <div className="h-4 bg-gray-200 animate-pulse w-3/4 mx-auto rounded" />
        <div className="h-3 bg-gray-200 animate-pulse w-1/4 mx-auto rounded" />
      </div>
    </div>
  );
}

export default function ShopPage() {
  const searchParams = useSearchParams();
  const searchParamsKey = searchParams.toString();
  const { data: filterGroupsData, isLoading: filtersLoading } = useGetShopFiltersQuery();
  const filterGroups = filterGroupsData ?? EMPTY_FILTER_GROUPS;

  const [skip, setSkip] = useState(0);

  const [sort, setSort] = useState<SortOption | undefined>(undefined);
  const [activeFilters, setActiveFilters] = useState<ActiveFilters>({});
  const [shopStateHydrated, setShopStateHydrated] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);

  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const filterRef = useRef<FilterSidebarHandle>(null);
  const [sortOpen, setSortOpen] = useState(false);
  const [wishlistBusyKeys, setWishlistBusyKeys] = useState<Set<string>>(() => new Set());
  const wishlistBusyRef = useRef<Set<string>>(new Set());
  const allowLoadMoreRef = useRef(false);
  const listGenerationRef = useRef(0);

  const resetListForNewQuery = useCallback(() => {
    listGenerationRef.current += 1;
    allowLoadMoreRef.current = false;
    setSkip(0);
    setAllProducts([]);
  }, []);

  const SORT_OPTIONS: { label: string; value: NonNullable<SortOption> }[] = [
    { label: "Best selling", value: "best" },
    { label: "Newest", value: "new" },
    { label: "Price low to high", value: "pricelow" },
    { label: "Price high to low", value: "pricehigh" },
    { label: "Top rated", value: "rating" },
    { label: "Best discount", value: "discount" },
  ];
  
  const router = useRouter();

  useEffect(() => {
    const params = new URLSearchParams(searchParamsKey);
    listGenerationRef.current += 1;
    allowLoadMoreRef.current = false;
    setSkip(0);
    setAllProducts([]);

    if (hasShopQueryFilters(params)) {
      if (filtersLoading || filterGroups.length === 0) {
        setShopStateHydrated(false);
        return;
      }
      const parsed = parseShopSearchParams(params, filterGroups);
      setSort(parsed.sort);
      setActiveFilters(parsed.filters);
      setShopStateHydrated(true);
      return;
    }

    // Plain /shop: restore the last applied local filters/sort.
    const saved = readSavedShopState();
    setSort(saved.sort);
    setActiveFilters(saved.filters);
    setShopStateHydrated(true);
  }, [searchParamsKey, filterGroupsData, filtersLoading]);

  useEffect(() => {
    if (!shopStateHydrated) return;
    if (!hasActiveFilters(activeFilters) && !sort) {
      window.localStorage.removeItem(SHOP_FILTER_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(
      SHOP_FILTER_STORAGE_KEY,
      JSON.stringify({
        ...(sort ? { sort } : {}),
        filters: sanitizeShopFilters(activeFilters),
      }),
    );
  }, [sort, activeFilters, shopStateHydrated]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput.trim()), 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const payload = useMemo<ShopProductsPayload>(
    () => ({
      sort,
      limit: PAGE_SIZE,
      skip,
      ...sanitizeShopFilters(activeFilters),
      ...(debouncedSearch ? { text: debouncedSearch } : {}),
    }),
    [sort, skip, activeFilters, debouncedSearch],
  );

  const { data, isFetching, isError } = useGetShopProductsQuery(payload, {
    skip: !shopStateHydrated,
    refetchOnMountOrArgChange: true,
  });
  const { data: wishlistItems } = useGetWishlistQuery(undefined, { skip: !isAuthenticated });
  const { data: homeContent } = useGetHomeContentQuery();
  const [addWishlist] = useAddWishlistMutation();
  const [removeWishlist] = useRemoveWishlistMutation();

  const homeBestSellerSets = useMemo(
    () => buildBestSellerCarouselMatchSets(homeContent?.bestSellerCarousel),
    [homeContent?.bestSellerCarousel],
  );

  const wishlistSet = useMemo(() => {
    return new Set(
      (wishlistItems ?? []).map((x) =>
        wishlistEntryKey(String(x.selectedVariant), wishlistItemMetalId(x)),
      ),
    );
  }, [wishlistItems]);

  const shopWishlistCardKey = useCallback(
    (product: Product, index: number) =>
      `${product.product_id ?? product.id}-${product.selectedVariant ?? index}`,
    [],
  );

  const handleToggleWishlist = useCallback(
    async (product: Product, cardKey: string) => {
      if (!isAuthenticated) {
        redirectToLogin(router);
        return;
      }
      if (wishlistBusyRef.current.has(cardKey)) return;

      const variantId = product.selectedVariant ? String(product.selectedVariant) : "";
      if (!variantId) return;
      const defaultMetalId = product.defaultMetalComponentId
        ? String(product.defaultMetalComponentId)
        : "";
      const wishKey = wishlistEntryKey(variantId, defaultMetalId);

      wishlistBusyRef.current.add(cardKey);
      setWishlistBusyKeys(new Set(wishlistBusyRef.current));
      try {
        if (wishlistSet.has(wishKey)) {
          await removeWishlist({
            variantId,
            ...(defaultMetalId ? { metalComponent: defaultMetalId } : {}),
          }).unwrap();
        } else {
          const productId = product.product_id ? String(product.product_id) : "";
          const seo = product.seo ?? product.id;
          if (!productId) return;
          await addWishlist({
            product_id: productId,
            selectedVariant: variantId,
            seo,
            ...(defaultMetalId ? { metalComponent: defaultMetalId } : {}),
          }).unwrap();
        }
      } finally {
        wishlistBusyRef.current.delete(cardKey);
        setWishlistBusyKeys(new Set(wishlistBusyRef.current));
      }
    },
    [addWishlist, isAuthenticated, removeWishlist, router, wishlistSet],
  );

  useEffect(() => {
    if (!data) return;
    if (skip === 0) {
      setAllProducts(data.data);
    } else {
      setAllProducts((prev) => [...prev, ...data.data]);
    }
    setTotalCount(data.count);
  }, [data, skip]);

  useEffect(() => {
    if (skip !== 0 || isFetching || !data) {
      allowLoadMoreRef.current = false;
      return;
    }
    const gen = listGenerationRef.current;
    const timer = window.setTimeout(() => {
      if (gen === listGenerationRef.current) {
        allowLoadMoreRef.current = true;
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [skip, isFetching, data]);

  const handleFiltersChange = useCallback((next: ActiveFilters) => {
    resetListForNewQuery();
    setActiveFilters(next);
  }, [resetListForNewQuery]);

  const handleSortChange = useCallback((next: NonNullable<SortOption>) => {
    resetListForNewQuery();
    setSort(next);
  }, [resetListForNewQuery]);

  const handleClearSort = useCallback(() => {
    resetListForNewQuery();
    setSort(undefined);
  }, [resetListForNewQuery]);

  const skipSearchResetRef = useRef(true);
  useEffect(() => {
    if (skipSearchResetRef.current) {
      skipSearchResetRef.current = false;
      return;
    }
    resetListForNewQuery();
  }, [debouncedSearch, resetListForNewQuery]);

  const hasMore = allProducts.length < totalCount;

  const isMobile = typeof window !== "undefined" && window.innerWidth < 1024;

  useEffect(() => {
    if (isMobile) return;
    const el = sentinelRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !isFetching && allowLoadMoreRef.current) {
          setSkip((prev) => prev + PAGE_SIZE);
        }
      },
      { rootMargin: "200px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, isFetching, isMobile]);

  useEffect(() => {
    if (isFetching || skip !== 0) return;
    const ctx = gsap.context(() => {
      gsap.from(".shop-fadeUp", {
        y: 40,
        opacity: 0,
        duration: 0.9,
        stagger: 0.05,
        ease: "power3.out",
        clearProps: "opacity,transform",
      });
    });
    return () => ctx.revert();
  }, [isFetching, allProducts]);

  const isFirstLoad = !shopStateHydrated || (isFetching && skip === 0);
  const isLoadingMore = isFetching && skip > 0;

  return (
    <section className="bg-main-background min-h-screen pt-[0px] md:pt-[10px]">
      <div className="mx-0 md:mx-6 px-4 md:px-6 lg:px-8">
        {/* <div className="text-xs text-text-secondary mb-6 shop-fadeUp">
          <Link href="/">Home</Link>/ Collections / All Products
        </div> */}

        {/* MAIN LAYOUT */}
        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-8 lg:gap-10">
          {/* DESKTOP SIDEBAR */}
          <aside className="hidden lg:block">
            <div className="sticky top-28 shop-fadeUp">
              <FilterSidebar onFiltersChange={handleFiltersChange} activeFilters={activeFilters} />
            </div>
          </aside>

          {/* MOBILE FILTER (triggered from bottom bar) */}
          <FilterSidebar ref={filterRef} hideMobileTrigger onFiltersChange={handleFiltersChange} activeFilters={activeFilters} />

          {/* RIGHT CONTENT */}
          <div>
            {/* SEARCH + SORT - DESKTOP */}
            <div className="hidden lg:block shop-fadeUp space-y-4">
              {/* <div className="relative">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none"
                />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search by product name or product code..."
                  className="w-full h-11 pl-10 pr-4 border border-secondary/8 rounded-sm text-sm bg-white focus:outline-none focus:border-secondary"
                  aria-label="Search products"
                />
              </div> */}
              <SortBar
                count={totalCount}
                sort={sort}
                onSortChange={handleSortChange}
                onClearSort={handleClearSort}
              />
            </div>

            {/* SEARCH - MOBILE */}
            {/* <div className="lg:hidden shop-fadeUp mb-4">
              <div className="relative">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none"
                />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search by product name or product code..."
                  className="w-full h-11 pl-10 pr-4 border border-secondary/8 rounded-sm text-sm bg-white focus:outline-none focus:border-secondary"
                  aria-label="Search products"
                />
              </div>
            </div> */}

            {/* PROMO BANNER */}
            <div className="shop-fadeUp mt-6">
              <PromoCard />
            </div>

            {/* PRODUCT GRID */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-x-4 md:gap-x-6 gap-y-10 mt-6">
              {isFirstLoad &&
                Array.from({ length: PAGE_SIZE }).map((_, i) => (
                  <div key={`sk-${i}`}>
                    <ProductSkeleton />
                  </div>
                ))}

              {/* Error */}
              {shopStateHydrated && !isFetching && isError && allProducts.length === 0 && (
                <div className="col-span-full text-center py-16 text-text-secondary text-sm">
                  Failed to load products. Please try again.
                </div>
              )}

              {/* Empty */}
              {shopStateHydrated && !isFetching && !isError && allProducts.length === 0 && (
                <div className="col-span-full text-center py-16 text-text-secondary text-sm">
                  No products found for the selected filters.
                </div>
              )}

              {/* Products */}
              {allProducts.map((product, index) => {
                const mainImg = product.image || "/images/placeholder.webp";
                const hoverImg = product.hoverImage;
                const cardKey = shopWishlistCardKey(product, index);
                const variantId = product.selectedVariant ? String(product.selectedVariant) : "";
                const canWishlist = Boolean(product.product_id && variantId);

                const sellPrice = product.offerPrice && product.offerPrice < product.price
                  ? product.offerPrice
                  : product.price;
                const priceStr = sellPrice
                  ? `₹${Number(sellPrice).toLocaleString("en-IN")}`
                  : "";
                const mrpStr = product.mrp && product.mrp > sellPrice
                  ? `₹${Number(product.mrp).toLocaleString("en-IN")}`
                  : undefined;

                return ( 
                  <div key={`${product.id}-${index}`} className="shop-fadeUp">
                    <ProductCard
                      id={product.seo ?? product.id}
                      title={product.name}
                      price={priceStr} 
                      mrp={mrpStr}
                      rating={product.rating}
                      reviewCount={product.reviewCount}
                      discountPercent={product.discountPercent}
                      inStock={product.inStock}
                      wished={
                        variantId
                          ? wishlistSet.has(
                              wishlistEntryKey(variantId, product.defaultMetalComponentId ?? ""),
                            )
                          : false
                      }
                      wishlistLoading={wishlistBusyKeys.has(cardKey)}
                      onToggleWishlist={
                        canWishlist ? () => handleToggleWishlist(product, cardKey) : undefined
                      }
                      image={mainImg}
                      hoverImage={hoverImg}
                      isBestSeller={productMatchesHomeBestSellerSets(product, homeBestSellerSets)}
                    />
                  </div>
                );
              })}

              {isLoadingMore &&
                Array.from({ length: PAGE_SIZE }).map((_, i) => (
                  <div key={`skm-${i}`} className="hidden lg:block">
                    <ProductSkeleton />
                  </div>
                ))}
            </div>

            {isLoadingMore && isMobile && (
              <div className="flex items-center justify-center py-10 lg:hidden">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-secondary border-t-transparent" />
              </div>
            )}

            <div ref={sentinelRef} className="h-1 lg:block hidden" />

            {!isFetching && !hasMore && allProducts.length > 0 && (
              <p className="text-center text-xs text-text-secondary py-8 tracking-widest shop-fadeUp">
                All products loaded
              </p>
            )}

            <div className="h-10 lg:hidden pb-[70px]" />
          </div>
        </div>
      </div>

      {/* MOBILE BOTTOM BAR */}
      <div className="fixed bottom-0 left-0 w-full z-50 lg:hidden bg-white border-t border-secondary/15 shadow-[0_-2px_12px_rgba(0,0,0,0.06)]">
        <div className="flex items-center h-[58px]">
          <button
            onClick={() => filterRef.current?.openMobile()}
            className="rounded-xl flex-1 flex items-center justify-center gap-2 h-full text-sm font-medium text-text-primary transition-all duration-300"
          >
            <SlidersHorizontal size={17} className="text-secondary" />
            Filter
          </button>
          <div className="h-6 w-px bg-gray-300" />
          <button
            onClick={() => setSortOpen(true)}
            className="rounded-xl flex-1 flex items-center justify-center gap-2 h-full text-sm font-medium text-text-primary transition-all duration-300"
          >
            <ArrowUpDown size={17} className="text-secondary" />
            Sort By
          </button>
        </div>
      </div>

      {/* MOBILE SORT SHEET */}
      {sortOpen && (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="absolute inset-0 bg-black/40 cursor-pointer" onClick={() => setSortOpen(false)} />
          <div className="absolute bottom-0 left-0 w-full bg-white rounded-t-2xl shadow-xl animate-slide-up">
            <div className="flex items-center justify-between px-5 py-4 border-b border-secondary/20">
              <h3 className="text-base font-semibold text-text-primary">Sort By</h3>
              <button onClick={() => setSortOpen(false)} className="p-1 rounded-xl">
                <X size={20}  className="text-text-secondary"/>
              </button>
            </div>
            <div className="py-2">
              <button
                type="button"
                onClick={() => {
                  handleClearSort();
                  setSortOpen(false);
                }}
                className="rounded-xl w-full text-left px-5 py-3.5 text-sm text-text-secondary hover:bg-gray-50 border-b border-secondary/10"
              >
                Clear sort
              </button>
              {SORT_OPTIONS.map((o) => (
                <button
                  key={o.value}
                  onClick={() => {
                    handleSortChange(o.value);
                    setSortOpen(false);
                  }}
                  className={`rounded-xl w-full text-left px-5 py-3.5 text-sm transition-all duration-300 ${
                    sort != null && sort === o.value
                      ? "text-secondary font-semibold bg-secondary/5"
                      : "text-text-primary hover:bg-gray-50"
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
            <div className="h-4" />
          </div>
        </div>
      )}
    </section>
  );
}
