import type { Metadata } from "next";

import { ReturnsEditPage } from "@/components/ops/logistics/LogisticsPages";

export const metadata: Metadata = { title: "Return rules — FITS Ops", robots: { index: false } };

export default function Page() {
  return <ReturnsEditPage />;
}
