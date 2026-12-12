import type { Metadata } from "next";
import { Suspense } from "react";

import PromoWizard from "@/components/ops/promotions/PromoWizard";

export const metadata: Metadata = { title: "New promotion — FITS Ops", robots: { index: false } };

export default function Page() {
  return (
    <Suspense>
      <PromoWizard />
    </Suspense>
  );
}
