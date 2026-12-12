import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { InviteEmail } from "@/components/ops/team/TeamPages";
import { INVITES } from "@/data/team";

export const metadata: Metadata = { title: "Your FITS Ops invite — FITS Ops", robots: { index: false } };

export default function Page({ params }: { params: { invite: string } }) {
  if (!(INVITES.some((one) => one.id === params.invite) || params.invite.startsWith("inv-"))) notFound();
  return (
    <Suspense>
      <InviteEmail id={params.invite} />
    </Suspense>
  );
}
