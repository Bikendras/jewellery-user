"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAppSelector } from "@/hooks/useAppSelector";

const PROTECTED_ROUTES = ["/wishlist", "/cart", "/checkout", "/account"];
const AUTH_ROUTES = ["/login", "/register", "/forgot-password", "/reset-password"];

function hasAuthCookie(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie
    .split("; ")
    .some((row) => row.startsWith("access_token_user=") || row.startsWith("auth_token="));
}

function matchRoute(pathname: string, routes: string[]): boolean {
  return routes.some((route) => pathname === route || pathname.startsWith(`${route}/`));
}

export default function AuthRouteGuard() {
  const router = useRouter();
  const pathname = usePathname();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);

  useEffect(() => {
    if (!pathname) return;

    const loggedIn = isAuthenticated || hasAuthCookie();

    if (!loggedIn && matchRoute(pathname, PROTECTED_ROUTES)) {
      router.replace("/");
      return;
    }

    if (loggedIn && matchRoute(pathname, AUTH_ROUTES)) {
      router.replace("/");
    }
  }, [isAuthenticated, pathname, router]);

  return null;
}
