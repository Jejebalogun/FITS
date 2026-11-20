import type { Metadata } from "next";

import MarketplaceHeader from "@/components/marketplace/MarketplaceHeader";
import { MarketProvider } from "@/components/marketplace/MarketProvider";
import Following from "@/components/account/Following";

export const metadata: Metadata = {
  title: "Following — FITS",
  description: "Creators you follow, and what they've made lately.",
};

export default function Page() {
  return (
    <MarketProvider>
      <MarketplaceHeader showCategories={false} />
      <div className="min-h-screen bg-cream">
        <Following />
      </div>
    </MarketProvider>
  );
}
