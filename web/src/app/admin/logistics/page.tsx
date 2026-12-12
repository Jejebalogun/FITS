import type { Metadata } from "next";
import { Suspense } from "react";

import LogisticsHome from "@/components/ops/logistics/LogisticsHome";

export const metadata: Metadata = { title: "Logistics — FITS Ops", robots: { index: false } };

export default function Page() {
  return (
    <Suspense>
      <LogisticsHome />
    </Suspense>
  );
}
