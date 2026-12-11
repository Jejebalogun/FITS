"use client";

import { useEffect } from "react";

import { opsToast } from "@/components/ops/OpsShell";
import { auditStore, useAudit, useAuditMe } from "@/components/ops/audit/useAudit";
import { makeStore } from "@/components/ops/ui";
import { useOps } from "@/components/ops/useOps";
import { shortName } from "@/data/ops";
import { UNUSUAL, type AuditType } from "@/data/audit";
import { FINANCE, FINANCE_REPLY_MS } from "@/data/fees";
import {
  AGENTS,
  INVITE_HOURS,
  INVITES,
  LEAD_ROLES,
  MEMBERS,
  REMOVED,
  SHIFTS,
  SIGNIN_RULES,
  type Invite,
  type Member,
  type Shift,
  type SigninRule,
  type TeamRole,
} from "@/data/team";

type Done = { at: number; by: string };
export type AddedInvite = Omit<Invite, "sentAgo"> & { at: number };
type InviteChange = { sentAt?: number; email?: string; cancelled?: Done; fixed?: boolean; accepted?: number; asked?: number };

type State = {
  /** Roles as changed here; they apply from the person's next sign-in. */
  roles: Record<string, Done & { roles: TeamRole[]; was: TeamRole[] }>;
  /** Making someone an Ops lead waits for a second lead. */
  leadAsks: Record<string, Done & { roles: TeamRole[]; was: TeamRole[] }>;
  removed: Record<string, Done & { reason: string }>;
  invites: AddedInvite[];
  inviteChanges: Record<string, InviteChange>;
  signedOut: Record<string, number>;
  restored?: Done & { why: string; newTwoStep: boolean; signOut: boolean };
  shifts?: Shift[];
  swap?: Done & { decision: "approved" | "declined" };
  asked: Record<string, number>;
  agents: Record<string, { paused?: Done & { reason: string }; messaged?: number; resent?: number }>;
  signin: Partial<Record<SigninRule, boolean>>;
  signinSaved?: Done;
};

const empty: State = { roles: {}, leadAsks: {}, removed: {}, invites: [], inviteChanges: {}, signedOut: {}, asked: {}, agents: {}, signin: {} };
export const teamStore = makeStore<State>("fits.ops.team", empty);

export function useTeamMe() {
  const ops = useOps();
  const { me: person } = useAuditMe();
  const roles = ops.account?.roles ?? [];
  const lead = roles.some((role) => role === "Ops lead" || role === "Admin");
  const self = MEMBERS.find((one) => one.email === ops.account?.email);
  return { ready: ops.ready, me: ops.account ? shortName(ops.account) : "", first: ops.account?.name.split(" ")[0] ?? "", roles, lead, person, id: self?.id ?? "" };
}

export type Status = "active" | "paused" | "removed";
export type InviteStatus = "sent" | "bounced" | "expired" | "accepted" | "cancelled";

export function hoursLeft(sentAt: number) {
  return Math.ceil((sentAt + INVITE_HOURS * 3_600_000 - Date.now()) / 3_600_000);
}

export function useTeam() {
  const { state, ready } = teamStore.useStore();
  const auditState = auditStore.useStore();
  const audit = useAudit();
  const { me: person } = useAuditMe();

  const paused = auditState.state.paused;
  const invites = [
    ...state.invites.map((one) => ({ ...one, sentAt: one.at })),
    ...INVITES.map((one) => ({ ...one, sentAt: Date.now() - one.sentAgo * 3_600_000 })),
  ].map((one) => {
    const change = state.inviteChanges[one.id] ?? {};
    const sentAt = change.sentAt ?? one.sentAt;
    const email = change.email ?? one.email;
    const status: InviteStatus = change.accepted ? "accepted" : change.cancelled ? "cancelled" : "bounced" in one && one.bounced && !change.fixed ? "bounced" : hoursLeft(sentAt) <= 0 ? "expired" : "sent";
    return { ...one, email, sentAt, status, resent: Boolean(change.sentAt), asked: change.asked };
  });
  const pending = invites.filter((one) => one.status === "sent" || one.status === "bounced" || one.status === "expired");

  const joined: Member[] = invites
    .filter((one) => one.status === "accepted")
    .map((one) => ({
      id: one.id,
      name: one.name,
      first: one.name.split(" ")[0],
      short: `${one.name.split(" ")[0]} ${one.name.split(" ")[1]?.charAt(0) ?? ""}.`,
      email: one.email,
      roles: one.roles,
      joined: new Date(state.inviteChanges[one.id]!.accepted!).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
      last: "Just set up",
      onShift: false,
      tone: "bg-sand",
      devices: [{ name: "Chrome · this computer", when: "Just now", fresh: true }],
      month: [{ label: "Actions so far", value: "0" }],
      open: [],
      actions: 0,
    }));

  const members = [...MEMBERS, ...joined].map((one) => {
    const roles = state.roles[one.id]?.roles ?? one.roles;
    const status: Status = state.removed[one.id] ? "removed" : one.id === UNUSUAL.who && paused ? "paused" : "active";
    return { ...one, roles, status, leadAsk: state.leadAsks[one.id] };
  });
  const active = members.filter((one) => one.status === "active");
  const leads = active.filter((one) => one.roles.some((role) => LEAD_ROLES.includes(role)));
  const removed = [
    ...members.filter((one) => one.status === "removed").map((one) => ({ id: one.id, name: one.name, email: one.email, roles: one.roles, when: new Date(state.removed[one.id].at).toLocaleDateString("en-GB", { day: "numeric", month: "short" }), by: state.removed[one.id].by, reason: state.removed[one.id].reason })),
    ...REMOVED,
  ];
  const member = (id: string) => members.find((one) => one.id === id);
  const shifts = state.shifts ?? SHIFTS;
  const signin = Object.fromEntries(SIGNIN_RULES.map((rule) => [rule.key, state.signin[rule.key] ?? rule.on])) as Record<SigninRule, boolean>;
  const agents = AGENTS.map((one) => ({ ...one, paused: state.agents[one.id]?.paused, messaged: state.agents[one.id]?.messaged, resent: state.agents[one.id]?.resent }));

  const set = teamStore.update;
  const log = (action: string, subject: string, detail: string, type: AuditType = "settings") => {
    if (person) audit.log(person, action, subject, detail, type);
  };
  return { ready: ready && auditState.ready, state, paused, members, active, leads, removed, member, invites, pending, shifts, signin, agents, set, log };
}

/** The second lead answers a "make them an Ops lead" request a moment later. Mount once per page. */
export function LeadReplies() {
  const { state } = teamStore.useStore();
  useEffect(() => {
    const timers = Object.entries(state.leadAsks).map(([id, ask]) =>
      window.setTimeout(
        () => {
          let done = false;
          teamStore.update((now) => {
            const waiting = now.leadAsks[id];
            if (!waiting) return now;
            done = true;
            const leadAsks = { ...now.leadAsks };
            delete leadAsks[id];
            return { ...now, leadAsks, roles: { ...now.roles, [id]: { at: Date.now(), by: `${waiting.by} · ${FINANCE.name}`, roles: waiting.roles, was: waiting.was } } };
          });
          const who = MEMBERS.find((one) => one.id === id);
          if (done) opsToast(`${FINANCE.name} approved — ${who?.first ?? "they"} becomes an Ops lead at the next sign-in`);
        },
        Math.max(0, ask.at + FINANCE_REPLY_MS - Date.now()),
      ),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [state.leadAsks]);
  return null;
}
