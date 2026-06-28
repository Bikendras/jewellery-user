"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useAppSelector } from "@/hooks/useAppSelector";
import Loader from "./Loader";

const EXCLUDED_ENDPOINTS = new Set([
  "searchShopProducts",
  "getWishlist",
  "addWishlist",
  "removeWishlist",
  "getWishlistPage",
  "submitContactRequest"
]);

export default function GlobalLoader() {
  const pathname = usePathname();
  const [show, setShow] = useState(true);
  const [variant, setVariant] = useState<"page" | "overlay">("page");
  const [initialLoad, setInitialLoad] = useState(true);
  const prevPath = useRef(pathname);

  const apiLoading = useAppSelector((state) => {
    const api = state.baseApi;
    if (!api) return false;
    const queries = api.queries ?? {};
    for (const entry of Object.values(queries)) {
      if (entry?.status === "pending" && !EXCLUDED_ENDPOINTS.has(entry.endpointName)) return true;
    }
    const mutations = api.mutations ?? {};
    for (const entry of Object.values(mutations)) {
      if (entry?.status === "pending" && !EXCLUDED_ENDPOINTS.has(entry.endpointName)) return true;
    }
    return false;
  });

  // Initial page load — keep solid page loader until first API settles
  useEffect(() => {
    if (initialLoad && !apiLoading) {
      const t = setTimeout(() => {
        setInitialLoad(false);
        setShow(false);
      }, 600);
      return () => clearTimeout(t);
    }
  }, [initialLoad, apiLoading]);

  // Route changes — solid page loader (background hidden)
  useEffect(() => {
    if (prevPath.current !== pathname) {
      prevPath.current = pathname;
      setVariant("page");
      setShow(true);
      const t = setTimeout(() => setShow(false), 800);
      return () => clearTimeout(t);
    }
  }, [pathname]);

  // API loading — overlay loader (background visible)
  useEffect(() => {
    if (initialLoad) return;
    if (apiLoading) {
      setVariant("overlay");
      setShow(true);
    } else {
      const t = setTimeout(() => setShow(false), 300);
      return () => clearTimeout(t);
    }
  }, [apiLoading, initialLoad]);

  if (!show) return null;

  return <Loader variant={variant} />;
}
