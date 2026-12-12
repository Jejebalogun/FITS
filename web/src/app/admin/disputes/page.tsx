import type { Metadata } from "next";
import { Suspense } from "react";

import DisputeList from "@/components/ops/disputes/DisputeList";

export const metadata: Metadata = { title: "Disputes — FITS Ops", robots: { index: false } };

export default function Page() {
  return (
    <Suspense>
      <DisputeList />
    </Suspense>
  );
}
