"use client";

import { useCallback, useEffect, useState } from "react";

import { useProducts, type Piece } from "@/components/studio/products/useProducts";
import { postsFor, titleFrom, type StudioPost } from "@/data/studio-posts";

const KEY = "fits.studio.posts";
/** Stand-in for the review team: posts sent from this device are approved after this long. */
export const POST_REVIEW_AFTER = 45_000;

type Local = {
  edits?: Record<string, Partial<StudioPost> & { pinnedAt?: number }>;
  created?: StudioPost[];
  deleted?: Record<string, number>;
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

export type Post = StudioPost & {
  tagged: Piece[];
  /** Tagged pieces buyers can't order right now. */
  unavailable: Piece[];
  pinnedAt?: number;
  deletedAt?: number;
};

/** Where a post is now, after review and the schedule have had their turn. */
function settle(post: StudioPost & { pinnedAt?: number }, now: number): StudioPost & { pinnedAt?: number } {
  let next = post;
  const sent = next.review?.submittedAt;
  if (next.status === "review" && sent && now - sent > POST_REVIEW_AFTER) {
    const later = next.schedule && new Date(next.schedule.iso).getTime() > now;
    next = later
      ? { ...next, status: "scheduled", review: undefined }
      : {
          ...next,
          status: "live",
          review: undefined,
          approvedAt: sent + POST_REVIEW_AFTER,
          posted: "today",
          pinned: next.share?.pin ?? next.pinned,
          pinnedAt: next.share?.pin ? sent + POST_REVIEW_AFTER : next.pinnedAt,
        };
  }
  if (next.status === "scheduled" && next.schedule && new Date(next.schedule.iso).getTime() <= now) {
    const at = new Date(next.schedule.iso).getTime();
    next = { ...next, status: "live", posted: "today", approvedAt: at, pinned: next.share?.pin ?? next.pinned, pinnedAt: next.share?.pin ? at : next.pinnedAt };
  }
  if (next.change && now - next.change.at > POST_REVIEW_AFTER) {
    next = { ...next, caption: next.change.caption, title: titleFrom(next.change.caption), change: undefined };
  }
  return next;
}

export function usePosts() {
  const products = useProducts();
  const email = products.user?.email ?? "";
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
    (id: string, patch: Partial<StudioPost> & { pinnedAt?: number }) =>
      update((current) => ({ edits: { ...current.edits, [id]: { ...current.edits?.[id], ...patch } } })),
    [update],
  );

  const now = products.now || Date.now();
  const byId = new Map(products.products.map((piece) => [piece.id, piece]));
  const settled = [...(email ? postsFor(email) : []), ...(local.created ?? [])].map((seed) => settle({ ...seed, ...local.edits?.[seed.id] }, now));
  // Only one post is pinned to the shop: the most recently pinned.
  const pinnedId = settled
    .filter((post) => post.pinned && post.status === "live" && !local.deleted?.[post.id])
    .sort((a, b) => (b.pinnedAt ?? 0) - (a.pinnedAt ?? 0))[0]?.id;
  const all: Post[] = settled.map((post) => {
    const tagged = post.pieces.map((id) => byId.get(id)).filter((piece): piece is Piece => Boolean(piece));
    return {
      ...post,
      pinned: post.id === pinnedId,
      tagged,
      unavailable: tagged.filter((piece) => piece.status === "paused" || piece.status === "soldout"),
      deletedAt: local.deleted?.[post.id],
    };
  });

  return {
    ...products,
    ready: products.ready && (!products.user || loaded),
    posts: all.filter((post) => !post.deletedAt),
    deletedPosts: all.filter((post) => post.deletedAt),
    findPost: (id: string) => all.find((post) => post.id === id),
    editPost: edit,
    createPost: (post: StudioPost) => update((current) => ({ created: [...(current.created ?? []), post] })),
    removePost: (id: string) => update((current) => ({ deleted: { ...current.deleted, [id]: Date.now() } })),
    restorePost: (id: string) =>
      update((current) => {
        const deleted = { ...current.deleted };
        delete deleted[id];
        return { deleted };
      }),
    pin: (id: string, on: boolean) => edit(id, { pinned: on, pinnedAt: on ? Date.now() : undefined }),
  };
}

export const compact = (value: number) => value.toLocaleString("en-NG");
