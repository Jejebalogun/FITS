import type { Metadata } from "next";
import { Suspense } from "react";

import AuditLog from "@/components/ops/audit/AuditLog";

export const metadata: Metadata = { title: "Audit log — FITS Ops", robots: { index: false } };

export default function Page() {
  return (
    <Suspense>
      <AuditLog />
    </Suspense>
  );
}
