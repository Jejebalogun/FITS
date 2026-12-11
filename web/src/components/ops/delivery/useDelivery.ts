"use client";

import { useCallback } from "react";

import { makeStore } from "@/components/ops/ui";
import { DEFAULT_RULES, deliveryOrders, isLate, RESOLVED_THIS_WEEK, type DeliveryFilter, type DeliveryOrder, type Rules } from "@/data/delivery";

export type OrderState = {
  nudges?: { at: number; key: string; text: string; to: "creator" | "buyer" }[];
  calls?: { at: number; outcome: string; note: string }[];
  cancelled?: { at: number; by: string };
  trace?: { at: number; by: string };
  chased?: number;
  told?: number;
  credit?: { label: string; at: number; by: string };
  invoiceSent?: number;
  lost?: { at: number; by: string };
};

type State = {
  orders: Record<string, OrderState>;
  outage?: { choice: "switch" | "wait"; at: number; by: string };
  paused?: { at: number; by: string };
  warned: Record<string, { at: number; by: string }>;
  rules?: Rules & { by: string; at: number };
};

const store = makeStore<State>("fits.ops.delivery", { orders: {}, warned: {} });
/** The demo's stand-in for how long a creator takes to answer a nudge. */
export const NUDGE_REPLY_MS = 3000;

export const resolved = (state?: OrderState) => Boolean(state?.cancelled || state?.lost);

export function useDelivery() {
  const { state, ready } = store.useStore();
  const list = deliveryOrders();
  const of = (order: DeliveryOrder) => state.orders[order.id] ?? {};
  const open = list.filter((order) => !resolved(state.orders[order.id]));
  const resolvedHere = list.filter((order) => resolved(state.orders[order.id]));
  const matches = (order: DeliveryOrder, filter: DeliveryFilter | "all") =>
    filter === "all" ? true : filter === "late" ? isLate(order.kind) : filter === "risk" ? order.kind === "risk" : filter === "courier" ? order.kind === "courier" : filter === "customs" ? order.kind === "customs" : false;

  const counts = {
    open: open.length,
    late: open.filter((order) => isLate(order.kind)).length,
    risk: open.filter((order) => order.kind === "risk").length,
    courier: open.filter((order) => order.kind === "courier").length,
    customs: open.filter((order) => order.kind === "customs").length,
    resolved: RESOLVED_THIS_WEEK + resolvedHere.length,
  };
  /** Late orders first, longest late first, then the ones due soonest. */
  const sorted = [...open].sort((a, b) => Number(isLate(b.kind)) - Number(isLate(a.kind)) || b.lateDays - a.lateDays || a.promisedAt - b.promisedAt);

  const change = useCallback((id: string, update: (now: OrderState) => OrderState) => store.update((current) => ({ ...current, orders: { ...current.orders, [id]: update(current.orders[id] ?? {}) } })), []);
  const setOutage = useCallback((outage: State["outage"]) => store.update((current) => ({ ...current, outage })), []);
  const setPaused = useCallback((paused: State["paused"]) => store.update((current) => ({ ...current, paused })), []);
  const warn = useCallback((creator: string, by: string) => store.update((current) => ({ ...current, warned: { ...current.warned, [creator]: { at: Date.now(), by } } })), []);
  const saveRules = useCallback((rules: Rules, by: string) => store.update((current) => ({ ...current, rules: { ...rules, by, at: Date.now() } })), []);

  return {
    ready,
    list,
    open,
    sorted,
    resolvedHere,
    counts,
    matches,
    of,
    outage: state.outage,
    paused: state.paused,
    warned: (creator: string) => state.warned[creator],
    rules: state.rules ?? null,
    current: (state.rules ?? DEFAULT_RULES) as Rules,
    nextLate: (skip?: string) => sorted.find((order) => isLate(order.kind) && order.id !== skip),
    change,
    setOutage,
    setPaused,
    warn,
    saveRules,
  };
}
