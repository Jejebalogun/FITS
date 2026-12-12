import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { FixPage } from "@/components/ops/logistics/LogisticsPages";
import { FAILED } from "@/data/logistics";

export const metadata: Metadata = { title: "Fix and rebook — FITS Ops", robots: { index: false } };

export default function Page({ params }: { params: { order: string } }) {
  if (!FAILED.some((order) => order.id === params.order)) notFound();
  return <FixPage id={params.order} />;
}
