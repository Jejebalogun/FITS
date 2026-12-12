import type { Metadata } from "next";

import StudioHelp from "@/components/studio/StudioHelp";

export const metadata: Metadata = { title: "Help — FITS Studio" };

export default function Page() {
  return <StudioHelp />;
}
