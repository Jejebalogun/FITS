import type { Metadata } from "next";

import { ParcelMessagesPage } from "@/components/orders/pages/Messages";

type Params = { params: { id: string; parcel: string } };

export function generateMetadata({ params }: Params): Metadata {
  return { title: `Messages · ${params.id} — FITS` };
}

export default function Page({ params }: Params) {
  return <ParcelMessagesPage orderId={params.id} slug={params.parcel} />;
}
