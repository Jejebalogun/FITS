import type { Metadata } from "next";
import { Suspense } from "react";

import { OpsNotificationsPage } from "@/components/ops/OpsPages";

export const metadata: Metadata = { title: "Notifications — FITS Ops", robots: { index: false } };

export default function Page() {
  return (
    <Suspense>
      <OpsNotificationsPage />
    </Suspense>
  );
}
