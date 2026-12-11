import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EscalatedPage, RemovePage, SendBackPage } from "@/components/ops/moderate/ModActions";
import { findItem } from "@/data/moderation";

type Props = { params: { id: string; step: string } };
const STEPS: Record<string, { title: string; Page: (props: { id: string }) => JSX.Element }> = {
  "send-back": { title: "Send back", Page: SendBackPage },
  remove: { title: "Remove and flag", Page: RemovePage },
  escalated: { title: "Escalated", Page: EscalatedPage },
};

export function generateMetadata({ params }: Props): Metadata {
  return { title: `${STEPS[params.step]?.title ?? "Moderation"} · ${findItem(params.id)?.name ?? ""} — FITS Ops`, robots: { index: false } };
}

export default function Page({ params }: Props) {
  const step = STEPS[params.step];
  const item = findItem(params.id);
  if (!step || !item || (params.step === "remove" && item.fix) || (params.step !== "escalated" && item.kind === "live-report")) notFound();
  return <step.Page id={params.id} />;
}
