"use client";

import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { StatusBar, Style } from "@capacitor/status-bar";
import { App as CapacitorApp } from "@capacitor/app";
import { Haptics, ImpactStyle } from "@capacitor/haptics";

export function useCapacitor() {
  const [isCapacitor, setIsCapacitor] = useState(false);

  useEffect(() => {
    const checkCapacitor = () => {
      const isCap = Capacitor.isPluginAvailable("App");
      setIsCapacitor(isCap);
    };
    checkCapacitor();
  }, []);

  return isCapacitor;
}

export async function initializeCapacitor() {
  if (!Capacitor.isNativePlatform()) return;

  try {
    await StatusBar.setStyle({ style: Style.Light });
    await StatusBar.setBackgroundColor({ color: "#ffffff" });
  } catch (e) {
    console.log("StatusBar not available:", e);
  }
}

export { Capacitor, StatusBar, Haptics, ImpactStyle, CapacitorApp };
