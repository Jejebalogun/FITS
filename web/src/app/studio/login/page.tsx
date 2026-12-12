import type { Metadata } from "next";

import StudioAuthShell from "@/components/studio/StudioAuthShell";
import StudioLogin from "@/components/studio/StudioLogin";

export const metadata: Metadata = {
  title: "Log in to your studio — FITS for creators",
  description: "Log in to your FITS studio: orders, messages and payouts. Same login you use to shop on FITS.",
};

export default function StudioLoginPage({ searchParams }: { searchParams: { email?: string; next?: string } }) {
  // Only studio paths, so the parameter can't send anyone off-site.
  const next = searchParams.next?.startsWith("/studio") ? searchParams.next : "/studio";

  return (
    <StudioAuthShell
      image="/studio/beads.jpg"
      headline="Your studio is waiting."
      subcopy="Orders, messages and payouts — exactly where you left them."
    >
      <StudioLogin initialEmail={searchParams.email ?? ""} next={next} />
    </StudioAuthShell>
  );
}
