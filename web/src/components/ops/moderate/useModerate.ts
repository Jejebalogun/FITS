"use client";

import { useCallback } from "react";

import { makeStore } from "@/components/ops/ui";
import { ALL_ITEMS, COUNTS, ITEMS, LIVE_REPORT, SPOT_CHECKS, type ModItem } from "@/data/moderation";

export type ModDecision = {
  kind: "published" | "fixed" | "sentback" | "removed" | "hidden" | "kept" | "fine";
  at: number;
  by: string;
  reasons?: string[];
  note?: string;
  option?: string;
};
export type LeadDecision = { kind: "reinstate" | "keep-own" | "suspend"; at: number; by: string };

type State = { decisions: Record<string, ModDecision>; ticks: Record<string, string[]>; opened: Record<string, number>; lead?: LeadDecision };

const store = makeStore<State>("fits.ops.moderate", { decisions: {}, ticks: {}, opened: {} });
const RESERVE_MS = 10 * 60_000;

/** The moderation queue as this ops person sees it. */
export function useModerate() {
  const { state, ready } = store.useStore();
  const decided = (id: string) => state.decisions[id];
  const open = ITEMS.filter((item) => !state.decisions[item.id]);
  /** The reported live post sits under Buyer reports, not in the main run. */
  const liveReport = state.decisions[LIVE_REPORT.id] ? undefined : LIVE_REPORT;
  /** Reports first, then oldest. */
  const ordered = [...open].sort((a, b) => Number(b.kind.includes("report")) - Number(a.kind.includes("report")) || b.waiting - a.waiting);
  const gone = Object.keys(state.decisions).filter((id) => ALL_ITEMS.some((item) => item.id === id)).length;
  const goneOf = (test: (item: ModItem) => boolean) => ALL_ITEMS.filter((item) => state.decisions[item.id] && test(item)).length;
  const spotLeft = SPOT_CHECKS.filter((spot) => !state.decisions[spot.id]);

  const counts = {
    all: COUNTS.all - gone,
    products: COUNTS.products - goneOf((item) => item.kind === "product"),
    posts: COUNTS.posts - goneOf((item) => item.kind === "post"),
    changes: COUNTS.changes - goneOf((item) => item.kind === "change"),
    reports: COUNTS.reports - goneOf((item) => item.kind.includes("report")),
    spot: COUNTS.spot - (SPOT_CHECKS.length - spotLeft.length),
  };

  const ticksFor = (item: ModItem) => state.ticks[item.id] ?? item.ticked ?? [];
  const toggle = useCallback((item: ModItem, key: string) => {
    store.update((current) => {
      const now = current.ticks[item.id] ?? item.ticked ?? [];
      return { ...current, ticks: { ...current.ticks, [item.id]: now.includes(key) ? now.filter((value) => value !== key) : [...now, key] } };
    });
  }, []);
  const decide = useCallback((id: string, decision: ModDecision) => store.update((current) => ({ ...current, decisions: { ...current.decisions, [id]: decision } })), []);
  const decideLead = useCallback((decision: LeadDecision) => store.update((current) => ({ ...current, lead: decision })), []);
  const openItem = useCallback((id: string) => {
    const at = store.read().opened[id];
    if (at && Date.now() - at < RESERVE_MS) return at;
    const now = Date.now();
    store.update((current) => ({ ...current, opened: { ...current.opened, [id]: now } }));
    return now;
  }, []);

  return {
    ready,
    decided,
    ordered,
    liveReport,
    counts,
    spotLeft,
    lead: state.lead,
    next: (skip?: string) => ordered.find((item) => item.id !== skip),
    ticksFor,
    toggle,
    decide,
    decideLead,
    openItem,
  };
}
