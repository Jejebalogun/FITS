import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PromoPage } from "@/components/ops/promotions/PromoPages";
import { PROMOS } from "@/data/promotions";

export const metadata: Metadata = { title: "Promotion — FITS Ops", robots: { index: false } };

/** Sample promotions, or ones made on this device (their ids start with "new-"). */
export default function Page({ params }: { params: { promo: string } }) {
  if (!PROMOS.some((promo) => promo.id === params.promo) && !params.promo.startsWith("new-")) notFound();
  return <PromoPage id={params.promo} />;
}
