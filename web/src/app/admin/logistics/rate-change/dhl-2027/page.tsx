import type { Metadata } from "next";

import { RateChangePage } from "@/components/ops/logistics/LogisticsPages";

export const metadata: Metadata = { title: "DHL price rise — FITS Ops", robots: { index: false } };

export default function Page() {
  return <RateChangePage />;
}
