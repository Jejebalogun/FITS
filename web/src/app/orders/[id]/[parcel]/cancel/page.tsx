import type { Metadata } from "next";

import { CancelPage } from "@/components/orders/pages/Waiting";

type Params = { params: { id: string; parcel: string } };

export function generateMetadata({ params }: Params): Metadata {
  return { title: `Cancel this piece · ${params.id} — FITS` };
}

export default function Page({ params }: Params) {
  return <CancelPage orderId={params.id} slug={params.parcel} />;
}
