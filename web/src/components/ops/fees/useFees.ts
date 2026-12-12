"use client";

import { useEffect } from "react";

import { opsToast } from "@/components/ops/OpsShell";
import { useAudit, useAuditMe } from "@/components/ops/audit/useAudit";
import { makeStore } from "@/components/ops/ui";
import { useOps } from "@/components/ops/useOps";
import { shortName } from "@/data/ops";
import type { AuditType, PersonId } from "@/data/audit";
import {
  CATEGORIES,
  CREATOR_RATES,
  CURRENCIES,
  FINANCE,
  FINANCE_REPLY_MS,
  HISTORY,
  JANUARY_NOTE,
  MARGIN,
  MARGIN_POINT,
  PAYOUT_RULES,
  PAYOUTS,
  SEEDED_REQUEST,
  VERIFICATION,
  VERIFICATION_RULES,
  WAIVED,
  category,
  addDays,
  dayYear,
  iso,
  longDay,
  ngn,
  parse,
  shortDay,
  today,
  type Category,
  type CategoryId,
  type CreatorRate,
  type Currency,
  type HistoryEntry,
  type PayoutRule,
  type VerificationRule,
} from "@/data/fees";

type Done = { at: number; by: string };
type Code = Currency["code"];

export type RateRequest = {
  id: string;
  category: CategoryId;
  from: number;
  to: number;
  starts: string;
  reason: string;
  by: string;
  person: PersonId | null;
  at: number;
  /** The ops-lead approval. A lead asking counts as one. */
  lead?: Done;
  /** When finance was asked: once the ops lead is in. */
  financeAsked?: number;
  finance?: Done;
  sentBack?: Done & { note: string };
  withdrawn?: Done;
  cancelled?: Done & { message: string };
  /** Asked again after being sent back. */
  again?: Done;
};

export type AddedRate = Omit<CreatorRate, "label" | "ended"> & Done & { from: string; reason: string; needsFinance: boolean; financeAt?: number };

type State = {
  requests: RateRequest[];
  lowered: Partial<Record<CategoryId, Done & { from: number; to: number; reason?: string }>>;
  creatorRates: AddedRate[];
  rateEnds: Record<string, Done & { action: "extended" | "ending"; until?: string; was?: string; reason?: string }>;
  verification?: Done & { fee: number; abroad: number; was: number };
  verificationRules: Partial<Record<VerificationRule, boolean>>;
  waived: ({ id: string; creator: string; reason: string } & Done)[];
  /** When the "feed is down" demo began. */
  stale?: number;
  cbnTried?: number;
  exchange?: Done & { source: "manual" | "stripe"; rates: Record<Code, number>; where?: string };
  manualAsk?: Done & { rates: Record<Code, number>; where: string; reply?: { at: number; ok: boolean } };
  payouts?: Done & { within: number; smallest: number };
  payoutRules: Partial<Record<PayoutRule, boolean>>;
  margin?: Done & { from: number; to: number };
  messages: (Done & { request: string; text: string })[];
};

const empty: State = { requests: [], lowered: {}, creatorRates: [], rateEnds: {}, verificationRules: {}, waived: [], payoutRules: {}, messages: [] };
export const feesStore = makeStore<State>("fits.ops.fees", empty);

export function useFeesMe() {
  const ops = useOps();
  const { me: person } = useAuditMe();
  const roles = ops.account?.roles ?? [];
  const lead = roles.some((role) => role === "Ops lead" || role === "Admin");
  return { ready: ops.ready, me: ops.account ? shortName(ops.account) : "", person, lead };
}

/** Chidinma's request, as it stood when the demo starts. */
function seeded(): RateRequest {
  const at = today().getTime() + SEEDED_REQUEST.minute * 60_000;
  return { id: SEEDED_REQUEST.id, category: SEEDED_REQUEST.category, from: category(SEEDED_REQUEST.category)!.rate, to: SEEDED_REQUEST.to, starts: SEEDED_REQUEST.starts, reason: SEEDED_REQUEST.reason, by: SEEDED_REQUEST.by, person: SEEDED_REQUEST.person, at };
}

export type RequestStatus = "lead" | "finance" | "sent-back" | "scheduled" | "withdrawn" | "cancelled";
export function status(request: RateRequest): RequestStatus {
  if (request.withdrawn) return "withdrawn";
  if (request.cancelled) return "cancelled";
  if (request.sentBack) return "sent-back";
  if (request.lead && request.finance) return "scheduled";
  if (request.lead) return "finance";
  return "lead";
}
export const open = (request: RateRequest) => ["lead", "finance", "sent-back", "scheduled"].includes(status(request));

export function clock(at: number) {
  return new Date(at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}
export function dayOf(at: number) {
  return new Date(at).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "");
}
/** Days between telling creators and the change. */
export function notice(request: RateRequest) {
  const told = request.finance?.at ?? Date.now();
  return Math.round((parse(request.starts).getTime() - today(told).getTime()) / 86_400_000);
}

export function useFees() {
  const { state, ready } = feesStore.useStore();
  const audit = useAudit();
  const { me: person } = useAuditMe();

  const stored = state.requests.find((request) => request.id === SEEDED_REQUEST.id);
  const requests = [stored ?? seeded(), ...state.requests.filter((request) => request.id !== SEEDED_REQUEST.id)];
  const request = (id: string) => requests.find((one) => one.id === id);
  const save = (next: RateRequest) => feesStore.update((now) => ({ ...now, requests: [...now.requests.filter((one) => one.id !== next.id), next] }));

  const rateOf = (cat: Category) => state.lowered[cat.id]?.to ?? cat.rate;
  const categories = CATEGORIES.map((cat) => {
    const rate = rateOf(cat);
    const latest = requests.filter((one) => one.category === cat.id && open(one)).sort((a, b) => b.at - a.at)[0];
    return { ...cat, rate, was: state.lowered[cat.id]?.from, commission: (cat.sold * rate) / 100, request: latest };
  });

  const creatorRates = [
    ...state.creatorRates.map((added) => ({ ...added, label: added.needsFinance && !added.financeAt ? "Waiting for finance" : "New", ended: false, added: true })),
    ...CREATOR_RATES.map((one) => {
      const end = state.rateEnds[one.id];
      return { ...one, until: end?.until ?? one.until, ending: end?.action === "ending", extended: end?.action === "extended", added: false };
    }),
  ];

  const verification = { fee: state.verification?.fee ?? VERIFICATION.fee, abroad: state.verification?.abroad ?? VERIFICATION.abroad };
  const verificationRules = Object.fromEntries(VERIFICATION_RULES.map((rule) => [rule.key, state.verificationRules[rule.key] ?? rule.on])) as Record<VerificationRule, boolean>;
  const waived = [...state.waived.map((one) => ({ ...one, when: "" })), ...WAIVED.map((one) => ({ ...one, at: 0 }))];

  const stale = Boolean(state.stale && !(state.exchange && state.exchange.at >= state.stale));
  const margin = state.margin?.to ?? MARGIN;
  const rates = Object.fromEntries(CURRENCIES.map((one) => [one.code, state.exchange?.rates[one.code] ?? one.market])) as Record<Code, number>;
  const payouts = { within: state.payouts?.within ?? PAYOUTS.within, smallest: state.payouts?.smallest ?? PAYOUTS.smallest };
  const payoutRules = Object.fromEntries(PAYOUT_RULES.map((rule) => [rule.key, state.payoutRules[rule.key] ?? rule.on])) as Record<PayoutRule, boolean>;

  const history = [...derivedHistory(state, requests), ...HISTORY];

  const set = feesStore.update;
  const log = (action: string, subject: string, detail: string, type: AuditType = "money") => {
    if (person) audit.log(person, action, subject, detail, type);
  };
  return { ready, state, requests, request, save, categories, creatorRates, verification, verificationRules, waived, stale, margin, rates, payouts, payoutRules, history, set, log };
}

/** Finance answers in the demo a few seconds after being asked. Mount once per page. */
export function FinanceReplies() {
  const { state } = feesStore.useStore();
  const audit = useAudit();

  useEffect(() => {
    const timers: number[] = [];
    const later = (since: number, run: () => void) => timers.push(window.setTimeout(run, Math.max(0, since + FINANCE_REPLY_MS - Date.now())));

    const stored = state.requests.find((one) => one.id === SEEDED_REQUEST.id);
    const all = [stored ?? seeded(), ...state.requests.filter((one) => one.id !== SEEDED_REQUEST.id)];
    all
      .filter((one) => status(one) === "finance" && one.financeAsked)
      .forEach((one) =>
        later(one.financeAsked!, () => {
          let toast = "";
          feesStore.update((now) => {
            const current = now.requests.find((r) => r.id === one.id) ?? one;
            if (status(current) !== "finance") return now;
            const january = current.category === "jewellery" && parse(current.starts).getMonth() === 0;
            const at = Date.now();
            const next: RateRequest = january ? { ...current, sentBack: { at, by: FINANCE.name, note: JANUARY_NOTE } } : { ...current, finance: { at, by: FINANCE.name } };
            toast = january ? `${FINANCE.name} sent the ${category(current.category)!.short.toLowerCase()} change back` : "Change approved — creators have been told";
            return { ...now, requests: [...now.requests.filter((r) => r.id !== one.id), next] };
          });
          if (toast) {
            opsToast(toast);
            audit.log("system", toast.startsWith("Change") ? "Rate change approved by finance" : "Rate change sent back by finance", category(one.category)!.name, `${one.from}% → ${one.to}% from ${longDay(one.starts)}`, "money");
          }
        }),
      );

    state.creatorRates
      .filter((one) => one.needsFinance && !one.financeAt)
      .forEach((one) =>
        later(one.at, () => {
          let done = false;
          feesStore.update((now) => {
            if (now.creatorRates.find((r) => r.id === one.id)?.financeAt) return now;
            done = true;
            return { ...now, creatorRates: now.creatorRates.map((r) => (r.id === one.id ? { ...r, financeAt: Date.now() } : r)) };
          });
          if (done) opsToast(`${FINANCE.name} approved ${one.creator}'s ${one.rate}% — ${one.first} has been told`);
        }),
      );

    const ask = state.manualAsk;
    if (ask && !ask.reply)
      later(ask.at, () => {
        let ok = false;
        feesStore.update((now) => {
          if (!now.manualAsk || now.manualAsk.reply) return now;
          ok = CURRENCIES.every((one) => {
            const ratio = now.manualAsk!.rates[one.code] / one.market;
            return ratio < 2 && ratio > 0.5;
          });
          const at = Date.now();
          return { ...now, manualAsk: { ...now.manualAsk, reply: { at, ok } }, exchange: ok ? { at, by: now.manualAsk.by, source: "manual", rates: now.manualAsk.rates, where: now.manualAsk.where } : now.exchange };
        });
        opsToast(ok ? `${FINANCE.name} confirmed the rates — in use now` : `${FINANCE.name} sent the rates back`);
      });

    return () => timers.forEach((timer) => window.clearTimeout(timer));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.requests, state.creatorRates, state.manualAsk]);

  return null;
}

function derivedHistory(state: State, requests: RateRequest[]): (HistoryEntry & { at: number })[] {
  const out: (HistoryEntry & { at: number })[] = [];
  const date = (at: number) => new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const stamp = (at: number) => `${shortDay(iso(new Date(at)))} ${clock(at)}`;
  const when = (done: Done) => `${done.by} · ${new Date(done.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })} ${clock(done.at)}`;

  requests.forEach((one) => {
    const cat = category(one.category)!;
    if (one.lead && one.finance) {
      out.push({
        id: `h-${one.id}`,
        at: one.finance.at,
        date: date(one.finance.at),
        who: one.again?.by ?? one.by,
        change: `${cat.short} ${one.from}% → ${one.to}% from ${shortDay(one.starts)}`,
        approved: `${one.lead.by} · ${one.finance.by}`,
        title: `${cat.short} ${one.from}% → ${one.to}%`,
        line: `Asked ${shortDay(iso(new Date(one.again?.at ?? one.at)))} · starts ${dayYear(one.starts)}`,
        rows: [
          { label: "Category", value: cat.name },
          { label: "Before", value: `${one.from}%` },
          { label: "After", value: `${one.to}%`, flag: true },
          { label: "Takes effect", value: `${longDay(one.starts)}, 00:00` },
          { label: "Orders at the old rate", value: `Everything placed before ${shortDay(one.starts)}` },
        ],
        people: [
          { label: "Asked", value: when(one.again ?? { at: one.at, by: one.by }) },
          { label: "Approved", value: when(one.lead) },
          { label: "Approved", value: when(one.finance) },
        ],
        reason: one.reason,
        notice: one.id,
        audit: cat.name,
      });
    }
    if (one.cancelled) {
      out.push({
        id: `h-${one.id}-cancelled`,
        at: one.cancelled.at,
        date: date(one.cancelled.at),
        who: one.cancelled.by,
        change: `${cat.short} ${one.from}% → ${one.to}% cancelled`,
        approved: "—",
        title: `${cat.short} increase cancelled`,
        line: `Was due ${dayYear(one.starts)}`,
        rows: [
          { label: "Category", value: cat.name },
          { label: "Stays at", value: `${one.from}%` },
          { label: "Was going to", value: `${one.to}%`, flag: true },
          { label: "Creators told", value: `${cat.creators}` },
        ],
        people: [{ label: "Cancelled", value: when(one.cancelled) }],
        reason: one.cancelled.message,
        notice: one.id,
        audit: cat.name,
      });
    }
  });

  (Object.entries(state.lowered) as [CategoryId, Done & { from: number; to: number }][]).forEach(([id, low]) => {
    const cat = category(id)!;
    out.push({
      id: `h-lower-${id}`,
      at: low.at,
      date: date(low.at),
      who: low.by,
      change: `${cat.short} ${low.from}% → ${low.to}% straight away`,
      approved: "Not needed · a decrease",
      title: `${cat.short} ${low.from}% → ${low.to}%`,
      line: `Live from ${clock(low.at)} on ${dayYear(iso(new Date(low.at)))}`,
      rows: [
        { label: "Category", value: cat.name },
        { label: "Before", value: `${low.from}%` },
        { label: "After", value: `${low.to}%`, flag: true },
        { label: "Took effect", value: stamp(low.at) },
        { label: "A month like November", value: `${ngn((cat.sold * (low.to - low.from)) / 100).replace("₦-", "−₦")} to FITS` },
      ],
      people: [{ label: "Changed", value: when(low) }],
      notice: `lower-${id}`,
      audit: cat.name,
    });
  });

  state.creatorRates
    .filter((one) => !one.needsFinance || one.financeAt)
    .forEach((one) => {
      const cat = category(one.category)!;
      out.push({
        id: `h-rate-${one.id}`,
        at: one.financeAt ?? one.at,
        date: date(one.financeAt ?? one.at),
        who: one.by,
        change: `${one.creator} ${one.rate}% until ${shortDay(one.until)}`,
        approved: one.needsFinance ? FINANCE.name : "Not needed · under 2 points",
        title: `${one.creator} ${cat.rate}% → ${one.rate}%`,
        line: `From ${dayYear(one.from)} · until ${dayYear(one.until)}`,
        rows: [
          { label: "Creator", value: one.creator },
          { label: "Category rate", value: `${cat.rate}%` },
          { label: "Their rate", value: `${one.rate}%`, flag: true },
          { label: "From", value: longDay(one.from) },
          { label: "Until", value: longDay(one.until) },
        ],
        people: [{ label: "Asked", value: when(one) }, ...(one.financeAt ? [{ label: "Approved", value: when({ at: one.financeAt, by: FINANCE.name }) }] : [])],
        reason: one.reason,
        audit: one.creator,
      });
    });

  Object.entries(state.rateEnds).forEach(([id, end]) => {
    const deal = CREATOR_RATES.find((one) => one.id === id);
    if (!deal) return;
    const cat = category(deal.category)!;
    out.push({
      id: `h-end-${id}`,
      at: end.at,
      date: date(end.at),
      who: end.by,
      change: end.action === "extended" ? `${deal.creator} ${deal.rate}% extended to ${shortDay(end.until!)}` : `${deal.creator} back to ${cat.rate}% after ${shortDay(deal.until)}`,
      approved: "Not needed · same rate",
      title: end.action === "extended" ? `${deal.creator} keeps ${deal.rate}%` : `${deal.creator}'s ${deal.rate}% ends`,
      line: end.action === "extended" ? `Was ending ${dayYear(deal.until)} · now ${dayYear(end.until!)}` : `Ends ${dayYear(deal.until)}`,
      rows: [
        { label: "Creator", value: deal.creator },
        { label: "Their rate", value: `${deal.rate}%` },
        { label: end.action === "extended" ? "New end date" : "Back to", value: end.action === "extended" ? longDay(end.until!) : `${cat.rate}% from ${shortDay(addDays(deal.until, 1))}`, flag: true },
      ],
      people: [{ label: end.action === "extended" ? "Extended" : "Decided", value: when(end) }],
      reason: end.reason,
      audit: deal.creator,
    });
  });

  if (state.margin)
    out.push({
      id: "h-margin",
      at: state.margin.at,
      date: date(state.margin.at),
      who: state.margin.by,
      change: `Exchange margin ${state.margin.from}% → ${state.margin.to}%`,
      approved: "Not needed",
      title: `Exchange margin ${state.margin.from}% → ${state.margin.to}%`,
      line: `Live from ${clock(state.margin.at)} on ${dayYear(iso(new Date(state.margin.at)))}`,
      rows: [
        { label: "Setting", value: "Exchange margin" },
        { label: "Before", value: `${state.margin.from}%` },
        { label: "After", value: `${state.margin.to}%`, flag: true },
        { label: "A month like November", value: `${(state.margin.to - state.margin.from) * MARGIN_POINT < 0 ? "−" : "+"}${ngn(Math.abs((state.margin.to - state.margin.from) * MARGIN_POINT))} to FITS` },
      ],
      people: [{ label: "Changed", value: when(state.margin) }],
      audit: "margin",
    });

  if (state.verification && state.verification.fee !== state.verification.was)
    out.push({
      id: "h-verification",
      at: state.verification.at,
      date: date(state.verification.at),
      who: state.verification.by,
      change: `Verification fee ${ngn(state.verification.was)} → ${ngn(state.verification.fee)}`,
      approved: "Not needed",
      title: `Verification fee ${ngn(state.verification.was)} → ${ngn(state.verification.fee)}`,
      line: "New applications pay the new fee",
      rows: [
        { label: "Before", value: ngn(state.verification.was) },
        { label: "After", value: ngn(state.verification.fee), flag: true },
        { label: "Creators abroad", value: `£${state.verification.abroad}` },
      ],
      people: [{ label: "Changed", value: when(state.verification) }],
      audit: "Verification fee",
    });

  return out.sort((a, b) => b.at - a.at);
}
