import type { Metadata } from "next";

import StudioAuthShell from "@/components/studio/StudioAuthShell";
import StudioVerify from "@/components/studio/StudioVerify";

export const metadata: Metadata = {
  title: "Check it's you — FITS for creators",
  description: "Enter the 6-digit code we sent to finish logging in to your studio.",
};

export default function StudioVerifyPage() {
  return (
    <StudioAuthShell
      image="/studio/hands.jpg"
      headline="Payouts mean extra care."
      subcopy="A quick code on new devices keeps your earnings yours."
    >
      <StudioVerify />
    </StudioAuthShell>
  );
}
