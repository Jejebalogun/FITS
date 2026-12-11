"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

import OpsShell, { opsFlash } from "@/components/ops/OpsShell";
import { pace, promoStore, usePromoMe, usePromos, type LivePromo } from "@/components/ops/promotions/usePromos";
import { Badge, btn, FilterTabs, monoLabel, naira, opsCard, useLoading } from "@/components/ops/ui";
import { addDays, COPY_FROM, daysBetween, EMPTY_LINE, isoDay, MONTH_BUDGET, parseDay, payerText, spanText, today, dealText, type Promo } from "@/data/promotions";

type Tab = "live" | "scheduled" | "drafts" | "ended";
/** All orders so far this month, for "x% of all orders". */
const MONTH_ORDERS = 13_000;

export const short$ = (amount: number) => (amount >= 1_000_000 ? `₦${(amount / 1_000_000).toFixed(amount >= 10_000_000 ? 1 : 2).replace(/\.?0+$/, "")}m` : amount >= 1_000 ? `₦${Math.round(amount / 1_000).toLocaleString("en-NG")}k` : naira(amount));

export function promoHref(promo: Pick<Promo, "id" | "status">) {
  return promo.status === "draft" ? `/admin/promotions/new?draft=${promo.id}` : `/admin/promotions/${promo.id}`;
}

/** The status chip: budget and ending soon win over plain "Live". */
export function StatusBadge({ promo }: { promo: LivePromo }) {
  if (promo.status === "live") {
    const { used } = pace(promo);
    const left = daysBetween(today(), parseDay(promo.end));
    if (promo.budget && used >= 0.9) return <Badge tone="clay">Budget {Math.round(used * 100)}% used</Badge>;
    if (left <= 2) return <Badge tone="clay">{left <= 0 ? "Ends today" : `Ends in ${left} day${left === 1 ? "" : "s"}`}</Badge>;
    return <Badge>Live</Badge>;
  }
  if (promo.status === "paused") return <Badge tone="plain">Paused</Badge>;
  if (promo.status === "approval") return <Badge tone="clay">Waiting for {promo.approval?.approver ?? "a lead"}</Badge>;
  if (promo.status === "scheduled") return <Badge tone="plain">Starts {spanText(promo.start, promo.start)}</Badge>;
  if (promo.status === "draft") return <Badge tone="plain">Draft · step {promo.step ?? 1} of 5</Badge>;
  return <Badge tone="plain">{promo.endedEarly ? `Ended early ${spanText(promo.endedEarly.at, promo.endedEarly.at)}` : `Ended ${spanText(promo.end, promo.end)}`}</Badge>;
}

/** Live, paused and ended-this-month promotions: what they've cost this month. */
export function monthFigures(all: LivePromo[]) {
  const first = isoDay(new Date(today().getFullYear(), today().getMonth(), 1));
  const now = isoDay(today());
  const running = all.filter((promo) => ["live", "paused", "ended"].includes(promo.status) && promo.end >= first && promo.start <= now);
  return {
    spent: running.reduce((sum, promo) => sum + promo.spent, 0),
    orders: running.reduce((sum, promo) => sum + promo.orders, 0),
    extra: running.reduce((sum, promo) => sum + promo.extra, 0),
  };
}

/** Copy a promotion into a new draft and open it. */
export function copyToDraft(source: LivePromo, me: string, nextYear: boolean) {
  const start = parseDay(source.start);
  const end = parseDay(source.end);
  const shift = (date: Date) => (nextYear ? new Date(date.getFullYear() + 1, date.getMonth(), date.getDate()) : date);
  const length = daysBetween(start, end);
  const from = nextYear ? shift(start) : addDays(today(), 7);
  const id = `new-${source.id}-${Date.now().toString(36).slice(-4)}`;
  const copy: Promo = {
    ...source,
    id,
    name: nextYear ? `${source.name} ${from.getFullYear()}` : `${source.name} (copy)`,
    status: "draft",
    step: 4,
    start: isoDay(from),
    end: isoDay(nextYear ? shift(end) : addDays(from, length)),
    spent: 0,
    orders: 0,
    extra: 0,
    daily: undefined,
    newBuyers: undefined,
    newBuyersNote: undefined,
    cameBack: undefined,
    learned: undefined,
    endedEarly: undefined,
    approvedBy: undefined,
    stacking: undefined,
    createdBy: me,
  };
  promoStore.update((now) => ({ ...now, added: [...now.added, copy] }));
  return id;
}

export default function PromoList() {
  const params = useSearchParams();
  const router = useRouter();
  const demo = params.get("demo");
  const loading = useLoading(demo);
  const promos = usePromos();
  const { me, lead } = usePromoMe();
  const all = demo === "empty" ? promos.all.filter((promo) => promo.status !== "live" && promo.status !== "paused") : promos.all;
  const groups: Record<Tab, LivePromo[]> = {
    live: all.filter((promo) => promo.status === "live" || promo.status === "paused"),
    scheduled: all.filter((promo) => promo.status === "scheduled" || promo.status === "approval").sort((a, b) => a.start.localeCompare(b.start)),
    drafts: all.filter((promo) => promo.status === "draft"),
    ended: all.filter((promo) => promo.status === "ended").sort((a, b) => b.end.localeCompare(a.end)),
  };
  const asked = params.get("show") as Tab | null;
  const tab: Tab = asked && asked in groups ? asked : "live";
  const rows = groups[tab];
  const month = monthFigures(all);
  const ready = promos.ready && !loading;
  const liveCount = groups.live.length;
  const summary = [liveCount ? `${liveCount} live` : "Nothing live", groups.scheduled.length ? `${groups.scheduled.length} scheduled` : null, `${short$(month.spent)} of ${short$(MONTH_BUDGET)} budget used this month`].filter(Boolean).join(" · ");
  function copyBest() {
    const source = promos.find(COPY_FROM);
    if (!source) return;
    const id = copyToDraft(source, me, false);
    opsFlash(`Copied ${source.name} — check the dates and budget`);
    router.push(`/admin/promotions/new?draft=${id}`);
  }

  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl text-forest-deep">Promotions</h1>
            <p className="text-forest/70">{ready ? summary : "Loading…"}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/promotions/codes" className={btn.ghost}>
              Promo codes
            </Link>
            {lead && (
              <Link href="/admin/promotions/new" className={btn.clay}>
                + New promotion
              </Link>
            )}
          </div>
        </div>
        {!lead && promos.ready && <p className="mt-2 text-sm text-forest/65">Only ops leads can start or change promotions. You can see them all here.</p>}

        <div className="mt-4">
          <FilterTabs<Tab>
            base="/admin/promotions"
            active={tab}
            tabs={[
              { id: "live", label: "Live", count: groups.live.length },
              { id: "scheduled", label: "Scheduled", count: groups.scheduled.length },
              { id: "drafts", label: "Drafts", count: groups.drafts.length },
              { id: "ended", label: "Ended", count: groups.ended.length },
            ]}
          />
        </div>

        {ready && tab === "live" && !rows.length ? (
          <section className={`${opsCard} mt-4 flex flex-col gap-6 p-8 sm:flex-row sm:items-center`}>
            <span aria-hidden className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-[#F1E4D3] font-display text-5xl text-clay">
              %
            </span>
            <div>
              <h2 className="font-display text-2xl text-forest-deep">No promotion is running</h2>
              <p className="mt-1 text-forest/70">{EMPTY_LINE}</p>
              {lead && (
                <p className="mt-4 flex flex-wrap gap-2">
                  <Link href="/admin/promotions/new" className={btn.clay}>
                    + New promotion
                  </Link>
                  <button type="button" onClick={copyBest} className={btn.ghost}>
                    Copy Black Friday weekend
                  </button>
                </p>
              )}
            </div>
          </section>
        ) : (
          <section className={`${opsCard} mt-4 overflow-hidden`}>
            <div className="relative overflow-x-auto">
              <table className="w-full min-w-[60rem] text-left text-[15px]">
                <thead className="bg-sand/50">
                  <tr>
                    {["Promotion", "Discount", "Who pays", "Dates", tab === "ended" ? "Cost" : "Budget used", "Status"].map((head, index) => (
                      <th key={head} scope="col" className={`${monoLabel} py-3 ${index ? "pr-4" : "pl-4 pr-4"}`}>
                        {head}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {!ready
                    ? [0, 1, 2, 3].map((row) => (
                        <tr key={row} className="border-t border-forest/10">
                          <td className="py-3 pl-4">
                            <span className="flex items-center gap-3">
                              <span className="h-11 w-11 animate-pulse rounded-lg bg-sand" />
                              <span className="h-3 w-44 animate-pulse rounded bg-sand" />
                            </span>
                          </td>
                          {[24, 18, 28, 30, 26].map((width, index) => (
                            <td key={index} className="py-3 pr-4">
                              <span className="block h-3 animate-pulse rounded bg-sand" style={{ width: `${width * 4}px` }} />
                            </td>
                          ))}
                        </tr>
                      ))
                    : rows.map((promo) => <PromoRow key={promo.id} promo={promo} ended={tab === "ended"} />)}
                  {ready && !rows.length && (
                    <tr className="border-t border-forest/10">
                      <td colSpan={6} className="px-4 py-10 text-center text-forest/70">
                        {tab === "scheduled" ? "Nothing scheduled." : tab === "drafts" ? "No drafts." : "Nothing has ended yet."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {ready && tab === "live" && rows.length > 0 && (
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <Figure label={`Discounts given · ${today().toLocaleString("en-GB", { month: "short" })}`} value={short$(month.spent)} line={`of ${short$(MONTH_BUDGET)} budget`} />
            <Figure label="Orders with a promo" value={month.orders.toLocaleString("en-NG")} line={`${Math.round((month.orders / MONTH_ORDERS) * 100)}% of all orders`} />
            <Figure label="Extra sales" value={short$(month.extra)} line="vs the same days in November" />
          </div>
        )}
      </div>
    </OpsShell>
  );
}

function Figure({ label, value, line }: { label: string; value: string; line: string }) {
  return (
    <section className={`${opsCard} p-4`}>
      <h2 className={monoLabel}>{label}</h2>
      <p className="mt-1 font-display text-3xl text-forest-deep">{value}</p>
      <p className="text-sm text-forest/65">{line}</p>
    </section>
  );
}

function PromoRow({ promo, ended }: { promo: LivePromo; ended: boolean }) {
  const router = useRouter();
  const { used } = pace(promo);
  const href = promoHref(promo);
  const hot = used >= 0.9;
  return (
    <tr onClick={() => router.push(href)} className="cursor-pointer border-t border-forest/10 text-forest-deep hover:bg-forest/[0.02]">
      <td className="py-3 pl-4 pr-4">
        <span className="flex items-center gap-3">
          <Image src={promo.image} alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-lg object-cover" />
          <span className="min-w-0">
            <Link href={href} onClick={(event) => event.stopPropagation()} className="block font-semibold hover:underline">
              {promo.name}
            </Link>
            <span className="block text-sm text-forest/65">{promo.line}</span>
          </span>
        </span>
      </td>
      <td className="py-3 pr-4 font-semibold">{dealText(promo)}</td>
      <td className="py-3 pr-4">{payerText(promo.payer)}</td>
      <td className="py-3 pr-4">{spanText(promo.start, promo.end)}</td>
      <td className="py-3 pr-4">
        {ended ? (
          promo.spent ? (
            short$(promo.spent)
          ) : (
            <span className="text-forest/60">Creators paid</span>
          )
        ) : promo.budget && (promo.status === "live" || promo.status === "paused") ? (
          <span className="flex items-center gap-3">
            <span className="h-1.5 w-28 overflow-hidden rounded-full bg-forest/10" aria-hidden>
              <span className={`block h-full rounded-full ${hot ? "bg-clay-deep" : "bg-forest-deep"}`} style={{ width: `${Math.min(100, used * 100)}%` }} />
            </span>
            <span className={`font-mono text-sm font-bold ${hot ? "text-clay-deep" : ""}`}>{Math.round(used * 100)}%</span>
          </span>
        ) : (
          <span className="text-forest/60">{promo.budget ? `${short$(promo.budget)} budget` : promo.payer === "creator" ? "Creators pay" : "No budget yet"}</span>
        )}
      </td>
      <td className="py-3 pr-4">
        <StatusBadge promo={promo} />
      </td>
    </tr>
  );
}
