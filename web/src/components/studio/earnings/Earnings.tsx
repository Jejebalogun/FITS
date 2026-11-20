"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { Toast, copyText } from "@/components/orders/ui";
import StudioShell from "@/components/studio/StudioShell";
import { useStudioOrders, type StudioOrder } from "@/components/studio/orders/useStudioOrders";
import { earningsFor, LAST_30, nairaK, type Entry, type Month } from "@/data/studio-earnings";
import { useOnline } from "@/lib/use-online";

export const naira = (amount: number) => `${amount < 0 ? "−" : ""}₦${Math.abs(Math.round(amount)).toLocaleString("en-NG")}`;
const signed = (amount: number) => `${amount < 0 ? "−" : "+"}₦${Math.abs(amount).toLocaleString("en-NG")}`;
const label = "font-mono text-[11px] font-bold uppercase tracking-[0.15em]";

type Tab = "overview" | "held" | "payouts" | "all" | "statements";
const TABS: { id: Tab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "held", label: "Held" },
  { id: "payouts", label: "Payouts" },
  { id: "all", label: "All money in and out" },
  { id: "statements", label: "Statements" },
];

type Demo = "loading" | "case" | "returned" | "holiday" | "noaccount" | "checking" | "first" | "offline";

/** What one held order says about when its money comes. */
function heldLine(order: StudioOrder) {
  const who = order.buyer.first;
  switch (order.now) {
    case "delivered":
      return { eyebrow: `Delivered · waiting for ${who} to confirm`, when: `pays by ${order.confirmsOn ?? "7 days after delivery"}` };
    case "shipped":
      return { eyebrow: "In transit", when: "pays after delivery" };
    case "ready":
      return { eyebrow: "Ready to ship", when: "pays after delivery" };
    default:
      return { eyebrow: order.dateState === "asked" ? "Being made · new date asked" : "Being made", when: "after delivery" };
  }
}

export function useEarnings() {
  const studio = useStudioOrders();
  const email = studio.user?.email ?? "";
  const { ledger, months } = earningsFor(email);
  const held = studio.orders.filter((order) => ["making", "ready", "shipped", "delivered"].includes(order.now));
  // Orders paid out on this device after being handed over join the record as paying today.
  const live: Entry[] = studio.orders
    .filter((order) => order.now === "paid" && order.local.shipping?.handedAt && !ledger.some((entry) => entry.order === order.id))
    .map((order) => ({
      id: order.id,
      kind: "payout" as const,
      date: new Date().toISOString().slice(0, 10),
      day: "Today",
      title: order.pieces[0].name,
      line: `${order.id} · ${order.buyer.first} ${order.buyer.name.split(" ")[1]?.charAt(0) ?? ""}. · ${order.buyer.city}`,
      amount: order.toYou,
      status: "paying" as const,
      order: order.id,
      image: order.pieces[0].image,
      gross: order.toYou / 0.92,
      courier: order.courier,
    }));
  return { ...studio, ledger: [...live, ...ledger], months, held };
}

/** /studio/earnings */
export default function Earnings() {
  const router = useRouter();
  const params = useSearchParams();
  const online = useOnline();
  const data = useEarnings();
  const { ready, user, ledger, months, held, account, bankLabel, payoutsPausedUntil } = data;
  const tab = (TABS.find((item) => item.id === params.get("tab"))?.id ?? "overview") as Tab;
  const demo = params.get("demo") as Demo | null;
  const period = params.get("month") ?? months[0]?.key ?? "2026-11";
  const [loaded, setLoaded] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [retried, setRetried] = useState(false);
  const [frozen, setFrozen] = useState(false);
  const [csv, setCsv] = useState<{ name: string; rows: number; range: string } | null>(null);
  const [lastSeen] = useState(() => new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }));

  useEffect(() => {
    if (ready && !user) router.replace("/studio/login?next=/studio/earnings");
  }, [ready, user, router]);
  useEffect(() => {
    const timer = window.setTimeout(() => setLoaded(true), 600);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (demo === "first") setToast(`₦22,080 paid to ${bankLabel ?? "your bank"}`);
  }, [demo, bankLabel]);

  const loading = !ready || !loaded || demo === "loading";
  const offline = !online || demo === "offline";
  const checking = demo === "checking" || payoutsPausedUntil > Date.now();
  const noAccount = demo === "noaccount";
  const bank = bankLabel ?? "your bank";
  const month = months.find((item) => item.key === period);
  const current = months[0];
  const empty = ready && ledger.length === 0 && held.length === 0 && demo !== "first";

  const go = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    Object.entries(patch).forEach(([key, value]) => (value === null ? next.delete(key) : next.set(key, value)));
    router.push(`/studio/earnings?${next.toString()}`, { scroll: false });
  };

  function downloadCsv(rows: Entry[], range: string, name: string) {
    const head = "date,order,buyer country,gross,commission,refunds,paid to you,account";
    const body = rows.map((entry) =>
      [
        entry.date,
        entry.order ?? "",
        entry.abroad ? "United Kingdom" : entry.kind === "payout" ? "Nigeria" : "",
        entry.gross ?? "",
        entry.gross ? Math.round(entry.gross * 0.08) : "",
        entry.kind === "refund" ? Math.abs(entry.amount) : "",
        entry.amount,
        entry.kind === "payout" ? bank : "",
      ].join(","),
    );
    const blob = new Blob([[head, ...body].join("\n")], { type: "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    URL.revokeObjectURL(link.href);
    setCsv({ name, rows: rows.length, range });
    setToast(`Downloaded ${name}`);
  }

  const subtitle = loading
    ? "Loading your earnings…"
    : empty
      ? "No earnings yet"
      : month && !month.open
        ? `${month.label.split(" ")[0]} is closed — every order from it has been paid out.`
        : checking || noAccount || demo === "first"
          ? "Paid automatically within 24 hours of each buyer confirming delivery."
          : "Paid automatically within 24 hours of each buyer confirming delivery — no need to withdraw.";

  return (
    <StudioShell>
      <div className="mx-auto max-w-[80rem]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl text-forest-deep sm:text-4xl">Earnings</h1>
            <p className="mt-1 text-forest/70">{subtitle}</p>
          </div>
          <div className="flex items-center gap-2.5">
            {!empty && <PeriodPicker months={months} period={period} onPick={(value) => go({ month: value === current?.key ? null : value })} />}
            <Link href="/studio/earnings/fees" className="rounded-full border border-forest/20 bg-white px-4 py-2 text-sm font-semibold text-forest-deep hover:border-forest/50">
              How fees work
            </Link>
          </div>
        </div>

        {offline && !loading && !empty && (
          <p className="mt-4 rounded-2xl border border-clay/40 bg-clay-wash/60 px-5 py-3 text-sm text-forest/80">
            <strong className="font-semibold text-forest-deep">You&rsquo;re offline.</strong> These are your figures from {lastSeen} today. Payouts still happen while you&rsquo;re offline — nothing waits for you.
          </p>
        )}
        {!offline && noAccount && (
          <p className="mt-4 rounded-2xl border border-clay/50 bg-clay-wash/60 px-5 py-3 text-sm text-forest/80">
            <strong className="font-semibold text-clay-deep">You have ₦77,280 ready to pay, but nowhere to send it.</strong> Add a bank or mobile money account in your own name and we&rsquo;ll pay it within the hour.
          </p>
        )}
        {!offline && checking && !noAccount && (
          <p className="mt-4 rounded-2xl border border-clay/40 bg-clay-wash/60 px-5 py-3 text-sm text-forest/80">
            <strong className="font-semibold text-forest-deep">Payouts are paused while we check your new account.</strong> You changed your payout account to {bank}. For your safety we confirm the name matches
            before sending money — usually within 24 hours. Nothing is lost; payouts resume automatically.
          </p>
        )}

        {!empty && (
          <div role="tablist" aria-label="Earnings" className="mt-5 flex gap-6 overflow-x-auto border-b border-forest/15">
            {TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={item.id === tab}
                onClick={() => go({ tab: item.id === "overview" ? null : item.id })}
                className={`-mb-px shrink-0 border-b-[3px] pb-3 font-semibold ${item.id === tab ? "border-clay text-forest-deep" : "border-transparent text-forest/55 hover:text-forest"}`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}

        <div className={`mt-5 ${offline && !loading ? "opacity-75" : ""}`}>
          {loading ? (
            <Skeleton />
          ) : empty ? (
            <FirstPayoutExplainer bank={bank} />
          ) : tab === "held" ? (
            <Held held={held} demo={demo} />
          ) : tab === "payouts" ? (
            <Payouts
              entries={ledger.filter((entry) => entry.kind === "payout")}
              bank={account ? `${account.bank} ••${account.number.slice(-2)}` : bank}
              demo={demo}
              retried={retried}
              onRetry={() => {
                setRetried(true);
                setToast(`Sent again to ${bank}`);
              }}
            />
          ) : tab === "all" ? (
            <AllMoney
              entries={ledger}
              month={month}
              csv={csv}
              onCsv={(rows, range, name) => downloadCsv(rows, range, name)}
              onShowAll={() => go({ month: null })}
            />
          ) : tab === "statements" ? (
            <Statements
              months={months}
              onCsv={(item) =>
                downloadCsv(
                  ledger.filter((entry) => entry.date.startsWith(item.key)),
                  item.label,
                  `fits-earnings-${item.key}.csv`,
                )
              }
              onYear={() => downloadCsv(ledger, "This year", "fits-earnings-2026.csv")}
            />
          ) : demo === "first" ? (
            <FirstPayout bank={bank} onShare={async () => setToast((await copyText("https://fits.ng/fatima-bello")) ? "Shop link copied" : "The link is fits.ng/fatima-bello")} />
          ) : noAccount ? (
            <>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <BigCard dark name={`Paid to you · ${current?.short === "Nov" ? "November" : current?.label.split(" ")[0]}`} value="₦0" note="add an account to receive payouts" />
                <BigCard name="Waiting for an account" value="₦77,280" note="1 order · confirmed today" tone="clay" />
                <BigCard name="Held" value={naira(held.reduce((sum, order) => sum + order.toYou, 0))} note={`${held.length} orders`} tone="amber" />
              </div>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href="/studio/payouts/change" className="rounded-full bg-clay px-5 py-3 font-semibold text-cream hover:bg-clay-deep">
                  Add a payout account
                </Link>
                <Link href="/studio/payouts" className="rounded-full border border-forest/20 bg-white px-5 py-3 font-semibold text-forest-deep hover:border-forest/50">
                  Why it must be in my name
                </Link>
              </div>
            </>
          ) : checking ? (
            <Checking
              current={current}
              held={held}
              bank={bank}
              frozen={frozen}
              onFreeze={() => {
                setFrozen(true);
                setToast("Payouts frozen — we'll call you within the hour");
              }}
            />
          ) : (
            <Overview data={data} period={period} month={month} offline={offline} lastSeen={lastSeen} onPeriod={(value) => go({ month: value })} />
          )}
        </div>
      </div>
      <Toast message={toast} onDone={() => setToast(null)} />
    </StudioShell>
  );
}

function PeriodPicker({ months, period, onPick }: { months: Month[]; period: string; onPick: (value: string) => void }) {
  const [open, setOpen] = useState<"menu" | "dates" | null>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (event: MouseEvent) => !box.current?.contains(event.target as Node) && setOpen(null);
    const escape = (event: KeyboardEvent) => event.key === "Escape" && setOpen(null);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  const year = months.reduce((sum, item) => sum + item.paid, 0);
  const yearOrders = months.reduce((sum, item) => sum + item.orders, 0);
  const shown =
    period === "year" ? "This year" : period === "30d" ? "Last 30 days" : period.startsWith("range:") ? rangeLabel(period) : months.find((item) => item.key === period)?.label ?? "November 2026";
  const row = (value: string, title: string, sub: string, amount: number) => (
    <li key={value}>
      <button
        type="button"
        role="option"
        aria-selected={period === value}
        onClick={() => {
          onPick(value);
          setOpen(null);
        }}
        className={`flex w-full items-center justify-between gap-4 rounded-xl px-4 py-2.5 text-left ${period === value ? "bg-forest/[0.06]" : "hover:bg-forest/[0.04]"}`}
      >
        <span>
          <span className="block font-medium text-forest-deep">{title}</span>
          <span className="block text-xs text-forest/60">{sub}</span>
        </span>
        <span className="font-semibold text-forest-deep">
          {naira(amount)} {period === value && <span className="text-clay">✓</span>}
        </span>
      </button>
    </li>
  );
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={Boolean(open)}
        onClick={() => setOpen(open ? null : "menu")}
        className={`flex items-center gap-4 rounded-xl border-2 bg-white px-4 py-2 text-sm font-medium text-forest-deep ${open ? "border-forest-deep" : "border-forest/10"}`}
      >
        {open === "dates" ? "Choose dates…" : shown} <span aria-hidden className="text-[10px] text-forest/50">{open ? "▲" : "▼"}</span>
      </button>
      {open === "menu" && (
        <ul role="listbox" aria-label="Period" className="absolute right-0 top-12 z-30 w-80 rounded-2xl border border-forest/10 bg-white p-2 shadow-xl">
          {months.map((item, index) => row(item.key, item.label, `${item.orders} orders${item.open ? " · so far" : ""}${item.first ? " · first month" : ""}`, item.paid + (index < 0 ? 0 : 0)))}
          <li aria-hidden className="my-1 border-t border-forest/10" />
          {row("year", "This year", `${yearOrders} orders · since ${months[months.length - 1]?.short ?? "Aug"}`, year)}
          {row("30d", "Last 30 days", `${LAST_30.orders} orders`, LAST_30.paid)}
          <li aria-hidden className="my-1 border-t border-forest/10" />
          <li>
            <button type="button" onClick={() => setOpen("dates")} className="w-full rounded-xl px-4 py-2.5 text-left font-medium text-clay hover:bg-forest/[0.04]">
              Choose dates…
            </button>
          </li>
        </ul>
      )}
      {open === "dates" && (
        <DatePicker
          onCancel={() => setOpen(null)}
          onPick={(from, to) => {
            onPick(`range:${from}_${to}`);
            setOpen(null);
          }}
        />
      )}
    </div>
  );
}

const iso = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const pretty = (value: string) => new Date(`${value}T12:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
function rangeLabel(period: string) {
  const [from, to] = period.slice(6).split("_");
  return `${pretty(from).replace(/ \d{4}$/, "")} – ${pretty(to)}`;
}

function DatePicker({ onCancel, onPick }: { onCancel: () => void; onPick: (from: string, to: string) => void }) {
  const today = new Date();
  const todayIso = iso(today);
  const [from, setFrom] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const shownMonths = [new Date(today.getFullYear(), today.getMonth() - 1, 1), new Date(today.getFullYear(), today.getMonth(), 1)];
  const days = from && to ? Math.round((new Date(to).getTime() - new Date(from).getTime()) / 86400000) + 1 : 0;
  function pick(value: string) {
    if (value > todayIso) return;
    if (!from || (from && to)) {
      setFrom(value);
      setTo(null);
    } else if (value < from) {
      setTo(from);
      setFrom(value);
    } else setTo(value);
  }
  return (
    <div role="dialog" aria-label="Choose dates" className="absolute right-0 top-12 z-30 w-[min(46rem,calc(100vw-2rem))] rounded-2xl border border-forest/10 bg-white p-5 shadow-xl">
      <div className="grid grid-cols-2 gap-3">
        <p className={`rounded-xl border-2 px-4 py-2.5 text-sm text-forest-deep ${!from || to ? "border-forest/10" : "border-forest-deep"}`}>From · {from ? pretty(from) : "pick a day"}</p>
        <p className={`rounded-xl border-2 px-4 py-2.5 text-sm text-forest-deep ${from && !to ? "border-forest-deep" : "border-forest/10"}`}>To · {to ? pretty(to) : "pick a day"}</p>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2">
        {shownMonths.map((first) => {
          const lead = (first.getDay() + 6) % 7;
          const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
          return (
            <div key={first.getMonth()}>
              <p className="text-center font-semibold text-forest-deep">{first.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</p>
              <div className="mt-2 grid grid-cols-7 gap-1 text-center text-sm">
                {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
                  <span key={index} className="font-mono text-[10px] text-forest/50">
                    {day}
                  </span>
                ))}
                {Array.from({ length: lead }, (_, index) => (
                  <span key={`lead-${index}`} />
                ))}
                {Array.from({ length: count }, (_, index) => {
                  const value = iso(new Date(first.getFullYear(), first.getMonth(), index + 1));
                  const future = value > todayIso;
                  const edge = value === from || value === to;
                  const inside = from && to && value > from && value < to;
                  return (
                    <button
                      key={value}
                      type="button"
                      disabled={future}
                      aria-pressed={edge || Boolean(inside)}
                      aria-label={pretty(value)}
                      onClick={() => pick(value)}
                      className={`h-9 rounded-full ${edge ? "bg-forest-deep font-semibold text-cream" : inside ? "rounded-md bg-sage/80 text-forest-deep" : future ? "text-forest/25" : "text-forest-deep hover:bg-forest/[0.06]"}`}
                    >
                      {index + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-forest/10 pt-4">
        <p className="text-sm text-forest/65">{days ? `${days} days · ` : ""}future dates can&rsquo;t be picked</p>
        <div className="flex gap-2">
          <button type="button" onClick={onCancel} className="rounded-full border border-forest/20 px-4 py-2 text-sm font-semibold text-forest-deep">
            Cancel
          </button>
          <button type="button" disabled={!from || !to} onClick={() => from && to && onPick(from, to)} className="rounded-full bg-clay px-4 py-2 text-sm font-semibold text-cream disabled:bg-clay-soft/50">
            Show these dates
          </button>
        </div>
      </div>
    </div>
  );
}

function BigCard({ name, value, note, dark = false, tone }: { name: string; value: string; note: ReactNode; dark?: boolean; tone?: "amber" | "clay" }) {
  return (
    <div className={`rounded-2xl p-5 ${dark ? "bg-forest-deep text-cream" : "border border-forest/10 bg-white"}`}>
      <p className={`${label} ${dark ? "text-clay-soft" : "text-forest/55"}`}>{name}</p>
      <p className={`mt-2 font-display text-3xl ${dark ? "" : tone === "amber" ? "text-clay-soft" : tone === "clay" ? "text-clay" : "text-forest-deep"}`}>{value}</p>
      <p className={`mt-1 text-sm ${dark ? "text-cream/75" : "text-forest/65"}`}>{note}</p>
    </div>
  );
}

function Chart({ months, highlight }: { months: Month[]; highlight?: string }) {
  const ordered = [...months].reverse();
  const top = Math.max(...ordered.map((item) => item.paid), 1);
  const total = months.reduce((sum, item) => sum + item.paid, 0);
  return (
    <section className="rounded-2xl border border-forest/10 bg-white p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold text-forest-deep">Paid to you, by month</h2>
        <p className="text-sm text-forest/60">
          Since {new Date(`${ordered[0]?.key}-01T12:00`).toLocaleDateString("en-GB", { month: "long" })} · ₦{(total / 1_000_000).toFixed(2)}m
        </p>
      </div>
      <div role="img" aria-label={ordered.map((item) => `${item.short} ${naira(item.paid)}`).join(", ")} className="mt-4 flex h-44 items-end gap-3">
        {ordered.map((item) => {
          const on = item.key === highlight;
          return (
            <div key={item.key} className="flex h-full flex-1 flex-col justify-end text-center">
              <span className={`mb-1 text-xs ${on ? "font-semibold text-forest-deep" : "text-forest/55"}`}>{nairaK(item.paid)}</span>
              <span className={`block rounded-t-md ${on ? "bg-forest" : "bg-sage"}`} style={{ height: `${(item.paid / top) * 78}%` }} />
              <span className={`mt-2 text-xs ${on ? "font-semibold text-forest-deep" : "text-forest/60"}`}>{item.short}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Overview({
  data,
  period,
  month,
  offline,
  lastSeen,
  onPeriod,
}: {
  data: ReturnType<typeof useEarnings>;
  period: string;
  month?: Month;
  offline: boolean;
  lastSeen: string;
  onPeriod: (value: string) => void;
}) {
  const { months, ledger, held, bankLabel } = data;
  const bank = bankLabel ?? "your bank";
  const paying = ledger.filter((entry) => entry.status === "paying");
  const payingSum = paying.reduce((sum, entry) => sum + entry.amount, 0);
  const heldSum = held.reduce((sum, order) => sum + order.toYou, 0);
  const asOf = `as of ${lastSeen}`;

  // A closed month, a year, the last 30 days or chosen dates: what came in and what went out.
  if (!month?.open) {
    let paid = 0;
    let orders = 0;
    let sales = 0;
    let fees = 0;
    let note = "";
    let name = "";
    if (month) {
      ({ paid, orders, sales } = month);
      fees = month.commission - month.adjustments;
      note = `8% commission${month.adjustments ? ` · ${month.adjustmentsNote.split(",")[0]}` : ""}`;
      name = month.label.split(" ")[0];
    } else if (period === "year") {
      paid = months.reduce((sum, item) => sum + item.paid, 0);
      orders = months.reduce((sum, item) => sum + item.orders, 0);
      sales = months.reduce((sum, item) => sum + item.sales, 0);
      fees = sales - paid;
      note = "8% commission and refunds";
      name = "this year";
    } else if (period === "30d") {
      ({ paid, orders, sales, fees } = LAST_30);
      note = "8% commission and refunds";
      name = "last 30 days";
    } else {
      const [from, to] = period.slice(6).split("_");
      const inside = ledger.filter((entry) => entry.date >= from && entry.date <= to);
      paid = inside.reduce((sum, entry) => sum + entry.amount, 0);
      orders = inside.filter((entry) => entry.kind === "payout").length;
      sales = inside.reduce((sum, entry) => sum + (entry.gross ?? 0), 0);
      fees = sales - paid;
      note = `${inside.filter((entry) => entry.kind !== "payout").length} refunds and adjustments`;
      name = rangeLabel(period);
    }
    const best = month && month.paid === Math.max(...months.map((item) => item.paid));
    const tops = month?.top ?? months.flatMap((item) => item.top).slice(0, 3);
    return (
      <>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <BigCard dark name={`Paid to you · ${name}`} value={naira(paid)} note={`${orders} orders${best ? " · best month so far" : ""}`} />
          <BigCard name="Sales before fees" value={naira(sales)} note={`${orders} orders`} />
          <BigCard name="Fees and refunds" value={naira(fees)} note={note} />
        </div>
        <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[1fr_22rem]">
          <Chart months={months} highlight={month?.key} />
          <section className="rounded-2xl border border-forest/10 bg-white p-5">
            <p className={`${label} text-forest/55`}>Top pieces{month ? ` in ${month.label.split(" ")[0]}` : ""}</p>
            <ul className="mt-3 space-y-3">
              {tops.map((item) => (
                <li key={item.piece} className="flex items-center gap-3">
                  <span className="relative block h-11 w-11 shrink-0 overflow-hidden rounded-lg">
                    <Image src={item.image} alt="" fill sizes="44px" className="object-cover" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-forest-deep">{item.piece}</span>
                    <span className="block text-xs text-forest/60">{item.orders} orders</span>
                  </span>
                  <span className="font-semibold text-forest-deep">{naira(item.amount)}</span>
                </li>
              ))}
            </ul>
            {month ? (
              <Link href={`/studio/earnings/statement/${month.key}`} className="mt-4 inline-block font-semibold text-clay hover:text-clay-deep">
                Open {month.label.split(" ")[0]} statement <span aria-hidden>&rarr;</span>
              </Link>
            ) : (
              <button type="button" onClick={() => onPeriod(months[0].key)} className="mt-4 font-semibold text-clay hover:text-clay-deep">
                Back to this month <span aria-hidden>&rarr;</span>
              </button>
            )}
          </section>
        </div>
      </>
    );
  }

  const next = [
    ...paying.map((entry) => ({ key: entry.id, image: entry.image ?? "/studio/beads.jpg", title: entry.title, when: "Today", amount: entry.amount })),
    ...held
      .filter((order) => order.now === "delivered" || order.now === "shipped")
      .map((order) => ({
        key: order.id,
        image: order.pieces[0].image,
        title: order.pieces[0].name,
        when: `When ${order.buyer.first} confirms · ${order.confirmsOn ? `by ${order.confirmsOn}` : "after delivery"}`,
        amount: order.toYou,
      })),
    ...held
      .filter((order) => order.now === "ready")
      .map((order) => ({ key: order.id, image: order.pieces[0].image, title: order.pieces[0].name, when: `After ${order.buyer.first}'s delivery`, amount: order.toYou })),
  ].slice(0, 3);

  return (
    <>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <BigCard dark name={`Paid to you · ${month.label.split(" ")[0]}`} value={naira(month.paid)} note={offline ? asOf : `${month.orders} orders · ${bank}`} />
        <BigCard
          name="Paying today"
          value={naira(payingSum)}
          note={offline ? asOf : paying.length ? `${paying[0].title}${paying.length > 1 ? ` and ${paying.length - 1} more` : ""} · confirmed ${paying[0].confirmed?.split(" ").pop() ?? "today"}` : "nothing confirmed yet today"}
        />
        <BigCard
          name="Held until buyers confirm"
          value={naira(heldSum)}
          tone="amber"
          note={offline ? asOf : `${held.length} ${held.length === 1 ? "order" : "orders"}${held.some((order) => order.confirmsOn) ? ` · releases by ${held.find((order) => order.confirmsOn)?.confirmsOn}` : ""}`}
        />
      </div>
      {!offline && (
        <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[1fr_22rem]">
          <Chart months={months} highlight={month.key} />
          <section className="rounded-2xl border border-forest/10 bg-white p-5">
            <p className={`${label} text-forest/55`}>Next payouts</p>
            <ul className="mt-3 space-y-3">
              {next.map((item) => (
                <li key={item.key} className="flex items-center gap-3">
                  <span className="relative block h-11 w-11 shrink-0 overflow-hidden rounded-lg">
                    <Image src={item.image} alt="" fill sizes="44px" className="object-cover" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-forest-deep">{item.title}</span>
                    <span className="block text-xs text-forest/60">{item.when}</span>
                  </span>
                  <span className="font-semibold text-forest-deep">{naira(item.amount)}</span>
                </li>
              ))}
            </ul>
            <Link href="/studio/earnings?tab=held" className="mt-4 inline-block font-semibold text-clay hover:text-clay-deep">
              See everything held <span aria-hidden>&rarr;</span>
            </Link>
          </section>
        </div>
      )}
    </>
  );
}

function Held({ held, demo }: { held: StudioOrder[]; demo: Demo | null }) {
  const [open, setOpen] = useState(false);
  const withCase = demo === "case";
  const heldSum = held.reduce((sum, order) => sum + order.toYou, 0);
  const rows = held.map((order) => ({ order, ...heldLine(order) }));
  return (
    <>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <BigCard name="Held" value={naira(heldSum)} tone="amber" note={`${held.length} ${held.length === 1 ? "order" : "orders"}`} />
        <BigCard name="Frozen for a problem" value={withCase ? "₦38,640" : "₦0"} tone={withCase ? "clay" : undefined} note={withCase ? "1 order · case open" : "none open"} />
      </div>
      <ul className="mt-4 space-y-3">
        {withCase && (
          <HeldRow
            image="/studio/beads.jpg"
            eyebrow="Problem reported · reply by Mon 10 Nov, 18:00"
            tone="clay"
            title="Coral collar, short"
            line={'Tolu Ade · Lagos · reported Sat 8 Nov: "clasp broke on day 2"'}
            amount={38640}
            when="frozen until the case closes"
            href="/studio/orders/FT-20198"
            alert
          />
        )}
        {rows.map(({ order, eyebrow, when }) => (
          <HeldRow
            key={order.id}
            image={order.pieces[0].image}
            eyebrow={eyebrow}
            title={order.pieces.length > 1 ? `${order.buyer.first}'s order · ${order.pieces.length} pieces` : order.pieces[0].name}
            line={`${order.buyer.name} · ${order.buyer.city} · ${order.summary}`}
            amount={order.toYou}
            when={when}
            href={`/studio/orders/${order.id}`}
          />
        ))}
      </ul>
      {withCase ? (
        <>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/studio/messages?c=tolu" className="rounded-full bg-clay px-5 py-3 font-semibold text-cream hover:bg-clay-deep">
              Reply to Tolu
            </Link>
            <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)} className="rounded-full border border-forest/20 bg-white px-5 py-3 font-semibold text-forest-deep hover:border-forest/50">
              What happens next
            </button>
          </div>
          {open && (
            <p className="mt-3 max-w-2xl rounded-2xl border border-forest/10 bg-white px-5 py-3 text-sm text-forest/80">
              Reply by the time shown and agree a fix with Tolu — a repair, a replacement or a part refund. The money stays frozen until the case closes, then whatever is left is paid to you within 24 hours.
              If you can&rsquo;t agree, FITS decides within 2 working days.
            </p>
          )}
        </>
      ) : (
        <p className="mt-4 rounded-2xl border border-clay/30 bg-clay-wash/50 px-5 py-3 text-sm text-forest/80">
          Money is held so buyers can pay upfront with confidence. It&rsquo;s released automatically — you never have to ask for it.
        </p>
      )}
    </>
  );
}

function HeldRow({ image, eyebrow, tone = "amber", title, line, amount, when, href, alert = false }: { image: string; eyebrow: string; tone?: "amber" | "clay"; title: string; line: string; amount: number; when: string; href: string; alert?: boolean }) {
  return (
    <li>
      <Link href={href} className={`flex items-center gap-4 rounded-2xl bg-white p-4 hover:shadow-sm ${alert ? "border border-clay/50" : "border border-forest/10"}`}>
        <span className="relative block h-14 w-14 shrink-0 overflow-hidden rounded-xl">
          <Image src={image} alt="" fill sizes="56px" className="object-cover" />
        </span>
        <span className="min-w-0 flex-1">
          <span className={`${label} block ${tone === "clay" ? "text-clay" : "text-clay-soft"}`}>{eyebrow}</span>
          <span className="block text-lg font-semibold text-forest-deep">{title}</span>
          <span className="block truncate text-sm text-forest/65">{line}</span>
        </span>
        <span className="text-right">
          <span className="block font-display text-xl text-forest-deep">{naira(amount)}</span>
          <span className={`block text-xs ${tone === "clay" ? "text-clay" : "text-forest/60"}`}>{when}</span>
        </span>
      </Link>
    </li>
  );
}

function Payouts({ entries, bank, demo, retried, onRetry }: { entries: Entry[]; bank: string; demo: Demo | null; retried: boolean; onRetry: () => void }) {
  const returned = demo === "returned" && !retried;
  const holiday = demo === "holiday";
  return (
    <>
      {returned && (
        <p role="alert" className="mb-4 rounded-2xl border border-clay/50 bg-clay-wash/60 px-5 py-3 text-sm text-forest/80">
          <strong className="font-semibold text-clay-deep">{naira(entries[0]?.amount ?? 0)} couldn&rsquo;t be paid into {bank}.</strong> The bank said the account is &ldquo;restricted&rdquo;. The money is safe with FITS — fix it and
          we&rsquo;ll send it again straight away.
        </p>
      )}
      {holiday && (
        <p className="mb-4 rounded-2xl border border-clay/40 bg-clay-wash/60 px-5 py-3 text-sm text-forest/80">
          <strong className="font-semibold text-forest-deep">Banks are closed for a public holiday until Wed 12 Nov.</strong> Payouts sent today will land on Wednesday morning. Mobile money isn&rsquo;t affected.
        </p>
      )}
      <Ledger
        entries={returned || holiday ? entries.slice(0, 2) : entries}
        status={(entry, index) =>
          index === 0 && returned ? (
            <span className="text-clay-deep">✕ Returned by bank</span>
          ) : index === 0 && holiday && entry.status === "paying" ? (
            <span className="text-clay-soft">● Sent · lands Wed 12 Nov</span>
          ) : entry.status === "paying" ? (
            <span className="text-clay-soft">● {retried && demo === "returned" ? "Sent again" : "Paying today"}</span>
          ) : (
            <span className="text-forest-deep">✓ Paid · {bank}</span>
          )
        }
        signed={false}
      />
      {returned && (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" onClick={onRetry} className="rounded-full bg-clay px-5 py-3 font-semibold text-cream hover:bg-clay-deep">
              Try {bank.split(" ")[0]} again
            </button>
            <Link href="/studio/payouts/change" className="rounded-full border border-forest/20 bg-white px-5 py-3 font-semibold text-forest-deep hover:border-forest/50">
              Use another account
            </Link>
            <Link href="/studio/help" className="px-2 font-medium text-forest-deep hover:text-clay">
              Ask us for help
            </Link>
          </div>
          <p className="mt-2 text-sm text-forest/60">Your other payouts are paused until this is fixed, so nothing else bounces.</p>
        </>
      )}
    </>
  );
}

function Ledger({ entries, status, signed: withSign = true }: { entries: Entry[]; status: (entry: Entry, index: number) => ReactNode; signed?: boolean }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-forest/10 bg-white">
      <table className="w-full min-w-[44rem] text-left">
        <thead className="bg-sand/60 font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest/55">
          <tr>
            <th className="w-16 px-4 py-3">
              <span className="sr-only">Photo</span>
            </th>
            <th className="py-3 font-bold">What</th>
            <th className="py-3 font-bold">Status</th>
            <th className="py-3 font-bold">Date</th>
            <th className="px-4 py-3 text-right font-bold">To you</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-forest/10">
          {entries.map((entry, index) => (
            <tr key={entry.id} className="hover:bg-forest/[0.02]">
              <td className="px-4 py-3">
                {entry.image ? (
                  <span className="relative block h-11 w-11 overflow-hidden rounded-lg">
                    <Image src={entry.image} alt="" fill sizes="44px" className="object-cover" />
                  </span>
                ) : (
                  <span aria-hidden className={`flex h-11 w-11 items-center justify-center rounded-lg text-lg ${entry.amount < 0 ? "bg-clay-wash text-clay" : "bg-sage text-forest-deep"}`}>
                    {entry.amount < 0 ? "−" : "+"}
                  </span>
                )}
              </td>
              <td className="py-3 pr-4">
                <Link href={`/studio/earnings/${entry.id}`} className="font-semibold text-forest-deep hover:underline">
                  {entry.title}
                </Link>
                <span className="block text-xs text-forest/60">{entry.kind === "payout" && withSign ? `Order payout · ${entry.order ?? entry.id}` : entry.line}</span>
              </td>
              <td className="py-3 pr-4 text-sm">{status(entry, index)}</td>
              <td className="py-3 pr-4 text-sm text-forest/70">{entry.day}</td>
              <td className={`px-4 py-3 text-right font-semibold ${entry.amount < 0 ? "text-clay-deep" : "text-forest-deep"}`}>{withSign ? signed(entry.amount) : naira(entry.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const KIND_FILTERS = [
  { id: "all", label: "All" },
  { id: "payout", label: "Payouts" },
  { id: "refund", label: "Refunds" },
  { id: "adjustment", label: "Adjustments" },
] as const;

function AllMoney({
  entries,
  month,
  csv,
  onCsv,
  onShowAll,
}: {
  entries: Entry[];
  month?: Month;
  csv: { name: string; rows: number; range: string } | null;
  onCsv: (rows: Entry[], range: string, name: string) => void;
  onShowAll: () => void;
}) {
  const [kind, setKind] = useState<(typeof KIND_FILTERS)[number]["id"]>("all");
  const inMonth = month ? entries.filter((entry) => entry.date.startsWith(month.key)) : entries;
  const shown = inMonth.filter((entry) => kind === "all" || entry.kind === kind);
  const monthName = month?.label.split(" ")[0] ?? "this period";
  if (csv)
    return (
      <section className="flex flex-wrap items-center gap-4 rounded-2xl border border-forest/10 bg-white p-5">
        <span aria-hidden className="flex h-16 w-16 items-center justify-center rounded-xl border border-forest/10 bg-sand/60 font-mono font-bold text-forest-deep">
          CSV
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-lg font-semibold text-forest-deep">{csv.name}</p>
          <p className="text-sm text-forest/65">
            {csv.rows} rows · {csv.range} · opens in Excel or Google Sheets
          </p>
          <p className="text-xs text-forest/55">Columns: date, order, buyer country, gross, commission, refunds, paid to you, account</p>
        </div>
        <button type="button" onClick={() => onCsv(inMonth, csv.range, csv.name)} className="rounded-full border border-forest/20 px-4 py-2 text-sm font-semibold text-forest-deep hover:border-forest/50">
          Download again
        </button>
      </section>
    );
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {KIND_FILTERS.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={kind === option.id}
              onClick={() => setKind(option.id)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium ${kind === option.id ? "bg-forest-deep text-cream" : "border border-forest/20 bg-white text-forest hover:border-forest/50"}`}
            >
              {option.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          disabled={inMonth.length === 0}
          onClick={() => onCsv(inMonth, month ? `1–${month.open ? new Date().getDate() : 30} ${monthName}` : "this year", `fits-earnings-${month?.key ?? "2026"}.csv`)}
          className="rounded-full border border-forest/20 bg-white px-4 py-2 text-sm font-semibold text-forest-deep hover:border-forest/50 disabled:opacity-50"
        >
          Download CSV
        </button>
      </div>
      {shown.length === 0 ? (
        <section className="flex flex-col gap-6 rounded-2xl border border-forest/10 bg-white p-6 sm:flex-row sm:items-center sm:p-8">
          <span aria-hidden className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-sage text-4xl text-forest-deep">
            ✓
          </span>
          <div>
            <h2 className="font-display text-2xl text-forest-deep">
              No {kind === "all" ? "money in or out" : KIND_FILTERS.find((item) => item.id === kind)!.label.toLowerCase()} in {monthName}
            </h2>
            <p className="mt-1 text-forest/70">
              {kind === "refund"
                ? `Every buyer in ${monthName} was happy with what arrived. Refunds show here in the month they were paid back.`
                : "Entries show here in the month the money moved."}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button type="button" onClick={() => setKind("all")} className="rounded-full border border-forest/20 px-4 py-2 text-sm font-semibold text-forest-deep hover:border-forest/50">
                Show everything
              </button>
              <button type="button" onClick={onShowAll} className="rounded-full border border-forest/20 px-4 py-2 text-sm font-semibold text-forest-deep hover:border-forest/50">
                Pick another month
              </button>
            </div>
          </div>
        </section>
      ) : (
        <Ledger
          entries={shown}
          status={(entry) =>
            entry.status === "paying" ? (
              <span className="text-clay-soft">● Paying today</span>
            ) : entry.status === "taken" ? (
              <span className="text-clay-deep">Taken from this payout</span>
            ) : entry.status === "added" ? (
              <span className="text-forest-deep">Added to next payout</span>
            ) : (
              <span className="text-forest-deep">✓ Paid</span>
            )
          }
        />
      )}
    </>
  );
}

function Statements({ months, onCsv, onYear }: { months: Month[]; onCsv: (month: Month) => void; onYear: () => void }) {
  return (
    <>
      <ul className="divide-y divide-forest/10 rounded-2xl border border-forest/10 bg-white">
        {months.map((item) => (
          <li key={item.key} className="flex flex-wrap items-center gap-4 px-5 py-4">
            <div className="min-w-[11rem] flex-1">
              <p className="font-semibold text-forest-deep">{item.label}</p>
              <p className="text-xs text-forest/60">{item.open ? "In progress — finalised on 1 Dec" : "Emailed on the 1st"}</p>
            </div>
            <span className="w-24 text-sm text-forest/75">{item.orders} orders</span>
            <span className="w-28 font-semibold text-forest-deep">{naira(item.paid)}</span>
            <span className="flex w-40 justify-end gap-4 text-sm font-medium">
              {item.open ? (
                <span className="text-forest/50">Not ready yet</span>
              ) : (
                <>
                  <Link href={`/studio/earnings/statement/${item.key}`} className="text-forest-deep hover:text-clay">
                    View
                  </Link>
                  <Link href={`/studio/earnings/statement/${item.key}?print=1`} className="text-forest-deep hover:text-clay">
                    PDF
                  </Link>
                  <button type="button" onClick={() => onCsv(item)} className="text-forest-deep hover:text-clay">
                    CSV
                  </button>
                </>
              )}
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button type="button" onClick={onYear} className="rounded-full border border-forest/20 bg-white px-4 py-2 text-sm font-semibold text-forest-deep hover:border-forest/50">
          Download the whole year
        </button>
        <p className="text-sm text-forest/65">Statements show gross sales, commission and refunds — the figures you&rsquo;d need for tax.</p>
      </div>
    </>
  );
}

function Checking({ current, held, bank, frozen, onFreeze }: { current?: Month; held: StudioOrder[]; bank: string; frozen: boolean; onFreeze: () => void }) {
  const changedAt = new Date(Date.now() - 2 * 3600000);
  const at = (date: Date) => date.toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).replace(",", "");
  return (
    <>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <BigCard dark name={`Paid to you · ${current?.label.split(" ")[0] ?? ""}`} value={naira((current?.paid ?? 0) - 77280)} note={`${(current?.orders ?? 1) - 1} orders`} />
        <BigCard name="Paused for a check" value="₦77,280" tone="amber" note="pays once confirmed" />
        <BigCard name="Held" value={naira(held.reduce((sum, order) => sum + order.toYou, 0))} tone="amber" note={`${held.length} orders`} />
      </div>
      <section className="mt-5 rounded-2xl border border-forest/10 bg-white p-5">
        <ol className="space-y-2.5">
          {[
            { text: `Account changed to ${bank}`, when: at(changedAt), done: true },
            { text: `Name check with ${bank.split(" ")[0]}`, when: frozen ? "Stopped" : "In progress", done: false },
            { text: "Payouts resume", when: frozen ? "After a call with FITS" : `Expected by ${at(new Date(changedAt.getTime() + 86400000))}`, done: false },
          ].map((step) => (
            <li key={step.text} className="flex items-center gap-3">
              <span aria-hidden className={`h-3 w-3 rounded-full ${step.done ? "bg-forest" : "border-2 border-forest/30"}`} />
              <span className={`flex-1 ${step.done ? "text-forest-deep" : "text-forest/70"}`}>{step.text}</span>
              <span className="text-sm text-forest/60">{step.when}</span>
            </li>
          ))}
        </ol>
        <div className="mt-4 flex flex-wrap gap-5 text-sm font-medium">
          {frozen ? (
            <span className="text-clay-deep">Payouts frozen — we&rsquo;ll call the number on your account within the hour.</span>
          ) : (
            <button type="button" onClick={onFreeze} className="text-clay hover:text-clay-deep">
              I didn&rsquo;t make this change
            </button>
          )}
          <Link href="/studio/help" className="text-forest-deep hover:text-clay">
            Contact support
          </Link>
        </div>
      </section>
    </>
  );
}

function FirstPayoutExplainer({ bank }: { bank: string }) {
  const steps = [
    ["A buyer pays", "FITS holds the money so neither of you is at risk"],
    ["You make and ship it", "We book and pay the courier"],
    ["The buyer confirms it arrived", "Or 7 days pass with no problem reported"],
    ["You're paid within 24 hours", `To ${bank}, less the 8% jewellery commission`],
  ];
  return (
    <section className="mt-1 flex flex-col gap-8 rounded-2xl border border-forest/10 bg-white p-6 sm:p-10 lg:flex-row lg:items-start lg:justify-between">
      <div>
        <h2 className="font-display text-3xl text-forest-deep">Your first payout will show up here</h2>
        <p className="mt-2 text-forest/70">There&rsquo;s nothing to withdraw or request — FITS pays you automatically.</p>
        <ol className="mt-6 space-y-4">
          {steps.map(([title, sub], index) => (
            <li key={title} className="flex items-center gap-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-forest-deep text-sm font-semibold text-cream">{index + 1}</span>
              <span>
                <span className="block font-semibold text-forest-deep">{title}</span>
                <span className="block text-sm text-forest/65">{sub}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
      <div className="grid w-full gap-3 lg:w-72">
        <Link href="/studio/products?new=1" className="rounded-full bg-clay px-5 py-3 text-center font-semibold text-cream hover:bg-clay-deep">
          Add a piece
        </Link>
        <Link href="/studio/payouts" className="rounded-full border border-forest/20 px-5 py-3 text-center font-semibold text-forest-deep hover:border-forest/50">
          Check payout details
        </Link>
      </div>
    </section>
  );
}

function FirstPayout({ bank, onShare }: { bank: string; onShare: () => void }) {
  return (
    <section className="flex flex-col gap-6 rounded-2xl border border-forest/10 bg-white p-6 sm:flex-row sm:items-center sm:p-10">
      <span aria-hidden className="flex h-32 w-32 shrink-0 items-center justify-center rounded-full bg-sage text-5xl text-forest-deep">
        ✓
      </span>
      <div>
        <p className={`${label} text-forest-deep`}>Your first payout</p>
        <h2 className="mt-1 font-display text-3xl text-forest-deep">₦22,080 is in your {bank.split(" ")[0]} account</h2>
        <p className="mt-2 text-forest/70">From Amara Obi&rsquo;s order for the brass and bead cuff. Every payout from now on happens the same way — automatically.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/studio/earnings/FT-20109" className="rounded-full bg-forest-deep px-5 py-3 font-semibold text-cream">
            See the receipt
          </Link>
          <button type="button" onClick={onShare} className="rounded-full border border-forest/20 px-5 py-3 font-semibold text-forest-deep hover:border-forest/50">
            Share my shop link
          </button>
        </div>
      </div>
    </section>
  );
}

function Skeleton() {
  return (
    <div aria-hidden>
      <p className="sr-only" role="status">
        Loading your earnings
      </p>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[0, 1, 2].map((key) => (
          <div key={key} className="animate-pulse space-y-3 rounded-2xl border border-forest/10 bg-white p-5">
            <div className="h-3 w-1/3 rounded bg-sand/80" />
            <div className="h-7 w-1/2 rounded bg-sand/80" />
            <div className="h-3 w-2/5 rounded bg-sand/80" />
          </div>
        ))}
      </div>
      <div className="mt-5 flex h-56 animate-pulse items-end gap-4 rounded-2xl border border-forest/10 bg-white p-5">
        {[30, 45, 60, 70, 88, 78].map((height, index) => (
          <span key={index} className="flex-1 rounded-t-md bg-sand/80" style={{ height: `${height}%` }} />
        ))}
      </div>
    </div>
  );
}
