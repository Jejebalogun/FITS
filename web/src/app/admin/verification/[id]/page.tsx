import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import VerifyCase from "@/components/ops/verify/VerifyCase";
import { findApplicant } from "@/data/verification";

type Props = { params: { id: string } };

export function generateMetadata({ params }: Props): Metadata {
  const applicant = findApplicant(params.id);
  return { title: `${applicant?.shop ?? "Case"} — Verification — FITS Ops`, robots: { index: false } };
}

export default function Page({ params }: Props) {
  if (!findApplicant(params.id)) notFound();
  return (
    <Suspense>
      <VerifyCase id={params.id} />
    </Suspense>
  );
}
