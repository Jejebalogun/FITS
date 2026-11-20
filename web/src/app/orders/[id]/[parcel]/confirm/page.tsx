import type { Metadata } from "next";

import { ConfirmPage } from "@/components/orders/pages/Arrival";

type Params = { params: { id: string; parcel: string } };

export function generateMetadata({ params }: Params): Metadata {
  return { title: `Confirm it arrived · ${params.id} — FITS` };
}

export default function Page({ params }: Params) {
  return <ConfirmPage orderId={params.id} slug={params.parcel} />;
}
