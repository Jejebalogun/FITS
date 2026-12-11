import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { RoutePage } from "@/components/ops/logistics/LogisticsPages";
import { ROUTES } from "@/data/logistics";

export const metadata: Metadata = { title: "Route — FITS Ops", robots: { index: false } };

export default function Page({ params }: { params: { route: string } }) {
  if (!ROUTES.some((route) => route.id === params.route)) notFound();
  return <RoutePage id={params.route} />;
}
