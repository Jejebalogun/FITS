import type { Metadata } from "next";

import { NewCreatorRate } from "@/components/ops/fees/FeesPages";

export const metadata: Metadata = { title: "Give a creator a different rate — FITS Ops", robots: { index: false } };

export default function Page() {
  return <NewCreatorRate />;
}
