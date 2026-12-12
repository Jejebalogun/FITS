"use client";

import { useCallback, useEffect, useState } from "react";

import { useProducts, type Piece } from "@/components/studio/products/useProducts";
import { REPLY_WINDOW, REPORT_DECIDED_AFTER, REVIEWS_TODAY, reviewsFor, summaryFor, type StudioReview } from "@/data/studio-reviews";

const KEY = "fits.studio.reviews";
const DAY = 86_400_000;

type Reply = { text: string; at: number };
type Local = {
  /** null: the seeded reply was deleted. */
  replies?: Record<string, Reply | null>;
  reports?: Record<string, { reason: string; note: string; at: number }>;
  /** Featured on: product page, shop row, posts. Off is an empty list. */
  featured?: Record<string, { where: string[]; photo: number }>;
  /** Reviews that arrived on this device. */
  arrived?: Record<string, number>;
  /** Buyer updates that arrived, and when. */
  updated?: Record<string, number>;
  /** Earlier replies kept after an update. */
  keptReply?: Record<string, boolean>;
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

export type ReportState = "checking" | "kept" | "removed" | "partHidden";

export type Review = StudioReview & {
  pieceInfo?: Piece;
  /** The reply as it stands, and whether it can still be changed. */
  answer?: { text: string; date: string; at?: number; editable: boolean; hoursLeft: number };
  report?: { state: ReportState; when: string; reason: string; at?: number };
  featuredWhere: string[];
  /** The buyer's earlier version, once they've changed it. */
  before?: { stars: number; text: string; date: string };
  updatedAt?: number;
  arrivedAt?: number;
  needsReply: boolean;
  sortKey: number;
};

const stamp = (at: number) => new Date(at).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "");

export function useReviews() {
  const products = useProducts();
  const email = products.user?.email ?? "";
  const [local, setLocal] = useState<Local>({});
  const [loaded, setLoaded] = useState(false);
  const [now, setNow] = useState(0);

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

  // Reports sent from here are decided after a short wait.
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 5000);
    return () => window.clearInterval(timer);
  }, []);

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

  const today = new Date(`${REVIEWS_TODAY}T12:00`).getTime();
  const byId = new Map(products.products.map((piece) => [piece.id, piece]));
  const summary = email ? summaryFor(email) : null;

  const all: Review[] = (email ? reviewsFor(email) : [])
    .filter((seed) => !seed.later || local.arrived?.[seed.id])
    .map((seed) => {
      const arrivedAt = local.arrived?.[seed.id];
      const updatedAt = local.updated?.[seed.id];
      let review: StudioReview = seed;
      let before: Review["before"];
      if (updatedAt && seed.update) {
        before = { stars: seed.stars, text: seed.text, date: seed.date };
        review = { ...seed, stars: seed.update.stars, text: seed.update.text, date: stamp(updatedAt), parts: undefined };
      }
      const stored = local.replies?.[seed.id];
      const answer =
        stored === null
          ? undefined
          : stored
            ? {
                text: stored.text,
                date: stamp(stored.at),
                at: stored.at,
                editable: now - stored.at < REPLY_WINDOW,
                hoursLeft: Math.max(1, Math.ceil((REPLY_WINDOW - (now - stored.at)) / 3_600_000)),
              }
            : seed.reply
              ? { ...seed.reply, editable: false, hoursLeft: 0 }
              : undefined;
      const sent = local.reports?.[seed.id];
      const report: Review["report"] = sent
        ? {
            state: now && now - sent.at > REPORT_DECIDED_AFTER ? seed.verdict ?? "kept" : "checking",
            when: `${stamp(sent.at)}, ${new Date(sent.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`,
            reason: sent.reason,
            at: sent.at,
          }
        : seed.reported
          ? { state: seed.hiddenPart ? "partHidden" : "checking", when: seed.reported.when, reason: seed.reported.reason }
          : undefined;
      const featuredWhere = local.featured?.[seed.id]?.where ?? (seed.featured ? ["piece", "shop"] : []);
      const fresh = Boolean(arrivedAt) || Boolean(updatedAt) || today - new Date(`${seed.iso}T12:00`).getTime() < 3 * DAY;
      return {
        ...review,
        pieceInfo: byId.get(seed.piece),
        answer,
        report,
        featuredWhere,
        before,
        updatedAt,
        arrivedAt,
        // Unanswered, not reported by you, and either low or recent.
        needsReply: !answer && !report && (review.stars <= 3 || fresh),
        sortKey: arrivedAt ?? updatedAt ?? new Date(`${seed.iso}T12:00`).getTime(),
      };
    });

  const visible = all.filter((review) => review.report?.state !== "removed");
  const removed = all.filter((review) => review.report?.state === "removed");
  // The shop's figures move with what happens here.
  const added = all.filter((review) => review.arrivedAt);
  const sumBefore = summary ? summary.average * summary.count : 0;
  const count = summary ? summary.count + added.length - removed.length : 0;
  const sum =
    sumBefore +
    added.reduce((total, review) => total + review.stars, 0) -
    removed.reduce((total, review) => total + review.stars, 0) +
    all.reduce((total, review) => total + (review.before ? review.stars - review.before.stars : 0), 0);
  const bars = summary ? ([...summary.bars] as ReviewSummaryBars) : ([0, 0, 0, 0, 0] as ReviewSummaryBars);
  added.forEach((review) => (bars[5 - review.stars] += 1));
  removed.forEach((review) => (bars[5 - review.stars] = Math.max(0, bars[5 - review.stars] - 1)));
  all.forEach((review) => {
    if (!review.before) return;
    bars[5 - review.before.stars] = Math.max(0, bars[5 - review.before.stars] - 1);
    bars[5 - review.stars] += 1;
  });

  return {
    ...products,
    ready: products.ready && (!products.user || loaded),
    reviews: visible,
    removedReviews: removed,
    findReview: (id: string) => all.find((review) => review.id === id),
    summary: summary
      ? {
          ...summary,
          count,
          exact: count ? sum / count : 0,
          average: count ? Math.round((sum / count) * 10) / 10 : 0,
          withPhotos: summary.withPhotos + added.filter((review) => review.photos?.length).length,
          bars,
          previous: summary.average,
        }
      : null,
    needsReply: visible.filter((review) => review.needsReply).length,
    reply: (id: string, text: string) => update((current) => ({ replies: { ...current.replies, [id]: { text, at: current.replies?.[id]?.at ?? Date.now() } } })),
    /** A new reply after the buyer changed the review: the 24 hours start again. */
    replaceReply: (id: string, text: string) => update((current) => ({ replies: { ...current.replies, [id]: { text, at: Date.now() } } })),
    deleteReply: (id: string) => update((current) => ({ replies: { ...current.replies, [id]: null } })),
    report: (id: string, reason: string, note: string) => update((current) => ({ reports: { ...current.reports, [id]: { reason, note, at: Date.now() } } })),
    feature: (id: string, where: string[], photo = 0) => update((current) => ({ featured: { ...current.featured, [id]: { where, photo } } })),
    arrive: (id: string) => update((current) => (current.arrived?.[id] ? {} : { arrived: { ...current.arrived, [id]: Date.now() } })),
    buyerUpdate: (id: string) => update((current) => (current.updated?.[id] ? {} : { updated: { ...current.updated, [id]: Date.now() } })),
    keepReply: (id: string) => update((current) => ({ keptReply: { ...current.keptReply, [id]: true } })),
    keptReply: (id: string) => Boolean(local.keptReply?.[id]),
  };
}

type ReviewSummaryBars = [number, number, number, number, number];

export type ReviewsData = ReturnType<typeof useReviews>;
