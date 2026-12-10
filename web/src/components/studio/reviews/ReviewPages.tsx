"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { StarRow } from "@/components/orders/ui";
import StudioShell, { flash } from "@/components/studio/StudioShell";
import { btn, Crumbs, label, Radio } from "@/components/studio/orders/parts";
import { Bars, one, ReviewCard } from "@/components/studio/reviews/Reviews";
import { useReviews, type Review, type ReviewsData } from "@/components/studio/reviews/useReviews";
import { inboxThreads } from "@/data/studio-inbox";
import { MAX_REPLY, PHONE, PIECE_THEMES, QUICK_REPLIES, REPORT_REASONS } from "@/data/studio-reviews";

function useGate() {
  const router = useRouter();
  const data = useReviews();
  useEffect(() => {
    if (data.ready && !data.user) router.replace("/studio/login?next=/studio/reviews");
  }, [data.ready, data.user, router]);
  return data;
}

/** Waits for the review, or says it isn't there. */
function WithReview({ id, children }: { id: string; children: (review: Review, data: ReviewsData) => ReactNode }) {
  const data = useGate();
  const review = data.findReview(id);
  if (!data.ready) return <StudioShell>{null}</StudioShell>;
  if (!review)
    return (
      <StudioShell>
        <div className="mx-auto max-w-2xl rounded-2xl border border-forest/10 bg-white p-8">
          <h1 className="font-display text-2xl text-forest-deep">That review isn&rsquo;t here</h1>
          <p className="mt-2 text-forest/70">It may have been removed after a report.</p>
          <Link href="/studio/reviews" className={`${btn.dark} mt-5`}>
            Back to reviews
          </Link>
        </div>
      </StudioShell>
    );
  return <StudioShell>{children(review, data)}</StudioShell>;
}

function Banner({ tone = "clay", children }: { tone?: "clay" | "green"; children: ReactNode }) {
  return (
    <p className={`rounded-2xl border px-5 py-3 text-sm text-forest/85 ${tone === "green" ? "border-moss bg-sage/70" : "border-clay/40 bg-clay-wash/60"}`}>{children}</p>
  );
}

/** /studio/reviews/[id] */
export function ReviewPage({ id }: { id: string }) {
  const params = useSearchParams();
  const demo = params.get("demo");
  return (
    <WithReview id={id}>
      {(review, data) => <ReviewView review={review} data={data} demo={demo} />}
    </WithReview>
  );
}

function ReviewView({ review, data, demo }: { review: Review; data: ReviewsData; demo: string | null }) {
  const router = useRouter();
  const asked = useRef(false);
  useEffect(() => {
    if (demo === "updated" && review.update && !review.before && !asked.current) {
      asked.current = true;
      data.buyerUpdate(review.id);
    }
  }, [demo, review, data]);

  const state = review.report?.state;
  const summary = data.summary;

  if (review.before) {
    const kept = data.keptReply(review.id);
    return (
      <div className="mx-auto max-w-[56rem]">
        <Crumbs items={[{ label: "Reviews", href: "/studio/reviews" }, { label: `${review.name} updated the review` }]} />
        <div className="mt-3">
          <Banner tone="green">
            <strong className="font-semibold text-forest-deep">
              {review.first} changed the rating from {review.before.stars} to {review.stars} stars.
            </strong>{" "}
            Only the new version shows on your shop.
            {summary && ` Your rating went from ${summary.previous.toFixed(2)} to ${summary.exact.toFixed(2)}.`}
          </Banner>
        </div>
        <div className="mt-4 grid grid-cols-1 items-center gap-4 md:grid-cols-[1fr_auto_1fr]">
          <section className="h-full rounded-2xl border border-forest/10 bg-white/60 p-5">
            <p className={label}>Before · {review.before.date}</p>
            <div className="mt-2 opacity-60">
              <StarRow stars={review.before.stars} size="text-sm" />
            </div>
            <p className="mt-2 text-forest/60">{review.before.text}</p>
            <p className="mt-3 text-xs text-forest/50">Not shown on your shop any more</p>
          </section>
          <span aria-hidden className="text-center text-xl text-forest/50 md:rotate-0">
            &rarr;
          </span>
          <section className="h-full rounded-2xl border border-forest/10 bg-white p-5">
            <p className={`${label} !text-forest-deep`}>Now · {review.date}</p>
            <div className="mt-2">
              <StarRow stars={review.stars} size="text-sm" />
            </div>
            <p className="mt-2 text-forest-deep">{review.text}</p>
            <p className="mt-3 text-xs text-forest/60">Shown on your shop</p>
          </section>
        </div>
        {review.answer && !kept ? (
          <section className="mt-4 rounded-2xl border border-forest/10 bg-white p-5">
            <h2 className="font-semibold text-forest-deep">Your earlier reply is still there</h2>
            <p className="mt-1 text-forest/75">
              &ldquo;{review.answer.text.length > 48 ? `${review.answer.text.slice(0, 48).trimEnd()}…` : review.answer.text}&rdquo; It may read oddly next to a {review.stars}-star review now.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href={`/studio/reviews/${review.id}/reply?new=1`} className={btn.primary}>
                Write a new reply
              </Link>
              <button
                type="button"
                onClick={() => {
                  data.keepReply(review.id);
                  flash("Your reply stays as it is");
                  router.push("/studio/reviews?tab=all");
                }}
                className={btn.ghost}
              >
                Keep it
              </button>
            </div>
          </section>
        ) : (
          <div className="mt-4">
            <ReviewCard review={review} data={data} />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[56rem]">
      <Crumbs items={[{ label: "Reviews", href: "/studio/reviews" }, { label: review.name }]} />
      <div className="mt-3 space-y-4">
        {state === "kept" && (
          <Banner>
            <strong className="font-semibold text-forest-deep">We looked at your report — this review stays.</strong> It describes the piece {review.first} received and doesn&rsquo;t break any rule. A reply is
            the best way to answer it{review.answer ? ", and you've already posted one." : "."}
          </Banner>
        )}
        {state === "partHidden" && (
          <Banner tone="green">
            <strong className="font-semibold text-forest-deep">You were right.</strong> {review.first}&rsquo;s review was mostly about a DHL delay, which FITS handles. {review.first}&rsquo;s rating no longer counts
            towards your on-time score, and the courier part is hidden.
          </Banner>
        )}
        {state === "removed" && (
          <Banner tone="green">
            <strong className="font-semibold text-forest-deep">You were right — this review is gone.</strong> There&rsquo;s no order from {review.first} at your shop, so it broke the rules. It&rsquo;s off your shop and
            your rating is now {summary ? one(summary.average) : "recalculated"} from {summary?.count ?? 0} reviews.
          </Banner>
        )}
        <div className={state === "removed" ? "opacity-60" : ""}>
          <ReviewCard review={review} data={data} actions={state !== "removed"} />
        </div>
        {(state === "kept" || state === "removed" || state === "partHidden") && (
          <div className="flex flex-wrap gap-3">
            <Link href="/studio/reviews" className={btn.dark}>
              Back to reviews
            </Link>
            <Link href="/studio/reviews/rating#rules" className={btn.ghost}>
              Read the review rules
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

/** /studio/reviews/[id]/reply */
export function ReplyPage({ id }: { id: string }) {
  return <WithReview id={id}>{(review, data) => <ReplyForm review={review} data={data} />}</WithReview>;
}

function ReplyForm({ review, data }: { review: Review; data: ReviewsData }) {
  const router = useRouter();
  const params = useSearchParams();
  const fresh = params.get("new") === "1";
  const editing = Boolean(review.answer?.editable) && !fresh;
  const chip = QUICK_REPLIES.find((item) => item.id === params.get("chip"));
  const [text, setText] = useState(() => (editing ? review.answer!.text : chip ? chip.text(review.first) : ""));
  const [picked, setPicked] = useState<string | null>(chip?.id ?? null);
  const [blocked, setBlocked] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const phone = PHONE.exec(text);
  const thread = inboxThreads.find((item) => item.id === review.first.toLowerCase());
  const low = review.stars <= 3;
  const locked = Boolean(review.answer) && !review.answer!.editable && !fresh;
  useEffect(() => {
    if (!phone) setBlocked(false);
  }, [phone]);

  function post(body: string) {
    const clean = body.replace(/\s{2,}/g, " ").trim();
    if (fresh) data.replaceReply(review.id, clean);
    else data.reply(review.id, clean);
    flash(editing ? "Reply updated" : "Reply posted on your shop");
    router.push(fresh ? "/studio/reviews?tab=all" : "/studio/reviews");
  }

  if (locked)
    return (
      <div className="mx-auto max-w-[44rem]">
        <Crumbs items={[{ label: "Reviews", href: "/studio/reviews" }, { label: `Reply to ${review.name}` }]} />
        <div className="mt-3 space-y-4">
          <ReviewCard review={review} data={data} actions={false} />
          <Banner>
            <strong className="font-semibold text-forest-deep">This reply can&rsquo;t be changed now.</strong> Replies can be changed for 24 hours. After that they&rsquo;re fixed, so buyers can trust what they
            read. If something in it is wrong or private, support can take it down.
          </Banner>
          <div className="flex flex-wrap gap-3">
            <Link href="/studio/help" className={btn.dark}>
              Ask support to remove it
            </Link>
            <Link href="/studio/reviews" className={btn.ghost}>
              Back to reviews
            </Link>
          </div>
        </div>
      </div>
    );

  return (
    <div className="mx-auto grid max-w-[80rem] grid-cols-1 gap-6 xl:grid-cols-[1fr_20rem]">
      <div className="min-w-0">
        <Crumbs items={[{ label: "Reviews", href: "/studio/reviews" }, { label: `Reply to ${review.name}` }]} />
        <div className="mt-3">
          <ReviewCard review={{ ...review, answer: fresh || editing ? undefined : review.answer }} data={data} actions={false} />
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (phone) setBlocked(true);
            else if (text.trim()) post(text);
          }}
          className="mt-5"
        >
          <label htmlFor="reply" className={label}>
            Your reply · shown on your shop
          </label>
          {!editing && (
            <div className="mt-2 flex flex-wrap gap-2">
              {QUICK_REPLIES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={picked === item.id}
                  onClick={() => {
                    const words = item.text(review.first);
                    setPicked(item.id);
                    setText((current) => (!current.trim() || QUICK_REPLIES.some((other) => other.text(review.first) === current.trim()) ? words : `${current.trimEnd()} ${words}`).slice(0, MAX_REPLY));
                    box.current?.focus();
                  }}
                  className={`rounded-full px-3.5 py-1.5 text-sm font-medium ${picked === item.id ? "bg-forest-deep text-cream" : "border border-forest/20 bg-white text-forest-deep hover:border-forest/50"}`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
          <textarea
            ref={box}
            id="reply"
            value={text}
            maxLength={MAX_REPLY}
            rows={4}
            aria-invalid={blocked}
            aria-describedby="reply-note"
            onChange={(event) => setText(event.target.value)}
            className={`mt-3 w-full resize-none rounded-2xl border-2 bg-white px-4 py-3 text-forest-deep outline-none ${blocked ? "border-clay" : "border-forest/15 focus:border-forest-deep"}`}
          />
          {blocked && phone ? (
            <div id="reply-note" className="mt-1 space-y-3">
              <p className="text-sm text-clay-deep">
                Phone numbers can&rsquo;t go in a public reply — it&rsquo;s against FITS rules and puts both of you outside buyer protection. Found:{" "}
                <mark className="rounded bg-clay-soft/40 px-1 text-forest-deep">{phone[0]}</mark>
              </p>
              <Banner>
                Want to sort it out with {review.first}? <strong className="font-semibold text-forest-deep">Message {review.first}</strong> from the order instead — messages stay private and protected.
              </Banner>
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={() => post(text.replace(PHONE, "").replace(/\b(call|text|whatsapp) me on\s*(and)?/i, "").replace(/\s+([.,!])/g, "$1"))} className={btn.primary}>
                  Remove the number and post
                </button>
                <Link href={thread ? `/studio/messages?c=${thread.id}` : review.order ? `/studio/orders/${review.order}` : "/studio/messages"} className={btn.ghost}>
                  Message {review.first} instead
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div id="reply-note" className="mt-1 flex justify-between gap-4 text-sm text-forest/60">
                <span>{editing ? `You can change it for ${review.answer!.hoursLeft} more hours` : "You can edit or delete it for 24 hours"}</span>
                <span>
                  {text.length} / {MAX_REPLY}
                </span>
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                <button type="submit" disabled={!text.trim()} className={btn.primary}>
                  {editing ? "Save reply" : "Post reply"}
                </button>
                <button type="button" onClick={() => router.back()} className={btn.ghost}>
                  Cancel
                </button>
              </div>
            </>
          )}
        </form>
      </div>
      <div className="grid content-start gap-4">
        <section className="rounded-2xl border border-forest/10 bg-white p-5">
          <p className={label}>Who reads it</p>
          <p className="mt-2 text-sm text-forest-deep">Every buyer looking at your shop and this piece. {review.first} gets a notification.</p>
        </section>
        <section className="rounded-2xl border border-forest/10 bg-white p-5">
          <p className={label}>{low ? "A good reply" : "Good replies"}</p>
          <ul className="mt-2 space-y-1.5 text-sm">
            {(low
              ? ["Thanks them and says sorry, briefly", "Says what you've changed", "Stays calm — future buyers read it"]
              : ["Thank them by name", "On a low rating, say what you did about it", "Keep it short"]
            ).map((item) => (
              <li key={item} className="text-forest-deep">
                ✓ {item}
              </li>
            ))}
            {(low ? ["No phone numbers or offers outside FITS", "Don't argue the rating"] : ["No phone numbers or bank details", "Don't argue — buyers read the tone"]).map((item) => (
              <li key={item} className="text-clay-deep">
                ✕ {item}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

/** /studio/reviews/[id]/report */
export function ReportPage({ id }: { id: string }) {
  return <WithReview id={id}>{(review, data) => <ReportForm review={review} data={data} />}</WithReview>;
}

function ReportForm({ review, data }: { review: Review; data: ReviewsData }) {
  const router = useRouter();
  const [reason, setReason] = useState<string | null>(null);
  const [note, setNote] = useState("");
  useEffect(() => {
    if (review.report) router.replace(`/studio/reviews/${review.id}`);
  }, [review.report, review.id, router]);
  const chosen = REPORT_REASONS.find((item) => item.id === reason);
  return (
    <div className="mx-auto grid max-w-[80rem] grid-cols-1 gap-6 xl:grid-cols-[1fr_20rem]">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!chosen) return;
          data.report(review.id, chosen.label.replace(/^It's /, "").replace(/^about /, "About ").replace(/^./, (letter) => letter.toUpperCase()), note.trim());
          flash("Report sent — FITS usually decides within 2 working days");
          router.push(`/studio/reviews/${review.id}`);
        }}
        className="min-w-0"
      >
        <Crumbs items={[{ label: "Reviews", href: "/studio/reviews" }, { label: review.name, href: `/studio/reviews/${review.id}` }, { label: "Report" }]} />
        <h1 className="mt-2 font-display text-3xl text-forest-deep sm:text-4xl">What&rsquo;s wrong with this review?</h1>
        <p className="mt-1 text-forest/70">A low rating isn&rsquo;t a reason to remove a review — but these are. The buyer isn&rsquo;t told you reported it.</p>
        <fieldset className="mt-5 space-y-3">
          <legend className="sr-only">Reason</legend>
          {REPORT_REASONS.map((item) => (
            <Radio key={item.id} name="reason" checked={reason === item.id} onChange={() => setReason(item.id)} title={item.label} sub={"sub" in item ? item.sub : undefined} />
          ))}
        </fieldset>
        <label htmlFor="report-note" className={`${label} mt-5 block`}>
          Anything to add — {reason === "fake" ? "please say why" : "optional"}
        </label>
        <textarea
          id="report-note"
          value={note}
          rows={3}
          maxLength={500}
          onChange={(event) => setNote(event.target.value)}
          className="mt-2 w-full resize-none rounded-2xl border-2 border-forest/10 bg-white px-4 py-3 text-forest-deep outline-none focus:border-forest-deep"
        />
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="submit" disabled={!chosen || (reason === "fake" && !note.trim())} className={btn.primary}>
            Send report
          </button>
          <button type="button" onClick={() => router.back()} className={btn.ghost}>
            Cancel
          </button>
        </div>
      </form>
      <aside className="h-fit">
        <ReviewCard review={review} data={data} actions={false} compact />
      </aside>
    </div>
  );
}

const PLACES = [
  { id: "piece", title: (piece: string) => `${piece} — product photos`, sub: "After your own photos" },
  { id: "shop", title: () => "Your shop page — “From buyers” row", sub: "Up to 6 photos, newest first" },
  { id: "posts", title: () => "Your posts feed", sub: "Goes through moderation" },
];

/** /studio/reviews/[id]/feature */
export function FeaturePage({ id }: { id: string }) {
  return <WithReview id={id}>{(review, data) => <FeatureForm review={review} data={data} />}</WithReview>;
}

function FeatureForm({ review, data }: { review: Review; data: ReviewsData }) {
  const router = useRouter();
  const photos = review.photos ?? [];
  const [photo, setPhoto] = useState(0);
  const [where, setWhere] = useState<string[]>(review.featuredWhere.length ? review.featuredWhere : ["piece", "shop"]);
  const pieceName = review.pieceInfo?.name ?? "This piece";
  if (!photos.length)
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-forest/10 bg-white p-8">
        <h1 className="font-display text-2xl text-forest-deep">{review.first} didn&rsquo;t add a photo</h1>
        <Link href="/studio/reviews?tab=photos" className={`${btn.dark} mt-5`}>
          See reviews with photos
        </Link>
      </div>
    );
  return (
    <div className="mx-auto grid max-w-[80rem] grid-cols-1 gap-6 xl:grid-cols-[1fr_20rem]">
      <div className="min-w-0">
        <Crumbs items={[{ label: "Reviews", href: "/studio/reviews" }, { label: `Feature ${review.first}'s photo` }]} />
        <h1 className="mt-2 font-display text-3xl text-forest-deep sm:text-4xl">Show {review.first}&rsquo;s photo on your shop</h1>
        <p className="mt-1 text-forest/70">Real buyers wearing your work is the most convincing thing on a product page. It appears with {review.first}&rsquo;s first name and star rating.</p>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((src, index) => (
            <button
              key={index}
              type="button"
              aria-pressed={photo === index}
              aria-label={`Photo ${index + 1}`}
              onClick={() => setPhoto(index)}
              className={`relative block aspect-[5/3] overflow-hidden rounded-2xl ring-offset-2 ${photo === index ? "ring-2 ring-forest-deep" : ""}`}
            >
              <Image src={src} alt="" fill sizes="(min-width: 640px) 30vw, 50vw" className="object-cover" />
              <span aria-hidden className={`absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-md text-sm ${photo === index ? "bg-forest-deep text-cream" : "bg-white"}`}>
                {photo === index ? "✓" : ""}
              </span>
            </button>
          ))}
        </div>
        <fieldset className="mt-5">
          <legend className={label}>Show it on</legend>
          <div className="mt-2 space-y-3">
            {PLACES.map((place) => {
              const on = where.includes(place.id);
              return (
                <label key={place.id} className={`flex cursor-pointer items-center gap-4 rounded-2xl border bg-white px-4 py-3.5 ${on ? "border-forest/30" : "border-forest/10"}`}>
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => setWhere((current) => (on ? current.filter((item) => item !== place.id) : [...current, place.id]))}
                    className="h-5 w-5 accent-[#1E3E33]"
                  />
                  <span>
                    <span className="block font-semibold text-forest-deep">{place.title(pieceName)}</span>
                    <span className="block text-sm text-forest/60">{place.sub}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={!where.length}
            onClick={() => {
              data.feature(review.id, where, photo);
              flash(where.includes("posts") ? `${review.first}'s photo is on your shop — the post goes live after a quick check` : `${review.first}'s photo is on your shop`);
              router.push("/studio/reviews?tab=photos");
            }}
            className={btn.primary}
          >
            Feature it
          </button>
          <button type="button" onClick={() => router.back()} className={btn.ghost}>
            Cancel
          </button>
        </div>
      </div>
      <aside className="h-fit rounded-2xl border border-forest/10 bg-white p-5">
        <p className={label}>Preview on the product page</p>
        <span className="relative mt-3 block aspect-[4/3] overflow-hidden rounded-xl">
          <Image src={photos[photo]} alt="" fill sizes="320px" className="object-cover" />
          <span className="absolute bottom-3 left-3 rounded-xl bg-forest-deep/85 px-3 py-1.5 text-cream">
            <span className="block text-sm font-semibold">
              {review.first} · {review.city.split(",")[0]}
            </span>
            <StarRow stars={review.stars} size="text-xs" />
          </span>
        </span>
        <p className="mt-3 text-sm text-forest/65">Buyers agree to this when they add a photo to a review. If {review.first} removes it, it disappears from your shop too.</p>
      </aside>
    </div>
  );
}

/** /studio/reviews/rating */
export function RatingPage() {
  const { ready, summary } = useGate();
  const top = summary && summary.average >= 4.8 && summary.count >= 20;
  return (
    <StudioShell>
      <div className="mx-auto grid max-w-[80rem] grid-cols-1 gap-6 xl:grid-cols-[1fr_20rem]">
        <div className="min-w-0">
          <Crumbs items={[{ label: "Reviews", href: "/studio/reviews" }, { label: "How your rating works" }]} />
          <h1 className="mt-2 font-display text-3xl text-forest-deep sm:text-4xl">Your rating is the average of every review</h1>
          <p className="mt-1 text-forest/70">
            Each review is one buyer&rsquo;s overall stars. The three parts — as described, on time, communication — are shown separately so you can see what to work on.
          </p>
          {ready && summary && (
            <section className="mt-5 flex flex-col gap-6 rounded-2xl border border-forest/10 bg-white p-6 sm:flex-row sm:items-center">
              <div className="text-center">
                <p className="font-display text-6xl text-forest-deep">{one(summary.average)}</p>
                <StarRow stars={Math.round(summary.average)} size="text-xl" />
                <p className="mt-1 text-sm text-forest/65">{summary.count} reviews</p>
              </div>
              <div className="flex-1">
                <Bars bars={summary.bars} thick />
              </div>
            </section>
          )}
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <section className="rounded-2xl border border-forest/10 bg-white p-5">
              <p className={label}>What it changes</p>
              <ul className="mt-2 space-y-1.5 text-sm text-forest-deep">
                <li>· 4.5 and above — shown higher in search</li>
                <li>· 4.8 and above, 20+ reviews — &ldquo;Top rated&rdquo; badge</li>
                <li>· Below 4.0 — FITS gets in touch to help</li>
              </ul>
            </section>
            <section className="rounded-2xl border border-forest/10 bg-white p-5">
              <p className={label}>What doesn&rsquo;t count</p>
              <ul className="mt-2 space-y-1.5 text-sm text-forest-deep">
                <li>· Cancelled orders and declined orders</li>
                <li>· Reviews removed after a report</li>
                <li>· Late orders when you asked for a new date in time</li>
              </ul>
            </section>
          </div>
          <section id="rules" className="mt-4 scroll-mt-24 rounded-2xl border border-forest/10 bg-white p-5">
            <p className={label}>The review rules</p>
            <p className="mt-2 text-sm text-forest/75">Only buyers who received an order can review, once per order. FITS removes a review, or the part of it, that:</p>
            <ul className="mt-2 space-y-1.5 text-sm text-forest-deep">
              {REPORT_REASONS.map((item) => (
                <li key={item.id}>· {item.label.replace(/^It's /, "is ").replace(/^It includes /, "includes ")}</li>
              ))}
            </ul>
            <p className="mt-2 text-sm text-forest/75">A low rating on its own is never removed. Replies follow the same rules, and can&rsquo;t include phone numbers or bank details.</p>
          </section>
        </div>
        <div className="grid content-start gap-4">
          <section className="rounded-2xl border border-forest/10 bg-white p-5">
            <p className={label}>Top rated badge</p>
            <div className="mt-3 flex items-center gap-3">
              <span className="rounded-full bg-forest-deep px-3.5 py-1.5 text-sm font-semibold text-cream">★ Top rated</span>
              <span className="text-sm font-semibold text-forest-deep">{top ? "You have it" : summary ? "Not yet" : "After 20 reviews"}</span>
            </div>
            <p className="mt-3 text-sm text-forest/65">Shown on your shop and every product card. Checked once a month.</p>
          </section>
          <Banner tone="green">Buyers can change a review once, within 30 days — usually upward after you&rsquo;ve sorted a problem out.</Banner>
        </div>
      </div>
    </StudioShell>
  );
}

/** /studio/reviews/piece/[id]: a piece whose reviews are worth a look. */
export function PieceReviewsPage({ id }: { id: string }) {
  const data = useGate();
  const piece = data.products.find((item) => item.id === id);
  if (!data.ready) return <StudioShell>{null}</StudioShell>;
  if (!piece)
    return (
      <StudioShell>
        <div className="mx-auto max-w-2xl rounded-2xl border border-forest/10 bg-white p-8">
          <h1 className="font-display text-2xl text-forest-deep">That piece isn&rsquo;t in your shop</h1>
          <Link href="/studio/reviews" className={`${btn.dark} mt-5`}>
            Back to reviews
          </Link>
        </div>
      </StudioShell>
    );
  const listed = data.reviews.filter((review) => review.piece === piece.id);
  const theme = PIECE_THEMES[piece.id];
  const average = (key: "described" | "onTime" | "communication") => {
    const values = listed.map((review) => review.parts?.[key]).filter((value): value is number => value !== undefined);
    return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : piece.rating ?? 0;
  };
  const parts = theme?.parts ?? { described: average("described"), onTime: average("onTime"), communication: average("communication") };
  const weak = data.products.filter((item) => item.reviews > 0 && (item.rating ?? 5) < 4.5);
  const unanswered = listed.filter((review) => !review.answer && review.report?.state !== "removed");
  const rating = piece.rating ?? 0;
  return (
    <StudioShell>
      <div className="mx-auto max-w-[64rem]">
        <Crumbs items={[{ label: "Reviews", href: "/studio/reviews" }, { label: piece.name }]} />
        <div className="mt-3">
          <Banner>
            <strong className={`font-semibold ${rating < 4.5 ? "text-clay-deep" : "text-forest-deep"}`}>
              {piece.name} is at {one(rating)} ★ from {piece.reviews} reviews
            </strong>
            {rating < 4.5 ? ` — ${weak.length === 1 ? "the only piece" : `one of ${weak.length} pieces`} below 4.5.` : "."} {theme?.mentions}
          </Banner>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {(
            [
              ["As described", parts.described],
              ["On time", parts.onTime],
              ["Communication", parts.communication],
            ] as [string, number | undefined][]
          ).map(([name, value]) => (
            <div key={name} className="rounded-2xl border border-forest/10 bg-white p-5">
              <p className={label}>{name}</p>
              <p className={`mt-1 font-display text-3xl ${(value ?? 5) < 4 ? "text-clay-deep" : "text-forest-deep"}`}>{one(value ?? 0)}</p>
            </div>
          ))}
        </div>
        {theme && (
          <section className="mt-4 rounded-2xl border border-forest/10 bg-white p-5">
            <p className={label}>What buyers say most</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {theme.themes.map((item) => (
                <li key={item.text}>
                  <Link
                    href={`/studio/reviews?q=${encodeURIComponent(item.text.split(" ")[0])}`}
                    className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm ${item.good ? "bg-sage text-forest-deep" : "bg-clay-wash text-clay-deep"}`}
                  >
                    {item.text} <span className="text-forest/60">{item.count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <h2 className="mt-6 text-lg font-semibold text-forest-deep">Things that usually help</h2>
        <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-3">
          <HelpCard title="Fix the description" line="Add the exact length so it isn't smaller than expected.">
            <Link href={`/studio/products/${piece.id}/edit`} className={`${btn.ghost} w-full !py-2.5 text-sm`}>
              Edit the piece
            </Link>
          </HelpCard>
          <HelpCard
            title={theme ? `Reply to the ${theme.themes[0].text.split(" ")[0]} reviews` : "Reply to every review"}
            line={unanswered.length ? `Say what you've changed. ${unanswered.length} still ${unanswered.length === 1 ? "has" : "have"} no reply.` : "Every one has a reply. Buyers notice."}
          >
            {unanswered.length ? (
              <Link href={`/studio/reviews/${unanswered[0].id}/reply`} className={`${btn.primary} w-full !py-2.5 text-sm`}>
                Reply now
              </Link>
            ) : (
              <Link href={`/studio/reviews?piece=${piece.id}&tab=all`} className={`${btn.ghost} w-full !py-2.5 text-sm`}>
                See its reviews
              </Link>
            )}
          </HelpCard>
          <HelpCard title="Pause while you fix it" line="Stops new orders without losing its reviews.">
            {piece.status === "paused" ? (
              <p className="text-sm font-semibold text-forest-deep">Paused</p>
            ) : (
              <Link href={`/studio/products/${piece.id}/pause`} className={`${btn.ghost} w-full !py-2.5 text-sm`}>
                Pause the piece
              </Link>
            )}
          </HelpCard>
        </div>
        {listed.length > 0 && (
          <section className="mt-6">
            <h2 className="text-lg font-semibold text-forest-deep">Recent reviews</h2>
            <ul className="mt-3 space-y-2">
              {listed.map((review) => (
                <li key={review.id}>
                  <Link href={`/studio/reviews/${review.id}`} className="flex items-center gap-3 rounded-2xl border border-forest/10 bg-white px-4 py-3 hover:border-forest/30">
                    <StarRow stars={review.stars} size="text-sm" />
                    <span className="font-semibold text-forest-deep">{review.name}</span>
                    <span className="min-w-0 flex-1 truncate text-sm text-forest/70">{review.text}</span>
                    <span className="shrink-0 text-xs text-forest/55">{review.answer ? "Replied" : "No reply"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </StudioShell>
  );
}

function HelpCard({ title, line, children }: { title: string; line: string; children: ReactNode }) {
  return (
    <section className="flex flex-col rounded-2xl border border-forest/10 bg-white p-5">
      <h3 className="font-semibold text-forest-deep">{title}</h3>
      <p className="mt-1 flex-1 text-sm text-forest/70">{line}</p>
      <div className="mt-4">{children}</div>
    </section>
  );
}
