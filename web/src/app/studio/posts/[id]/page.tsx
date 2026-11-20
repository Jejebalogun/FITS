import type { Metadata } from "next";

import { PostDetail } from "@/components/studio/posts/PostPages";

export const metadata: Metadata = { title: "Post — FITS Studio" };

export default function Page({ params }: { params: { id: string } }) {
  return <PostDetail id={params.id} />;
}
