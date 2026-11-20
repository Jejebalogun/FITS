import type { Metadata } from "next";
import { Suspense } from "react";

import { ChangeAccount } from "@/components/studio/Payouts";

export const metadata: Metadata = { title: "Change where your money goes — FITS Studio" };

export default function Page() {
  return (
    <Suspense>
      <ChangeAccount />
    </Suspense>
  );
}
