import { clsx, type ClassValue } from "clsx";

export const cn = (...inputs: ClassValue[]) => clsx(inputs);

export const currency = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);

/** Coerce API / error payloads to a safe string for React text nodes. */
export function toDisplayMessage(value: unknown, fallback = "Something went wrong"): string {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed || fallback;
  }
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    for (const key of ["message", "messagge", "msg", "error"]) {
      const nested = obj[key];
      if (typeof nested === "string" && nested.trim()) return nested.trim();
    }
  }
  return fallback;
}

export function toCouponCodeString(value: unknown): string | null {
  if (value == null || value === "") return null;
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed || null;
  }
  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    if (typeof obj.couponCode === "string") {
      const trimmed = obj.couponCode.trim();
      return trimmed || null;
    }
  }
  const asString = String(value).trim();
  if (!asString || asString === "[object Object]") return null;
  return asString;
}
