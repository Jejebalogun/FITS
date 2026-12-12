import type { Metadata } from "next";

import { Welcome } from "@/components/orders/pages/Order";

export function generateMetadata({ params }: { params: { id: string } }): Metadata {
  return { title: `Your account is ready · ${params.id} — FITS` };
}

export default function Page({ params }: { params: { id: string } }) {
  return <Welcome orderId={params.id} />;
}
