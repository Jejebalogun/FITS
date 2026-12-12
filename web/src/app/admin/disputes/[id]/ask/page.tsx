import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AskPage } from "@/components/ops/disputes/DisputeActions";
import { findDispute } from "@/data/disputes";

type Props = { params: { id: string } };

export function generateMetadata({ params }: Props): Metadata {
  return { title: `Ask for evidence · ${findDispute(params.id)?.id ?? ""} — FITS Ops`, robots: { index: false } };
}

export default function Page({ params }: Props) {
  const item = findDispute(params.id);
  if (!item || !item.ask || item.status !== "mediator") notFound();
  return <AskPage slug={params.id} />;
}
