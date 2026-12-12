"use client";

import { useCallback, useEffect, useState } from "react";

import { findOpsAccount, IDLE_SHARED, IDLE_TRUSTED, UNLOCK_AFTER, type OpsAccount, type OpsRole } from "@/data/ops";
import { UNUSUAL, PEOPLE } from "@/data/audit";
import { MEMBERS } from "@/data/team";

const SESSION_KEY = "fits.ops.session";
const AUTH_KEY = "fits.ops.auth";
const READ_KEY = "fits.ops.read";
const TEAM_KEY = "fits.ops.team";
const AUDIT_KEY = "fits.ops.audit";

export type OpsSession = { email: string; at: number; trusted: boolean; last: number };
/** Per account: wrong tries in a row, and the lock. */
export type OpsAuthState = { fails: number; lockedAt?: number; from?: string; unlockAskedAt?: number; unlocked?: boolean };

function read<T>(key: string, fallback: T): T {
  try {
    const stored = window.localStorage.getItem(key);
    return stored ? (JSON.parse(stored) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    if (value === undefined) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Kept for this visit only.
  }
  listeners.forEach((listener) => listener());
}

const listeners = new Set<() => void>();

export function idleLimit(session: OpsSession) {
  return session.trusted ? IDLE_TRUSTED : IDLE_SHARED;
}

/** Auth state for one account, with an asked-for unlock that an admin grants after a while. */
export function authFor(email: string): OpsAuthState {
  const all = read<Record<string, OpsAuthState>>(AUTH_KEY, {});
  const state = all[email.toLowerCase()] ?? { fails: 0 };
  if (state.lockedAt && state.unlockAskedAt && Date.now() - state.unlockAskedAt > UNLOCK_AFTER) return { ...state, unlocked: true };
  return state;
}

export function setAuth(email: string, state: OpsAuthState | undefined) {
  const all = read<Record<string, OpsAuthState>>(AUTH_KEY, {});
  if (state) all[email.toLowerCase()] = state;
  else delete all[email.toLowerCase()];
  write(AUTH_KEY, all);
}

export function startSession(email: string, trusted: boolean) {
  const now = Date.now();
  write(SESSION_KEY, { email: email.toLowerCase(), at: now, trusted, last: now } satisfies OpsSession);
}

/** Signs in again after idling: the shift start is kept — unless a lead signed them out. */
export function resumeSession(email: string) {
  const old = read<OpsSession | null>(SESSION_KEY, null);
  const now = Date.now();
  const id = MEMBERS.find((one) => one.email === email.toLowerCase())?.id;
  const out = id ? (read<{ signedOut?: Record<string, number> }>(TEAM_KEY, {}).signedOut?.[id] ?? 0) : 0;
  const keep = old && old.email === email && old.at >= out;
  write(SESSION_KEY, { email, at: keep ? old.at : now, trusted: old?.trusted ?? false, last: now } satisfies OpsSession);
}

export function endSession() {
  write(SESSION_KEY, undefined);
}

/** The signed-in ops person, kept fresh as they work. */
export function useOps() {
  const [session, setSession] = useState<OpsSession | null>(null);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => {
      setSession(read<OpsSession | null>(SESSION_KEY, null));
      setReadIds(read<string[]>(READ_KEY, []));
    };
    sync();
    setReady(true);
    listeners.add(sync);
    window.addEventListener("storage", sync);
    return () => {
      listeners.delete(sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const touch = useCallback(() => {
    const current = read<OpsSession | null>(SESSION_KEY, null);
    if (!current) return;
    // Written at most once a minute.
    if (Date.now() - current.last > 60_000) write(SESSION_KEY, { ...current, last: Date.now() });
  }, []);

  const found: OpsAccount | undefined = session ? findOpsAccount(session.email) : undefined;
  // What Team and access has changed for this person: new roles from their next
  // sign-in, removal, a lead's pause, or "sign out everywhere".
  const team = read<{ roles?: Record<string, { at: number; roles: string[] }>; removed?: Record<string, unknown>; signedOut?: Record<string, number> }>(TEAM_KEY, {});
  const id = found ? MEMBERS.find((one) => one.email === found.email)?.id : undefined;
  const change = id ? team.roles?.[id] : undefined;
  const account: OpsAccount | undefined = found && change && session && change.at <= session.at ? { ...found, roles: change.roles as OpsRole[] } : found;
  const paused = Boolean(found && found.email === PEOPLE[UNUSUAL.who].email && read<{ paused?: unknown }>(AUDIT_KEY, {}).paused);
  const blocked: "removed" | "paused" | null = id && team.removed?.[id] ? "removed" : paused ? "paused" : null;
  const kicked = Boolean(id && session && (team.signedOut?.[id] ?? 0) > session.at);
  const expired = session ? Date.now() - session.last > idleLimit(session) || kicked : false;

  return {
    ready,
    session,
    account,
    blocked,
    expired,
    kicked,
    touch,
    read: readIds,
    markRead: (ids: string[]) => write(READ_KEY, Array.from(new Set([...readIds, ...ids]))),
    clearRead: () => write(READ_KEY, []),
  };
}

/** "Chrome · this computer", for the lock screen. */
export function browserName() {
  if (typeof navigator === "undefined") return "This browser";
  const agent = navigator.userAgent;
  const name = /Edg\//.test(agent) ? "Edge" : /Chrome\//.test(agent) ? "Chrome" : /Firefox\//.test(agent) ? "Firefox" : /Safari\//.test(agent) ? "Safari" : "Browser";
  return `${name} · this computer`;
}

// New passwords set after an unlock are kept on this device.
const PASSWORDS_KEY = "fits.ops.passwords";

export function opsPasswordMatches(account: OpsAccount, typed: string) {
  const changed = read<Record<string, string>>(PASSWORDS_KEY, {})[account.email];
  return (changed ?? account.password) === typed;
}

export function setOpsPassword(email: string, password: string) {
  const all = read<Record<string, string>>(PASSWORDS_KEY, {});
  all[email] = password;
  write(PASSWORDS_KEY, all);
}
