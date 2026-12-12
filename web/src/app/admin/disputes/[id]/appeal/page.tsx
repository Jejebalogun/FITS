import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AppealPage } from "@/components/ops/disputes/DisputeActions";
import { APPEAL } from "@/data/disputes";

type Props = { params: { id: string } };

export const metadata: Metadata = { title: "Appeal · D-1182 — FITS Ops", robots: { index: false } };

export default function Page({ params }: Props) {
  if (params.id.toLowerCase() !== APPEAL.slug) notFound();
  return <AppealPage slug={params.id} />;
}
