import type { Metadata } from "next";
import { Suspense } from "react";

import DeliveryList from "@/components/ops/delivery/DeliveryList";

export const metadata: Metadata = { title: "Delivery windows — FITS Ops", robots: { index: false } };

export default function Page() {
  return (
    <Suspense>
      <DeliveryList />
    </Suspense>
  );
}
