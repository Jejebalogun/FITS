import type { Metadata } from "next";
import { Suspense } from "react";

import { ArchivePage } from "@/components/ops/audit/AuditPages";

export const metadata: Metadata = { title: "Archive — Audit log — FITS Ops", robots: { index: false } };

export default function Page() {
  return (
    <Suspense>
      <ArchivePage />
    </Suspense>
  );
}
