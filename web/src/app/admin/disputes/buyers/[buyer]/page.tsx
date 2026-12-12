import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { BuyerPage } from "@/components/ops/disputes/DisputeActions";
import { BUYER_PATTERN } from "@/data/disputes";

type Props = { params: { buyer: string } };

export const metadata: Metadata = { title: `${BUYER_PATTERN.name} · dispute history — FITS Ops`, robots: { index: false } };

export default function Page({ params }: Props) {
  if (params.buyer !== BUYER_PATTERN.slug) notFound();
  return <BuyerPage />;
}
