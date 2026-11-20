import type { Metadata } from "next";
import { Suspense } from "react";

import { PayoutDetails } from "@/components/studio/Payouts";

export const metadata: Metadata = { title: "Payout details — FITS Studio" };

export default function Page() {
  return (
    <Suspense>
      <PayoutDetails />
    </Suspense>
  );
}
