import { Suspense } from "react";
import VideoHero from "../components/home/VideoHero";
import ProductDetail from "../components/product/ProductDetail";
import SimilarProduct from "../components/product/SimilarProduct";

export default function ProductDetails() {
  return (
    <main>
      <Suspense fallback={null}>
        <ProductDetail/>
        <SimilarProduct />
      </Suspense>
      <VideoHero />
    </main>
  );
}
