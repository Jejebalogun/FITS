import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CreditPage } from "@/components/ops/delivery/DeliveryActions";
import { findOrder } from "@/data/delivery";

type Props = { params: { id: string } };

export function generateMetadata({ params }: Props): Metadata {
  return { title: `Goodwill credit · ${findOrder(params.id)?.id ?? ""} — FITS Ops`, robots: { index: false } };
}

export default function Page({ params }: Props) {
  if (!findOrder(params.id)) notFound();
  return <CreditPage slug={params.id} />;
}
