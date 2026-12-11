import type { Metadata } from "next";
import { notFound } from "next/navigation";

import ModItemPage from "@/components/ops/moderate/ModItemPage";
import { findItem } from "@/data/moderation";

type Props = { params: { id: string } };

export function generateMetadata({ params }: Props): Metadata {
  return { title: `${findItem(params.id)?.name ?? "Item"} — Moderation — FITS Ops`, robots: { index: false } };
}

export default function Page({ params }: Props) {
  if (!findItem(params.id)) notFound();
  return <ModItemPage id={params.id} />;
}
