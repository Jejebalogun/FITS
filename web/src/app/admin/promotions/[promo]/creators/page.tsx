import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CreatorsPage } from "@/components/ops/promotions/PromoPages";
import { PROMOS } from "@/data/promotions";

export const metadata: Metadata = { title: "Creators taking part — FITS Ops", robots: { index: false } };

export default function Page({ params }: { params: { promo: string } }) {
  if (!PROMOS.some((promo) => promo.id === params.promo) && !params.promo.startsWith("new-")) notFound();
  return <CreatorsPage id={params.promo} />;
}
