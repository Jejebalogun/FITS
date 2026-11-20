import type { Metadata } from "next";

import { UpdatesPage } from "@/components/orders/pages/Waiting";

type Params = { params: { id: string; parcel: string } };

export function generateMetadata({ params }: Params): Metadata {
  return { title: `Updates · ${params.id} — FITS` };
}

export default function Page({ params }: Params) {
  return <UpdatesPage orderId={params.id} slug={params.parcel} />;
}
