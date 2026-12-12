import type { Metadata } from "next";
import { Suspense } from "react";

import VerifyQueue from "@/components/ops/verify/VerifyQueue";

export const metadata: Metadata = { title: "Creator verification — FITS Ops", robots: { index: false } };

export default function Page() {
  return (
    <Suspense>
      <VerifyQueue />
    </Suspense>
  );
}
