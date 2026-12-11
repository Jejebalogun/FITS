"use client";

import { makeStore } from "@/components/ops/ui";
import { SCHEDULE_SEED, type ExportFormat, type Schedule } from "@/data/analytics";

export type ExportRecord = { at: number; by: string; sections: string[]; format: ExportFormat; range: string; start: number; end: number };
type Done = { at: number; by: string };
type AnalyticsState = {
  exports: ExportRecord[];
  /** Saved or edited schedules by id; null means it was stopped. */
  schedules: Record<string, Schedule | null>;
  emailed: Done | null;
  explained: Done | null;
};

const store = makeStore<AnalyticsState>("fits.ops.analytics", { exports: [], schedules: {}, emailed: null, explained: null });

export function useAnalytics() {
  const { state, ready } = store.useStore();
  const seeded = SCHEDULE_SEED.map((seed) => (seed.id in state.schedules ? state.schedules[seed.id] : seed)).filter((item): item is Schedule => Boolean(item));
  const added = Object.values(state.schedules).filter((item): item is Schedule => Boolean(item) && !SCHEDULE_SEED.some((seed) => seed.id === item!.id));
  return {
    ready,
    lastExport: state.exports[0] ?? null,
    schedules: [...seeded, ...added],
    emailed: state.emailed,
    explained: state.explained,
    addExport: (record: ExportRecord) => store.update((now) => ({ ...now, exports: [record, ...now.exports].slice(0, 20) })),
    saveSchedule: (schedule: Schedule) => store.update((now) => ({ ...now, schedules: { ...now.schedules, [schedule.id]: schedule } })),
    stopSchedule: (id: string) => store.update((now) => ({ ...now, schedules: { ...now.schedules, [id]: null } })),
    email: (by: string) => store.update((now) => ({ ...now, emailed: { at: Date.now(), by } })),
    explain: (by: string) => store.update((now) => ({ ...now, explained: { at: Date.now(), by } })),
  };
}
