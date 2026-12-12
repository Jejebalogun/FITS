"use client";

import { useCallback, useEffect, useState } from "react";

import { useSession } from "@/components/auth/SessionProvider";
import { findAccount } from "@/data/accounts";
import { getStudioAccount, type ShopStage } from "@/data/studio";
import { getDashboard, type RangeId } from "@/data/studio-dashboard";
import type { OrderLocal } from "@/data/studio-orders";
import {
  payoutAccounts,
  shortAccount,
  type PayoutAccount,
} from "@/data/studio-account";

const KEY = "fits.studio.state";

export type Channel = "push" | "sms" | "whatsapp" | "email";
export type StudioTopic = "orders" | "problems" | "messages" | "payouts" | "reviews" | "updates" | "tips";
export type StudioPrefs = Record<StudioTopic, Partial<Record<Channel, boolean>>>;
export type QuietHours = { on: boolean; from: string; until: string };

/** What the creator has changed on this device, per account. */
type Local = {
  stage?: ShopStage;
  read?: string[];
  range?: RangeId;
  prefs?: StudioPrefs;
  quiet?: QuietHours;
  /** Shop profile edits from Shop settings. */
  profile?: ShopProfile;
  /** Holiday mode: dates as yyyy-mm-dd. */
  holiday?: Holiday;
  /** A new payout account saved here: money goes to it from `startsAt`, to `previous` until then. */
  payout?: { account: PayoutAccount; startsAt: number; previous?: PayoutAccount };
  /** Payout changes locked after the creator said a change wasn't them. */
  payoutLock?: boolean;
  /** The shop was closed on this device. */
  closed?: { at: number; reason?: string };
  withdrawals?: Withdrawal[];
  orders?: Record<string, OrderLocal>;
  preorder?: boolean;
  /** Photos and messages made offline, sent when the connection is back. */
  outbox?: OutboxItem[];
};

export type OutboxItem = { id: string; order: string; kind: "photo" | "message"; label: string; at: string };

export type ShopProfile = { name: string; slug: string; craft: string; city: string; story: string };
export type Holiday = {
  from: string;
  until: string;
  message: string;
  pausePayouts?: boolean;
  autoReply?: boolean;
  /** What happens to accepted orders due while away. */
  plan?: "finish" | "ask" | "after";
};
export type Withdrawal = { ref: string; amount: number; at: number; to: string };

/** Where each topic reaches the creator until they change it. */
export const DEFAULT_PREFS: StudioPrefs = {
  orders: { push: true, sms: true, whatsapp: true, email: true },
  problems: { push: true, sms: true, whatsapp: true, email: true },
  messages: { push: true, sms: false, whatsapp: true, email: false },
  payouts: { push: true, sms: true, whatsapp: false, email: true },
  reviews: { push: true, sms: false, whatsapp: false, email: true },
  updates: { push: true, sms: false, whatsapp: false, email: true },
  tips: { push: false, email: true },
};
export const DEFAULT_QUIET: QuietHours = { on: true, from: "22:00", until: "07:00" };

function readAll(): Record<string, Local> {
  try {
    const stored = window.localStorage.getItem(KEY);
    return stored ? (JSON.parse(stored) as Record<string, Local>) : {};
  } catch {
    return {};
  }
}

/** Holiday dates win over the saved stage: paused between them, open after. */
function holidayStage(holiday: Holiday | undefined, stage: ShopStage | undefined) {
  if (!holiday) return stage;
  const today = new Date().toISOString().slice(0, 10);
  if (today >= holiday.from && today < holiday.until) return "paused";
  if (today >= holiday.until && stage === "paused") return "open";
  return stage;
}

// Every component using the hook hears about changes made by any other.
const listeners = new Set<() => void>();

/**
 * The signed-in creator's studio: account, shop, dashboard figures, and the
 * bits held on this device (stage changes like reopening, notifications read,
 * the chosen date range).
 */
export function useStudio() {
  const { user, ready, signOut } = useSession();
  const [local, setLocal] = useState<Local>({});
  const [loaded, setLoaded] = useState(false);
  const email = user?.email ?? "";

  useEffect(() => {
    if (!email) return;
    const sync = () => setLocal(readAll()[email] ?? {});
    sync();
    setLoaded(true);
    listeners.add(sync);
    return () => {
      listeners.delete(sync);
    };
  }, [email]);

  const update = useCallback(
    (change: Partial<Local>) => {
      if (!email) return;
      const all = readAll();
      all[email] = { ...all[email], ...change };
      try {
        window.localStorage.setItem(KEY, JSON.stringify(all));
      } catch {
        // Unsaved changes still apply for this visit.
      }
      setLocal(all[email]);
      listeners.forEach((listener) => listener());
    },
    [email],
  );

  const studio = email ? getStudioAccount(email) : undefined;
  const dashboard = email ? getDashboard(email) : undefined;
  const read = local.read ?? [];
  const notices = (dashboard?.notices ?? []).map((notice) => ({
    ...notice,
    unread: notice.unread && !read.includes(notice.id),
  }));

  const base = email ? payoutAccounts[email] : undefined;
  const clock = Date.now();
  const pending = local.payout && clock < local.payout.startsAt ? local.payout : undefined;
  const account = pending ? (pending.previous ?? base?.account) : (local.payout?.account ?? base?.account);
  const withdrawals = local.withdrawals ?? [];
  const withdrawn = withdrawals.reduce((total, item) => total + item.amount, 0);
  const shop = studio
    ? {
        name: local.profile?.name ?? studio.shop.name,
        craft: local.profile?.craft ?? studio.shop.craft,
        city: local.profile?.city ?? studio.shop.city,
        story: local.profile?.story ?? "",
      }
    : undefined;
  const short = local.profile ? `fits.ng/${local.profile.slug}` : studio?.link.short;

  return {
    ready: ready && (!user || loaded),
    user,
    signOut,
    name: (email && findAccount(email)?.name) || "",
    studio,
    dashboard,
    stage: holidayStage(local.holiday, local.stage ?? studio?.stage),
    setStage: (stage: ShopStage) => update({ stage }),
    range: local.range ?? ("30d" as RangeId),
    setRange: (range: RangeId) => update({ range }),
    notices,
    markRead: (ids: string[]) => update({ read: Array.from(new Set([...read, ...ids])) }),
    prefs: local.prefs ?? DEFAULT_PREFS,
    setPrefs: (prefs: StudioPrefs) => update({ prefs }),
    quiet: local.quiet ?? DEFAULT_QUIET,
    setQuiet: (quiet: QuietHours) => update({ quiet }),
    shop,
    shortLink: short,
    profile: local.profile,
    setProfile: (profile: ShopProfile) => update({ profile }),
    holiday: local.holiday,
    setHoliday: (holiday: Holiday | undefined) => update({ holiday }),
    account,
    idName: base?.idName ?? "",
    bankLabel: account ? shortAccount(account) : studio?.bank,
    /** A new account waiting out its 48 hours. */
    pendingPayout: pending ? { account: pending.account, startsAt: pending.startsAt } : undefined,
    payoutLock: Boolean(local.payoutLock),
    setPayout: (next: PayoutAccount, wait: number) => update({ payout: { account: next, startsAt: Date.now() + wait, previous: account } }),
    cancelPayout: () => update({ payout: undefined, payoutLock: true }),
    closed: local.closed,
    setClosed: (closed: { at: number; reason?: string } | undefined) => update({ closed }),
    available: Math.max(0, (dashboard?.available ?? 0) - withdrawn),
    withdrawals,
    addWithdrawal: (item: Withdrawal) => update({ withdrawals: [...withdrawals, item] }),
    orderLocal: local.orders ?? {},
    setOrder: (id: string, patch: Partial<OrderLocal>) => {
      const all = readAll()[email]?.orders ?? {};
      update({ orders: { ...all, [id]: { ...all[id], ...patch } } });
    },
    resetOrder: (id: string) => {
      const all = { ...(readAll()[email]?.orders ?? {}) };
      delete all[id];
      update({ orders: all });
    },
    preorder: local.preorder ?? true,
    setPreorder: (preorder: boolean) => update({ preorder }),
    outbox: local.outbox ?? [],
    setOutbox: (outbox: OutboxItem[]) => update({ outbox }),
  };
}
