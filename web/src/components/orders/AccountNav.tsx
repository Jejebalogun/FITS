"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useSession } from "@/components/auth/SessionProvider";
import { useMarket } from "@/components/marketplace/MarketProvider";
import { useShopper } from "@/components/marketplace/ShopperProvider";
import { phaseOf } from "@/components/orders/status";
import { useOrders } from "@/components/orders/useOrders";

const ITEMS = [
  { href: "/account/orders", label: "My purchases", match: ["/account/orders", "/account/messages", "/orders"] },
  { href: "/account/wishlist", label: "Saved pieces" },
  { href: "/account/following", label: "Following" },
  { href: "/account/measurements", label: "My measurements" },
  { href: "/account/addresses", label: "Delivery addresses" },
  { href: "/account/payments", label: "Payments" },
  { href: "/account/settings", label: "Settings" },
];

export default function AccountNav() {
  const pathname = usePathname();
  const { user } = useSession();
  const { market } = useMarket();
  const { addresses } = useShopper();
  const { ready, orders, now, stageOf, updateOf } = useOrders();

  const home = addresses.find((address) => address.isDefault) ?? addresses[0];
  const name = home?.name ?? orders[0]?.name ?? user?.email ?? "Guest";
  const shipsTo = home
    ? `Ships to ${home.town.split(",").slice(-1)[0].trim()}, ${market.code === "GB" ? "UK" : market.country}`
    : `Ships to ${market.placeName}`;

  // Parcels waiting on the buyer: to confirm, to answer, to send back or check.
  const waiting = ready
    ? orders.reduce(
        (count, order) =>
          count +
          order.summary.parcels.filter((parcel) => {
            const stage = stageOf(order, parcel.creator.slug);
            if (stage.kind === "delivered" || stage.kind === "late") return true;
            if (stage.kind !== "problem") return false;
            const phase = phaseOf({ order, parcel, stage, update: updateOf(order, parcel.creator.slug), now });
            return phase?.kind === "offers" || phase?.kind === "agreed" || phase?.kind === "back";
          }).length,
        0,
      )
    : 0;

  return (
    <nav aria-label="Your account" className="lg:w-72 lg:shrink-0">
      <p className="flex items-center gap-3">
        <span
          aria-hidden
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-moss text-xl font-semibold text-forest-deep"
        >
          {name.charAt(0).toUpperCase()}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-lg font-semibold text-forest">{name}</span>
          <span className="block text-sm text-forest/55">{shipsTo}</span>
        </span>
      </p>
      <p className="mt-8 hidden font-mono text-xs font-bold uppercase tracking-[0.22em] text-forest/55 lg:block">
        My account
      </p>
      <ul className="mt-3 flex gap-1 overflow-x-auto lg:flex-col">
        {ITEMS.map((item) => {
          const active = (item.match ?? [item.href]).some((prefix) => pathname?.startsWith(prefix));
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center justify-between gap-3 whitespace-nowrap rounded-xl px-4 py-3 text-lg transition-colors ${
                  active ? "bg-sand/80 font-semibold text-forest" : "text-forest/85 hover:bg-sand/50"
                }`}
              >
                {item.label}
                {item.href === "/account/orders" && waiting > 0 && (
                  <span className="font-mono text-sm font-bold text-clay-deep">
                    {waiting}
                    <span className="sr-only"> waiting on you</span>
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="mt-6 hidden border-t border-forest/10 pt-6 lg:block">
        <Link href="/creators" className="font-medium text-clay hover:text-clay-deep">
          Become a creator →
        </Link>
      </div>
    </nav>
  );
}
