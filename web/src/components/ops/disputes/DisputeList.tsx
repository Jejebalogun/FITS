"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import OpsShell, { opsToast } from "@/components/ops/OpsShell";
import { useDisputes } from "@/components/ops/disputes/useDisputes";
import { AllClear, Badge, btn, Callout, FilterTabs, Kbd, monoLabel, naira, opsCard, SkeletonRows, useKeys, useLoading } from "@/components/ops/ui";
import { CLOSED_SEED, CLOSED_THIS_WEEK, dayDate, hoursLabel, MEDIATOR_SLA_H, STATUS_LABEL, whenLabel, type Dispute, type DisputeStatus } from "@/data/disputes";

type Filter = "all" | DisputeStatus | "closed";
type Sort = "oldest" | "newest" | "held";
const FILTERS: Filter[] = ["mediator", "creator", "buyer", "fix", "closed"];
const ORDER: Record<DisputeStatus, number> = {
  mediator: 0,
  creator: 1,
  buyer: 2,
  fix: 3,
};

/** The clock column: what's holding each case up. */
export function clockFor(item: Dispute, now = Date.now()): { text: string; late?: boolean } {
  if (item.status === "mediator" && item.escalatedAt) {
    if (item.escalation) return { text: "no reply in 48h", late: true };
    return {
      text: `escalated ${hoursLabel(now - item.escalatedAt).replace(/ \d+m$/, "")} ago`,
      late: now - item.escalatedAt > 24 * 3_600_000,
    };
  }
  if (item.status === "creator" && item.replyBy)
    return {
      text: `${hoursLabel(item.replyBy - now).replace(/ \d+m$/, "")} left to reply`,
    };
  if (item.status === "buyer" && item.offer) return { text: `offer: partial ${naira(item.offer.toBuyer)}` };
  if (item.status === "fix" && item.fix) return { text: `${item.fix.dueWord} ${dayDate(item.fix.due)}` };
  return { text: "" };
}

export function StatusBadge({ status }: { status: DisputeStatus | "ruled" | "ruling" }) {
  return <Badge tone={status === "fix" || status === "ruled" ? "green" : "clay"}>{STATUS_LABEL[status]}</Badge>;
}

/** /admin/disputes — `?show=`, `?demo=loading|empty`. */
export default function DisputeList() {
  const router = useRouter();
  const params = useSearchParams();
  const demo = params.get("demo");
  const loading = useLoading(demo);
  const cases = useDisputes();
  const show = params.get("show") as Filter | null;
  const filter: Filter = show && FILTERS.includes(show) ? show : "all";
  const [sort, setSort] = useState<Sort>("oldest");
  const [cursor, setCursor] = useState(0);
  const empty = demo === "empty";

  const base = cases.open.filter((item) => filter === "all" || cases.status(item) === filter);
  const sorted = [...base].sort((a, b) =>
    sort === "held" ? b.held - a.held : sort === "newest" ? b.openedAt - a.openedAt : filter === "all" ? ORDER[a.status] - ORDER[b.status] || a.openedAt - b.openedAt : a.openedAt - b.openedAt,
  );
  const rows = empty ? [] : sorted;
  const counts = empty ? { open: 0, mediator: 0, creator: 0, buyer: 0, fix: 0, closed: 0 } : cases.counts;

  useKeys((key) => {
    if (key === "n") takeNext();
    else if (key === "j") setCursor((at) => Math.min(at + 1, rows.length - 1));
    else if (key === "k") setCursor((at) => Math.max(at - 1, 0));
    else if (key === "Enter" && rows[cursor] && filter !== "closed") router.push(`/admin/disputes/${rows[cursor].slug}`);
  });

  function takeNext() {
    const next = empty ? undefined : cases.next();
    if (next) router.push(`/admin/disputes/${next.slug}`);
    else opsToast("No cases need a mediator right now");
  }

  const oldestEscalated = cases.mediator.filter((item) => item.escalatedAt).sort((one, two) => one.escalatedAt! - two.escalatedAt!)[0];
  const slaLeft = oldestEscalated?.escalatedAt ? oldestEscalated.escalatedAt + MEDIATOR_SLA_H * 3_600_000 - Date.now() : 0;
  const pastDay = cases.mediator.filter((item) => item.escalatedAt && Date.now() - item.escalatedAt > 24 * 3_600_000).length;
  const line = loading
    ? "Loading cases…"
    : empty || !counts.open
      ? "No open cases"
      : filter === "mediator"
        ? `${counts.mediator} need a mediator${pastDay ? ` · ${pastDay === counts.mediator ? (pastDay === 2 ? "both" : "all") : pastDay} past 24 hours` : ""}`
        : filter === "closed"
          ? `${counts.closed} closed this week`
          : filter === "all"
            ? `${counts.open} open · ${naira(cases.held)} held in escrow · ${counts.mediator} need a mediator now`
            : `${counts[filter]} ${STATUS_LABEL[filter].toLowerCase()}`;

  return (
    <OpsShell disputes={empty ? 0 : undefined}>
      <div className="mx-auto max-w-[73rem]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl text-forest-deep">Disputes</h1>
            <p className="mt-1 text-forest/70" role="status">
              {line}
            </p>
          </div>
          <button type="button" onClick={takeNext} className={btn.clay}>
            Take the next case <Kbd light>N</Kbd>
          </button>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <FilterTabs
            base="/admin/disputes"
            active={filter}
            firstIsAll={false}
            tabs={[
              {
                id: "mediator",
                label: "Needs a mediator",
                count: counts.mediator,
              },
              {
                id: "creator",
                label: "Waiting on creator",
                count: counts.creator,
              },
              { id: "buyer", label: "Waiting on buyer", count: counts.buyer },
              { id: "fix", label: "Fix in progress", count: counts.fix },
              { id: "closed", label: "Closed this week", count: counts.closed },
            ]}
          />
          <div className="flex items-center gap-3">
            {filter !== "all" && (
              <Link href="/admin/disputes" replace className="text-sm font-semibold text-forest-deep underline decoration-forest/30 underline-offset-2">
                Show all open
              </Link>
            )}
            <label className="relative">
              <span className="sr-only">Sort</span>
              <select value={sort} onChange={(event) => setSort(event.target.value as Sort)} className="appearance-none rounded-xl border border-forest/15 bg-white py-2 pl-3 pr-9 text-sm font-semibold text-forest-deep">
                <option value="oldest">Oldest first</option>
                <option value="newest">Newest first</option>
                <option value="held">Most held</option>
              </select>
              <span aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-forest/60">
                ▾
              </span>
            </label>
          </div>
        </div>

        {empty || (!loading && !counts.open && filter !== "closed") ? (
          <AllClear
            title="Nothing in dispute"
            line={`${CLOSED_THIS_WEEK} cases closed this week — 14 settled between buyer and creator, 4 by a mediator. Dispute rate 1.8%, under the 2% target.`}
            actions={[{ label: "Back to dashboard", href: "/admin/dashboard" }]}
          />
        ) : filter === "closed" ? (
          <Closed loading={loading} />
        ) : (
          <div className={`${opsCard} relative mt-4 overflow-x-auto`}>
            <table className="w-full min-w-[60rem] text-left text-[15px]">
              <thead className="bg-sand/50">
                <tr>
                  <th scope="col" className={`${monoLabel} w-28 py-3 pl-4`}>
                    Case
                  </th>
                  <th className="w-16">
                    <span className="sr-only">Photo</span>
                  </th>
                  {["Order and claim", "Creator", "Held", "Status", "Clock"].map((head) => (
                    <th key={head} scope="col" className={`${monoLabel} py-3 pr-4`}>
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <SkeletonRows columns={7} rows={5} />
                ) : (
                  rows.map((row, index) => <CaseRow key={row.id} row={row} status={cases.status(row)} active={index === cursor && filter === "mediator"} onHover={() => setCursor(index)} />)
                )}
                {!loading && !rows.length && (
                  <tr className="border-t border-forest/10">
                    <td colSpan={7} className="px-4 py-10 text-center text-forest/70">
                      Nothing here right now.{" "}
                      <Link href="/admin/disputes" className="font-semibold text-forest-deep underline">
                        Show all open
                      </Link>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {!empty && !loading && filter === "all" && counts.open > 0 && (
          <div className="mt-4">
            <Callout>
              Escrow freezes the moment a buyer opens a case. Most cases close between the two sides — a mediator only steps in when the creator doesn&apos;t reply in 48 hours or the buyer turns down the offer.
            </Callout>
          </div>
        )}
        {!empty && !loading && filter === "mediator" && oldestEscalated?.escalatedAt && (
          <div className="mt-4">
            <Callout>
              Mediator SLA: a ruling within {MEDIATOR_SLA_H} hours of escalation. {oldestEscalated.id} {slaLeft > 0 ? `has ${hoursLabel(slaLeft).replace(/ \d+m$/, "")} left` : `is ${hoursLabel(-slaLeft).replace(/ \d+m$/, "")} past it`}.
            </Callout>
          </div>
        )}
        {!empty && !loading && filter !== "closed" && rows.length > 0 && (
          <div className="mt-4 hidden flex-wrap gap-4 text-sm text-forest/65 lg:flex">
            <span>
              <Kbd>N</Kbd> next case
            </span>
            <span>
              <Kbd>J</Kbd> <Kbd>K</Kbd> move
            </span>
            <span>
              <Kbd>↵</Kbd> open
            </span>
          </div>
        )}
      </div>
    </OpsShell>
  );
}

function CaseRow({ row, status, active, onHover }: { row: Dispute; status: DisputeStatus | "ruled"; active: boolean; onHover: () => void }) {
  const router = useRouter();
  const clock = clockFor(row);
  const fixedHere = status === "fix" && row.status !== "fix";
  return (
    <tr onClick={() => router.push(`/admin/disputes/${row.slug}`)} onMouseEnter={onHover} className={`cursor-pointer border-t border-forest/10 text-forest-deep ${active ? "bg-sage/40" : "hover:bg-forest/[0.02]"}`}>
      <td className="py-3 pl-4 font-mono text-sm font-bold">{row.id}</td>
      <td className="py-3">
        <span className="relative block h-[3.25rem] w-11 overflow-hidden rounded-lg bg-sand">
          <Image src={row.image} alt="" fill sizes="44px" className="object-cover" />
        </span>
      </td>
      <td className="py-3 pr-4">
        <Link href={`/admin/disputes/${row.slug}`} onClick={(event) => event.stopPropagation()} className="block font-semibold hover:underline">
          {row.claim}
        </Link>
        <span className="block text-sm text-forest/65">
          {row.item} · {row.buyer.short} · {row.buyer.city}
        </span>
      </td>
      <td className="py-3 pr-4">{row.creator.name}</td>
      <td className="py-3 pr-4 font-semibold">{naira(row.held)}</td>
      <td className="py-3 pr-4">
        <StatusBadge status={status} />
      </td>
      <td className={`py-3 pr-4 text-sm ${clock.late && status === "mediator" ? "text-clay-deep" : "text-forest/75"}`}>{fixedHere ? "remake ruled · tracking" : clock.text}</td>
    </tr>
  );
}

function Closed({ loading }: { loading: boolean }) {
  const cases = useDisputes();
  const here = cases.closedHere.map((item) => {
    const ruling = cases.ruling(item.id)!;
    return {
      id: item.id,
      slug: item.slug,
      item: item.item,
      creator: item.creator.name,
      buyer: item.buyer.short,
      held: item.held,
      outcome: `${RULE_WORD[ruling.kind]} · ruled ${whenLabel(ruling.at)}`,
    };
  });
  const rows = [
    ...here,
    ...CLOSED_SEED.map((row) => ({
      ...row,
      slug: undefined as string | undefined,
      outcome: row.outcome,
    })),
  ];
  return (
    <>
      <div className={`${opsCard} relative mt-4 overflow-x-auto`}>
        <table className="w-full min-w-[52rem] text-left text-[15px]">
          <thead className="bg-sand/50">
            <tr>
              {["Case", "Order", "Held", "Outcome"].map((head, index) => (
                <th key={head} scope="col" className={`${monoLabel} py-3 pr-4 ${index === 0 ? "pl-4" : ""}`}>
                  {head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <SkeletonRows columns={4} rows={5} />
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="border-t border-forest/10 text-forest-deep">
                  <td className="py-3 pl-4 font-mono text-sm font-bold">
                    {row.slug ? (
                      <Link href={`/admin/disputes/${row.slug}`} className="hover:underline">
                        {row.id}
                      </Link>
                    ) : (
                      row.id
                    )}
                  </td>
                  <td className="py-3 pr-4">
                    <span className="block font-semibold">{row.item}</span>
                    <span className="block text-sm text-forest/65">
                      {row.creator} · {row.buyer}
                    </span>
                  </td>
                  <td className="py-3 pr-4 font-semibold">{naira(row.held)}</td>
                  <td className="py-3 pr-4 text-sm text-forest/75">{row.outcome}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {!loading && (
        <p className="mt-3 text-sm text-forest/60">
          Showing the latest {rows.length} of {cases.counts.closed}.
        </p>
      )}
    </>
  );
}

export const RULE_WORD: Record<string, string> = {
  full: "Full refund",
  partial: "Partial refund",
  remake: "Remake or repair",
  reject: "Claim rejected",
  courier: "Lost by the courier",
};
