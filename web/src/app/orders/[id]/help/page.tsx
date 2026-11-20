import type { Metadata } from "next";

import { Help } from "@/components/orders/pages/Order";

export function generateMetadata({ params }: { params: { id: string } }): Metadata {
  return { title: `Help with this order · ${params.id} — FITS` };
}

export default function Page({ params }: { params: { id: string } }) {
  return <Help orderId={params.id} />;
}
