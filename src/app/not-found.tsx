"use client";

import { useEffect, useMemo } from "react";
import Link from "next/link";
import { orderDetailHref } from "@/lib/orderRoutes";

function legacyProfileOrderRedirect(pathname: string): string | null {
  const m = pathname.match(/^\/profile\/orders\/([^/]+)\/?$/);
  if (!m?.[1]) return null;
  return orderDetailHref(m[1], "order-tracking");
}

export default function NotFound() {
  const redirectTo = useMemo(() => {
    if (typeof window === "undefined") return null;
    return legacyProfileOrderRedirect(window.location.pathname);
  }, []);

  useEffect(() => {
    if (redirectTo) window.location.replace(redirectTo);
  }, [redirectTo]);

  if (redirectTo) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center text-sm text-[var(--color-muted-text)]">
        Redirecting to your order…
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-text)]">404</h1>
      <p className="mt-2 text-sm text-[var(--color-muted-text)]">This page could not be found.</p>
      <Link
        href="/"
        className="mt-8 inline-block text-sm font-medium text-[var(--color-primary)] underline-offset-4 hover:underline"
      >
        Back to home
      </Link>
    </div>
  );
}
