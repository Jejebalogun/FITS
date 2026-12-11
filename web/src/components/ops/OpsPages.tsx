"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { NoticeFilters, NoticeList } from "@/components/ops/OpsNotifications";
import { ResultRow } from "@/components/ops/OpsSearch";
import OpsShell from "@/components/ops/OpsShell";
import { useOps } from "@/components/ops/useOps";
import { opsNotices, SEARCH_GROUPS, searchOps } from "@/data/ops";

/** /admin/search?q= — every result, grouped. */
export function OpsSearchPage() {
  const params = useSearchParams();
  const router = useRouter();
  const query = params.get("q") ?? "";
  const [typed, setTyped] = useState(query);
  const { results, suggestion } = searchOps(query);
  return (
    <OpsShell>
      <div className="mx-auto max-w-3xl">
        <h1 className="font-display text-3xl text-forest-deep">Search</h1>
        <form
          className="mt-4"
          onSubmit={(event) => {
            event.preventDefault();
            router.replace(`/admin/search?q=${encodeURIComponent(typed.trim())}`);
          }}
        >
          <input value={typed} onChange={(event) => setTyped(event.target.value)} aria-label="Search orders, creators, buyers, cases" placeholder="Search orders, creators, buyers, cases" className="w-full rounded-xl border-2 border-forest/15 bg-white px-4 py-3 text-forest-deep outline-none focus:border-forest-deep" />
        </form>
        {query && (
          <p className="mt-3 text-sm text-forest/65" role="status">
            {results.length} {results.length === 1 ? "result" : "results"} for &ldquo;{query}&rdquo;
          </p>
        )}
        {SEARCH_GROUPS.map((group) => {
          const items = results.filter((item) => group.kinds.includes(item.kind));
          if (!items.length) return null;
          return (
            <section key={group.label} className="mt-5 rounded-2xl border border-forest/10 bg-white p-2">
              <h2 className="px-2.5 pb-1 pt-2 font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest/50">
                {group.label} · {items.length}
              </h2>
              {items.map((item) => (
                <ResultRow key={item.id} item={item} />
              ))}
            </section>
          );
        })}
        {query && !results.length && (
          <div className="mt-6 rounded-2xl border border-forest/10 bg-white px-6 py-10 text-center">
            <p className="text-lg font-semibold text-forest-deep">Nothing for &ldquo;{query}&rdquo;</p>
            <p className="mt-1 text-sm text-forest/65">Searched creators, buyers, orders, cases and listings.</p>
            {suggestion && (
              <Link href={`/admin/search?q=${encodeURIComponent(suggestion)}`} onClick={() => setTyped(suggestion)} className="mt-4 inline-block rounded-xl bg-sand/70 px-4 py-2 text-sm text-forest-deep hover:bg-sand">
                Did you mean <span className="font-semibold text-clay">{suggestion}</span>?
              </Link>
            )}
          </div>
        )}
      </div>
    </OpsShell>
  );
}

/** /admin/notifications */
export function OpsNotificationsPage() {
  const params = useSearchParams();
  const ops = useOps();
  const [filter, setFilter] = useState<"all" | "me" | "alerts" | "mentions">(params.get("show") === "all" ? "all" : "me");
  return (
    <OpsShell>
      <div className="mx-auto max-w-3xl">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h1 className="font-display text-3xl text-forest-deep">Notifications</h1>
          <button type="button" onClick={() => ops.markRead(opsNotices(ops.session?.email).map((notice) => notice.id))} className="text-sm font-semibold text-clay hover:text-clay-deep">
            Mark all read
          </button>
        </div>
        <div className="mt-4">
          <NoticeFilters filter={filter} setFilter={setFilter} />
        </div>
        <div className="mt-4 overflow-hidden rounded-2xl border border-forest/10 bg-white">
          <NoticeList filter={filter} />
        </div>
      </div>
    </OpsShell>
  );
}

const TITLES: Record<string, string> = {
  verification: "Verification",
  moderation: "Moderation",
  disputes: "Disputes",
  delivery: "Delivery windows",
  analytics: "Analytics",
  audit: "Audit log",
  promotions: "Promotions",
  logistics: "Logistics",
  fees: "Fees and commission",
  team: "Team and access",
  creators: "Creator",
  orders: "Order",
  buyers: "Buyer",
  account: "Your account",
  notifications: "Notification settings",
};

/** Ops screens whose designs are still to be built. */
export function OpsComingPage({ path }: { path: string[] }) {
  const title = TITLES[path[0]] ?? "This page";
  return (
    <OpsShell>
      <div className="mx-auto max-w-2xl rounded-2xl border border-forest/10 bg-white p-8">
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-clay">Not built yet</p>
        <h1 className="mt-2 font-display text-3xl text-forest-deep">{title}</h1>
        <p className="mt-2 text-forest/70">This part of FITS operations hasn&rsquo;t been built yet. The dashboard, search and notifications work now.</p>
        <Link href="/admin/dashboard" className="mt-5 inline-block rounded-xl bg-forest-deep px-5 py-3 font-semibold text-cream hover:bg-forest">
          Back to the dashboard
        </Link>
      </div>
    </OpsShell>
  );
}
