import type { Metadata } from "next";
import { Suspense } from "react";

import { ExportPage } from "@/components/ops/audit/AuditPages";

export const metadata: Metadata = { title: "Export for an audit — Audit log — FITS Ops", robots: { index: false } };

export default function Page() {
  return (
    <Suspense>
      <ExportPage />
    </Suspense>
  );
}
