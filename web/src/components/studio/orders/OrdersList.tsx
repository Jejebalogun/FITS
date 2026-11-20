"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import StudioShell from "@/components/studio/StudioShell";
import { useInbox } from "@/components/studio/messages/useInbox";
import { Thumb, btn, label } from "@/components/studio/orders/parts";
import { naira, useStudioOrders, type StudioOrder, type Tab } from "@/components/studio/orders/useStudioOrders";

const TABS: { id: Tab; label: string }[] = [
  { id: "accept", label: "To accept" },
  { id: "making", label: "Making" },
  { id: "ready", label: "Ready to ship" },
  { id: "shipped", label: "Shipped" },
  { id: "done", label: "Done" },
];
const TAB_NAME: Record<Tab, string> = { accept: "To accept", making: "Making", ready: "Ready to ship", shipped: "Shipped", done: "Done" };

const FILTERS = [
  { id: "week", label: "Due this week" },
  { id: "custom", label: "Custom size" },
  { id: "abroad", label: "Abroad" },
  { id: "nigeria", label: "In Nigeria" },
  { id: "message", label: "Has a message" },
] as const;
const DONE_FILTERS = [
  { id: "all", label: "All" },
  { id: "paid", label: "Paid" },
  { id: "cancelled", label: "Cancelled" },
  { id: "refunded", label: "Refunded" },
] as const;

type Action = { label: string; href: string; kind: "primary" | "dark" | "ghost" };
type Card = { eyebrow: string; tone: "clay" | "plain" | "muted"; line: string; amount: string; amountNote: string; actions: Action[]; highlight?: boolean };

/** What each card says and offers, from where the order is now. */
export function cardOf(order: StudioOrder): Card {
  const base = `/studio/orders/${order.id}`;
  const who = `${order.buyer.name} · ${order.buyer.city}`;
  const money = { amount: naira(order.toYou), amountNote: "to you" };
  switch (order.now) {
    case "accept":
      return {
        eyebrow: `New · ${order.clock}`,
        tone: "clay",
        line: `${who}, ${order.buyer.abroad ? "UK" : order.buyer.country} · ${order.summary}`,
        ...money,
        highlight: true,
        actions: [
          { label: "Review and accept", href: base, kind: "primary" },
          { label: "Decline", href: `${base}/decline`, kind: "ghost" },
        ],
      };
    case "making":
      if (order.dateState === "asked")
        return {
          eyebrow: "Running late · new date asked",
          tone: "clay",
          line: `${who} · waiting for ${order.buyer.first}'s answer`,
          ...money,
          actions: [
            { label: "See request", href: base, kind: "primary" },
            { label: "Message", href: `${base}/messages`, kind: "ghost" },
          ],
        };
      return {
        eyebrow: order.dateState === "wait" || order.dateState === "noanswer" ? `Being made · new date ${order.newDate}` : `Being made · ${order.clock}`,
        tone: order.urgent && order.dateState === "none" ? "clay" : "plain",
        line: `${who} · ${order.local.acceptedAt ? "started today" : order.summary}`,
        ...money,
        highlight: order.urgent && order.dateState === "none",
        actions: order.urgent
          ? [
              { label: "Mark ready", href: `${base}/ship`, kind: "primary" },
              { label: "Post a photo", href: `${base}/photo`, kind: "ghost" },
            ]
          : [
              { label: "Open job sheet", href: `${base}/job-sheet`, kind: "primary" },
              { label: "Post a photo", href: `${base}/photo`, kind: "ghost" },
            ],
      };
    case "ready": {
      const booked = order.local.shipping?.bookedAt;
      return booked
        ? {
            eyebrow: `Ready · ${order.local.shipping!.method === "pickup" ? `pickup ${order.local.shipping!.slot}` : "drop it off"}`,
            tone: "plain",
            line: `${who} · ${order.local.shipping!.courier} · waybill ${order.waybill ?? "issued"}`,
            ...money,
            actions: [
              { label: "Show waybill", href: `${base}/ship`, kind: "dark" },
              { label: "Change pickup", href: `${base}/pickup`, kind: "ghost" },
            ],
          }
        : {
            eyebrow: "Ready · courier not booked",
            tone: "clay",
            line: `${who} · ${order.summary.startsWith("marked") ? order.summary : "marked ready today"}`,
            ...money,
            highlight: true,
            actions: [
              { label: "Book the courier", href: `${base}/ship`, kind: "primary" },
              { label: "Message", href: `${base}/messages`, kind: "ghost" },
            ],
          };
    }
    case "shipped":
      return {
        eyebrow: "In transit · on its way",
        tone: "plain",
        line: `${who} · ${order.waybill ?? order.courier}${order.arrives ? ` · arrives ${order.arrives}` : ""}`,
        ...money,
        actions: [
          { label: "Track", href: base, kind: "ghost" },
          { label: "Message", href: `${base}/messages`, kind: "ghost" },
        ],
      };
    case "delivered":
      return {
        eyebrow: `Delivered · waiting for ${order.buyer.first} to confirm`,
        tone: "plain",
        line: `${who} · ${order.summary}${order.confirmsOn ? ` · confirms itself on ${order.confirmsOn}` : ""}`,
        amount: naira(order.toYou),
        amountNote: order.confirmsOn ? `releases ${order.confirmsOn}` : "releases soon",
        actions: [{ label: "See order", href: base, kind: "ghost" }],
      };
    case "paid":
      return {
        eyebrow: order.review ? `Paid · ${"★".repeat(order.review.stars)}` : "Paid · no review yet",
        tone: "plain",
        line: `${who} · ${order.paidOn ? `paid ${order.paidOn}` : "paid today"}`,
        amount: naira(order.toYou),
        amountNote: "paid",
        actions: [{ label: "Receipt", href: `${base}/receipt`, kind: "ghost" }],
      };
    default:
      return {
        eyebrow: order.declinedByYou ? "Cancelled · you declined" : order.cancelledBy ? "Cancelled · by the buyer" : "Cancelled · buyer refunded",
        tone: "muted",
        line: `${who} · buyer refunded in full`,
        amount: "₦0",
        amountNote: "not paid",
        actions: [{ label: "See order", href: base, kind: "ghost" }],
      };
  }
}

function matches(order: StudioOrder, filter: string, withMessages: Set<string>) {
  switch (filter) {
    case "week":
      return order.urgent || order.now === "ready";
    case "custom":
      return /custom/i.test(order.summary + order.pieces[0].name + order.spec.map((row) => row.value).join(" "));
    case "abroad":
      return order.buyer.abroad;
    case "nigeria":
      return !order.buyer.abroad;
    case "message":
      return withMessages.has(order.id) || Boolean(order.local.messages?.length);
    case "paid":
      return order.now === "paid";
    case "cancelled":
      return order.now === "cancelled" && !order.declinedByYou && order.dateState !== "cancel";
    case "refunded":
      return order.now === "cancelled";
    default:
      return true;
  }
}

/** /studio/orders */
export default function OrdersList() {
  const router = useRouter();
  const params = useSearchParams();
  const { ready, user, orders } = useStudioOrders();
  const { threads } = useInbox();
  const withMessages = new Set(threads.flatMap((thread) => thread.orders.map((order) => order.id)));
  const asked = params.get("tab") as Tab | null;
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (ready && !user) router.replace("/studio/login?next=/studio/orders");
  }, [ready, user, router]);

  // Stand-in for the orders request, so the loading state shows.
  useEffect(() => {
    const timer = window.setTimeout(() => setLoaded(true), 600);
    return () => window.clearTimeout(timer);
  }, []);

  const counts = Object.fromEntries(TABS.map((tab) => [tab.id, orders.filter((order) => order.tab === tab.id).length])) as Record<Tab, number>;
  const tab: Tab = TABS.some((item) => item.id === asked) ? (asked as Tab) : counts.accept > 0 || orders.length === 0 ? "accept" : "making";
  const open = orders.filter((order) => order.tab !== "done").length;
  const needToday = orders.filter((order) => order.tab === "accept" || (order.urgent && order.tab !== "done" && order.tab !== "shipped")).length;
  const loading = !ready || !loaded;

  const q = query.trim().toLowerCase();
  const found = q
    ? orders.filter((order) =>
        [order.id, order.buyer.name, order.buyer.city, ...order.pieces.map((piece) => piece.name)].some((text) => text.toLowerCase().includes(q)),
      )
    : [];
  const listed = orders.filter((order) => order.tab === tab).filter((order) => !filter || matches(order, filter, withMessages));
  const paidThisMonth = orders.filter((order) => order.now === "paid").reduce((sum, order) => sum + order.toYou, 0);

  const summary = loading
    ? "Loading your orders…"
    : q
      ? found.length
        ? `${found.length} ${found.length === 1 ? "order matches" : "orders match"} “${query.trim()}” across all tabs`
        : "No orders match"
      : orders.length === 0
        ? "No orders yet"
        : `${open} open orders · ${needToday} need you today`;

  return (
    <StudioShell>
      <div className="mx-auto max-w-[78rem]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl text-forest-deep sm:text-4xl">Orders</h1>
            <p className="mt-1 text-forest/70" aria-live="polite">
              {summary}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {orders.length > 0 && (
              <label className={`flex items-center gap-2.5 rounded-full border-2 bg-white px-4 py-2 ${q ? "border-forest-deep" : "border-forest/10"}`}>
                <span aria-hidden className="h-3.5 w-3.5 shrink-0 rounded-full border-2 border-forest/50" />
                <span className="sr-only">Search orders or buyers</span>
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search orders or buyers"
                  className="w-44 bg-transparent text-sm text-forest-deep outline-none placeholder:text-forest/45 sm:w-52"
                />
                {q && (
                  <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="text-forest/50 hover:text-forest">
                    ×
                  </button>
                )}
              </label>
            )}
            <Link href="/studio/orders/job-sheets" className="rounded-full border border-forest/20 bg-white px-4 py-2 text-sm font-semibold text-forest-deep hover:border-forest/50">
              Print job sheets
            </Link>
            <Link href="/studio/settings?tab=holiday" className="rounded-full border border-forest/20 bg-white px-4 py-2 text-sm font-semibold text-forest-deep hover:border-forest/50">
              Holiday mode
            </Link>
          </div>
        </div>

        {q ? (
          found.length ? (
            <ul className="mt-6 space-y-3">
              {found.map((order) => (
                <OrderCard key={order.id} order={order} search />
              ))}
            </ul>
          ) : (
            <div className="mt-6 flex flex-col gap-6 rounded-2xl border border-forest/10 bg-white p-6 sm:flex-row sm:items-center sm:p-8">
              <span aria-hidden className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-sand/70">
                <span className="h-12 w-12 rounded-full border-4 border-forest/30" />
              </span>
              <div>
                <h2 className="font-display text-2xl text-forest-deep">No order &ldquo;{query.trim()}&rdquo; in your shop</h2>
                <p className="mt-2 text-forest/70">
                  We searched open, shipped, done and cancelled orders. Order numbers start with FT- and have five digits — a buyer may have sent
                  you their FITS receipt number instead.
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button type="button" onClick={() => setQuery("")} className={btn.ghost}>
                    Clear search
                  </button>
                  <Link href="/studio/help" className={btn.ghost}>
                    Ask FITS support
                  </Link>
                </div>
              </div>
            </div>
          )
        ) : (
          <>
            <div role="tablist" aria-label="Orders" className="mt-6 flex gap-6 overflow-x-auto border-b border-forest/15">
              {TABS.map((item) => {
                const active = item.id === tab;
                return (
                  <Link
                    key={item.id}
                    role="tab"
                    aria-selected={active}
                    href={`/studio/orders?tab=${item.id}`}
                    scroll={false}
                    onClick={() => setFilter(null)}
                    className={`-mb-px flex shrink-0 items-center gap-2 border-b-[3px] pb-3 font-semibold ${
                      active ? "border-clay text-forest-deep" : "border-transparent text-forest/55 hover:text-forest"
                    }`}
                  >
                    {item.label}
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs ${
                        item.id === "accept" && counts.accept > 0 && !loading ? "bg-clay text-cream" : "bg-forest/10 text-forest/70"
                      }`}
                    >
                      {loading ? "–" : counts[item.id]}
                    </span>
                  </Link>
                );
              })}
            </div>

            {!loading && orders.length > 0 && (tab === "ready" || tab === "shipped" || tab === "done") && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {(tab === "done" ? DONE_FILTERS : FILTERS).map((option) => {
                    const active = tab === "done" ? (filter ?? "all") === option.id : filter === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setFilter(active && tab !== "done" ? null : option.id === "all" ? null : option.id)}
                        className={`rounded-full px-4 py-1.5 text-sm font-medium ${
                          active ? "bg-forest-deep text-cream" : "border border-forest/20 bg-white text-forest hover:border-forest/50"
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
                {tab === "done" && (
                  <p className="text-sm text-forest/70">
                    This month · <strong className="font-semibold text-forest-deep">{naira(paidThisMonth)} paid to you</strong>
                  </p>
                )}
              </div>
            )}

            {loading ? (
              <ul aria-hidden className="mt-5 space-y-3">
                {[0, 1, 2].map((row) => (
                  <li key={row} className="flex animate-pulse items-center gap-5 rounded-2xl border border-forest/10 bg-white p-4">
                    <span className="h-16 w-16 rounded-xl bg-sand/70" />
                    <span className="flex-1 space-y-2">
                      <span className="block h-3 w-1/4 rounded bg-sand/70" />
                      <span className="block h-4 w-1/3 rounded bg-sand/70" />
                      <span className="block h-3 w-1/2 rounded bg-sand/70" />
                    </span>
                    <span className="hidden w-32 space-y-2 sm:block">
                      <span className="block h-9 rounded-full bg-sand/70" />
                      <span className="block h-9 rounded-full bg-sand/70" />
                    </span>
                  </li>
                ))}
              </ul>
            ) : orders.length === 0 ? (
              <FirstOrder />
            ) : listed.length === 0 ? (
              <p className="mt-5 rounded-2xl border border-forest/10 bg-white p-8 text-center text-forest/65">
                {filter ? "No orders match that filter." : `Nothing in ${TAB_NAME[tab]} right now.`}
              </p>
            ) : (
              <ul className="mt-5 space-y-3">
                {listed.map((order) => (
                  <OrderCard key={order.id} order={order} />
                ))}
              </ul>
            )}

            {!loading && tab === "accept" && counts.accept > 0 && (
              <p className="mt-4 rounded-2xl border border-clay/30 bg-clay-wash/50 px-5 py-3.5 text-sm text-forest/80">
                Accept within 48 hours, or the order is cancelled and the buyer refunded. Declining is fine — it doesn&rsquo;t affect your badge.
                Missing the deadline does.
              </p>
            )}
            {!loading && tab === "ready" && counts.ready > 0 && (
              <p className="mt-4 rounded-2xl border border-clay/30 bg-clay-wash/50 px-5 py-3.5 text-sm text-forest/80">
                Book within a day of marking ready — the buyer sees &ldquo;ready to ship&rdquo; and starts expecting a tracking number.
              </p>
            )}
          </>
        )}
      </div>
    </StudioShell>
  );
}

function OrderCard({ order, search = false }: { order: StudioOrder; search?: boolean }) {
  const card = cardOf(order);
  const actions = search ? [{ label: "Open", href: `/studio/orders/${order.id}`, kind: "ghost" as const }] : card.actions;
  return (
    <li
      className={`flex flex-col gap-4 rounded-2xl bg-white p-4 sm:flex-row sm:items-center sm:gap-5 sm:p-5 ${
        card.highlight && !search ? "border border-clay/50" : "border border-forest/10"
      }`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-4 sm:gap-5">
        <Thumb src={order.pieces[0].image} faded={order.now === "cancelled"} />
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.12em]">
            <span className={card.tone === "clay" ? "text-clay" : card.tone === "muted" ? "text-forest/50" : "text-forest-deep"}>{card.eyebrow}</span>
            <span className="ml-2 whitespace-nowrap font-normal text-forest/45">{order.id}</span>
          </p>
          <Link href={`/studio/orders/${order.id}`} className="mt-0.5 block truncate text-lg font-semibold text-forest-deep hover:underline">
            {order.pieces.length > 1 ? `${order.buyer.first}'s order · ${order.pieces.length} pieces` : order.pieces[0].name}
          </Link>
          <p className="truncate text-sm text-forest/65">{search ? `${order.buyer.name} · ${order.buyer.city} · in ${TAB_NAME[order.tab]}` : card.line}</p>
        </div>
      </div>
      <div className="flex items-center justify-between gap-4 sm:justify-end">
        <p className="text-right">
          <span className="block font-display text-xl text-forest-deep">{card.amount}</span>
          <span className="block text-xs text-forest/55">{card.amountNote}</span>
        </p>
        <div className="flex w-40 shrink-0 flex-col gap-2">
          {actions.map((action) => (
            <Link
              key={action.label}
              href={action.href}
              className={`rounded-full px-4 py-2 text-center text-sm font-semibold ${
                action.kind === "primary"
                  ? "bg-clay text-cream hover:bg-clay-deep"
                  : action.kind === "dark"
                    ? "bg-forest text-cream hover:bg-forest-deep"
                    : "border border-forest/20 text-forest-deep hover:border-forest/50"
              }`}
            >
              {action.label}
            </Link>
          ))}
        </div>
      </div>
    </li>
  );
}

function FirstOrder() {
  return (
    <div className="mt-5 flex flex-col gap-6 rounded-2xl border border-forest/10 bg-white p-6 sm:flex-row sm:items-center sm:p-10">
      <span className="relative block h-40 w-40 shrink-0 overflow-hidden rounded-full">
        <Image src="/studio/hands.jpg" alt="" fill sizes="160px" className="object-cover" />
      </span>
      <div>
        <h2 className="font-display text-2xl text-forest-deep sm:text-3xl">Your first order will land here</h2>
        <p className="mt-2 text-forest/70">
          We&rsquo;ll text you and send a notification the moment someone pays. Shops with 6+ pieces and a making-of post usually get their first
          order within two weeks.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/studio/products?new=1" className={btn.primary}>
            Add a piece
          </Link>
          <Link href="/studio/posts?new=1" className={btn.ghost}>
            Post a making-of video
          </Link>
          <Link href="/studio/dashboard" className={btn.ghost}>
            Share my shop link
          </Link>
        </div>
        <p className="sr-only">
          <span className={label}>No orders</span>
        </p>
      </div>
    </div>
  );
}
