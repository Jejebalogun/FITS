import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { OutagePage } from "@/components/ops/delivery/DeliveryActions";
import { OUTAGE } from "@/data/delivery";

type Props = { params: { outage: string } };

export const metadata: Metadata = { title: `${OUTAGE.title} — FITS Ops`, robots: { index: false } };

export default function Page({ params }: Props) {
  if (params.outage !== OUTAGE.slug) notFound();
  return <OutagePage />;
}
