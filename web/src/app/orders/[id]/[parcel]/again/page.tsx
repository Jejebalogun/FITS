import type { Metadata } from "next";

import { AgainPage } from "@/components/orders/pages/Arrival";

type Params = { params: { id: string; parcel: string } };

export function generateMetadata({ params }: Params): Metadata {
  return { title: `Order again · ${params.id} — FITS` };
}

export default function Page({ params }: Params) {
  return <AgainPage orderId={params.id} slug={params.parcel} />;
}
