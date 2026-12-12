import type { Metadata } from "next";

import { JobSheets } from "@/components/studio/orders/Extras";

export const metadata: Metadata = { title: "Job sheets — FITS Studio" };

export default function Page() {
  return <JobSheets />;
}
