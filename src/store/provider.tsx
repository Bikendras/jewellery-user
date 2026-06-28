"use client";

import { Provider } from "react-redux";
import { store } from "./store";
import { useEffect } from "react";
import { hydrateAuthFromToken } from "@/features/auth/authSlice";

export function ReduxProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const tokenFromCookie =
      typeof document !== "undefined"
        ? document.cookie
            .split("; ")
            .find((row) => row.startsWith("access_token_user=") || row.startsWith("auth_token="))
            ?.split("=")[1]
        : undefined;

    if (!tokenFromCookie) return;
    const token = (() => {
      try {
        return decodeURIComponent(tokenFromCookie);
      } catch {
        return tokenFromCookie;
      }
    })();

    // Only hydrate if not already authenticated
    const state = store.getState();
    if (!state.auth.isAuthenticated) {
      store.dispatch(hydrateAuthFromToken(token));
    }
  }, []);

  return <Provider store={store}>{children}</Provider>;
}
