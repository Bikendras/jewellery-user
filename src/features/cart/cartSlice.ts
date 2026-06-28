import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { logout } from "@/features/auth/authSlice";
import { basketLineKey, clampPurchaseQty } from "@/features/cart/cartUtils";

export type CartBasketLine = {
  product_id: string;
  selectedVariant: string;
  qty: number;
  seo?: string;
  inventoryBindingKey?: string;
};

export type CartDisplayItem = {
  id: string;
  product_id?: string;
  selectedVariant?: string;
  inventoryBindingKey?: string;
  seo?: string;
  name: string;
  /** Unit sell price excluding tax (matches PDP / checkout subtotal math). */
  price: number;
  /** Line total including tax from server basket row. */
  lineTotal?: number;
  quantity: number;
  maxQuantity?: number;
  image: string;
};

type CartState = {
  lines: CartBasketLine[];
  items: CartDisplayItem[];
};

const initialState: CartState = {
  lines: [],
  items: [],
};

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    setCartLines: (state, action: PayloadAction<CartBasketLine[]>) => {
      state.lines = action.payload;
    },
    setCartItems: (state, action: PayloadAction<CartDisplayItem[]>) => {
      state.items = action.payload;
    },
    upsertCartLine: (
      state,
      action: PayloadAction<{ line: CartBasketLine; maxQuantity?: number }>,
    ) => {
      const { line, maxQuantity } = action.payload;
      const idx = state.lines.findIndex(
        (row) =>
          basketLineKey(row.selectedVariant, row.inventoryBindingKey) ===
          basketLineKey(line.selectedVariant, line.inventoryBindingKey),
      );
      const qty = clampPurchaseQty(line.qty, maxQuantity);
      if (idx === -1) {
        state.lines.push({ ...line, qty });
        return;
      }
      state.lines[idx] = { ...state.lines[idx], ...line, qty };
    },
    updateCartLineQty: (
      state,
      action: PayloadAction<{ id: string; qty: number; maxQuantity?: number }>,
    ) => {
      const { id, qty, maxQuantity } = action.payload;
      const clamped = clampPurchaseQty(qty, maxQuantity);
      state.lines = state.lines.map((row) =>
        basketLineKey(row.selectedVariant, row.inventoryBindingKey) === id
          ? { ...row, qty: clamped }
          : row,
      );
    },
    removeCartLine: (state, action: PayloadAction<string>) => {
      const id = String(action.payload);
      state.lines = state.lines.filter(
        (row) => basketLineKey(row.selectedVariant, row.inventoryBindingKey) !== id,
      );
      state.items = state.items.filter((item) => item.id !== id);
    },
    removeCartVariants: (state, action: PayloadAction<string[]>) => {
      const set = new Set(action.payload.map((v) => String(v)));
      state.lines = state.lines.filter((row) => !set.has(String(row.selectedVariant)));
      state.items = state.items.filter((item) => !set.has(String(item.selectedVariant)));
    },
    clearCartState: (state) => {
      state.lines = [];
      state.items = [];
    },
  },
  extraReducers: (builder) => {
    builder.addCase(logout, (state) => {
      state.lines = [];
      state.items = [];
    });
  },
});

export const {
  setCartLines,
  setCartItems,
  upsertCartLine,
  updateCartLineQty,
  removeCartLine,
  removeCartVariants,
  clearCartState,
} = cartSlice.actions;

export default cartSlice.reducer;
