import type { Metadata } from "next";

import { FeesPage } from "@/components/studio/earnings/EarningsPages";

export const metadata: Metadata = { title: "How fees work — FITS Studio" };

export default function Page() {
  return <FeesPage />;
}
