"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import OpsShell, { opsToast } from "@/components/ops/OpsShell";
import { clock, dayOf, FinanceReplies, notice, status, useFees, useFeesMe, type RateRequest } from "@/components/ops/fees/useFees";
import { Line, Modal, Side, Table, td } from "@/components/ops/logistics/parts";
import { Badge, btn, Callout, monoLabel, opsCard, Switch, useLoading } from "@/components/ops/ui";
import {
  addDays,
  category,
  CURRENCIES,
  dayYear,
  daysAway,
  FINANCE,
  fullDay,
  longDay,
  m1,
  m2,
  ngn,
  PAYOUT_RULES,
  PAYOUTS,
  REMIND_DAYS,
  shortDay,
  STALE_HOURS,
  TAKE,
  VERIFICATION,
  VERIFICATION_RULES,
  type VerificationRule,
} from "@/data/fees";

const TABS = [
  { id: "commission", label: "Commission" },
  { id: "creators", label: "Creator rates" },
  { id: "verification", label: "Verification fee" },
  { id: "exchange", label: "Exchange rates" },
  { id: "payouts", label: "Payouts" },
  { id: "history", label: "History" },
] as const;
type Tab = (typeof TABS)[number]["id"];

export const field = "mt-1.5 flex min-h-[3.25rem] w-full items-center rounded-xl border border-forest/15 bg-white px-4 font-semibold text-forest-deep";

export default function FeesHome() {
  const params = useSearchParams();
  const tab: Tab = TABS.find((one) => one.id === params.get("tab"))?.id ?? "commission";
  const demo = params.get("demo");
  const loading = useLoading(demo);
  const fees = useFees();
  const who = useFeesMe();
  const ready = fees.ready && who.ready && !loading;

  // The "feed is down" demo: start the clock once, and again after it was fixed.
  useEffect(() => {
    if (!fees.ready || demo !== "stale" || fees.stale) return;
    fees.set((now) => ({ ...now, stale: Date.now(), cbnTried: undefined }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fees.ready, demo]);

  return (
    <OpsShell>
      <FinanceReplies />
      <div className="mx-auto max-w-[73rem]">
        {ready && fees.stale && <StaleBanner />}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl text-forest-deep">Fees and commission</h1>
            <p className="text-forest/70">
              Take rate this month {TAKE.rate}% · {m1(TAKE.commission)} commission on {m1(TAKE.sold)} sold
            </p>
          </div>
          <Link href="/admin/fees/simulator" className={btn.ghost}>
            Try a change
          </Link>
        </div>

        {ready && tab === "commission" && <CommissionBanners />}
        {ready && tab === "creators" && demo !== "empty" && <EndingBanner />}

        <nav aria-label="Fees sections" className="mt-5 overflow-x-auto border-b border-forest/15">
          <ul className="flex min-w-max gap-6">
            {TABS.map((one, index) => (
              <li key={one.id}>
                <Link
                  href={index === 0 ? "/admin/fees" : `/admin/fees?tab=${one.id}`}
                  replace
                  aria-current={tab === one.id ? "page" : undefined}
                  className={`-mb-px block border-b-2 pb-2.5 font-semibold ${tab === one.id ? "border-clay text-forest-deep" : "border-transparent text-forest/60 hover:text-forest-deep"}`}
                >
                  {one.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-4">
          {!ready ? (
            <Skeleton />
          ) : tab === "commission" ? (
            <Commission />
          ) : tab === "creators" ? (
            <CreatorRates empty={demo === "empty"} />
          ) : tab === "verification" ? (
            <Verification />
          ) : tab === "exchange" ? (
            <Exchange />
          ) : tab === "payouts" ? (
            <Payouts />
          ) : (
            <History />
          )}
        </div>
      </div>
    </OpsShell>
  );
}

function Skeleton() {
  return (
    <div className={`${opsCard} space-y-3 p-4`} aria-hidden data-testid="fees-loading">
      {[0, 1, 2, 3, 4, 5].map((row) => (
        <span key={row} className="block h-9 animate-pulse rounded-lg bg-sand" />
      ))}
    </div>
  );
}

function StaleBanner() {
  return (
    <div role="alert" className="mb-5 rounded-2xl border border-clay/40 bg-clay-wash/60 px-4 py-3 text-sm text-forest/80">
      <strong className="text-clay-deep">The exchange rate hasn&apos;t updated for {STALE_HOURS} hours.</strong> The CBN feed isn&apos;t responding and Stripe&apos;s backup was rejected as 6% away from yesterday&apos;s. Buyers abroad still see yesterday&apos;s rate. After 48 hours, checkout in £, $ and C$ pauses.{" "}
      <Link href="/admin/fees?tab=exchange" className="font-semibold text-clay-deep underline">
        Sort it out
      </Link>
    </div>
  );
}

// ——— Commission ———

function Step({ done, title, sub }: { done: boolean; title: string; sub: string }) {
  return (
    <li className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${done ? "bg-sage/60" : "bg-clay-wash/60"}`}>
      <span aria-hidden className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm ${done ? "bg-forest-deep text-cream" : "bg-clay-soft text-cream"}`}>
        {done ? "✓" : "…"}
      </span>
      <span>
        <span className="block font-semibold text-forest-deep">{title}</span>
        <span className="block text-sm text-forest/70">{sub}</span>
      </span>
    </li>
  );
}

/** Who has signed off a rate change and who's still to. */
export function Approvals({ request }: { request: RateRequest }) {
  return (
    <ul className="space-y-2">
      <Step done={Boolean(request.lead)} title={request.lead ? `${request.lead.by} · Ops lead` : "Ops lead"} sub={request.lead ? `Approved · ${clock(request.lead.at)}` : "Waiting · Tunde B. or Amaka E."} />
      <Step
        done={Boolean(request.finance)}
        title={`${FINANCE.name} · ${FINANCE.role}`}
        sub={request.finance ? `Approved · ${clock(request.finance.at)}` : request.sentBack?.by === FINANCE.name ? `Sent back · ${clock(request.sentBack.at)}` : request.financeAsked ? `Asked · ${clock(request.financeAsked)}` : "Asked once the ops lead approves"}
      />
    </ul>
  );
}

function CommissionBanners() {
  const fees = useFees();
  const who = useFeesMe();
  const [cancelling, setCancelling] = useState<RateRequest | null>(null);
  const todayStart = new Date().setHours(0, 0, 0, 0);

  const withdraw = (request: RateRequest) => {
    fees.save({ ...request, withdrawn: { at: Date.now(), by: who.me } });
    fees.log("Withdrew a rate change", category(request.category)!.name, `${request.from}% → ${request.to}%`);
    opsToast("Request withdrawn — nothing was sent to creators");
  };

  return (
    <div className="mt-5 space-y-3">
      {fees.requests.map((request) => {
        const cat = category(request.category)!;
        const state = status(request);
        const mine = request.person !== null && request.person === who.person;
        if (state === "lead" || state === "finance") {
          const left = request.lead ? 1 : 2;
          return (
            <section key={request.id} className={`${opsCard} grid gap-4 p-4 md:grid-cols-[1fr_22rem] md:items-start`} aria-label={`${cat.short} rate change waiting`}>
              <div>
                <h2 className="font-display text-xl text-forest-deep">
                  Waiting for {left} approval{left > 1 ? "s" : ""}
                </h2>
                <p className="text-forest/70">
                  {cat.short} {request.from}% → {request.to}% from {longDay(request.starts)} · asked by {request.again?.by ?? request.by}
                </p>
                <p className="mt-2 text-sm text-forest/70">
                  Once both approve, the {cat.creators} creators are told today and it starts on {shortDay(request.starts)}.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link href={`/admin/fees/approvals/${request.id}`} className={state === "lead" && who.lead && !mine ? btn.dark : btn.ghost}>
                    {state === "lead" && who.lead && !mine ? "Review" : "Open the request"}
                  </Link>
                  {(mine || who.lead) && (
                    <button type="button" className={btn.ghost} onClick={() => withdraw(request)}>
                      Withdraw the request
                    </button>
                  )}
                </div>
              </div>
              <Approvals request={request} />
            </section>
          );
        }
        if (state === "sent-back")
          return (
            <section key={request.id} className="rounded-2xl border border-clay/40 bg-white p-4" aria-label={`${cat.short} rate change sent back`}>
              <h2 className="font-display text-xl text-forest-deep">
                {request.sentBack!.by} sent the {cat.short.toLowerCase()} change back
              </h2>
              <p className="mt-1 text-forest/80">&ldquo;{request.sentBack!.note}&rdquo;</p>
              <Link href={`/admin/fees/rates/${cat.id}`} className={`${btn.ghost} mt-3`}>
                Open it
              </Link>
            </section>
          );
        if (state === "scheduled")
          return (
            <section key={request.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-forest/15 bg-white px-4 py-3" aria-label={`${cat.short} rate change scheduled`}>
              <div>
                <h2 className="font-display text-lg text-forest-deep">
                  {cat.short} goes from {request.from}% to {request.to}% on {longDay(request.starts)}
                </h2>
                <p className="text-sm text-forest/70">
                  Approved by {request.lead!.by} and {request.finance!.by} · {cat.creators} creators told on {dayOf(request.finance!.at)} · {notice(request)} days&apos; notice
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href={`/admin/fees/notice/${request.id}`} className={btn.ghost}>
                  See what creators were sent
                </Link>
                {(who.lead || mine) && (
                  <button type="button" className={btn.ghost} onClick={() => setCancelling(request)}>
                    Cancel the change
                  </button>
                )}
              </div>
            </section>
          );
        return null;
      })}

      {fees.categories
        .filter((cat) => cat.was !== undefined && fees.state.lowered[cat.id]!.at >= todayStart)
        .map((cat) => (
          <section key={cat.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-moss/60 bg-white px-4 py-3" aria-label={`${cat.short} lowered`}>
            <div>
              <h2 className="font-display text-lg text-forest-deep">
                {cat.short} is now {cat.rate}%, down from {cat.was}%
              </h2>
              <p className="text-sm text-forest/70">
                Live from {clock(fees.state.lowered[cat.id]!.at)} today · {cat.creators} creators told · decreases don&apos;t need a second approver
              </p>
            </div>
            <Link href={`/admin/fees/notice/lower-${cat.id}`} className={btn.ghost}>
              See what they were sent
            </Link>
          </section>
        ))}

      {cancelling && <CancelModal request={cancelling} onClose={() => setCancelling(null)} />}
    </div>
  );
}

function CancelModal({ request, onClose }: { request: RateRequest; onClose: () => void }) {
  const fees = useFees();
  const who = useFeesMe();
  const cat = category(request.category)!;
  const [message, setMessage] = useState(`Good news — the ${cat.short.toLowerCase()} commission change planned for ${fullDay(request.starts)} has been cancelled. Your rate stays at ${request.from}%.`);
  const [error, setError] = useState(false);
  const cancel = () => {
    if (!message.trim()) return setError(true);
    fees.save({ ...request, cancelled: { at: Date.now(), by: who.me, message: message.trim() } });
    fees.log("Cancelled a rate change", cat.name, `${request.from}% → ${request.to}% from ${longDay(request.starts)} · ${cat.creators} creators told`);
    opsToast(`${cat.short} increase cancelled — ${cat.creators} creators told`);
    onClose();
  };
  return (
    <Modal title={`Cancel the ${cat.short.toLowerCase()} increase?`} id="cancel-change" onClose={onClose} wide>
      <p className="mt-1 text-forest/70">The {cat.creators} creators who were told will get a short message saying it&apos;s off.</p>
      <label className="mt-4 block">
        <span className={monoLabel}>Message to creators</span>
        <textarea rows={3} value={message} onChange={(event) => (setMessage(event.target.value), setError(false))} aria-invalid={error} className={`mt-1.5 w-full rounded-xl border bg-white px-4 py-3 text-forest-deep ${error ? "border-clay" : "border-forest/15"}`} />
      </label>
      {error && <p className="mt-1 text-sm text-clay-deep">Write a line for creators — they were told it was coming.</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={btn.danger} onClick={cancel}>
          Cancel the increase
        </button>
        <button type="button" className={btn.ghost} onClick={onClose}>
          Keep it
        </button>
      </div>
    </Modal>
  );
}

function Commission() {
  const fees = useFees();
  return (
    <>
      <Table label="Commission by category" head={["Category", "Rate", "Creators", "Sold · Nov", "Commission", <span key="a" className="sr-only">Action</span>]}>
        {fees.categories.map((cat) => {
          const state = cat.request ? status(cat.request) : null;
          const scheduled = state === "scheduled";
          const waiting = state === "lead" || state === "finance" || state === "sent-back";
          return (
            <tr key={cat.id} className={`border-t border-forest/10 ${scheduled ? "bg-[#F6EFE5]" : cat.was !== undefined ? "bg-sage/40" : ""}`}>
              <td className={`${td} font-semibold`}>{cat.name}</td>
              <td className={`${td} whitespace-nowrap font-display text-lg`}>
                {scheduled ? (
                  <>
                    {cat.rate}% → {cat.request!.to}%
                  </>
                ) : cat.was !== undefined ? (
                  <>
                    {cat.rate}% · was {cat.was}%
                  </>
                ) : (
                  <>
                    {cat.rate}% {waiting && <Badge tone="clay">{cat.request!.to}% asked</Badge>}
                  </>
                )}
              </td>
              <td className={td}>{cat.creators}</td>
              <td className={td}>{m1(cat.sold)}</td>
              <td className={td}>{m2(cat.commission)}</td>
              <td className={`${td} text-right`}>
                <Link href={waiting && state !== "sent-back" ? `/admin/fees/approvals/${cat.request!.id}` : `/admin/fees/rates/${cat.id}`} className="font-semibold text-clay-deep hover:underline" aria-label={`${waiting ? "See the request for" : "Change"} ${cat.name}`}>
                  {waiting ? "See request" : "Change"}
                </Link>
              </td>
            </tr>
          );
        })}
      </Table>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {[
          ["Creators never pay", "Listing, monthly or payout fees"],
          ["Buyers never pay", "A service fee on top of the price"],
          ["Rate changes need", "30 days' notice to creators"],
        ].map(([label, value]) => (
          <section key={label} className={`${opsCard} p-4`}>
            <h2 className={monoLabel}>{label}</h2>
            <p className="mt-1 font-semibold text-forest-deep">{value}</p>
          </section>
        ))}
      </div>
    </>
  );
}

// ——— Creator rates ———

function EndingBanner() {
  const fees = useFees();
  const who = useFeesMe();
  const [extending, setExtending] = useState<string | null>(null);
  const ending = fees.creatorRates.filter((one) => !one.added && !one.ended && !fees.state.rateEnds[one.id] && daysAway(one.until) >= 0 && daysAway(one.until) <= REMIND_DAYS);
  if (!ending.length) return null;

  const letEnd = (id: string) => {
    const deal = ending.find((one) => one.id === id)!;
    const cat = fees.categories.find((one) => one.id === deal.category)!;
    fees.set((now) => ({ ...now, rateEnds: { ...now.rateEnds, [id]: { at: Date.now(), by: who.me, action: "ending" } } }));
    fees.log("Let a creator rate end", deal.creator, `${deal.rate}% ends ${dayYear(deal.until)} · back to ${cat.rate}%`);
    opsToast(`${deal.creator} goes back to ${cat.rate}% on ${shortDay(addDays(deal.until, 1))} — ${deal.first} has been told`);
  };

  return (
    <div className="mt-5 space-y-3">
      {ending.map((deal) => {
        const cat = fees.categories.find((one) => one.id === deal.category)!;
        const days = daysAway(deal.until);
        return (
          <section key={deal.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-clay/30 bg-white px-4 py-3" aria-label={`${deal.creator} rate ending`}>
            <div className="flex items-center gap-4">
              <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-clay-wash font-display text-lg text-clay-deep">
                {days}
              </span>
              <div>
                <h2 className="font-display text-lg text-forest-deep">
                  {deal.creator}&apos;s {deal.rate}% ends on {longDay(deal.until).replace(/ \d{4}$/, "")}
                </h2>
                <p className="text-sm text-forest/70">
                  Back to the {cat.name} rate of {cat.rate}% from {fullDay(addDays(deal.until, 1))}. {deal.first} was told today.
                </p>
              </div>
            </div>
            {who.lead ? (
              <div className="flex flex-wrap gap-2">
                <button type="button" className={btn.ghost} onClick={() => setExtending(deal.id)}>
                  Extend it
                </button>
                <button type="button" className={btn.dark} onClick={() => letEnd(deal.id)}>
                  Let it end
                </button>
              </div>
            ) : (
              <p className="text-sm text-forest/70">An ops lead decides whether to extend it.</p>
            )}
          </section>
        );
      })}
      {extending && <ExtendModal id={extending} onClose={() => setExtending(null)} />}
    </div>
  );
}

function ExtendModal({ id, onClose }: { id: string; onClose: () => void }) {
  const fees = useFees();
  const who = useFeesMe();
  const deal = fees.creatorRates.find((one) => one.id === id)!;
  const options = ["2027-01-31", "2027-02-28", "2027-03-31"];
  const [until, setUntil] = useState(options[1]);
  const [reason, setReason] = useState("");
  const [error, setError] = useState(false);
  const extend = () => {
    if (!reason.trim()) return setError(true);
    fees.set((now) => ({ ...now, rateEnds: { ...now.rateEnds, [id]: { at: Date.now(), by: who.me, action: "extended", until, was: deal.until, reason: reason.trim() } } }));
    fees.log("Extended a creator rate", deal.creator, `${deal.rate}% until ${dayYear(until)} · was ${dayYear(deal.until)} · ${reason.trim()}`);
    opsToast(`${deal.creator} keeps ${deal.rate}% until ${dayYear(until)} — ${deal.first} has been told`);
    onClose();
  };
  return (
    <Modal title={`Extend ${deal.creator}'s ${deal.rate}%?`} id="extend-rate" onClose={onClose}>
      <p className="mt-1 text-forest/70">Same rate, new end date. It doesn&apos;t need finance again.</p>
      <label className="mt-4 block">
        <span className={monoLabel}>Until</span>
        <select value={until} onChange={(event) => setUntil(event.target.value)} className="mt-1.5 w-full rounded-xl border border-forest/15 bg-white px-4 py-3 font-semibold text-forest-deep">
          {options.map((option) => (
            <option key={option} value={option}>
              {longDay(option)}
            </option>
          ))}
        </select>
      </label>
      <label className="mt-3 block">
        <span className={monoLabel}>Reason · only ops sees this</span>
        <input value={reason} onChange={(event) => (setReason(event.target.value), setError(false))} aria-invalid={error} className={`mt-1.5 w-full rounded-xl border bg-white px-4 py-3 text-forest-deep ${error ? "border-clay" : "border-forest/15"}`} />
      </label>
      {error && <p className="mt-1 text-sm text-clay-deep">Say why — it goes in the log.</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={btn.clay} onClick={extend}>
          Extend to {shortDay(until)}
        </button>
        <button type="button" className={btn.ghost} onClick={onClose}>
          Cancel
        </button>
      </div>
    </Modal>
  );
}

function CreatorRates({ empty }: { empty: boolean }) {
  const fees = useFees();
  const rates = empty ? [] : fees.creatorRates;
  if (!rates.length)
    return (
      <section className={`${opsCard} flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:p-8`}>
        <span aria-hidden className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-sand font-display text-4xl text-forest-deep">
          %
        </span>
        <div>
          <h2 className="font-display text-2xl text-forest-deep">Every creator is on their category rate</h2>
          <p className="mt-1 text-forest/70">Special rates are for agreed deals — an exclusive, a launch, or support after a hard month. They always end on a date.</p>
          <Link href="/admin/fees/creators/new" className={`${btn.clay} mt-4`}>
            + Give a creator a different rate
          </Link>
        </div>
      </section>
    );
  return (
    <>
      <Table label="Creators on a different rate" head={["Creator", "Category rate", "Their rate", "Until", <span key="s" className="sr-only">Status</span>]}>
        {rates.map((deal) => {
          const cat = fees.categories.find((one) => one.id === deal.category)!;
          const days = daysAway(deal.until);
          const extended = "extended" in deal && deal.extended;
          const ending = "ending" in deal && deal.ending;
          const badge = deal.ended ? (
            <Badge tone="plain">Ended</Badge>
          ) : deal.added ? (
            <Badge tone={deal.label === "New" ? "green" : "clay"}>{deal.label}</Badge>
          ) : extended ? (
            <Badge>Extended</Badge>
          ) : ending ? (
            <Badge tone="plain">Ends {shortDay(deal.until)}</Badge>
          ) : days <= REMIND_DAYS ? (
            <Badge tone="clay">Ends in {days} days</Badge>
          ) : (
            <Badge>{deal.label}</Badge>
          );
          return (
            <tr key={deal.id} className="border-t border-forest/10">
              <td className={`${td} font-semibold`}>{deal.creator}</td>
              <td className={td}>{cat.rate}%</td>
              <td className={`${td} whitespace-nowrap font-display text-lg ${deal.ended ? "text-forest/60" : ""}`}>{deal.ended ? `${cat.rate}% · ended` : `${deal.rate}%`}</td>
              <td className={td}>{deal.ended ? `ended ${shortDay(deal.until)}` : dayYear(deal.until)}</td>
              <td className={td}>{badge}</td>
            </tr>
          );
        })}
      </Table>
      <Link href="/admin/fees/creators/new" className={`${btn.clay} mt-4`}>
        + Give a creator a different rate
      </Link>
      <div className="mt-4">
        <Callout>Special rates always end on a date — no permanent deals. The creator is told {REMIND_DAYS} days before it ends.</Callout>
      </div>
    </>
  );
}

// ——— Verification fee ———

function Verification() {
  const fees = useFees();
  const who = useFeesMe();
  const [fee, setFee] = useState(String(fees.verification.fee));
  const [abroad, setAbroad] = useState(String(fees.verification.abroad));
  const [errors, setErrors] = useState<{ fee?: string; abroad?: string }>({});
  const feeValue = Number(fee.replace(/[₦,\s]/g, ""));
  const abroadValue = Number(abroad.replace(/[£\s]/g, ""));
  const dirty = feeValue !== fees.verification.fee || abroadValue !== fees.verification.abroad;

  const saveFee = () => {
    const next: typeof errors = {};
    if (!Number.isFinite(feeValue) || feeValue < 1_000 || feeValue > 20_000) next.fee = "Between ₦1,000 and ₦20,000.";
    if (!Number.isFinite(abroadValue) || abroadValue < 1 || abroadValue > 20) next.abroad = "Between £1 and £20.";
    setErrors(next);
    if (Object.keys(next).length) return;
    fees.set((now) => ({ ...now, verification: { at: Date.now(), by: who.me, fee: feeValue, abroad: abroadValue, was: now.verification?.was ?? VERIFICATION.fee } }));
    fees.log("Changed the verification fee", "Verification fee", `${ngn(fees.verification.fee)} → ${ngn(feeValue)} · abroad £${abroadValue}`);
    opsToast(`Verification fee is now ${ngn(feeValue)} — new applications only`);
  };
  const toggle = (key: VerificationRule, on: boolean) => {
    const rule = VERIFICATION_RULES.find((one) => one.key === key)!;
    fees.set((now) => ({ ...now, verificationRules: { ...now.verificationRules, [key]: on } }));
    fees.log(on ? "Turned on a fee rule" : "Turned off a fee rule", "Verification fee", rule.label, "settings");
    opsToast(`${on ? "On" : "Off"}: ${rule.label.charAt(0).toLowerCase()}${rule.label.slice(1)}`);
  };

  return (
    <>
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_21rem]">
        <section className={`${opsCard} min-w-0 p-4 sm:p-5`}>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className={monoLabel}>Fee</span>
              <input value={fee.startsWith("₦") ? fee : `₦${fee}`} onChange={(event) => setFee(event.target.value.replace(/^₦/, ""))} disabled={!who.lead} inputMode="numeric" aria-invalid={Boolean(errors.fee)} className={`mt-1.5 w-full rounded-xl border bg-white px-4 py-3 font-semibold text-forest-deep disabled:bg-forest/[0.03] ${errors.fee ? "border-clay" : "border-forest/15"}`} />
              {errors.fee && <span className="mt-1 block text-sm text-clay-deep">{errors.fee}</span>}
            </label>
            <label className="block">
              <span className={monoLabel}>Creators abroad</span>
              <input value={abroad.startsWith("£") ? abroad : `£${abroad}`} onChange={(event) => setAbroad(event.target.value.replace(/^£/, ""))} disabled={!who.lead} inputMode="numeric" aria-invalid={Boolean(errors.abroad)} className={`mt-1.5 w-full rounded-xl border bg-white px-4 py-3 font-semibold text-forest-deep disabled:bg-forest/[0.03] ${errors.abroad ? "border-clay" : "border-forest/15"}`} />
              {errors.abroad && <span className="mt-1 block text-sm text-clay-deep">{errors.abroad}</span>}
            </label>
          </div>
          {dirty && who.lead && (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button type="button" className={btn.clay} onClick={saveFee}>
                Save the fee
              </button>
              <p className="text-sm text-forest/70">Creators who&apos;ve already paid aren&apos;t affected.</p>
            </div>
          )}
          <ul className="mt-4">
            {VERIFICATION_RULES.map((rule) => (
              <li key={rule.key} className="border-b border-forest/10 py-3">
                <Switch
                  on={fees.verificationRules[rule.key]}
                  disabled={!who.lead}
                  onChange={(on) => toggle(rule.key, on)}
                  label={
                    <span>
                      <span className="block font-semibold">{rule.label}</span>
                      {rule.sub && <span className="block text-sm text-forest/70">{rule.sub}</span>}
                    </span>
                  }
                />
              </li>
            ))}
          </ul>
          {!who.lead && <p className="mt-3 text-sm text-forest/70">Only an ops lead can change the fee or its rules. Anyone can waive it for a creator.</p>}
        </section>
        <Side title="November">
          <dl className="space-y-2">
            <Line label="Paid" value={`${VERIFICATION.november.paid} · ${ngn(VERIFICATION.november.paidAmount)}`} />
            <Line label="Refunded" value={`${VERIFICATION.november.refunded} · ${ngn(VERIFICATION.november.refundedAmount)}`} />
            <Line label="Waived" value={String(VERIFICATION.november.waived)} />
          </dl>
        </Side>
      </div>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-display text-xl text-forest-deep">Waived · December</h2>
        <Link href="/admin/fees/verification/waive" className={btn.ghost}>
          Waive the fee for a creator
        </Link>
      </div>
      <div className="mt-3">
        <Table label="Fees waived this month" head={["Creator", "Reason", "By", <span key="s" className="sr-only">Status</span>]}>
          {fees.waived.map((one) => (
            <tr key={one.id} className="border-t border-forest/10">
              <td className={`${td} font-semibold`}>{one.creator}</td>
              <td className={td}>{one.reason.length > 60 ? `${one.reason.slice(0, 58).trim()}…` : one.reason}</td>
              <td className={`${td} whitespace-nowrap`}>
                {one.by} · {one.at ? (Date.now() - one.at < 5 * 60_000 ? "just now" : clock(one.at)) : one.when}
              </td>
              <td className={td}>
                <Badge>Waived</Badge>
              </td>
            </tr>
          ))}
        </Table>
      </div>
    </>
  );
}

// ——— Exchange rates ———

function Exchange() {
  const fees = useFees();
  const who = useFeesMe();
  const [trying, setTrying] = useState(false);
  const source = fees.state.exchange;
  const retry = () => {
    setTrying(true);
    window.setTimeout(() => {
      setTrying(false);
      fees.set((now) => ({ ...now, cbnTried: Date.now() }));
      fees.log("Retried the CBN rate feed", "Exchange rates", "No answer", "settings");
    }, 1500);
  };
  const updated = fees.stale ? "09:00 yesterday" : source && source.at >= (fees.state.stale ?? 0) ? `${source.source === "manual" ? "By hand" : "Stripe"} · ${clock(source.at)}` : "09:00 today";

  return (
    <>
      {fees.stale && (
        <div className="mb-4">
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/fees/exchange/manual" className={btn.clay}>
              Enter today&apos;s rate by hand
            </Link>
            <Link href="/admin/fees/exchange/stripe" className={btn.ghost}>
              Accept Stripe&apos;s rate
            </Link>
            <button type="button" className={btn.ghost} onClick={retry} disabled={trying}>
              {trying ? "Trying CBN…" : "Retry CBN"}
            </button>
          </div>
          <p className="mt-2 text-sm text-forest/70" aria-live="polite">
            {fees.state.cbnTried && !trying ? `CBN still isn't answering — tried at ${clock(fees.state.cbnTried)}. Buyers abroad keep yesterday's rate.` : ""}
          </p>
          {fees.state.manualAsk && !fees.state.manualAsk.reply && <Callout>Rates by hand are waiting for {FINANCE.name} to confirm.</Callout>}
        </div>
      )}
      {!fees.stale && source && (
        <div className="mb-4">
          <Callout tone="green">
            {source.source === "manual" ? `Entered by hand by ${source.by} at ${clock(source.at)}${source.where ? ` (${source.where})` : ""}.` : `Stripe's rate, chosen by ${source.by} at ${clock(source.at)}.`} Replaced automatically when the CBN feed is back.
          </Callout>
        </div>
      )}
      <Table label="Exchange rates" head={["Currency", "Market rate", "Buyers see", "Margin", "Updated"]}>
        {CURRENCIES.map((one) => {
          const market = fees.rates[one.code];
          return (
            <tr key={one.code} className="border-t border-forest/10">
              <td className={`${td} font-semibold`}>
                {one.sign} {one.name}
              </td>
              <td className={td}>{ngn(market)}</td>
              <td className={td}>{ngn(Math.round(market * (1 - fees.margin / 100)))}</td>
              <td className={td}>{fees.margin}%</td>
              <td className={`${td} ${fees.stale ? "text-clay-deep" : ""}`}>{updated}</td>
            </tr>
          );
        })}
      </Table>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <section className={`${opsCard} p-4`}>
          <h2 className={monoLabel}>Rate source</h2>
          <p className="mt-1 font-semibold text-forest-deep">CBN NAFEM closing rate</p>
          <p className="text-sm text-forest/70">Backup: Stripe&apos;s rate</p>
        </section>
        <section className={`${opsCard} p-4`}>
          <h2 className={monoLabel}>Locked at checkout</h2>
          <p className="mt-1 text-forest/80">The price a buyer sees is the price they pay, even if the rate moves before payout.</p>
        </section>
      </div>
      {who.lead && (
        <p className="mt-3 text-sm text-forest/70">
          The margin is set with payouts.{" "}
          <Link href="/admin/fees/payouts/edit" className="font-semibold text-clay-deep hover:underline">
            Change the margin
          </Link>
        </p>
      )}
    </>
  );
}

// ——— Payouts ———

function Payouts() {
  const fees = useFees();
  const who = useFeesMe();
  const toggle = (key: (typeof PAYOUT_RULES)[number]["key"], on: boolean) => {
    const rule = PAYOUT_RULES.find((one) => one.key === key)!;
    fees.set((now) => ({ ...now, payoutRules: { ...now.payoutRules, [key]: on } }));
    fees.log(on ? "Turned on a payout rule" : "Turned off a payout rule", "Payouts", rule.label, "settings");
    opsToast(`${on ? "On" : "Off"}: ${rule.short.charAt(0).toLowerCase()}${rule.short.slice(1)}`);
  };
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[1fr_21rem]">
      <section className={`${opsCard} min-w-0 p-4 sm:p-5`}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <p className={monoLabel}>Paid within</p>
            <p className={field}>{fees.payouts.within} hours of delivery confirmed</p>
          </div>
          <div>
            <p className={monoLabel}>Smallest payout</p>
            <p className={field}>{ngn(fees.payouts.smallest)}</p>
          </div>
        </div>
        <ul className="mt-4">
          {PAYOUT_RULES.map((rule) => (
            <li key={rule.key} className="border-b border-forest/10 py-3">
              <Switch
                on={fees.payoutRules[rule.key]}
                disabled={!who.lead}
                onChange={(on) => toggle(rule.key, on)}
                label={
                  <span>
                    <span className="block font-semibold">{rule.label}</span>
                    <span className="block text-sm text-forest/70">{rule.sub}</span>
                  </span>
                }
              />
            </li>
          ))}
        </ul>
        {who.lead ? (
          <Link href="/admin/fees/payouts/edit" className={`${btn.ghost} mt-4`}>
            Edit settings
          </Link>
        ) : (
          <p className="mt-3 text-sm text-forest/70">Only an ops lead can change payouts.</p>
        )}
      </section>
      <Side title="November">
        <dl className="space-y-2">
          <Line label="Paid to creators" value={m1(PAYOUTS.november.paid)} />
          <Line label="Transfer fees FITS paid" value={ngn(PAYOUTS.november.fees)} />
          <Line label="Paid on time" value={`${PAYOUTS.november.onTime}%`} />
        </dl>
      </Side>
    </div>
  );
}

// ——— History ———

function History() {
  const fees = useFees();
  return (
    <Table label="Fee and rate history" head={["Date", "Who", "Change", "Approved by"]}>
      {fees.history.map((entry) => (
        <tr key={entry.id} className="border-t border-forest/10">
          <td className={`${td} whitespace-nowrap font-semibold`}>
            <Link href={`/admin/fees/history/${entry.id}`} className="hover:underline">
              {entry.date}
            </Link>
          </td>
          <td className={`${td} whitespace-nowrap`}>{entry.who}</td>
          <td className={td}>
            <Link href={`/admin/fees/history/${entry.id}`} className="hover:underline">
              {entry.change}
            </Link>
          </td>
          <td className={td}>{entry.approved}</td>
        </tr>
      ))}
    </Table>
  );
}
