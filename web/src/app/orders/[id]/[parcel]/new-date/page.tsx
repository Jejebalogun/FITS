import type { Metadata } from "next";

import { NewDatePage } from "@/components/orders/pages/Waiting";

type Params = { params: { id: string; parcel: string } };

export function generateMetadata({ params }: Params): Metadata {
  return { title: `New date · ${params.id} — FITS` };
}

export default function Page({ params }: Params) {
  return <NewDatePage orderId={params.id} slug={params.parcel} />;
}
