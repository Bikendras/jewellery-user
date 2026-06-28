import { Suspense } from "react";
import BreadCrumb from "../components/shop/BreadCrumb";
import ShopPage from "../components/shop/ShopPage";

export default function Shop() {
  return (
    <main>
      {/* <BreadCrumb /> */}
      <Suspense fallback={null}>
        <ShopPage />
      </Suspense>
    </main>
  );
}
