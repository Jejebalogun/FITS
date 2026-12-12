"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import OpsShell, { opsToast } from "@/components/ops/OpsShell";
import { useOps } from "@/components/ops/useOps";
import { useModerate } from "@/components/ops/moderate/useModerate";
import { AllClear, Badge, btn, Callout, FilterTabs, Kbd, minutesLabel, monoLabel, naira, opsCard, SkeletonRows, useKeys, useLoading } from "@/components/ops/ui";
import { BULK_POSTS, creatorFor, ITEMS, slaFor, SPOT_CHECKS, type ModItem } from "@/data/moderation";

type Filter = "all" | "products" | "posts" | "changes" | "reports" | "spot";
type Sort = "reports" | "oldest" | "newest";

const wentLive = (minutesAgo: number) => {
  const date = new Date(Date.now() - minutesAgo * 60_000);
  const time = date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return new Date().toDateString() === date.toDateString() ? `Today ${time}` : `Yesterday ${time}`;
};

/** /admin/moderation — `?show=`, `?demo=loading|empty`. */
export default function ModQueue() {
  const router = useRouter();
  const params = useSearchParams();
  const demo = params.get("demo");
  const loading = useLoading(demo);
  const mod = useModerate();
  const ops = useOps();
  const show = params.get("show") as Filter | null;
  const filter: Filter = show && ["products", "posts", "changes", "reports", "spot"].includes(show) ? show : "all";
  const [sort, setSort] = useState<Sort>("reports");
  const [cursor, setCursor] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const empty = demo === "empty";

  const posts = [...ITEMS, ...BULK_POSTS].filter((item) => item.kind === "post" && !mod.decided(item.id));
  const base = filter === "posts" ? posts : mod.ordered.filter((item) => (filter === "products" ? item.kind === "product" : filter === "changes" ? item.kind === "change" : filter === "reports" ? item.kind.includes("report") : true));
  if (filter === "reports" && mod.liveReport) base.push(mod.liveReport);
  const sorted = sort === "reports" ? base : [...base].sort((a, b) => (sort === "oldest" ? b.waiting - a.waiting : a.waiting - b.waiting));
  const rows = empty ? [] : sorted;
  const counts = empty ? { all: 0, products: 0, posts: 0, changes: 0, reports: 0, spot: 0 } : mod.counts;

  useKeys((key) => {
    if (key === "n") startNext();
    else if (key === "j") setCursor((at) => Math.min(at + 1, rows.length - 1));
    else if (key === "k") setCursor((at) => Math.max(at - 1, 0));
    else if (key === "Enter" && rows[cursor] && filter !== "spot") router.push(`/admin/moderation/${rows[cursor].id}`);
  });

  function startNext() {
    const next = mod.next();
    if (next) router.push(`/admin/moderation/${next.id}`);
    else opsToast("Nothing left — the queue is clear");
  }

  function publishPicked() {
    picked.forEach((id) => mod.decide(id, { kind: "published", at: Date.now(), by: ops.account?.email ?? "" }));
    opsToast(`Published ${picked.length} ${picked.length === 1 ? "post" : "posts"} — live in the feed`);
    setPicked([]);
  }

  const oldest = mod.ordered.reduce((max, item) => Math.max(max, item.waiting), 0);
  const line = loading
    ? "Loading the queue…"
    : empty
      ? "Nothing waiting"
      : filter === "spot"
        ? `${counts.spot} spot checks · already live · sampled from trusted creators`
        : filter === "posts"
          ? `${counts.posts} posts waiting`
          : filter === "all"
            ? `${counts.all} waiting · ${counts.products} products, ${counts.posts} posts, ${counts.changes} changes, ${counts.reports} buyer reports · oldest ${minutesLabel(oldest)}`
            : `${counts[filter]} waiting`;

  return (
    <OpsShell moderation={empty ? 0 : undefined}>
      <div className="mx-auto max-w-[73rem]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl text-forest-deep">Moderation</h1>
            <p className="mt-1 text-forest/70" role="status">
              {line}
            </p>
          </div>
          <button type="button" onClick={startNext} className={btn.clay}>
            Start next <Kbd light>N</Kbd>
          </button>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <FilterTabs
            base="/admin/moderation"
            active={filter}
            tabs={[
              { id: "all", label: "All", count: counts.all },
              { id: "products", label: "Products", count: counts.products },
              { id: "posts", label: "Posts", count: counts.posts },
              { id: "changes", label: "Changes to live", count: counts.changes },
              { id: "reports", label: "Buyer reports", count: counts.reports },
              { id: "spot", label: "Spot checks", count: counts.spot },
            ]}
          />
          <label className="relative">
            <span className="sr-only">Sort</span>
            <select value={sort} onChange={(event) => setSort(event.target.value as Sort)} className="appearance-none rounded-xl border border-forest/15 bg-white py-2 pl-3 pr-9 text-sm font-semibold text-forest-deep">
              <option value="reports">Reports first, then oldest</option>
              <option value="oldest">Oldest first</option>
              <option value="newest">Newest first</option>
            </select>
            <span aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-forest/60">
              ▾
            </span>
          </label>
        </div>

        {empty ? (
          <AllClear
            title="Everything has been reviewed"
            line="You published 41 and sent back 6 today. Creators post most between 6pm and 10pm."
            actions={[
              { label: "Run 10 spot checks", href: "/admin/moderation?show=spot", dark: true },
              { label: "Back to dashboard", href: "/admin/dashboard" },
            ]}
          />
        ) : filter === "spot" ? (
          <SpotChecks loading={loading} />
        ) : (
          <div className={`${opsCard} relative mt-4 overflow-x-auto`}>
            <table className="w-full min-w-[54rem] text-left text-[15px]">
              <thead className="bg-sand/50">
                <tr>
                  <th className="w-12 py-3 pl-4">
                    <span className="sr-only">Select</span>
                  </th>
                  <th className="w-16">
                    <span className="sr-only">Photo</span>
                  </th>
                  {["Item", "Price", "Category", "Waiting", "SLA 6h"].map((head) => (
                    <th key={head} scope="col" className={`${monoLabel} py-3 pr-4`}>
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <SkeletonRows columns={7} />
                ) : (
                  rows.map((row, index) => <QueueRow key={row.id} row={row} active={index === cursor} onHover={() => setCursor(index)} bulk={filter === "posts"} picked={picked.includes(row.id)} onPick={() => setPicked((now) => (now.includes(row.id) ? now.filter((id) => id !== row.id) : [...now, row.id]))} />)
                )}
                {!loading && !rows.length && (
                  <tr className="border-t border-forest/10">
                    <td colSpan={7} className="px-4 py-10 text-center text-forest/70">
                      Nothing here right now.{" "}
                      <Link href="/admin/moderation" className="font-semibold text-forest-deep underline">
                        Show all
                      </Link>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {!empty && !loading && filter === "posts" && (
          <div className="mt-4">
            <Callout>Bulk publish only appears for posts from creators with 20+ published items and no removals. Products are always reviewed one at a time.</Callout>
          </div>
        )}
        {!empty && !loading && filter === "spot" && (
          <div className="mt-4">
            <Callout>
              <strong className="font-semibold text-forest-deep">Trusted</strong> = 20+ published, no removals in 90 days, rating 4.5+. One removal and they go back to full review.
            </Callout>
          </div>
        )}
        {!empty && !loading && filter !== "spot" && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-forest/65">
            <p className="flex flex-wrap items-center gap-4">
              <span className="flex items-center gap-1.5">
                <Kbd>N</Kbd> next
              </span>
              <span className="flex items-center gap-1.5">
                <Kbd>J</Kbd>
                <Kbd>K</Kbd> move
              </span>
              <span className="flex items-center gap-1.5">
                <Kbd>↵</Kbd> open
              </span>
              <span className="flex items-center gap-1.5">
                <Kbd>P</Kbd> publish · <Kbd>B</Kbd> send back · <Kbd>X</Kbd> remove, once open
              </span>
            </p>
            {rows.length < counts[filter] && <p>Showing the {rows.length} at the front of {counts[filter]}</p>}
          </div>
        )}
      </div>

      {picked.length > 0 && (
        <div className="fixed inset-x-4 bottom-6 z-30 mx-auto flex max-w-[73rem] flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#13251F] px-5 py-4 text-cream shadow-xl lg:left-[15.5rem]">
          <p className="font-semibold">
            {picked.length} {picked.length === 1 ? "post" : "posts"} selected · all from verified creators with no past issues
          </p>
          <div className="flex items-center gap-2">
            <button type="button" onClick={publishPicked} className={btn.clay}>
              Publish {picked.length}
            </button>
            <button type="button" onClick={() => router.push(`/admin/moderation/${picked[0]}`)} className="rounded-xl border border-cream/40 px-4 py-2.5 font-semibold hover:border-cream">
              Open one by one
            </button>
            <button type="button" onClick={() => setPicked([])} className="px-3 py-2.5 text-cream/80 hover:text-cream">
              Clear
            </button>
          </div>
        </div>
      )}
    </OpsShell>
  );
}

function QueueRow({ row, active, onHover, bulk, picked, onPick }: { row: ModItem; active: boolean; onHover: () => void; bulk: boolean; picked: boolean; onPick: () => void }) {
  const router = useRouter();
  const creator = creatorFor(row.creator);
  const sla = slaFor(row.waiting, row.sla);
  const canBulk = bulk && row.bulk;
  const marked = bulk ? picked : active;
  return (
    <tr onClick={() => router.push(`/admin/moderation/${row.id}`)} onMouseEnter={onHover} className={`cursor-pointer border-t border-forest/10 text-forest-deep ${marked ? "bg-sage/40" : "hover:bg-forest/[0.02]"}`}>
      <td className="py-3 pl-4" onClick={(event) => canBulk && event.stopPropagation()}>
        {canBulk ? (
          <label className="flex">
            <span className="sr-only">Select {row.name}</span>
            <input type="checkbox" checked={picked} onChange={onPick} className="peer sr-only" />
            <span aria-hidden className={`flex h-5 w-5 items-center justify-center rounded border text-xs peer-focus-visible:ring-2 peer-focus-visible:ring-forest ${picked ? "border-forest-deep bg-forest-deep text-cream" : "border-forest/25 bg-white"}`}>
              {picked && "✓"}
            </span>
          </label>
        ) : (
          <span aria-hidden className={`flex h-5 w-5 items-center justify-center rounded border text-xs border-forest/25 bg-white ${bulk ? "opacity-40" : ""}`} title={bulk ? "Not offered for bulk publishing" : undefined} />
        )}
      </td>
      <td className="py-3">
        <span className="relative block h-[3.25rem] w-[3.25rem] overflow-hidden rounded-lg bg-sand">
          <Image src={row.thumb} alt="" fill sizes="52px" className="object-cover" />
        </span>
      </td>
      <td className="py-3 pr-4">
        <span className="flex flex-wrap gap-1.5">
          {row.tags?.map((tag) => (
            <Badge key={tag.text} tone={tag.tone}>
              {tag.text}
            </Badge>
          ))}
        </span>
        <Link href={`/admin/moderation/${row.id}`} onClick={(event) => event.stopPropagation()} className="mt-1 block font-semibold hover:underline">
          {row.title}
        </Link>
        <span className="block text-sm text-forest/60">{creator.shop}</span>
      </td>
      <td className="py-3 pr-4 font-semibold">{row.price ? naira(row.price) : "—"}</td>
      <td className="py-3 pr-4">{row.category}</td>
      <td className="py-3 pr-4">{minutesLabel(row.waiting)}</td>
      <td className={`py-3 pr-4 font-semibold ${sla.over || row.kind.includes("report") ? "text-clay" : ""}`}>{sla.text}</td>
    </tr>
  );
}

function SpotChecks({ loading }: { loading: boolean }) {
  const mod = useModerate();
  const ops = useOps();
  return (
    <div className={`${opsCard} relative mt-4 overflow-x-auto`}>
      <table className="w-full min-w-[44rem] text-left text-[15px]">
        <thead className="bg-sand/50">
          <tr>
            <th className={`${monoLabel} px-4 py-3`}>Live item</th>
            <th className={`${monoLabel} py-3 pr-4`}>Went live</th>
            <th>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <SkeletonRows columns={3} rows={4} />
          ) : (
            SPOT_CHECKS.map((spot) => {
              const done = mod.decided(spot.id);
              const creator = creatorFor(spot.creator);
              return (
                <tr key={spot.id} className="border-t border-forest/10 text-forest-deep">
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-3">
                      <span className="relative block h-[3.25rem] w-[3.25rem] overflow-hidden rounded-lg bg-sand">
                        <Image src={spot.image} alt="" fill sizes="52px" className="object-cover" />
                      </span>
                      <span>
                        <span className="block font-semibold">{spot.title}</span>
                        <span className="block text-sm text-forest/60">{creator.shop} · trusted</span>
                      </span>
                    </span>
                  </td>
                  <td className="py-3 pr-4">{wentLive(spot.live)}</td>
                  <td className="py-3 pr-4">
                    {done ? (
                      <span className="flex justify-end font-semibold text-forest/70">{done.kind === "fine" ? "✓ Looks fine" : "Taken down"}</span>
                    ) : (
                      <span className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            mod.decide(spot.id, { kind: "fine", at: Date.now(), by: ops.account?.email ?? "" });
                            opsToast(`Marked fine — “${spot.title}” stays live`);
                          }}
                          className={`${btn.dark} py-2`}
                        >
                          Looks fine
                        </button>
                        <Link href={`/admin/moderation/spot/${spot.id}`} className={`${btn.ghost} py-2`}>
                          Open
                        </Link>
                      </span>
                    )}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
