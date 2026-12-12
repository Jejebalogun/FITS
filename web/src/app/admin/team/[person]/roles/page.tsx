import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { RolesPage } from "@/components/ops/team/TeamPages";
import { MEMBERS } from "@/data/team";

export const metadata: Metadata = { title: "Change roles — FITS Ops", robots: { index: false } };

export default function Page({ params }: { params: { person: string } }) {
  if (!(MEMBERS.some((one) => one.id === params.person) || params.person.startsWith("inv-"))) notFound();
  return (
    <Suspense>
      <RolesPage id={params.person} />
    </Suspense>
  );
}
