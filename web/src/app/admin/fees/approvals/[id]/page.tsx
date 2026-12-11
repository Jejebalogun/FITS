import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Approval } from "@/components/ops/fees/FeesPages";
import { CATEGORIES } from "@/data/fees";

export const metadata: Metadata = { title: "Approve a rate change — FITS Ops", robots: { index: false } };

export default function Page({ params }: { params: { id: string } }) {
  if (!CATEGORIES.some((one) => params.id.startsWith(`${one.id}-`))) notFound();
  return <Approval id={params.id} />;
}
