import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { HistoryPage } from "@/components/ops/fees/FeesPages";
import { HISTORY } from "@/data/fees";

export const metadata: Metadata = { title: "Fee history — FITS Ops", robots: { index: false } };

export default function Page({ params }: { params: { id: string } }) {
  if (!HISTORY.some((one) => one.id === params.id) && !params.id.startsWith("h-")) notFound();
  return <HistoryPage id={params.id} />;
}
