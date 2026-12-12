import type { Metadata } from "next";

import { OrderOverview } from "@/components/orders/pages/Order";

export function generateMetadata({ params }: { params: { id: string } }): Metadata {
  return { title: `Order ${params.id} — FITS` };
}

export default function OrderPage({ params }: { params: { id: string } }) {
  return <OrderOverview orderId={params.id} />;
}
