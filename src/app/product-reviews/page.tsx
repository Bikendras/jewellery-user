import { Suspense } from "react";
import ProductReviewsPageClient from "./ProductReviewsPageClient";

export default function ProductReviewsPage() {
  return (
    <Suspense fallback={null}>
      <ProductReviewsPageClient />
    </Suspense>
  );
}
