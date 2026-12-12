"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import OpsShell, { opsToast } from "@/components/ops/OpsShell";
import { useVerify } from "@/components/ops/verify/useVerify";
import { useDismiss } from "@/lib/use-dismiss";
import {
  CLOSE_AFTER_DAYS,
  dayLabel,
  findApplicant,
  hoursAgo,
  QUEUE_DUE,
  QUEUE_MINE,
  QUEUE_RESUBMITTED,
  REJECT_REASONS,
  slaLabel,
  timeLabel,
  WAITING_SEEDS,
  waitLabel,
  waitWords,
  APPEAL,
  type Applicant,
} from "@/data/verification";

import { Avatar, Badge, Kbd, monoLabel, opsCard } from "@/components/ops/ui";

export { Avatar, Badge, Kbd, monoLabel, opsCard };

type Filter = "all" | "over" | "resubmitted" | "due" | "mine";
type Sort = "oldest" | "newest";

/** /admin/verification — `?demo=loading|empty`, `?show=over|resubmitted|due|mine`. */
export default function VerifyQueue() {
  const router = useRouter();
  const params = useSearchParams();
  const demo = params.get("demo");
  const verify = useVerify();
  const show = (params.get("show") as Filter) ?? "all";
  const filter: Filter = ["all", "over", "resubmitted", "due", "mine"].includes(show) ? show : "all";
  const [sort, setSort] = useState<Sort>("oldest");
  const [cursor, setCursor] = useState(0);
  const [loading, setLoading] = useState(true);
  const [held, setHeld] = useState<Applicant | null>(null);
  const opening = params.get("opening");
  const rejectedId = params.get("rejected");

  useEffect(() => {
    if (demo === "loading") return;
    const timer = window.setTimeout(() => setLoading(false), 450);
    return () => window.clearTimeout(timer);
  }, [demo]);

  const empty = demo === "empty";
  const picked = [APPEAL, ...verify.open]
    .filter((item) => !verify.decided(item.id))
    .filter((item) =>
      filter === "over" ? item.waiting >= 24 && !item.appeal : filter === "resubmitted" ? item.resubmitted : filter === "due" ? item.waiting < 24 && !item.appeal : filter === "mine" ? item.mine : true,
    );
  const rows = sort === "oldest" ? picked : [...picked].reverse();

  // Coming from "Ask for more info": show the next one, then open it.
  const openingRow = opening ? rows.findIndex((row) => row.id === opening) : -1;
  useEffect(() => {
    if (openingRow < 0) return;
    setCursor(openingRow);
    const timer = window.setTimeout(() => router.push(`/admin/verification/${opening}`), 1600);
    return () => window.clearTimeout(timer);
  }, [openingRow, opening, router]);

  function pick(row: Applicant) {
    if (row.heldBy) setHeld(row);
    else router.push(`/admin/verification/${row.id}`);
  }

  function startNext() {
    const next = verify.nextOldest();
    if (next) router.push(`/admin/verification/${next.id}`);
    else opsToast("Nothing left to open — every case is decided or with someone");
  }

  // N for the next oldest, J and K to move, Enter to open.
  useEffect(() => {
    function key(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      if (/INPUT|TEXTAREA|SELECT/.test(target.tagName) || event.metaKey || event.ctrlKey || held) return;
      if (event.key === "n") startNext();
      else if (event.key === "j") setCursor((at) => Math.min(at + 1, rows.length - 1));
      else if (event.key === "k") setCursor((at) => Math.max(at - 1, 0));
      else if (event.key === "Enter" && rows[cursor] && target.tagName !== "BUTTON" && target.tagName !== "A") pick(rows[cursor]);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  const total = empty ? 0 : verify.total;
  const over = empty ? 0 : verify.over;
  const counts: Record<Filter, number> = empty
    ? { all: 0, over: 0, resubmitted: 0, due: 0, mine: 0 }
    : { all: verify.total, over: verify.over, resubmitted: QUEUE_RESUBMITTED - (verify.decided("aba-footwear") ? 1 : 0), due: QUEUE_DUE, mine: QUEUE_MINE - (verify.decided("yinka-adeyemi") ? 1 : 0) };
  const oldest = rows.find((row) => !row.appeal);
  const line = loading || demo === "loading"
    ? "Loading the queue…"
    : empty
      ? "Nothing waiting"
      : filter === "over"
        ? `${over} over the 24-hour SLA · most arrived after Friday's Instagram campaign`
        : `${total} waiting · ${over} over the 24-hour SLA${oldest ? ` · oldest ${waitWords(oldest.waiting)}` : ""}`;
  const shown = filter === "all" ? total : counts[filter];

  return (
    <OpsShell verification={empty ? 0 : undefined}>
      <div className="mx-auto max-w-[73rem]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl text-forest-deep">Creator verification</h1>
            <p className="mt-1 text-forest/70" role="status">
              {line}
              {!empty && !loading && demo !== "loading" && (
                <>
                  {" · "}
                  <Link href="/admin/verification/waiting" className="underline decoration-forest/30 underline-offset-2 hover:text-forest-deep">
                    {verify.waitingCount} waiting on the creator
                  </Link>
                </>
              )}
            </p>
          </div>
          <button type="button" onClick={startNext} className="inline-flex items-center gap-2 rounded-xl bg-clay px-4 py-2.5 font-semibold text-cream hover:bg-clay-deep">
            Start next oldest <Kbd light>N</Kbd>
          </button>
        </div>

        {rejectedId && <Rejected id={rejectedId} />}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label="Show" className="flex flex-wrap gap-2">
            {(
              [
                ["all", "All"],
                ["over", "Over SLA"],
                ["resubmitted", "Resubmitted"],
                ["due", "Due today"],
                ["mine", "With me"],
              ] as const
            ).map(([id, label]) => (
              <Link
                key={id}
                role="tab"
                aria-selected={filter === id}
                href={id === "all" ? "/admin/verification" : `/admin/verification?show=${id}`}
                replace
                className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${filter === id ? "bg-forest-deep text-cream" : "border border-forest/15 bg-white text-forest-deep hover:border-forest/40"}`}
              >
                {label} {counts[id]}
              </Link>
            ))}
          </div>
          <label className="relative">
            <span className="sr-only">Sort</span>
            <select value={sort} onChange={(event) => setSort(event.target.value as Sort)} className="appearance-none rounded-xl border border-forest/15 bg-white py-2 pl-3 pr-9 text-sm font-semibold text-forest-deep">
              <option value="oldest">Oldest first</option>
              <option value="newest">Newest first</option>
            </select>
            <span aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-forest/60">
              ▾
            </span>
          </label>
        </div>

        {empty ? (
          <section className={`${opsCard} mt-4 flex flex-col gap-6 p-8 sm:flex-row sm:items-center`}>
            <span aria-hidden className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-sage text-5xl text-forest-deep">
              ✓
            </span>
            <div>
              <h2 className="font-display text-2xl text-forest-deep">Every creator has been checked</h2>
              <p className="mt-1 text-forest/70">You approved 6 and asked 2 for more info today. Most new applications arrive between 7pm and 11pm.</p>
              <p className="mt-4 flex flex-wrap gap-2">
                <Link href="/admin/moderation" className="rounded-xl bg-forest-deep px-4 py-2.5 text-sm font-semibold text-cream hover:bg-forest">
                  Go to moderation · 128
                </Link>
                <Link href="/admin/dashboard" className="rounded-xl border border-forest/20 bg-white px-4 py-2.5 text-sm font-semibold text-forest-deep hover:border-forest/50">
                  Back to dashboard
                </Link>
              </p>
            </div>
          </section>
        ) : (
          <div className={`${opsCard} relative mt-4 overflow-x-auto`}>
            <table className="w-full min-w-[56rem] text-left text-[15px]">
              <thead className="bg-sand/50">
                <tr>
                  <th className="w-12 py-3 pl-4">
                    <span className="sr-only">Selected</span>
                  </th>
                  {["Creator", "Craft", "Location", "ID type", "Waiting", "SLA 24h", "With"].map((head) => (
                    <th key={head} scope="col" className={`${monoLabel} py-3 pr-4 font-bold`}>
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading || demo === "loading"
                  ? Array.from({ length: 7 }, (_, index) => (
                      <tr key={index} className="border-t border-forest/10" aria-hidden>
                        <td className="py-4 pl-4">
                          <span className="block h-5 w-5 animate-pulse rounded bg-sand" />
                        </td>
                        <td className="py-4 pr-4">
                          <span className="flex items-center gap-3">
                            <span className="h-9 w-9 animate-pulse rounded-full bg-sand" />
                            <span className="h-3 w-32 animate-pulse rounded-full bg-sand" />
                          </span>
                        </td>
                        {[28, 26, 14, 15, 20, 11].map((width, cell) => (
                          <td key={cell} className="py-4 pr-4">
                            <span className="block h-3 animate-pulse rounded-full bg-sand" style={{ width: `${width * 4}px` }} />
                          </td>
                        ))}
                      </tr>
                    ))
                  : rows.map((row, index) => {
                      const sla = slaLabel(row.waiting);
                      const active = index === cursor;
                      return (
                        <tr
                          key={row.id}
                          onClick={() => pick(row)}
                          onMouseEnter={() => setCursor(index)}
                          className={`cursor-pointer border-t border-forest/10 ${active ? "bg-sage/40" : "hover:bg-forest/[0.02]"} ${row.heldBy ? "text-forest/50" : "text-forest-deep"}`}
                        >
                          <td className="py-3 pl-4">
                            <span aria-hidden className={`flex h-5 w-5 items-center justify-center rounded border text-xs ${active ? "border-forest-deep bg-forest-deep text-cream" : "border-forest/25 bg-white"}`}>
                              {active && "✓"}
                            </span>
                          </td>
                          <td className="py-3 pr-4">
                            <span className="flex items-center gap-3">
                              <Avatar src={row.avatar} />
                              <span className="min-w-0">
                                <span className="flex items-center gap-2">
                                  <Link href={`/admin/verification/${row.id}`} onClick={(event) => (event.preventDefault(), event.stopPropagation(), pick(row))} className="truncate font-semibold hover:underline">
                                    {row.shop}
                                  </Link>
                                  {row.resubmitted && <Badge>Resubmitted</Badge>}
                                  {row.appeal && <Badge tone="clay">Appeal</Badge>}
                                </span>
                                <span className="block text-sm text-forest/60">{row.holder}</span>
                              </span>
                            </span>
                          </td>
                          <td className="py-3 pr-4">{row.craft}</td>
                          <td className="py-3 pr-4">{row.city}</td>
                          <td className="py-3 pr-4 font-mono text-sm font-bold">{row.idType}</td>
                          <td className="py-3 pr-4">{waitLabel(row.waiting)}</td>
                          <td className={`py-3 pr-4 font-semibold ${row.appeal ? "text-forest/60" : sla.over ? (row.heldBy ? "text-clay/50" : "text-clay") : ""}`}>{row.appeal ? "appeal · 48h" : sla.text}</td>
                          <td className="py-3 pr-4">{row.heldBy ? row.heldBy.name : row.mine ? "You" : "—"}</td>
                        </tr>
                      );
                    })}
                {!loading && demo !== "loading" && !rows.length && (
                  <tr className="border-t border-forest/10">
                    <td colSpan={8} className="px-4 py-10 text-center text-forest/70">
                      Nothing here right now.{" "}
                      <Link href="/admin/verification" className="font-semibold text-forest-deep underline">
                        Show all
                      </Link>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {!empty && !loading && demo !== "loading" && (
          <>
            {filter === "over" && (
              <p className="mt-4 rounded-2xl border border-clay/40 bg-clay-wash/60 px-4 py-3 text-sm text-forest/80">
                Over-SLA creators get a text saying we&rsquo;re running late. You can pull a colleague in from{" "}
                <Link href="/admin/team" className="font-semibold text-forest-deep underline-offset-2 hover:underline">
                  Team and access
                </Link>
                .
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-forest/65">
              <p className="flex flex-wrap items-center gap-4">
                <span className="flex items-center gap-1.5">
                  <Kbd>N</Kbd> next oldest
                </span>
                <span className="flex items-center gap-1.5">
                  <Kbd>J</Kbd>
                  <Kbd>K</Kbd> move
                </span>
                <span className="flex items-center gap-1.5">
                  <Kbd>↵</Kbd> open
                </span>
              </p>
              <p>
                {rows.length < shown ? `Showing the ${rows.length} oldest of ${shown} · ` : ""}A case is reserved for 10 minutes when you open it.
              </p>
            </div>
          </>
        )}
      </div>

      {held && <HeldDialog applicant={held} onClose={() => setHeld(null)} onNext={startNext} />}
    </OpsShell>
  );
}

/** Someone else has this case open. */
function HeldDialog({ applicant, onClose, onNext }: { applicant: Applicant; onClose: () => void; onNext: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();
  useDismiss(ref, true, onClose);
  const holder = applicant.heldBy!;
  useEffect(() => {
    ref.current?.querySelector("button")?.focus();
  }, []);
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#F2EDE7]/70 px-4">
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="held-title" className={`${opsCard} w-full max-w-xl p-7 shadow-xl`}>
        <div className="flex items-center gap-4">
          <span aria-hidden className="flex h-11 w-11 items-center justify-center rounded-full bg-moss font-semibold text-forest-deep">
            {holder.first.charAt(0)}
          </span>
          <div>
            <h2 id="held-title" className="font-display text-xl text-forest-deep">
              {holder.name} is reviewing {applicant.shop}
            </h2>
            <p className="text-sm text-forest/65">
              Opened {holder.minutes} minutes ago · reserved for {10 - holder.minutes} more
            </p>
          </div>
        </div>
        <p className="mt-4 text-forest/80">Two people can&rsquo;t decide the same case. You can look without acting, or take the next oldest instead.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" onClick={() => (onClose(), onNext())} className="rounded-xl bg-clay px-4 py-2.5 font-semibold text-cream hover:bg-clay-deep">
            Take the next oldest
          </button>
          <button type="button" onClick={() => router.push(`/admin/verification/${applicant.id}?view=1`)} className="rounded-xl border border-forest/20 bg-white px-4 py-2.5 font-semibold text-forest-deep hover:border-forest/50">
            View only
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              opsToast(`Asked ${holder.first} to hand over ${applicant.shop}`);
            }}
            className="rounded-xl border border-forest/20 bg-white px-4 py-2.5 font-semibold text-forest-deep hover:border-forest/50"
          >
            Ask {holder.first} to hand it over
          </button>
        </div>
      </div>
    </div>
  );
}

/** Just rejected: what the creator was sent, with a short time to undo. */
function Rejected({ id }: { id: string }) {
  const verify = useVerify();
  const router = useRouter();
  const applicant = findApplicant(id);
  const decision = verify.decided(id);
  const [left, setLeft] = useState(10);
  useEffect(() => {
    if (!decision) return;
    const timer = window.setInterval(() => setLeft(Math.max(0, 10 - Math.floor((Date.now() - decision.at) / 1000))), 250);
    return () => window.clearInterval(timer);
  }, [decision]);
  if (!applicant || !decision || decision.kind !== "rejected") return null;
  const reason = REJECT_REASONS.find((item) => item.id === decision.reason)!;
  return (
    <section className={`${opsCard} mt-5 flex gap-4 p-5`} aria-live="polite">
      <Avatar src={applicant.avatar} size={44} />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2">
          <span className="text-lg font-semibold text-forest-deep">{applicant.shop} — rejected</span>
          <Badge tone="clay">{reason.badge}</Badge>
          <Badge>{reason.refund ? "Fee refunded" : "Fee kept"}</Badge>
        </p>
        <p className="mt-1 text-sm text-forest/70">What {applicant.first} was sent:</p>
        <p className="mt-2 rounded-xl bg-[#F6EFE5] px-4 py-3 text-forest/85">{decision.message}</p>
      </div>
      {left > 0 ? (
        <button
          type="button"
          onClick={() => {
            verify.undo(id);
            opsToast(`Undone — ${applicant.shop} is back in the queue`);
            router.replace("/admin/verification");
          }}
          className="h-fit shrink-0 font-semibold text-forest-deep hover:text-clay"
        >
          Undo · {left}s
        </button>
      ) : (
        <Link href="/admin/verification" replace aria-label="Dismiss" className="h-fit shrink-0 text-forest/50 hover:text-forest-deep">
          ✕
        </Link>
      )}
    </section>
  );
}

/** /admin/verification/waiting — asked for more info, clock stopped. */
export function VerifyWaiting() {
  const verify = useVerify();
  const now = Date.now();
  const rows = [
    ...verify.asked.map(({ applicant, decision }) => ({
      id: applicant.id,
      shop: applicant.shop,
      holder: applicant.holder,
      avatar: applicant.avatar,
      askedFor: decision.items.map((key) => ({ selfie: "New selfie", id: "Clearer ID photo", name: "name note", making: "Making photo", payout: "Payout account", other: "Something else" })[key]).join(" · "),
      at: decision.at,
    })),
    ...WAITING_SEEDS.map((seed) => ({ ...seed, at: hoursAgo(seed.daysAgo * 24, now).getTime() })),
  ].sort((a, b) => b.at - a.at);
  const asked = (at: number) => {
    const date = new Date(at);
    return new Date(now).toDateString() === date.toDateString() ? `Today, ${timeLabel(date)}` : dayLabel(date);
  };
  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl text-forest-deep">Waiting on the creator</h1>
            <p className="mt-1 text-forest/70">{rows.length} asked for more info · the SLA clock is stopped for these</p>
          </div>
          <Link href="/admin/verification" className="rounded-xl border border-forest/20 bg-white px-4 py-2.5 font-semibold text-forest-deep hover:border-forest/50">
            Back to the queue
          </Link>
        </div>
        <div className={`${opsCard} relative mt-5 overflow-x-auto`}>
          <table className="w-full min-w-[44rem] text-left text-[15px]">
            <thead className="bg-sand/50">
              <tr>
                {["Creator", "Asked for", "Asked", "Auto-close"].map((head) => (
                  <th key={head} scope="col" className={`${monoLabel} px-4 py-3`}>
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const days = CLOSE_AFTER_DAYS - Math.floor((now - row.at) / 86_400_000);
                return (
                  <tr key={row.id} className="border-t border-forest/10 text-forest-deep">
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-3">
                        <Avatar src={row.avatar} />
                        <span>
                          <span className="block font-semibold">{row.shop}</span>
                          <span className="block text-sm text-forest/60">{row.holder}</span>
                        </span>
                      </span>
                    </td>
                    <td className="px-4 py-3">{row.askedFor}</td>
                    <td className="px-4 py-3 font-semibold">{asked(row.at)}</td>
                    <td className={`px-4 py-3 ${days <= 2 ? "font-semibold text-clay" : "text-forest/70"}`}>{days <= 0 ? "closes today" : `closes in ${days}d`}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-4 rounded-2xl border border-clay/40 bg-clay-wash/60 px-4 py-3 text-sm text-forest/80">
          We send a reminder after 3 and 10 days. At 14 days the application closes and the ₦5,000 fee is refunded.
        </p>
      </div>
    </OpsShell>
  );
}
