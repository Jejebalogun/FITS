import type { Metadata } from "next";

import MarketplaceHeader from "@/components/marketplace/MarketplaceHeader";
import { MarketProvider } from "@/components/marketplace/MarketProvider";
import { EditMeasurements } from "@/components/account/Measurements";

export const metadata: Metadata = {
  title: "Edit measurements — FITS",
  description: "Update the measurements creators make your pieces to.",
};

export default function Page({ searchParams }: { searchParams: { who?: string } }) {
  return (
    <MarketProvider>
      <MarketplaceHeader showCategories={false} />
      <div className="min-h-screen bg-cream">
        <EditMeasurements who={searchParams.who} />
      </div>
    </MarketProvider>
  );
}
