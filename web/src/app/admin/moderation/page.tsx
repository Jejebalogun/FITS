import type { Metadata } from "next";
import { Suspense } from "react";

import ModQueue from "@/components/ops/moderate/ModQueue";

export const metadata: Metadata = { title: "Moderation — FITS Ops", robots: { index: false } };

export default function Page() {
  return (
    <Suspense>
      <ModQueue />
    </Suspense>
  );
}
