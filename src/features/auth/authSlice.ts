import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type AuthUser = {
  phone: string;
  name: string;
  id?: string;
  email?: string;
  emailVerified?: boolean;
  profilePic?: string;
  phoneVerified?: boolean;
};

type AuthState = {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  cashOnDelivery: boolean;
};

const initialState: AuthState = {
  user: null,
  token: null,
  isAuthenticated: false,
  cashOnDelivery: true,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setCredentials: (
      state,
      action: PayloadAction<{ user: AuthUser; token: string; cashOnDelivery?: boolean }>,
    ) => {
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.isAuthenticated = true;
      if (action.payload.cashOnDelivery !== undefined) {
        state.cashOnDelivery = action.payload.cashOnDelivery;
      }
    },
    setCashOnDelivery: (state, action: PayloadAction<boolean>) => {
      state.cashOnDelivery = action.payload;
    },
    setUserFromProfile: (state, action: PayloadAction<Partial<AuthUser> & { phone?: string }>) => {
      if (!state.user) {
        state.user = {
          phone: action.payload.phone ?? "",
          name: action.payload.name ?? "",
          id: action.payload.id,
          email: action.payload.email,
          emailVerified: action.payload.emailVerified,
          profilePic: action.payload.profilePic,
          phoneVerified: action.payload.phoneVerified,
        };
        return;
      }
      if (action.payload.name !== undefined) state.user.name = action.payload.name;
      if (action.payload.phone !== undefined) state.user.phone = action.payload.phone;
      if (action.payload.id !== undefined) state.user.id = action.payload.id;
      if (action.payload.email !== undefined) state.user.email = action.payload.email;
      if (action.payload.emailVerified !== undefined) state.user.emailVerified = action.payload.emailVerified;
      if (action.payload.profilePic !== undefined) state.user.profilePic = action.payload.profilePic;
      if (action.payload.phoneVerified !== undefined) state.user.phoneVerified = action.payload.phoneVerified;
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
    },
    hydrateAuthFromToken: (state, action: PayloadAction<string>) => {
      state.token = action.payload;
      state.isAuthenticated = true;
    },
  },
});

export const { setCredentials, setUserFromProfile, logout, hydrateAuthFromToken, setCashOnDelivery } =
  authSlice.actions;
export default authSlice.reducer;
