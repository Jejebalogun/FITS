import type { Metadata } from "next";

import { RulesPage } from "@/components/ops/delivery/DeliveryActions";

export const metadata: Metadata = { title: "Delivery rules — FITS Ops", robots: { index: false } };

export default function Page() {
  return <RulesPage />;
}
