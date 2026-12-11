import type { Metadata } from "next";
import { Suspense } from "react";

import { EntryPage } from "@/components/ops/audit/AuditPages";

export const metadata: Metadata = { title: "Entry — Audit log — FITS Ops", robots: { index: false } };

export default function Page({ params }: { params: { entry: string } }) {
  return (
    <Suspense>
      <EntryPage id={params.entry} />
    </Suspense>
  );
}
