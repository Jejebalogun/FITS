import type { Metadata } from "next";

import MarketplaceHeader from "@/components/marketplace/MarketplaceHeader";
import { MarketProvider } from "@/components/marketplace/MarketProvider";
import { MeasurementsOverview } from "@/components/account/Measurements";

export const metadata: Metadata = {
  title: "My measurements — FITS",
  description: "Your measurements, and the people you order for.",
};

export default function Page({ searchParams }: { searchParams: { who?: string } }) {
  return (
    <MarketProvider>
      <MarketplaceHeader showCategories={false} />
      <div className="min-h-screen bg-cream">
        <MeasurementsOverview who={searchParams.who} />
      </div>
    </MarketProvider>
  );
}
