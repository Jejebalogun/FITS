"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { Switch } from "@/components/orders/ui";
import StudioShell from "@/components/studio/StudioShell";
import { Crumbs, Radio, btn, label } from "@/components/studio/orders/parts";
import { Cover, mediaLabel } from "@/components/studio/posts/PostsList";
import { usePosts, type Post } from "@/components/studio/posts/usePosts";
import { shrink } from "@/components/studio/products/ProductEdit";
import { naira } from "@/components/studio/products/useProducts";
import { formatMoney, markets, type MarketCode } from "@/data/markets";
import { CRAFT_TAGS, FOLLOWERS, MAX_SECONDS, POST_KINDS, captionProblem, titleFrom, type PostKind } from "@/data/studio-posts";
import { NAIRA_PER_GBP } from "@/data/studio-products";
import { useOnline } from "@/lib/use-online";

/** Videos chosen this visit, so previews can play them. Uploads aren't stored yet. */
const videos = new Map<string, string>();
const FRAMES = ["/studio/beads.jpg", "/studio/waist-beads.jpg", "/studio/beads.jpg", "/studio/hands.jpg", "/studio/waist-beads.jpg"];
const time = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds) % 60).padStart(2, "0")}`;

export function usePost(id: string) {
  const router = useRouter();
  const data = usePosts();
  useEffect(() => {
    if (data.ready && !data.user) router.replace(`/studio/login?next=/studio/posts`);
  }, [data.ready, data.user, router]);
  return { ...data, post: data.findPost(id) };
}

/** Plays the video chosen this visit, or shows the cover. */
export function Media({ post, className = "" }: { post: Post; className?: string }) {
  const src = videos.get(post.id);
  return src ? (
    <video src={src} controls muted={post.sound === false} playsInline poster={post.images[0]} className={`w-full bg-black object-cover ${className}`} />
  ) : (
    <Cover post={post} className={className} />
  );
}

/** Keeps an upload going on every step, as the designs promise. */
function useUpload(post: Post | undefined, edit: ReturnType<typeof usePosts>["editPost"], online: boolean) {
  const upload = post?.upload;
  useEffect(() => {
    if (!post || !upload || upload.progress >= 100 || upload.failed || upload.wifi || !online) return;
    const timer = window.setTimeout(() => {
      const dropAt = upload.dropAt;
      const next = Math.min(100, upload.progress + 4);
      if (dropAt && next >= dropAt) edit(post.id, { upload: { ...upload, progress: dropAt, failed: true } });
      else edit(post.id, { upload: { ...upload, progress: next } });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [post, upload, edit, online]);
}

function uploadNote(post: Post, online: boolean) {
  const upload = post.upload;
  if (post.media !== "video" || !upload) return "";
  if (upload.progress >= 100) return "Upload complete ✓";
  if (!online) return `Upload paused at ${upload.progress}% — waiting for connection`;
  if (upload.failed) return `Upload stopped at ${upload.progress}%`;
  return `Upload ${upload.progress}% · you can carry on`;
}

function Wizard({
  id,
  step,
  children,
  footer,
  aside = true,
}: {
  id: string;
  step: string;
  children: (post: Post, data: ReturnType<typeof usePost>) => ReactNode;
  footer?: (post: Post, data: ReturnType<typeof usePost>) => ReactNode;
  aside?: boolean;
}) {
  const data = usePost(id);
  const online = useOnline();
  const router = useRouter();
  useUpload(data.post, data.editPost, online);

  // Saved offline with "Send for review": it goes once the connection is back.
  const post = data.post;
  useEffect(() => {
    if (!online || !post?.queued) return;
    data.editPost(post.id, { queued: false, status: "review", draft: undefined, review: { line: "Sent when you came back online. Usually live within 6 hours.", submittedAt: Date.now(), sent: "just now" } });
    router.push(`/studio/posts/${post.id}/sent`);
  }, [online, post, data, router]);

  if (!data.ready) return <StudioShell>{null}</StudioShell>;
  if (!post)
    return (
      <StudioShell>
        <div className="mx-auto max-w-2xl">
          <p className="text-forest/75">That post isn&rsquo;t in your studio.</p>
          <Link href="/studio/posts" className={`${btn.ghost} mt-4`}>
            Back to posts
          </Link>
        </div>
      </StudioShell>
    );
  const isNew = post.status === "draft" || post.status === "review" || post.status === "scheduled";
  return (
    <StudioShell>
      <div className={`mx-auto max-w-[80rem] ${footer ? "pb-24" : ""}`}>
        <Crumbs items={[{ label: "Posts", href: "/studio/posts" }, { label: isNew ? "New post" : post.title, href: isNew ? undefined : `/studio/posts/${post.id}` }, { label: step }]} />
        <div className={`mt-2 grid grid-cols-1 gap-6 ${aside ? "xl:grid-cols-[1fr_19rem]" : ""}`}>
          <div className="min-w-0">{children(post, data)}</div>
          {aside && (post.images.length > 0 || videos.has(post.id)) && <Media post={post} className="hidden h-[30rem] rounded-2xl xl:block" />}
        </div>
      </div>
      {footer && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-forest/10 bg-white lg:left-64">
          <div className="mx-auto flex max-w-[80rem] flex-wrap items-center gap-3 px-5 py-3 sm:px-8">{footer(post, data)}</div>
        </div>
      )}
    </StudioShell>
  );
}

/** /studio/posts/new */
export function NewPost() {
  const router = useRouter();
  const data = usePosts();
  const [kind, setKind] = useState<PostKind>("making");
  useEffect(() => {
    if (data.ready && !data.user) router.replace("/studio/login?next=/studio/posts/new");
  }, [data.ready, data.user, router]);
  return (
    <StudioShell>
      <div className="mx-auto max-w-[80rem]">
        <Crumbs items={[{ label: "Posts", href: "/studio/posts" }, { label: "New post" }]} />
        <h1 className="mt-2 font-display text-3xl text-forest-deep">What do you want to show?</h1>
        <p className="mt-1 text-forest/70">Pick one to get started — you can change anything after.</p>
        <div role="radiogroup" aria-label="Kind of post" className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {POST_KINDS.map((option) => (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={kind === option.id}
              onClick={() => setKind(option.id)}
              className={`overflow-hidden rounded-2xl bg-white text-left ${kind === option.id ? "border-2 border-clay" : "border border-forest/10 hover:border-forest/30"}`}
            >
              <span className="relative block h-36">
                <Image src={option.image} alt="" fill sizes="300px" className="object-cover" />
              </span>
              <span className="block p-4">
                <span className="block font-semibold text-forest-deep">{option.title}</span>
                <span className="block text-sm text-forest/65">{option.sub}</span>
              </span>
            </button>
          ))}
        </div>
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={() => {
              const chosen = POST_KINDS.find((option) => option.id === kind)!;
              const id = `post-${Date.now().toString(36)}`;
              data.createPost({
                id,
                kind,
                media: chosen.media,
                images: [],
                title: chosen.media === "video" ? "Untitled video" : "Untitled post",
                caption: "",
                pieces: [],
                tags: [],
                status: "draft",
                views: 0,
                likes: 0,
                saves: 0,
                orders: 0,
                sound: true,
                draft: { line: "Just started", step: "media" },
              });
              router.push(`/studio/posts/${id}/media`);
            }}
            className={btn.primary}
          >
            Continue
          </button>
          <Link href="/studio/posts" className={btn.ghost}>
            Cancel
          </Link>
        </div>
      </div>
    </StudioShell>
  );
}

/** /studio/posts/[id]/media */
export function MediaStep({ id }: { id: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const online = useOnline();
  const input = useRef<HTMLInputElement>(null);

  return (
    <Wizard
      id={id}
      step="Media"
      footer={(post) => (
        <>
          <p className="mr-auto text-sm text-forest/70" aria-live="polite">
            {post.media === "video" ? uploadNote(post, online) || "Choose a video to start" : `${post.images.length} ${post.images.length === 1 ? "photo" : "photos"}`}
          </p>
          <Link href="/studio/posts?tab=draft" className="rounded-full border border-forest/20 px-4 py-2 text-sm font-semibold text-forest-deep hover:border-forest/50">
            Back
          </Link>
          <button
            type="button"
            disabled={post.media === "video" ? !post.upload || post.upload.failed : post.images.length === 0}
            onClick={() => router.push(`/studio/posts/${post.id}/caption`)}
            className="rounded-full bg-clay px-4 py-2 text-sm font-semibold text-cream hover:bg-clay-deep disabled:bg-clay-soft/50"
          >
            Next — caption and pieces
          </button>
        </>
      )}
    >
      {(post, data) => {
        const upload = post.upload;
        function choose(files: FileList | null) {
          const file = files?.[0];
          if (!file) return;
          const url = URL.createObjectURL(file);
          videos.set(post.id, url);
          const probe = document.createElement("video");
          probe.preload = "metadata";
          probe.onloadedmetadata = () => {
            const seconds = Math.round(probe.duration) || 40;
            data.editPost(post.id, { seconds: Math.min(seconds, MAX_SECONDS), trim: [0, Math.min(seconds, MAX_SECONDS)] });
          };
          probe.src = url;
          data.editPost(post.id, {
            images: post.images.length ? post.images : [FRAMES[0]],
            upload: { file: file.name, size: `${Math.max(1, Math.round(file.size / 1_000_000))} MB`, progress: 0, ...(params.get("demo") === "drop" ? { dropAt: 72 } : {}) },
            draft: { line: `${file.name} · uploading`, step: "media" },
          });
        }

        if (post.media === "photos") {
          return (
            <>
              <h1 className="font-display text-3xl text-forest-deep">Your photos</h1>
              <p className="mt-1 text-forest/70">Up to 8. The first is the cover. Daylight and a plain background work best.</p>
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {post.images.map((src, index) => (
                  <div key={src + index} className="relative h-40 overflow-hidden rounded-xl bg-sand">
                    <Image src={src} alt={`Photo ${index + 1}`} fill unoptimized={src.startsWith("data:")} sizes="240px" className="object-cover" />
                    {index === 0 && <span className="absolute left-2 top-2 rounded-full bg-forest-deep px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-cream">Cover</span>}
                    <button
                      type="button"
                      aria-label={`Remove photo ${index + 1}`}
                      onClick={() => data.editPost(post.id, { images: post.images.filter((_, at) => at !== index) })}
                      className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-forest-deep/80 text-cream"
                    >
                      ×
                    </button>
                  </div>
                ))}
                {post.images.length < 8 && (
                  <button type="button" onClick={() => input.current?.click()} className="flex h-40 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-forest/20 bg-white/60 text-sm font-medium text-forest hover:border-forest/40">
                    <span aria-hidden className="text-2xl text-clay">
                      +
                    </span>
                    Add photos
                  </button>
                )}
              </div>
              <input
                ref={input}
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                aria-label="Add photos"
                onChange={async (event) => {
                  const files = Array.from(event.target.files ?? []).slice(0, 8 - post.images.length);
                  event.target.value = "";
                  const added = await Promise.all(files.map(shrink));
                  data.editPost(post.id, { images: [...post.images, ...added], draft: { line: `${post.images.length + added.length} photos · no caption yet`, step: "caption" } });
                }}
              />
            </>
          );
        }

        const picker = (
          <input
            ref={input}
            type="file"
            accept="video/*"
            className="sr-only"
            aria-label="Choose a video"
            onChange={(event) => {
              choose(event.target.files);
              event.target.value = "";
            }}
          />
        );

        if (!upload)
          return (
            <>
              <h1 className="font-display text-3xl text-forest-deep">Your video</h1>
              <p className="mt-1 text-forest/70">15 to 60 seconds. Phone video is fine — your hands at work, in daylight.</p>
              <button type="button" onClick={() => input.current?.click()} className="mt-5 flex h-56 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-forest/20 bg-white/60 text-forest hover:border-forest/40">
                <span aria-hidden className="text-3xl text-clay">
                  +
                </span>
                <span className="font-semibold">Choose a video</span>
                <span className="text-sm text-forest/60">Longer than 60 seconds? You&rsquo;ll pick which 60 to keep.</span>
              </button>
              {picker}
            </>
          );

        if (upload.failed)
          return (
            <>
              <h1 className="font-display text-3xl text-forest-deep">Your video</h1>
              <p className="mt-1 text-forest/70">Nothing you&rsquo;ve done is lost.</p>
              <p role="alert" className="mt-5 rounded-2xl border border-clay/40 bg-clay-wash/60 px-5 py-3 text-sm text-forest/80">
                <strong className="font-semibold text-clay-deep">The upload stopped at {upload.progress}% — the connection dropped.</strong> We&rsquo;ll pick up from {upload.progress}% when
                you&rsquo;re back online, not from the start.
              </p>
              <section className="mt-4 space-y-2 rounded-2xl border border-forest/10 bg-white p-5 text-sm text-forest/80">
                <h2 className="text-base font-semibold text-forest-deep">If it keeps failing</h2>
                <p>
                  <strong className="font-semibold text-forest-deep">Over 60 seconds?</strong> We&rsquo;ll trim it — you choose which 60.
                </p>
                <p>
                  <strong className="font-semibold text-forest-deep">Over 200 MB?</strong> We&rsquo;ll shrink it on your phone before sending — takes a minute.
                </p>
                <p>
                  <strong className="font-semibold text-forest-deep">On mobile data?</strong> Use &ldquo;Upload on Wi-Fi later&rdquo; and we&rsquo;ll send it later.
                </p>
              </section>
              <div className="mt-5 flex flex-wrap gap-3">
                <button type="button" onClick={() => data.editPost(post.id, { upload: { file: upload.file, size: upload.size, progress: upload.progress } })} className={btn.primary}>
                  Try again
                </button>
                <button
                  type="button"
                  onClick={() => {
                    data.editPost(post.id, { upload: { ...upload, failed: false, wifi: true }, draft: { line: `Waiting for Wi-Fi to finish the upload (${upload.progress}%)`, step: "media" } });
                    router.push(`/studio/posts?tab=draft&said=${encodeURIComponent("Saved — it finishes uploading on Wi-Fi")}`);
                  }}
                  className={btn.ghost}
                >
                  Upload on Wi-Fi later
                </button>
                <button type="button" onClick={() => input.current?.click()} className={btn.ghost}>
                  Choose another video
                </button>
              </div>
              {picker}
            </>
          );

        const seconds = post.seconds ?? 40;
        const length = Math.max(seconds, (post.trim?.[1] ?? seconds));
        const [start, end] = post.trim ?? [0, Math.min(seconds, MAX_SECONDS)];
        return (
          <>
            <h1 className="font-display text-3xl text-forest-deep">Your video</h1>
            <p className="mt-1 text-forest/70">We&rsquo;ll keep uploading while you trim and write the caption.</p>
            {upload.wifi && (
              <p className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-forest/10 bg-white px-5 py-3 text-sm text-forest/80">
                Waiting for Wi-Fi to finish the upload.
                <button type="button" onClick={() => data.editPost(post.id, { upload: { ...upload, wifi: false } })} className="font-semibold text-clay">
                  Upload now
                </button>
              </p>
            )}
            <section className="mt-5 rounded-2xl border border-forest/10 bg-white p-4">
              <div className="flex justify-between gap-4 text-sm">
                <span className="truncate text-forest-deep">
                  {upload.file} · {time(seconds)} · {upload.size}
                </span>
                <span className="font-semibold text-clay">{upload.progress}%</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-forest/10">
                <div className="h-full rounded-full bg-clay transition-[width]" style={{ width: `${upload.progress}%` }} />
              </div>
              <p className="mt-1.5 text-xs text-forest/55">
                {upload.progress >= 100 ? "Uploaded" : online ? `About ${Math.round((100 - upload.progress) * 0.55)} seconds left on this connection` : "Paused — waiting for connection"}
              </p>
            </section>

            <p className={`${label} mt-5`}>
              Trim — keep {time(start)} to {time(end)} ({end - start} seconds)
            </p>
            <div className="relative mt-2 h-14 overflow-hidden rounded-xl">
              <div className="flex h-full">
                {Array.from({ length: 10 }, (_, index) => (
                  <span key={index} className="relative block h-full flex-1">
                    <Image src={FRAMES[index % FRAMES.length]} alt="" fill sizes="80px" className="object-cover" />
                  </span>
                ))}
              </div>
              <span aria-hidden className="absolute inset-y-0 left-0 bg-cream/70" style={{ width: `${(start / length) * 100}%` }} />
              <span aria-hidden className="absolute inset-y-0 right-0 bg-cream/70" style={{ width: `${100 - (end / length) * 100}%` }} />
              <span aria-hidden className="absolute inset-y-0 rounded-lg border-[3px] border-clay" style={{ left: `${(start / length) * 100}%`, right: `${100 - (end / length) * 100}%` }} />
            </div>
            <div className="mt-2 grid grid-cols-2 gap-4">
              <label className="text-xs text-forest/60">
                Start
                <input type="range" min={0} max={Math.max(0, length - 5)} value={start} onChange={(event) => { const value = Number(event.target.value); data.editPost(post.id, { trim: [value, Math.min(Math.max(end, value + 5), value + MAX_SECONDS)] }); }} className="block w-full accent-[#C05B28]" />
              </label>
              <label className="text-xs text-forest/60">
                End
                <input type="range" min={5} max={length} value={end} onChange={(event) => { const value = Number(event.target.value); data.editPost(post.id, { trim: [Math.max(Math.min(start, value - 5), value - MAX_SECONDS), value] }); }} className="block w-full accent-[#C05B28]" />
              </label>
            </div>

            <p className={`${label} mt-5`}>Cover — what buyers see before it plays</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {FRAMES.map((src, index) => (
                <button
                  key={index}
                  type="button"
                  aria-label={`Use frame ${index + 1} as the cover`}
                  aria-pressed={(post.coverIndex ?? 0) === index}
                  onClick={() => data.editPost(post.id, { images: [src], coverIndex: index })}
                  className={`relative block h-24 w-20 overflow-hidden rounded-lg ${(post.coverIndex ?? 0) === index ? "ring-[3px] ring-clay ring-offset-2" : ""}`}
                >
                  <Image src={src} alt="" fill sizes="80px" className="object-cover" />
                </button>
              ))}
            </div>
            <div className="mt-5 flex items-center gap-3">
              <Switch checked={post.sound !== false} onChange={(on) => data.editPost(post.id, { sound: on })} hideLabel label="Keep the sound" />
              <span className="text-sm text-forest-deep">Keep the sound — buyers like hearing the beads</span>
            </div>
            {picker}
          </>
        );
      }}
    </Wizard>
  );
}

/** /studio/posts/[id]/caption */
export function CaptionStep({ id }: { id: string }) {
  const router = useRouter();
  const online = useOnline();
  return (
    <Wizard
      id={id}
      step="Caption"
      footer={(post) => {
        const problem = captionProblem(post.caption);
        return (
          <>
            <p className="mr-auto text-sm text-forest/70">{uploadNote(post, online)}</p>
            <Link href={`/studio/posts/${post.id}/media`} className="rounded-full border border-forest/20 px-4 py-2 text-sm font-semibold text-forest-deep hover:border-forest/50">
              Back
            </Link>
            <Link href={`/studio/posts/${post.id}/preview`} className="rounded-full border border-forest/20 px-4 py-2 text-sm font-semibold text-forest-deep hover:border-forest/50">
              See it in the feed
            </Link>
            <button
              type="button"
              disabled={!post.caption.trim() || Boolean(problem)}
              onClick={() => router.push(`/studio/posts/${post.id}/when`)}
              className="rounded-full bg-clay px-4 py-2 text-sm font-semibold text-cream hover:bg-clay-deep disabled:bg-clay-soft/50"
            >
              Next — when to post
            </button>
          </>
        );
      }}
    >
      {(post, data) => {
        const problem = captionProblem(post.caption);
        return (
          <>
            <h1 className="font-display text-3xl text-forest-deep">Tell buyers what they&rsquo;re watching</h1>
            <label className="mt-5 block">
              <span className={label}>Caption</span>
              <textarea
                value={post.caption}
                maxLength={220}
                rows={3}
                onChange={(event) =>
                  data.editPost(post.id, { caption: event.target.value, title: titleFrom(event.target.value), draft: { line: event.target.value ? "Caption written · not sent yet" : "No caption yet", step: "caption" } })
                }
                placeholder="Stringing the coral collar — 400 beads, one at a time."
                aria-invalid={Boolean(problem) || undefined}
                className={`mt-1.5 w-full resize-y rounded-xl border-2 bg-white px-4 py-3 text-forest-deep outline-none ${problem ? "border-clay" : "border-forest/10 focus:border-forest-deep"}`}
              />
            </label>
            <div className="mt-1 flex justify-between gap-4 text-xs">
              <span className={problem ? "text-clay-deep" : "text-forest/55"} role={problem ? "alert" : undefined}>
                {problem ?? "Links, phone numbers and “order on WhatsApp” aren't allowed"}
              </span>
              <span className="text-forest/50">{post.caption.length}/220</span>
            </div>
            <Pieces post={post} back="caption" onRemove={(piece) => data.editPost(post.id, { pieces: post.pieces.filter((item) => item !== piece) })} />
            <p className={`${label} mt-5`}>Craft tags — help buyers find it</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {CRAFT_TAGS.map((tag) => {
                const on = post.tags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={on}
                    onClick={() => data.editPost(post.id, { tags: on ? post.tags.filter((item) => item !== tag) : [...post.tags, tag] })}
                    className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${on ? "bg-forest-deep text-cream" : "border border-forest/20 bg-white text-forest hover:border-forest/50"}`}
                  >
                    {tag}
                    {on && <span aria-hidden> ×</span>}
                  </button>
                );
              })}
            </div>
          </>
        );
      }}
    </Wizard>
  );
}

/** Tagged pieces with remove, and the way to tag more. Used by the caption step and editing. */
export function Pieces({ post, back, onRemove }: { post: Post; back: "caption" | "edit"; onRemove: (piece: string) => void }) {
  return (
    <>
      <div className="mt-5 flex items-baseline justify-between gap-3">
        <p className={label}>Pieces in this post — up to 4</p>
        {post.pieces.length < 4 && (
          <Link href={`/studio/posts/${post.id}/pieces?back=${back}`} className="text-sm font-semibold text-clay">
            + Tag a piece
          </Link>
        )}
      </div>
      <div className="mt-2 flex flex-wrap gap-2.5">
        {post.tagged.length === 0 && <p className="text-sm text-forest/60">No pieces tagged — buyers won&rsquo;t have anything to tap through to.</p>}
        {post.tagged.map((piece) => (
          <span key={piece.id} className="flex items-center gap-3 rounded-xl border border-forest/10 bg-white py-2 pl-2 pr-3">
            <span className="relative block h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-sand">
              {piece.photos[0] && <Image src={piece.photos[0]} alt="" fill sizes="40px" className="object-cover" />}
            </span>
            <span className="text-sm">
              <span className="block font-semibold text-forest-deep">{piece.name}</span>
              <span className={`block text-xs ${piece.status === "live" ? "text-forest/60" : "text-clay"}`}>
                {piece.status === "live" ? naira(piece.price) : piece.status === "paused" ? "Paused — buyers can't order it" : "Sold out"}
              </span>
            </span>
            <button type="button" aria-label={`Untag ${piece.name}`} onClick={() => onRemove(piece.id)} className="ml-1 text-forest/50 hover:text-forest">
              ×
            </button>
          </span>
        ))}
      </div>
    </>
  );
}

/** /studio/posts/[id]/pieces */
export function PiecesStep({ id }: { id: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const back = params.get("back") === "edit" ? "edit" : "caption";
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState<string[] | null>(null);
  return (
    <Wizard id={id} step="Tag pieces" aside={false}>
      {(post, data) => {
        const picked = chosen ?? post.pieces;
        const q = query.trim().toLowerCase();
        const list = data.products.filter((piece) => !q || piece.name.toLowerCase().includes(q));
        return (
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl text-forest-deep">Which pieces are in this post?</h1>
            <p className="mt-1 text-forest/70">
              Buyers see a &ldquo;Shop this&rdquo; button with each one. {picked.length} of 4 chosen.
            </p>
            <label className="mt-4 flex items-center gap-2.5 rounded-full border-2 border-forest/10 bg-white px-4 py-2.5 focus-within:border-forest-deep">
              <span aria-hidden className="h-3.5 w-3.5 rounded-full border-2 border-forest/50" />
              <span className="sr-only">Search your pieces</span>
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search your pieces" className="w-full bg-transparent text-sm outline-none" />
            </label>
            <ul className="mt-3 divide-y divide-forest/10 rounded-2xl border border-forest/10 bg-white">
              {list.map((piece) => {
                const taggable = piece.status === "live" || piece.status === "paused" || piece.status === "soldout";
                const on = picked.includes(piece.id);
                return (
                  <li key={piece.id}>
                    <label className={`flex items-center gap-3 px-4 py-3 ${taggable ? "cursor-pointer" : "opacity-55"}`}>
                      <input
                        type="checkbox"
                        checked={on}
                        disabled={!taggable || (!on && picked.length >= 4)}
                        onChange={() => setChosen(on ? picked.filter((item) => item !== piece.id) : [...picked, piece.id])}
                        className="h-4 w-4 accent-forest"
                      />
                      <span className="relative block h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-sand">
                        {piece.photos[0] && <Image src={piece.photos[0]} alt="" fill sizes="44px" className="object-cover" />}
                      </span>
                      <span className="min-w-0 text-sm">
                        <span className="block font-semibold text-forest-deep">{piece.name || "Untitled piece"}</span>
                        <span className={`block text-xs ${taggable ? "text-forest/60" : "text-clay"}`}>
                          {piece.status === "live"
                            ? `Live${piece.mode === "stock" ? ` · ${piece.stock} left` : ""} · ${naira(piece.price)}`
                            : piece.status === "paused"
                              ? "Paused — buyers see “Not available right now”"
                              : piece.status === "soldout"
                                ? "Sold out"
                                : `${piece.status === "draft" ? "Draft" : "In review"} — finish it to tag it`}
                        </span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => {
                  data.editPost(post.id, { pieces: picked });
                  router.push(`/studio/posts/${post.id}/${back}`);
                }}
                className={btn.primary}
              >
                Done — {picked.length} {picked.length === 1 ? "piece" : "pieces"}
              </button>
              <Link href={`/studio/posts/${post.id}/${back}`} className={btn.ghost}>
                Cancel
              </Link>
            </div>
          </div>
        );
      }}
    </Wizard>
  );
}

/** /studio/posts/[id]/preview: the post as a feed card, without the studio around it. */
export function PostPreview({ id }: { id: string }) {
  const router = useRouter();
  const data = usePost(id);
  const [code, setCode] = useState<MarketCode>("GB");
  const post = data.post;
  if (!data.ready || !post) return <div className="min-h-screen bg-[#EDE3D2]" />;
  const market = markets.find((item) => item.code === code)!;
  const live = post.status === "live";
  return (
    <div className="min-h-screen bg-[#EDE3D2]">
      <div className="flex flex-wrap items-center gap-3 bg-clay-soft px-5 py-3 text-forest-deep sm:px-8">
        <p className="mr-auto font-semibold">
          Preview — this is how it {live ? "looks" : "will look"} in the feed.{live ? "" : " Nobody can see it yet."}
        </p>
        <label className="flex items-center gap-2 text-sm">
          Showing prices for
          <select value={code} onChange={(event) => setCode(event.target.value as MarketCode)} className="rounded-lg bg-white px-3 py-1.5 font-medium outline-none">
            {markets.map((item) => (
              <option key={item.code} value={item.code}>
                {item.flag} {item.country}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={() => router.back()} className="rounded-full bg-forest-deep px-4 py-2 text-sm font-semibold text-cream">
          Back to editing
        </button>
      </div>
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-6 px-5 py-8 md:grid-cols-[1fr_1.1fr_1fr]">
        <span aria-hidden className="relative hidden h-[28rem] overflow-hidden rounded-2xl opacity-40 md:block">
          <Image src="/studio/hands.jpg" alt="" fill sizes="300px" className="object-cover" />
        </span>
        <article className="overflow-hidden rounded-2xl bg-white shadow-sm">
          <header className="flex items-center gap-3 p-3">
            <span className="relative block h-10 w-10 overflow-hidden rounded-full">
              <Image src="/studio/beads.jpg" alt="" fill sizes="40px" className="object-cover" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-forest-deep">Fatima Bello Beads ✓</p>
              <p className="text-xs text-forest/60">Kano, Nigeria · {live ? post.posted : "just now"}</p>
            </div>
            <span className="rounded-full border border-forest/30 px-4 py-1.5 text-sm font-semibold text-forest-deep">Follow</span>
          </header>
          <Media post={post} className="h-[26rem]" />
          <div className="p-4">
            <p className="flex gap-5 text-sm font-medium text-forest-deep">
              <span>♡ Like</span>
              <span>🔖 Save</span>
              <span>↗ Share</span>
            </p>
            <p className="mt-3 text-forest/85">{post.caption || "Your caption goes here."}</p>
            {post.tagged.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {post.tagged.map((piece) => (
                  <span key={piece.id} className="flex items-center gap-2 rounded-xl bg-sand/60 p-2">
                    <span className="relative block h-10 w-10 shrink-0 overflow-hidden rounded-lg">
                      {piece.photos[0] && <Image src={piece.photos[0]} alt="" fill sizes="40px" className="object-cover" />}
                    </span>
                    <span className="min-w-0 text-sm">
                      <span className="block truncate font-semibold text-forest-deep">{piece.name.split(",")[0].replace(" and brass", "").replace(" and bead", "")}</span>
                      <span className="block text-xs text-clay">
                        {piece.status === "live" ? `${code === "NG" ? naira(piece.price) : formatMoney(piece.price / NAIRA_PER_GBP, market)} · Shop this` : "Not available right now"}
                      </span>
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </article>
        <span aria-hidden className="relative hidden h-[28rem] overflow-hidden rounded-2xl opacity-40 md:block">
          <Image src="/studio/waist-beads.jpg" alt="" fill sizes="300px" className="object-cover" />
        </span>
      </div>
      <p className="sr-only">{mediaLabel(post)}</p>
    </div>
  );
}

const ukLabel = (iso: string) => {
  const date = new Date(iso);
  const day = date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  const clock = date.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true }).replace(" ", "");
  return `${day}, ${clock} UK time`;
};

/** /studio/posts/[id]/when */
export function WhenStep({ id }: { id: string }) {
  const router = useRouter();
  const online = useOnline();
  const tomorrow = new Date(Date.now() + 86400000);
  const [later, setLater] = useState<boolean | null>(null);
  const [date, setDate] = useState(tomorrow.toISOString().slice(0, 10));
  const [clock, setClock] = useState("09:00");
  const [share, setShare] = useState<{ pin: boolean; followers: boolean; whatsapp: boolean } | null>(null);
  const [tried, setTried] = useState(false);

  return (
    <Wizard
      id={id}
      step="When"
      footer={(post, data) => {
        const wants = later ?? Boolean(post.schedule);
        const iso = `${date}T${clock}`;
        const past = wants && new Date(iso).getTime() <= Date.now();
        const settings = share ?? post.share ?? { pin: false, followers: true, whatsapp: false };
        const patch = { share: settings, schedule: wants ? { iso, label: ukLabel(iso) } : undefined };
        return (
          <>
            <p className={`mr-auto text-sm ${!online ? "text-clay" : "text-forest/70"}`}>{!online ? "● Waiting for connection" : uploadNote(post, online)}</p>
            <Link href={`/studio/posts/${post.id}/caption`} className="rounded-full border border-forest/20 px-4 py-2 text-sm font-semibold text-forest-deep hover:border-forest/50">
              Back
            </Link>
            <button
              type="button"
              onClick={() => {
                data.editPost(post.id, { ...patch, draft: { line: wants ? `Ready · set for ${ukLabel(iso)}` : "Ready to send for review", step: "when" } });
                router.push(`/studio/posts?tab=draft&said=${encodeURIComponent("Saved as a draft")}`);
              }}
              className="rounded-full border border-forest/20 px-4 py-2 text-sm font-semibold text-forest-deep hover:border-forest/50"
            >
              Save as draft
            </button>
            <button
              type="button"
              disabled={post.queued || (post.status !== "draft" && post.status !== "scheduled")}
              onClick={() => {
                setTried(true);
                if (past || !post.caption.trim()) return;
                if (!online) {
                  data.editPost(post.id, { ...patch, queued: true, draft: { line: "Waiting for connection to send for review", step: "when" } });
                  return;
                }
                data.editPost(post.id, {
                  ...patch,
                  status: post.status === "scheduled" ? "scheduled" : "review",
                  draft: undefined,
                  review: post.status === "scheduled" ? undefined : { line: "We check it's your own work, the video is clear, and tagged pieces match. Usually live within 6 hours.", submittedAt: Date.now(), sent: "just now" },
                });
                router.push(post.status === "scheduled" ? `/studio/posts?tab=scheduled&said=${encodeURIComponent(`Moved to ${ukLabel(iso)}`)}` : `/studio/posts/${post.id}/sent`);
              }}
              className="rounded-full bg-clay px-4 py-2 text-sm font-semibold text-cream hover:bg-clay-deep disabled:bg-clay-soft/50"
            >
              {post.status === "scheduled" ? "Save the new time" : "Send for review"}
            </button>
          </>
        );
      }}
    >
      {(post) => {
        const wants = later ?? Boolean(post.schedule);
        const settings = share ?? post.share ?? { pin: false, followers: true, whatsapp: false };
        const iso = `${date}T${clock}`;
        const nigeria = new Date(new Date(iso).getTime() + 3600000).toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true }).replace(" ", "");
        const saturday = new Date(iso).getDay() === 6;
        return (
          <>
            <h1 className="font-display text-3xl text-forest-deep">When should it go out?</h1>
            {!online && (
              <p className="mt-4 rounded-2xl border border-clay/40 bg-clay-wash/60 px-5 py-3 text-sm text-forest/80">
                <strong className="font-semibold text-forest-deep">You&rsquo;re offline.</strong> Your post is saved on this phone. We&rsquo;ll send it for review — and finish the video upload — as soon
                as you&rsquo;re back online.
              </p>
            )}
            {post.queued ? (
              <section className="mt-4 flex items-center gap-4 rounded-2xl border border-forest/10 bg-white p-4">
                <Cover post={post} className="h-16 w-16 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-forest-deep">{post.title}</p>
                  <p className="text-sm text-forest/65">
                    Caption, {post.pieces.length} {post.pieces.length === 1 ? "piece" : "pieces"} and schedule saved{post.upload && post.upload.progress < 100 ? ` · video ${post.upload.progress}% uploaded` : ""}
                  </p>
                </div>
                <span className="text-sm text-clay">● Waiting</span>
              </section>
            ) : (
              <>
                <div role="radiogroup" className="mt-5 grid gap-2.5">
                  <Radio name="when" checked={!wants} onChange={() => setLater(false)} title="As soon as it's approved" sub="Usually within 6 hours" />
                  <Radio name="when" checked={wants} onChange={() => setLater(true)} title="At a time I choose" sub="It's reviewed now and waits until then" />
                </div>
                {wants && (
                  <>
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <label className="block">
                        <span className={label}>Date</span>
                        <input type="date" value={date} min={new Date().toISOString().slice(0, 10)} onChange={(event) => setDate(event.target.value)} className="mt-1.5 w-full rounded-xl border-2 border-forest/10 bg-white px-4 py-3 outline-none focus:border-forest-deep" />
                      </label>
                      <label className="block">
                        <span className={label}>Time · UK</span>
                        <input type="time" value={clock} onChange={(event) => setClock(event.target.value)} className="mt-1.5 w-full rounded-xl border-2 border-forest/10 bg-white px-4 py-3 outline-none focus:border-forest-deep" />
                      </label>
                    </div>
                    <p className="mt-2 text-sm text-forest/65">
                      That&rsquo;s {nigeria} in Nigeria.{saturday ? " Saturday mornings get the most views from your followers." : " Saturday mornings usually get the most views from your followers."}
                    </p>
                    {tried && new Date(iso).getTime() <= Date.now() && (
                      <p role="alert" className="mt-1 text-sm text-clay-deep">
                        Pick a time in the future.
                      </p>
                    )}
                  </>
                )}
                <p className={`${label} mt-6`}>Also share it</p>
                <div className="mt-2 grid gap-2">
                  {(
                    [
                      ["pin", "Pin it to the top of my shop"],
                      ["followers", `Tell my ${FOLLOWERS.toLocaleString("en-NG")} followers`],
                      ["whatsapp", "Get a WhatsApp link to share when it's live"],
                    ] as const
                  ).map(([key, text]) => (
                    <div key={key} className="flex items-center gap-3 rounded-2xl border border-forest/10 bg-white px-4 py-3">
                      <Switch checked={settings[key]} onChange={(on) => setShare({ ...settings, [key]: on })} hideLabel label={text} />
                      <span className="text-forest-deep">{text}</span>
                    </div>
                  ))}
                </div>
                {tried && !post.caption.trim() && (
                  <p role="alert" className="mt-3 text-sm text-clay-deep">
                    Add a caption first.{" "}
                    <Link href={`/studio/posts/${post.id}/caption`} className="font-semibold text-clay">
                      Write it
                    </Link>
                  </p>
                )}
              </>
            )}
          </>
        );
      }}
    </Wizard>
  );
}

/** /studio/posts/[id]/sent */
export function SentStep({ id }: { id: string }) {
  return (
    <Wizard id={id} step="Sent" aside={false}>
      {(post) => (
        <div className="max-w-2xl">
          <span aria-hidden className="mt-4 flex h-14 w-14 items-center justify-center rounded-full bg-sage text-2xl text-forest-deep">
            ✓
          </span>
          <h1 className="mt-5 font-display text-3xl text-forest-deep">{post.status === "live" ? "It's live" : "Sent for review"}</h1>
          <p className="mt-2 text-forest/75">
            {post.status === "live" ? (
              "Approved and in the feed."
            ) : (
              <>
                We&rsquo;ll check it within 6 hours. Once it&rsquo;s approved it {post.schedule ? <>waits for <strong className="font-semibold text-forest-deep">{post.schedule.label}</strong>, then goes</> : "goes straight"} to the feed
                {post.share?.followers === false ? "" : ` and your ${FOLLOWERS.toLocaleString("en-NG")} followers`}. We&rsquo;ll text you either way.
              </>
            )}
          </p>
          <section className="mt-5 flex items-center gap-4 rounded-2xl border border-forest/10 bg-white p-4">
            <Cover post={post} className="h-16 w-16 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-forest-deep">{post.title}</p>
              <p className="text-sm text-forest/65">
                {mediaLabel(post)} · {post.pieces.length} {post.pieces.length === 1 ? "piece" : "pieces"} tagged
              </p>
            </div>
            <Link href={post.status === "live" ? `/studio/posts/${post.id}` : `/studio/posts/${post.id}/preview`} className="text-sm font-semibold text-forest-deep hover:text-clay">
              {post.status === "live" ? "See how it's doing" : "Preview"}
            </Link>
          </section>
          <div className="mt-5 flex gap-3">
            <Link href={`/studio/posts?tab=${post.status === "live" ? "live" : post.status === "scheduled" ? "scheduled" : "review"}`} className={btn.primary}>
              Back to posts
            </Link>
            <Link href="/studio/posts/new" className={btn.ghost}>
              Make another
            </Link>
          </div>
        </div>
      )}
    </Wizard>
  );
}
