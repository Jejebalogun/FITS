import type { Metadata } from "next";

import { ExchangeStripe } from "@/components/ops/fees/FeesPages";

export const metadata: Metadata = { title: "Use Stripe's rate — FITS Ops", robots: { index: false } };

export default function Page() {
  return <ExchangeStripe />;
}
