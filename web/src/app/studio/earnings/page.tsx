import type { Metadata } from "next";
import { Suspense } from "react";

import Earnings from "@/components/studio/earnings/Earnings";

export const metadata: Metadata = { title: "Earnings — FITS Studio" };

export default function Page() {
  return (
    <Suspense>
      <Earnings />
    </Suspense>
  );
}
