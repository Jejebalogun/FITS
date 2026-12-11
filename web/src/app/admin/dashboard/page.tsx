import type { Metadata } from "next";
import { Suspense } from "react";

import OpsDashboard from "@/components/ops/OpsDashboard";

export const metadata: Metadata = { title: "Dashboard — FITS Ops", robots: { index: false } };

export default function Page() {
  return (
    <Suspense>
      <OpsDashboard />
    </Suspense>
  );
}
