"use client";

import { useEffect } from "react";
import type { MessagePayload } from "firebase/messaging";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { useAppSelector } from "@/hooks/useAppSelector";
import { baseApi } from "@/services/baseApi";
import { initUserForegroundMessaging } from "@/lib/userFirebaseMessaging";

export default function RealtimeNotifications() {
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    if (typeof window === "undefined") return undefined;

    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    const handler = (payload: MessagePayload) => {
      try {
        dispatch(
          baseApi.util.invalidateTags([{ type: "Notifications", id: "LIST" }])
        );
      } catch {
        /* noop */
      }

      try {
        const title =
          payload?.notification?.title ||
          (payload?.data?.title as string) ||
          "New notification";
        const body =
          payload?.notification?.body ||
          (payload?.data?.message as string) ||
          (payload?.data?.body as string) ||
          "";

        if (
          "Notification" in window &&
          Notification.permission === "granted"
        ) {
          new Notification(title, {
            body,
            icon: "/favicon.ico",
            tag: payload?.data?.notificationId
              ? `notif-${payload.data.notificationId}`
              : undefined,
          });
        }
      } catch {
        /* noop */
      }
    };

    void initUserForegroundMessaging(handler).then((off) => {
      if (cancelled) {
        if (typeof off === "function") off();
        return;
      }
      unsubscribe = off;
    });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [isAuthenticated, dispatch]);

  return null;
}
