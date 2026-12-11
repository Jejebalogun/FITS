import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { InvoicePage } from "@/components/ops/logistics/Invoices";
import { INVOICES } from "@/data/logistics";

export const metadata: Metadata = { title: "Courier invoice — FITS Ops", robots: { index: false } };

export default function Page({ params }: { params: { invoice: string } }) {
  if (!INVOICES.some((invoice) => invoice.id === params.invoice)) notFound();
  return <InvoicePage id={params.invoice} />;
}
