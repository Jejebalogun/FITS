import type { Metadata } from "next";

import { RatingPage } from "@/components/studio/reviews/ReviewPages";

export const metadata: Metadata = { title: "How your rating works — FITS Studio" };

export default function Page() {
  return <RatingPage />;
}
