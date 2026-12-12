import type { Metadata } from "next";

import { ReliabilityPage } from "@/components/ops/delivery/DeliveryActions";

export const metadata: Metadata = { title: "On-time by creator — FITS Ops", robots: { index: false } };

export default function Page() {
  return <ReliabilityPage />;
}
