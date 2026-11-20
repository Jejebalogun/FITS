import type { Metadata } from "next";

import MarketplaceHeader from "@/components/marketplace/MarketplaceHeader";
import { MarketProvider } from "@/components/marketplace/MarketProvider";
import Settings from "@/components/account/Settings";

export const metadata: Metadata = {
  title: "Settings — FITS",
  description: "Notifications, account and security, privacy and data.",
};

export default function Page({ searchParams }: { searchParams: { tab?: string } }) {
  return (
    <MarketProvider>
      <MarketplaceHeader showCategories={false} />
      <div className="min-h-screen bg-cream">
        <Settings tab={searchParams.tab} />
      </div>
    </MarketProvider>
  );
}
