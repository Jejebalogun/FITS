import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { CreatorDrill } from "@/components/ops/analytics/AnalyticsPages";
import { TOP_CREATORS } from "@/data/analytics";

export const metadata: Metadata = { title: "Creator — Analytics — FITS Ops", robots: { index: false } };

export default function Page({ params }: { params: { creator: string } }) {
  if (!TOP_CREATORS.some((item) => item.id === params.creator)) notFound();
  return (
    <Suspense>
      <CreatorDrill id={params.creator} />
    </Suspense>
  );
}
