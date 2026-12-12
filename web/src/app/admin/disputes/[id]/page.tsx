import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import DisputeCase from "@/components/ops/disputes/DisputeCase";
import { findDispute } from "@/data/disputes";

type Props = { params: { id: string } };

export function generateMetadata({ params }: Props): Metadata {
  const item = findDispute(params.id);
  return { title: `${item ? `${item.id} ${item.claim}` : "Dispute"} — FITS Ops`, robots: { index: false } };
}

export default function Page({ params }: Props) {
  if (!findDispute(params.id)) notFound();
  return (
    <Suspense>
      <DisputeCase slug={params.id} />
    </Suspense>
  );
}
