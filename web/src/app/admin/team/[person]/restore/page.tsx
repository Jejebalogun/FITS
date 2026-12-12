import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { RestorePage } from "@/components/ops/team/TeamPages";
import { MEMBERS } from "@/data/team";

export const metadata: Metadata = { title: "Restore access — FITS Ops", robots: { index: false } };

export default function Page({ params }: { params: { person: string } }) {
  if (!(MEMBERS.some((one) => one.id === params.person))) notFound();
  return (
    <Suspense>
      <RestorePage id={params.person} />
    </Suspense>
  );
}
