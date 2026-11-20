import type { Metadata } from "next";

import MarketplaceHeader from "@/components/marketplace/MarketplaceHeader";
import { MarketProvider } from "@/components/marketplace/MarketProvider";
import { AddressBook } from "@/components/account/Addresses";

export const metadata: Metadata = {
  title: "Delivery addresses — FITS",
  description: "Where your pieces go.",
};

export default function Page() {
  return (
    <MarketProvider>
      <MarketplaceHeader showCategories={false} />
      <div className="min-h-screen bg-cream">
        <AddressBook />
      </div>
    </MarketProvider>
  );
}
