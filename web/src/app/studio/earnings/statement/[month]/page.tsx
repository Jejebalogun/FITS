import type { Metadata } from "next";
import { Suspense } from "react";

import { StatementPage } from "@/components/studio/earnings/EarningsPages";

export const metadata: Metadata = { title: "Statement — FITS Studio" };

export default function Page({ params }: { params: { month: string } }) {
  return (
    <Suspense>
      <StatementPage month={params.month} />
    </Suspense>
  );
}
