import type { Metadata } from "next";

import SharedList from "@/components/account/SharedList";
import MarketplaceHeader from "@/components/marketplace/MarketplaceHeader";
import { MarketProvider } from "@/components/marketplace/MarketProvider";

export const metadata: Metadata = {
  title: "A list on FITS",
  description: "Handmade pieces someone picked out, with a way to buy them as a gift.",
  robots: { index: false },
};

export default function SharedListPage({ searchParams }: { searchParams: { d?: string } }) {
  return (
    <MarketProvider>
      <MarketplaceHeader showCategories={false} />
      <div className="min-h-screen bg-cream">
        <SharedList data={searchParams.d} />
      </div>
    </MarketProvider>
  );
}
