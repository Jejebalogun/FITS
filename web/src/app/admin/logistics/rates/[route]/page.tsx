import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { RatesEdit } from "@/components/ops/logistics/LogisticsPages";
import { RATES } from "@/data/logistics";

export const metadata: Metadata = { title: "Edit rates — FITS Ops", robots: { index: false } };

export default function Page({ params }: { params: { route: string } }) {
  if (!RATES.some((table) => table.id === params.route)) notFound();
  return <RatesEdit id={params.route} />;
}
