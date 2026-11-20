"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { Toast } from "@/components/orders/ui";
import StudioShell from "@/components/studio/StudioShell";
import { compact, usePosts, type Post } from "@/components/studio/posts/usePosts";
import type { PostStatus } from "@/data/studio-posts";

type Tab = "live" | "review" | "sentback" | "draft" | "scheduled";
const TABS: { id: Tab; label: string }[] = [
  { id: "live", label: "Live" },
  { id: "review", label: "In review" },
  { id: "sentback", label: "Sent back" },
  { id: "draft", label: "Drafts" },
  { id: "scheduled", label: "Scheduled" },
];
const inTab = (post: Post, tab: Tab) => post.status === tab || (tab === "sentback" && post.status === ("removed" as PostStatus));

const SORTS = [
  { id: "newest", label: "Newest", by: (a: Post, b: Post) => order(b) - order(a) },
  { id: "views", label: "Most views", by: (a: Post, b: Post) => b.views - a.views },
  { id: "orders", label: "Most orders", by: (a: Post, b: Post) => b.orders - a.orders },
] as const;
/** Posted date as a sortable number; today's posts first. */
function order(post: Post) {
  if (post.posted === "today" || post.approvedAt) return Number.MAX_SAFE_INTEGER - (post.approvedAt ? 0 : 1);
  const parsed = Date.parse(`${(post.posted ?? "").replace(/^\w+ /, "")} 2025`);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function Cover({ post, className = "", children }: { post: Post; className?: string; children?: ReactNode }) {
  return (
    <span className={`relative block overflow-hidden bg-forest ${className}`}>
      {post.images[0] && <Image src={post.images[0]} alt="" fill sizes="320px" className="object-cover" />}
      {post.media === "video" && (
        <span aria-hidden className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-forest-deep/80">
          <span className="h-4 w-3.5 bg-cream" />
        </span>
      )}
      {children}
    </span>
  );
}

export const mediaLabel = (post: Post) =>
  post.media === "video" ? `Video · ${Math.floor((post.seconds ?? 0) / 60)}:${String((post.seconds ?? 0) % 60).padStart(2, "0")}` : `Photos · ${post.images.length}`;

/** /studio/posts */
export default function PostsList() {
  const router = useRouter();
  const params = useSearchParams();
  const data = usePosts();
  const { ready, user, posts } = data;
  const asked = params.get("tab") as Tab | null;
  const tab: Tab = TABS.some((item) => item.id === asked) ? (asked as Tab) : "live";
  const [sort, setSort] = useState<(typeof SORTS)[number]["id"]>("newest");
  const [loaded, setLoaded] = useState(false);
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);

  useEffect(() => {
    if (ready && !user) router.replace("/studio/login?next=/studio/posts");
  }, [ready, user, router]);
  useEffect(() => {
    const timer = window.setTimeout(() => setLoaded(true), 600);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (params.get("new") === "1") router.replace("/studio/posts/new");
    const said = params.get("said");
    const undo = params.get("undo");
    if (said) setToast({ text: said, undo: undo ? () => data.restorePost(undo) : undefined });
    // Only when the address changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const loading = !ready || !loaded || params.get("demo") === "loading";
  const live = posts.filter((post) => post.status === "live");
  const counts = Object.fromEntries(TABS.map((item) => [item.id, posts.filter((post) => inTab(post, item.id)).length])) as Record<Tab, number>;
  const listed = posts.filter((post) => inTab(post, tab)).sort(SORTS.find((item) => item.id === sort)!.by);
  const pausedTags = live.filter((post) => post.unavailable.some((piece) => piece.status === "paused"));
  const pausedNames = Array.from(new Set(pausedTags.flatMap((post) => post.unavailable.filter((piece) => piece.status === "paused").map((piece) => piece.name))));

  return (
    <StudioShell>
      <div className="mx-auto max-w-[80rem]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl text-forest-deep sm:text-4xl">Posts</h1>
            <p className="mt-1 text-forest/70">
              {loading
                ? "Loading your posts…"
                : posts.length === 0
                  ? "No posts yet"
                  : `${live.length} live ${live.length === 1 ? "post" : "posts"} · ${compact(live.reduce((sum, post) => sum + post.views, 0))} views this month · ${live.reduce((sum, post) => sum + post.orders, 0)} orders came from posts`}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <label className="flex items-center gap-2 rounded-xl border border-forest/15 bg-white px-3 py-2 text-sm font-medium text-forest-deep">
              <span className="sr-only">Sort</span>
              <select value={sort} onChange={(event) => setSort(event.target.value as typeof sort)} className="bg-transparent outline-none">
                {SORTS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <Link href="/studio/posts/new" className="rounded-full bg-clay px-4 py-2 text-sm font-semibold text-cream hover:bg-clay-deep">
              + New post
            </Link>
          </div>
        </div>

        {!loading && posts.length === 0 ? (
          <div className="mt-6 flex flex-col gap-8 rounded-2xl border border-forest/10 bg-white p-6 sm:flex-row sm:items-center sm:p-10">
            <span className="relative block h-56 w-full shrink-0 overflow-hidden rounded-2xl sm:w-48">
              <Image src="/studio/beads.jpg" alt="" fill sizes="200px" className="object-cover" />
              <span aria-hidden className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-forest-deep/80">
                <span className="h-5 w-4 bg-cream" />
              </span>
            </span>
            <div>
              <h2 className="font-display text-3xl text-forest-deep">Show buyers how it&rsquo;s made</h2>
              <p className="mt-2 text-forest/70">
                Posts appear in the buyer feed and on your shop. Shops that post a making-of video in their first month get about 3× more views — and buyers can tap
                straight from a post to the piece.
              </p>
              <ul className="mt-3 space-y-1 text-sm text-forest-deep">
                <li>✓ 15 to 60 seconds is plenty — phone video is fine</li>
                <li>✓ Your hands at work, in daylight</li>
                <li>✓ Tag the piece so buyers can order it</li>
              </ul>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href="/studio/posts/new" className="rounded-full bg-clay px-5 py-3 font-semibold text-cream hover:bg-clay-deep">
                  Make your first post
                </Link>
                <Link href="/feed" className="rounded-full border border-forest/20 px-5 py-3 font-semibold text-forest-deep hover:border-forest/50">
                  See posts from other makers
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <>
            {!loading && pausedTags.length > 0 && tab === "live" && (
              <p className="mt-5 rounded-2xl border border-clay/40 bg-clay-wash/60 px-5 py-3 text-sm text-forest/80">
                <strong className="font-semibold text-clay-deep">
                  {pausedTags.length} {pausedTags.length === 1 ? "post tags" : "posts tag"} a piece you paused.
                </strong>{" "}
                Buyers see &ldquo;Not available right now&rdquo; on {pausedNames.join(" and ")}. Swap it for another piece, or{" "}
                <Link href="/studio/products?tab=paused" className="font-semibold text-clay">
                  resume it
                </Link>
                .
              </p>
            )}
            <div role="tablist" aria-label="Posts" className="mt-5 flex gap-6 overflow-x-auto border-b border-forest/15">
              {TABS.map((item) => {
                const active = item.id === tab;
                return (
                  <Link
                    key={item.id}
                    role="tab"
                    aria-selected={active}
                    href={item.id === "live" ? "/studio/posts" : `/studio/posts?tab=${item.id}`}
                    scroll={false}
                    className={`-mb-px flex shrink-0 items-center gap-2 border-b-[3px] pb-3 font-semibold ${active ? "border-clay text-forest-deep" : "border-transparent text-forest/55 hover:text-forest"}`}
                  >
                    {item.label}
                    <span className={`rounded-full px-2 py-0.5 text-xs ${item.id === "sentback" && counts.sentback && !loading ? "bg-clay text-cream" : "bg-forest/10 text-forest/70"}`}>
                      {loading ? "–" : counts[item.id]}
                    </span>
                  </Link>
                );
              })}
            </div>

            {loading ? (
              <div aria-hidden className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[0, 1, 2, 3].map((key) => (
                  <div key={key} className="animate-pulse overflow-hidden rounded-2xl border border-forest/10 bg-white">
                    <div className="h-48 bg-sand/70" />
                    <div className="space-y-2 p-4">
                      <div className="h-3 w-3/4 rounded bg-sand/70" />
                      <div className="h-3 w-1/2 rounded bg-sand/70" />
                      <div className="h-3 rounded bg-sand/70" />
                    </div>
                  </div>
                ))}
              </div>
            ) : listed.length === 0 ? (
              <p className="mt-5 rounded-2xl border border-forest/10 bg-white p-8 text-center text-forest/65">Nothing here right now.</p>
            ) : tab === "live" ? (
              <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {listed.map((post) => (
                  <li key={post.id}>
                    <Link href={`/studio/posts/${post.id}`} className="block overflow-hidden rounded-2xl border border-forest/10 bg-white transition-shadow hover:shadow-md">
                      <Cover post={post} className={`h-48 ${post.hidden ? "opacity-60" : ""}`}>
                        <span className="absolute left-3 top-3 rounded-full bg-forest-deep/85 px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-cream">{mediaLabel(post)}</span>
                        {post.pinned && <span className="absolute right-3 top-3 rounded-full bg-clay-soft px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-forest-deep">Pinned</span>}
                        {post.hidden && (
                          <span className="absolute right-3 top-3 rounded-full bg-forest-deep px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-cream">
                            {post.hidden === "feed" ? "Out of feed" : "Hidden"}
                          </span>
                        )}
                        {post.unavailable.length > 0 && (
                          <span className="absolute bottom-3 left-3 rounded-full bg-clay px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-cream">
                            {post.unavailable.length} tagged {post.unavailable.length === 1 ? "piece" : "pieces"} {post.unavailable.every((piece) => piece.status === "soldout") ? "sold out" : "paused"}
                          </span>
                        )}
                      </Cover>
                      <div className="p-4">
                        <p className="line-clamp-2 font-semibold text-forest-deep">{post.change ? post.title : post.caption.split(". ")[0].replace(/\.$/, "")}</p>
                        <p className="mt-1 text-xs text-forest/60">
                          Posted {post.posted} · {post.pieces.length} {post.pieces.length === 1 ? "piece" : "pieces"} tagged
                        </p>
                        <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-forest-deep">
                          <span>👁 {compact(post.views)}</span>
                          <span>♥ {compact(post.likes)}</span>
                          <span>🔖 {compact(post.saves)}</span>
                          <span>{post.orders} orders</span>
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <ul className="mt-5 space-y-3">
                {listed.map((post) => (
                  <Row key={post.id} post={post} onToast={(text, undo) => setToast({ text, undo })} />
                ))}
              </ul>
            )}
            {!loading && tab === "sentback" && listed.some((post) => post.status === "sentback") && (
              <p className="mt-3 rounded-2xl border border-clay/30 bg-clay-wash/50 px-5 py-3 text-sm text-forest/80">
                The video itself is fine — only the caption needs changing. It goes to the front of the queue when you resend.
              </p>
            )}
          </>
        )}
      </div>
      <Toast
        message={toast?.text ?? null}
        onDone={() => setToast(null)}
        action={toast?.undo ? { label: "Undo", onClick: () => { toast.undo?.(); setToast(null); } } : undefined}
      />
    </StudioShell>
  );
}

function Row({ post, onToast }: { post: Post; onToast: (text: string, undo?: () => void) => void }) {
  const { editPost, removePost, restorePost } = usePosts();
  const base = `/studio/posts/${post.id}`;
  const primary = "rounded-full bg-clay px-5 py-2 text-center text-sm font-semibold text-cream hover:bg-clay-deep";
  const ghost = "rounded-full border border-forest/20 bg-white px-5 py-2 text-center text-sm font-semibold text-forest-deep hover:border-forest/50";
  const quiet = "text-left text-sm text-forest/60 hover:text-forest";
  let eyebrow = "";
  let tone = "text-forest-deep";
  let line: ReactNode = "";
  let actions: ReactNode = null;

  if (post.status === "removed") {
    eyebrow = `Removed by FITS · ${post.removed?.at}`;
    tone = "text-clay";
    line = post.removed?.appealed ? "Appeal sent — answered within 2 working days." : post.removed?.why;
    actions = (
      <Link href={base} className={primary}>
        See why
      </Link>
    );
  } else if (post.status === "sentback") {
    eyebrow = "Sent back · 1 thing to fix";
    tone = "text-clay";
    line = (
      <>
        &ldquo;{post.sentBack?.note}&rdquo; — FITS review team, {post.sentBack?.at}
      </>
    );
    actions = (
      <>
        <Link href={`${base}/edit`} className={primary}>
          Edit the caption
        </Link>
        <Link href="/studio/help" className={ghost}>
          Ask a question
        </Link>
      </>
    );
  } else if (post.status === "review") {
    eyebrow = `In review · sent ${post.review?.sent ?? "just now"}`;
    line = post.review?.line ?? "We check it's your own work, the video is clear, and tagged pieces match. Usually live within 6 hours.";
    actions = (
      <>
        <Link href={`${base}/preview`} className={ghost}>
          Preview it
        </Link>
        <button type="button" onClick={() => { editPost(post.id, { status: "draft", review: undefined, draft: { line: "Withdrawn from review", step: "when" } }); onToast("Moved to drafts"); }} className={quiet}>
          Withdraw to drafts
        </button>
      </>
    );
  } else if (post.status === "scheduled") {
    eyebrow = `Scheduled · ${post.schedule?.label}`;
    line = "Approved and waiting. Goes to the feed when buyers in the UK and Nigeria are most active.";
    actions = (
      <>
        <Link href={`${base}/when`} className={ghost}>
          Change time
        </Link>
        <button
          type="button"
          onClick={() => {
            editPost(post.id, { status: "live", schedule: undefined, posted: "today", approvedAt: Date.now() });
            onToast("Posted — it's in the feed now");
          }}
          className={quiet}
        >
          Post now instead
        </button>
      </>
    );
  } else {
    eyebrow = `Draft${post.caption ? "" : " · no caption yet"}`;
    tone = "text-forest/55";
    line = post.draft?.line ?? "Not sent yet";
    actions = (
      <>
        <Link href={`${base}/${post.upload?.failed || post.upload?.wifi || !post.images.length ? "media" : post.draft?.step ?? "caption"}`} className={primary}>
          Carry on
        </Link>
        <button type="button" onClick={() => { removePost(post.id); onToast("Draft deleted", () => restorePost(post.id)); }} className={quiet}>
          Delete draft
        </button>
      </>
    );
  }

  return (
    <li className={`flex flex-col gap-4 rounded-2xl bg-white p-4 sm:flex-row sm:items-center sm:p-5 ${post.status === "sentback" || post.status === "removed" ? "border border-clay/50" : "border border-forest/10"}`}>
      <Cover post={post} className="h-24 w-20 shrink-0 rounded-xl" />
      <div className="min-w-0 flex-1">
        <p className={`font-mono text-[11px] font-bold uppercase tracking-[0.12em] ${tone}`}>{eyebrow}</p>
        <p className="text-lg font-semibold text-forest-deep">{post.title}</p>
        <p className="text-sm text-forest/65">{line}</p>
      </div>
      <div className="flex w-full shrink-0 flex-col gap-2 sm:w-44">{actions}</div>
    </li>
  );
}
