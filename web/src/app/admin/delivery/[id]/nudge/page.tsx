import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { NudgePage } from "@/components/ops/delivery/DeliveryActions";
import { findOrder } from "@/data/delivery";

type Props = { params: { id: string }; searchParams: { to?: string } };

export function generateMetadata({ params }: Props): Metadata {
  return { title: `Nudge · ${findOrder(params.id)?.id ?? ""} — FITS Ops`, robots: { index: false } };
}

export default function Page({ params, searchParams }: Props) {
  const order = findOrder(params.id);
  // Nudges are for orders still with the creator.
  if (!order || !["making", "ship", "risk"].includes(order.kind)) notFound();
  return <NudgePage slug={params.id} to={searchParams.to === "buyer" ? "buyer" : "creator"} />;
}
