import type { Metadata } from "next";
import { notFound } from "next/navigation";

import MarketplaceHeader from "@/components/marketplace/MarketplaceHeader";
import { MarketProvider } from "@/components/marketplace/MarketProvider";
import { RegionPage } from "@/components/stories/Stories";
import { getRegion, regions } from "@/data/stories";

export function generateStaticParams() {
  return regions.map((region) => ({ slug: region.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const region = getRegion(params.slug);
  return region ? { title: `${region.city}, ${region.country} — FITS`, description: region.blurb } : {};
}

export default function Page({ params }: { params: { slug: string } }) {
  const region = getRegion(params.slug);
  if (!region) notFound();
  return (
    <MarketProvider>
      <MarketplaceHeader showCategories={false} />
      <div className="min-h-screen bg-cream">
        <RegionPage region={region} />
      </div>
    </MarketProvider>
  );
}
