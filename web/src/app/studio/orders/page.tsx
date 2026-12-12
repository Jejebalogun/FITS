import type { Metadata } from "next";
import { Suspense } from "react";

import OrdersList from "@/components/studio/orders/OrdersList";

export const metadata: Metadata = { title: "Orders — FITS Studio" };

export default function Page() {
  return (
    <Suspense>
      <OrdersList />
    </Suspense>
  );
}
