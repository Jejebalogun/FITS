import type { Metadata } from "next";

import { PieceReviewsPage } from "@/components/studio/reviews/ReviewPages";

export const metadata: Metadata = { title: "Reviews for a piece — FITS Studio" };

export default function Page({ params }: { params: { id: string } }) {
  return <PieceReviewsPage id={params.id} />;
}
