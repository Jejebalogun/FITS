import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import DeliveryOrderPage from "@/components/ops/delivery/DeliveryOrder";
import { findOrder } from "@/data/delivery";

type Props = { params: { id: string } };

export function generateMetadata({ params }: Props): Metadata {
  const order = findOrder(params.id);
  return { title: `${order ? `${order.id} ${order.piece}` : "Order"} — FITS Ops`, robots: { index: false } };
}

export default function Page({ params }: Props) {
  if (!findOrder(params.id)) notFound();
  return (
    <Suspense>
      <DeliveryOrderPage slug={params.id} />
    </Suspense>
  );
}
