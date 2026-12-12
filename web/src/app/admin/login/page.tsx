import type { Metadata } from "next";
import { Suspense } from "react";

import OpsLogin from "@/components/ops/OpsLogin";

export const metadata: Metadata = { title: "Sign in — FITS Ops", robots: { index: false } };

export default function Page() {
  return (
    <Suspense>
      <OpsLogin />
    </Suspense>
  );
}
