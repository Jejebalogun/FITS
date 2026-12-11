import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { WarnPage } from "@/components/ops/delivery/DeliveryActions";
import { RELIABILITY, WARNINGS } from "@/data/delivery";

type Props = { params: { creator: string } };

export function generateMetadata({ params }: Props): Metadata {
  return { title: `Reliability warning · ${RELIABILITY.find((row) => row.id === params.creator)?.shop ?? ""} — FITS Ops`, robots: { index: false } };
}

export default function Page({ params }: Props) {
  if (!WARNINGS[params.creator]) notFound();
  return <WarnPage creator={params.creator} />;
}
