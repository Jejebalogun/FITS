"use client";

import { useCallback, useEffect, useState } from "react";

import { useSession } from "@/components/auth/SessionProvider";
import {
  DEFAULT_REPLIES,
  inboxFor,
  type AwayReply,
  type InboxMessage,
  type InboxThread,
  type SavedReply,
} from "@/data/studio-inbox";

const KEY = "fits.studio.inbox";

/** What the creator has done in the inbox on this device. */
type Local = {
  read?: string[];
  /** Marked unread again by hand. */
  unreadAgain?: string[];
  sent?: Record<string, InboxMessage[]>;
  /** Archive state changed here, per thread. */
  archived?: Record<string, boolean>;
  reported?: Record<string, { at: string; reason: string }>;
  muted?: string[];
  replies?: SavedReply[];
  away?: AwayReply;
};

function readAll(): Record<string, Local> {
  try {
    const stored = window.localStorage.getItem(KEY);
    return stored ? (JSON.parse(stored) as Record<string, Local>) : {};
  } catch {
    return {};
  }
}

const listeners = new Set<() => void>();

export type Thread = InboxThread & {
  unreadCount: number;
  needsReply: boolean;
  isArchived: boolean;
  reported?: { at: string; reason: string };
  muted: boolean;
  last?: InboxMessage;
};

export function now() {
  return new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

export function useInbox() {
  const { user, ready } = useSession();
  const email = user?.email ?? "";
  const [local, setLocal] = useState<Local>({});
  const [loaded, setLoaded] = useState(false);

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
    (change: (current: Local) => Partial<Local>) => {
      if (!email) return;
      const all = readAll();
      const current = all[email] ?? {};
      all[email] = { ...current, ...change(current) };
      try {
        window.localStorage.setItem(KEY, JSON.stringify(all));
      } catch {
        // Changes still apply for this visit.
      }
      listeners.forEach((listener) => listener());
      setLocal(all[email]);
    },
    [email],
  );

  const read = local.read ?? [];
  const again = local.unreadAgain ?? [];
  const threads: Thread[] = (email ? inboxFor(email) : []).map((thread) => {
    const messages = [...thread.messages, ...(local.sent?.[thread.id] ?? [])];
    const last = [...messages].reverse().find((message) => message.from !== "system");
    const isRead = read.includes(thread.id) && !again.includes(thread.id);
    const unreadCount = again.includes(thread.id) ? Math.max(1, thread.unread ?? 0) : isRead ? 0 : thread.unread ?? 0;
    const repliedSince = last?.from === "creator";
    return {
      ...thread,
      messages,
      last,
      unreadCount,
      needsReply: Boolean(thread.waiting) && !repliedSince,
      isArchived: local.archived?.[thread.id] ?? Boolean(thread.archived),
      reported: local.reported?.[thread.id],
      muted: (local.muted ?? []).includes(thread.id),
    };
  });

  const inbox = threads.filter((thread) => !thread.isArchived);

  return {
    ready: ready && (!user || loaded),
    user,
    threads,
    /** Sidebar badge: conversations unread or waiting on a reply. */
    attention: inbox.filter((thread) => thread.unreadCount > 0 || thread.needsReply).length,
    markRead: (id: string) => {
      if (read.includes(id) && !again.includes(id)) return;
      update((current) => ({
        read: Array.from(new Set([...(current.read ?? []), id])),
        unreadAgain: (current.unreadAgain ?? []).filter((item) => item !== id),
      }));
    },
    markUnread: (id: string) => update((current) => ({ unreadAgain: Array.from(new Set([...(current.unreadAgain ?? []), id])) })),
    send: (id: string, message: Omit<InboxMessage, "id" | "day" | "at"> & { at?: string }) => {
      const full: InboxMessage = { id: `m${Date.now()}${Math.random().toString(36).slice(2, 6)}`, day: "Today", at: now(), ...message };
      update((current) => ({ sent: { ...current.sent, [id]: [...(current.sent?.[id] ?? []), full] } }));
      return full.id;
    },
    setStatus: (id: string, messageId: string, status: InboxMessage["status"] | null) =>
      update((current) => ({
        sent: {
          ...current.sent,
          [id]: (current.sent?.[id] ?? []).map((message) =>
            message.id === messageId ? { ...message, status: status ?? undefined, at: status ? message.at : now() } : message,
          ),
        },
      })),
    remove: (id: string, messageId: string) =>
      update((current) => ({ sent: { ...current.sent, [id]: (current.sent?.[id] ?? []).filter((message) => message.id !== messageId) } })),
    /** Messages waiting for a connection go out together. */
    flush: () =>
      update((current) => ({
        sent: Object.fromEntries(
          Object.entries(current.sent ?? {}).map(([id, messages]) => [
            id,
            messages.map((message) => (message.status === "waiting" ? { ...message, status: undefined } : message)),
          ]),
        ),
      })),
    setArchived: (id: string, archived: boolean) => update((current) => ({ archived: { ...current.archived, [id]: archived } })),
    report: (id: string, reason: string) => update((current) => ({ reported: { ...current.reported, [id]: { at: now(), reason } } })),
    setMuted: (id: string, muted: boolean) =>
      update((current) => ({
        muted: muted ? Array.from(new Set([...(current.muted ?? []), id])) : (current.muted ?? []).filter((item) => item !== id),
      })),
    replies: local.replies ?? DEFAULT_REPLIES,
    setReplies: (replies: SavedReply[]) => update(() => ({ replies })),
    away: local.away,
    setAway: (away: AwayReply) => update(() => ({ away })),
  };
}
