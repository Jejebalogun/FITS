import type { Metadata } from "next";
import { Suspense } from "react";

import Withdraw from "@/components/studio/Withdraw";

export const metadata: Metadata = { title: "Withdraw — FITS Studio" };

export default function Page() {
  return (
    <Suspense>
      <Withdraw />
    </Suspense>
  );
}
