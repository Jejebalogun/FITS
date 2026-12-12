import type { Metadata } from "next";

import { ExchangeManual } from "@/components/ops/fees/FeesPages";

export const metadata: Metadata = { title: "Enter today's rate — FITS Ops", robots: { index: false } };

export default function Page() {
  return <ExchangeManual />;
}
