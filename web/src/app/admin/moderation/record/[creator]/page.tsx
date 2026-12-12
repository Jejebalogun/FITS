import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { RecordPage } from "@/components/ops/moderate/ModActions";
import { RECORDS } from "@/data/moderation";

export const metadata: Metadata = { title: "Moderation record — FITS Ops", robots: { index: false } };

export default function Page({ params }: { params: { creator: string } }) {
  if (!RECORDS[params.creator]) notFound();
  return <RecordPage creatorId={params.creator} />;
}
