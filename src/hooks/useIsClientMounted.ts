import { useEffect, useState } from "react";

/** True only after the first client commit — safe for GSAP / localStorage without hydration mismatch. */
export function useIsClientMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}
