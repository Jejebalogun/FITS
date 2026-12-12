import type { Metadata } from "next";

import MarketplaceHeader from "@/components/marketplace/MarketplaceHeader";
import { MarketProvider } from "@/components/marketplace/MarketProvider";
import { AddCard } from "@/components/account/Payments";

export const metadata: Metadata = {
  title: "Add a card — FITS",
  description: "Save a card for orders in pounds and dollars.",
};

export default function Page({ searchParams }: { searchParams: { replace?: string } }) {
  return (
    <MarketProvider>
      <MarketplaceHeader showCategories={false} />
      <div className="min-h-screen bg-cream">
        <AddCard replace={searchParams.replace} />
      </div>
    </MarketProvider>
  );
}
