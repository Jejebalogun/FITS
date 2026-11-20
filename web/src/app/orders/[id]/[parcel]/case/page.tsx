import type { Metadata } from "next";

import { CasePage } from "@/components/orders/pages/Case";

type Params = { params: { id: string; parcel: string } };

export function generateMetadata({ params }: Params): Metadata {
  return { title: `Your case · ${params.id} — FITS` };
}

export default function Page({ params }: Params) {
  return <CasePage orderId={params.id} slug={params.parcel} />;
}
