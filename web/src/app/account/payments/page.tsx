import type { Metadata } from "next";

import MarketplaceHeader from "@/components/marketplace/MarketplaceHeader";
import { MarketProvider } from "@/components/marketplace/MarketProvider";
import { PaymentsOverview } from "@/components/account/Payments";

export const metadata: Metadata = {
  title: "Payments — FITS",
  description: "Saved cards and gift card balance.",
};

export default function Page({ searchParams }: { searchParams: { added?: string } }) {
  return (
    <MarketProvider>
      <MarketplaceHeader showCategories={false} />
      <div className="min-h-screen bg-cream">
        <PaymentsOverview added={searchParams.added} />
      </div>
    </MarketProvider>
  );
}
