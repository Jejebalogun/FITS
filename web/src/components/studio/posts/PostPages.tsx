"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { Toast, copyText } from "@/components/orders/ui";
import StudioShell, { flash } from "@/components/studio/StudioShell";
import { Crumbs, Radio, btn, label } from "@/components/studio/orders/parts";
import { mediaLabel } from "@/components/studio/posts/PostsList";
import { Media, Pieces, usePost } from "@/components/studio/posts/PostWizard";
import { compact, type Post } from "@/components/studio/posts/usePosts";
import { naira } from "@/components/studio/products/useProducts";
import { FOLLOWERS, captionProblem } from "@/data/studio-posts";

/** How long the "your post is live" view shows after approval. */
const FRESH_FOR = 30 * 60 * 1000;

function Frame({ id, children }: { id: string; children: (post: Post, data: ReturnType<typeof usePost>) => ReactNode }) {
  const data = usePost(id);
  if (!data.ready) return <StudioShell>{null}</StudioShell>;
  if (!data.post)
    return (
      <StudioShell>
        <div className="mx-auto max-w-2xl rounded-2xl border border-forest/10 bg-white p-8">
          <h1 className="font-display text-2xl text-forest-deep">That post isn&rsquo;t in your studio</h1>
          <p className="mt-2 text-forest/70">It may have been deleted.</p>
          <Link href="/studio/posts" className={`${btn.ghost} mt-5`}>
            Back to posts
          </Link>
        </div>
      </StudioShell>
    );
  return <StudioShell>{children(data.post, data)}</StudioShell>;
}

const crumbs = (post: Post, step?: string) => (
  <Crumbs items={[{ label: "Posts", href: "/studio/posts" }, { label: post.title, href: step ? `/studio/posts/${post.id}` : undefined }, ...(step ? [{ label: step }] : [])]} />
);

function Stat({ name, value, note }: { name: string; value: string; note?: string }) {
  return (
    <div className="rounded-2xl border border-forest/10 bg-white p-4">
      <p className={label}>{name}</p>
      <p className="mt-1 font-display text-2xl text-forest-deep">{value}</p>
      {note && <p className="text-xs text-forest/60">{note}</p>}
    </div>
  );
}

const linkOf = (post: Post) => `fits.ng/p/fatima-${post.id.replace(/^post-/, "").slice(0, 20)}`;

function Share({ post, onToast }: { post: Post; onToast: (text: string) => void }) {
  const url = `https://${linkOf(post)}`;
  return (
    <section className="rounded-2xl border border-forest/10 bg-white p-5">
      <p className={label}>Share it</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <span className="flex min-w-0 flex-1 items-center truncate rounded-xl bg-sand/70 px-4 py-2.5 font-mono text-sm text-forest">{linkOf(post)}</span>
        <button
          type="button"
          onClick={async () => onToast((await copyText(url)) ? "Link copied" : `Couldn't copy it — the link is ${linkOf(post)}`)}
          className="rounded-full bg-forest-deep px-4 py-2 text-sm font-semibold text-cream"
        >
          Copy link
        </button>
        <a href={`https://wa.me/?text=${encodeURIComponent(`${post.title} — ${url}`)}`} target="_blank" rel="noreferrer" className="rounded-full border border-forest/20 px-4 py-2 text-sm font-semibold text-forest-deep">
          WhatsApp
        </a>
        <a href="https://www.instagram.com/" target="_blank" rel="noreferrer" className="rounded-full border border-forest/20 px-4 py-2 text-sm font-semibold text-forest-deep">
          Instagram
        </a>
      </div>
    </section>
  );
}

/** /studio/posts/[id] */
export function PostDetail({ id }: { id: string }) {
  const [toast, setToast] = useState<string | null>(null);
  const announced = useRef(false);
  const data = usePost(id);
  const post = data.post;
  const fresh = Boolean(post?.status === "live" && post.approvedAt && Date.now() - post.approvedAt < FRESH_FOR);

  // The moment a post is approved, once per visit.
  useEffect(() => {
    if (!fresh || !post || announced.current) return;
    announced.current = true;
    try {
      const key = `fits.studio.announced.${post.id}`;
      if (!window.sessionStorage.getItem(key)) {
        window.sessionStorage.setItem(key, "1");
        setToast("Post approved and live");
      }
    } catch {
      setToast("Post approved and live");
    }
  }, [fresh, post]);

  return (
    <Frame id={id}>
      {(post, data) => {
        const base = `/studio/posts/${post.id}`;
        if (post.status === "removed") return <TakenDown post={post} onAppeal={() => data.editPost(post.id, { removed: { ...post.removed!, appealed: true } })} />;
        if (post.status !== "live")
          return (
            <div className="mx-auto max-w-3xl">
              {crumbs(post)}
              <h1 className="mt-2 font-display text-3xl text-forest-deep">{post.title}</h1>
              <p className="mt-2 text-forest/70">
                {post.status === "review"
                  ? "In review — usually live within 6 hours."
                  : post.status === "scheduled"
                    ? `Approved and scheduled for ${post.schedule?.label}.`
                    : post.status === "sentback"
                      ? `Sent back: “${post.sentBack?.note}”`
                      : "A draft — only you can see it."}
              </p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href={`${base}/preview`} className={btn.ghost}>
                  Preview it
                </Link>
                <Link href={post.status === "draft" ? `${base}/caption` : post.status === "scheduled" ? `${base}/when` : `${base}/edit`} className={btn.primary}>
                  {post.status === "draft" ? "Carry on" : post.status === "scheduled" ? "Change time" : "Edit"}
                </Link>
              </div>
            </div>
          );

        if (fresh) {
          const elapsed = (Date.now() - (post.approvedAt ?? Date.now())) / 1000;
          const views = Math.min(1206, Math.round(elapsed * 9 + 12));
          return (
            <div className="mx-auto grid max-w-[80rem] grid-cols-1 gap-6 xl:grid-cols-[1fr_19rem]">
              <div className="min-w-0">
                {crumbs(post)}
                <p className="mt-4 rounded-2xl border border-moss/40 bg-sage/60 px-5 py-3 text-sm text-forest/80">
                  <strong className="font-semibold text-forest-deep">Your post is live.</strong> It&rsquo;s in the feed
                  {post.pinned ? ", pinned to your shop," : ""}
                  {post.share?.followers === false ? "." : ` and your ${FOLLOWERS.toLocaleString("en-NG")} followers have been told.`}
                </p>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Stat name="Views so far" value={compact(views)} note="since it went live" />
                  <Stat name="Likes" value={compact(Math.round(views * 0.15))} />
                  <Stat name="Taps to a piece" value={compact(Math.round(views * 0.08))} />
                </div>
                <div className="mt-4">
                  <Share post={post} onToast={setToast} />
                </div>
                <Link href={base} onClick={(event) => { event.preventDefault(); data.editPost(post.id, { approvedAt: Date.now() - FRESH_FOR - 1 }); }} className="mt-4 inline-block text-sm font-semibold text-forest-deep hover:text-clay">
                  See the full numbers
                </Link>
              </div>
              <Media post={post} className="h-[30rem] rounded-2xl" />
              <Toast message={toast} onDone={() => setToast(null)} />
            </div>
          );
        }

        const days = post.viewsByDay ?? Array.from({ length: 14 }, (_, day) => Math.round(post.views / 14) * (day === 0 ? 0.3 : 1));
        const top = Math.max(...days, 1);
        const points = days.map((value, index) => `${(index / (days.length - 1)) * 600},${108 - (value / top) * 100}`).join(" ");
        return (
          <div className="mx-auto grid max-w-[80rem] grid-cols-1 gap-6 xl:grid-cols-[1fr_19rem]">
            <div className="min-w-0">
              {crumbs(post)}
              <div className="mt-4 flex items-center gap-5">
                <span className="relative block h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-forest">
                  {post.images[0] && <Image src={post.images[0]} alt="" fill sizes="80px" className="object-cover" />}
                </span>
                <div className="min-w-0">
                  <p className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest-deep">
                    Live{post.pinned ? " · pinned" : ""}
                    {post.hidden ? ` · ${post.hidden === "feed" ? "out of the feed" : "hidden"}` : ""} · posted {post.posted}
                  </p>
                  <h1 className="mt-1 font-display text-2xl text-forest-deep sm:text-3xl">{post.title}</h1>
                  <p className="text-sm text-forest/65">
                    {mediaLabel(post)} · {post.pieces.length} {post.pieces.length === 1 ? "piece" : "pieces"} tagged
                  </p>
                </div>
              </div>
              {post.change && (
                <p className="mt-4 rounded-2xl border border-forest/10 bg-white px-5 py-3 text-sm text-forest/80">
                  <strong className="font-semibold text-forest-deep">Caption change in review.</strong> Buyers see the current caption until it&rsquo;s approved.
                </p>
              )}
              {post.unavailable.length > 0 && (
                <p className="mt-4 rounded-2xl border border-clay/40 bg-clay-wash/60 px-5 py-3 text-sm text-forest/80">
                  Buyers see &ldquo;Not available right now&rdquo; on {post.unavailable.map((piece) => piece.name).join(" and ")}.{" "}
                  <Link href={`${base}/edit`} className="font-semibold text-clay">
                    Swap the tagged piece
                  </Link>
                </p>
              )}
              <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
                <Stat name="Views" value={compact(post.views)} note={post.watchedToEnd ? `${post.watchedToEnd}% watched to the end` : "all time"} />
                <Stat name="Likes · saves" value={`${compact(post.likes)} · ${compact(post.saves)}`} />
                <Stat name="New followers" value={String(post.newFollowers ?? 0)} note="from this post" />
                <Stat name="Orders" value={String(post.orders)} note={post.earned ? `${naira(post.earned)} to you` : "none yet"} />
              </div>
              <section className="mt-4 rounded-2xl border border-forest/10 bg-white p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-lg font-semibold text-forest-deep">Views by day</h2>
                  <p className="text-xs text-forest/60">Most views in the first 3 days, like most posts</p>
                </div>
                <svg viewBox="0 0 600 112" preserveAspectRatio="none" role="img" aria-label={`Views peaked at ${top} a day and settled after the first few days.`} className="mt-3 h-36 w-full">
                  <polyline points={points} fill="none" stroke="#1E3E33" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                </svg>
              </section>
              {post.tapped && post.tapped.length > 0 && (
                <section className="mt-4 rounded-2xl border border-forest/10 bg-white p-5">
                  <p className={label}>Pieces people tapped</p>
                  <ul className="mt-2 space-y-2">
                    {post.tapped.map((item) => {
                      const piece = data.find(item.piece);
                      return (
                        <li key={item.piece} className="flex items-center gap-3">
                          <span className="relative block h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-sand">
                            {piece?.photos[0] && <Image src={piece.photos[0]} alt="" fill sizes="40px" className="object-cover" />}
                          </span>
                          <span className="flex-1 font-medium text-forest-deep">{piece?.name ?? "A deleted piece"}</span>
                          <span className="text-sm text-forest/65">
                            {item.taps} taps · {item.orders} {item.orders === 1 ? "order" : "orders"}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}
            </div>
            <div className="grid content-start gap-3">
              <Link href={`${base}/edit`} className={btn.dark}>
                Edit caption and pieces
              </Link>
              <button
                type="button"
                onClick={() => {
                  data.pin(post.id, !post.pinned);
                  setToast(post.pinned ? "Unpinned from your shop" : "Pinned to the top of your shop");
                }}
                className={btn.ghost}
              >
                {post.pinned ? "Unpin from shop" : "Pin to my shop"}
              </button>
              <button type="button" onClick={async () => setToast((await copyText(`https://${linkOf(post)}`)) ? "Link copied" : `The link is ${linkOf(post)}`)} className={btn.ghost}>
                Share link
              </button>
              {post.hidden ? (
                <button
                  type="button"
                  onClick={() => {
                    data.editPost(post.id, { hidden: undefined });
                    setToast("Back in the feed and on your shop");
                  }}
                  className={btn.ghost}
                >
                  Show it again
                </button>
              ) : (
                <Link href={`${base}/hide`} className={btn.ghost}>
                  Hide from feed
                </Link>
              )}
              {post.where && (
                <section className="mt-1 rounded-2xl border border-forest/10 bg-white p-4">
                  <p className={label}>Where viewers are</p>
                  <dl className="mt-2 space-y-1 text-sm">
                    {post.where.map(([place, share]) => (
                      <div key={place} className="flex justify-between">
                        <dt className="text-forest/75">{place}</dt>
                        <dd className="text-forest-deep">{share}%</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}
              <Link href={`${base}/delete`} className="text-sm text-forest/60 hover:text-clay">
                Delete this post
              </Link>
            </div>
            <Toast message={toast} onDone={() => setToast(null)} />
          </div>
        );
      }}
    </Frame>
  );
}

function TakenDown({ post, onAppeal }: { post: Post; onAppeal: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="mx-auto grid max-w-[80rem] grid-cols-1 gap-6 xl:grid-cols-[1fr_19rem]">
      <div className="min-w-0">
        {crumbs(post)}
        <p className="mt-3 font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-clay">Removed by FITS · {post.removed?.at}</p>
        <h1 className="mt-1 font-display text-3xl text-forest-deep">This post was taken down</h1>
        <p className="mt-2 text-forest/75">{post.removed?.why}</p>
        <section className="mt-4 space-y-2 rounded-2xl border border-forest/10 bg-white p-5 text-sm text-forest/80">
          <p>
            <strong className="font-semibold text-forest-deep">Rule:</strong> posts must show your own work, made by you or your workshop
          </p>
          <p>
            <strong className="font-semibold text-forest-deep">Your shop:</strong> {post.removed?.notice}
          </p>
          <p>
            <strong className="font-semibold text-forest-deep">If it&rsquo;s yours:</strong> appeal with a photo or video of you making it
          </p>
        </section>
        {post.removed?.appealed ? (
          <p role="status" className="mt-5 rounded-2xl border border-moss/40 bg-sage/60 px-5 py-3 text-sm text-forest/80">
            <strong className="font-semibold text-forest-deep">Appeal sent.</strong> We&rsquo;ll answer within 2 working days and text you either way.
          </p>
        ) : (
          <>
            <div className="mt-5 flex flex-wrap gap-3">
              <button type="button" onClick={() => input.current?.click()} className={btn.primary}>
                Appeal with proof
              </button>
              <Link href="/studio/help" className={btn.ghost}>
                Read the posting rules
              </Link>
            </div>
            <p className="mt-3 text-xs text-forest/55">Appeals are answered within 2 working days.</p>
            <input
              ref={input}
              type="file"
              accept="image/*,video/*"
              className="sr-only"
              aria-label="Choose a photo or video of you making it"
              onChange={(event) => {
                if (event.target.files?.length) onAppeal();
              }}
            />
          </>
        )}
      </div>
      <Media post={post} className="h-[30rem] rounded-2xl opacity-80" />
    </div>
  );
}

/** /studio/posts/[id]/edit */
export function EditPost({ id }: { id: string }) {
  const router = useRouter();
  const [caption, setCaption] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const { post: found } = usePost(id);
  // Drafts are finished in the new-post steps, not here.
  useEffect(() => {
    if (found?.status === "draft") router.replace(`/studio/posts/${found.id}/caption`);
  }, [found, router]);
  return (
    <Frame id={id}>
      {(post, data) => {
        if (post.status === "draft") return null;
        const current = post.change?.caption ?? post.caption;
        const text = caption ?? current;
        const changed = text.trim() !== current.trim();
        const problem = captionProblem(text);
        const resend = post.status === "sentback";
        return (
          <div className="mx-auto grid max-w-[80rem] grid-cols-1 gap-6 pb-24 xl:grid-cols-[1fr_20rem]">
            <div className="min-w-0">
              {crumbs(post, "Edit")}
              <h1 className="mt-2 font-display text-3xl text-forest-deep">Edit post</h1>
              {resend && post.sentBack && (
                <p className="mt-4 rounded-2xl border border-clay/40 bg-clay-wash/60 px-5 py-3 text-sm text-forest/80">
                  <strong className="font-semibold text-clay-deep">FITS review team:</strong> &ldquo;{post.sentBack.note}&rdquo;
                </p>
              )}
              <label className="mt-5 block">
                <span className={label}>Caption</span>
                <textarea
                  value={text}
                  maxLength={220}
                  rows={3}
                  onChange={(event) => setCaption(event.target.value)}
                  aria-invalid={Boolean(problem) || undefined}
                  className={`mt-1.5 w-full resize-y rounded-xl border-2 bg-white px-4 py-3 text-forest-deep outline-none ${problem ? "border-clay" : "border-forest/10 focus:border-forest-deep"}`}
                />
              </label>
              {problem && (
                <p role="alert" className="mt-1 text-sm text-clay-deep">
                  {problem}
                </p>
              )}
              <Pieces post={post} back="edit" onRemove={(piece) => { data.editPost(post.id, { pieces: post.pieces.filter((item) => item !== piece) }); setToast("Untagged — buyers see the change now"); }} />
            </div>
            <aside className="h-fit rounded-2xl border border-forest/10 bg-white p-5 text-sm">
              <p className={label}>What goes back to review</p>
              <p className="mt-2 text-forest/80">
                <strong className="font-semibold text-clay">Reviewed first:</strong> the video or photos, and the caption
              </p>
              <p className="mt-2 text-forest/80">
                <strong className="font-semibold text-forest-deep">Instant:</strong> tagged pieces, craft tags, pinning
              </p>
              <p className="mt-3 text-xs text-forest/55">While a change is reviewed, the post stays up as it was.</p>
            </aside>
            <div className="fixed inset-x-0 bottom-0 z-20 border-t border-forest/10 bg-white lg:left-64">
              <div className="mx-auto flex max-w-[80rem] flex-wrap items-center gap-3 px-5 py-3 sm:px-8">
                <p className={`mr-auto text-sm ${changed ? "text-clay" : "text-forest/60"}`}>
                  {resend
                    ? "Fix the caption, then resend — it goes to the front of the queue"
                    : changed
                      ? "● The caption change will be reviewed — the current caption stays up meanwhile"
                      : "All changes saved"}
                </p>
                {changed && (
                  <button type="button" onClick={() => setCaption(null)} className="rounded-full border border-forest/20 px-4 py-2 text-sm font-semibold text-forest-deep hover:border-forest/50">
                    Discard
                  </button>
                )}
                <button
                  type="button"
                  disabled={Boolean(problem) || !text.trim() || (!changed && !resend)}
                  onClick={() => {
                    if (resend) {
                      data.editPost(post.id, { caption: text.trim(), status: "review", sentBack: undefined, review: { line: "Fixed and resent — at the front of the queue.", submittedAt: Date.now(), sent: "just now" } });
                      router.push(`/studio/posts?tab=review&said=${encodeURIComponent("Resent for review")}`);
                      return;
                    }
                    data.editPost(post.id, { change: { caption: text.trim(), at: Date.now() } });
                    setCaption(null);
                    flash("Caption sent for review — the current one stays up meanwhile");
                    router.push(`/studio/posts/${post.id}`);
                  }}
                  className="rounded-full bg-clay px-4 py-2 text-sm font-semibold text-cream hover:bg-clay-deep disabled:bg-clay-soft/50"
                >
                  {resend ? "Resend for review" : "Save changes"}
                </button>
              </div>
            </div>
            <Toast message={toast} onDone={() => setToast(null)} />
          </div>
        );
      }}
    </Frame>
  );
}

/** /studio/posts/[id]/hide */
export function HidePost({ id }: { id: string }) {
  const router = useRouter();
  const [where, setWhere] = useState<"feed" | "everywhere">("feed");
  return (
    <Frame id={id}>
      {(post, data) => {
        const soldOut = post.tagged.filter((piece) => piece.status === "soldout");
        return (
          <div className="mx-auto grid max-w-[80rem] grid-cols-1 gap-6 xl:grid-cols-[1fr_19rem]">
            <div className="min-w-0">
              {crumbs(post, "Hide")}
              <h1 className="mt-2 font-display text-3xl text-forest-deep">Hide this post?</h1>
              <p className="mt-1 text-forest/70">Hiding keeps its likes and numbers. You can show it again any time.</p>
              <div role="radiogroup" className="mt-5 grid gap-2.5">
                <Radio name="where" checked={where === "feed"} onChange={() => setWhere("feed")} title="Take it out of the feed" sub="It stays on your shop page" />
                <Radio name="where" checked={where === "everywhere"} onChange={() => setWhere("everywhere")} title="Hide it everywhere" sub="Only you can see it, here in Posts" />
              </div>
              {soldOut.length > 0 && post.kind === "restock" && (
                <p className="mt-4 rounded-2xl border border-clay/40 bg-clay-wash/60 px-5 py-3 text-sm text-forest/80">
                  {soldOut[0].name} sold out again — hiding a &ldquo;back in stock&rdquo; post stops buyers tapping through to a sold-out piece.
                </p>
              )}
              <div className="mt-5 flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    data.editPost(post.id, { hidden: where, pinned: where === "everywhere" ? false : post.pinned });
                    flash(where === "feed" ? "Taken out of the feed — it's still on your shop" : "Hidden everywhere — only you can see it");
                    router.push(`/studio/posts/${post.id}`);
                  }}
                  className={btn.dark}
                >
                  Hide it
                </button>
                <button type="button" onClick={() => router.back()} className={btn.ghost}>
                  Cancel
                </button>
              </div>
            </div>
            <Media post={post} className="h-[30rem] rounded-2xl" />
          </div>
        );
      }}
    </Frame>
  );
}

/** /studio/posts/[id]/delete */
export function DeletePost({ id }: { id: string }) {
  const router = useRouter();
  return (
    <Frame id={id}>
      {(post, data) => (
        <div className="mx-auto max-w-3xl">
          {crumbs(post, "Delete")}
          <div className="mt-4 flex items-center gap-5">
            <span className="relative block h-24 w-20 shrink-0 overflow-hidden rounded-xl bg-forest">
              {post.images[0] && <Image src={post.images[0]} alt="" fill sizes="80px" className="object-cover" />}
            </span>
            <div>
              <h1 className="font-display text-3xl text-forest-deep">Delete this post?</h1>
              <p className="text-sm text-forest/70">
                {post.media === "video" ? "Video" : "Photos"} · posted {post.posted ?? "—"} · {compact(post.views)} views · {post.saves} saves
              </p>
            </div>
          </div>
          <ul className="mt-5 list-inside list-disc space-y-1.5 rounded-2xl border border-forest/10 bg-white px-5 py-4 text-sm text-forest/80">
            <li>It leaves the feed and your shop straight away</li>
            {post.saves > 0 && <li>Buyers who saved it won&rsquo;t see it any more</li>}
            {post.orders > 0 && <li>Orders that came from it aren&rsquo;t affected</li>}
            <li>
              You can restore it from Deleted for <strong className="font-semibold text-forest-deep">30 days</strong>
            </li>
          </ul>
          {post.status === "live" && (
            <p className="mt-4 rounded-2xl border border-clay/40 bg-clay-wash/50 px-5 py-3 text-sm text-forest/80">
              Just don&rsquo;t want it in the feed? Hiding keeps it on your shop with its numbers.
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                data.removePost(post.id);
                router.push(`/studio/posts?said=${encodeURIComponent("Post deleted — kept in Deleted for 30 days")}&undo=${post.id}`);
              }}
              className="rounded-full border border-clay/40 bg-clay-wash px-5 py-3 font-semibold text-clay-deep hover:bg-clay-wash/70"
            >
              Delete
            </button>
            {post.status === "live" && (
              <Link href={`/studio/posts/${post.id}/hide`} className={btn.ghost}>
                Hide instead
              </Link>
            )}
            <button type="button" onClick={() => router.back()} className={btn.ghost}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </Frame>
  );
}
