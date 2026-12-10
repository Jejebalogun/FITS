"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { StarRow, Toast, copyText } from "@/components/orders/ui";
import StudioShell from "@/components/studio/StudioShell";
import { useStudio } from "@/components/studio/useStudio";
import { SETUP_STEPS, type ShopStage, type StudioAccount } from "@/data/studio";
import {
  RANGES,
  type DashOrder,
  type NeedCard,
  type OrderStatus,
  type Piece,
  type RangeId,
  type ShopDashboard,
} from "@/data/studio-dashboard";
import { useOnline } from "@/lib/use-online";

type View = "ready" | "new" | "open" | "urgent" | "paused";
const DEMOS = ["review", "new", "open", "urgent", "paused", "loading", "offline"] as const;
type Demo = (typeof DEMOS)[number];

const naira = (amount: number) => `₦${amount.toLocaleString("en-NG")}`;

/**
 * /studio/dashboard. Which version shows depends on where the shop is: getting
 * ready (setup or review), just opened, open, or paused. `?demo=` shows any of
 * them for the signed-in creator, since one account can only be in one at a time.
 */
export default function Dashboard() {
  const router = useRouter();
  const params = useSearchParams();
  const studioState = useStudio();
  const { ready, user, studio, dashboard, stage, setStage, name, available, bankLabel, holiday, setHoliday } = studioState;
  const online = useOnline();
  const [fetched, setFetched] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const asked = DEMOS.find((value) => value === params.get("demo")) as Demo | undefined;
  // The busy views need a shop with orders to show; a brand-new shop ignores them.
  const busyDemo = asked === "open" || asked === "urgent" || asked === "paused";
  const demo = busyDemo && !dashboard?.orders.length ? undefined : asked;

  useEffect(() => {
    if (ready && !user) router.replace("/studio/login?next=/studio/dashboard");
  }, [ready, user, router]);

  // Stand-in for the dashboard request, so the loading state is seen.
  useEffect(() => {
    const timer = window.setTimeout(() => setFetched(true), 700);
    return () => window.clearTimeout(timer);
  }, []);

  const shownStage: ShopStage | undefined =
    demo === "review" ? "review" : demo === "new" ? "new" : demo === "paused" ? "paused" : demo ? "open" : stage;
  const view: View | undefined =
    demo === "urgent"
      ? "urgent"
      : shownStage === "setup" || shownStage === "review"
        ? "ready"
        : (shownStage as View | undefined);

  const loading = !ready || !user || !fetched || demo === "loading";
  const offline = !online || demo === "offline";

  async function copyLink(account: StudioAccount) {
    const copied = await copyText(`https://${account.link.short}`);
    setToast(copied ? "Shop link copied" : `Couldn't copy it — your link is ${account.link.short}`);
  }

  let body: ReactNode;
  if (ready && user && !studio) {
    body = (
      <p className="max-w-lg text-forest/75">
        This account doesn&rsquo;t have a shop yet.{" "}
        <Link href="/creators" className="font-semibold text-clay">
          Open a shop
        </Link>
      </p>
    );
  } else if (loading || !studio || !dashboard || !view) {
    body = <Skeleton />;
  } else {
    const first = name.split(" ")[0] || "there";
    const data = { ...dashboard, available };
    const props = { studio, data, first, offline, bank: bankLabel ?? "your bank", onCopy: () => copyLink(studio) };
    body =
      view === "ready" ? (
        <ReadyView {...props} reviewing={shownStage === "review"} />
      ) : view === "new" ? (
        <NewView {...props} />
      ) : view === "paused" ? (
        <PausedView
          {...props}
          until={holiday?.until}
          onReopen={() => {
            setStage("open");
            setHoliday(undefined);
            setToast("Your shop is open again");
          }}
        />
      ) : (
        <OpenView {...props} urgent={view === "urgent"} />
      );
  }

  return (
    <StudioShell stage={shownStage}>
      <div className="mx-auto max-w-[78rem]">
        {offline && !loading && studio && (
          <Banner tone="grey" icon={<span className="h-2.5 w-2.5 rounded-full bg-clay" />}>
            <p>
              <strong className="font-semibold text-forest-deep">You&rsquo;re offline.</strong> Showing your figures from{" "}
              {lastSeen()} — accepting orders and withdrawing will work once you&rsquo;re back.
            </p>
            <button type="button" onClick={() => window.location.reload()} className="shrink-0 font-semibold text-clay hover:text-clay-deep">
              Try again
            </button>
          </Banner>
        )}
        <div className={offline && !loading ? "opacity-70 saturate-[.8]" : ""}>{body}</div>
      </div>
      <Toast message={toast} onDone={() => setToast(null)} />
    </StudioShell>
  );
}

/** Time the figures were last fetched; the page load stands in for it. */
function lastSeen() {
  return new Date().toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true }).replace(" ", "");
}

type ViewProps = { studio: StudioAccount; data: ShopDashboard; first: string; offline: boolean; bank: string; onCopy: () => void };

// --- Getting ready (setup or review) ---------------------------------------

function ReadyView({ studio, data, bank, onCopy, reviewing }: ViewProps & { reviewing: boolean }) {
  const [checks, setChecks] = useState(false);
  const payoutsDone = reviewing || studio.done.includes("payouts");
  const tasks = [
    { title: "Shop profile and photo", sub: "Buyers see this first", done: true },
    {
      title: "Payout details",
      sub: payoutsDone ? bank : "Bank or mobile money in your own name",
      done: payoutsDone,
      action: { label: "Add", href: "/studio/settings/payouts" },
    },
    {
      title: "Add 3 products",
      sub: `${data.drafts} ${data.drafts === 1 ? "draft" : "drafts"} saved — shops with 3+ get found more`,
      done: false,
      action: { label: "Add a product", href: "/studio/products?new=1" },
    },
    {
      title: "Post how you make things",
      sub: "Short videos reach buyers in the feed",
      done: false,
      action: { label: "Create a post", href: "/studio/posts?new=1" },
    },
    {
      title: "Set your shipping",
      sub: "Which countries you'll send to",
      done: false,
      action: { label: "Set up", href: "/studio/settings/shipping" },
    },
  ];
  const doneCount = tasks.filter((task) => task.done).length;
  const left = SETUP_STEPS.filter((step) => !step.ours && !studio.done.includes(step.id)).length;

  return (
    <>
      {reviewing ? (
        <Banner tone="clay" icon={<span className="font-bold">…</span>}>
          <div>
            <p className="font-semibold text-forest-deep">We&rsquo;re checking your shop — usually 1–2 days</p>
            <p className="text-forest/75">Add products now. They go on sale the moment you&rsquo;re verified. We&rsquo;ll text you.</p>
            {checks && (
              <ul className="mt-2 list-disc space-y-0.5 pl-5 text-forest/75">
                <li>Your NIN and selfie match the name on your payout account</li>
                <li>Your photos show your own work</li>
                <li>Prices and delivery times are filled in</li>
              </ul>
            )}
          </div>
          <button
            type="button"
            aria-expanded={checks}
            onClick={() => setChecks((open) => !open)}
            className="shrink-0 font-semibold text-forest-deep hover:text-clay"
          >
            What we check
          </button>
        </Banner>
      ) : (
        <Banner tone="clay" icon={<span className="font-bold">{left}</span>}>
          <div>
            <p className="font-semibold text-forest-deep">
              Finish setup to open your shop — {left} {left === 1 ? "step" : "steps"} left
            </p>
            <p className="text-forest/75">Add products now. They go on sale the moment you&rsquo;re verified.</p>
          </div>
          <Link href="/studio" className="shrink-0 font-semibold text-forest-deep hover:text-clay">
            Continue setup
          </Link>
        </Banner>
      )}

      <TitleRow heading="Get your shop ready" />

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[1.3fr_1fr]">
        <Panel>
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-lg font-semibold text-forest-deep">While you wait</h2>
            <p className="text-sm text-forest/65">
              {doneCount} of {tasks.length} done
            </p>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-forest/10">
            <div className="h-full rounded-full bg-forest" style={{ width: `${(doneCount / tasks.length) * 100}%` }} />
          </div>
          <ul className="mt-1 divide-y divide-forest/10">
            {tasks.map((task) => (
              <li key={task.title} className="flex items-center gap-4 py-3.5">
                {task.done ? (
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest text-sm text-cream">
                    <span aria-hidden>✓</span>
                    <span className="sr-only">Done:</span>
                  </span>
                ) : (
                  <span aria-hidden className="h-8 w-8 shrink-0 rounded-full border-2 border-forest/15" />
                )}
                <div className="min-w-0 flex-1">
                  <p className={`font-semibold ${task.done ? "text-forest/70" : "text-forest-deep"}`}>{task.title}</p>
                  <p className="text-sm text-forest/65">{task.sub}</p>
                </div>
                {!task.done && task.action && <Pill href={task.action.href}>{task.action.label}</Pill>}
              </li>
            ))}
          </ul>
        </Panel>

        <div className="grid content-start gap-5">
          <Stat label="Available to withdraw" value={naira(0)} note="Your first payout lands after your first delivery" />
          <Stat label="Products" value={`${data.drafts} ${data.drafts === 1 ? "draft" : "drafts"}`} note="Go on sale when you're verified" />
          <Panel>
            <h2 className="text-lg font-semibold text-forest-deep">Your shop link is ready</h2>
            <p className="mt-1 text-sm text-forest/70">Share it now — people can follow you before you open.</p>
            <div className="mt-4 flex gap-3">
              <span className="flex min-w-0 flex-1 items-center truncate rounded-xl bg-sand/70 px-4 py-3 font-mono text-sm text-forest">
                {studio.link.short}
              </span>
              <button
                type="button"
                onClick={onCopy}
                className="shrink-0 rounded-full border border-forest/20 px-5 font-semibold text-forest-deep hover:border-forest/50"
              >
                Copy
              </button>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}

// --- Just opened ---------------------------------------------------------------

function NewView({ data, first, onCopy }: ViewProps) {
  const more = Math.max(0, 6 - data.live.length);
  return (
    <>
      <TitleRow heading={`Your shop is open, ${first}`} />

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat dark label="Available to withdraw" value={naira(0)} note="Paid within 24h of each delivery" />
        <Stat label="Orders" value="0" note="We'll text you the moment one comes in" />
        <Stat label="Shop views" value={String(data.firstDayViews)} note="Since you went live this morning" />
        <Stat label="Live products" value={String(data.live.length)} note="Buyers in 30+ countries can order" />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[1.25fr_1fr]">
        <Panel className="flex flex-col gap-6 sm:flex-row">
          <Image
            src="/studio/hands.jpg"
            alt=""
            width={220}
            height={260}
            className="h-48 w-full shrink-0 rounded-2xl object-cover sm:h-auto sm:w-44"
          />
          <div>
            <h2 className="font-display text-2xl leading-tight text-forest-deep">No orders yet — that&rsquo;s normal</h2>
            <p className="mt-3 text-forest/70">Most new shops get a first order within 10 days. Three things help most:</p>
            <ol className="mt-3 space-y-2 text-forest/85">
              <li>
                1 · Add {more} more {more === 1 ? "product" : "products"} —{" "}
                <Link href="/studio/products?new=1" className="font-semibold text-clay hover:text-clay-deep">
                  Add a product
                </Link>
              </li>
              <li>
                2 · Post one making video —{" "}
                <Link href="/studio/posts?new=1" className="font-semibold text-clay hover:text-clay-deep">
                  Create a post
                </Link>
              </li>
              <li>
                3 · Send your link to past customers —{" "}
                <button type="button" onClick={onCopy} className="font-semibold text-clay hover:text-clay-deep">
                  Copy link
                </button>
              </li>
            </ol>
          </div>
        </Panel>

        <Panel>
          <Label>
            Your {data.live.length} live {data.live.length === 1 ? "product" : "products"}
          </Label>
          <ul className="mt-3 divide-y divide-forest/10">
            {data.live.map((item) => (
              <li key={item.piece.name} className="flex items-center gap-4 py-3">
                <Thumb piece={item.piece} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-forest-deep">{item.piece.name}</p>
                  <p className="text-sm text-forest/65">
                    {naira(item.price)} · {item.views} views
                  </p>
                </div>
                <span className="rounded-full bg-moss/70 px-2.5 py-1 font-mono text-[11px] font-bold uppercase text-forest-deep">Live</span>
              </li>
            ))}
          </ul>
          <Link
            href="/studio/products?new=1"
            className="mt-4 flex w-full items-center justify-center rounded-full bg-clay px-6 py-3 font-semibold text-cream hover:bg-clay-deep"
          >
            + Add a product
          </Link>
        </Panel>
      </div>
    </>
  );
}

// --- Open --------------------------------------------------------------------

function OpenView({ data, first, offline, bank, urgent }: ViewProps & { urgent: boolean }) {
  const { range } = useStudio();
  const needs = urgent ? data.urgentNeeds : data.needs;
  const orders = urgent ? data.urgentOrders : data.orders;
  const figures = data.ranges[range];
  const needsRef = useRef<HTMLHeadingElement>(null);

  return (
    <>
      {urgent && (
        <div role="alert" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-clay px-5 py-3.5 text-cream">
          <p>
            <span aria-hidden className="mr-2 font-bold">!</span>
            <strong className="font-semibold">{needs.length} things can&rsquo;t wait.</strong> An order cancels itself in 3
            hours if you don&rsquo;t answer.
          </p>
          <button
            type="button"
            onClick={() => {
              needsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
              needsRef.current?.focus();
            }}
            className="font-semibold underline underline-offset-4"
          >
            Go to it
          </button>
        </div>
      )}

      <TitleRow heading={`${greeting()}, ${first}`} withRange />

      {needs.length > 0 && (
        <>
          <h2 ref={needsRef} tabIndex={-1} className="mt-6 scroll-mt-6 font-mono text-xs font-bold uppercase tracking-[0.2em] text-forest/55 outline-none">
            Needs you today
          </h2>
          <NeedGrid cards={needs} />
        </>
      )}

      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <WithdrawCard amount={data.available} bank={bank} offline={offline} />
        <Stat label="Pending" value={naira(data.pending)} note="Released as buyers confirm delivery" />
        <Stat label="Orders" value={String(figures.orders)} note={<Change text={figures.ordersChange} />} />
        <Stat
          label="Shop views"
          value={figures.views.toLocaleString("en-NG")}
          note={
            <>
              <strong className="font-semibold text-forest-deep">+{Math.round(figures.change * 0.8)}%</strong> · {figures.viewsNote}
            </>
          }
        />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[1.15fr_1fr]">
        <SalesPanel figures={figures} range={range} />
        <OrdersPanel orders={orders} offline={offline} />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Panel>
          <PanelHead title="Best sellers" link={{ label: "Products", href: "/studio/products" }} />
          <ul className="mt-2 divide-y divide-forest/10">
            {data.bestSellers.map((item) => (
              <li key={item.piece.name} className="flex items-center gap-4 py-3">
                <Thumb piece={item.piece} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-forest-deep">{item.piece.name}</p>
                  <p className="text-sm text-forest/65">{item.sold} sold</p>
                </div>
                <p className="font-semibold text-forest-deep">{naira(item.revenue)}</p>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel>
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-lg font-semibold text-forest-deep">Latest reviews</h2>
            <Link href="/studio/reviews" className="font-semibold text-forest-deep hover:text-clay">
              <span aria-hidden className="text-clay">★</span> {data.rating.average} · {data.rating.count}
              <span className="sr-only"> reviews</span>
            </Link>
          </div>
          <ul className="mt-2 divide-y divide-forest/10">
            {data.reviews.map((review) => (
              <li key={review.name} className="py-3">
                <div className="flex items-center justify-between gap-4">
                  <p className="font-semibold text-forest-deep">
                    {review.name}, {review.city}
                  </p>
                  <StarRow stars={review.stars} size="text-sm" label={`${review.stars} out of 5`} />
                </div>
                <p className="mt-1 text-forest/80">&ldquo;{review.text}&rdquo;</p>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}

// --- Paused ------------------------------------------------------------------

function PausedView({ data, first, offline, bank, until: back, onReopen }: ViewProps & { until?: string; onReopen: () => void }) {
  const { range } = useStudio();
  const until = (back ? new Date(`${back}T12:00:00`) : new Date(Date.now() + data.paused.until)).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  const placed = data.stillToFinish.length - 1;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-4 rounded-2xl bg-forest-deep px-5 py-4 text-cream">
        <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-clay-soft font-bold text-forest-deep">
          ❚❚
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">Your shop is paused until {until}</p>
          <p className="text-sm text-cream/75">
            Buyers can see and save your pieces but can&rsquo;t order. The {placed} orders already placed still need finishing.
          </p>
        </div>
        <button
          type="button"
          onClick={onReopen}
          disabled={offline}
          className="rounded-full bg-clay px-5 py-2.5 font-semibold text-cream hover:bg-clay-deep disabled:opacity-60"
        >
          Reopen now
        </button>
      </div>

      <TitleRow heading={`${greeting()}, ${first}`} withRange />

      <h2 className="mt-6 font-mono text-xs font-bold uppercase tracking-[0.2em] text-forest/55">Still to finish</h2>
      <NeedGrid cards={data.stillToFinish} />

      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <WithdrawCard amount={data.available} bank={bank} offline={offline} />
        <Stat label="Pending" value={naira(data.pending)} note="Released as buyers confirm delivery" />
        <Stat label="Saved while paused" value={String(data.paused.savedThisWeek)} note="People saved your pieces this week" />
        <Stat label="New followers" value={String(data.paused.newFollowers)} note="They'll hear when you reopen" />
      </div>

      <div className="mt-5">
        <SalesPanel figures={data.ranges[range]} range={range} />
      </div>
    </>
  );
}

// --- Pieces -------------------------------------------------------------------

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

function TitleRow({ heading, withRange = true }: { heading: string; withRange?: boolean }) {
  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-forest/65">{today}</p>
        <h1 className="mt-1 font-display text-3xl text-forest-deep sm:text-4xl">{heading}</h1>
      </div>
      {withRange && <RangeSelect />}
    </div>
  );
}

function RangeSelect() {
  const { range, setRange } = useStudio();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const current = RANGES.find((option) => option.id === range) ?? RANGES[2];

  useEffect(() => {
    if (!open) return;
    function away(event: MouseEvent) {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={`flex items-center gap-6 rounded-xl border-2 bg-white px-4 py-2.5 font-medium text-forest-deep ${
          open ? "border-forest-deep" : "border-forest/10 hover:border-forest/30"
        }`}
      >
        {current.label}
        <span aria-hidden className="text-[10px] text-forest/60">
          {open ? "▲" : "▼"}
        </span>
      </button>
      {open && (
        <ul role="listbox" aria-label="Date range" className="absolute right-0 top-14 z-20 w-56 overflow-hidden rounded-2xl border border-forest/10 bg-white py-2 shadow-xl">
          {RANGES.map((option) => (
            <li key={option.id}>
              <button
                type="button"
                role="option"
                aria-selected={option.id === range}
                onClick={() => {
                  setRange(option.id);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between px-5 py-2.5 text-left hover:bg-forest/[0.04] ${
                  option.id === range ? "font-semibold text-forest-deep" : "text-forest"
                }`}
              >
                {option.label}
                {option.id === range && <span aria-hidden className="text-clay">✓</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function NeedGrid({ cards }: { cards: NeedCard[] }) {
  return (
    <div className="mt-3 grid gap-4 md:grid-cols-3">
      {cards.map((card) => (
        <div
          key={card.title}
          className={`flex flex-col rounded-2xl border p-5 ${
            card.urgent ? "border-clay/60 bg-clay-wash/50" : "border-forest/10 bg-white"
          }`}
        >
          <p className={`font-mono text-[11px] font-bold uppercase tracking-[0.15em] ${card.urgent ? "text-clay" : "text-forest/55"}`}>
            {card.eyebrow}
          </p>
          <h3 className="mt-1.5 text-lg font-semibold text-forest-deep">{card.title}</h3>
          <p className="mt-1 flex-1 text-sm leading-relaxed text-forest/70">{card.body}</p>
          <Link href={card.href} className="mt-4 font-semibold text-clay hover:text-clay-deep">
            {card.action} <span aria-hidden>&rarr;</span>
          </Link>
        </div>
      ))}
    </div>
  );
}

function WithdrawCard({ amount, bank, offline }: { amount: number; bank: string; offline: boolean }) {
  return (
    <div className="rounded-2xl bg-forest p-5 text-cream">
      <p className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-clay-soft">Available to withdraw</p>
      <p className="mt-2 font-display text-3xl">{naira(amount)}</p>
      <p className="text-sm text-cream/75">Paid to {bank}</p>
      {offline ? (
        <span className="mt-4 flex w-full cursor-not-allowed items-center justify-center rounded-full bg-clay/70 px-5 py-2.5 font-semibold text-cream/90">
          Withdraw
        </span>
      ) : (
        <Link
          href="/studio/earnings/withdraw"
          className="mt-4 flex w-full items-center justify-center rounded-full bg-clay px-5 py-2.5 font-semibold text-cream hover:bg-clay-deep"
        >
          Withdraw
        </Link>
      )}
    </div>
  );
}

function Stat({ label, value, note, dark = false }: { label: string; value: string; note: ReactNode; dark?: boolean }) {
  return (
    <div className={`rounded-2xl p-5 ${dark ? "bg-forest text-cream" : "border border-forest/10 bg-white"}`}>
      <p className={`font-mono text-[11px] font-bold uppercase tracking-[0.15em] ${dark ? "text-clay-soft" : "text-forest/55"}`}>{label}</p>
      <p className={`mt-2 font-display text-3xl ${dark ? "" : "text-forest-deep"}`}>{value}</p>
      <p className={`mt-0.5 text-sm ${dark ? "text-cream/75" : "text-forest/70"}`}>{note}</p>
    </div>
  );
}

/** "+3 on last month" with the number in bold. */
function Change({ text }: { text: string }) {
  const [lead, ...rest] = text.split(" ");
  if (!/^[+-]\d/.test(lead)) return <>{text}</>;
  return (
    <>
      <strong className="font-semibold text-forest-deep">{lead}</strong> {rest.join(" ")}
    </>
  );
}

function SalesPanel({ figures, range }: { figures: ShopDashboard["ranges"][RangeId]; range: RangeId }) {
  const top = Math.max(...figures.bars, 1);
  const before = RANGES.find((option) => option.id === range)?.before ?? "the period before";
  return (
    <Panel>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold text-forest-deep">Sales</h2>
        <p className="text-sm text-forest/70">
          {naira(figures.sales)} · <strong className="font-semibold text-forest-deep">+{figures.change}%</strong> on {before}
        </p>
      </div>
      <div
        role="img"
        aria-label={`Sales chart: ${naira(figures.sales)}, up ${figures.change}% on ${before}. The latest bar is the highest.`}
        className="mt-5 flex h-44 items-end gap-1.5 sm:gap-2"
      >
        {figures.bars.map((bar, index) => {
          const last = index === figures.bars.length - 1;
          return (
            <span
              key={index}
              className={`flex-1 rounded-t-[3px] ${last ? "bg-clay" : "bg-forest/15"}`}
              style={{ height: `${Math.max(bar / top, 0.02) * 100}%` }}
            />
          );
        })}
      </div>
      <div className="mt-2 flex justify-between text-xs text-forest/55">
        {figures.axis.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
    </Panel>
  );
}

const STATUS: Record<OrderStatus, { label: string; tone: string }> = {
  accept: { label: "To accept", tone: "bg-clay-soft text-forest-deep" },
  making: { label: "Making", tone: "bg-forest/10 text-forest-deep" },
  late: { label: "Late", tone: "bg-clay text-cream" },
  ready: { label: "Ready", tone: "bg-moss/70 text-forest-deep" },
};

function OrdersPanel({ orders, offline }: { orders: DashOrder[]; offline: boolean }) {
  return (
    <Panel>
      <PanelHead title="Orders in progress" link={{ label: "All orders", href: "/studio/orders" }} />
      <ul className="mt-2 divide-y divide-forest/10">
        {orders.map((order) => (
          <li key={order.id}>
            <Link
              href={`/studio/orders?id=${order.id}`}
              aria-disabled={offline || undefined}
              className="flex items-center gap-3 py-3 hover:bg-forest/[0.02] sm:gap-4"
            >
              <Thumb piece={order.piece} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-forest-deep">{order.piece.name}</p>
                <p className="text-sm text-forest/65">
                  {order.buyer} · {order.city}
                </p>
                <OrderBadge status={order.status} className="mt-1 sm:hidden" />
              </div>
              <OrderBadge status={order.status} className="hidden sm:inline-block" />
              <span className={`w-16 shrink-0 text-right text-sm sm:w-24 ${order.urgent ? "font-medium text-clay" : "text-forest/75"}`}>
                {order.due}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function OrderBadge({ status, className }: { status: OrderStatus; className: string }) {
  return (
    <span className={`shrink-0 rounded-full px-2.5 py-1 font-mono text-[11px] font-bold uppercase ${STATUS[status].tone} ${className}`}>
      {STATUS[status].label}
    </span>
  );
}

function Banner({ tone, icon, children }: { tone: "clay" | "grey"; icon: ReactNode; children: ReactNode }) {
  return (
    <div
      className={`mb-6 flex flex-wrap items-center gap-4 rounded-2xl border px-5 py-3.5 text-sm sm:flex-nowrap sm:text-base ${
        tone === "clay" ? "border-clay-soft/60 bg-clay-wash/70" : "border-forest/15 bg-forest/[0.06] text-forest/80"
      }`}
    >
      <span
        aria-hidden
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${tone === "clay" ? "bg-clay-soft text-cream" : ""}`}
      >
        {icon}
      </span>
      <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-3">{children}</div>
    </div>
  );
}

function Panel({ className = "", children }: { className?: string; children: ReactNode }) {
  return <section className={`min-w-0 rounded-2xl border border-forest/10 bg-white p-5 sm:p-6 ${className}`}>{children}</section>;
}

function PanelHead({ title, link }: { title: string; link: { label: string; href: string } }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <h2 className="text-lg font-semibold text-forest-deep">{title}</h2>
      <Link href={link.href} className="font-semibold text-clay hover:text-clay-deep">
        {link.label} <span aria-hidden>&rarr;</span>
      </Link>
    </div>
  );
}

function Label({ children }: { children: ReactNode }) {
  return <p className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest/55">{children}</p>;
}

function Pill({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="shrink-0 rounded-full border border-forest/20 px-4 py-2 text-sm font-semibold text-forest-deep transition-colors hover:border-forest/50"
    >
      {children}
    </Link>
  );
}

function Thumb({ piece }: { piece: Piece }) {
  return piece.image ? (
    <Image src={piece.image} alt="" width={48} height={48} className="h-12 w-12 shrink-0 rounded-xl object-cover" />
  ) : (
    <span aria-hidden className={`h-12 w-12 shrink-0 rounded-xl ${piece.tone ?? "bg-sand"}`} />
  );
}

function Skeleton() {
  return (
    <div className="animate-pulse">
      <p className="sr-only" role="status">Loading your dashboard</p>
      <div aria-hidden className="h-4 w-40 rounded bg-forest/10" />
      <div className="mt-3 h-9 w-72 rounded bg-forest/10" />
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((key) => (
          <SkeletonCard key={key} />
        ))}
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((key) => (
          <SkeletonCard key={key} />
        ))}
      </div>
      <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[1.15fr_1fr]">
        <div className="flex h-64 items-end gap-2 rounded-2xl border border-forest/10 bg-white p-5">
          {[38, 52, 30, 64, 48, 72, 56, 80, 40, 90, 68, 58, 76, 100].map((height, index) => (
            <span key={index} className="flex-1 rounded-t bg-sand/70" style={{ height: `${height}%` }} />
          ))}
        </div>
        <div className="space-y-4 rounded-2xl border border-forest/10 bg-white p-5">
          {[0, 1, 2, 3].map((key) => (
            <div key={key} className="flex items-center gap-4">
              <span className="h-12 w-12 rounded-xl bg-sand/70" />
              <span className="flex-1 space-y-2">
                <span className="block h-3 w-3/4 rounded bg-sand/70" />
                <span className="block h-3 w-1/2 rounded bg-sand/70" />
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="space-y-3 rounded-2xl border border-forest/10 bg-white p-5">
      <span className="block h-3 w-1/3 rounded bg-sand/70" />
      <span className="block h-6 w-1/2 rounded bg-sand/70" />
      <span className="block h-3 w-3/4 rounded bg-sand/70" />
    </div>
  );
}
