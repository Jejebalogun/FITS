import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { OpsComingPage } from "@/components/ops/OpsPages";

export const metadata: Metadata = { title: "FITS Ops", robots: { index: false } };

/** Sections that are built have their own routes, so anything else under them is a wrong link. */
const BUILT = ["dashboard", "verification", "moderation", "disputes", "delivery", "analytics", "audit", "promotions", "logistics", "fees", "team", "notifications", "search"];

export default function Page({ params }: { params: { rest: string[] } }) {
  if (BUILT.includes(params.rest[0])) notFound();
  return <OpsComingPage path={params.rest} />;
}
