"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import CustomerReviews from "@/app/components/product/review/CustomerReviews";
import { useGetProductReviewsQuery } from "@/features/products/productApi";

export default function ProductReviewsPageClient() {
  const searchParams = useSearchParams();
  const productId = (searchParams.get("productId") ?? "").trim();
  const productName = (searchParams.get("productName") ?? "Product").trim();
  const back = (searchParams.get("back") ?? "/shop").trim();

  const { data, isFetching, isError } = useGetProductReviewsQuery(
    { productId, limit: 100 },
    { skip: !productId },
  );

  return (
    <main className="min-h-screen bg-main-background pt-[120px] pb-16">
      <section className="mx-auto max-w-5xl px-4 md:px-6">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs   tracking-[3px] text-text-secondary">Customer Reviews</p>
            <h1 className="heading-font mt-2 text-3xl font-light text-text-primary md:text-4xl">
              {productName}
            </h1>
            {data?.totalReviews ? (
              <p className="mt-3 text-sm text-text-secondary">
                {Number(data.totalRatings || 0).toFixed(1)} rating from {data.totalReviews} review
                {data.totalReviews === 1 ? "" : "s"}
              </p>
            ) : null}
          </div>
          <Link href={back || "/shop"} className="text-sm text-secondary underline hover:no-underline">
            Back to product
          </Link>
        </div>

        {!productId ? (
          <div className="rounded-xl border border-secondary/20 bg-white p-8 text-sm text-text-secondary">
            Product not found.
          </div>
        ) : isError ? (
          <div className="rounded-xl border border-secondary/20 bg-white p-8 text-sm text-red-600">
            Failed to load reviews. Please try again.
          </div>
        ) : (
          <CustomerReviews reviews={data?.list ?? []} loading={isFetching} />
        )}
      </section>
    </main>
  );
}
