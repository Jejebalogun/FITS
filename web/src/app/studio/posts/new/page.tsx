import type { Metadata } from "next";

import { NewPost } from "@/components/studio/posts/PostWizard";

export const metadata: Metadata = { title: "New post — FITS Studio" };

export default function Page() {
  return <NewPost />;
}
