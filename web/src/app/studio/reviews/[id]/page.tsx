import type { Metadata } from "next";
import { Suspense } from "react";

import { ReviewPage } from "@/components/studio/reviews/ReviewPages";

export const metadata: Metadata = { title: "Review — FITS Studio" };

export default function Page({ params }: { params: { id: string } }) {
  return (
    <Suspense>
      <ReviewPage id={params.id} />
    </Suspense>
  );
}
