"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import OpsShell, { opsFlash, opsToast } from "@/components/ops/OpsShell";
import { copyToDraft, short$, StatusBadge } from "@/components/ops/promotions/PromoList";
import { pace, usePromoMe, usePromos, type LivePromo } from "@/components/ops/promotions/usePromos";
import { Badge, btn, Callout, monoLabel, naira, opsCard } from "@/components/ops/ui";
import {
  addDays,
  BUYER_GROUPS,
  categoryText,
  countryText,
  dayMonth,
  daysBetween,
  dealDetail,
  dealText,
  isoDay,
  OPT_COUNTS,
  OPT_IN,
  parseDay,
  payerText,
  reach,
  spanText,
  today,
  TOPUP_LIMIT,
  weekdayDate,
} from "@/data/promotions";

const TOPUP = 400_000;

export function downloadCsv(name: string, rows: (string | number)[][]) {
  const text = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Crumbs({ children }: { children?: ReactNode }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-forest/70">
      <Link href="/admin/promotions" className="hover:text-forest-deep hover:underline">
        Promotions
      </Link>{" "}
      / {children}
    </nav>
  );
}

function Missing({ what = "promotion" }: { what?: string }) {
  return (
    <section className={`${opsCard} p-8`}>
      <h1 className="font-display text-2xl text-forest-deep">No such {what}</h1>
      <p className="mt-1 text-forest/70">It may have been deleted, or the link is wrong.</p>
      <Link href="/admin/promotions" className={`${btn.dark} mt-4`}>
        Back to promotions
      </Link>
    </section>
  );
}

export function Stat({ label, value, line, tone = "text-forest-deep" }: { label: string; value: string; line?: string; tone?: string }) {
  return (
    <section className={`${opsCard} min-w-0 p-4`}>
      <h2 className={monoLabel}>{label}</h2>
      <p className={`mt-1 font-display text-3xl ${tone}`}>{value}</p>
      {line && <p className="text-sm text-forest/65">{line}</p>}
    </section>
  );
}

const payerLine = (promo: LivePromo) => {
  const past = promo.status === "ended";
  if (promo.kind === "delivery") return past ? "FITS paid the courier" : "FITS pays the courier";
  if (promo.payer === "split") return "split 50/50";
  return promo.payer === "fits" ? (past ? "FITS paid" : "FITS pays") : past ? "creators paid" : "creators pay";
};

/** Days of the run so far, and how many it has. */
function dayOf(promo: LivePromo) {
  const total = daysBetween(parseDay(promo.start), parseDay(promo.end)) + 1;
  const day = Math.min(total, Math.max(1, daysBetween(parseDay(promo.start), today()) + 1));
  return { day, total };
}

function daysLeftText(days: number) {
  if (!Number.isFinite(days)) return "plenty left";
  if (days < 1) return "less than a day left";
  const rounded = Math.round(days);
  return `about ${rounded} day${rounded === 1 ? "" : "s"} left`;
}

export function PromoPage({ id }: { id: string }) {
  const router = useRouter();
  const promos = usePromos();
  const { ready, me, lead } = usePromoMe();
  const promo = promos.find(id);
  const [ending, setEnding] = useState(false);
  // Only a link straight to a draft opens the wizard; moving one back to drafts leaves for the list.
  const opened = useRef<string | null>(null);
  if (promo && opened.current === null) opened.current = promo.status;

  useEffect(() => {
    if (promo && opened.current === "draft") router.replace(`/admin/promotions/new?draft=${promo.id}`);
  }, [promo, router]);

  if (!promos.ready || !ready) return <OpsShell>{null}</OpsShell>;
  if (!promo) {
    return (
      <OpsShell>
        <div className="mx-auto max-w-[73rem]">
          <Missing />
        </div>
      </OpsShell>
    );
  }
  if (promo.status === "draft" && opened.current === "draft") return <OpsShell>{null}</OpsShell>;

  const running = promo.status === "live" || promo.status === "paused";
  const { used, daysLeft } = pace(promo);
  const { day, total } = dayOf(promo);
  const capDay = addDays(today(), Math.ceil(Number.isFinite(daysLeft) ? daysLeft : total));
  const leftAfterCap = Math.max(0, daysBetween(capDay, parseDay(promo.end)));
  const alert = running && promo.budget > 0 && used >= 0.9 && !promo.alertDone && !(promo.topup && !promo.topup.approvedAt);
  const creatorsIn = promo.payer !== "fits" && promo.kind !== "delivery";
  const counts = OPT_COUNTS[promo.id];
  const sub = [spanText(promo.start, promo.end), promo.kind === "delivery" ? dealDetail(promo) : dealText(promo), payerLine(promo)];
  if (running) sub.push(`day ${day} of ${total}`);
  if (promo.status === "scheduled" || promo.status === "approval") {
    const until = daysBetween(today(), parseDay(promo.start));
    sub.push(until <= 0 ? "starts today" : `starts in ${until} day${until === 1 ? "" : "s"}`);
  }

  function topup(amount: number) {
    if (amount > TOPUP_LIMIT) {
      promos.change(promo!.id, () => ({ topup: { amount, at: Date.now(), by: me }, alertDone: "topup" }));
      promos.log("Asked to add budget", promo!.name, `${naira(amount)} more · for the finance lead to approve`, "money");
      opsToast(`Sent to the finance lead to approve ${naira(amount)}`);
    } else {
      promos.change(promo!.id, (now) => ({ topup: { amount, at: Date.now(), by: me, approvedAt: Date.now() }, budget: (now.budget ?? promo!.budget) + amount, alertDone: "topup" }));
      promos.log("Added budget", promo!.name, `${naira(amount)} more · budget now ${naira(promo!.budget + amount)}`, "money");
      opsToast(`Added ${naira(amount)} — budget now ${naira(promo!.budget + amount)}`);
    }
  }
  function letStop() {
    promos.change(promo!.id, () => ({ alertDone: "stop" }));
    promos.log("Let a promotion stop at its cap", promo!.name, `${naira(promo!.spent)} of ${naira(promo!.budget)} spent`);
    opsToast(`${promo!.name.split(" · ")[0]} will stop at the cap`);
  }
  function narrow() {
    promos.change(promo!.id, () => ({ countries: ["uk", "us"], alertDone: "narrow" }));
    promos.log("Narrowed a promotion", promo!.name, `${countryText(promo!.countries)} → UK and US`);
    opsToast("Narrowed to UK and US only — Nigerian buyers see normal prices now");
  }
  function pause(on: boolean) {
    promos.change(promo!.id, () => ({ status: on ? "paused" : "live" }));
    promos.log(on ? "Paused a promotion" : "Resumed a promotion", promo!.name, on ? "Buyers see normal prices until it's resumed" : `${dealDetail(promo!)} again`);
    opsToast(on ? `${promo!.name} paused — buyers see normal prices` : `${promo!.name} is live again`);
  }
  function toDrafts() {
    promos.change(promo!.id, () => ({ status: "draft", step: 4, approval: undefined }));
    promos.log("Moved a promotion back to drafts", promo!.name, `Was ${promo!.status === "approval" ? "waiting for approval" : `scheduled for ${dayMonth(promo!.start)}`}`);
    opsFlash(`${promo!.name} moved back to drafts`);
    router.push("/admin/promotions?show=drafts");
  }
  function report() {
    downloadCsv(`${promo!.id}-report.csv`, [
      ["Promotion", promo!.name],
      ["Dates", `${promo!.start} to ${promo!.endedEarly?.at ?? promo!.end}`],
      ["Discount", dealDetail(promo!)],
      ["Who paid", payerText(promo!.payer)],
      ["On", categoryText(promo!.categories)],
      ["For", countryText(promo!.countries)],
      ["Cost to FITS (NGN)", promo!.spent],
      ["Budget (NGN)", promo!.budget],
      ["Orders", promo!.orders],
      ["Extra sales (NGN)", promo!.extra],
      ["New buyers", promo!.newBuyers ?? ""],
      ...(promo!.learned ?? []).map((line) => ["Learned", line]),
    ]);
    promos.change(promo!.id, () => ({ reportAt: Date.now() }));
    opsToast("Report downloaded");
  }
  function again() {
    const copy = copyToDraft(promo!, me, true);
    opsFlash(`Copied to a draft for next year — check the dates`);
    router.push(`/admin/promotions/new?draft=${copy}`);
  }

  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        {alert && (
          <section className="mb-5 rounded-2xl border border-clay/40 bg-white p-4 sm:p-5" aria-labelledby="budget-alert">
            <div className="flex gap-4">
              <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-clay-wash font-bold text-clay-deep">
                !
              </span>
              <div className="min-w-0">
                <h2 id="budget-alert" className="font-display text-lg text-forest-deep">
                  {naira(promo.spent)} of {naira(promo.budget)} spent — {daysLeftText(daysLeft)} at this rate
                </h2>
                <p className="text-forest/75">
                  {promo.autoStop ? "It stops automatically at the cap and buyers see normal prices from then." : "It keeps going past the cap, and FITS pays the extra."} {leftAfterCap > 0 && `${leftAfterCap} day${leftAfterCap === 1 ? "" : "s"} of the promotion would be left.`}
                </p>
                {lead && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button type="button" onClick={() => topup(TOPUP)} className={btn.clay}>
                      Add {naira(TOPUP)}
                    </button>
                    <button type="button" onClick={letStop} className={btn.ghost}>
                      Let it stop at the cap
                    </button>
                    {promo.countries.includes("ng") && promo.countries.includes("uk") && promo.countries.includes("us") && (
                      <button type="button" onClick={narrow} className={btn.ghost}>
                        Narrow to UK and US only
                      </button>
                    )}
                    <button type="button" onClick={() => topup(TOPUP_LIMIT)} className="px-2 text-sm font-semibold text-forest-deep underline">
                      or add {naira(TOPUP_LIMIT)} now
                    </button>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <Crumbs>{promo.status === "ended" ? "ended" : null}</Crumbs>
            <h1 className="flex flex-wrap items-center gap-x-3 gap-y-1 font-display text-3xl text-forest-deep">
              {promo.name}{" "}
              <span className="text-base leading-5">
                <StatusBadge promo={promo} />
              </span>
            </h1>
            <p className="text-forest/70">{sub.join(" · ")}</p>
          </div>
          {lead && (
            <div className="flex flex-wrap gap-2">
              {running && (
                <>
                  <Link href={`/admin/promotions/new?edit=${promo.id}`} className={btn.ghost}>
                    Edit
                  </Link>
                  <button type="button" onClick={() => pause(promo.status === "live")} className={btn.ghost}>
                    {promo.status === "live" ? "Pause" : "Resume"}
                  </button>
                  <button type="button" onClick={() => setEnding(true)} className={btn.danger}>
                    End early
                  </button>
                </>
              )}
              {(promo.status === "scheduled" || promo.status === "approval") && (
                <>
                  {promo.status === "scheduled" && (
                    <Link href={`/admin/promotions/new?edit=${promo.id}`} className={btn.ghost}>
                      Edit
                    </Link>
                  )}
                  <button type="button" onClick={toDrafts} className={btn.ghost}>
                    Move back to drafts
                  </button>
                </>
              )}
              {promo.status === "ended" && (
                <>
                  <button type="button" onClick={report} className={btn.ghost}>
                    Download report
                  </button>
                  <button type="button" onClick={again} className={btn.clay}>
                    Run it again next year
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {promo.topup && !promo.topup.approvedAt && (
          <div className="mt-4">
            <Callout>
              Waiting for the finance lead to approve {naira(promo.topup.amount)} more. Until then it keeps going and {promo.autoStop ? "stops at the current cap" : "runs past the cap"}.
            </Callout>
          </div>
        )}
        {promo.topup?.approvedAt && promo.topup.amount > TOPUP_LIMIT && Date.now() - promo.topup.approvedAt < 10 * 60_000 && (
          <div className="mt-4">
            <Callout tone="green">
              Finance approved {naira(promo.topup.amount)} — the budget is now {naira(promo.budget)}.
            </Callout>
          </div>
        )}
        {promo.alertDone === "stop" && running && (
          <div className="mt-4">
            <Callout tone="green">It&apos;ll stop at the {naira(promo.budget)} cap — {daysLeftText(daysLeft)}. Buyers see normal prices from then.</Callout>
          </div>
        )}
        {promo.alertDone === "narrow" && running && (
          <div className="mt-4">
            <Callout tone="green">Now for buyers in the UK and US only — {daysLeftText(daysLeft)} at this rate.</Callout>
          </div>
        )}
        {promo.status === "approval" && promo.approval && (
          <div className="mt-4">
            <Callout>
              Waiting for {promo.approval.approver} to approve — FITS would lose money on each order. {promo.approval.approver.split(" ")[0]} has been sent the numbers.
            </Callout>
          </div>
        )}
        {promo.approval?.approvedAt && promo.status !== "approval" && Date.now() - promo.approval.approvedAt < 10 * 60_000 && (
          <div className="mt-4">
            <Callout tone="green">
              Approved by {promo.approval.approver} — {promo.status === "live" ? "it's live now" : `it starts ${dayMonth(promo.start)}`}.
            </Callout>
          </div>
        )}
        {promo.endedEarly && (
          <div className="mt-4">
            <Callout>
              Ended early on {dayMonth(promo.endedEarly.at)} by {promo.endedEarly.by}: &ldquo;{promo.endedEarly.reason}&rdquo;
            </Callout>
          </div>
        )}

        {running && (
          <>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Stat label="Orders using it" value={promo.orders.toLocaleString("en-NG")} line={promo.ordersShare ?? (promo.orders ? undefined : "just started")} />
              <Stat label="Extra sales" value={short$(promo.extra)} line={promo.extraVs ?? "counted from tomorrow"} />
              {promo.payer !== "creator" && <Stat label="FITS share spent" value={naira(promo.spent)} line={promo.budget ? `of ${naira(promo.budget)} · ${Math.round(used * 100)}%` : undefined} tone={used >= 0.9 ? "text-clay-deep" : "text-forest-deep"} />}
              {promo.extra > 0 && promo.spent > 0 && <Stat label="Cost per extra ₦1" value={`₦${(promo.spent / promo.extra).toFixed(2)}`} line={promo.spent / promo.extra < 0.2 ? "well under the ₦0.20 target" : "over the ₦0.20 target"} />}
            </div>
            {promo.daily && promo.daily.length > 1 && <SpendChart promo={promo} />}
          </>
        )}

        {promo.status === "ended" && (
          <>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Stat label="Cost to FITS" value={short$(promo.spent)} line={promo.payer === "creator" ? "creators paid for it" : promo.budget ? `of ${short$(promo.budget)} budget` : undefined} />
              <Stat label="Extra sales" value={short$(promo.extra)} line={promo.extraVs} />
              {promo.newBuyers !== undefined ? <Stat label="New buyers" value={promo.newBuyers.toLocaleString("en-NG")} line={promo.newBuyersNote} /> : <Stat label="Orders using it" value={promo.orders.toLocaleString("en-NG")} line={promo.ordersShare} />}
              {promo.cameBack ? <Stat label={promo.cameBack.label} value={promo.cameBack.value} line="of those new buyers" /> : promo.extra > 0 && promo.spent > 0 ? <Stat label="Sales per ₦1 of discount" value={`₦${(promo.extra / promo.spent).toFixed(2)}`} /> : null}
            </div>
            {promo.learned && (
              <section className={`${opsCard} mt-4 p-4 sm:p-5`}>
                <h2 className={monoLabel}>What we learned</h2>
                <ul className="mt-2 space-y-1.5 text-forest-deep">
                  {promo.learned.map((line) => (
                    <li key={line}>· {line}</li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}

        {(promo.status === "scheduled" || promo.status === "approval" || promo.status === "ended") && (
          <section className={`${opsCard} mt-4 p-4 sm:p-5`}>
            <h2 className={monoLabel}>The promotion</h2>
            <dl className="mt-3 grid gap-2 md:grid-cols-2">
              {[
                ["Discount", dealDetail(promo)],
                ...(promo.code ? [["Code", promo.code]] : []),
                ["Who pays", payerText(promo.kind === "delivery" ? "fits" : promo.payer)],
                ["On", `${categoryText(promo.categories)} · ${reach(promo).pieces.toLocaleString("en-NG")} pieces`],
                ["For", `${countryText(promo.countries)} · ${BUYER_GROUPS.find((group) => group.key === promo.buyers)?.label.toLowerCase()}`],
                ["When", `${weekdayDate(promo.start)} – ${weekdayDate(promo.end)}`],
                ...(promo.budget ? [["Budget", `${naira(promo.budget)} FITS share`]] : []),
                ...(promo.approvedBy ? [["Approved by", promo.approvedBy]] : []),
                ...(promo.createdBy ? [["Set up by", promo.createdBy]] : []),
              ].map(([label, value]) => (
                <div key={label} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg bg-[#F6EFE5] px-3.5 py-2.5">
                  <dt className="text-forest-deep">{label}</dt>
                  <dd className="text-right font-semibold text-forest-deep">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {creatorsIn && promo.status !== "ended" && (
          <Link href={`/admin/promotions/${promo.id}/creators`} className={`${opsCard} mt-4 flex items-center justify-between gap-4 p-4 hover:border-forest/30`}>
            <span>
              <span className="block font-semibold text-forest-deep">Creators taking part</span>
              <span className="block text-sm text-forest/70">{counts ? `${counts.in} in · ${counts.out} opted out · ${counts.none} ${promo.start > isoDay(today()) ? "haven't answered" : "didn't answer"}` : `${reach(promo).creators} creators told · answers come in over the next few days`}</span>
            </span>
            <span aria-hidden className="text-forest/60">
              →
            </span>
          </Link>
        )}

        {lead && running && promo.budget > 0 && promo.budget - promo.spent > 0 && !alert && <p className="mt-4 text-sm text-forest/60">Adding more than {naira(TOPUP_LIMIT)} to a budget needs the finance lead to approve.</p>}
        {alert && <p className="mt-4 rounded-2xl border border-clay/40 bg-clay-wash/60 px-4 py-3 text-sm text-forest/80">Adding more than {naira(TOPUP_LIMIT)} needs the finance lead to approve.</p>}
      </div>
      {ending && <EndEarly promo={promo} onClose={() => setEnding(false)} onPause={() => (setEnding(false), pause(true))} />}
    </OpsShell>
  );
}

function SpendChart({ promo }: { promo: LivePromo }) {
  const points = promo.daily!;
  const width = 1000;
  const height = 170;
  const top = Math.max(promo.budget, ...points) * 1.05;
  const x = (index: number) => (index / (points.length - 1)) * width;
  const y = (value: number) => height - (value / top) * height;
  const path = points.map((value, index) => `${index ? "L" : "M"}${x(index).toFixed(1)},${y(value).toFixed(1)}`).join(" ");
  const lastDay = addDays(parseDay(promo.start), points.length - 1);
  return (
    <section className={`${opsCard} mt-4 p-4 sm:p-5`}>
      <h2 className="font-semibold text-forest-deep">FITS share spent, cumulative</h2>
      <figure className="mt-4">
        <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" role="img" aria-label={`FITS share spent rose to ${naira(points[points.length - 1])} by ${dayMonth(isoDay(lastDay))}, against a ${naira(promo.budget)} cap`} className="block w-full" style={{ height }}>
          {promo.budget > 0 && <line x1={0} x2={width} y1={y(promo.budget)} y2={y(promo.budget)} className="stroke-clay" strokeWidth={1.5} strokeDasharray="6 6" vectorEffect="non-scaling-stroke" />}
          <path d={path} fill="none" className="stroke-forest-deep" strokeWidth={2.5} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <figcaption className="mt-3 flex justify-between gap-3 text-xs text-forest/55">
          <span>{dayMonth(promo.start)}</span>
          {promo.budget > 0 && <span>dashed line: {naira(promo.budget)} cap</span>}
          <span>{dayMonth(isoDay(lastDay))}</span>
        </figcaption>
      </figure>
    </section>
  );
}

function EndEarly({ promo, onClose, onPause }: { promo: LivePromo; onClose: () => void; onPause: () => void }) {
  const promos = usePromos();
  const { me } = usePromoMe();
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const counts = OPT_COUNTS[promo.id];
  useEffect(() => {
    box.current?.querySelector<HTMLTextAreaElement>("textarea")?.focus();
    const key = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);
  const short = promo.name.split(" · ")[0];
  function end() {
    setTried(true);
    if (reason.trim().length < 8) return;
    promos.change(promo.id, () => ({ status: "ended", endedEarly: { at: isoDay(today()), reason: reason.trim(), by: me } }));
    promos.log("Ended a promotion early", promo.name, reason.trim(), "settings");
    opsToast(`${short} ended — prices are back to normal`);
    onClose();
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#F2EDE7]/80 px-4" role="dialog" aria-modal="true" aria-labelledby="end-title">
      <div ref={box} className={`${opsCard} w-full max-w-[37rem] p-6 shadow-xl`}>
        <h2 id="end-title" className="font-display text-2xl text-forest-deep">
          End &ldquo;{short}&rdquo; now?
        </h2>
        <p className="mt-1 text-forest/70">Prices go back to normal straight away. This can&apos;t be undone — you&apos;d need a new promotion.</p>
        <ul className="mt-4 space-y-1.5 text-forest-deep">
          <li>· Orders already paid keep their discount</li>
          <li>· Carts with a discounted piece show the new price at checkout</li>
          <li>· {counts ? `${counts.in + counts.none} creators are` : promo.payer === "fits" ? "Creators are" : `${reach(promo).creators} creators are`} told it ended early</li>
        </ul>
        <label className="mt-4 block">
          <span className="font-semibold text-forest-deep">
            Reason <span className="font-normal text-forest/65">· shown in the log</span>
          </span>
          <textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={2} placeholder="e.g. Budget used up early; moving the rest to Christmas week." className={`mt-1.5 w-full rounded-xl border-2 px-4 py-3 text-forest-deep ${tried && reason.trim().length < 8 ? "border-clay" : "border-forest/20"}`} />
        </label>
        {tried && reason.trim().length < 8 && <p className="text-sm text-clay-deep">Say why in a few words — the team sees this in the log.</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={end} className={btn.danger}>
            End now
          </button>
          <button type="button" onClick={onPause} className={btn.ghost}>
            Pause instead
          </button>
          <button type="button" onClick={onClose} className={btn.ghost}>
            Keep it running
          </button>
        </div>
      </div>
    </div>
  );
}

export function CreatorsPage({ id }: { id: string }) {
  const promos = usePromos();
  const { ready, me, lead } = usePromoMe();
  const promo = promos.find(id);
  if (!promos.ready || !ready) return <OpsShell>{null}</OpsShell>;
  if (!promo || promo.payer === "fits" || promo.kind === "delivery") {
    return (
      <OpsShell>
        <div className="mx-auto max-w-[73rem]">
          {promo ? (
            <section className={`${opsCard} p-8`}>
              <h1 className="font-display text-2xl text-forest-deep">Creators don&apos;t opt in to this one</h1>
              <p className="mt-1 text-forest/70">FITS pays for {promo.name}, so every creator&apos;s pieces are in and they&apos;re paid as usual.</p>
              <Link href={`/admin/promotions/${promo.id}`} className={`${btn.dark} mt-4`}>
                Back to {promo.name}
              </Link>
            </section>
          ) : (
            <Missing />
          )}
        </div>
      </OpsShell>
    );
  }
  const open = promo.start > isoDay(today()) && promo.status !== "ended";
  const closes = isoDay(addDays(parseDay(promo.start), -1));
  const reached = reach(promo);
  const counts = OPT_COUNTS[promo.id] ?? { in: 0, out: 0, none: reached.creators };
  const fresh = !OPT_COUNTS[promo.id];
  const rows = OPT_IN.map((row) => (fresh ? { ...row, answer: "none" as const, only: undefined, said: undefined } : row));
  const reminded = promo.reminded;
  const said = rows.find((row) => row.said);
  const halves = promo.payer === "split" ? `${promo.percent / 2}%` : `${promo.percent}%`;
  function remind() {
    promos.change(promo!.id, () => ({ reminded: { at: Date.now(), by: me } }));
    promos.log("Reminded creators about a promotion", promo!.name, `${counts.none} who haven't answered · opt-out closes ${weekdayDate(closes)}`);
    opsToast(`Reminded ${counts.none} creators — they have until ${weekdayDate(closes)}`);
  }
  const summary = open ? `${counts.in} in · ${counts.out} opted out · ${counts.none} haven't answered · opt-out closes ${weekdayDate(closes)}` : `${counts.in + counts.none} took part · ${counts.out} opted out · opt-out closed ${weekdayDate(closes)}`;
  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <Crumbs>
              <Link href={`/admin/promotions/${promo.id}`} className="hover:text-forest-deep hover:underline">
                {promo.name.split(" · ")[0]}
              </Link>
            </Crumbs>
            <h1 className="font-display text-3xl text-forest-deep">Creators taking part</h1>
            <p className="text-forest/70">{summary}</p>
          </div>
          {lead && open && counts.none > 0 && (
            <button type="button" onClick={remind} disabled={Boolean(reminded)} className={btn.clay}>
              {reminded ? "Reminded today" : `Remind the ${counts.none}`}
            </button>
          )}
        </div>
        <section className={`${opsCard} mt-4 overflow-hidden`}>
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[36rem] text-left text-[15px]">
              <thead className="bg-sand/50">
                <tr>
                  <th scope="col" className={`${monoLabel} py-3 pl-4`}>
                    Creator
                  </th>
                  <th scope="col" className={`${monoLabel} py-3 pr-4`}>
                    Pieces included
                  </th>
                  <th scope="col" className={`${monoLabel} py-3 pr-4`}>
                    <span className="sr-only">Answer</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-t border-forest/10 text-forest-deep">
                    <td className="py-3 pl-4 pr-4">
                      <span className="flex items-center gap-3">
                        <Image src={row.avatar} alt="" width={32} height={32} className="h-8 w-8 rounded-full object-cover" />
                        <span className="font-semibold">{row.shop}</span>
                      </span>
                    </td>
                    <td className="py-3 pr-4">{row.pieces} pieces</td>
                    <td className="py-3 pr-4">
                      {row.answer === "in" ? <Badge>In</Badge> : row.answer === "out" ? <Badge tone="clay">Opted out</Badge> : row.answer === "some" ? <Badge>In · {row.only} pieces only</Badge> : <Badge tone="plain">{open ? "No answer" : "In · didn't answer"}</Badge>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="border-t border-forest/10 px-4 py-3 text-sm text-forest/60">
            The {rows.length} with the most pieces · {reached.creators} creators in all
          </p>
        </section>
        <div className="mt-4">
          <Callout>
            Anyone who doesn&apos;t answer is counted in{promo.payer === "split" ? ` and gives up ${halves} on each piece` : ""}.{said && ` ${said.shop} said: “${said.said}”`}
          </Callout>
        </div>
      </div>
    </OpsShell>
  );
}
