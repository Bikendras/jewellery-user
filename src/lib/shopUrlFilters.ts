import type { FilterGroup, ShopProductsPayload } from "@/features/products/productApi";

export type ShopNavFilters = Omit<ShopProductsPayload, "sort" | "limit" | "skip">;

const FEATURE_QUERY_VALUES = new Set([
  "bestSeller",
  "newArrival",
  "premium",
  "featured",
  "customizable",
  "sale",
]);

function norm(s: string) {
  return s.trim().toLowerCase();
}

function findGroup(groups: FilterGroup[], shortName: string) {
  return groups.find((g) => g.shortName === shortName);
}

/** Match category filter option by exact label only (avoids "Rings" → "Nose Rings"). */
function matchCategoryIds(label: string, groups: FilterGroup[]): string[] {
  const q = norm(label);
  if (!q || q === "all jewelry" || q === "all") return [];

  const options = findGroup(groups, "categories")?.options ?? [];
  const hit = options.find((opt) => norm(String(opt.label ?? "")) === q);
  return hit ? [String(hit.value)] : [];
}

function matchMaterialIds(label: string, groups: FilterGroup[]): string[] {
  const q = norm(label);
  if (!q) return [];

  const options = findGroup(groups, "material")?.options ?? [];
  const hit = options.find((opt) => norm(String(opt.label ?? "")) === q);
  if (hit) return [String(hit.value)];

  // Direct ObjectId from URL (advanced)
  if (/^[a-f0-9]{24}$/i.test(label.trim())) return [label.trim()];

  return [];
}

function matchTrendingValues(raw: string): string[] {
  const q = raw.trim();
  if (!q) return [];
  if (FEATURE_QUERY_VALUES.has(q)) return [q];

  const map: Record<string, string> = {
    "new arrivals": "newArrival",
    "new arrival": "newArrival",
    "best sellers": "bestSeller",
    "best seller": "bestSeller",
    "premium product": "premium",
    "premium products": "premium",
    "featured product": "featured",
    "featured products": "featured",
    "customizable product": "customizable",
    "customizable products": "customizable",
    sale: "sale",
  };
  const mapped = map[norm(q)];
  return mapped ? [mapped] : [];
}

export function hasShopQueryFilters(params: URLSearchParams): boolean {
  return (
    params.has("category") ||
    params.has("material") ||
    params.has("feature") ||
    params.has("collection") ||
    params.has("sort")
  );
}

export function parseShopSearchParams(
  params: URLSearchParams,
  filterGroups: FilterGroup[],
): { sort: NonNullable<ShopProductsPayload["sort"]>; filters: ShopNavFilters; hasUrlFilters: boolean } {
  const sortRaw = (params.get("sort") ?? "").trim() as ShopProductsPayload["sort"];
  const sortValues: NonNullable<ShopProductsPayload["sort"]>[] = [
    "best",
    "new",
    "pricelow",
    "pricehigh",
    "rating",
    "discount",
  ];
  const sort = sortValues.includes(sortRaw as NonNullable<ShopProductsPayload["sort"]>)
    ? (sortRaw as NonNullable<ShopProductsPayload["sort"]>)
    : "best";

  const filters: ShopNavFilters = {};

  // `?category=` (empty) = "All Jewelry" — explicitly clear category filter.
  if (params.has("category")) {
    const categoryLabel = params.get("category")?.trim() ?? "";
    if (categoryLabel) {
      const ids = matchCategoryIds(categoryLabel, filterGroups);
      if (ids.length) filters.categories = ids;
    }
  }

  const materialLabel = params.get("material")?.trim();
  if (materialLabel) {
    const ids = matchMaterialIds(materialLabel, filterGroups);
    if (ids.length) filters.material = ids;
  }

  const featureRaw = (params.get("feature") ?? params.get("collection") ?? "").trim();
  if (featureRaw) {
    const trending = matchTrendingValues(featureRaw);
    if (trending.length) filters.trending = trending;
  }

  const hasUrlFilters = hasShopQueryFilters(params);

  return { sort, filters, hasUrlFilters };
}

export function buildShopSearchParams(args: {
  sort?: ShopProductsPayload["sort"];
  filters: ShopNavFilters;
}): string {
  const qs = new URLSearchParams();
  const sort = args.sort ?? "best";
  if (sort && sort !== "best") qs.set("sort", sort);

  return qs.toString();
}
