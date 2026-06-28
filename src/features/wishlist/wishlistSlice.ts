import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { Product } from "@/data/products";
import { logout } from "@/features/auth/authSlice";
import {
  wishlistEntryKey,
  wishlistItemMetalId,
  wishlistProductEntryKey,
} from "@/features/wishlist/wishlistUtils";

export type WishlistItem = {
  _id: string;
  product_id: string;
  selectedVariant: string;
  seo: string;
  metalComponent?: string | { _id?: string };
};

type WishlistState = {
  items: WishlistItem[];
  products: Product[];
};

const initialState: WishlistState = {
  items: [],
  products: [],
};

const wishlistSlice = createSlice({
  name: "wishlist",
  initialState,
  reducers: {
    setWishlistItems: (state, action: PayloadAction<WishlistItem[]>) => {
      state.items = action.payload;
      const itemKeys = new Set(
        action.payload.map((x) =>
          wishlistEntryKey(String(x.selectedVariant), wishlistItemMetalId(x)),
        ),
      );
      state.products = state.products.filter((p) => itemKeys.has(wishlistProductEntryKey(p)));
    },
    setWishlistProducts: (state, action: PayloadAction<Product[]>) => {
      state.products = action.payload;
    },
    upsertWishlistProducts: (state, action: PayloadAction<Product[]>) => {
      for (const product of action.payload) {
        const entryKey = wishlistProductEntryKey(product);
        const index = state.products.findIndex(
          (p) => wishlistProductEntryKey(p) === entryKey,
        );
        if (index >= 0) {
          state.products[index] = product;
        } else {
          state.products.push(product);
        }
      }
    },
    addWishlistOptimistic: (state, action: PayloadAction<WishlistItem>) => {
      const item = action.payload;
      const entryKey = wishlistEntryKey(
        String(item.selectedVariant),
        wishlistItemMetalId(item),
      );
      if (
        !state.items.some(
          (x) =>
            wishlistEntryKey(String(x.selectedVariant), wishlistItemMetalId(x)) === entryKey,
        )
      ) {
        state.items.push(item);
      }
    },
    removeWishlistOptimistic: (state, action: PayloadAction<string>) => {
      const entryKey = String(action.payload);
      state.items = state.items.filter(
        (x) =>
          wishlistEntryKey(String(x.selectedVariant), wishlistItemMetalId(x)) !== entryKey,
      );
      state.products = state.products.filter((p) => {
        const key = p.wishlistEntryKey
          ? String(p.wishlistEntryKey)
          : wishlistEntryKey(String(p.selectedVariant ?? ""), "");
        return key !== entryKey;
      });
    },
    restoreWishlistEntry: (
      state,
      action: PayloadAction<{ item: WishlistItem; product?: Product }>,
    ) => {
      const { item, product } = action.payload;
      const entryKey = wishlistEntryKey(
        String(item.selectedVariant),
        wishlistItemMetalId(item),
      );
      if (
        !state.items.some(
          (x) =>
            wishlistEntryKey(String(x.selectedVariant), wishlistItemMetalId(x)) === entryKey,
        )
      ) {
        state.items.push(item);
      }
      if (
        product &&
        !state.products.some((p) => String(p.wishlistEntryKey ?? p.selectedVariant) === entryKey)
      ) {
        state.products.push(product);
      }
    },
    clearWishlist: (state) => {
      state.items = [];
      state.products = [];
    },
  },
  extraReducers: (builder) => {
    builder.addCase(logout, (state) => {
      state.items = [];
      state.products = [];
    });
  },
});

export const {
  setWishlistItems,
  setWishlistProducts,
  addWishlistOptimistic,
  removeWishlistOptimistic,
  restoreWishlistEntry,
  clearWishlist,
} = wishlistSlice.actions;

export default wishlistSlice.reducer;
