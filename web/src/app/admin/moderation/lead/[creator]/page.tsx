import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { LeadPage } from "@/components/ops/moderate/ModActions";
import { LEAD_CASE } from "@/data/moderation";

export const metadata: Metadata = { title: "Lead review — FITS Ops", robots: { index: false } };

export default function Page({ params }: { params: { creator: string } }) {
  if (params.creator !== LEAD_CASE.creator) notFound();
  return <LeadPage creatorId={params.creator} />;
}
