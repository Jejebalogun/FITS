import type { Metadata } from "next";
import { Suspense } from "react";

import OrderPage from "@/components/studio/orders/OrderPage";

export function generateMetadata({ params }: { params: { id: string } }): Metadata {
  return { title: `${params.id} — FITS Studio` };
}

export default function Page({ params }: { params: { id: string } }) {
  return (
    <Suspense>
      <OrderPage id={params.id.toUpperCase()} />
    </Suspense>
  );
}
