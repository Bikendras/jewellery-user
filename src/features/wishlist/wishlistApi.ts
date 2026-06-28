import { baseApi } from "@/services/baseApi";
import type { Product } from "@/data/products";
import { mapWishlistVariantToProduct } from "@/features/products/productMapper";
import { cartLineDisplayName } from "@/features/cart/cartUtils";
import type { RootState } from "@/store/store";
import {
  addWishlistOptimistic,
  removeWishlistOptimistic,
  restoreWishlistEntry,
  setWishlistItems,
  setWishlistProducts,
  type WishlistItem,
} from "@/features/wishlist/wishlistSlice";
import {
  wishlistEntryKey,
  wishlistItemMetalId,
} from "@/features/wishlist/wishlistUtils";

export type { WishlistItem };

type WishlistAddPayload = {
  product_id: string;
  selectedVariant: string;
  seo: string;
  metalComponent?: string;
};

export type WishlistRemoveArg =
  | string
  | {
      variantId: string;
      metalComponent?: string;
    };

type WishlistPageResponse = {
  items: WishlistItem[];
  products: Product[];
};

function parseRemoveArg(arg: WishlistRemoveArg): { variantId: string; metalComponent?: string } {
  if (typeof arg === "string") {
    return { variantId: String(arg) };
  }
  return {
    variantId: String(arg.variantId),
    metalComponent: arg.metalComponent ? String(arg.metalComponent).trim() : undefined,
  };
}

export function enrichWishlistPageProducts(
  products: Product[],
  items: WishlistItem[],
): Product[] {
  return products.map((p, index) => {
    const item = items[index];
    const mc = item ? wishlistItemMetalId(item) : "";
    const entryKey = item
      ? wishlistEntryKey(String(item.selectedVariant), mc)
      : wishlistEntryKey(String(p.selectedVariant ?? ""), "");
    const baseName = (p.name || "Product").replace(/\s*\([^)]*\)\s*$/, "").trim() || p.name;
    return {
      ...p,
      wishlistEntryKey: entryKey,
      name: cartLineDisplayName(baseName, p.finishLabel),
    };
  });
}

export const wishlistApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getWishlist: builder.query<WishlistItem[], void>({
      query: () => ({
        url: "/wishlist",
        method: "GET",
      }),
      providesTags: ["Wishlist"],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setWishlistItems(data));
        } catch {
          /* ignore */
        }
      },
    }),
    getWishlistPage: builder.query<WishlistPageResponse, void>({
      query: () => ({
        url: "/wishlist/products",
        method: "GET",
      }),
      transformResponse: (response: unknown): WishlistPageResponse => {
        const raw = (response ?? {}) as { items?: unknown[]; products?: unknown[] };
        const items = Array.isArray(raw.items) ? (raw.items as WishlistItem[]) : [];
        const products = Array.isArray(raw.products)
          ? raw.products.map((item) => mapWishlistVariantToProduct(item as never))
          : [];
        return { items, products };
      },
      providesTags: ["Wishlist"],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(setWishlistItems(data.items));
          dispatch(setWishlistProducts(enrichWishlistPageProducts(data.products, data.items)));
        } catch {
          /* ignore */
        }
      },
    }),
    addWishlist: builder.mutation<{ messagge?: string; variant?: string }, WishlistAddPayload>({
      query: (body) => ({
        url: "/wishlist/add",
        method: "POST",
        data: body,
      }),
      async onQueryStarted(body, { dispatch, queryFulfilled, getState }) {
        const entryKey = wishlistEntryKey(
          String(body.selectedVariant),
          body.metalComponent ? String(body.metalComponent).trim() : "",
        );

        const state = getState() as RootState;
        const alreadyExists = (state.wishlist.items ?? []).some(
          (x) =>
            wishlistEntryKey(String(x.selectedVariant), wishlistItemMetalId(x)) === entryKey,
        );
        if (alreadyExists) return;

        const optimisticItem: WishlistItem = {
          _id: `temp-${entryKey}`,
          product_id: String(body.product_id),
          selectedVariant: String(body.selectedVariant),
          seo: String(body.seo),
          ...(body.metalComponent ? { metalComponent: String(body.metalComponent) } : {}),
        };

        dispatch(addWishlistOptimistic(optimisticItem));

        const patchList = dispatch(
          wishlistApi.util.updateQueryData("getWishlist", undefined, (draft) => {
            if (
              !draft.some(
                (x) =>
                  wishlistEntryKey(String(x.selectedVariant), wishlistItemMetalId(x)) === entryKey,
              )
            ) {
              draft.push(optimisticItem);
            }
          }),
        );

        try {
          await queryFulfilled;
        } catch {
          patchList.undo();
          dispatch(removeWishlistOptimistic(entryKey));
        }
      },
    }),
    removeWishlist: builder.mutation<{ messagge?: string; variant?: string }, WishlistRemoveArg>({
      query: (arg) => {
        const { variantId, metalComponent } = parseRemoveArg(arg);
        return {
          url: `/wishlist/${encodeURIComponent(variantId)}`,
          method: "DELETE",
          params: metalComponent ? { metalComponent } : undefined,
        };
      },
      async onQueryStarted(arg, { dispatch, queryFulfilled, getState }) {
        const { variantId, metalComponent } = parseRemoveArg(arg);
        const entryKey = wishlistEntryKey(variantId, metalComponent);

        const state = getState() as RootState;
        const removedItem = state.wishlist.items.find(
          (x) =>
            wishlistEntryKey(String(x.selectedVariant), wishlistItemMetalId(x)) === entryKey,
        );
        const removedProduct = state.wishlist.products.find(
          (p) => String(p.wishlistEntryKey ?? "") === entryKey,
        );

        dispatch(removeWishlistOptimistic(entryKey));

        const patchList = dispatch(
          wishlistApi.util.updateQueryData("getWishlist", undefined, (draft) =>
            draft.filter(
              (x) =>
                wishlistEntryKey(String(x.selectedVariant), wishlistItemMetalId(x)) !== entryKey,
            ),
          ),
        );  

        let patchPage: { undo: () => void } = { undo: () => {} };
        const pageSnapshot = wishlistApi.endpoints.getWishlistPage.select(undefined)(
          getState() as RootState,
        );
        if (pageSnapshot?.data) {
          patchPage = dispatch(
            wishlistApi.util.updateQueryData("getWishlistPage", undefined, (draft) => {
              const nextItems: WishlistItem[] = [];
              const nextProducts: Product[] = [];
              draft.items.forEach((item, index) => {
                const key = wishlistEntryKey(
                  String(item.selectedVariant),
                  wishlistItemMetalId(item),
                );
                if (key === entryKey) return;
                nextItems.push(item);
                if (draft.products[index]) nextProducts.push(draft.products[index]);
              });
              draft.items = nextItems;
              draft.products = nextProducts;
            }),
          );
        }

        try {
          await queryFulfilled;
        } catch {
          patchList.undo();
          patchPage.undo();
          if (removedItem) {
            dispatch(restoreWishlistEntry({ item: removedItem, product: removedProduct }));
          }
        }
      },
    }),
  }),
});

export const {
  useGetWishlistQuery,
  useLazyGetWishlistQuery,
  useGetWishlistPageQuery,
  useLazyGetWishlistPageQuery,
  useAddWishlistMutation,
  useRemoveWishlistMutation,
} = wishlistApi;
