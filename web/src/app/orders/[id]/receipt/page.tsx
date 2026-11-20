import type { Metadata } from "next";

import { Receipt } from "@/components/orders/pages/Order";

export function generateMetadata({ params }: { params: { id: string } }): Metadata {
  return { title: `Receipt · ${params.id} — FITS` };
}

export default function Page({ params }: { params: { id: string } }) {
  return <Receipt orderId={params.id} />;
}
