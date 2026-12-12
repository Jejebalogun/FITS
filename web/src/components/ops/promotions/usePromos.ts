"use client";

import { useEffect } from "react";

import { useAudit, useAuditMe } from "@/components/ops/audit/useAudit";
import { makeStore } from "@/components/ops/ui";
import { useOps } from "@/components/ops/useOps";
import { shortName } from "@/data/ops";
import { CODES, isoDay, PROMOS, today, type Promo, type PromoCode } from "@/data/promotions";
import type { AuditType } from "@/data/audit";

export const APPROVAL_DEMO_MS = 3000;

type Done = { at: number; by: string };
export type PromoExtra = {
  /** How the budget alert was answered. */
  alertDone?: "stop" | "narrow" | "topup";
  topup?: { amount: number; at: number; by: string; approvedAt?: number };
  reminded?: Done;
  approval?: { at: number; by: string; approver: string; approvedAt?: number };
  reportAt?: number;
};
type PromoState = {
  added: Promo[];
  changes: Record<string, Partial<Promo> & PromoExtra>;
  removed: string[];
  codes: PromoCode[];
  codeChanges: Record<string, Partial<PromoCode>>;
  abuse: { off?: Done; cancelled?: Done; left?: Done };
};

const empty: PromoState = { added: [], changes: {}, removed: [], codes: [], codeChanges: {}, abuse: {} };
export const promoStore = makeStore<PromoState>("fits.ops.promos", empty);

export type LivePromo = Promo & PromoExtra;

/** Live once its start day comes, otherwise scheduled. */
export function startStatus(promo: Pick<Promo, "start">): Promo["status"] {
  return promo.start <= isoDay(today()) ? "live" : "scheduled";
}

export function usePromoMe() {
  const ops = useOps();
  const account = ops.account;
  const lead = Boolean(account?.roles.some((role) => role === "Ops lead" || role === "Admin"));
  const me = account ? shortName(account) : "";
  const approver = me === "Amaka E." ? "Tunde B." : "Amaka E.";
  return { ready: ops.ready, me, lead, approver };
}

export function usePromos() {
  const { state, ready } = promoStore.useStore();
  const audit = useAudit();
  const { me: person } = useAuditMe();

  // Demo approvals: the other lead, or finance, says yes a moment later.
  useEffect(() => {
    const waiting = Object.entries(state.changes).flatMap(([id, change]) => {
      const due: { id: string; at: number; kind: "approval" | "topup" }[] = [];
      if (change.approval && !change.approval.approvedAt) due.push({ id, at: change.approval.at, kind: "approval" });
      if (change.topup && change.topup.amount > 0 && !change.topup.approvedAt) due.push({ id, at: change.topup.at, kind: "topup" });
      return due;
    });
    const timers = waiting.map((item) =>
      window.setTimeout(
        () => {
          promoStore.update((now) => {
            const change = now.changes[item.id] ?? {};
            if (item.kind === "approval") {
              if (!change.approval || change.approval.approvedAt) return now;
              const promo = [...PROMOS, ...now.added].find((one) => one.id === item.id);
              return { ...now, changes: { ...now.changes, [item.id]: { ...change, approval: { ...change.approval, approvedAt: Date.now() }, approvedBy: change.approval.approver, status: startStatus({ start: change.start ?? promo?.start ?? isoDay(today()) }) } } };
            }
            if (!change.topup || change.topup.approvedAt) return now;
            const promo = [...PROMOS, ...now.added].find((one) => one.id === item.id);
            const budget = (change.budget ?? promo?.budget ?? 0) + change.topup.amount;
            return { ...now, changes: { ...now.changes, [item.id]: { ...change, topup: { ...change.topup, approvedAt: Date.now() }, budget } } };
          });
        },
        Math.max(0, item.at + APPROVAL_DEMO_MS - Date.now()),
      ),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [state.changes]);

  const all: LivePromo[] = [...PROMOS, ...state.added].filter((promo) => !state.removed.includes(promo.id)).map((promo) => ({ ...promo, ...state.changes[promo.id] }));
  const codes: PromoCode[] = [...CODES, ...state.codes].map((code) => ({ ...code, ...state.codeChanges[code.code] }));

  const change = (id: string, patch: (now: Partial<Promo> & PromoExtra) => Partial<Promo> & PromoExtra) => promoStore.update((now) => ({ ...now, changes: { ...now.changes, [id]: { ...now.changes[id], ...patch(now.changes[id] ?? {}) } } }));
  const log = (action: string, subject: string, detail: string, type: AuditType = "settings") => {
    if (person) audit.log(person, action, subject, detail, type);
  };
  return { ready, all, codes, abuse: state.abuse, find: (id: string) => all.find((promo) => promo.id === id), change, log, set: promoStore.update };
}

/** Today's share of the budget; days left at the last three days' pace. */
export function pace(promo: LivePromo) {
  const used = promo.budget ? promo.spent / promo.budget : 0;
  const daily = promo.daily ?? [];
  const recent = daily.length >= 4 ? (daily[daily.length - 1] - daily[daily.length - 4]) / 3 : daily.length ? daily[daily.length - 1] / daily.length : 0;
  const narrowed = promo.alertDone === "narrow" ? 0.45 : 1;
  const left = Math.max(0, promo.budget - promo.spent);
  const daysLeft = recent ? left / (recent * narrowed) : Infinity;
  return { used, daysLeft, recent: recent * narrowed };
}
