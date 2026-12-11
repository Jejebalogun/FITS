import type { Metadata } from "next";

import { VerifyWaiting } from "@/components/ops/verify/VerifyQueue";

export const metadata: Metadata = { title: "Waiting on the creator — FITS Ops", robots: { index: false } };

export default function Page() {
  return <VerifyWaiting />;
}
