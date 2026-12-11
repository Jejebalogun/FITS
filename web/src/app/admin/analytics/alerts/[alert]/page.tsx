import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AlertPage } from "@/components/ops/analytics/AnalyticsPages";
import { ALERT } from "@/data/analytics";

export const metadata: Metadata = { title: "Alert — Analytics — FITS Ops", robots: { index: false } };

export default function Page({ params }: { params: { alert: string } }) {
  if (params.alert !== ALERT.slug) notFound();
  return (
    <Suspense>
      <AlertPage slug={params.alert} />
    </Suspense>
  );
}
