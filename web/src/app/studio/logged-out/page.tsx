import type { Metadata } from "next";

import StudioLoggedOut from "@/components/studio/StudioLoggedOut";

export const metadata: Metadata = { title: "Logged out — FITS Studio" };

export default function Page() {
  return <StudioLoggedOut />;
}
