import type { Metadata } from "next";

import { Waive } from "@/components/ops/fees/FeesPages";

export const metadata: Metadata = { title: "Waive the fee — FITS Ops", robots: { index: false } };

export default function Page() {
  return <Waive />;
}
