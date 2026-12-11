import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { AgentPage } from "@/components/ops/team/TeamPages";
import { agent } from "@/data/team";

export const metadata: Metadata = { title: "Field agent — FITS Ops", robots: { index: false } };

export default function Page({ params }: { params: { agent: string } }) {
  if (!(agent(params.agent))) notFound();
  return (
    <Suspense>
      <AgentPage id={params.agent} />
    </Suspense>
  );
}
