import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { RulePage } from "@/components/ops/disputes/DisputeActions";
import { findDispute, type RuleKind } from "@/data/disputes";

type Props = { params: { id: string; kind: string } };
const KINDS: Record<RuleKind, string> = { full: "Full refund", partial: "Partial refund", remake: "Remake or repair", reject: "Reject the claim", courier: "Lost by the courier" };

export function generateMetadata({ params }: Props): Metadata {
  return { title: `${KINDS[params.kind as RuleKind] ?? "Rule"} · ${findDispute(params.id)?.id ?? ""} — FITS Ops`, robots: { index: false } };
}

export default function Page({ params }: Props) {
  const item = findDispute(params.id);
  const kind = params.kind as RuleKind;
  // Escalated cases, plus the creator-silent demo on D-1194.
  if (!item || !KINDS[kind] || !(item.status === "mediator" || item.status === "creator") || (kind === "courier" && !item.courier)) notFound();
  return <RulePage slug={params.id} kind={kind} />;
}
