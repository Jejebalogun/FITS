import type { Metadata } from "next";
import { Suspense } from "react";

import Reviews from "@/components/studio/reviews/Reviews";

export const metadata: Metadata = { title: "Reviews — FITS Studio" };

export default function Page() {
  return (
    <Suspense>
      <Reviews />
    </Suspense>
  );
}
