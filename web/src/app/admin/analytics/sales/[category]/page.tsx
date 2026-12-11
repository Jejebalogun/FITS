import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { CategoryDrill } from "@/components/ops/analytics/AnalyticsPages";
import { CATEGORIES } from "@/data/analytics";

export const metadata: Metadata = { title: "Category — Analytics — FITS Ops", robots: { index: false } };

export default function Page({ params }: { params: { category: string } }) {
  if (!CATEGORIES.some((item) => item.slug === params.category)) notFound();
  return (
    <Suspense>
      <CategoryDrill slug={params.category} />
    </Suspense>
  );
}
