import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { RateChange } from "@/components/ops/fees/FeesPages";
import { category, type CategoryId } from "@/data/fees";

export const metadata: Metadata = { title: "Change a rate — FITS Ops", robots: { index: false } };

export default function Page({ params }: { params: { category: string } }) {
  if (!category(params.category)) notFound();
  return (
    <Suspense>
      <RateChange id={params.category as CategoryId} />
    </Suspense>
  );
}
