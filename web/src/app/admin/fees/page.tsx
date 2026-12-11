import type { Metadata } from "next";
import { Suspense } from "react";

import FeesHome from "@/components/ops/fees/FeesHome";

export const metadata: Metadata = { title: "Fees and commission — FITS Ops", robots: { index: false } };

export default function Page() {
  return (
    <Suspense>
      <FeesHome />
    </Suspense>
  );
}
