import type { Metadata } from "next";
import { Suspense } from "react";

import Dashboard from "@/components/studio/Dashboard";

export const metadata: Metadata = {
  title: "Dashboard — FITS Studio",
  description: "What needs you today, money waiting, sales and orders in progress.",
};

export default function StudioDashboardPage() {
  return (
    <Suspense>
      <Dashboard />
    </Suspense>
  );
}
