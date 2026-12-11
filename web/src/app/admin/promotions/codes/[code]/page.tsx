import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CodePage } from "@/components/ops/promotions/PromoCodes";

export const metadata: Metadata = { title: "Promo code — FITS Ops", robots: { index: false } };

/** Codes are 3–15 letters and numbers (one-use batches are a prefix); codes made on this device are checked in the page. */
export default function Page({ params }: { params: { code: string } }) {
  if (!/^[a-z0-9]{3,15}$/.test(params.code)) notFound();
  return <CodePage slug={params.code} />;
}
