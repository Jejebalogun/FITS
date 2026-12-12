"use client";

import { useCallback, useEffect, useState } from "react";

import { APPLICANTS, findApplicant, QUEUE_OVER, QUEUE_TOTAL, SLA_HOURS, WAITING_SEEDS, type Applicant, type AskKey, type CheckKey, type RejectKey } from "@/data/verification";

const KEY = "fits.ops.verify";

export type Decision =
  | { kind: "approved"; at: number; by: string; appeal?: boolean }
  | { kind: "rejected"; at: number; by: string; reason: RejectKey; message: string }
  | { kind: "asked"; at: number; by: string; items: AskKey[]; message: string }
  | { kind: "upheld"; at: number; by: string };

type State = { decisions: Record<string, Decision>; ticks: Record<string, CheckKey[]>; opened: Record<string, number> };

const EMPTY: State = { decisions: {}, ticks: {}, opened: {} };
const listeners = new Set<() => void>();

function readState(): State {
  try {
    const stored = window.localStorage.getItem(KEY);
    return stored ? { ...EMPTY, ...(JSON.parse(stored) as State) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

function update(change: (state: State) => State) {
  const next = change(readState());
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Kept for this visit only.
  }
  listeners.forEach((listener) => listener());
}

export const RESERVE_MS = 10 * 60_000;

/** The verification queue as this ops person sees it. */
export function useVerify() {
  const [state, setState] = useState<State>(EMPTY);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => setState(readState());
    sync();
    setReady(true);
    listeners.add(sync);
    window.addEventListener("storage", sync);
    return () => {
      listeners.delete(sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const decided = (id: string) => state.decisions[id];
  /** Still waiting for a decision, oldest first. */
  const open = APPLICANTS.filter((item) => !state.decisions[item.id]);
  const gone = APPLICANTS.length - open.length;
  const goneOver = APPLICANTS.filter((item) => state.decisions[item.id] && item.waiting >= SLA_HOURS).length;
  const asked = Object.entries(state.decisions)
    .filter(([, decision]) => decision.kind === "asked")
    .map(([id, decision]) => ({ applicant: findApplicant(id)!, decision: decision as Extract<Decision, { kind: "asked" }> }))
    .filter((item) => item.applicant);

  /** The oldest case nobody else has open. */
  const nextOldest = (skip?: string): Applicant | undefined => open.find((item) => item.id !== skip && !item.heldBy);

  const ticksFor = (applicant: Applicant): CheckKey[] => state.ticks[applicant.id] ?? applicant.ticked ?? [];

  const toggle = useCallback((applicant: Applicant, key: CheckKey) => {
    update((current) => {
      const now = current.ticks[applicant.id] ?? applicant.ticked ?? [];
      return { ...current, ticks: { ...current.ticks, [applicant.id]: now.includes(key) ? now.filter((item) => item !== key) : [...now, key] } };
    });
  }, []);

  const decide = useCallback((id: string, decision: Decision) => {
    update((current) => ({ ...current, decisions: { ...current.decisions, [id]: decision } }));
  }, []);

  const undo = useCallback((id: string) => {
    update((current) => {
      const decisions = { ...current.decisions };
      delete decisions[id];
      return { ...current, decisions };
    });
  }, []);

  /** When this person opened the case; the reservation runs from here. */
  const openCase = useCallback((id: string) => {
    const current = readState();
    const at = current.opened[id];
    if (at && Date.now() - at < RESERVE_MS) return at;
    const now = Date.now();
    update((state) => ({ ...state, opened: { ...state.opened, [id]: now } }));
    return now;
  }, []);

  return {
    ready,
    decided,
    open,
    total: QUEUE_TOTAL - gone,
    over: QUEUE_OVER - goneOver,
    asked,
    waitingCount: WAITING_SEEDS.length + asked.length,
    nextOldest,
    ticksFor,
    toggle,
    decide,
    undo,
    openCase,
    openedAt: (id: string) => state.opened[id],
  };
}
