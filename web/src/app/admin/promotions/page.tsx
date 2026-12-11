import type { Metadata } from "next";
import { Suspense } from "react";

import PromoList from "@/components/ops/promotions/PromoList";

export const metadata: Metadata = { title: "Promotions — FITS Ops", robots: { index: false } };

export default function Page() {
  return (
    <Suspense>
      <PromoList />
    </Suspense>
  );
}
