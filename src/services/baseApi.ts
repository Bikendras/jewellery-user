import { createApi, type BaseQueryFn } from "@reduxjs/toolkit/query/react";
import axios, { type AxiosError, type AxiosRequestConfig } from "axios";
import { toast } from "sonner";
import { env } from "@/config/env";

type AxiosBaseQueryArgs = {
  url: string;
  method?: AxiosRequestConfig["method"];
  data?: AxiosRequestConfig["data"];
  params?: AxiosRequestConfig["params"];
  /** When true, do not show success/error toasts (form handles messaging). */
  silent?: boolean;
};

type AxiosBaseQueryError = {
  status?: number;
  data: unknown;
};

export function extractApiMessage(payload: unknown): string | undefined {
  if (!payload) return undefined;
  if (typeof payload === "string") return payload;
  if (typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    const keys = ["message", "messagge", "msg", "error"];
    for (const key of keys) {
      if (typeof obj[key] === "string" && obj[key]) return obj[key] as string;
    }
  }
  return undefined;
}

const axiosBaseQuery =
  ({ baseUrl = "" }: { baseUrl?: string } = {}) =>
  (async ({ url, method, data, params, silent }: AxiosBaseQueryArgs) => {
    try {
      const tokenFromEnv = env.userToken?.trim() ? env.userToken.trim() : undefined;
      const tokenFromCookie =
        typeof document !== "undefined"
          ? document.cookie
              .split("; ")
              .find((row) => row.startsWith("access_token_user=") || row.startsWith("auth_token="))
              ?.split("=")[1]
          : undefined;

      // IMPORTANT: prefer cookie token (actual logged-in user) over env token (dev fallback).
      const tokenRaw = tokenFromCookie ?? tokenFromEnv;
      const token = tokenRaw
        ? (() => {
            try {
              return decodeURIComponent(tokenRaw);
            } catch {
              return tokenRaw;
            }
          })()
        : undefined;

      const result = await axios({
        url: `${baseUrl}${url}`,
        method,
        data,
        params,
        withCredentials: true,
        // Avoid stale 304 responses when switching users (ETag caching).
        headers: {
          ...(token ? { authorization: token } : {}),
          "Cache-Control": "no-store",
          Pragma: "no-cache",
          // Prevent browsers from sending cached ETag validators.
          "If-None-Match": "",
        },
      });

      const normalizedMethod = String(method ?? "GET").toUpperCase();
      const message = extractApiMessage(result.data);
      if (
        !silent &&
        typeof window !== "undefined" &&
        normalizedMethod !== "GET" &&
        normalizedMethod !== "HEAD" &&
        message
      ) {
        toast.success(message);
      }

      return { data: result.data };
    } catch (axiosError) {
      const err = axiosError as AxiosError;
      const isNetworkError = !err.response;
      const errorPayload = err.response?.data ?? err.message;
      const errorMessage =
        (isNetworkError
          ? `Cannot connect to server. Is the backend running at ${baseUrl}?`
          : extractApiMessage(errorPayload)) ?? "Request failed";
      if (!silent && typeof window !== "undefined") {
        toast.error(errorMessage);
      }
      return {
        error: {
          status: err.response?.status,
          data: errorPayload,
        },
      };
    }
  }) as BaseQueryFn<AxiosBaseQueryArgs, unknown, AxiosBaseQueryError>;

export const baseApi = createApi({
  reducerPath: "baseApi",
  baseQuery: axiosBaseQuery({ baseUrl: env.apiUrl }),
  tagTypes: ["Products", "ProductReviews", "Auth", "Profile", "Orders", "Returns", "Cart", "Wishlist", "Notifications"],
  endpoints: () => ({}),
});
