import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { FeaturePage, ReplyPage, ReportPage } from "@/components/studio/reviews/ReviewPages";

const STEPS = { reply: ReplyPage, report: ReportPage, feature: FeaturePage };
const TITLES = { reply: "Reply", report: "Report a review", feature: "Feature a photo" };

export function generateMetadata({ params }: { params: { step: string } }): Metadata {
  return { title: `${TITLES[params.step as keyof typeof TITLES] ?? "Review"} — FITS Studio` };
}

export default function Page({ params }: { params: { id: string; step: string } }) {
  const Step = STEPS[params.step as keyof typeof STEPS];
  if (!Step) notFound();
  return (
    <Suspense>
      <Step id={params.id} />
    </Suspense>
  );
}
