import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PersonPage } from "@/components/ops/team/TeamPages";
import { MEMBERS } from "@/data/team";

export const metadata: Metadata = { title: "Team member — FITS Ops", robots: { index: false } };

export default function Page({ params }: { params: { person: string } }) {
  if (!(MEMBERS.some((one) => one.id === params.person) || params.person.startsWith("inv-"))) notFound();
  return (
    <Suspense>
      <PersonPage id={params.person} />
    </Suspense>
  );
}
