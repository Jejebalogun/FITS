import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { InviteSetup } from "@/components/ops/team/TeamPages";
import { INVITES } from "@/data/team";

export const metadata: Metadata = { title: "Set up your ops account — FITS Ops", robots: { index: false } };

export default function Page({ params }: { params: { invite: string } }) {
  if (!(INVITES.some((one) => one.id === params.invite) || params.invite.startsWith("inv-"))) notFound();
  return (
    <Suspense>
      <InviteSetup id={params.invite} />
    </Suspense>
  );
}
