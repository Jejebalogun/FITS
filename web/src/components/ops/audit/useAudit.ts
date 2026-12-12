"use client";

import { useOps } from "@/components/ops/useOps";
import { makeStore } from "@/components/ops/ui";
import { personByEmail, type AuditEntry, type AuditType, type PersonId } from "@/data/audit";

export type ExportRequest = { at: number; by: PersonId; approver: PersonId; from: string; to: string; sections: string[]; reason: string; entries: number; approvedAt?: number; downloadedAt?: number };
type Done = { at: number; by: PersonId };
type AuditState = {
  /** Entries made on this device, newest first. */
  added: (Omit<AuditEntry, "day" | "time"> & { at: number })[];
  request: ExportRequest | null;
  accessAsked: number | null;
  paused: Done | null;
  explained: (Done & { why: string }) | null;
  called: Done | null;
  reasonSeen: boolean;
  askedAbout: Done | null;
  changedBack: Done | null;
  archive: { at: number; from: string; to: string; q: string } | null;
};

const empty: AuditState = { added: [], request: null, accessAsked: null, paused: null, explained: null, called: null, reasonSeen: false, askedAbout: null, changedBack: null, archive: null };
export const auditStore = makeStore<AuditState>("fits.ops.audit", empty);

/** Leads see everything; everyone else sees their own actions. */
export function useAuditMe() {
  const ops = useOps();
  const me = personByEmail(ops.account?.email ?? null);
  const lead = Boolean(ops.account?.roles.some((role) => role === "Ops lead" || role === "Admin"));
  return { ready: ops.ready, me, lead };
}

export function useAudit() {
  const { state, ready } = auditStore.useStore();
  let counter = 0;
  const log = (by: PersonId, action: string, subject: string, detail: string, type: AuditType) => {
    counter += 1;
    const at = Date.now();
    auditStore.update((now) => ({ ...now, added: [{ id: `AL-77303${String(now.added.length + 40 + counter).padStart(2, "0")}`, at, who: by, action, subject, detail, type }, ...now.added] }));
  };
  return { ready, ...state, log, set: auditStore.update };
}
