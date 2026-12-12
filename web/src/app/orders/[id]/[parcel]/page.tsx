import type { Metadata } from "next";

import ParcelTracker from "@/components/orders/ParcelTracker";

type Params = { params: { id: string; parcel: string } };

export function generateMetadata({ params }: Params): Metadata {
  return { title: `Order ${params.id} — FITS` };
}

export default function ParcelPage({ params }: Params) {
  return <ParcelTracker orderId={params.id} slug={params.parcel} />;
}
