import { Suspense } from "react";
import OrderDetailClient from "../OrderDetailClient";

export default function OrderViewPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-[var(--color-muted-text)]">
          Loading…
        </div>
      }
    >
      <OrderDetailClient />
    </Suspense>
  );
}
