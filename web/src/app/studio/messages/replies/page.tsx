import type { Metadata } from "next";

import { SavedReplies } from "@/components/studio/messages/InboxPages";

export const metadata: Metadata = { title: "Saved replies — FITS Studio" };

export default function Page() {
  return <SavedReplies />;
}
