"use client";

import { useEffect } from "react";

import { useAudit, useAuditMe } from "@/components/ops/audit/useAudit";
import { makeStore } from "@/components/ops/ui";
import { useOps } from "@/components/ops/useOps";
import { shortName } from "@/data/ops";
import { COURIERS, FAILED, INVOICES, KWIK, PICKUP, RATES, RETURN_RULES, REFUND_UNDER, ROUTES, type Courier, type CourierId, type Route, type Size } from "@/data/logistics";
import type { AuditType } from "@/data/audit";

type Done = { at: number; by: string };
export type KwikRoute = { key: string; role: "Main" | "Backup"; on: boolean };
export type DropOff = { name: string; state: string; address: string; open: string; phone: string; couriers: string[] } & Done;

type State = {
  paused: Partial<Record<CourierId, Done & { mode: "hold" | "stop"; reason: string }>>;
  kwik?: Done & { account: string; routes: KwikRoute[] };
  /** GIG answering again: the outage is over as far as logistics is concerned. */
  gigBack?: Done;
  creatorsTold?: Done;
  connections: Partial<Record<CourierId, Done & { keyTail: string; pickup: string }>>;
  routes: Record<string, Partial<Route> & Done>;
  euro?: Done & { rate: number };
  rates: Record<string, Done & { rows: Record<Size, number> }>;
  rateChange?: Done & { choice: "pass" | "absorb-small" | "absorb-all" };
  dropoffs: DropOff[];
  customs: Record<string, Done & { code: string; was: string }>;
  failed: Record<string, Done & { how: "retried" | "fixed"; note: string }>;
  retriesFailed: Record<string, number>;
  returns?: Done & { payers: Record<string, string>; on: boolean; limit: number };
  refundOn?: boolean;
  invoices: Record<string, { approved?: Done; disputed?: Done & { note: string }; resolved?: number }>;
};

const empty: State = { paused: {}, connections: {}, routes: {}, rates: {}, dropoffs: [], customs: {}, failed: {}, retriesFailed: {}, invoices: {} };
export const logisticsStore = makeStore<State>("fits.ops.logistics", empty);

/** The demo's stand-in for how long DHL takes to answer a dispute. */
export const DHL_REPLY_MS = 3000;

export function useLogisticsMe() {
  const ops = useOps();
  const roles = ops.account?.roles ?? [];
  const lead = roles.some((role) => role === "Ops lead" || role === "Admin");
  const edit = lead || roles.includes("Logistics");
  return { ready: ops.ready, me: ops.account ? shortName(ops.account) : "", lead, edit };
}

export function useLogistics() {
  const { state, ready } = logisticsStore.useStore();
  const audit = useAudit();
  const { me: person } = useAuditMe();

  // Demo reply: DHL answers a dispute a moment after it's sent.
  useEffect(() => {
    const timers = Object.entries(state.invoices)
      .filter(([, invoice]) => invoice.disputed && !invoice.resolved)
      .map(([id, invoice]) =>
        window.setTimeout(
          () => logisticsStore.update((now) => (now.invoices[id]?.resolved ? now : { ...now, invoices: { ...now.invoices, [id]: { ...now.invoices[id], resolved: Date.now() } } })),
          Math.max(0, invoice.disputed!.at + DHL_REPLY_MS - Date.now()),
        ),
      );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [state.invoices]);

  const couriers: Courier[] = [...COURIERS, ...(state.kwik ? [KWIK] : [])].map((courier) => {
    const connection = state.connections[courier.id];
    return connection ? { ...courier, keyTail: connection.keyTail, pickupAccount: connection.pickup, keyChanged: new Date(connection.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) } : courier;
  });
  const routes: Route[] = ROUTES.map((route) => ({ ...route, ...state.routes[route.id] }));
  const rate = (id: string) => {
    const table = RATES.find((one) => one.id === id)!;
    const saved = state.rates[id];
    if (!saved) return table;
    return { ...table, rows: Object.fromEntries(Object.entries(table.rows).map(([size, row]) => [size, { ...row, buyer: saved.rows[size as Size] ?? row.buyer }])) as typeof table.rows };
  };
  const pickup = PICKUP.map((row) => {
    const added = state.dropoffs.filter((point) => row.state.toLowerCase().includes(point.state.trim().toLowerCase()));
    return added.length ? { ...row, dropoff: row.far ? `${added[added.length - 1].name.split(" · ")[0]} · 2 km` : `${parseInt(row.dropoff, 10) + added.length} points`, far: 0, pickup: row.pickup } : row;
  });
  const failing = FAILED.filter((order) => !state.failed[order.id]);
  const returns = state.returns ?? { payers: Object.fromEntries(RETURN_RULES.map((rule) => [rule.key, rule.payer])), on: true, limit: REFUND_UNDER };
  const invoices = INVOICES.map((invoice) => {
    const saved = state.invoices[invoice.id] ?? {};
    const status = saved.resolved ? "resolved" : saved.disputed ? "disputed" : saved.approved && !invoice.lines.some((line) => line.diff) ? "paid" : invoice.status;
    return { ...invoice, ...saved, status } as (typeof INVOICES)[number] & (typeof saved);
  });

  const set = logisticsStore.update;
  const log = (action: string, subject: string, detail: string, type: AuditType = "settings") => {
    if (person) audit.log(person, action, subject, detail, type);
  };
  return { ready, state, couriers, routes, rate, pickup, failing, returns, invoices, set, log };
}

/** How the GIG outage looks from logistics: open, handled from either page, or over. */
export function gigState(state: State, handled: boolean) {
  if (state.gigBack) return "back" as const;
  return handled ? ("handled" as const) : ("down" as const);
}
