import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AskPage, RejectPage } from "@/components/ops/verify/VerifyActions";
import { findApplicant } from "@/data/verification";

type Props = { params: { id: string; step: string } };

export function generateMetadata({ params }: Props): Metadata {
  const applicant = findApplicant(params.id);
  const what = params.step === "ask" ? "Ask for more info" : "Reject";
  return { title: `${what} · ${applicant?.shop ?? "Case"} — FITS Ops`, robots: { index: false } };
}

export default function Page({ params }: Props) {
  const applicant = findApplicant(params.id);
  if (!applicant || applicant.appeal) notFound();
  if (params.step === "ask") return <AskPage applicant={applicant} />;
  if (params.step === "reject") return <RejectPage applicant={applicant} />;
  notFound();
}
