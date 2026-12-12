import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CustomsPage } from "@/components/ops/logistics/LogisticsPages";
import { CUSTOMS_CODES } from "@/data/logistics";

export const metadata: Metadata = { title: "Customs code — FITS Ops", robots: { index: false } };

export default function Page({ params }: { params: { category: string } }) {
  if (!CUSTOMS_CODES.some((item) => item.id === params.category)) notFound();
  return <CustomsPage id={params.category} />;
}
