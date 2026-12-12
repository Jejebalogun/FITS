import type { Metadata } from "next";
import { Suspense } from "react";

import { PersonalDataPage } from "@/components/ops/audit/AuditPages";

export const metadata: Metadata = { title: "Who opened personal data — Audit log — FITS Ops", robots: { index: false } };

export default function Page() {
  return (
    <Suspense>
      <PersonalDataPage />
    </Suspense>
  );
}
