"use client";

import { useCallback, useEffect, useState } from "react";

import { useStudioOrders } from "@/components/studio/orders/useStudioOrders";
import { productsFor, stockOf, type StudioProduct } from "@/data/studio-products";

const KEY = "fits.studio.products";
/** Stand-in for the review team: pieces sent from this device are approved after this long. */
export const REVIEW_AFTER = 45_000;

type Local = {
  edits?: Record<string, Partial<StudioProduct>>;
  created?: StudioProduct[];
  /** Deleted pieces and when, restorable for 30 days. */
  deleted?: Record<string, number>;
  /** Changes made offline, applied when the connection is back. */
  pending?: Record<string, Partial<StudioProduct>>;
  /** Unsaved changes kept from "Keep as draft", for 7 days. */
  kept?: Record<string, { patch: Partial<StudioProduct>; at: number }>;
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

export type Piece = StudioProduct & {
  /** Orders not yet finished for this piece. */
  openOrders: { id: string; buyer: string; status: string }[];
  stock: number;
  deletedAt?: number;
  pending?: Partial<StudioProduct>;
  kept?: { patch: Partial<StudioProduct>; at: number };
};

export const naira = (amount: number) => `₦${Math.round(amount).toLocaleString("en-NG")}`;
export const keep = (price: number) => Math.round(price * 0.92);

const ORDER_STATUS: Record<string, string> = {
  accept: "Waiting for you to accept",
  making: "Being made",
  ready: "Ready to ship",
  shipped: "On its way",
  delivered: "Delivered, not confirmed",
};

/** Where a piece is now, after the clock: reviews finish, stock runs out. */
function settle(product: StudioProduct, now: number): StudioProduct {
  let next = product;
  if (next.status === "review" && next.review?.submittedAt && now - next.review.submittedAt > REVIEW_AFTER) {
    next = { ...next, status: "live", review: undefined, since: next.since ?? "today" };
  }
  if (next.change?.at && now - next.change.at > REVIEW_AFTER) {
    next = { ...next, change: undefined };
  }
  if (next.status === "paused" && next.paused?.untilISO && new Date(now).toISOString().slice(0, 10) >= next.paused.untilISO) {
    next = { ...next, status: "live", paused: undefined };
  }
  if (next.status === "live" && next.mode === "stock" && !next.makeWhenOut && stockOf(next) === 0) {
    next = { ...next, status: "soldout", soldOut: next.soldOut ?? { since: "today", asked: 0 } };
  }
  if (next.status === "soldout" && (stockOf(next) > 0 || next.mode === "order" || next.makeWhenOut)) {
    next = { ...next, status: "live", soldOut: undefined };
  }
  return next;
}

export function useProducts() {
  const studio = useStudioOrders();
  const email = studio.user?.email ?? "";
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

  const edit = useCallback(
    (id: string, patch: Partial<StudioProduct>) =>
      update((current) => ({ edits: { ...current.edits, [id]: { ...current.edits?.[id], ...patch } } })),
    [update],
  );

  const now = studio.now || Date.now();
  const open = studio.orders.filter((order) => order.tab !== "done");
  const all: Piece[] = [...(email ? productsFor(email) : []), ...(local.created ?? [])].map((seed) => {
    const product = settle({ ...seed, ...local.edits?.[seed.id] }, now);
    return {
      ...product,
      openOrders: open
        .filter((order) => order.pieces.some((piece) => piece.name === product.name))
        .map((order) => ({ id: order.id, buyer: order.buyer.name, status: `${ORDER_STATUS[order.now] ?? "Open"} · due ${order.dueShort}` })),
      stock: stockOf(product),
      deletedAt: local.deleted?.[seed.id],
      pending: local.pending?.[seed.id],
      kept: local.kept?.[seed.id],
    };
  });

  return {
    ...studio,
    ready: studio.ready && (!studio.user || loaded),
    products: all.filter((product) => !product.deletedAt),
    deleted: all.filter((product) => product.deletedAt && now - product.deletedAt < 30 * 86400000),
    find: (id: string) => all.find((product) => product.id === id),
    edit,
    create: (product: StudioProduct) => update((current) => ({ created: [...(current.created ?? []), product] })),
    remove: (id: string) => update((current) => ({ deleted: { ...current.deleted, [id]: Date.now() } })),
    restore: (id: string) =>
      update((current) => {
        const deleted = { ...current.deleted };
        delete deleted[id];
        return { deleted };
      }),
    queue: (id: string, patch: Partial<StudioProduct>) =>
      update((current) => ({ pending: { ...current.pending, [id]: { ...current.pending?.[id], ...patch } } })),
    /** Sends everything saved offline. */
    flush: () =>
      update((current) => {
        const edits = { ...current.edits };
        Object.entries(current.pending ?? {}).forEach(([id, patch]) => {
          edits[id] = { ...edits[id], ...patch };
        });
        return { edits, pending: {} };
      }),
    keepDraft: (id: string, patch: Partial<StudioProduct>) =>
      update((current) => ({ kept: { ...current.kept, [id]: { patch, at: Date.now() } } })),
    dropKept: (id: string) =>
      update((current) => {
        const kept = { ...current.kept };
        delete kept[id];
        return { kept };
      }),
  };
}
