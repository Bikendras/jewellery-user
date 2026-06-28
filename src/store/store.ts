import { configureStore } from "@reduxjs/toolkit";
import authReducer from "@/features/auth/authSlice";
import cartReducer from "@/features/cart/cartSlice";
import wishlistReducer from "@/features/wishlist/wishlistSlice";
import { baseApi } from "@/services/baseApi";
import "@/features/home/homeApi";
import "@/features/products/productApi";
import "@/features/wishlist/wishlistApi";
import "@/features/cart/cartApi";
import "@/features/notifications/notificationsApi";
import "@/features/contact/contactApi";
import "@/features/about/aboutApi";
import "@/features/settings/settingsApi";
import "@/features/profile/profileApi";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    cart: cartReducer,
    wishlist: wishlistReducer,
    [baseApi.reducerPath]: baseApi.reducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(baseApi.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

