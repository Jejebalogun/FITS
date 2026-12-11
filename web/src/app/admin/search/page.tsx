import type { Metadata } from "next";
import { Suspense } from "react";

import { OpsSearchPage } from "@/components/ops/OpsPages";

export const metadata: Metadata = { title: "Search — FITS Ops", robots: { index: false } };

export default function Page() {
  return (
    <Suspense>
      <OpsSearchPage />
    </Suspense>
  );
}
