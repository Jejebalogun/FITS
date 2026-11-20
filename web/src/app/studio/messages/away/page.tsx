import type { Metadata } from "next";

import { AwayReplyPage } from "@/components/studio/messages/InboxPages";

export const metadata: Metadata = { title: "Away reply — FITS Studio" };

export default function Page() {
  return <AwayReplyPage />;
}
