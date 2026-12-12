import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CourierPage } from "@/components/ops/logistics/LogisticsPages";
import { COURIERS } from "@/data/logistics";

export const metadata: Metadata = { title: "Courier — FITS Ops", robots: { index: false } };

/** The seeded couriers, plus Kwik once it's added on this device. */
export default function Page({ params }: { params: { courier: string } }) {
  if (!COURIERS.some((courier) => courier.id === params.courier) && params.courier !== "kwik") notFound();
  return <CourierPage id={params.courier} />;
}
