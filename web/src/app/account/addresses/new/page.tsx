import type { Metadata } from "next";

import MarketplaceHeader from "@/components/marketplace/MarketplaceHeader";
import { MarketProvider } from "@/components/marketplace/MarketProvider";
import { AddressEditor } from "@/components/account/Addresses";

export const metadata: Metadata = {
  title: "Add an address — FITS",
  description: "Add a delivery address.",
};

export default function Page() {
  return (
    <MarketProvider>
      <MarketplaceHeader showCategories={false} />
      <div className="min-h-screen bg-cream">
        <AddressEditor />
      </div>
    </MarketProvider>
  );
}
