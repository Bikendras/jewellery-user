import { env } from "@/config/env";

/** Resolve admin-uploaded paths or absolute URLs for Next/Image and img src. */
export function resolveMediaUrl(path?: string | null): string {
  if (!path) return "";
  const v = String(path).trim();
  if (!v) return "";
  if (/^https?:\/\//i.test(v)) return v;
  if (v.startsWith("//")) return `https:${v}`;
  const base = env.serverUrl?.replace(/\/$/, "") || "";
  if (!base) return v;
  return `${base}${v.startsWith("/") ? v : `/${v}`}`;
}
