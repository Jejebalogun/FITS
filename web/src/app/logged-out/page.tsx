import type { Metadata } from "next";

import MarketplaceHeader from "@/components/marketplace/MarketplaceHeader";
import { MarketProvider } from "@/components/marketplace/MarketProvider";
import { LoggedOut } from "@/components/account/Settings";

export const metadata: Metadata = {
  title: "Logged out — FITS",
  description: "You've logged out of FITS.",
};

export default function Page({ searchParams }: { searchParams: { deleted?: string } }) {
  return (
    <MarketProvider>
      <MarketplaceHeader showCategories={false} />
      <div className="min-h-screen bg-cream">
        <LoggedOut deleted={searchParams.deleted === "1"} />
      </div>
    </MarketProvider>
  );
}
