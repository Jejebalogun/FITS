import type { Metadata } from "next";
import { Suspense } from "react";

import ProductsList from "@/components/studio/products/ProductsList";

export const metadata: Metadata = { title: "Products — FITS Studio" };

export default function Page() {
  return (
    <Suspense>
      <ProductsList />
    </Suspense>
  );
}
