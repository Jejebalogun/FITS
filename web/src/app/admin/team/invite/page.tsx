import type { Metadata } from "next";

import { InvitePage } from "@/components/ops/team/TeamPages";

export const metadata: Metadata = { title: "Invite someone — FITS Ops", robots: { index: false } };

export default function Page() {
  return <InvitePage />;
}
