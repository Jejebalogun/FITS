import type { Metadata } from "next";

import { InvoicesList } from "@/components/ops/logistics/Invoices";

export const metadata: Metadata = { title: "Courier invoices — FITS Ops", robots: { index: false } };

export default function Page() {
  return <InvoicesList />;
}
