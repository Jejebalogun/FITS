import type { Metadata } from "next";

import { EntryPage } from "@/components/studio/earnings/EarningsPages";

export const metadata: Metadata = { title: "Earnings — FITS Studio" };

export default function Page({ params }: { params: { entry: string } }) {
  return <EntryPage id={params.entry} />;
}
