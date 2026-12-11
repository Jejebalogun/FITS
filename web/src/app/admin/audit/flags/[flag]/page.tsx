import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { FlagPage } from "@/components/ops/audit/AuditPages";
import { UNUSUAL } from "@/data/audit";

export const metadata: Metadata = { title: "Flag — Audit log — FITS Ops", robots: { index: false } };

export default function Page({ params }: { params: { flag: string } }) {
  if (params.flag !== UNUSUAL.slug) notFound();
  return (
    <Suspense>
      <FlagPage />
    </Suspense>
  );
}
