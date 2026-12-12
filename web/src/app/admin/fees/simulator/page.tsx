import type { Metadata } from "next";

import { Simulator } from "@/components/ops/fees/FeesPages";

export const metadata: Metadata = { title: "Try a change — FITS Ops", robots: { index: false } };

export default function Page() {
  return <Simulator />;
}
