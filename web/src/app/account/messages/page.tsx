import type { Metadata } from "next";

import MarketplaceHeader from "@/components/marketplace/MarketplaceHeader";
import { MarketProvider } from "@/components/marketplace/MarketProvider";
import { MessagesInbox } from "@/components/orders/pages/Messages";

export const metadata: Metadata = {
  title: "Messages — FITS",
  description: "Your conversations with the creators making your pieces.",
};

export default function MessagesPage({ searchParams }: { searchParams: { thread?: string } }) {
  return (
    <MarketProvider>
      <MarketplaceHeader showCategories={false} />
      <div className="min-h-screen bg-cream">
        <MessagesInbox thread={searchParams.thread} />
      </div>
    </MarketProvider>
  );
}
