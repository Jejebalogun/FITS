"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import OpsShell from "@/components/ops/OpsShell";
import { useOps } from "@/components/ops/useOps";
import { FIGURES, findOpsAccount, firstName, QUEUE_TIME, queuesFor, SLA_BREACH, TEAM_ACTIVITY, type DashboardDemo, type Queue, type RangeId } from "@/data/ops";

const label = "font-mono text-[11px] font-bold uppercase tracking-[0.15em]";

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

function QueueCard({ queue }: { queue: Queue }) {
  const [within, close, over] = queue.split;
  return (
    <section className={`flex flex-col rounded-2xl border bg-white p-5 ${queue.hot ? "border-clay/50" : "border-forest/10"}`}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[17px] font-semibold leading-snug text-forest-deep">{queue.title}</h2>
        <span className={`${label} shrink-0 whitespace-nowrap pt-0.5 ${queue.hot ? "text-clay" : "text-forest/50"}`}>{queue.sla}</span>
      </div>
      <p className="mt-2 flex items-baseline gap-3">
        <span className="font-display text-4xl text-forest-deep">{queue.count}</span>
        <span className="text-sm text-forest/70">
          {queue.noun}
          {queue.extra && ` · ${queue.extra}`}
        </span>
      </p>
      <div aria-hidden className="mt-3 flex h-1.5 gap-1">
        {within > 0 && <span className="rounded-full bg-moss" style={{ flex: within }} />}
        {close > 0 && <span className="rounded-full bg-clay-soft" style={{ flex: close }} />}
        {over > 0 && <span className="rounded-full bg-clay-deep" style={{ flex: over }} />}
      </div>
      <p className="mt-3 flex justify-between gap-3 text-sm">
        <span className="text-forest/70">
          Oldest <strong className={`font-semibold ${queue.oldestLate ? "text-clay-deep" : "text-forest-deep"}`}>{queue.oldest}</strong>
        </span>
        <span className="text-forest/60">{queue.owner}</span>
      </p>
      <Link
        href={queue.href}
        className={`mt-4 rounded-xl px-4 py-2.5 text-center font-semibold ${queue.hot ? "bg-clay text-cream hover:bg-clay-deep" : "border border-forest/20 text-forest-deep hover:border-forest/50"}`}
      >
        {queue.action}
      </Link>
    </section>
  );
}

function Skeleton() {
  const bar = "rounded-md bg-sand/80";
  return (
    <div aria-hidden className="animate-pulse">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="rounded-2xl border border-forest/10 bg-white p-5">
            <div className={`${bar} h-3.5 w-1/2`} />
            <div className={`${bar} mt-3 h-8 w-2/5`} />
            <div className={`${bar} mt-4 h-1.5 w-full`} />
            <div className={`${bar} mt-3 h-1.5 w-3/4`} />
            <div className={`${bar} mt-4 h-9 w-full`} />
          </div>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[1fr_25rem]">
        <div>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[0, 1, 2, 3].map((index) => (
              <div key={index} className="rounded-2xl border border-forest/10 bg-white p-4">
                <div className={`${bar} h-2.5 w-1/2`} />
                <div className={`${bar} mt-3 h-5 w-3/5`} />
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-2xl border border-forest/10 bg-white p-4">
            <div className={`${bar} h-36 w-full`} />
          </div>
        </div>
        <div className="space-y-4 rounded-2xl border border-forest/10 bg-white p-5">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <div key={index} className={`${bar} h-2.5 w-11/12`} />
          ))}
        </div>
      </div>
    </div>
  );
}

/** /admin/dashboard — `?demo=loading|sla|clear`. */
export default function OpsDashboard() {
  const params = useSearchParams();
  const ops = useOps();
  const demoParam = params.get("demo");
  const demo: DashboardDemo = demoParam === "sla" ? "sla" : demoParam === "clear" ? "clear" : "normal";
  const [range, setRange] = useState<RangeId>("today");
  const [loading, setLoading] = useState(true);
  const queues = queuesFor(demo);
  const hot = queues.filter((queue) => queue.hot).length;
  const over = queues.filter((queue) => queue.split[2] >= 50).length;

  useEffect(() => {
    if (demoParam === "loading") return;
    const timer = window.setTimeout(() => setLoading(false), 450);
    return () => window.clearTimeout(timer);
  }, [demoParam]);

  const name = ops.account ? firstName(ops.account) : "";
  const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" });
  const status =
    loading || demoParam === "loading" ? "Loading queues…" : demo === "clear" ? `${today} · nothing waiting` : demo === "sla" ? `${today} · ${over} queue over SLA` : `${today} · 4 queues · ${hot} need attention`;
  const top = Math.max(...QUEUE_TIME.map((day) => day.within + day.over));

  return (
    <OpsShell demo={demo}>
      <div className="mx-auto max-w-[73rem]">
        {demo === "sla" && !loading && (
          <p role="alert" className="mb-5 rounded-2xl border border-clay/40 bg-clay-wash/60 px-5 py-3 text-sm text-forest/80">
            <strong className="font-semibold text-clay-deep">
              {SLA_BREACH.queue} is over SLA — {SLA_BREACH.line}
            </strong>{" "}
            {SLA_BREACH.why}
          </p>
        )}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl text-forest-deep">
              {greeting()}
              {name && `, ${name}`}
            </h1>
            <p className="mt-1 text-forest/70" role="status">
              {status}
            </p>
          </div>
          <div role="radiogroup" aria-label="Figures for" className="flex gap-2">
            {(
              [
                ["today", "Today"],
                ["7d", "7 days"],
                ["30d", "30 days"],
              ] as const
            ).map(([id, text]) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={range === id}
                onClick={() => setRange(id)}
                className={`rounded-xl px-3.5 py-2 text-sm font-semibold ${range === id ? "bg-forest-deep text-cream" : "border border-forest/15 bg-white text-forest-deep hover:border-forest/40"}`}
              >
                {text}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5">
          {loading || demoParam === "loading" ? (
            <Skeleton />
          ) : (
            <>
              {demo === "clear" && (
                <p className="mb-4 rounded-2xl border border-moss/60 bg-sage/60 px-5 py-3 text-sm text-forest/80">
                  <strong className="font-semibold text-forest-deep">All four queues are clear.</strong> Next likely arrivals: moderation picks up after 6pm when creators post in the evening.
                </p>
              )}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {queues.map((queue) => (
                  <QueueCard key={queue.id} queue={queue} />
                ))}
              </div>
              <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[1fr_25rem]">
                <div className="min-w-0">
                  <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    {FIGURES[range].map((figure) => (
                      <section key={figure.label} className="rounded-2xl border border-forest/10 bg-white p-4">
                        <p className={`${label} text-forest/50`}>{figure.label}</p>
                        <p className="mt-1 font-display text-2xl text-forest-deep">{figure.value}</p>
                        <p className="text-xs text-forest/60">{figure.sub}</p>
                      </section>
                    ))}
                  </div>
                  <section className="mt-4 rounded-2xl border border-forest/10 bg-white p-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                      <h2 className="text-lg font-semibold text-forest-deep">Queue time vs SLA · last 7 days</h2>
                      <p className="flex gap-3 text-xs text-forest/70">
                        <span className="flex items-center gap-1.5">
                          <span aria-hidden className="h-2.5 w-2.5 bg-moss" /> within
                        </span>
                        <span className="flex items-center gap-1.5">
                          <span aria-hidden className="h-2.5 w-2.5 bg-clay-deep" /> over
                        </span>
                      </p>
                    </div>
                    <div role="img" aria-label={`Share of queue time within and over SLA: ${QUEUE_TIME.map((day) => `${day.day} ${day.over}% over`).join(", ")}`} className="mt-4 flex h-36 items-end gap-2 sm:gap-3">
                      {QUEUE_TIME.map((day) => (
                        <div key={day.day} className="flex h-full flex-1 flex-col justify-end">
                          <span className="block rounded-t-sm bg-clay-deep" style={{ height: `${(day.over / top) * 100}%` }} />
                          <span className="block border-t-2 border-white bg-moss" style={{ height: `${(day.within / top) * 100}%` }} />
                        </div>
                      ))}
                    </div>
                    <div aria-hidden className="mt-2 flex gap-2 text-center text-xs text-forest/60 sm:gap-3">
                      {QUEUE_TIME.map((day) => (
                        <span key={day.day} className="flex-1">
                          {day.day}
                        </span>
                      ))}
                    </div>
                  </section>
                </div>
                <section className="self-start rounded-2xl border border-forest/10 bg-white p-5">
                  <div className="flex items-baseline justify-between">
                    <h2 className="text-lg font-semibold text-forest-deep">Team activity</h2>
                    <Link href="/admin/audit" className="text-sm font-semibold text-forest-deep hover:text-clay">
                      Audit log →
                    </Link>
                  </div>
                  <ul className="mt-2 divide-y divide-forest/10">
                    {TEAM_ACTIVITY.map((item) => {
                      const person = findOpsAccount(item.who);
                      const who = item.who === "monitor" ? "Monitor" : person?.email === ops.account?.email ? "You" : person ? `${firstName(person)} ${person.name.split(" ")[1].charAt(0)}.` : item.who;
                      return (
                        <li key={`${item.at}-${item.what}`} className="grid grid-cols-[2.75rem_1fr_auto] items-start gap-3 py-3 text-sm">
                          <span className="font-mono text-xs text-forest/55">{item.at}</span>
                          <span className="text-forest/80">
                            <strong className="font-semibold text-forest-deep">
                              {who} {item.did}
                            </strong>{" "}
                            {item.what}
                          </span>
                          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-forest/50">{item.area}</span>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              </div>
            </>
          )}
        </div>
      </div>
    </OpsShell>
  );
}
