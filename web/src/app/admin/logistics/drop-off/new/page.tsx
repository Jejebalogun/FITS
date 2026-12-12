import type { Metadata } from "next";

import { DropOffPage } from "@/components/ops/logistics/LogisticsPages";

export const metadata: Metadata = { title: "New drop-off point — FITS Ops", robots: { index: false } };

export default function Page() {
  return <DropOffPage />;
}
