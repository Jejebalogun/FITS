"use client";

import Link from "next/link";
import { notFound, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import OpsShell, { opsFlash, opsToast } from "@/components/ops/OpsShell";
import { axisFor, pointsFor } from "@/components/ops/analytics/Analytics";
import { AnalyticsHeader, useRange } from "@/components/ops/analytics/AnalyticsHeader";
import { abroadTone, BarRow, Change, LineChart, Panel, StatCard } from "@/components/ops/analytics/charts";
import { useAnalytics } from "@/components/ops/analytics/useAnalytics";
import { useMe } from "@/components/ops/disputes/DisputeCase";
import { useDisputes } from "@/components/ops/disputes/useDisputes";
import { btn, Callout, monoLabel, opsCard, RadioCards } from "@/components/ops/ui";
import {
  abroadOf,
  ALERT,
  ALERT_DIP,
  alertSeries,
  before,
  CATEGORIES,
  GMV_PER_DAY,
  OFTEN,
  onTimeOf,
  paidOut,
  RECIPIENTS,
  SCHEDULE_SECTIONS,
  scheduleLine,
  short$,
  TEAM_PICKS,
  TOP_CREATORS,
  weightFor,
  type Often,
  type Schedule,
} from "@/data/analytics";

/** /admin/analytics/sales/[category] — one category, for the picked dates. */
export function CategoryDrill({ slug }: { slug: string }) {
  const category = CATEGORIES.find((item) => item.slug === slug);
  const { range, hrefWith } = useRange();
  if (!category) notFound();
  const weight = weightFor(range.start, range.end);
  const empty = before(range);
  const points = pointsFor(range, GMV_PER_DAY * (category.share / 100), 2);
  const shortName = category.name.split(" ")[0];
  const top = category.types[0].gmv;
  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <AnalyticsHeader
          crumbs={[
            { label: "Analytics", href: hrefWith({}, "/admin/analytics") },
            { label: "Sales", href: hrefWith({ tab: "sales" }, "/admin/analytics") },
          ]}
          title={category.name}
          sub={
            <p>
              {category.share}% of GMV · {category.commission}% commission · {category.creators} creators selling
            </p>
          }
          exportScope={category.name}
        />
        {empty ? (
          <p className={`${opsCard} mt-5 p-6 text-forest/70`}>Nothing to show before FITS opened on 4 August 2026.</p>
        ) : (
          <>
            <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatCard label="GMV" value={short$(category.gmv * weight)}>
                <Change up={category.change >= 0} bad={category.change < 0}>
                  {Math.abs(category.change)}% vs Oct
                </Change>
              </StatCard>
              <StatCard label="Orders" value={Math.round(category.orders * weight).toLocaleString("en-NG")}>
                <Change up={category.ordersChange >= 0} bad={category.ordersChange < 0}>
                  {Math.abs(category.ordersChange)}% vs Oct
                </Change>
              </StatCard>
              <StatCard label="Avg order" value={short$(category.aov)}>
                <Change up={category.aovChange >= 0}>{Math.abs(category.aovChange)}% vs Oct</Change>
              </StatCard>
              <StatCard label="Return or dispute" value={`${category.dispute}%`} valueTone={category.dispute > 2 ? "text-clay-deep" : "text-forest-deep"}>
                {category.disputeChange === 0 ? (
                  <p className="mt-1 text-[13px] text-forest/60">same as Oct</p>
                ) : (
                  <Change up={category.disputeChange > 0} bad={category.disputeChange > 0}>
                    {Math.abs(category.disputeChange)} pts
                  </Change>
                )}
              </StatCard>
            </div>
            <div className="mt-4 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
              <Panel title={`${shortName} GMV per day`} aside={range.month ?? range.hint}>
                <LineChart points={points} axis={axisFor(range)} label={`${category.name} GMV per day: from ${short$(points[0].value)} to ${short$(points[points.length - 1].value)}`} />
              </Panel>
              <Panel title="Best-selling types">
                <ul className="mt-2">
                  {category.types.map((type) => (
                    <BarRow key={type.name} label={type.name} value={short$(type.gmv * weight)} share={(type.gmv / top) * 100} />
                  ))}
                </ul>
              </Panel>
            </div>
            <div className="mt-4">
              <Callout>{category.note}</Callout>
            </div>
          </>
        )}
      </div>
    </OpsShell>
  );
}

/** /admin/analytics/creators/[creator] — one creator's November. */
export function CreatorDrill({ id }: { id: string }) {
  const index = TOP_CREATORS.findIndex((item) => item.id === id);
  const creator = TOP_CREATORS[index];
  const disputes = useDisputes();
  if (!creator) notFound();
  const cases = disputes.open.filter((item) => item.creatorId === creator.id).length;
  const nov = { start: new Date(2026, 10, 1), end: new Date(2026, 10, 30) };
  const points = pointsFor({ key: "last-month", label: "", hint: "", vs: null, month: "November", prevStart: nov.start, prevEnd: nov.end, ...nov }, creator.gmv / 30, index);
  const axis = axisFor({ key: "last-month", label: "", hint: "", vs: null, month: "November", prevStart: nov.start, prevEnd: nov.end, ...nov });
  const onTime = onTimeOf(creator);
  const top = Math.max(...creator.buyers.map((country) => country.share));
  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={creator.avatar} alt="" className="h-14 w-14 shrink-0 rounded-full object-cover" />
            <div className="min-w-0">
              <nav aria-label="Breadcrumb" className="text-sm text-forest/70">
                <Link href="/admin/analytics" className="hover:text-forest-deep hover:underline">
                  Analytics
                </Link>{" "}
                /{" "}
                <Link href="/admin/analytics?tab=creators" className="hover:text-forest-deep hover:underline">
                  Creators
                </Link>{" "}
                /
              </nav>
              <h1 className="flex flex-wrap items-center gap-3 font-display text-3xl text-forest-deep">
                {creator.name}
                <span className="whitespace-nowrap rounded-md bg-sage px-2 py-0.5 font-mono text-[11px] font-bold uppercase leading-5 tracking-[0.08em] text-forest-deep">#{index + 1} in November</span>
              </h1>
              <p className="mt-1 text-forest/70">
                {creator.city} · verified {creator.verified} · {creator.rating} ★ from {creator.reviews} reviews
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {creator.shop && (
              <Link href={`/creator/${creator.shop}`} className={`${btn.ghost} py-2 text-sm`}>
                Open shop
              </Link>
            )}
            <Link href={`/admin/audit?q=${encodeURIComponent(creator.name)}`} className={`${btn.ghost} py-2 text-sm`}>
              Verification record
            </Link>
            <Link href={`/admin/search?q=${encodeURIComponent(creator.name.split(" ")[0])}`} className={`${btn.ghost} py-2 text-sm`}>
              {disputes.ready ? `Cases · ${cases}` : "Cases"}
            </Link>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <StatCard label="GMV" value={short$(creator.gmv)}>
            <Change up={creator.change >= 0} bad={creator.change < 0}>
              {Math.abs(creator.change)}% vs Oct
            </Change>
          </StatCard>
          <StatCard label="Orders" value={String(creator.orders)}>
            <Change up={creator.ordersChange >= 0} bad={creator.ordersChange < 0}>
              {Math.abs(creator.ordersChange)}% vs Oct
            </Change>
          </StatCard>
          <StatCard label="On time" value={`${onTime}%`} valueTone={onTime < 95 ? "text-clay-deep" : "text-forest-deep"}>
            <p className="mt-1 text-[13px] text-forest-deep">target 95%</p>
          </StatCard>
          <StatCard label="Paid out" value={`₦${(paidOut(creator) / 1_000_000).toFixed(2)}m`}>
            <p className="mt-1 text-[13px] text-forest-deep">after {creator.commission}%</p>
          </StatCard>
          <StatCard label="Abroad" value={`${abroadOf(creator)}%`}>
            <p className="mt-1 text-[13px] text-forest-deep">of orders</p>
          </StatCard>
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <Panel title="GMV per day" aside="November">
            <LineChart points={points} axis={axis} label={`${creator.name} GMV per day in November: from ${short$(points[0].value)} to ${short$(points[points.length - 1].value)}`} />
          </Panel>
          <Panel title="Where the buyers are">
            <ul className="mt-2">
              {creator.buyers.map((country) => (
                <BarRow key={country.name} flag={country.flag} label={country.name} value={`${country.share}%`} share={(country.share / top) * 100} tone={country.home ? "bg-forest-deep" : abroadTone} />
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </OpsShell>
  );
}

/** /admin/analytics/schedule — `?edit=` an existing schedule. */
export function SchedulePage() {
  const router = useRouter();
  const params = useSearchParams();
  const analytics = useAnalytics();
  const me = useMe();
  const editId = params.get("edit");
  if (!analytics.ready) {
    return (
      <OpsShell>
        <div className="mx-auto max-w-[73rem]">
          <AnalyticsHeader title="Analytics" sub="Loading…" active="schedule" />
        </div>
      </OpsShell>
    );
  }
  const editing = editId ? (analytics.schedules.find((item) => item.id === editId) ?? null) : null;
  return <ScheduleForm key={editing?.id ?? "new"} editing={editing} schedules={analytics.schedules} me={me} save={analytics.saveSchedule} stop={analytics.stopSchedule} done={() => router.push("/admin/analytics")} />;
}

function ScheduleForm({ editing, schedules, me, save, stop, done }: { editing: Schedule | null; schedules: Schedule[]; me: string; save: (schedule: Schedule) => void; stop: (id: string) => void; done: () => void }) {
  const [often, setOften] = useState<Often>(editing?.often ?? "weekly");
  const [to, setTo] = useState<string[]>(editing?.to ?? RECIPIENTS);
  const [sections, setSections] = useState<string[]>(editing?.sections ?? ["overview", "sales", "creators", "operations"]);
  const [adding, setAdding] = useState(false);
  const [typed, setTyped] = useState("");
  const [problem, setProblem] = useState<string | null>(null);

  function add() {
    const value = typed.trim();
    if (!value) return setAdding(false);
    const known = TEAM_PICKS.find((pick) => pick.toLowerCase() === value.toLowerCase());
    if (!known && !/^[^\s@]+@fits\.ng$/i.test(value)) {
      setProblem("Reports only go to the team: pick a name or use an @fits.ng address.");
      return;
    }
    const name = known ?? value.toLowerCase();
    if (!to.includes(name)) setTo((now) => [...now, name]);
    setTyped("");
    setProblem(null);
    setAdding(false);
  }

  function submit() {
    const option = OFTEN.find((item) => item.key === often)!;
    const name = editing?.name ?? (often === "weekly" ? "Weekly report" : often === "monthly" ? "Monthly report" : "Daily report");
    save({ id: editing?.id ?? `s-${Date.now()}`, name, often, to, sections, by: me, at: Date.now(), channel: to.length === 1 && to[0] === "ops channel" });
    opsFlash(`${editing ? "Schedule updated" : "Report scheduled"}: ${option.label.charAt(0).toLowerCase()}${option.label.slice(1)} to ${to.length} ${to.length === 1 ? "recipient" : "recipients"}`);
    done();
  }

  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <AnalyticsHeader title="Analytics" sub="Updated 4 minutes ago · all amounts in naira at the day's rate" active="schedule" />
        <div className="mt-6 grid items-start gap-4 lg:grid-cols-[1fr_21rem]">
          <section className={`${opsCard} p-5 sm:p-6`}>
            <h2 className="font-display text-2xl text-forest-deep">{editing ? `Edit ${editing.name.toLowerCase()}` : "Schedule a report"}</h2>
            <p className="text-forest/70">A PDF summary by email, covering the period since the last one.</p>
            <fieldset className="mt-5">
              <legend className={monoLabel}>How often</legend>
              <div className="mt-2">
                <RadioCards name="often" value={often} onChange={(key) => setOften(key as Often)} options={OFTEN.map((item) => ({ key: item.key, label: item.label, line: item.line }))} />
              </div>
            </fieldset>
            <fieldset className="mt-5">
              <legend className={monoLabel}>Send to</legend>
              <ul className="mt-2 flex flex-wrap items-center gap-2">
                {to.map((name) => (
                  <li key={name} className="flex items-center gap-2 rounded-full bg-sage/70 py-1.5 pl-3 pr-2 text-sm text-forest-deep">
                    {name}
                    <button type="button" onClick={() => setTo((now) => now.filter((item) => item !== name))} aria-label={`Remove ${name}`} className="text-forest/60 hover:text-forest-deep">
                      ✕
                    </button>
                  </li>
                ))}
                <li>
                  {adding ? (
                    <span className="flex items-center gap-2">
                      <label className="sr-only" htmlFor="add-recipient">
                        Name or @fits.ng email
                      </label>
                      <input
                        id="add-recipient"
                        list="team-picks"
                        autoFocus
                        value={typed}
                        onChange={(event) => setTyped(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            add();
                          }
                          if (event.key === "Escape") setAdding(false);
                        }}
                        placeholder="Name or @fits.ng email"
                        className="w-56 rounded-full border border-forest/25 px-3 py-1.5 text-sm"
                      />
                      <datalist id="team-picks">
                        {TEAM_PICKS.filter((pick) => !to.includes(pick)).map((pick) => (
                          <option key={pick} value={pick} />
                        ))}
                      </datalist>
                      <button type="button" onClick={add} className="text-sm font-semibold text-clay-deep">
                        Add
                      </button>
                    </span>
                  ) : (
                    <button type="button" onClick={() => setAdding(true)} className="rounded-full border border-dashed border-clay/60 px-3 py-1.5 text-sm font-semibold text-clay-deep hover:border-clay">
                      + Add
                    </button>
                  )}
                </li>
              </ul>
              {problem && (
                <p role="alert" className="mt-2 text-sm text-clay-deep">
                  {problem}
                </p>
              )}
              {!to.length && <p className="mt-2 text-sm text-clay-deep">Add at least one person.</p>}
            </fieldset>
            <fieldset className="mt-5">
              <legend className={monoLabel}>Sections</legend>
              <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
                {SCHEDULE_SECTIONS.map((section) => (
                  <label key={section.key} className="flex cursor-pointer items-center gap-2.5 text-[15px] text-forest-deep">
                    <input type="checkbox" checked={sections.includes(section.key)} onChange={() => setSections((now) => (now.includes(section.key) ? now.filter((key) => key !== section.key) : [...now, section.key]))} className="h-5 w-5 accent-forest-deep" />
                    {section.label}
                  </label>
                ))}
              </div>
              {!sections.length && <p className="mt-2 text-sm text-clay-deep">Pick at least one section.</p>}
            </fieldset>
            <div className="mt-6 flex flex-wrap gap-2">
              <button type="button" onClick={submit} disabled={!to.length || !sections.length} className={`${btn.clay} py-2 text-sm`}>
                {editing ? "Save changes" : "Save schedule"}
              </button>
              <Link href="/admin/analytics" className={`${btn.ghost} py-2 text-sm`}>
                Cancel
              </Link>
              {editing && (
                <button
                  type="button"
                  onClick={() => {
                    stop(editing.id);
                    opsFlash(`Stopped “${editing.name}” — no more emails`);
                    done();
                  }}
                  className={`${btn.danger} ml-auto py-2 text-sm`}
                >
                  Stop this schedule
                </button>
              )}
            </div>
          </section>
          <aside className={`${opsCard} p-5`}>
            <h2 className={monoLabel}>Already scheduled</h2>
            {schedules.length ? (
              <ul className="mt-2 divide-y divide-forest/10">
                {schedules.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                    <span>
                      <span className="block font-semibold text-forest-deep">{item.name}</span>
                      <span className="block text-sm text-forest/70">{scheduleLine(item)}</span>
                    </span>
                    {item.id === editing?.id ? (
                      <span className="text-sm text-forest/60">Editing</span>
                    ) : (
                      <Link href={`/admin/analytics/schedule?edit=${item.id}`} className="text-sm font-semibold text-clay-deep hover:underline" aria-label={`Edit ${item.name}`}>
                        Edit
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-forest/70">Nothing scheduled yet.</p>
            )}
          </aside>
        </div>
      </div>
    </OpsShell>
  );
}

/** /admin/analytics/alerts/[alert] — an unusual drop, and what to do about it. */
export function AlertPage({ slug }: { slug: string }) {
  const analytics = useAnalytics();
  const me = useMe();
  if (slug !== ALERT.slug) notFound();
  const points = alertSeries();
  const { emailed, explained } = analytics;
  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <AnalyticsHeader crumbs={[{ label: "Analytics", href: "/admin/analytics" }]} title="Alert" sub="Updated 4 minutes ago · all amounts in naira at the day's rate" staticRange={ALERT.range} />
        <section className={`${opsCard} mt-5 flex gap-4 border-clay/30 p-4 sm:p-5`}>
          <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-clay-wash font-bold text-clay-deep">
            !
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-lg text-forest-deep">{ALERT.title}</h2>
              <p className="text-sm text-forest/60">{ALERT.alerted}</p>
            </div>
            <p className="mt-1 text-forest-deep">{ALERT.line}</p>
            {analytics.ready && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {emailed ? (
                  <p className="rounded-xl bg-sage/60 px-3 py-2 text-sm text-forest-deep">
                    ✓ {emailed.by} emailed {ALERT.buyers} buyers a link back to their basket
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      analytics.email(me);
                      opsToast(`Emailed ${ALERT.buyers} buyers a link back to their basket`);
                    }}
                    className={`${btn.clay} py-2 text-sm`}
                  >
                    Email those {ALERT.buyers} buyers a link back
                  </button>
                )}
                {explained ? (
                  <p className="rounded-xl bg-sage/60 px-3 py-2 text-sm text-forest-deep">✓ Marked as explained by {explained.by} — Paystack outage</p>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      analytics.explain(me);
                      opsToast("Marked as explained — the alert is off the overview");
                    }}
                    className={`${btn.ghost} py-2 text-sm`}
                  >
                    Mark as explained
                  </button>
                )}
              </div>
            )}
          </div>
        </section>
        <div className="mt-4">
          <Panel title="Nigerian orders per hour" aside={<span className="text-clay-deep">Shaded: outside the usual range</span>}>
            <LineChart points={points} axis={ALERT.days} centred shade={{ from: ALERT_DIP.from - 0.5, to: ALERT_DIP.to + 0.5 }} height={190} label="Nigerian orders per hour, Monday to Sunday: steady except Friday afternoon, when they fell by about half for six hours" />
          </Panel>
        </div>
      </div>
    </OpsShell>
  );
}
