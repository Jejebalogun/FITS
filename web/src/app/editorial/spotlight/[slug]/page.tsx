import type { Metadata } from "next";
import { notFound } from "next/navigation";

import MarketplaceHeader from "@/components/marketplace/MarketplaceHeader";
import { MarketProvider } from "@/components/marketplace/MarketProvider";
import { SpotlightPage } from "@/components/stories/Stories";
import { creators } from "@/data/marketplace";
import { getSpotlight, spotlights } from "@/data/stories";

export function generateStaticParams() {
  return spotlights.map((spotlight) => ({ slug: spotlight.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const creator = creators.find((item) => item.slug === getSpotlight(params.slug)?.creatorSlug);
  return creator ? { title: `Creator spotlight: ${creator.name} — FITS` } : {};
}

export default function Page({ params }: { params: { slug: string } }) {
  const spotlight = getSpotlight(params.slug);
  if (!spotlight) notFound();
  return (
    <MarketProvider>
      <MarketplaceHeader showCategories={false} />
      <div className="min-h-screen bg-cream">
        <SpotlightPage spotlight={spotlight} />
      </div>
    </MarketProvider>
  );
}
