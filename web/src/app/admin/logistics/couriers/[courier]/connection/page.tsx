import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ConnectionPage } from "@/components/ops/logistics/LogisticsPages";
import { COURIERS } from "@/data/logistics";

export const metadata: Metadata = { title: "Edit connection — FITS Ops", robots: { index: false } };

export default function Page({ params }: { params: { courier: string } }) {
  if (!COURIERS.some((courier) => courier.id === params.courier && courier.status === "connected") && params.courier !== "kwik") notFound();
  return <ConnectionPage id={params.courier} />;
}
