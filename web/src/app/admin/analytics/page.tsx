import type { Metadata } from "next";
import { Suspense } from "react";

import Analytics from "@/components/ops/analytics/Analytics";

export const metadata: Metadata = { title: "Analytics — FITS Ops", robots: { index: false } };

export default function Page() {
  return (
    <Suspense>
      <Analytics />
    </Suspense>
  );
}
