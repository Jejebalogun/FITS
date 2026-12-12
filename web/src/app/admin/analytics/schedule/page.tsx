import type { Metadata } from "next";
import { Suspense } from "react";

import { SchedulePage } from "@/components/ops/analytics/AnalyticsPages";

export const metadata: Metadata = { title: "Schedule a report — Analytics — FITS Ops", robots: { index: false } };

export default function Page() {
  return (
    <Suspense>
      <SchedulePage />
    </Suspense>
  );
}
