import type { Metadata } from "next";
import { Suspense } from "react";

import Inbox from "@/components/studio/messages/Inbox";

export const metadata: Metadata = { title: "Messages — FITS Studio" };

export default function Page() {
  return (
    <Suspense>
      <Inbox />
    </Suspense>
  );
}
