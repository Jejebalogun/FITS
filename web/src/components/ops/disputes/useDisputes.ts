"use client";

import { useCallback } from "react";

import { makeStore } from "@/components/ops/ui";
import { CLOSED_THIS_WEEK, disputes, type Dispute, type DisputeStatus, type Ruling } from "@/data/disputes";

export type Asked = { at: number; picked: string[]; note: string; by: string };
export type AppealDecision = {
  kind: "uphold" | "full" | "remake";
  by: string;
  at: number;
};

type State = {
  rulings: Record<string, Ruling>;
  asked: Record<string, Asked>;
  /** Escalated cases a mediator has opened. */
  opened: Record<string, number>;
  appeal?: AppealDecision;
  flagged: Record<string, { by: string; at: number }>;
  notes: Record<string, { text: string; by: string; at: number }[]>;
};

const store = makeStore<State>("fits.ops.disputes", {
  rulings: {},
  asked: {},
  opened: {},
  flagged: {},
  notes: {},
});
/** The demo's stand-in for how long both sides take to answer a request. */
export const REPLY_DEMO_MS = 3000;

/** Where a case stands on this device: rulings move it on. */
export function statusOf(item: Dispute, ruling?: Ruling): DisputeStatus | "ruled" {
  if (!ruling) return item.status;
  return ruling.kind === "remake" ? "fix" : "ruled";
}

export function useDisputes() {
  const { state, ready } = store.useStore();
  const list = disputes();
  const status = (item: Dispute) => statusOf(item, state.rulings[item.id]);
  const open = list.filter((item) => status(item) !== "ruled");
  const of = (wanted: DisputeStatus) => list.filter((item) => status(item) === wanted);
  const mediator = of("mediator").sort((a, b) => (a.escalatedAt ?? 0) - (b.escalatedAt ?? 0));
  const closedHere = list.filter((item) => status(item) === "ruled");

  const counts = {
    open: open.length,
    mediator: mediator.length,
    creator: of("creator").length,
    buyer: of("buyer").length,
    fix: of("fix").length,
    closed: CLOSED_THIS_WEEK + closedHere.length,
  };
  const held = open.reduce((sum, item) => sum + item.held, 0);

  const rule = useCallback(
    (id: string, ruling: Ruling) =>
      store.update((current) => ({
        ...current,
        rulings: { ...current.rulings, [id]: ruling },
      })),
    [],
  );
  const ask = useCallback(
    (id: string, asked: Asked) =>
      store.update((current) => ({
        ...current,
        asked: { ...current.asked, [id]: asked },
      })),
    [],
  );
  const openCase = useCallback((id: string) => store.update((current) => (current.opened[id] ? current : { ...current, opened: { ...current.opened, [id]: Date.now() } })), []);
  const decideAppeal = useCallback((decision: AppealDecision) => store.update((current) => ({ ...current, appeal: decision })), []);
  const flag = useCallback(
    (buyer: string, by: string) =>
      store.update((current) => ({
        ...current,
        flagged: { ...current.flagged, [buyer]: { by, at: Date.now() } },
      })),
    [],
  );
  const addNote = useCallback(
    (buyer: string, text: string, by: string) =>
      store.update((current) => ({
        ...current,
        notes: {
          ...current.notes,
          [buyer]: [...(current.notes[buyer] ?? []), { text, by, at: Date.now() }],
        },
      })),
    [],
  );

  return {
    ready,
    list,
    open,
    mediator,
    closedHere,
    counts,
    held,
    status,
    ruling: (id: string) => state.rulings[id],
    asked: (id: string) => state.asked[id],
    opened: (id: string) => state.opened[id],
    appeal: state.appeal,
    flagged: (buyer: string) => state.flagged[buyer],
    notes: (buyer: string) => state.notes[buyer] ?? [],
    /** The next escalated case, oldest first. */
    next: (skip?: string) => mediator.find((item) => item.id !== skip),
    rule,
    ask,
    openCase,
    decideAppeal,
    flag,
    addNote,
  };
}
