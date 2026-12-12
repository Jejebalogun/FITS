import type { Metadata } from "next";

import MarketplaceHeader from "@/components/marketplace/MarketplaceHeader";
import { MarketProvider } from "@/components/marketplace/MarketProvider";
import { BuyGiftCard } from "@/components/account/GiftCards";

export const metadata: Metadata = {
  title: "Gift cards — FITS",
  description: "Give a FITS gift card: over 1,200 handmade pieces, and it never expires.",
};

export default function Page() {
  return (
    <MarketProvider>
      <MarketplaceHeader showCategories={false} />
      <div className="min-h-screen bg-cream">
        <BuyGiftCard />
      </div>
    </MarketProvider>
  );
}
