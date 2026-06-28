"use client";

import { useEffect } from "react";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { hydrateAuthFromToken, logout } from "@/features/auth/authSlice";
import { useGetMyDetailsQuery } from "@/features/profile/profileApi";
import { setUserFromProfile } from "@/features/auth/authSlice";
import { clearClientSession } from "@/lib/clientSession";

function readCookieToken(): string | null {
  if (typeof document === "undefined") return null;
  const raw = document.cookie
    .split("; ")
    .find((row) => row.startsWith("access_token_user=") || row.startsWith("auth_token="))
    ?.split("=")[1];
  if (!raw) return null;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export default function AuthHydrator() {
  const dispatch = useAppDispatch();
  const token = readCookieToken();
  const { data: me } = useGetMyDetailsQuery(undefined, { skip: !token });

  useEffect(() => {
    if (token) {
      dispatch(hydrateAuthFromToken(token));
    } else {
      // No token cookie => visitor is signed out. Wipe any leftover
      // user-specific localStorage so a previous user's data can't leak.
      dispatch(logout());
      clearClientSession();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);

  useEffect(() => {
    if (!me) return;
    dispatch(
      setUserFromProfile({
        name: me.name,
        phone: me.origPhoneInput ?? "",
        email: me.email,
        emailVerified: me.emailVerified,
        profilePic: me.profilePic,
        phoneVerified: me.phoneVerified,
        id: me._id ? String(me._id) : undefined,
      }),
    );
  }, [me, dispatch]);

  return null;
}

