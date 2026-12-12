"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";

import OpsShell, { opsFlash, opsToast } from "@/components/ops/OpsShell";
import { Approvals, field } from "@/components/ops/fees/FeesHome";
import { clock, dayOf, FinanceReplies, notice, status, useFees, useFeesMe, type RateRequest } from "@/components/ops/fees/useFees";
import { Head, Line, Missing, Modal, ReadOnly, Side, Table, td } from "@/components/ops/logistics/parts";
import { btn, Callout, Initial, monoLabel, opsCard, Switch } from "@/components/ops/ui";
import {
  addDays,
  category,
  CEILING,
  CURRENCIES,
  dayYear,
  daysAway,
  DRESS,
  FINANCE,
  FINANCE_GAP,
  fullDay,
  impact,
  iso,
  longDay,
  m1,
  MANUAL_LIMIT,
  MARGIN_MAX,
  MARGIN_POINT,
  ngn,
  NOTICE_DAYS,
  parse,
  PAYOUT_RULES,
  PIECE,
  RATE_CANDIDATES,
  round,
  shortDay,
  signedNgn,
  STALE_HOURS,
  SUGGESTED_START,
  TAKE,
  today,
  WAIVE_CANDIDATES,
  type CategoryId,
  type Currency,
  type PayoutRule,
} from "@/data/fees";

const box = "mt-1.5 w-full rounded-xl border bg-white px-4 py-3 font-semibold text-forest-deep disabled:bg-forest/[0.03] disabled:text-forest/60";
const edge = (bad: boolean) => (bad ? "border-clay" : "border-forest/15");
const FEES = { label: "Fees and commission", href: "/admin/fees" };

function Frame({ children }: { children: ReactNode }) {
  return (
    <OpsShell>
      <FinanceReplies />
      <div className="mx-auto max-w-[73rem]">{children}</div>
    </OpsShell>
  );
}

function Loading() {
  return (
    <div className={`${opsCard} space-y-3 p-4`} aria-hidden>
      {[0, 1, 2, 3].map((row) => (
        <span key={row} className="block h-9 animate-pulse rounded-lg bg-sand" />
      ))}
    </div>
  );
}

function Err({ id, children }: { id: string; children?: ReactNode }) {
  if (!children) return null;
  return (
    <span id={id} className="mt-1 block text-sm text-clay-deep">
      {children}
    </span>
  );
}

function Summary({ count }: { count: number }) {
  if (!count) return null;
  return (
    <div role="alert" tabIndex={-1} className="rounded-2xl border border-clay/40 bg-clay-wash/60 px-4 py-3 font-semibold text-clay-deep">
      {count === 1 ? "1 thing to fix." : `${count} things to fix.`}
    </div>
  );
}

const toRate = (value: string) => {
  const cleaned = value.replace(/[%\s]/g, "");
  return cleaned === "" ? NaN : Number(cleaned);
};
const toNaira = (value: string) => {
  const cleaned = value.replace(/[₦,\s]/g, "");
  return cleaned === "" ? NaN : Number(cleaned);
};

/** The first Monday creators can be given 30 days' notice for. */
export function earliestStart() {
  return addDays(today(), NOTICE_DAYS);
}
function defaultStart() {
  let day = earliestStart();
  while (parse(day).getDay() !== 1) day = addDays(day, 1);
  return day;
}

function checkRate(value: number, now: number) {
  if (!Number.isFinite(value) || value <= 0) return "Enter the new rate, like 9%.";
  if (value > CEILING) return `Above the ${CEILING}% ceiling. Anything over needs the CEO.`;
  if (value === now) return `That's the rate now.`;
  if (Math.round(value * 2) !== value * 2) return "Use whole or half points, like 9% or 9.5%.";
  return "";
}
function checkStart(starts: string) {
  if (!starts) return "Pick the day it starts.";
  const days = daysAway(starts);
  if (days < 0) return "That's in the past.";
  if (days < NOTICE_DAYS) return `Only ${days} day${days === 1 ? "" : "s"} away — creators must get ${NOTICE_DAYS} days' notice. Earliest is ${longDay(earliestStart()).replace(/ \d{4}$/, "")}.`;
  if (days > 183) return "Pick a day in the next six months.";
  return "";
}

// ——— Change a category's rate ———

export function RateChange({ id }: { id: CategoryId }) {
  const fees = useFees();
  const who = useFeesMe();
  const cat = fees.categories.find((one) => one.id === id)!;
  const state = cat.request ? status(cat.request) : null;
  const ready = fees.ready && who.ready;
  return (
    <Frame>
      {!ready ? (
        <Loading />
      ) : state === "lead" || state === "finance" ? (
        <Waiting request={cat.request!} />
      ) : state === "scheduled" ? (
        <AlreadyScheduled request={cat.request!} />
      ) : state === "sent-back" ? (
        <SentBack request={cat.request!} />
      ) : (
        <ChangeForm id={id} />
      )}
    </Frame>
  );
}

function MonthLike({ id, to, title = "A month like November" }: { id: CategoryId; to: number; title?: string }) {
  const fees = useFees();
  const cat = fees.categories.find((one) => one.id === id)!;
  const base = category(id)!;
  const effect = impact({ ...base, rate: cat.rate }, to);
  const up = effect.points > 0;
  return (
    <Side title={title}>
      <dl className="space-y-2">
        <Line label={up ? "Extra to FITS" : "Less to FITS"} value={signedNgn(effect.extra)} />
        <Line label="Average creator" value={`${signedNgn(-effect.average)} a month`} flag={up} />
        <Line label={up ? "Most affected" : "Helped most"} value={`${base.top.name} · ${signedNgn(-effect.most)}`} />
      </dl>
    </Side>
  );
}

function ChangeForm({ id }: { id: CategoryId }) {
  const fees = useFees();
  const who = useFeesMe();
  const router = useRouter();
  const params = useSearchParams();
  const cat = fees.categories.find((one) => one.id === id)!;
  const [rate, setRate] = useState(params.get("rate") ? `${params.get("rate")}%` : "");
  const [starts, setStarts] = useState(defaultStart());
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState(false);
  const summary = useRef<HTMLDivElement>(null);

  const value = toRate(rate);
  const down = Number.isFinite(value) && value < cat.rate && value > 0;
  const errors = {
    rate: checkRate(value, cat.rate),
    starts: down ? "" : checkStart(starts),
    reason: down || reason.trim() ? "" : "Say why — creators see this.",
  };
  const count = Object.values(errors).filter(Boolean).length;
  const valid = !errors.rate;
  const effect = valid ? impact({ ...category(id)!, rate: cat.rate }, value) : null;
  const startLabel = down ? "today" : shortDay(starts);

  const submit = () => {
    setTried(true);
    if (count) return window.setTimeout(() => summary.current?.querySelector<HTMLElement>("[role=alert]")?.focus(), 0);
    const at = Date.now();
    if (down) {
      if (!who.lead) return;
      fees.set((now) => ({ ...now, lowered: { ...now.lowered, [id]: { at, by: who.me, from: cat.rate, to: value, reason: reason.trim() } } }));
      fees.log("Lowered a commission rate", cat.name, `${cat.rate}% → ${value}% · live now · ${cat.creators} creators told`);
      opsFlash(`${cat.short} lowered to ${value}% — live now`);
      return router.push("/admin/fees");
    }
    const request: RateRequest = {
      id: `${id}-${at.toString(36)}`,
      category: id,
      from: cat.rate,
      to: value,
      starts,
      reason: reason.trim(),
      by: who.me,
      person: who.person,
      at,
      ...(who.lead ? { lead: { at, by: who.me }, financeAsked: at } : {}),
    };
    fees.save(request);
    fees.log("Asked for a rate change", cat.name, `${cat.rate}% → ${value}% from ${longDay(starts)} · "${reason.trim()}"`);
    opsFlash(who.lead ? `Sent to ${FINANCE.name} — your approval counts as the ops lead's` : "Sent to an ops lead, then finance");
    router.push("/admin/fees");
  };

  return (
    <>
      <Head trail={[FEES]} title={cat.name} line={`Now ${cat.rate}% · ${cat.creators} creators · ${m1(cat.sold)} sold in November`}>
        <Link href="/admin/fees" className={btn.ghost}>
          Cancel
        </Link>
      </Head>
      <div ref={summary} className="mt-4">
        {tried && <Summary count={count} />}
      </div>
      <div className="mt-4 grid items-start gap-5 lg:grid-cols-[1fr_21rem]">
        <div className="min-w-0 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className={monoLabel}>New rate</span>
              <input value={rate} onChange={(event) => setRate(event.target.value)} onBlur={() => Number.isFinite(toRate(rate)) && setRate(`${toRate(rate)}%`)} inputMode="decimal" placeholder={`${cat.rate}%`} aria-invalid={tried && Boolean(errors.rate)} aria-describedby="rate-error" className={`${box} ${edge(tried && Boolean(errors.rate))}`} />
              <Err id="rate-error">{tried && errors.rate}</Err>
            </label>
            {down ? (
              <div>
                <p className={monoLabel}>Starts</p>
                <p className={field}>Straight away</p>
              </div>
            ) : (
              <label className="block">
                <span className={monoLabel}>Starts</span>
                <input type="date" value={starts} min={iso(today())} onChange={(event) => setStarts(event.target.value)} aria-invalid={tried && Boolean(errors.starts)} aria-describedby="starts-error starts-day" className={`${box} ${edge(tried && Boolean(errors.starts))}`} />
                {tried && errors.starts ? (
                  <Err id="starts-error">{errors.starts}</Err>
                ) : (
                  starts && (
                    <span id="starts-day" className="mt-1 block text-sm text-forest/70">
                      {longDay(starts)} · {daysAway(starts)} days&apos; notice
                    </span>
                  )
                )}
              </label>
            )}
          </div>
          {tried && errors.starts && <Callout tone="green">Lowering a rate can start straight away — the {NOTICE_DAYS}-day rule only applies to increases.</Callout>}
          <label className="block">
            <span className={monoLabel}>Reason · creators see this</span>
            <input value={reason} onChange={(event) => setReason(event.target.value)} placeholder={down ? "Optional for a decrease" : `e.g. Courier costs for ${cat.short.toLowerCase()} rose this year.`} aria-invalid={tried && Boolean(errors.reason)} aria-describedby="reason-error" className={`${box} ${edge(tried && Boolean(errors.reason))}`} />
            <Err id="reason-error">{tried && errors.reason}</Err>
          </label>
          {effect && (
            <section className={`${opsCard} p-4`}>
              <h2 className={monoLabel}>On a {ngn(PIECE)} piece</h2>
              <dl className="mt-3 space-y-2">
                <Line label="Creator keeps now" value={ngn(effect.keepNow)} />
                <Line label={`Creator keeps from ${startLabel}`} value={ngn(effect.keepThen)} flag={!down} />
                <Line label="Difference" value={`${signedNgn(effect.keepThen - effect.keepNow)} per sale`} flag={!down} />
              </dl>
            </section>
          )}
        </div>
        <div className="space-y-3">
          {effect ? <MonthLike id={id} to={value} /> : <Side title="A month like November"><p className="text-sm text-forest/70">Type a new rate to see what it does to FITS and to creators.</p></Side>}
          <Callout>
            {down ? "Lowering starts straight away and doesn't need a second approver. Orders already placed keep the old rate." : `Orders placed before ${shortDay(starts || defaultStart())} keep the old rate, even if they're paid out later.`}
          </Callout>
          {down && !who.lead ? (
            <ReadOnly who="an ops lead" />
          ) : (
            <button type="button" onClick={submit} className={`${btn.clay} w-full py-3`}>
              {down ? `Lower it to ${value}% now` : "Ask for approval"}
            </button>
          )}
        </div>
      </div>
    </>
  );
}

function Waiting({ request }: { request: RateRequest }) {
  const cat = category(request.category)!;
  return (
    <>
      <Head trail={[FEES]} title={cat.name} line={`${request.from}% → ${request.to}% from ${longDay(request.starts)} · waiting for approval`}>
        <Link href="/admin/fees" className={btn.ghost}>
          Back
        </Link>
      </Head>
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1fr_22rem]">
        <section className={`${opsCard} p-4`}>
          <p className="text-forest/80">
            {request.again?.by ?? request.by} asked at {clock(request.again?.at ?? request.at)}. Only one change per category can be open at a time.
          </p>
          <Link href={`/admin/fees/approvals/${request.id}`} className={`${btn.dark} mt-3`}>
            Open the request
          </Link>
        </section>
        <Approvals request={request} />
      </div>
    </>
  );
}

function AlreadyScheduled({ request }: { request: RateRequest }) {
  const cat = category(request.category)!;
  return (
    <>
      <Head trail={[FEES]} title={cat.name} line={`Now ${request.from}% · going to ${request.to}% on ${longDay(request.starts)}`}>
        <Link href="/admin/fees" className={btn.ghost}>
          Back
        </Link>
      </Head>
      <div className="mt-5 max-w-[46rem] space-y-3">
        <Callout>
          {cat.short} already goes from {request.from}% to {request.to}% on {longDay(request.starts)}, and creators have been told. To change it, cancel that first from the commission page.
        </Callout>
        <Link href={`/admin/fees/notice/${request.id}`} className={btn.ghost}>
          See what creators were sent
        </Link>
      </div>
    </>
  );
}

function SentBack({ request }: { request: RateRequest }) {
  const fees = useFees();
  const who = useFeesMe();
  const router = useRouter();
  const cat = category(request.category)!;
  const back = request.sentBack!;
  const mine = request.person !== null && request.person === who.person;
  const can = mine || who.lead;
  const [rate, setRate] = useState(`${request.to}%`);
  const [starts, setStarts] = useState(back.by === FINANCE.name && parse(request.starts).getMonth() === 0 ? SUGGESTED_START : request.starts);
  const [tried, setTried] = useState(false);
  const [messaging, setMessaging] = useState(false);
  const value = toRate(rate);
  const errors = { rate: checkRate(value, request.from) || (value < request.from ? "Lowering is a different change — withdraw this and start again." : ""), starts: checkStart(starts) };
  const count = Object.values(errors).filter(Boolean).length;

  const again = () => {
    setTried(true);
    if (count) return;
    const at = Date.now();
    fees.save({ ...request, to: value, starts, sentBack: undefined, finance: undefined, lead: who.lead ? { at, by: who.me } : undefined, financeAsked: who.lead ? at : undefined, again: { at, by: who.me } });
    fees.log("Asked again for a rate change", cat.name, `${request.from}% → ${value}% from ${longDay(starts)}`);
    opsFlash(who.lead ? `Sent to ${FINANCE.name} again` : "Sent to an ops lead again");
    router.push("/admin/fees");
  };
  const withdraw = () => {
    fees.save({ ...request, withdrawn: { at: Date.now(), by: who.me } });
    fees.log("Withdrew a rate change", cat.name, `${request.from}% → ${request.to}%`);
    opsFlash("Request withdrawn — nothing was sent to creators");
    router.push("/admin/fees");
  };

  return (
    <>
      <Head trail={[FEES, { label: "Commission", href: "/admin/fees" }]} title={cat.name} line={`${mine ? "Your" : `${request.again?.by ?? request.by}'s`} ${request.from}% → ${request.to}% request was sent back`}>
        {can && (
          <button type="button" onClick={withdraw} className={btn.ghost}>
            Withdraw it
          </button>
        )}
      </Head>
      <section className="mt-4 flex gap-3 rounded-2xl border border-clay/40 bg-white p-4">
        <Initial name={back.by} tone="bg-sand" />
        <div>
          <h2 className="font-semibold text-forest-deep">
            {back.by} sent it back · {clock(back.at)}
          </h2>
          <p className="text-forest/80">&ldquo;{back.note}&rdquo;</p>
        </div>
      </section>
      {can ? (
        <div className="mt-4 max-w-[52rem]">
          {tried && <Summary count={count} />}
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className={monoLabel}>New rate</span>
              <input value={rate} onChange={(event) => setRate(event.target.value)} inputMode="decimal" aria-invalid={tried && Boolean(errors.rate)} className={`${box} ${edge(tried && Boolean(errors.rate))}`} />
              <Err id="again-rate">{tried && errors.rate}</Err>
            </label>
            <label className="block">
              <span className={monoLabel}>Starts</span>
              <input type="date" value={starts} min={iso(today())} onChange={(event) => setStarts(event.target.value)} aria-invalid={tried && Boolean(errors.starts)} className={`${box} ${edge(tried && Boolean(errors.starts))}`} />
              {tried && errors.starts ? <Err id="again-starts">{errors.starts}</Err> : starts && <span className="mt-1 block text-sm text-forest/70">{longDay(starts)}</span>}
            </label>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={again} className={btn.clay}>
              Ask again
            </button>
            <button type="button" onClick={() => setMessaging(true)} className={btn.ghost}>
              Message {back.by.split(" ")[0]}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4">
          <ReadOnly who={`${request.by} or an ops lead`} />
        </div>
      )}
      {messaging && <MessageModal request={request} onClose={() => setMessaging(false)} />}
    </>
  );
}

function MessageModal({ request, onClose }: { request: RateRequest; onClose: () => void }) {
  const fees = useFees();
  const who = useFeesMe();
  const to = request.sentBack!.by;
  const [text, setText] = useState("");
  const [error, setError] = useState(false);
  const send = () => {
    if (!text.trim()) return setError(true);
    fees.set((now) => ({ ...now, messages: [...now.messages, { at: Date.now(), by: who.me, request: request.id, text: text.trim() }] }));
    opsToast(`Sent to ${to}`);
    onClose();
  };
  return (
    <Modal title={`Message ${to}`} id="message-finance" onClose={onClose}>
      <p className="mt-1 text-forest/70">About {category(request.category)!.short.toLowerCase()} {request.from}% → {request.to}%.</p>
      <textarea rows={4} value={text} onChange={(event) => (setText(event.target.value), setError(false))} aria-label="Message" aria-invalid={error} className={`mt-3 w-full rounded-xl border bg-white px-4 py-3 text-forest-deep ${edge(error)}`} />
      {error && <p className="mt-1 text-sm text-clay-deep">Write something first.</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={btn.dark} onClick={send}>
          Send
        </button>
        <button type="button" className={btn.ghost} onClick={onClose}>
          Cancel
        </button>
      </div>
    </Modal>
  );
}

// ——— Approve a request ———

export function Approval({ id }: { id: string }) {
  const fees = useFees();
  const who = useFeesMe();
  const request = fees.request(id);
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState(false);
  const ready = fees.ready && who.ready;

  if (!ready)
    return (
      <Frame>
        <Loading />
      </Frame>
    );
  if (!request)
    return (
      <Frame>
        <Missing what="request" back="/admin/fees" backLabel="Back to fees" />
      </Frame>
    );

  const cat = category(request.category)!;
  const state = status(request);
  const mine = request.person !== null && request.person === who.person;
  const effect = impact(cat, request.to);
  const asked = request.again ?? { at: request.at, by: request.by };

  const approve = () => {
    const at = Date.now();
    fees.save({ ...request, lead: { at, by: who.me }, financeAsked: at });
    fees.log("Approved a rate change", cat.name, `${request.from}% → ${request.to}% from ${longDay(request.starts)} · asked by ${asked.by}`);
    opsToast(`Approved — sent to ${FINANCE.name} for sign-off`);
  };
  const sendBack = () => {
    if (!note.trim()) return setError(true);
    fees.save({ ...request, sentBack: { at: Date.now(), by: who.me, note: note.trim() } });
    fees.log("Sent back a rate change", cat.name, `${request.from}% → ${request.to}% · "${note.trim()}"`);
    opsToast(`Sent back to ${asked.by}`);
    setSending(false);
  };

  return (
    <Frame>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <Initial name={who.me || "?"} size={48} tone="bg-sand" />
          <div className="min-w-0">
            <nav aria-label="Breadcrumb" className="text-sm text-forest/70">
              <Link href="/admin/fees" className="hover:underline">
                Approvals
              </Link>{" "}
              / for {who.me}
            </nav>
            <h1 className="font-display text-3xl text-forest-deep">Approve a rate {request.to > request.from ? "increase" : "change"}?</h1>
            <p className="text-forest/70">
              Asked by {asked.by} at {clock(asked.at)}
              {request.lead && request.lead.by !== asked.by ? ` · ${request.lead.by} approved at ${clock(request.lead.at)}` : ""}
            </p>
          </div>
        </div>
      </div>
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-3">
          <section className={`${opsCard} p-5`}>
            <h2 className={monoLabel}>The change</h2>
            <p className="mt-1 font-display text-2xl text-forest-deep sm:text-3xl">
              {cat.name} · {request.from}% → {request.to}%
            </p>
            <p className="text-forest/70">
              From {longDay(request.starts)} · {notice(request)} days&apos; notice
            </p>
          </section>
          <section className={`${opsCard} p-5`}>
            <h2 className={monoLabel}>Reason given</h2>
            <p className="mt-1 text-forest/80">&ldquo;{request.reason}&rdquo;</p>
          </section>
          {state === "finance" && (
            <section className={`${opsCard} p-4`}>
              <h2 className={monoLabel}>Sign-off</h2>
              <div className="mt-3">
                <Approvals request={request} />
              </div>
              <p className="mt-3 text-sm text-forest/70">Waiting for {FINANCE.name}. Once both approve, the {cat.creators} creators are told and it starts on {shortDay(request.starts)}.</p>
            </section>
          )}
        </div>
        <div className="space-y-3">
          <Side title="A month like November">
            <dl className="space-y-2">
              <Line label="Extra to FITS" value={signedNgn(effect.extra)} />
              <Line label="Creators affected" value={String(cat.creators)} />
              <Line label="Most affected" value={`${cat.top.name} · ${signedNgn(-effect.most)}`} flag />
            </dl>
          </Side>
          {state === "lead" ? (
            sending ? (
              <section className={`${opsCard} p-4`}>
                <label className="block">
                  <span className={monoLabel}>Why it&apos;s going back · {asked.by} sees this</span>
                  <textarea rows={3} value={note} onChange={(event) => (setNote(event.target.value), setError(false))} aria-invalid={error} className={`mt-1.5 w-full rounded-xl border bg-white px-4 py-3 text-forest-deep ${edge(error)}`} />
                </label>
                {error && <p className="mt-1 text-sm text-clay-deep">Say what to change.</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className={btn.danger} onClick={sendBack}>
                    Send back
                  </button>
                  <button type="button" className={btn.ghost} onClick={() => setSending(false)}>
                    Cancel
                  </button>
                </div>
              </section>
            ) : (
              <>
                <button type="button" className={`${btn.dark} w-full py-3`} disabled={mine || !who.lead} onClick={approve}>
                  Approve
                </button>
                <button type="button" className={`${btn.danger} w-full py-3`} disabled={mine || !who.lead} onClick={() => setSending(true)}>
                  Send back with a reason
                </button>
                <p className="text-center text-sm text-forest/70">{mine ? "You can't approve a change you asked for." : !who.lead ? "Only an ops lead can approve. Finance signs off after." : `${FINANCE.name} signs off after you.`}</p>
              </>
            )
          ) : state === "finance" ? (
            <Callout>You&apos;ve done your part — {FINANCE.name} is looking at it.</Callout>
          ) : state === "scheduled" ? (
            <>
              <Callout tone="green">
                Approved by {request.lead!.by} and {request.finance!.by}. {cat.creators} creators were told at {clock(request.finance!.at)}.
              </Callout>
              <Link href={`/admin/fees/notice/${request.id}`} className={`${btn.ghost} w-full`}>
                See what creators were sent
              </Link>
            </>
          ) : state === "sent-back" ? (
            <>
              <Callout>
                {request.sentBack!.by} sent it back: &ldquo;{request.sentBack!.note}&rdquo;
              </Callout>
              <Link href={`/admin/fees/rates/${cat.id}`} className={`${btn.ghost} w-full`}>
                Open it
              </Link>
            </>
          ) : (
            <Callout>{state === "withdrawn" ? `Withdrawn by ${request.withdrawn!.by} at ${clock(request.withdrawn!.at)}.` : `Cancelled by ${request.cancelled!.by} — creators were told it's off.`}</Callout>
          )}
        </div>
      </div>
    </Frame>
  );
}

// ——— What creators were sent ———

function delivered(creators: number, at: number) {
  const minutes = Math.max(0, (Date.now() - at) / 60_000);
  const share = Math.min(1, 0.1 + minutes / 180);
  return { read: Math.round(creators * 0.74 * share), opened: Math.round(creators * 0.6 * share), replies: minutes < 60 ? 0 : Math.max(1, Math.round(creators / 24)) };
}

export function Notice({ id }: { id: string }) {
  const fees = useFees();
  const who = useFeesMe();
  const router = useRouter();
  const ready = fees.ready && who.ready;
  const lowerId = id.startsWith("lower-") ? (id.slice(6) as CategoryId) : null;
  const lowered = lowerId ? fees.state.lowered[lowerId] : undefined;
  const request = lowerId ? undefined : fees.request(id);

  if (!ready)
    return (
      <Frame>
        <Loading />
      </Frame>
    );
  if (!lowered && !request)
    return (
      <Frame>
        <Missing what="message" back="/admin/fees" backLabel="Back to fees" />
      </Frame>
    );

  const cat = category(lowerId ?? request!.category)!;
  const from = lowered?.from ?? request!.from;
  const to = lowered?.to ?? request!.to;
  const told = lowered?.at ?? request!.finance?.at;
  const effect = impact({ ...cat, rate: from }, to);
  const back = (
    <button type="button" className={btn.ghost} onClick={() => router.back()}>
      Back
    </button>
  );

  if (!told)
    return (
      <Frame>
        <Head trail={[FEES, { label: "Commission", href: "/admin/fees" }]} title="Nothing sent yet" line={`${cat.short} ${from}% → ${to}%`}>
          {back}
        </Head>
        <div className="mt-5 max-w-[40rem]">
          <Callout>Creators are told once the ops lead and {FINANCE.name} have both approved.</Callout>
        </div>
      </Frame>
    );

  const reach = delivered(cat.creators, told);
  const up = to > from;
  const why = (lowered ? lowered.reason : request!.reason) || "";

  return (
    <Frame>
      <Head trail={[FEES, { label: "Commission", href: "/admin/fees" }]} title={`What ${cat.creators} creators were sent`} line={`Sent ${dayOf(told)} · in-app, email and SMS summary`}>
        {back}
      </Head>
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[25rem_1fr]">
        <div>
          <figure className="overflow-hidden rounded-[2rem] border-[6px] border-forest-deep bg-forest-deep">
            <p className="px-5 py-4 font-semibold text-cream">FITS Studio</p>
            <div className="rounded-[1.5rem] bg-cream p-5 text-forest-deep">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-clay-deep">A change to your fees</p>
              <h2 className="mt-2 font-display text-2xl leading-tight">{up ? `${cat.short} commission goes from ${from}% to ${to}% on ${shortDay(request!.starts)}` : `${cat.short} commission is now ${to}%, down from ${from}%`}</h2>
              <p className="mt-2 text-forest/80">
                {up ? `Orders placed before ${fullDay(request!.starts)} keep ${from}%. ` : "It's already live. "}On a {ngn(PIECE)} piece you&apos;ll keep {ngn(effect.keepThen)} instead of {ngn(effect.keepNow)}.
              </p>
              <dl className="mt-3 divide-y divide-forest/10 text-sm">
                {why && (
                  <div className="flex justify-between gap-4 py-2.5">
                    <dt className="text-forest/70">Why</dt>
                    <dd className="text-right font-semibold">{why}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-forest/70">Your November sales</dt>
                  <dd className="font-semibold">{m1(cat.top.sold)}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-forest/70">Difference for a month like it</dt>
                  <dd className="font-semibold">{signedNgn(-effect.most)}</dd>
                </div>
              </dl>
              <p className="mt-2 text-sm text-forest/70">Questions? Reply here and Ops will answer.</p>
            </div>
          </figure>
          <figcaption className="mt-2 text-sm text-forest/60">As {cat.top.name} saw it. Each creator sees their own sales.</figcaption>
          {request?.cancelled && (
            <section className={`${opsCard} mt-4 p-4`}>
              <h2 className={monoLabel}>Then, {dayOf(request.cancelled.at)}</h2>
              <p className="mt-1 text-forest/80">{request.cancelled.message}</p>
            </section>
          )}
        </div>
        <div className="space-y-3">
          <Side title="Delivery">
            <dl className="space-y-2">
              <Line label="In the studio" value={`${cat.creators} · ${reach.read} read`} />
              <Line label="Email" value={`${cat.creators} · ${reach.opened} opened`} />
              <Line label="SMS summary" value={`${cat.creators} delivered`} />
            </dl>
          </Side>
          <Side title="Replies">
            <p className="text-forest/80">{reach.replies ? `${reach.replies} creators asked questions — all answered.` : "No replies yet. They come to the ops inbox."}</p>
          </Side>
        </div>
      </div>
    </Frame>
  );
}

// ——— Try a change ———

export function Simulator() {
  const fees = useFees();
  const router = useRouter();
  const [tries, setTries] = useState<Record<string, string>>({});
  const rows = fees.categories.map((cat) => {
    const raw = tries[cat.id] ?? `${cat.rate}%`;
    const value = toRate(raw);
    const ok = Number.isFinite(value) && value > 0 && value <= CEILING;
    return { cat, raw, value: ok ? value : cat.rate, ok, changed: ok && value !== cat.rate };
  });
  const changed = rows.filter((row) => row.changed);
  const delta = rows.reduce((sum, row) => sum + (row.cat.sold * (row.value - row.cat.rate)) / 100, 0);
  const affected = changed.reduce((sum, row) => sum + row.cat.creators, 0);
  const commission = TAKE.commission + delta;
  const rises = changed.some((row) => row.value > row.cat.rate);
  const first = changed[0];

  return (
    <Frame>
      <Head trail={[FEES]} title="Try a change" line="Nothing here is saved or sent — it uses November's orders">
        <button type="button" className={btn.clay} disabled={!first} onClick={() => first && router.push(`/admin/fees/rates/${first.cat.id}?rate=${first.value}`)}>
          Turn this into a request
        </button>
      </Head>
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0">
          <Table label="Try different rates" head={["Category", "Now", "Try"]}>
            {rows.map((row) => (
              <tr key={row.cat.id} className="border-t border-forest/10">
                <td className={`${td} font-semibold`}>{row.cat.name}</td>
                <td className={td}>{row.cat.rate}%</td>
                <td className={td}>
                  <input
                    value={row.raw}
                    onChange={(event) => setTries((now) => ({ ...now, [row.cat.id]: event.target.value }))}
                    inputMode="decimal"
                    aria-label={`Try a rate for ${row.cat.name}`}
                    aria-invalid={!row.ok}
                    className={`w-24 rounded-lg border bg-white px-3 py-1.5 font-display text-lg ${!row.ok ? "border-clay" : "border-forest/15"} ${row.changed ? "text-clay-deep" : "text-forest-deep"}`}
                  />
                </td>
              </tr>
            ))}
          </Table>
          {changed.length > 1 && <p className="mt-3 text-sm text-forest/70">Each category is its own request — you&apos;ll start with {first!.cat.short.toLowerCase()}.</p>}
          {rows.some((row) => !row.ok) && <p className="mt-3 text-sm text-clay-deep">Rates go from 1% to {CEILING}% — anything above needs the CEO.</p>}
        </div>
        <div className="space-y-3">
          <Side title="A month like November">
            <dl className="space-y-2">
              <Line label="FITS commission" value={changed.length ? `${m1(TAKE.commission)} → ${m1(commission)}` : m1(TAKE.commission)} />
              <Line label="Take rate" value={changed.length ? `${TAKE.rate}% → ${((commission / TAKE.sold) * 100).toFixed(1)}%` : `${TAKE.rate}%`} />
              <Line label="Creators affected" value={`${affected} of ${TAKE.creators}`} />
              <Line label="Average creator" value={affected ? `${signedNgn(-round(delta / affected))} a month` : "—"} flag={delta > 0} />
            </dl>
          </Side>
          {rises && <Callout>Raising rates after a promotion month tends to cost more creators than usual. Consider February.</Callout>}
        </div>
      </div>
    </Frame>
  );
}

// ——— Give a creator a different rate ———

export function NewCreatorRate() {
  const fees = useFees();
  const who = useFeesMe();
  const router = useRouter();
  const taken = new Set(fees.creatorRates.filter((one) => !one.ended).map((one) => one.id));
  const choices = RATE_CANDIDATES.filter((one) => !taken.has(one.id));
  const [pick, setPick] = useState(choices[0]?.id ?? "");
  const [rate, setRate] = useState("");
  const [from, setFrom] = useState(iso(today()));
  const [until, setUntil] = useState("2027-05-31");
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState(false);
  const ready = fees.ready && who.ready;

  const creator = choices.find((one) => one.id === pick);
  const cat = creator ? fees.categories.find((one) => one.id === creator.category)! : null;
  const value = toRate(rate);
  const gap = cat && Number.isFinite(value) ? cat.rate - value : 0;
  const needsFinance = gap >= FINANCE_GAP;
  const span = from && until ? (parse(until).getTime() - parse(from).getTime()) / 86_400_000 : 0;
  const errors = {
    rate: !cat ? "" : !Number.isFinite(value) || value <= 0 ? "Enter their rate, like 6%." : value >= cat.rate ? `That's not below the ${cat.rate}% category rate.` : value < 3 ? "Below 3% needs the CEO." : "",
    from: !from ? "Pick a start date." : daysAway(from) < 0 ? "Can't start in the past." : "",
    until: !until ? "Pick an end date — no permanent deals." : span <= 0 ? "Must end after it starts." : span > 366 ? "Special rates can last up to 12 months." : "",
    reason: reason.trim() ? "" : "Say why — only ops sees this.",
  };
  const count = Object.values(errors).filter(Boolean).length;
  const monthly = creator && !errors.rate ? round((creator.sold * gap) / 100, 1000) : 0;

  const submit = () => {
    setTried(true);
    if (count || !creator || !cat) return;
    const at = Date.now();
    fees.set((now) => ({ ...now, creatorRates: [{ id: creator.id, creator: creator.creator, first: creator.first, category: creator.category, rate: value, until, sold: creator.sold, from, reason: reason.trim(), needsFinance, at, by: who.me }, ...now.creatorRates] }));
    fees.log(needsFinance ? "Asked for a creator rate" : "Gave a creator a different rate", creator.creator, `${value}% (category ${cat.rate}%) from ${longDay(from)} until ${longDay(until)} · ${reason.trim()}`);
    opsFlash(needsFinance ? `Sent to ${FINANCE.name} for approval` : `${creator.creator} is on ${value}% until ${dayYear(until)}`);
    router.push("/admin/fees?tab=creators");
  };

  return (
    <Frame>
      <Head trail={[FEES, { label: "Creator rates", href: "/admin/fees?tab=creators" }]} title="Give a creator a different rate">
        <Link href="/admin/fees?tab=creators" className={btn.ghost}>
          Cancel
        </Link>
      </Head>
      {!ready ? (
        <div className="mt-5">
          <Loading />
        </div>
      ) : !choices.length ? (
        <div className="mt-5">
          <Callout>Every creator on the shortlist already has a special rate.</Callout>
        </div>
      ) : (
        <>
          <div className="mt-4">{tried && <Summary count={count} />}</div>
          <div className="mt-4 grid items-start gap-5 lg:grid-cols-[1fr_21rem]">
            <div className="min-w-0 space-y-4">
              <label className="block">
                <span className={monoLabel}>Creator</span>
                <select value={pick} onChange={(event) => setPick(event.target.value)} className={`${box} border-forest/15`}>
                  {choices.map((one) => (
                    <option key={one.id} value={one.id}>
                      {one.creator} · {category(one.category)!.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className={monoLabel}>Their rate</span>
                  <input value={rate} onChange={(event) => setRate(event.target.value)} onBlur={() => Number.isFinite(toRate(rate)) && setRate(`${toRate(rate)}%`)} inputMode="decimal" aria-invalid={tried && Boolean(errors.rate)} className={`${box} ${edge(tried && Boolean(errors.rate))}`} />
                  <Err id="their-rate">{tried && errors.rate}</Err>
                </label>
                <div>
                  <p className={monoLabel}>Category rate</p>
                  <p className={field}>{cat?.rate}%</p>
                </div>
                <label className="block">
                  <span className={monoLabel}>From</span>
                  <input type="date" value={from} min={iso(today())} onChange={(event) => setFrom(event.target.value)} aria-invalid={tried && Boolean(errors.from)} className={`${box} ${edge(tried && Boolean(errors.from))}`} />
                  {tried && errors.from ? <Err id="from-error">{errors.from}</Err> : from && <span className="mt-1 block text-sm text-forest/70">{longDay(from)}</span>}
                </label>
                <label className="block">
                  <span className={monoLabel}>Until</span>
                  <input type="date" value={until} min={from} onChange={(event) => setUntil(event.target.value)} aria-invalid={tried && Boolean(errors.until)} className={`${box} ${edge(tried && Boolean(errors.until))}`} />
                  {tried && errors.until ? <Err id="until-error">{errors.until}</Err> : until && <span className="mt-1 block text-sm text-forest/70">{longDay(until)}</span>}
                </label>
              </div>
              <label className="block">
                <span className={monoLabel}>Reason · only ops sees this</span>
                <textarea rows={3} value={reason} onChange={(event) => setReason(event.target.value)} placeholder={`Exclusive: ${creator?.first ?? "they"} moves the whole range off Etsy to FITS for six months.`} aria-invalid={tried && Boolean(errors.reason)} className={`${box} font-normal ${edge(tried && Boolean(errors.reason))}`} />
                <Err id="why-error">{tried && errors.reason}</Err>
              </label>
            </div>
            <div className="space-y-3">
              <Side title="A month like November">
                {monthly ? (
                  <dl className="space-y-2">
                    <Line label={`${creator!.first} keeps more`} value={signedNgn(monthly)} />
                    <Line label="FITS earns less" value={signedNgn(-monthly)} flag />
                  </dl>
                ) : (
                  <p className="text-sm text-forest/70">Type their rate to see the difference.</p>
                )}
              </Side>
              <Callout>
                {needsFinance ? `${FINANCE_GAP} points or more below the category rate needs finance to approve.` : `Less than ${FINANCE_GAP} points below — no finance sign-off needed.`} {creator?.first} is told the rate and the end date.
              </Callout>
              <button type="button" onClick={submit} className={`${btn.clay} w-full py-3`}>
                {needsFinance ? "Ask for approval" : `Give ${creator?.first} this rate`}
              </button>
            </div>
          </div>
        </>
      )}
    </Frame>
  );
}

// ——— Waive the verification fee ———

export function Waive() {
  const fees = useFees();
  const who = useFeesMe();
  const router = useRouter();
  const done = new Set(fees.state.waived.map((one) => one.id));
  const choices = WAIVE_CANDIDATES.filter((one) => !done.has(one.id));
  const [pick, setPick] = useState(choices[0]?.id ?? "");
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState(false);
  const fee = fees.verification.fee;
  const creator = choices.find((one) => one.id === pick);

  const waive = () => {
    setTried(true);
    if (!reason.trim() || !creator) return;
    fees.set((now) => ({ ...now, waived: [{ id: creator.id, creator: `${creator.name} · ${creator.shop}`, reason: reason.trim(), at: Date.now(), by: who.me }, ...now.waived] }));
    fees.log("Waived a verification fee", `${creator.name} · ${creator.shop}`, `${ngn(fee)} · ${reason.trim()}`);
    opsFlash(`${ngn(fee)} waived for ${creator.name}`);
    router.push("/admin/fees?tab=verification");
  };

  return (
    <Frame>
      <Head trail={[FEES, { label: "Verification fee", href: "/admin/fees?tab=verification" }]} title="Waive the fee">
        <Link href="/admin/fees?tab=verification" className={btn.ghost}>
          Cancel
        </Link>
      </Head>
      <div className="mt-4 max-w-[56rem] space-y-4">
        {!fees.ready ? (
          <Loading />
        ) : !choices.length ? (
          <Callout>Nobody waiting to pay right now.</Callout>
        ) : (
          <>
            <label className="block">
              <span className={monoLabel}>Creator</span>
              <select value={pick} onChange={(event) => setPick(event.target.value)} className={`${box} border-forest/15`}>
                {choices.map((one) => (
                  <option key={one.id} value={one.id}>
                    {one.name} · {one.shop}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className={monoLabel}>Reason · goes in the log</span>
              <input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Bida women's co-operative pilot — 12 glassmakers, fees covered by the partnership." aria-invalid={tried && !reason.trim()} className={`${box} ${edge(tried && !reason.trim())}`} />
              <Err id="waive-why">{tried && !reason.trim() && "Say why — it goes in the log."}</Err>
            </label>
            <button type="button" onClick={waive} className={`${btn.clay} px-12 py-3`}>
              Waive {ngn(fee)}
            </button>
          </>
        )}
      </div>
    </Frame>
  );
}

// ——— Exchange rates by hand / from Stripe ———

export function ExchangeManual() {
  const fees = useFees();
  const who = useFeesMe();
  const router = useRouter();
  const [values, setValues] = useState<Record<Currency["code"], string>>(() => Object.fromEntries(CURRENCIES.map((one) => [one.code, ngn(one.market)])) as Record<Currency["code"], string>);
  const [where, setWhere] = useState("");
  const [tried, setTried] = useState(false);
  const refs = useRef<Record<string, HTMLInputElement | null>>({});
  const ask = fees.state.manualAsk;

  const rows = CURRENCIES.map((one) => {
    const value = toNaira(values[one.code]);
    const ok = Number.isFinite(value) && value > 0;
    const ratio = ok ? value / one.market : 1;
    const change = (ratio - 1) * 100;
    const far = ok && Math.abs(change) > MANUAL_LIMIT;
    const hint = !ok ? "Enter a rate." : ratio >= 8 ? `${Math.round(ratio)}× yesterday's ${ngn(one.market)} — an extra zero?` : ratio <= 0.125 ? `A tenth of yesterday's ${ngn(one.market)} — a missing zero?` : far ? `${change > 0 ? "+" : "−"}${Math.abs(change).toFixed(1)}% from yesterday's ${ngn(one.market)}` : "";
    return { one, value, ok, change, far, hint };
  });
  const far = rows.filter((row) => row.far);
  const bad = rows.some((row) => !row.ok);
  const whereError = tried && !where.trim() ? "Say where the rate came from." : "";
  const example = far[0];
  const pending = ask && !ask.reply;
  const answered = ask?.reply && JSON.stringify(ask.rates) === JSON.stringify(Object.fromEntries(rows.map((row) => [row.one.code, row.value])));

  const use = () => {
    setTried(true);
    if (bad || far.length || !where.trim()) return;
    const rates = Object.fromEntries(rows.map((row) => [row.one.code, row.value])) as Record<Currency["code"], number>;
    fees.set((now) => ({ ...now, exchange: { at: Date.now(), by: who.me, source: "manual", rates, where: where.trim() }, manualAsk: undefined }));
    fees.log("Entered exchange rates by hand", "Exchange rates", `${rows.map((row) => `${row.one.sign}1 = ${ngn(row.value)}`).join(" · ")} · ${where.trim()}`, "settings");
    opsFlash("Rates by hand in use — replaced when the CBN feed is back");
    router.push("/admin/fees?tab=exchange");
  };
  const askFinance = () => {
    setTried(true);
    if (bad || !where.trim()) return;
    const rates = Object.fromEntries(rows.map((row) => [row.one.code, row.value])) as Record<Currency["code"], number>;
    fees.set((now) => ({ ...now, manualAsk: { at: Date.now(), by: who.me, rates, where: where.trim() } }));
    fees.log("Asked finance to confirm exchange rates", "Exchange rates", rows.map((row) => `${row.one.sign}1 = ${ngn(row.value)}`).join(" · "), "settings");
    opsToast(`Sent to ${FINANCE.name}`);
  };
  const fix = () => refs.current[far[0]?.one.code ?? ""]?.focus();

  return (
    <Frame>
      <Head trail={[FEES, { label: "Exchange rates", href: "/admin/fees?tab=exchange" }]} title="Enter today's rate" line={fees.stale ? `CBN feed down for ${STALE_HOURS} hours` : "Used until the next CBN update replaces it"}>
        <Link href="/admin/fees?tab=exchange" className={btn.ghost}>
          Cancel
        </Link>
      </Head>
      {!who.lead && who.ready ? (
        <div className="mt-5">
          <ReadOnly who="an ops lead" />
        </div>
      ) : (
        <div className="mt-4 grid items-start gap-5 lg:grid-cols-[1fr_21rem]">
          <div className="min-w-0 space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              {rows.map((row) => (
                <label key={row.one.code} className="block">
                  <span className={monoLabel}>{row.one.sign}1 =</span>
                  <input
                    ref={(node) => {
                      refs.current[row.one.code] = node;
                    }}
                    value={values[row.one.code]}
                    onChange={(event) => setValues((now) => ({ ...now, [row.one.code]: event.target.value }))}
                    inputMode="decimal"
                    aria-invalid={row.far || !row.ok}
                    className={`${box} ${edge(row.far || !row.ok)}`}
                  />
                  <Err id={`hint-${row.one.code}`}>{row.hint}</Err>
                </label>
              ))}
            </div>
            <label className="block">
              <span className={monoLabel}>Where from</span>
              <input value={where} onChange={(event) => setWhere(event.target.value)} placeholder={`CBN website, NAFEM close ${shortDay(addDays(iso(today()), -1))}`} aria-invalid={Boolean(whereError)} className={`${box} ${edge(Boolean(whereError))}`} />
              <Err id="where-error">{whereError}</Err>
            </label>
          </div>
          <div className="space-y-3">
            {far.length ? (
              <div className="rounded-2xl border border-clay/40 bg-clay-wash/60 px-4 py-3 text-sm text-forest/80">
                <strong className="text-clay-deep">More than {MANUAL_LIMIT}% from yesterday.</strong> At this rate a {example.one.sign}
                {DRESS} dress would cost a buyer {ngn(round(DRESS * example.value, DRESS * example.value >= 100_000 ? 10_000 : 100))}. A rate this far off needs finance to confirm it.
              </div>
            ) : (
              <Side title="Against yesterday">
                <dl className="space-y-2">
                  {rows.map((row) => (
                    <Line key={row.one.code} label={row.one.sign} value={row.ok ? `${row.change >= 0 ? "+" : "−"}${Math.abs(row.change).toFixed(1)}%` : "—"} />
                  ))}
                </dl>
              </Side>
            )}
            {pending ? (
              <Callout>Waiting for {FINANCE.name} to confirm…</Callout>
            ) : answered && ask?.reply && !ask.reply.ok ? (
              <Callout>{FINANCE.name} sent it back: &ldquo;That&apos;s far from yesterday&apos;s rate — it looks like a typo. Check it and enter it again.&rdquo;</Callout>
            ) : answered && ask?.reply?.ok ? (
              <Callout tone="green">{FINANCE.name} confirmed these rates — they&apos;re in use now.</Callout>
            ) : far.length ? (
              <>
                <button type="button" className={`${btn.dark} w-full py-3`} onClick={fix}>
                  Fix it
                </button>
                <button type="button" className={`${btn.ghost} w-full py-3`} onClick={askFinance}>
                  Ask finance to confirm
                </button>
              </>
            ) : (
              <>
                {!bad && <Callout tone="green">Within {MANUAL_LIMIT}% of yesterday, so it can be used straight away. It&apos;s replaced automatically when the feed is back.</Callout>}
                <button type="button" className={`${btn.clay} w-full py-3`} onClick={use}>
                  Use these rates
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </Frame>
  );
}

export function ExchangeStripe() {
  const fees = useFees();
  const who = useFeesMe();
  const router = useRouter();
  const yesterday = shortDay(addDays(iso(today()), -1));
  const use = () => {
    const rates = Object.fromEntries(CURRENCIES.map((one) => [one.code, one.stripe])) as Record<Currency["code"], number>;
    fees.set((now) => ({ ...now, exchange: { at: Date.now(), by: who.me, source: "stripe", rates } }));
    fees.log("Switched to Stripe's exchange rate", "Exchange rates", CURRENCIES.map((one) => `${one.sign}1 = ${ngn(one.stripe)}`).join(" · "), "settings");
    opsFlash("Stripe's rate in use until CBN is back");
    router.push("/admin/fees?tab=exchange");
  };
  return (
    <Frame>
      <Head trail={[FEES, { label: "Exchange rates", href: "/admin/fees?tab=exchange" }]} title="Use Stripe's rate for now">
        <Link href="/admin/fees?tab=exchange" className={btn.ghost}>
          Cancel
        </Link>
      </Head>
      <div className="mt-4 grid items-start gap-5 lg:grid-cols-[1fr_21rem]">
        <Table label="CBN and Stripe rates" head={["Currency", `Last CBN · ${yesterday}`, "Stripe · now", "Difference"]}>
          {CURRENCIES.map((one) => (
            <tr key={one.code} className="border-t border-forest/10">
              <td className={`${td} font-semibold`}>{one.sign}</td>
              <td className={td}>{ngn(one.market)}</td>
              <td className={td}>{ngn(one.stripe)}</td>
              <td className={`${td} text-clay-deep`}>+{(((one.stripe - one.market) / one.market) * 100).toFixed(1)}%</td>
            </tr>
          ))}
        </Table>
        <div className="space-y-3">
          <Callout>Stripe&apos;s rate is 6% higher, so buyers abroad would see prices about 6% lower in naira terms — creators still get their full naira price.</Callout>
          {who.lead ? (
            <button type="button" className={`${btn.clay} w-full py-3`} onClick={use}>
              Use Stripe&apos;s rate until CBN is back
            </button>
          ) : (
            <ReadOnly who="an ops lead" />
          )}
          <Link href="/admin/fees/exchange/manual" className={`${btn.ghost} w-full py-3`}>
            Enter a rate by hand instead
          </Link>
        </div>
      </div>
    </Frame>
  );
}

// ——— Payout and exchange settings ———

export function PayoutsEdit() {
  const fees = useFees();
  const who = useFeesMe();
  if (!fees.ready || !who.ready)
    return (
      <Frame>
        <Loading />
      </Frame>
    );
  return <PayoutsForm />;
}

function PayoutsForm() {
  const fees = useFees();
  const who = useFeesMe();
  const router = useRouter();
  const [within, setWithin] = useState(fees.payouts.within);
  const [smallest, setSmallest] = useState(ngn(fees.payouts.smallest));
  const [margin, setMargin] = useState(`${fees.margin}%`);
  const [rules, setRules] = useState(fees.payoutRules);
  const [tried, setTried] = useState(false);
  const smallValue = toNaira(smallest);
  const marginValue = toRate(margin);
  const errors = {
    smallest: !Number.isFinite(smallValue) || smallValue < 0 ? "Enter an amount, like ₦1,000." : smallValue > 10_000 ? "Keep it at ₦10,000 or less — small sellers would wait too long." : "",
    margin: !Number.isFinite(marginValue) || marginValue < 0 ? "Enter a margin, like 2%." : marginValue > MARGIN_MAX ? `Above ${MARGIN_MAX}% needs finance — buyers complained when it was 3%.` : "",
  };
  const count = Object.values(errors).filter(Boolean).length;
  const marginChanged = !errors.margin && marginValue !== fees.margin;
  const points = marginChanged ? marginValue - fees.margin : 0;

  const save = () => {
    setTried(true);
    if (count) return;
    const at = Date.now();
    fees.set((now) => ({
      ...now,
      payouts: { at, by: who.me, within, smallest: smallValue },
      payoutRules: rules,
      ...(marginChanged ? { margin: { at, by: who.me, from: fees.margin, to: marginValue } } : {}),
    }));
    fees.log("Changed payout settings", "Payouts", `Within ${within}h · smallest ${ngn(smallValue)} · margin ${fees.margin}% → ${marginValue}%`, "settings");
    opsFlash("Payout and exchange settings saved");
    router.push("/admin/fees?tab=payouts");
  };

  return (
    <Frame>
      <Head trail={[FEES, { label: "Payouts", href: "/admin/fees?tab=payouts" }]} title="Payout and exchange settings">
        <Link href="/admin/fees?tab=payouts" className={btn.ghost}>
          Cancel
        </Link>
      </Head>
      {!who.lead ? (
        <div className="mt-5">
          <ReadOnly who="an ops lead" />
        </div>
      ) : (
        <>
          <div className="mt-4">{tried && <Summary count={count} />}</div>
          <div className="mt-4 grid items-start gap-5 lg:grid-cols-[1fr_21rem]">
            <section className={`${opsCard} min-w-0 p-4 sm:p-5`}>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block">
                  <span className={monoLabel}>Pay creators within</span>
                  <select value={within} onChange={(event) => setWithin(Number(event.target.value))} className={`${box} border-forest/15`}>
                    {[24, 48, 72].map((hours) => (
                      <option key={hours} value={hours}>
                        {hours} hours
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className={monoLabel}>Smallest payout</span>
                  <input value={smallest} onChange={(event) => setSmallest(event.target.value)} inputMode="numeric" aria-invalid={tried && Boolean(errors.smallest)} className={`${box} ${edge(tried && Boolean(errors.smallest))}`} />
                  <Err id="smallest-error">{tried && errors.smallest}</Err>
                </label>
                <label className="block">
                  <span className={monoLabel}>Exchange margin</span>
                  <input value={margin} onChange={(event) => setMargin(event.target.value)} onBlur={() => Number.isFinite(toRate(margin)) && setMargin(`${toRate(margin)}%`)} inputMode="decimal" aria-invalid={tried && Boolean(errors.margin)} className={`${box} ${edge(tried && Boolean(errors.margin))}`} />
                  <Err id="margin-error">{tried && errors.margin}</Err>
                </label>
              </div>
              <ul className="mt-4">
                {PAYOUT_RULES.map((rule) => (
                  <li key={rule.key} className="border-b border-forest/10 py-3">
                    <Switch
                      on={rules[rule.key]}
                      onChange={(on) => setRules((now) => ({ ...now, [rule.key as PayoutRule]: on }))}
                      label={
                        <span>
                          <span className="block font-semibold">{rule.short}</span>
                          {rule.key === "weekends" && <span className="block text-sm text-forest/70">Mobile money only</span>}
                        </span>
                      }
                    />
                  </li>
                ))}
              </ul>
            </section>
            <div className="space-y-3">
              <Side title={marginChanged ? `Margin ${fees.margin}% → ${marginValue}%` : `Margin ${fees.margin}%`}>
                {marginChanged ? (
                  <dl className="space-y-2">
                    <Line label="Buyers abroad pay" value={`about ${Math.abs(points)}% ${points < 0 ? "less" : "more"}`} />
                    <Line label="FITS earns" value={`${signedNgn(points * MARGIN_POINT)} a month`} flag={points < 0} />
                  </dl>
                ) : (
                  <p className="text-sm text-forest/70">Each point of margin is about {ngn(MARGIN_POINT)} a month in a month like November.</p>
                )}
              </Side>
              <button type="button" onClick={save} className={`${btn.clay} w-full py-3`}>
                Save settings
              </button>
            </div>
          </div>
        </>
      )}
    </Frame>
  );
}

// ——— One history entry ———

export function HistoryPage({ id }: { id: string }) {
  const fees = useFees();
  const entry = fees.history.find((one) => one.id === id);
  return (
    <Frame>
      {!fees.ready ? (
        <Loading />
      ) : !entry ? (
        <Missing what="history entry" back="/admin/fees?tab=history" backLabel="Back to history" />
      ) : (
        <>
          <Head trail={[FEES, { label: "History", href: "/admin/fees?tab=history" }]} title={entry.title} line={entry.line}>
            <Link href="/admin/fees?tab=history" className={btn.ghost}>
              Back to history
            </Link>
          </Head>
          <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1fr_21rem]">
            <div className="min-w-0 space-y-3">
              <Side title="What changed">
                <dl className="space-y-2">
                  {entry.rows.map((row) => (
                    <Line key={row.label} label={row.label} value={row.value} flag={row.flag} />
                  ))}
                </dl>
              </Side>
              {entry.reason && (
                <section className={`${opsCard} p-4`}>
                  <h2 className={monoLabel}>Reason</h2>
                  <p className="mt-1 text-forest/80">&ldquo;{entry.reason}&rdquo;</p>
                </section>
              )}
            </div>
            <div className="space-y-3">
              <Side title="Who">
                <dl className="space-y-2">
                  {entry.people.map((person, index) => (
                    <Line key={index} label={person.label} value={person.value} />
                  ))}
                </dl>
              </Side>
              {entry.notice && (
                <Link href={`/admin/fees/notice/${entry.notice}`} className={`${btn.ghost} w-full py-3`}>
                  See what creators were sent
                </Link>
              )}
              {entry.audit && (
                <Link href={`/admin/audit?q=${encodeURIComponent(entry.audit)}`} className={`${btn.ghost} w-full py-3`}>
                  Open in the audit log
                </Link>
              )}
            </div>
          </div>
        </>
      )}
    </Frame>
  );
}

