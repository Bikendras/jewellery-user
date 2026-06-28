import { baseApi } from "@/services/baseApi";
import { type Product } from "@/data/products";
import { mapBackendProduct } from "@/features/products/productMapper";

type BackendPublicProductsResponse = {
  data?: unknown[];
};

type CollectionKey = "trending" | "best-seller" | "explore" | "best-offers";

export type ProductReviewMedia = {
  url: string;
  type: "image" | "video";
  name?: string;
};

export type ProductReview = {
  id: string;
  name: string;
  date: string;
  rating: number;
  text: string;
  images: ProductReviewMedia[];
  videos: ProductReviewMedia[];
  verified: boolean;
};

export type ProductReviewsResponse = {
  canReview: boolean;
  totalReviews: number;
  totalRatings: number;
  list: ProductReview[];
};

type BackendProductReview = {
  _id?: string;
  rating?: number;
  review?: string;
  images?: Array<string | ProductReviewMedia>;
  videos?: Array<string | ProductReviewMedia>;
  createdAt?: string;
  customer?: {
    name?: string;
    email?: string;
    phone?: string;
  };
};

function initialsName(raw?: string): string {
  const name = (raw ?? "").trim();
  if (!name) return "Customer";
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return parts[0] ?? "Customer";
  return `${parts[0]} ${parts[1].charAt(0)}.`;
}

function normalizeReviewMedia(
  rows: Array<string | ProductReviewMedia> | undefined,
  fallbackType: "image" | "video",
): ProductReviewMedia[] {
  if (!Array.isArray(rows)) return [];
  return rows
    .map((row) => {
      if (typeof row === "string") {
        const url = row.trim();
        return url ? { url, type: fallbackType } : null;
      }
      if (row && typeof row === "object" && typeof row.url === "string") {
        const url = row.url.trim();
        if (!url) return null;
        return {
          url,
          type: row.type === "video" ? "video" : row.type === "image" ? "image" : fallbackType,
          name: row.name,
        };
      }
      return null;
    })
    .filter(Boolean) as ProductReviewMedia[];
}

function mapProductReview(row: BackendProductReview): ProductReview {
  const customerName =
    row.customer?.name || row.customer?.email || row.customer?.phone || "Customer";
  return {
    id: String(row._id ?? `${row.createdAt ?? ""}-${row.rating ?? ""}`),
    name: initialsName(customerName),
    date: row.createdAt ?? "",
    rating: Math.max(0, Math.min(5, Number(row.rating ?? 0))),
    text: typeof row.review === "string" ? row.review : "",
    images: normalizeReviewMedia(row.images, "image"),
    videos: normalizeReviewMedia(row.videos, "video"),
    verified: true,
  };
}

const collectionPayloadMap: Record<CollectionKey, Record<string, unknown>> = {
  trending: {
    limit: 40,
    skip: 0,
    sort: "new",
    trending: ["newArrival", "sale", "premium", "bestSeller"],
  },
  "best-seller": {
    limit: 40,
    skip: 0,
    sort: "best",
    trending: ["bestSeller"],
  },
  explore: {
    limit: 40,
    skip: 0,
    sort: "new",
  },
  "best-offers": {
    limit: 40,
    skip: 0,
    sort: "discount",
  },
};

/* ---------- Filter master shapes ---------- */
export type FilterOption = { label: string; value: string };
export type FilterGroup = {
  name: string;
  shortName: string;
  type?: string;
  options: FilterOption[];
};

export type ShopProductsPayload = {
  limit?: number;
  skip?: number;
  sort?: "best" | "new" | "pricehigh" | "pricelow" | "discount" | "rating";
  price?: string[];
  rating?: number[];
  categories?: string[];
  shopFor?: string[];
  occassions?: string[];
  material?: string[];
  trending?: string[];
  artificialReal?: string[];
  inStock?: boolean;
  text?: string;
};

/** Shared fetch size for PDP category sections (Complete The Set + Similar Products). */
export const PDP_CATEGORY_PRODUCTS_LIMIT = 20;
export const PDP_COMPLETE_THE_SET_COUNT = 3;
export const PDP_SIMILAR_PRODUCTS_COUNT = 8;

/** Pick a non-overlapping slice of category products for PDP recommendation blocks. */
export function selectPdpRelatedProducts(
  rows: Product[] | undefined,
  excludeProductId: string | undefined,
  offset: number,
  count: number,
): Product[] {
  const filtered = (rows ?? []).filter((p) => {
    if (!excludeProductId) return true;
    return String(p.product_id ?? p.id) !== String(excludeProductId);
  });
  return filtered.slice(offset, offset + count);
}

export const productApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getShopFilters: builder.query<FilterGroup[], void>({
      query: () => ({ url: "/filterMaster/web", method: "POST", data: {} }),
      transformResponse: (response: FilterGroup[]) => {
        const hidden = new Set(["occassions", "stones", "tags", "virtualTry", "offers", "weight"]);
        const allowedMaterial = new Set(["Gold", "Silver", "Platinum", "Artificial"]);
        return (response ?? [])
          .filter((g) => g.type !== "noshow" && !hidden.has(g.shortName))
          .map((g) => {
            if (g.shortName !== "material") return g;
            return {
              ...g,
              options: (g.options ?? []).filter((o) =>
                allowedMaterial.has(String(o.label ?? "").trim()),
              ),
            };
          });
      },
    }),
    getShopProducts: builder.query<{ data: Product[]; count: number }, ShopProductsPayload>({
      query: (payload) => ({
        url: "/productspublic",
        method: "POST",
        data: {
          limit: payload.limit ?? 60,
          skip: payload.skip ?? 0,
          ...(payload.sort ? { sort: payload.sort } : {}),
          ...(payload.price?.length ? { price: payload.price } : {}),
          ...(payload.rating?.length ? { rating: payload.rating } : {}),
          ...(payload.categories?.length ? { categories: payload.categories } : {}),
          ...(payload.shopFor?.length ? { shopFor: payload.shopFor } : {}),
          ...(payload.occassions?.length ? { occassions: payload.occassions } : {}),
          ...(payload.material?.length ? { material: payload.material } : {}),
          ...(payload.trending?.length ? { trending: payload.trending } : {}),
          ...(payload.artificialReal?.length ? { artificialReal: payload.artificialReal } : {}),
          ...(payload.text?.trim() ? { text: payload.text.trim() } : {}),
        },
      }),
      transformResponse: (response: BackendPublicProductsResponse & { count?: { count?: number }[] }) => ({
        data: (response.data ?? []).map((item) => mapBackendProduct(item as never)),
        count: response.count?.[0]?.count ?? (response.data ?? []).length,
      }),
    }),
    
    searchShopProducts: builder.query<
      { data: Product[]; count: number },
      { text: string; skip: number; limit: number }
    >({
      query: ({ text, skip, limit }) => ({
        url: "/productspublic",
        method: "POST",
        data: {
          limit,
          skip,
          sort: "best",
          text: text.trim(),
        },
      }),
      transformResponse: (response: BackendPublicProductsResponse & { count?: { count?: number }[] }) => ({
        data: (response.data ?? []).map((item) => mapBackendProduct(item as never)),
        count: response.count?.[0]?.count ?? (response.data ?? []).length,
      }),
      serializeQueryArgs: ({ queryArgs }) => ({ text: queryArgs.text.trim().toLowerCase() }),
      merge: (currentCache, incoming, { arg }) => {
        currentCache.count = incoming.count;
        if (arg.skip === 0) {
          currentCache.data = incoming.data;
          return;
        }
        const seen = new Set(currentCache.data.map((p) => `${p.id}-${p.selectedVariant ?? ""}`));
        const newItems = incoming.data.filter(
          (p) => !seen.has(`${p.id}-${p.selectedVariant ?? ""}`),
        );
        if (newItems.length) currentCache.data.push(...newItems);
      },
      forceRefetch: ({ currentArg, previousArg }) => {
        if (!previousArg) return true;
        return currentArg?.skip !== previousArg.skip || currentArg?.text !== previousArg.text;
      },
    }),
    getProducts: builder.query<Product[], void>({
      query: () => ({
        url: "/productspublic",
        method: "POST",
        data: {
          limit: 100,
          skip: 0,
          sort: "best",
        },
      }),
      transformResponse: (response: BackendPublicProductsResponse) =>
        (response.data ?? []).map((item) => mapBackendProduct(item as never)),
      providesTags: ["Products"],
    }),
    getProductById: builder.query<Product | undefined, string>({
      query: (id) => ({
        url: `/productspublic/${encodeURIComponent(id)}`,
        method: "GET",
      }),
      transformResponse: (response: unknown) => {
        if (response == null) return undefined;
        if (typeof response !== "object") return undefined;
        const o = response as Record<string, unknown>;
        if (typeof o.messagge === "string" || typeof o.message === "string") return undefined;
        return mapBackendProduct(response as never);
      },
      providesTags: (_result, _error, id) => [{ type: "Products", id }],
    }),
    getCollectionProducts: builder.query<Product[], CollectionKey>({
      query: (collection) => ({
        url: "/productspublic",
        method: "POST",
        data: collectionPayloadMap[collection],
      }),
      transformResponse: (response: BackendPublicProductsResponse) =>
        (response.data ?? []).map((item) => mapBackendProduct(item as never)),
      providesTags: ["Products"],
    }),
    getProductsByCategory: builder.query<Product[], { categoryId: string; limit?: number }>({
      query: ({ categoryId }) => ({
        url: "/productspublic",
        method: "POST",
        data: {
          limit: PDP_CATEGORY_PRODUCTS_LIMIT,
          skip: 0,
          sort: "best",
          categories: [categoryId],
        },
      }),
      serializeQueryArgs: ({ queryArgs }) => queryArgs.categoryId,
      transformResponse: (response: BackendPublicProductsResponse) =>
        (response.data ?? []).map((item) => mapBackendProduct(item as never)),
      providesTags: ["Products"],
    }),
    getProductReviews: builder.query<ProductReviewsResponse, { productId: string; limit?: number }>({
      query: ({ productId, limit = 5 }) => ({
        url: `/productspublic/getAllReviews/${encodeURIComponent(productId)}`,
        method: "GET",
        params: { limit },
      }),
      transformResponse: (response: unknown): ProductReviewsResponse => {
        const o = response && typeof response === "object" ? (response as Record<string, unknown>) : {};
        const listRaw = Array.isArray(o.list) ? (o.list as BackendProductReview[]) : [];
        return {
          canReview: Boolean(o.canReview),
          totalReviews: Number(o.totalReviews ?? 0) || 0,
          totalRatings: Number(o.totalRatings ?? 0) || 0,
          list: listRaw.map(mapProductReview),
        };
      },
      providesTags: (_result, _error, arg) => [{ type: "ProductReviews", id: arg.productId }],
    }),
    postProductReview: builder.mutation<
      { messagge?: string; message?: string; variant?: string },
      { productId: string; data: FormData }
    >({
      query: ({ productId, data }) => ({
        url: `/products/postReview/${encodeURIComponent(productId)}`,
        method: "POST",
        data,
      }),
      invalidatesTags: (_result, _error, arg) => [
        { type: "ProductReviews", id: arg.productId },
        { type: "Products", id: arg.productId },
        "Products",
      ],
    }),
  }),
});

export const {
  useGetProductsQuery,
  useGetProductByIdQuery,
  useGetCollectionProductsQuery,
  useGetProductsByCategoryQuery,
  useGetShopFiltersQuery,
  useGetShopProductsQuery,
  useSearchShopProductsQuery,
  useGetProductReviewsQuery,
  usePostProductReviewMutation,
} = productApi;
