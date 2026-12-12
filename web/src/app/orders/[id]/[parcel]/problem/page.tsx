import type { Metadata } from "next";

import { ProblemPage } from "@/components/orders/pages/Problem";

type Params = { params: { id: string; parcel: string } };

export function generateMetadata({ params }: Params): Metadata {
  return { title: `Report a problem · ${params.id} — FITS` };
}

export default function Page({ params }: Params) {
  return <ProblemPage orderId={params.id} slug={params.parcel} />;
}
