import type { Metadata } from "next";
import { Suspense } from "react";

import { ReportConversation } from "@/components/studio/messages/InboxPages";

export const metadata: Metadata = { title: "Report a conversation — FITS Studio" };

export default function Page() {
  return (
    <Suspense>
      <ReportConversation />
    </Suspense>
  );
}
