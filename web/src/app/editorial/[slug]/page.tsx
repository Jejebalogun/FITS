import type { Metadata } from "next";
import { notFound } from "next/navigation";

import MarketplaceHeader from "@/components/marketplace/MarketplaceHeader";
import { MarketProvider } from "@/components/marketplace/MarketProvider";
import { StoryPage } from "@/components/stories/Stories";
import { getStory, stories } from "@/data/stories";

export function generateStaticParams() {
  return stories.map((story) => ({ slug: story.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const story = getStory(params.slug);
  return story ? { title: `${story.title} — FITS Editorial`, description: story.body[0] } : {};
}

export default function Page({ params }: { params: { slug: string } }) {
  const story = getStory(params.slug);
  if (!story) notFound();
  return (
    <MarketProvider>
      <MarketplaceHeader showCategories={false} />
      <div className="min-h-screen bg-cream">
        <StoryPage story={story} />
      </div>
    </MarketProvider>
  );
}
