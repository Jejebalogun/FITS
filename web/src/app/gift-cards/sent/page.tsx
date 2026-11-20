import type { Metadata } from "next";

import MarketplaceHeader from "@/components/marketplace/MarketplaceHeader";
import { MarketProvider } from "@/components/marketplace/MarketProvider";
import { GiftCardSent } from "@/components/account/GiftCards";

export const metadata: Metadata = {
  title: "Gift card sent — FITS",
  description: "Your FITS gift card is on its way.",
};

export default function Page({ searchParams }: { searchParams: { id?: string } }) {
  return (
    <MarketProvider>
      <MarketplaceHeader showCategories={false} />
      <div className="min-h-screen bg-cream">
        <GiftCardSent id={searchParams.id} />
      </div>
    </MarketProvider>
  );
}
