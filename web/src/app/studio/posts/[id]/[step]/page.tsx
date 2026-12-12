import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { DeletePost, EditPost, HidePost } from "@/components/studio/posts/PostPages";
import { CaptionStep, MediaStep, PiecesStep, PostPreview, SentStep, WhenStep } from "@/components/studio/posts/PostWizard";

const TITLES: Record<string, string> = {
  media: "Video or photos",
  caption: "Caption",
  pieces: "Tag pieces",
  preview: "Preview",
  when: "When",
  sent: "Sent for review",
  edit: "Edit post",
  hide: "Hide post",
  delete: "Delete post",
};

export function generateMetadata({ params }: { params: { step: string } }): Metadata {
  return { title: `${TITLES[params.step] ?? "Post"} — FITS Studio` };
}

export default function Page({ params }: { params: { id: string; step: string } }) {
  const step = {
    media: <MediaStep id={params.id} />,
    caption: <CaptionStep id={params.id} />,
    pieces: <PiecesStep id={params.id} />,
    preview: <PostPreview id={params.id} />,
    when: <WhenStep id={params.id} />,
    sent: <SentStep id={params.id} />,
    edit: <EditPost id={params.id} />,
    hide: <HidePost id={params.id} />,
    delete: <DeletePost id={params.id} />,
  }[params.step];
  if (!step) notFound();
  return <Suspense>{step}</Suspense>;
}
