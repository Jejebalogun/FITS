import MarketplaceHeader from "@/components/marketplace/MarketplaceHeader";
import { MarketProvider } from "@/components/marketplace/MarketProvider";

/** Every order page sits under the shop's header, without the category row. */
export default function OrdersLayout({ children }: { children: React.ReactNode }) {
  return (
    <MarketProvider>
      <MarketplaceHeader showCategories={false} />
      <div className="min-h-screen bg-cream">{children}</div>
    </MarketProvider>
  );
}
