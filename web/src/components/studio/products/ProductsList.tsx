"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { Switch, Toast } from "@/components/orders/ui";
import StudioShell from "@/components/studio/StudioShell";
import { keep, naira, useProducts, type Piece } from "@/components/studio/products/useProducts";
import type { ProductStatus, StudioProduct } from "@/data/studio-products";

type Tab = ProductStatus | "deleted";
const TABS: { id: ProductStatus; label: string }[] = [
  { id: "live", label: "Live" },
  { id: "review", label: "In review" },
  { id: "sentback", label: "Sent back" },
  { id: "draft", label: "Drafts" },
  { id: "paused", label: "Paused" },
  { id: "soldout", label: "Sold out" },
];
const TAB_NAME: Record<Tab, string> = { live: "live", review: "review", sentback: "sent back", draft: "drafts", paused: "paused", soldout: "sold out", deleted: "deleted" };

const SORTS = [
  { id: "orders", label: "Most orders", by: (a: Piece, b: Piece) => b.orders - a.orders },
  { id: "views", label: "Most views", by: (a: Piece, b: Piece) => b.views - a.views },
  { id: "saves", label: "Most saves", by: (a: Piece, b: Piece) => b.saves - a.saves },
  { id: "high", label: "Price, high to low", by: (a: Piece, b: Piece) => b.price - a.price },
  { id: "low", label: "Price, low to high", by: (a: Piece, b: Piece) => a.price - b.price },
] as const;

export function Thumb({ src, faded = false, size = "h-12 w-12" }: { src?: string; faded?: boolean; size?: string }) {
  return src ? (
    <span className={`relative block shrink-0 overflow-hidden rounded-lg ${size} ${faded ? "opacity-60 grayscale-[40%]" : ""}`}>
      <Image src={src} alt="" fill sizes="64px" className="object-cover" />
    </span>
  ) : (
    <span aria-hidden className={`block shrink-0 rounded-lg border-2 border-dashed border-forest/20 bg-white ${size}`} />
  );
}

export function stockLine(piece: Piece) {
  if (piece.status === "draft" || (!piece.price && piece.mode === "order" && !piece.days)) return { text: "Not finished", low: false };
  if (piece.mode === "order") return { text: `Made to order · ${piece.days ?? "?"} days`, low: false };
  if (piece.stock === 0) return { text: piece.makeWhenOut ? "Made to order · 5 days" : "Sold out", low: true };
  return { text: `Ready to ship · ${piece.stock} left`, low: piece.stock <= 3 };
}

/** A copy of a piece as a new draft: same details, no photos. */
export function copyOf(piece: StudioProduct): StudioProduct {
  return {
    ...piece,
    id: `copy-${Date.now().toString(36)}`,
    name: `Copy of ${piece.name}`,
    photos: [],
    status: "draft",
    views: 0,
    saves: 0,
    savesThisWeek: 0,
    orders: 0,
    sold: 0,
    reviews: 0,
    rating: undefined,
    latestReview: undefined,
    viewsChange: undefined,
    trend: undefined,
    since: undefined,
    change: undefined,
    paused: undefined,
    soldOut: undefined,
    review: undefined,
    sentBack: undefined,
    draft: { progress: 80, line: "Copied · add photos to finish" },
  };
}

export function blankPiece(): StudioProduct {
  return {
    id: `new-${Date.now().toString(36)}`,
    name: "",
    photos: [],
    price: 0,
    mode: "order",
    status: "draft",
    description: "",
    colours: [],
    lengths: [],
    custom: false,
    shipsTo: ["Nigeria"],
    views: 0,
    saves: 0,
    orders: 0,
    sold: 0,
    reviews: 0,
    draft: { progress: 0, line: "Just started" },
  };
}

/** A live piece with a change waiting also shows under In review. */
const inTab = (piece: Piece, tab: ProductStatus) => piece.status === tab || (tab === "review" && Boolean(piece.change) && piece.status !== "draft");

const today = () => new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/** /studio/products */
export default function ProductsList() {
  const router = useRouter();
  const params = useSearchParams();
  const data = useProducts();
  const { ready, user, products, deleted } = data;
  const asked = params.get("tab") as Tab | null;
  const tab: Tab = asked === "deleted" || TABS.some((item) => item.id === asked) ? (asked as Tab) : "live";
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<(typeof SORTS)[number]["id"]>("orders");
  const [sortOpen, setSortOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [bulk, setBulk] = useState<"days" | "price" | null>(null);
  const [bulkValue, setBulkValue] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);

  useEffect(() => {
    if (ready && !user) router.replace("/studio/login?next=/studio/products");
  }, [ready, user, router]);

  useEffect(() => {
    const timer = window.setTimeout(() => setLoaded(true), 600);
    return () => window.clearTimeout(timer);
  }, []);

  // Messages handed over from the page that brought us here, and "+ Add a piece" links.
  useEffect(() => {
    const said = params.get("said");
    if (said) setToast({ text: said, undo: params.get("undo") ? () => data.restore(params.get("undo")!) : undefined });
    if (params.get("new") === "1" && ready && user) {
      const piece = blankPiece();
      data.create(piece);
      router.replace(`/studio/products/${piece.id}/edit?tab=photos`);
    }
    // Only when the address changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, ready, user]);

  useEffect(() => setSelected([]), [tab]);

  const loading = !ready || !loaded || params.get("demo") === "loading";
  const counts = Object.fromEntries(TABS.map((item) => [item.id, products.filter((piece) => inTab(piece, item.id)).length])) as Record<ProductStatus, number>;
  const live = products.filter((piece) => piece.status === "live");
  const views = live.reduce((sum, piece) => sum + piece.views, 0);
  const sorter = SORTS.find((item) => item.id === sort)!;
  const q = query.trim().toLowerCase();
  const found = q ? products.filter((piece) => piece.name.toLowerCase().includes(q)).sort(sorter.by) : [];
  const listed = (tab === "deleted" ? deleted : products.filter((piece) => inTab(piece, tab))).sort(sorter.by);
  const low = live.find((piece) => piece.mode === "stock" && piece.stock > 0 && piece.stock <= 3);
  if (low && tab === "live") listed.sort((a, b) => (a.id === low.id ? -1 : b.id === low.id ? 1 : 0));
  const chosen = products.filter((piece) => selected.includes(piece.id));

  function duplicate(piece: Piece) {
    const copy = copyOf(piece);
    data.create(copy);
    router.push(`/studio/products/${copy.id}/edit?tab=photos&copied=1`);
  }

  function applyBulk() {
    const value = Number(bulkValue);
    if (!value) return;
    chosen.forEach((piece) => {
      if (bulk === "days" && piece.mode === "order") data.edit(piece.id, { days: value });
      if (bulk === "price") {
        const factor = 1 + value / 100;
        data.edit(piece.id, {
          price: Math.round((piece.price * factor) / 100) * 100,
          colours: piece.colours.map((colour) => ({ ...colour, price: Math.round((colour.price * factor) / 100) * 100 })),
        });
      }
    });
    setToast({
      text: bulk === "days" ? `Making time set to ${value} days on ${chosen.filter((piece) => piece.mode === "order").length} pieces` : `Prices ${value > 0 ? "up" : "down"} ${Math.abs(value)}% on ${chosen.length} pieces`,
    });
    setBulk(null);
    setBulkValue("");
    setSelected([]);
  }

  function bulkPause() {
    chosen.forEach((piece) => data.edit(piece.id, { status: "paused", paused: { reason: "Paused by you", on: today() } }));
    setToast({ text: `${chosen.length} ${chosen.length === 1 ? "piece" : "pieces"} paused`, undo: () => chosen.forEach((piece) => data.edit(piece.id, { status: piece.status, paused: undefined })) });
    setSelected([]);
  }

  function bulkDelete() {
    const blocked = chosen.filter((piece) => piece.openOrders.length);
    const going = chosen.filter((piece) => !piece.openOrders.length);
    going.forEach((piece) => data.remove(piece.id));
    setToast({
      text: `${going.length} deleted${blocked.length ? ` · ${blocked.map((piece) => piece.name).join(", ")} kept — ${blocked.length === 1 ? "it has" : "they have"} an open order` : ""}`,
      undo: going.length ? () => going.forEach((piece) => data.restore(piece.id)) : undefined,
    });
    setSelected([]);
  }

  return (
    <StudioShell>
      <div className="mx-auto max-w-[80rem] pb-24">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl text-forest-deep sm:text-4xl">Products</h1>
            <p className="mt-1 text-forest/70" aria-live="polite">
              {loading
                ? "Loading your pieces…"
                : q
                  ? found.length
                    ? `${found.length} ${found.length === 1 ? "piece matches" : "pieces match"} “${query.trim()}” across all tabs`
                    : "No pieces match"
                  : `${live.length} live ${live.length === 1 ? "piece" : "pieces"} · ${views.toLocaleString("en-NG")} views this month`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <label className={`flex items-center gap-2.5 rounded-full border-2 bg-white px-4 py-2 ${q ? "border-forest-deep" : "border-forest/10"}`}>
              <span aria-hidden className="h-3.5 w-3.5 shrink-0 rounded-full border-2 border-forest/50" />
              <span className="sr-only">Search your pieces</span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search your pieces"
                className="w-40 bg-transparent text-sm text-forest-deep outline-none placeholder:text-forest/45 sm:w-48"
              />
              {q && (
                <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className="text-forest/50 hover:text-forest">
                  ×
                </button>
              )}
            </label>
            <div className="relative">
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={sortOpen}
                onClick={() => setSortOpen((open) => !open)}
                className="flex items-center gap-3 rounded-xl border border-forest/15 bg-white px-4 py-2 text-sm font-medium text-forest-deep"
              >
                {sorter.label} <span aria-hidden className="text-[10px] text-forest/50">▼</span>
              </button>
              {sortOpen && (
                <ul role="listbox" aria-label="Sort" className="absolute right-0 top-11 z-20 w-52 overflow-hidden rounded-2xl border border-forest/10 bg-white py-1.5 shadow-xl">
                  {SORTS.map((option) => (
                    <li key={option.id}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={option.id === sort}
                        onClick={() => {
                          setSort(option.id);
                          setSortOpen(false);
                        }}
                        className="flex w-full justify-between px-4 py-2 text-left text-sm hover:bg-forest/[0.04]"
                      >
                        {option.label}
                        {option.id === sort && <span className="text-clay">✓</span>}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <Link href="/studio/products?new=1" className="rounded-full bg-clay px-4 py-2 text-sm font-semibold text-cream hover:bg-clay-deep">
              + Add a piece
            </Link>
          </div>
        </div>

        {q ? (
          found.length ? (
            <Table pieces={found} selected={selected} setSelected={setSelected} showStatus onDuplicate={duplicate} onToast={(text) => setToast({ text })} />
          ) : (
            <div className="mt-6 flex flex-col gap-6 rounded-2xl border border-forest/10 bg-white p-6 sm:flex-row sm:items-center sm:p-8">
              <span aria-hidden className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-sand/70">
                <span className="h-12 w-12 rounded-full border-4 border-forest/30" />
              </span>
              <div>
                <h2 className="font-display text-2xl text-forest-deep">No piece called &ldquo;{query.trim()}&rdquo;</h2>
                <p className="mt-2 text-forest/70">We looked in live, review, drafts, paused and sold out. Deleted pieces are kept for 30 days in Deleted.</p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button type="button" onClick={() => setQuery("")} className="rounded-full border border-forest/20 bg-white px-5 py-2.5 font-semibold text-forest-deep hover:border-forest/50">
                    Clear search
                  </button>
                  <Link href="/studio/products?tab=deleted" onClick={() => setQuery("")} className="rounded-full border border-forest/20 bg-white px-5 py-2.5 font-semibold text-forest-deep hover:border-forest/50">
                    See deleted pieces
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      const piece = { ...blankPiece(), name: query.trim().replace(/^\w/, (letter) => letter.toUpperCase()) };
                      data.create(piece);
                      router.push(`/studio/products/${piece.id}/edit?tab=photos`);
                    }}
                    className="rounded-full bg-clay px-5 py-2.5 font-semibold text-cream hover:bg-clay-deep"
                  >
                    Add it as a new piece
                  </button>
                </div>
              </div>
            </div>
          )
        ) : (
          <>
            {!loading && low && tab === "live" && (
              <p className="mt-5 rounded-2xl border border-clay/40 bg-clay-wash/60 px-5 py-3 text-sm text-forest/80">
                <Link href={`/studio/products/${low.id}/stock`} className="font-semibold text-clay-deep hover:underline">
                  {low.name} — only {low.stock} left.
                </Link>{" "}
                {low.soldLastWeek ? `${low.soldLastWeek} sold in the last week, so they may be gone in a few days. ` : ""}Add stock, or switch to made to order when they run out.
              </p>
            )}
            <div role="tablist" aria-label="Products" className="mt-5 flex gap-6 overflow-x-auto border-b border-forest/15">
              {TABS.map((item) => {
                const active = item.id === tab;
                return (
                  <Link
                    key={item.id}
                    role="tab"
                    aria-selected={active}
                    href={item.id === "live" ? "/studio/products" : `/studio/products?tab=${item.id}`}
                    scroll={false}
                    className={`-mb-px flex shrink-0 items-center gap-2 border-b-[3px] pb-3 font-semibold ${active ? "border-clay text-forest-deep" : "border-transparent text-forest/55 hover:text-forest"}`}
                  >
                    {item.label}
                    <span className={`rounded-full px-2 py-0.5 text-xs ${item.id === "sentback" && counts.sentback > 0 && !loading ? "bg-clay text-cream" : "bg-forest/10 text-forest/70"}`}>
                      {loading ? "–" : counts[item.id]}
                    </span>
                  </Link>
                );
              })}
              {tab === "deleted" && (
                <span role="tab" aria-selected className="-mb-px shrink-0 border-b-[3px] border-clay pb-3 font-semibold text-forest-deep">
                  Deleted <span className="rounded-full bg-forest/10 px-2 py-0.5 text-xs text-forest/70">{deleted.length}</span>
                </span>
              )}
            </div>

            {loading ? (
              <Skeleton />
            ) : tab === "live" ? (
              listed.length ? (
                <Table pieces={listed} selected={selected} setSelected={setSelected} highlight={low?.id} onDuplicate={duplicate} onToast={(text) => setToast({ text })} />
              ) : (
                <Empty title="Nothing live yet">Pieces go live once they pass review. <Link href="/studio/products?new=1" className="font-semibold text-clay">Add a piece</Link></Empty>
              )
            ) : listed.length === 0 ? (
              <Empty title={tab === "soldout" ? "Nothing sold out" : tab === "deleted" ? "Nothing deleted" : `Nothing ${TAB_NAME[tab]}`}>
                {tab === "soldout" || tab === "deleted" ? (
                  <>
                    Pieces you delete are kept in{" "}
                    <Link href="/studio/products?tab=deleted" className="font-semibold text-clay">
                      Deleted
                    </Link>{" "}
                    for 30 days.
                  </>
                ) : tab === "draft" ? (
                  "Pieces you start but don't send for review wait here."
                ) : (
                  "Nothing here right now."
                )}
              </Empty>
            ) : (
              <ul className="mt-5 space-y-3">
                {listed.map((piece) => (
                  <Card key={piece.id} piece={piece} tab={tab} onToast={(text, undo) => setToast({ text, undo })} />
                ))}
              </ul>
            )}
            {!loading && tab === "sentback" && counts.sentback > 0 && (
              <p className="mt-3 rounded-2xl border border-clay/30 bg-clay-wash/50 px-5 py-3 text-sm text-forest/80">
                Nothing else needs changing — fix what&rsquo;s asked and it goes back to the front of the review queue. Usually live within 6 hours.
              </p>
            )}
          </>
        )}
      </div>

      {selected.length > 0 && (
        <div className="fixed inset-x-3 bottom-4 z-30 mx-auto max-w-[72rem] rounded-2xl bg-forest-deep px-4 py-3 text-cream shadow-2xl lg:left-72">
          {bulk ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                applyBulk();
              }}
              className="flex flex-wrap items-center gap-3"
            >
              <label className="flex items-center gap-2 text-sm">
                {bulk === "days" ? "Days to make each one" : "Change price by %"}
                <input
                  autoFocus
                  inputMode="numeric"
                  value={bulkValue}
                  onChange={(event) => setBulkValue(event.target.value.replace(/[^\d-]/g, ""))}
                  placeholder={bulk === "days" ? "5" : "-10"}
                  className="w-20 rounded-lg bg-cream/10 px-3 py-1.5 text-cream outline-none ring-1 ring-cream/30 focus:ring-cream"
                />
              </label>
              <button type="submit" disabled={!Number(bulkValue)} className="rounded-full bg-clay px-4 py-1.5 text-sm font-semibold disabled:opacity-60">
                Apply to {selected.length}
              </button>
              <button type="button" onClick={() => setBulk(null)} className="text-sm text-cream/80">
                Back
              </button>
            </form>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="mr-auto font-semibold">
                {selected.length} {selected.length === 1 ? "piece" : "pieces"} selected
              </p>
              <BulkButton onClick={() => setBulk("days")}>Change making time</BulkButton>
              <BulkButton onClick={() => setBulk("price")}>Change price by %</BulkButton>
              <BulkButton onClick={bulkPause}>Pause</BulkButton>
              <button type="button" onClick={bulkDelete} className="rounded-full border border-clay-soft px-4 py-1.5 text-sm font-semibold text-clay-soft hover:bg-clay-soft/10">
                Delete
              </button>
              <button type="button" onClick={() => setSelected([])} className="px-2 text-sm text-cream/80">
                Clear
              </button>
            </div>
          )}
        </div>
      )}
      <Toast
        message={toast?.text ?? null}
        onDone={() => setToast(null)}
        action={toast?.undo ? { label: "Undo", onClick: () => { toast.undo?.(); setToast(null); } } : undefined}
      />
    </StudioShell>
  );
}

function BulkButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="rounded-full border border-cream/30 px-4 py-1.5 text-sm font-semibold hover:border-cream">
      {children}
    </button>
  );
}

function Empty({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-5 flex items-center gap-6 rounded-2xl border border-forest/10 bg-white p-6 sm:p-8">
      <span aria-hidden className="hidden h-20 w-20 shrink-0 rounded-full bg-sand/70 sm:block" />
      <div>
        <h2 className="font-display text-2xl text-forest-deep">{title}</h2>
        <p className="mt-1 text-forest/70">{children}</p>
      </div>
    </div>
  );
}

function Skeleton() {
  return (
    <div aria-hidden className="mt-5 overflow-hidden rounded-2xl border border-forest/10 bg-white">
      <div className="h-11 bg-sand/60" />
      {[0, 1, 2, 3, 4, 5].map((row) => (
        <div key={row} className="flex animate-pulse items-center gap-5 border-t border-forest/10 px-4 py-4">
          <span className="h-4 w-4 rounded bg-sand/80" />
          <span className="h-12 w-12 rounded-lg bg-sand/80" />
          <span className="h-3 w-40 rounded bg-sand/80" />
          <span className="ml-auto hidden h-3 w-20 rounded bg-sand/80 sm:block" />
          <span className="hidden h-3 w-28 rounded bg-sand/80 md:block" />
          <span className="hidden h-6 w-11 rounded-full bg-sand/80 md:block" />
        </div>
      ))}
    </div>
  );
}

const STATUS_LABEL: Record<ProductStatus, string> = { live: "Live", review: "In review", sentback: "Sent back", draft: "Draft", paused: "Paused", soldout: "Sold out" };

function Table({
  pieces,
  selected,
  setSelected,
  highlight,
  showStatus = false,
  onDuplicate,
  onToast,
}: {
  pieces: Piece[];
  selected: string[];
  setSelected: (ids: string[]) => void;
  highlight?: string;
  showStatus?: boolean;
  onDuplicate: (piece: Piece) => void;
  onToast: (text: string) => void;
}) {
  const router = useRouter();
  const { edit } = useProducts();
  const all = pieces.length > 0 && pieces.every((piece) => selected.includes(piece.id));
  const toggle = (id: string) => setSelected(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id]);

  return (
    <div className="relative mt-5 overflow-x-auto rounded-2xl border border-forest/10 bg-white">
      <table className="w-full min-w-[56rem] text-left">
        <thead className="bg-sand/60 font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest/55">
          <tr>
            <th className="w-12 px-4 py-3">
              <input
                type="checkbox"
                aria-label="Select all"
                checked={all}
                onChange={() => setSelected(all ? [] : pieces.map((piece) => piece.id))}
                className="h-4 w-4 accent-forest"
              />
            </th>
            <th className="py-3 font-bold">Piece</th>
            <th className="py-3 font-bold">Price</th>
            <th className="py-3 font-bold">Stock / time</th>
            <th className="py-3 font-bold">Views</th>
            <th className="py-3 font-bold">Saves</th>
            <th className="py-3 font-bold">Orders</th>
            <th className="py-3 font-bold">Live</th>
            <th className="w-12 py-3">
              <span className="sr-only">More</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-forest/10">
          {pieces.map((piece) => {
            const stock = stockLine(piece);
            const isLive = piece.status === "live";
            return (
              <tr key={piece.id} className={selected.includes(piece.id) ? "bg-sage/40" : piece.id === highlight ? "bg-clay-wash/40" : ""}>
                <td className="px-4 py-3">
                  <input type="checkbox" aria-label={`Select ${piece.name}`} checked={selected.includes(piece.id)} onChange={() => toggle(piece.id)} className="h-4 w-4 accent-forest" />
                </td>
                <td className="py-3 pr-4">
                  <Link href={piece.status === "draft" ? `/studio/products/${piece.id}/edit` : `/studio/products/${piece.id}`} className="flex items-center gap-3 hover:underline">
                    <Thumb src={piece.photos[0]} faded={piece.status === "draft"} />
                    <span>
                      <span className="block font-semibold text-forest-deep">{piece.name || "Untitled piece"}</span>
                      {(showStatus || stock.low) && (
                        <span className={`block font-mono text-[10px] font-bold uppercase tracking-wide ${piece.status === "live" && !stock.low ? "text-forest-deep" : piece.status === "draft" ? "text-forest/50" : "text-clay"}`}>
                          {[showStatus ? STATUS_LABEL[piece.status] : "", stock.low && piece.stock ? `Only ${piece.stock} left` : "", piece.status === "draft" && !piece.photos.length ? "No photos yet" : ""].filter(Boolean).join(" · ")}
                        </span>
                      )}
                    </span>
                  </Link>
                </td>
                <td className="py-3 pr-4">
                  <span className="block font-semibold text-forest-deep">{piece.price ? naira(piece.price) : "—"}</span>
                  {piece.price > 0 && <span className="block text-xs text-forest/55">you keep {naira(keep(piece.price))}</span>}
                </td>
                <td className={`py-3 pr-4 text-sm ${stock.low ? "text-clay" : "text-forest/80"}`}>
                  {piece.mode === "stock" && piece.status !== "draft" ? (
                    <Link href={`/studio/products/${piece.id}/stock`} className="hover:underline">
                      {stock.text}
                    </Link>
                  ) : (
                    stock.text
                  )}
                </td>
                <td className="py-3 text-sm text-forest-deep">{piece.views.toLocaleString("en-NG")}</td>
                <td className="py-3 text-sm text-forest-deep">{piece.saves}</td>
                <td className="py-3 text-sm text-forest-deep">{piece.orders}</td>
                <td className="py-3">
                  <Switch
                    checked={isLive}
                    disabled={!(isLive || piece.status === "paused")}
                    hideLabel
                    label={`${piece.name} is live`}
                    onChange={(on) => {
                      if (on) {
                        edit(piece.id, { status: "live", paused: undefined });
                        onToast(`${piece.name} is live again`);
                      } else router.push(`/studio/products/${piece.id}/pause`);
                    }}
                  />
                </td>
                <td className="py-3 pr-3">
                  <RowMenu piece={piece} onDuplicate={() => onDuplicate(piece)} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function RowMenu({ piece, onDuplicate }: { piece: Piece; onDuplicate: () => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (event: MouseEvent) => !box.current?.contains(event.target as Node) && setOpen(false);
    const escape = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  const base = `/studio/products/${piece.id}`;
  const item = "block w-full px-4 py-2 text-left text-sm text-forest-deep hover:bg-forest/[0.04]";
  return (
    <div ref={box} className="relative">
      <button type="button" aria-label={`More for ${piece.name}`} aria-expanded={open} onClick={() => setOpen((value) => !value)} className="flex h-8 w-8 items-center justify-center rounded-full text-lg text-forest/60 hover:bg-forest/[0.06]">
        ···
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-9 z-20 w-48 overflow-hidden rounded-2xl border border-forest/10 bg-white py-1.5 shadow-xl">
          <Link role="menuitem" href={base} className={item}>
            See how it&rsquo;s doing
          </Link>
          <Link role="menuitem" href={`${base}/edit`} className={item}>
            Edit
          </Link>
          {piece.mode === "stock" && (
            <Link role="menuitem" href={`${base}/stock`} className={item}>
              Stock
            </Link>
          )}
          <Link role="menuitem" href={`${base}/preview`} className={item}>
            See it as a buyer
          </Link>
          <button type="button" role="menuitem" onClick={onDuplicate} className={item}>
            Duplicate
          </button>
          {piece.status === "live" && (
            <Link role="menuitem" href={`${base}/pause`} className={item}>
              Pause
            </Link>
          )}
          <Link role="menuitem" href={`${base}/delete`} className={`${item} text-clay`}>
            Delete
          </Link>
        </div>
      )}
    </div>
  );
}

/** Review, sent back, drafts, paused, sold out and deleted are cards with one or two actions. */
function Card({ piece, tab, onToast }: { piece: Piece; tab: Tab; onToast: (text: string, undo?: () => void) => void }) {
  const { edit, remove, restore } = useProducts();
  const base = `/studio/products/${piece.id}`;
  const primary = "rounded-full bg-clay px-5 py-2 text-center text-sm font-semibold text-cream hover:bg-clay-deep";
  const dark = "rounded-full bg-forest px-5 py-2 text-center text-sm font-semibold text-cream hover:bg-forest-deep";
  const ghost = "rounded-full border border-forest/20 bg-white px-5 py-2 text-center text-sm font-semibold text-forest-deep hover:border-forest/50";
  const quiet = "text-left text-sm text-forest/60 hover:text-forest";

  let eyebrow = "";
  let tone = "text-forest-deep";
  let line: ReactNode = null;
  let actions: ReactNode = null;
  let title = piece.name || "Untitled piece";

  if (tab === "review" && piece.change && piece.status !== "review") {
    eyebrow = "Change in review · live version still on sale";
    title = `${piece.name} — ${piece.change.what}`;
    line = piece.change.line;
    actions = (
      <>
        <Link href={`${base}/preview`} className={ghost}>
          See the change
        </Link>
        <button type="button" onClick={() => { edit(piece.id, { change: undefined }); onToast("Change cancelled — the live version stays as it is"); }} className={quiet}>
          Cancel the change
        </button>
      </>
    );
  } else if (tab === "review") {
    eyebrow = `In review · ${piece.review?.submittedAt ? "submitted just now" : "submitted 2 hours ago"}`;
    line = piece.review?.line ?? "We're checking it's handmade, the photos are clear and the category is right. Usually done within 6 hours.";
    actions = (
      <>
        <Link href={`${base}/preview`} className={ghost}>
          Preview it
        </Link>
        <button type="button" onClick={() => { edit(piece.id, { status: "draft", review: undefined, draft: { progress: 100, line: "Withdrawn from review · ready to send again" } }); onToast(`${piece.name} moved to drafts`); }} className={quiet}>
          Withdraw to drafts
        </button>
      </>
    );
  } else if (tab === "sentback") {
    eyebrow = "Sent back · 1 thing to fix";
    tone = "text-clay";
    line = (
      <>
        &ldquo;{piece.sentBack?.note}&rdquo; — FITS review team, {piece.sentBack?.at}
      </>
    );
    actions = (
      <>
        <Link href={`${base}/edit?tab=${piece.sentBack?.fix === "details" ? "details" : "photos"}`} className={primary}>
          {piece.sentBack?.fix === "details" ? "Fix the details" : "Fix the photo"}
        </Link>
        <Link href="/studio/help" className={ghost}>
          Ask a question
        </Link>
      </>
    );
  } else if (tab === "draft") {
    actions = (
      <>
        <Link href={`${base}/edit`} className={primary}>
          Carry on
        </Link>
        <button type="button" onClick={() => { remove(piece.id); onToast(`Draft “${piece.name || "Untitled piece"}” deleted`, () => restore(piece.id)); }} className={quiet}>
          Delete draft
        </button>
      </>
    );
  } else if (tab === "paused") {
    eyebrow = `Paused · ${piece.paused?.reason ?? "paused by you"}`;
    tone = "text-clay";
    line = `Paused by you on ${piece.paused?.on ?? "today"}${piece.paused?.until ? ` · back on ${piece.paused.until}` : ""} · ${piece.saves} people saved it and will be told when it's back`;
    actions = (
      <>
        <button type="button" onClick={() => { edit(piece.id, { status: "live", paused: undefined }); onToast(`${piece.name} is live again${piece.saves ? ` — ${piece.saves} people told` : ""}`); }} className={dark}>
          Resume
        </button>
        <Link href={`${base}/edit`} className={quiet}>
          Edit
        </Link>
      </>
    );
  } else if (tab === "soldout") {
    eyebrow = "Sold out · ready-to-ship stock gone";
    tone = "text-clay";
    line = `Sold the last one on ${piece.soldOut?.since ?? "today"}${piece.soldOut?.asked ? ` · ${piece.soldOut.asked} people asked to be told when it's back` : ""}`;
    actions = (
      <>
        <Link href={`${base}/sold-out`} className={primary}>
          Add stock
        </Link>
        <Link href={`${base}/sold-out?choice=order`} className={ghost}>
          Make it to order
        </Link>
      </>
    );
  } else if (tab === "deleted") {
    eyebrow = "Deleted";
    tone = "text-forest/50";
    line = `Kept until ${new Date((piece.deletedAt ?? Date.now()) + 30 * 86400000).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}, then gone for good`;
    actions = (
      <button type="button" onClick={() => { restore(piece.id); onToast(`${piece.name} restored`); }} className={dark}>
        Restore
      </button>
    );
  }

  return (
    <li className={`flex flex-col gap-4 rounded-2xl bg-white p-4 sm:flex-row sm:items-center sm:p-5 ${tab === "sentback" ? "border border-clay/50" : "border border-forest/10"}`}>
      <Thumb src={piece.photos[0]} faded={tab === "paused" || tab === "soldout" || tab === "deleted"} size="h-16 w-16" />
      <div className="min-w-0 flex-1">
        {eyebrow && <p className={`font-mono text-[11px] font-bold uppercase tracking-[0.12em] ${tone}`}>{eyebrow}</p>}
        <p className="text-lg font-semibold text-forest-deep">{title}</p>
        {tab === "draft" ? (
          <>
            <p className="text-sm text-forest/65">{piece.draft?.line}</p>
            <div className="mt-2 flex items-center gap-3">
              <span className="h-1.5 w-40 overflow-hidden rounded-full bg-forest/10">
                <span className="block h-full rounded-full bg-forest" style={{ width: `${piece.draft?.progress ?? 0}%` }} />
              </span>
              <span className="text-xs text-forest/60">{piece.draft?.progress ?? 0}% done</span>
            </div>
          </>
        ) : (
          <p className="text-sm text-forest/65">{line}</p>
        )}
      </div>
      <div className="flex w-full shrink-0 flex-col gap-2 sm:w-44">{actions}</div>
    </li>
  );
}
