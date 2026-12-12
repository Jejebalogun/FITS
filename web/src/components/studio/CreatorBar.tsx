"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useMarket } from "@/components/marketplace/MarketProvider";
import { useStudio } from "@/components/studio/useStudio";

/**
 * Above the marketplace for a signed-in creator. On their own storefront it
 * says these are buyers' eyes; anywhere else, that they're shopping as
 * themselves, with the way back to the studio either way.
 */
export default function CreatorBar() {
  const pathname = usePathname();
  const { studio, name, stage, dashboard } = useStudio();
  const { market, setMarket } = useMarket();
  if (!studio) return null;

  if (pathname === studio.link.href) {
    const other = market.code === "GB" ? { code: "NG" as const, label: "Nigeria" } : { code: "GB" as const, label: "the UK" };
    return (
      <div className="bg-clay-soft text-forest-deep">
        <div className="mx-auto flex w-full max-w-[90rem] flex-wrap items-center justify-between gap-3 px-6 py-2.5">
          <p className="text-sm sm:text-base">
            <span aria-hidden>👁 </span>You&rsquo;re seeing your shop the way buyers see it · prices shown for{" "}
            <strong className="font-semibold">{market.country}</strong>{" "}
            <button type="button" onClick={() => setMarket(other.code)} className="font-medium underline underline-offset-2">
              See it from {other.label}
            </button>
          </p>
          <div className="flex gap-2">
            <Link href="/studio/settings" className="rounded-full bg-forest-deep px-4 py-2 text-sm font-semibold text-cream hover:bg-forest">
              Edit shop
            </Link>
            <Link href="/studio/dashboard" className="rounded-full border-2 border-forest-deep px-4 py-1.5 text-sm font-semibold hover:bg-forest-deep/10">
              <span aria-hidden>&larr;</span> Back to studio
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const waiting = stage === "open" ? dashboard?.orders.filter((order) => order.status === "accept").length ?? 0 : 0;
  return (
    <div className="border-b border-cream/10 bg-forest text-cream">
      <div className="mx-auto flex w-full max-w-[90rem] flex-wrap items-center justify-between gap-3 px-6 py-2">
        <p className="text-sm">
          You&rsquo;re shopping as <strong className="font-semibold">{name.split(" ")[0] || "yourself"}</strong> — same login, your own cart
          and saved pieces.
        </p>
        <div className="flex items-center gap-4">
          {waiting > 0 && (
            <span className="text-sm text-clay-soft">
              {waiting} {waiting === 1 ? "order" : "orders"} waiting in your studio
            </span>
          )}
          <Link href="/studio/dashboard" className="rounded-full bg-clay px-4 py-1.5 text-sm font-semibold text-cream hover:bg-clay-deep">
            Back to studio
          </Link>
        </div>
      </div>
    </div>
  );
}
