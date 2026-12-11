import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SpotPage } from "@/components/ops/moderate/ModItemPage";
import { SPOT_CHECKS } from "@/data/moderation";

export const metadata: Metadata = { title: "Spot check — FITS Ops", robots: { index: false } };

export default function Page({ params }: { params: { id: string } }) {
  if (!SPOT_CHECKS.some((spot) => spot.id === params.id)) notFound();
  return <SpotPage id={params.id} />;
}
