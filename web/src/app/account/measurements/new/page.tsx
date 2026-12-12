import type { Metadata } from "next";

import MarketplaceHeader from "@/components/marketplace/MarketplaceHeader";
import { MarketProvider } from "@/components/marketplace/MarketProvider";
import { AddSomeone } from "@/components/account/Measurements";

export const metadata: Metadata = {
  title: "Add someone — FITS",
  description: "Save measurements for someone you order for.",
};

export default function Page() {
  return (
    <MarketProvider>
      <MarketplaceHeader showCategories={false} />
      <div className="min-h-screen bg-cream">
        <AddSomeone />
      </div>
    </MarketProvider>
  );
}
