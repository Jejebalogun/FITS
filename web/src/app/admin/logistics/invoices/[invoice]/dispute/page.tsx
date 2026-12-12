import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DisputePage } from "@/components/ops/logistics/Invoices";
import { INVOICES } from "@/data/logistics";

export const metadata: Metadata = { title: "Dispute an invoice — FITS Ops", robots: { index: false } };

/** Only invoices with lines that don't match can be disputed. */
export default function Page({ params }: { params: { invoice: string } }) {
  if (!INVOICES.some((invoice) => invoice.id === params.invoice && invoice.lines.some((line) => line.diff > 0))) notFound();
  return <DisputePage id={params.invoice} />;
}
