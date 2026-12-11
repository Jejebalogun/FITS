import type { Metadata } from "next";

import { CodesPage } from "@/components/ops/promotions/PromoCodes";

export const metadata: Metadata = { title: "Promo codes — FITS Ops", robots: { index: false } };

export default function Page() {
  return <CodesPage />;
}
