import type { Metadata } from "next";

import MarketplaceHeader from "@/components/marketplace/MarketplaceHeader";
import { MarketProvider } from "@/components/marketplace/MarketProvider";
import { AddressEditor } from "@/components/account/Addresses";

export const metadata: Metadata = {
  title: "Edit address — FITS",
  description: "Change a delivery address.",
};

export default function Page({ searchParams }: { searchParams: { id?: string } }) {
  return (
    <MarketProvider>
      <MarketplaceHeader showCategories={false} />
      <div className="min-h-screen bg-cream">
        <AddressEditor id={searchParams.id} />
      </div>
    </MarketProvider>
  );
}
