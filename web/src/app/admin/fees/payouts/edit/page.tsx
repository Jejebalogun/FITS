import type { Metadata } from "next";

import { PayoutsEdit } from "@/components/ops/fees/FeesPages";

export const metadata: Metadata = { title: "Payout and exchange settings — FITS Ops", robots: { index: false } };

export default function Page() {
  return <PayoutsEdit />;
}
