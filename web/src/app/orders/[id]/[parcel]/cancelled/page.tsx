import type { Metadata } from "next";

import { CancelledPage } from "@/components/orders/pages/Waiting";

type Params = { params: { id: string; parcel: string } };

export function generateMetadata({ params }: Params): Metadata {
  return { title: `Refund · ${params.id} — FITS` };
}

export default function Page({ params }: Params) {
  return <CancelledPage orderId={params.id} slug={params.parcel} />;
}
