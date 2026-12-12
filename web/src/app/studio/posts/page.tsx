import type { Metadata } from "next";
import { Suspense } from "react";

import PostsList from "@/components/studio/posts/PostsList";

export const metadata: Metadata = { title: "Posts — FITS Studio" };

export default function Page() {
  return (
    <Suspense>
      <PostsList />
    </Suspense>
  );
}
