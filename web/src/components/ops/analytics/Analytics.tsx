"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef } from "react";

import OpsShell, { opsToast } from "@/components/ops/OpsShell";
import { AnalyticsHeader, useRange } from "@/components/ops/analytics/AnalyticsHeader";
import { abroadTone, BarRow, Change, LineChart, Panel, SkeletonCard, StatCard } from "@/components/ops/analytics/charts";
import { useAnalytics, type ExportRecord } from "@/components/ops/analytics/useAnalytics";
import { useDelivery } from "@/components/ops/delivery/useDelivery";
import { useDisputes } from "@/components/ops/disputes/useDisputes";
import { useModerate } from "@/components/ops/moderate/useModerate";
import { useVerify } from "@/components/ops/verify/useVerify";
import { btn, Callout, monoLabel, opsCard, useLoading } from "@/components/ops/ui";
import {
  ALERT,
  BECOMING,
  before,
  BUYER_STATS,
  CATEGORIES,
  CHANGED_MOST,
  COHORTS,
  COUNTRIES,
  CREATOR_STATS_TOP,
  dayLabel,
  DIASPORA,
  FORMAT_LABEL,
  FUNNEL,
  FUNNEL_STEPS,
  GMV_PER_DAY,
  hourly,
  LAUNCH_LABEL,
  METRIC_HELP,
  noDataTitle,
  OPS_TARGETS,
  overview,
  PAY_MIX,
  series,
  short$,
  spanLabel,
  statValue,
  TOP_CREATORS,
  weightFor,
  type MetricKey,
  type Range,
  type Segment,
} from "@/data/analytics";
import { useDismiss } from "@/lib/use-dismiss";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "sales", label: "Sales" },
  { id: "buyers", label: "Buyers" },
  { id: "creators", label: "Creators" },
  { id: "funnel", label: "Funnel" },
  { id: "operations", label: "Operations" },
] as const;
type Tab = (typeof TABS)[number]["id"];

/** Five dates (or hours) under a chart. */
export function axisFor(range: Range) {
  if (range.start.getTime() === range.end.getTime()) return ["00:00", "06:00", "12:00", "18:00", "23:00"];
  const span = range.end.getTime() - range.start.getTime();
  return [0, 0.25, 0.5, 0.75, 1].map((at) => dayLabel(new Date(range.start.getTime() + span * at)));
}

/** The range's daily points, or hourly for a single day. */
export function pointsFor(range: Range, perDay: number, seed = 0) {
  return range.start.getTime() === range.end.getTime() ? hourly(perDay) : series(range.start, range.end, perDay, seed);
}

const chartName = (range: Range) => range.month ?? range.hint;

/** /admin/analytics — `?tab=`, `?range=` or `?from=&to=`, `?compare=1`, `?metric=`, `?export=open|ready`, `?segment=`, `?demo=loading|delayed`. */
export default function Analytics() {
  const { range, params, hrefWith } = useRange();
  const router = useRouter();
  const demo = params.get("demo");
  const loading = useLoading(demo);
  const analytics = useAnalytics();
  const tabParam = params.get("tab") as Tab | null;
  const tab: Tab = tabParam && TABS.some((entry) => entry.id === tabParam) ? tabParam : "overview";
  const empty = before(range);
  const delayed = demo === "delayed";
  const metric = params.get("metric") as MetricKey | null;
  const ready = params.get("export") === "ready" && analytics.lastExport;

  const sub = loading ? (
    "Loading…"
  ) : empty ? (
    `FITS launched on ${LAUNCH_LABEL}`
  ) : delayed ? (
    <span className="text-clay-deep">Last full update 07:10 · Stripe data delayed</span>
  ) : (
    "Updated 4 minutes ago · all amounts in naira at the day's rate"
  );

  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        {delayed && !loading && (
          <div className="mb-5">
            <Callout>
              <strong className="font-semibold text-clay-deep">Payment data is 3 hours behind.</strong> Stripe&apos;s reports are delayed, so £ and $ orders since 07:10 aren&apos;t counted yet. Naira orders are up to date. This clears on its own — nothing is lost.
            </Callout>
          </div>
        )}
        <AnalyticsHeader title="Analytics" sub={<p role="status">{sub}</p>} compare={!empty && !delayed} />

        <nav aria-label="Analytics sections" className="mt-6 overflow-x-auto border-b border-forest/10">
          <ul className="flex min-w-max gap-6">
            {TABS.map((entry) => (
              <li key={entry.id}>
                <Link
                  href={hrefWith({ tab: entry.id === "overview" ? null : entry.id, metric: null, export: null, segment: null })}
                  replace
                  scroll={false}
                  aria-current={tab === entry.id ? "page" : undefined}
                  className={`-mb-px block border-b-2 pb-2.5 font-semibold ${tab === entry.id ? "border-clay text-forest-deep" : "border-transparent text-forest/55 hover:text-forest-deep"}`}
                >
                  {entry.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {ready && <ExportReady record={analytics.lastExport!} close={() => router.replace(hrefWith({ export: null }), { scroll: false })} />}

        {loading ? (
          <Loading />
        ) : empty ? (
          <NoData range={range} hrefWith={hrefWith} />
        ) : tab === "sales" ? (
          <Sales range={range} />
        ) : tab === "buyers" ? (
          <Buyers range={range} />
        ) : tab === "creators" ? (
          <Creators range={range} />
        ) : tab === "funnel" ? (
          <Funnel range={range} segment={(params.get("segment") as Segment) ?? "everyone"} hrefWith={hrefWith} />
        ) : tab === "operations" ? (
          <Operations range={range} />
        ) : (
          <Overview range={range} compare={params.get("compare") === "1" && !delayed} delayed={delayed} metric={metric && METRIC_HELP[metric] ? metric : null} hrefWith={hrefWith} explained={Boolean(analytics.explained)} />
        )}
      </div>
    </OpsShell>
  );
}

function Loading() {
  return (
    <div className="mt-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }, (_, index) => (
          <SkeletonCard key={index} lines={1} />
        ))}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <SkeletonCard tall lines={0} />
        <SkeletonCard tall={false} lines={5} />
      </div>
    </div>
  );
}

function NoData({ range, hrefWith }: { range: Range; hrefWith: (changes: Record<string, string | null>) => string }) {
  return (
    <section className={`${opsCard} mt-4 flex flex-col gap-6 p-8 sm:flex-row sm:items-center`}>
      <span aria-hidden className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-sand">
        <svg viewBox="0 0 48 24" className="h-8 w-14 text-forest/40">
          <path d="M2 20 L14 12 L22 16 L36 4 L46 8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <div>
        <h2 className="font-display text-2xl text-forest-deep">{noDataTitle(range)}</h2>
        <p className="mt-1 text-forest/70">FITS opened to buyers on {LAUNCH_LABEL}, so there are no orders before then.</p>
        <p className="mt-4 flex flex-wrap gap-2">
          <Link href={hrefWith({ range: "all", from: null, to: null })} replace className={btn.dark}>
            Show since launch
          </Link>
          <Link href={hrefWith({ range: "30d", from: null, to: null })} replace className={btn.ghost}>
            Last 30 days
          </Link>
        </p>
      </div>
    </section>
  );
}

function ExportReady({ record, close }: { record: ExportRecord; close: () => void }) {
  const span = spanLabel(new Date(record.start), new Date(record.end));
  const year = new Date(record.end).getFullYear();
  const ext = record.format === "csv" ? "csv" : "pdf";
  const pages = Math.ceil(record.sections.length * 1.5);
  const size = (record.sections.length * 0.3).toFixed(1);
  const what = record.format === "csv" ? `${record.sections.length} sections · ${record.sections.length} tables` : `${record.sections.length} sections · ${pages} pages${record.format === "both" ? " + CSV" : ""}`;
  function copy() {
    const url = new URL(window.location.href);
    url.searchParams.delete("export");
    const link = url.toString();
    navigator.clipboard?.writeText(link).catch(() => undefined);
    opsToast("Link copied — anyone on the team can open it");
  }
  return (
    <section className={`${opsCard} relative mt-4 flex flex-wrap items-center gap-4 p-4 sm:p-5`} aria-label="Report ready">
      <span aria-hidden className="flex h-16 w-14 shrink-0 items-center justify-center rounded-lg border border-clay/20 bg-clay-wash/40 font-semibold text-clay-deep">
        {ext.toUpperCase()}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-forest-deep">
          FITS report · {span} {year}.{ext}
        </p>
        <p className="text-sm text-forest/70">
          {what} · {size} MB · {FORMAT_LABEL[record.format]} · saved to Team reports
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => opsToast("Report downloaded")} className={`${btn.ghost} py-2 text-sm`}>
          Download again
        </button>
        <button type="button" onClick={copy} className={`${btn.dark} py-2 text-sm`}>
          Copy link for the team
        </button>
        <button type="button" onClick={close} className="px-2 text-forest/60 hover:text-forest-deep" aria-label="Close">
          ✕
        </button>
      </div>
    </section>
  );
}

function Overview({ range, compare, delayed, metric, hrefWith, explained }: { range: Range; compare: boolean; delayed: boolean; metric: MetricKey | null; hrefWith: (changes: Record<string, string | null>, path?: string) => string; explained: boolean }) {
  const router = useRouter();
  const stats = overview(range);
  const weight = weightFor(range.start, range.end);
  const points = pointsFor(range, GMV_PER_DAY);
  const previous = compare && range.vs ? pointsFor({ ...range, start: range.prevStart, end: range.prevEnd }, GMV_PER_DAY, 1).slice(0, points.length) : undefined;
  const showAlert = !explained && ALERT.at >= range.start && ALERT.at <= range.end;
  const changedMost = compare && range.key === "last-month";
  const prevName = range.key === "last-month" ? (range.vs ?? "") : "Before";
  const panelRef = useRef<HTMLDivElement>(null);
  const closeHelp = () => router.replace(hrefWith({ metric: null }), { scroll: false });
  useDismiss(panelRef, Boolean(metric), closeHelp);
  const help = metric ? METRIC_HELP[metric] : null;
  return (
    <div className="relative">
      {showAlert && !delayed && (
        <div className="mt-4">
          <Callout>
            <strong className="font-semibold text-clay-deep">{ALERT.title}.</strong> Matches a Paystack outage.{" "}
            <Link href={`/admin/analytics/alerts/${ALERT.slug}`} className="font-semibold text-forest-deep underline underline-offset-2">
              See the alert
            </Link>
          </Callout>
        </div>
      )}
      <div className={`transition-opacity ${help ? "opacity-50" : ""}`}>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {stats.map((stat) => (
            <StatCard key={stat.key} label={stat.label} value={`${statValue(stat.value, stat.kind)}${delayed && stat.partial ? "*" : ""}`} onHelp={() => router.replace(hrefWith({ metric: stat.key }), { scroll: false })}>
              {delayed ? (
                stat.partial && <p className="mt-1 text-[13px] text-forest-deep">partial today</p>
              ) : stat.change === null ? (
                <p className="mt-1 text-[13px] text-forest/60">{range.key === "all" ? "since launch" : "first period"}</p>
              ) : (
                <>
                  <Change up={stat.change >= 0} bad={stat.change < 0}>
                    {Math.abs(stat.change)}%{stat.extra ? ` · ${stat.extra}` : ` vs ${range.vs}`}
                  </Change>
                  {compare && stat.before !== null && (
                    <p className="mt-1 text-[13px] text-forest/60">
                      {range.key === "last-month" ? range.vs : "Before"}: {statValue(stat.before, stat.kind)}
                    </p>
                  )}
                </>
              )}
            </StatCard>
          ))}
        </div>
        {delayed && <p className="mt-3 text-sm text-forest/70">* Doesn&apos;t yet include £ and $ orders after 07:10 today.</p>}

        <div className="mt-4 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <Panel
            title="GMV per day"
            aside={
              previous ? (
                <span className="flex gap-5">
                  <span className="flex items-center gap-2">
                    <span aria-hidden className="h-0.5 w-4 bg-forest-deep" />
                    {chartName(range)}
                  </span>
                  <span className="flex items-center gap-2">
                    <span aria-hidden className="h-0 w-4 border-t-2 border-dotted border-[#D99A6C]" />
                    {prevName}
                  </span>
                </span>
              ) : (
                chartName(range)
              )
            }
          >
            <LineChart points={points} compare={previous} axis={axisFor(range)} label={`GMV per day, ${rangeLabel(range)}: from ${short$(points[0].value)} to ${short$(points[points.length - 1].value)}`} />
          </Panel>
          {changedMost ? (
            <Panel title="What changed most">
              <ul className="mt-3 space-y-3 text-[15px]">
                {CHANGED_MOST.map((item) => (
                  <li key={item.what} className="text-forest-deep">
                    <strong className={`font-semibold ${item.up ? "" : "text-clay-deep"}`}>
                      <span aria-hidden>{item.up ? "▲" : "▼"}</span> {item.what}
                    </strong>{" "}
                    — {item.why}
                  </li>
                ))}
              </ul>
            </Panel>
          ) : (
            <Panel title="GMV by category">
              <ul className="mt-2">
                {CATEGORIES.slice(0, 5).map((category) => (
                  <BarRow key={category.slug} label={category.name} value={`${short$(category.gmv * weight)} · ${category.share}%`} share={(category.share / CATEGORIES[0].share) * 100} href={hrefWith({ compare: null, metric: null, export: null }, `/admin/analytics/sales/${category.slug}`)} />
                ))}
              </ul>
            </Panel>
          )}
        </div>
      </div>
      {help && (
        <div ref={panelRef} role="dialog" aria-labelledby="metric-title" className="absolute right-0 top-2 z-20 w-[27rem] max-w-full rounded-2xl border border-forest/10 bg-white p-5 shadow-xl sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <h2 id="metric-title" className="font-display text-xl text-forest-deep">
              {help.title}
            </h2>
            <button type="button" onClick={closeHelp} aria-label="Close" className="text-forest/60 hover:text-forest-deep">
              ✕
            </button>
          </div>
          <p className="mt-1 text-forest-deep">{help.line}</p>
          <h3 className={`${monoLabel} mt-4`}>Counts</h3>
          <ul className="mt-1.5 space-y-1 text-[15px] text-forest-deep">
            {help.counts.map((line) => (
              <li key={line}>
                <span aria-hidden>✓ </span>
                {line}
              </li>
            ))}
          </ul>
          <h3 className={`${monoLabel} mt-4`}>Doesn&apos;t count</h3>
          <ul className="mt-1.5 space-y-1 text-[15px] text-forest-deep">
            {help.not.map((line) => (
              <li key={line}>
                <span aria-hidden>✕ </span>
                {line}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-forest/70">{help.foot}</p>
        </div>
      )}
    </div>
  );
}

const rangeLabel = (range: Range) => (range.month ? range.month : spanLabel(range.start, range.end));

function Sales({ range }: { range: Range }) {
  const weight = weightFor(range.start, range.end);
  const { hrefWith } = useRange();
  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      <Panel title="GMV by category">
        <ul className="mt-2">
          {CATEGORIES.map((category) => (
            <BarRow key={category.slug} label={category.name} value={`${short$(category.gmv * weight)} · ${category.share}%`} share={(category.share / CATEGORIES[0].share) * 100} href={hrefWith({ tab: null, compare: null, export: null }, `/admin/analytics/sales/${category.slug}`)} />
          ))}
        </ul>
      </Panel>
      <Panel title="GMV by buyer country">
        <ul className="mt-2">
          {COUNTRIES.map((country) => (
            <BarRow key={country.name} flag={country.flag} label={country.name} value={`${short$(country.gmv * weight)} · ${country.share}%`} share={(country.share / COUNTRIES[0].share) * 100} tone={country.home ? "bg-forest-deep" : abroadTone} />
          ))}
        </ul>
      </Panel>
      <Panel title="How buyers pay">
        <div aria-hidden className="mt-4 flex h-3.5 overflow-hidden rounded-full">
          {PAY_MIX.map((pay) => (
            <span key={pay.label} className={pay.tone} style={{ width: `${pay.share}%` }} />
          ))}
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-forest-deep">
          {PAY_MIX.map((pay) => (
            <li key={pay.label} className="flex items-center gap-1.5">
              <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${pay.tone}`} />
              {pay.label} {pay.share}%
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title="Diaspora share of GMV">
        <p className="mt-2 font-display text-4xl text-forest-deep">{DIASPORA.share}%</p>
        <p className="mt-1 text-forest/70">
          Up from {DIASPORA.before}% in October · avg order {short$(DIASPORA.aov)}, {DIASPORA.times}× Nigeria
        </p>
      </Panel>
    </div>
  );
}

/** Buyers, creators and the funnel are monthly reports: they show the last full month. */
function MonthNote({ range }: { range: Range }) {
  if (range.key === "last-month" || range.month === "November") return null;
  return <p className="mt-4 text-sm text-forest/70">These are monthly figures, so they show November — the last full month — whatever dates are picked.</p>;
}

function Buyers({ range }: { range: Range }) {
  const columns = Math.max(...COHORTS.map((row) => row.values.length));
  return (
    <>
      <MonthNote range={range} />
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {BUYER_STATS.map((stat) => (
          <StatCard key={stat.label} label={stat.label} value={stat.value}>
            <Change up>{stat.change}</Change>
          </StatCard>
        ))}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-[1.45fr_1fr]">
        <Panel title="Who comes back · by first-order month">
          <p className="text-sm text-forest/70">% of each month&apos;s new buyers who ordered again. FITS opened in August.</p>
          <div className="relative mt-4 overflow-x-auto">
            <table className="w-full min-w-[26rem] border-separate border-spacing-1.5 text-center text-sm">
              <thead>
                <tr>
                  <th scope="col" className="w-12">
                    <span className="sr-only">First order</span>
                  </th>
                  {Array.from({ length: columns }, (_, index) => (
                    <th key={index} scope="col" className={`${monoLabel} font-normal`}>
                      <abbr title={index ? `${index} month${index > 1 ? "s" : ""} later` : "First month"} className="no-underline">
                        M{index}
                      </abbr>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {COHORTS.map((row) => (
                  <tr key={row.month}>
                    <th scope="row" className="text-left font-normal text-forest-deep">
                      {row.month}
                    </th>
                    {Array.from({ length: columns }, (_, index) => {
                      const value = row.values[index];
                      return (
                        <td key={index} className={`h-10 rounded-md ${value === undefined ? "bg-forest/[0.03]" : value === 100 ? "bg-forest-deep font-semibold text-cream" : "bg-[#BDC8C1] font-semibold text-forest-deep"}`}>
                          {value === undefined ? <span className="sr-only">not yet</span> : `${value}%`}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Buyers by country">
          <ul className="mt-2">
            {COUNTRIES.map((country) => (
              <BarRow key={country.name} flag={country.home || country.name !== "Ghana and others" ? country.flag : undefined} label={country.name === "Ghana and others" ? "Other" : country.name} value={country.buyers.toLocaleString("en-NG")} share={(country.buyers / COUNTRIES[0].buyers) * 100} tone={country.home ? "bg-forest-deep" : abroadTone} />
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}

function Creators({ range }: { range: Range }) {
  const top = BECOMING[0].value;
  const fee = BECOMING[1].value;
  return (
    <>
      <MonthNote range={range} />
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {CREATOR_STATS_TOP.map((stat) => (
          <StatCard key={stat.label} label={stat.label} value={stat.value}>
            <Change up={stat.up} bad={!stat.up}>
              {stat.change}
            </Change>
          </StatCard>
        ))}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-[1.45fr_1fr]">
        <section className={`${opsCard} relative min-w-0 overflow-x-auto`}>
          <h2 className="px-4 pt-4 font-display text-lg text-forest-deep sm:px-5">Top creators · November</h2>
          <table className="mt-2 w-full min-w-[36rem] text-left text-[15px]">
            <thead>
              <tr>
                <th scope="col" className={`${monoLabel} w-10 py-2 pl-4 sm:pl-5`}>
                  #
                </th>
                {["Creator", "GMV", "Orders", "Rating"].map((head) => (
                  <th key={head} scope="col" className={`${monoLabel} py-2 pr-4`}>
                    {head}
                  </th>
                ))}
                <th className="pr-4">
                  <span className="sr-only">Change</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {TOP_CREATORS.map((creator, index) => (
                <tr key={creator.id} className="border-t border-forest/10">
                  <td className="py-3 pl-4 text-sm text-forest/60 sm:pl-5">{index + 1}</td>
                  <td className="py-3 pr-4">
                    <Link href={`/admin/analytics/creators/${creator.id}`} className="flex items-center gap-3 font-semibold text-forest-deep hover:underline">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={creator.avatar} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
                      {creator.name}
                    </Link>
                  </td>
                  <td className="py-3 pr-4 font-semibold text-forest-deep">{short$(creator.gmv)}</td>
                  <td className="py-3 pr-4 text-forest-deep">{creator.orders}</td>
                  <td className="py-3 pr-4 text-forest-deep">{creator.rating}</td>
                  <td className="py-3 pr-4">
                    <span className={`whitespace-nowrap rounded-md px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em] ${creator.change < 0 ? "bg-clay-wash text-clay-deep" : "bg-sage text-forest-deep"}`}>
                      {creator.newTop ? `New top ${index + 1}` : `${creator.change > 0 ? "+" : "−"}${Math.abs(creator.change)}%`}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <Panel title="Becoming a creator · November">
          <ul className="mt-2">
            {BECOMING.map((step) => (
              <BarRow key={step.label} label={step.label} value={String(step.value)} share={(step.value / top) * 100} />
            ))}
          </ul>
          <p className="mt-2 text-sm text-clay-deep">Biggest drop: paying the fee ({Math.round((1 - fee / top) * 100)}% leave)</p>
        </Panel>
      </div>
    </>
  );
}

function Funnel({ range, segment, hrefWith }: { range: Range; segment: Segment; hrefWith: (changes: Record<string, string | null>) => string }) {
  const data = FUNNEL[segment] ?? FUNNEL.everyone;
  const max = data.values[0];
  const tones = ["bg-forest-deep", "bg-[#6E857A]", "bg-[#9AA9A0]", "bg-[#9AA9A0]", "bg-[#9AA9A0]"];
  return (
    <>
      <MonthNote range={range} />
      <section className={`${opsCard} mt-4 p-4 sm:p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg text-forest-deep">Visits to paid orders · November</h2>
          <div role="group" aria-label="Who" className="flex gap-2">
            {(["everyone", "nigeria", "abroad"] as Segment[]).map((key) => (
              <Link key={key} href={hrefWith({ segment: key === "everyone" ? null : key })} replace scroll={false} aria-pressed={segment === key} className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${segment === key ? "bg-forest-deep text-cream" : "border border-forest/15 bg-white text-forest-deep hover:border-forest/40"}`}>
                {key === "everyone" ? "Everyone" : key === "nigeria" ? "Nigeria" : "Abroad"}
              </Link>
            ))}
          </div>
        </div>
        <ol className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-5">
          {FUNNEL_STEPS.map((step, index) => {
            const value = data.values[index];
            const left = index ? Math.round((1 - value / data.values[index - 1]) * 100) : null;
            return (
              <li key={step}>
                <p className="text-sm font-semibold text-forest-deep">{step}</p>
                <div aria-hidden className="mt-2 flex h-36 items-end overflow-hidden rounded-md bg-forest/[0.04] sm:h-52">
                  <span className={`block w-full rounded-t-md ${tones[index]}`} style={{ height: `${Math.max(5, (value / max) * 100)}%` }} />
                </div>
                <p className="mt-2 font-display text-xl text-forest-deep">{value.toLocaleString("en-NG")}</p>
                <p className={`text-sm ${left === null ? "text-forest/50" : "text-clay-deep"}`}>{left === null ? "—" : `${left}% left`}</p>
              </li>
            );
          })}
        </ol>
      </section>
      <div className="mt-4">
        <Callout>
          <strong className="font-semibold text-forest-deep">{data.lead}</strong> {data.line}
        </Callout>
      </div>
    </>
  );
}

function Operations({ range }: { range: Range }) {
  const delivery = useDelivery();
  const disputes = useDisputes();
  const verify = useVerify();
  const moderate = useModerate();
  const points = pointsFor(range, 94, 3).map((point, index, list) => ({ value: 92.6 + (index / Math.max(1, list.length - 1)) * 3 + (index % 2 ? -0.25 : 0.25) }));
  const t = OPS_TARGETS;
  return (
    <>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label="On-time delivery" value={t.onTime.value} target={t.onTime.target} valueTone="text-clay-deep" href="/admin/delivery">
          <p className="mt-1 text-sm text-forest/70">{delivery.ready ? `${delivery.counts.late} late now · see Delivery windows` : "see Delivery windows"}</p>
        </StatCard>
        <StatCard label="Dispute rate" value={t.dispute.value} target={t.dispute.target} href="/admin/disputes">
          <p className="mt-1 text-sm text-forest/70">{t.dispute.line}</p>
        </StatCard>
        <StatCard label="Verification · median" value={t.verification.value} target={t.verification.target} href="/admin/verification">
          <p className="mt-1 text-sm text-forest/70">{verify.total} waiting now</p>
        </StatCard>
        <StatCard label="Moderation · median" value={t.moderation.value} target={t.moderation.target} href="/admin/moderation">
          <p className="mt-1 text-sm text-forest/70">{moderate.counts.all} waiting now</p>
        </StatCard>
        <StatCard label="Mediator ruling · median" value={t.mediator.value} target={t.mediator.target} href="/admin/disputes?show=mediator">
          <p className="mt-1 text-sm text-forest/70">{disputes.counts.mediator} waiting</p>
        </StatCard>
        <StatCard label="Creator reply · 48h" value={t.reply.value} target={t.reply.target} valueTone="text-clay-deep" href="/admin/disputes?show=creator">
          <p className="mt-1 text-sm text-forest/70">{t.reply.line}</p>
        </StatCard>
      </div>
      <div className="mt-4">
        <Panel title="On-time delivery per day" aside={chartName(range)}>
          <LineChart points={points} axis={axisFor(range)} label={`On-time delivery per day, ${rangeLabel(range)}: rising from about 93% to 95%`} />
        </Panel>
      </div>
    </>
  );
}

