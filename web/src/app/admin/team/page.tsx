import type { Metadata } from "next";
import { Suspense } from "react";

import TeamHome from "@/components/ops/team/TeamHome";

export const metadata: Metadata = { title: "Team and access — FITS Ops", robots: { index: false } };

export default function Page() {
  return (
    <Suspense>
      <TeamHome />
    </Suspense>
  );
}
