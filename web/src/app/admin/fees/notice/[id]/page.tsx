import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Notice } from "@/components/ops/fees/FeesPages";
import { CATEGORIES } from "@/data/fees";

export const metadata: Metadata = { title: "What creators were sent — FITS Ops", robots: { index: false } };

export default function Page({ params }: { params: { id: string } }) {
  if (!CATEGORIES.some((one) => params.id === `lower-${one.id}` || params.id.startsWith(`${one.id}-`))) notFound();
  return <Notice id={params.id} />;
}
