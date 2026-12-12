"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";

import { StarRow, Toast, copyText } from "@/components/orders/ui";
import StudioShell from "@/components/studio/StudioShell";
import { btn, label, Thumb } from "@/components/studio/orders/parts";
import type { Piece } from "@/components/studio/products/useProducts";
import { useReviews, type Review, type ReviewsData } from "@/components/studio/reviews/useReviews";
import { MAX_REPLY, PHONE } from "@/data/studio-reviews";

type Tab = "needs" | "all" | "photos" | "low";
type Sort = "newest" | "oldest" | "lowest" | "highest";
const SORTS: { id: Sort; label: string }[] = [
  { id: "newest", label: "Newest" },
  { id: "oldest", label: "Oldest" },
  { id: "lowest", label: "Lowest first" },
  { id: "highest", label: "Highest first" },
];

export const one = (value: number) => value.toFixed(1);

/** The text with every match of the search marked. */
export function Marked({ text, query }: { text: string; query?: string }) {
  const term = query?.trim();
  if (!term) return <>{text}</>;
  const parts = text.split(new RegExp(`(${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi"));
  return (
    <>
      {parts.map((part, index) =>
        part.toLowerCase() === term.toLowerCase() ? (
          <mark key={index} className="rounded bg-clay-soft/40 px-0.5 text-forest-deep">
            {part}
          </mark>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
    </>
  );
}

export function partsLine(review: Review) {
  const name = review.pieceInfo?.name ?? "";
  if (review.notCountedOnTime) return `${name} · not counted in your on-time score`;
  const parts = review.parts;
  if (!parts) return name;
  const bits = [
    parts.described !== undefined && `as described ★${parts.described}`,
    parts.onTime !== undefined && `on time ★${parts.onTime}`,
    parts.communication !== undefined && `communication ★${parts.communication}`,
  ].filter(Boolean);
  return [name, ...bits].join(" · ");
}

/** One review as the studio sees it, with whatever can be done about it. */
export function ReviewCard({
  review,
  data,
  query,
  editing = false,
  onEdit,
  onToast,
  compact = false,
  actions = true,
}: {
  review: Review;
  data: ReviewsData;
  query?: string;
  editing?: boolean;
  onEdit?: (id: string | null) => void;
  onToast?: (message: string, undo?: () => void) => void;
  compact?: boolean;
  actions?: boolean;
}) {
  const base = `/studio/reviews/${review.id}`;
  const answer = review.answer;
  const low = review.stars <= 3;
  const checking = review.report?.state === "checking";
  const tone = review.arrivedAt ? "border-moss" : review.needsReply && low ? "border-clay/40" : "border-forest/10";
  return (
    <article id={review.id} className={`rounded-2xl border bg-white p-4 sm:p-5 ${tone}`}>
      <div className="flex gap-4">
        {review.pieceInfo && <Thumb src={review.pieceInfo.photos[0]} size={compact ? "sm" : "md"} />}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <StarRow stars={review.stars} size="text-sm" label={`${review.stars} out of 5 stars`} />
            <Link href={base} className="font-semibold text-forest-deep hover:underline">
              {review.name}
            </Link>
            <span className="text-sm text-forest/60">{review.city}</span>
            {review.arrivedAt && <span className="rounded-md bg-sage px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-forest-deep">New</span>}
            {review.before && <span className="rounded-md bg-sage px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-forest-deep">Updated</span>}
            {review.featuredWhere.length > 0 && !compact && (
              <span className="rounded-md bg-sage px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-forest-deep">Featured</span>
            )}
            {checking && (
              <span className="rounded-md bg-clay-wash px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-clay-deep">Reported · being checked</span>
            )}
            <span className="ml-auto text-sm text-forest/60">{review.arrivedAt ? "Just now" : review.date}</span>
          </div>
          <p className="mt-1 text-xs text-forest/65">{partsLine(review)}</p>
          <p className="mt-2 text-forest-deep">
            <Marked text={review.text} query={query} />
            {review.hiddenPart && <span className="text-forest/50"> [Part of this review was about delivery, which FITS handles, and has been hidden.]</span>}
          </p>
          {review.photos && review.photos.length > 0 && !compact && (
            <div className="mt-3 flex gap-2">
              {review.photos.map((photo, index) => (
                <span key={index} className="relative block h-[4.5rem] w-[4.5rem] overflow-hidden rounded-xl">
                  <Image src={photo} alt={`Photo ${index + 1} from ${review.first}`} fill sizes="72px" className="object-cover" />
                </span>
              ))}
            </div>
          )}

          {checking && review.report && (
            <div className="mt-3 rounded-xl bg-[#F6EFE5] px-4 py-3 text-sm">
              <ol className="space-y-2">
                {[
                  { text: "You reported it", right: `${review.report.when} · “${review.report.reason}”`, done: true },
                  { text: "FITS is checking the order history", right: "Usually within 2 working days", done: false },
                  { text: "You'll hear the decision", right: "Kept or removed — with the reason", done: false },
                ].map((step) => (
                  <li key={step.text} className="flex flex-wrap items-center gap-x-3">
                    <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${step.done ? "bg-forest-deep" : "border-2 border-forest/30"}`} />
                    <span className={`flex-1 ${step.done ? "font-semibold text-forest-deep" : "text-forest/75"}`}>{step.text}</span>
                    <span className="text-xs text-forest/60">{step.right}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {answer && !editing && (
            <div className="mt-3 rounded-xl border-l-[3px] border-forest bg-[#F6EFE5] px-4 py-3">
              <div className="flex flex-wrap items-center gap-x-3 text-sm">
                <p className="font-semibold text-forest-deep">Your reply</p>
                <span className="ml-auto text-xs text-forest/60">
                  {answer.date}
                  {!answer.editable && actions && " · 🔒 can't be edited"}
                </span>
                {!answer.editable && actions && (
                  <Link href="/studio/help" className="text-xs font-semibold text-clay hover:text-clay-deep">
                    Ask support to remove
                  </Link>
                )}
              </div>
              <p className="mt-1 text-sm text-forest-deep">
                <Marked text={answer.text} query={query} />
              </p>
            </div>
          )}
          {answer && editing && onEdit && onToast && <InlineEdit review={review} data={data} onDone={() => onEdit(null)} onToast={onToast} />}

          {actions && !editing && (
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              {!answer && review.report?.state !== "removed" && (
                <Link href={`${base}/reply`} className={`${btn.primary} !px-4 !py-2`}>
                  Reply
                </Link>
              )}
              {answer?.editable && onEdit && (
                <>
                  <button type="button" onClick={() => onEdit(review.id)} className="font-semibold text-forest-deep hover:text-clay">
                    Edit reply
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const kept = answer.text;
                      data.deleteReply(review.id);
                      onToast?.("Reply deleted", () => data.reply(review.id, kept));
                    }}
                    className="font-medium text-forest/60 hover:text-clay"
                  >
                    Delete reply
                  </button>
                </>
              )}
              {!answer && review.needsReply && review.stars === 5 && (
                <Link href={`${base}/reply?chip=thanks`} className="font-semibold text-forest-deep hover:text-clay">
                  Thank {review.first} with a quick reply
                </Link>
              )}
              {review.photos?.length && review.featuredWhere.length === 0 && review.stars >= 4 ? (
                <Link href={`${base}/feature`} className={`${btn.ghost} !px-4 !py-2 text-sm`}>
                  Feature this photo
                </Link>
              ) : null}
              {answer && review.stars >= 4 && (
                <button
                  type="button"
                  onClick={async () => {
                    const done = await copyText(`https://fits.ng/fatima-bello/reviews#${review.id}`);
                    onToast?.(done ? `Link to ${review.first}'s review copied` : `The link is fits.ng/fatima-bello/reviews#${review.id}`);
                  }}
                  className="font-semibold text-forest-deep hover:text-clay"
                >
                  Share this review
                </button>
              )}
              {low && !review.report && (
                <Link href={`${base}/report`} className="font-medium text-forest/60 hover:text-clay">
                  {review.needsReply ? "Report this review" : "Report"}
                </Link>
              )}
              {review.before && (
                <Link href={base} className="font-medium text-forest/60 hover:text-clay">
                  See what changed
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
      {checking && actions && (
        <p className="mt-4 rounded-xl border border-clay/30 bg-clay-wash/50 px-4 py-3 text-sm text-forest/80">
          It stays visible while we check so the process is fair to both sides. Your rating isn&rsquo;t affected until it&rsquo;s decided — if it&rsquo;s removed, your rating is recalculated without it.
        </p>
      )}
    </article>
  );
}

function InlineEdit({ review, data, onDone, onToast }: { review: Review; data: ReviewsData; onDone: () => void; onToast: (message: string, undo?: () => void) => void }) {
  const [text, setText] = useState(review.answer?.text ?? "");
  const phone = PHONE.exec(text);
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => box.current?.focus(), []);
  return (
    <div className="mt-3 rounded-xl border border-forest/15 bg-white p-4">
      <p className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-clay">Editing · {review.answer?.hoursLeft} hours left to change it</p>
      <label className="sr-only" htmlFor={`edit-${review.id}`}>
        Your reply
      </label>
      <textarea
        ref={box}
        id={`edit-${review.id}`}
        value={text}
        maxLength={MAX_REPLY}
        rows={2}
        onChange={(event) => setText(event.target.value)}
        className="mt-2 w-full resize-none bg-transparent text-forest-deep outline-none"
      />
      {phone && <p className="text-sm text-clay-deep">Phone numbers can&rsquo;t go in a public reply — take out &ldquo;{phone[0]}&rdquo; to save.</p>}
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={!text.trim() || Boolean(phone)}
          onClick={() => {
            data.reply(review.id, text.trim());
            onDone();
            onToast("Reply updated");
          }}
          className={`${btn.primary} !px-4 !py-2`}
        >
          Save
        </button>
        <button type="button" onClick={onDone} className={`${btn.ghost} !px-4 !py-2`}>
          Cancel
        </button>
        <button
          type="button"
          onClick={() => {
            const kept = review.answer?.text ?? "";
            data.deleteReply(review.id);
            onDone();
            onToast("Reply deleted", () => data.reply(review.id, kept));
          }}
          className="ml-auto text-sm font-medium text-forest/60 hover:text-clay"
        >
          Delete reply
        </button>
      </div>
    </div>
  );
}

/** The star bars for a piece, filling in the older reviews so they match its rating. */
export function pieceBars(piece: Piece, reviews: Review[]) {
  const listed = reviews.filter((review) => review.piece === piece.id);
  const bars = [0, 0, 0, 0, 0];
  listed.forEach((review) => (bars[5 - review.stars] += 1));
  const rest = Math.max(0, piece.reviews - listed.length);
  const target = Math.round((piece.rating ?? 5) * piece.reviews) - listed.reduce((sum, review) => sum + review.stars, 0);
  const older = Array.from({ length: rest }, () => 5);
  let short = Math.max(0, 5 * rest - target);
  for (let index = 0; short > 0 && rest > 0; index = (index + 1) % rest) {
    if (older[index] > 1) {
      older[index] -= 1;
      short -= 1;
    } else if (older.every((stars) => stars === 1)) break;
  }
  older.forEach((stars) => (bars[5 - stars] += 1));
  return bars;
}

export function Bars({ bars, thick = false }: { bars: number[]; thick?: boolean }) {
  const top = Math.max(...bars, 1);
  return (
    <ul className="space-y-2">
      {bars.map((count, index) => (
        <li key={index} className="flex items-center gap-3 text-sm">
          <span className="w-8 shrink-0 font-semibold text-forest-deep">{5 - index} ★</span>
          <span className={`relative flex-1 overflow-hidden rounded-full bg-forest/[0.08] ${thick ? "h-2.5" : "h-2"}`}>
            <span className={`absolute inset-y-0 left-0 rounded-full ${index >= 2 ? "bg-clay" : "bg-forest"}`} style={{ width: `${count ? Math.max(2, (count / top) * 100) : 0}%` }} />
          </span>
          <span className="w-8 shrink-0 text-right text-forest/70">{count}</span>
        </li>
      ))}
    </ul>
  );
}

function Dropdown({ label: name, value, children, wide = false }: { label: string; value: string; children: (close: () => void) => ReactNode; wide?: boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (event: MouseEvent) => !box.current?.contains(event.target as Node) && setOpen(false);
    const escape = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${name}: ${value}`}
        onClick={() => setOpen((shown) => !shown)}
        className={`flex max-w-[16rem] items-center gap-3 rounded-xl border-2 bg-white px-4 py-2.5 text-sm font-semibold text-forest-deep ${open ? "border-forest-deep" : "border-forest/10"}`}
      >
        <span className="truncate">{value}</span>
        <span aria-hidden className="text-[10px] text-forest/50">
          {open ? "▲" : "▼"}
        </span>
      </button>
      {open && (
        <div className={`absolute right-0 top-12 z-30 rounded-2xl border border-forest/10 bg-white p-2 shadow-xl ${wide ? "w-[min(22rem,calc(100vw-2rem))]" : "w-48"}`}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

/** /studio/reviews */
export default function Reviews() {
  const router = useRouter();
  const params = useSearchParams();
  const data = useReviews();
  const { ready, user, reviews, summary, products } = data;
  const [loaded, setLoaded] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const announced = useRef(false);

  const demo = params.get("demo");
  const pieceId = params.get("piece");
  const q = params.get("q") ?? "";
  const [typed, setTyped] = useState(q);
  const sort = (SORTS.find((item) => item.id === params.get("sort"))?.id ?? "newest") as Sort;
  const piece = products.find((item) => item.id === pieceId);
  const inPiece = piece ? reviews.filter((review) => review.piece === piece.id) : reviews;
  const needs = inPiece.filter((review) => review.needsReply);
  const requested = params.get("tab") as Tab | null;
  const tab: Tab = requested && ["needs", "all", "photos", "low"].includes(requested) ? requested : needs.length ? "needs" : "all";

  useEffect(() => {
    if (ready && !user) router.replace("/studio/login?next=/studio/reviews");
  }, [ready, user, router]);
  useEffect(() => {
    const timer = window.setTimeout(() => setLoaded(true), 600);
    return () => window.clearTimeout(timer);
  }, []);
  // A new review arrives: from the demo, or when Halima's order is paid out here.
  const halimaPaid = data.orders.find((order) => order.id === "FT-20366")?.now === "paid";
  useEffect(() => {
    if (!ready || !user || !summary || announced.current) return;
    if (demo === "new" || halimaPaid) {
      announced.current = true;
      if (!data.findReview("halima-new")) {
        data.arrive("halima-new");
        setToast({ message: "Halima left you 5 stars" });
      }
    }
  }, [ready, user, summary, demo, halimaPaid, data]);
  useEffect(() => setTyped(q), [q]);

  const go = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    next.delete("demo");
    Object.entries(patch).forEach(([key, value]) => (value === null ? next.delete(key) : next.set(key, value)));
    const query = next.toString();
    router.push(`/studio/reviews${query ? `?${query}` : ""}`, { scroll: false });
  };

  const loading = !ready || !loaded || demo === "loading";
  const empty = ready && !summary;
  const term = q.trim().toLowerCase();
  const matches = (review: Review) =>
    [review.text, review.name, review.pieceInfo?.name ?? "", review.answer?.text ?? ""].some((text) => text.toLowerCase().includes(term));

  const counts = {
    needs: needs.length,
    all: piece ? piece.reviews + inPiece.filter((review) => review.arrivedAt).length : summary?.count ?? 0,
    photos: piece ? inPiece.filter((review) => review.photos?.length).length : summary?.withPhotos ?? 0,
    low: inPiece.filter((review) => review.stars <= 3).length,
  };
  const shown = (term ? reviews.filter(matches) : inPiece.filter((review) => (tab === "needs" ? review.needsReply : tab === "photos" ? review.photos?.length : tab === "low" ? review.stars <= 3 : true))).sort(
    (a, b) => (sort === "oldest" ? a.sortKey - b.sortKey : sort === "lowest" ? a.stars - b.stars || b.sortKey - a.sortKey : sort === "highest" ? b.stars - a.stars || b.sortKey - a.sortKey : b.sortKey - a.sortKey),
  );
  const rated = products.filter((item) => item.reviews > 0).sort((a, b) => b.reviews - a.reviews);
  const weak = rated.filter((item) => (item.rating ?? 5) < 4.5);
  const showCards = !term && !piece && tab === "needs" && summary;

  const subtitle = loading
    ? "Only buyers who received an order can review. Reviews can't be edited or removed by you — but you can always reply."
    : empty
      ? "No reviews yet"
      : term
        ? `${shown.length} ${shown.length === 1 ? "review mentions" : "reviews mention"} “${q.trim()}”`
        : piece
          ? `${piece.name} · ${one(piece.rating ?? 0)} ★ from ${counts.all} reviews`
          : showCards
            ? "Only buyers who received an order can review. Reviews can't be edited or removed by you — but you can always reply."
            : `${one(summary!.average)} ★ from ${summary!.count} reviews · ${summary!.buyAgain}% would buy again`;

  const toastNow = (message: string, undo?: () => void) => setToast({ message, undo });

  return (
    <StudioShell>
      <div className="mx-auto max-w-[80rem]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="font-display text-3xl text-forest-deep sm:text-4xl">Reviews</h1>
            <p className="mt-1 text-forest/70">{subtitle}</p>
          </div>
          {!empty && (
            <div className="flex flex-wrap items-center gap-2.5">
              <form
                role="search"
                onSubmit={(event) => {
                  event.preventDefault();
                  go({ q: typed.trim() || null });
                }}
                className={`flex w-full items-center gap-2 rounded-full border-2 bg-white px-4 py-2 sm:w-64 ${q ? "border-forest-deep" : "border-forest/10"}`}
              >
                <span aria-hidden className="h-3 w-3 shrink-0 rounded-full border-2 border-forest/50" />
                <label htmlFor="review-search" className="sr-only">
                  Search reviews
                </label>
                <input
                  id="review-search"
                  type="search"
                  value={typed}
                  placeholder="Search reviews"
                  onChange={(event) => setTyped(event.target.value)}
                  className="min-w-0 flex-1 bg-transparent text-sm text-forest-deep outline-none placeholder:text-forest/45 [&::-webkit-search-cancel-button]:hidden"
                />
                {q && (
                  <button type="button" aria-label="Clear search" onClick={() => go({ q: null })} className="text-forest/50 hover:text-forest">
                    ✕
                  </button>
                )}
              </form>
              <Dropdown label="Piece" value={piece?.name ?? "All pieces"} wide>
                {(close) => (
                  <>
                    <ul role="listbox" aria-label="Piece">
                      {[{ id: "", name: "All pieces", rating: summary?.average, reviews: summary?.count ?? 0 }, ...rated].map((item) => {
                        const on = (pieceId ?? "") === item.id;
                        return (
                          <li key={item.id || "all"}>
                            <button
                              type="button"
                              role="option"
                              aria-selected={on}
                              onClick={() => {
                                go({ piece: item.id || null, tab: null });
                                close();
                              }}
                              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm ${on ? "bg-forest/[0.06]" : "hover:bg-forest/[0.04]"}`}
                            >
                              <span className="flex-1 font-medium text-forest-deep">{item.name}</span>
                              <span className={`font-semibold ${(item.rating ?? 5) < 4.5 ? "text-clay-deep" : "text-forest-deep"}`}>{one(item.rating ?? 0)} ★</span>
                              <span className="w-7 text-right text-forest/55">{item.reviews}</span>
                              <span aria-hidden className={`w-3 text-clay ${on ? "" : "invisible"}`}>
                                ✓
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                    {weak.length > 0 && (
                      <Link href={`/studio/reviews/piece/${weak[0].id}`} className="mt-1 block border-t border-forest/10 px-3 pb-1 pt-3 text-xs text-forest/70 hover:text-clay">
                        {weak.length === 1 ? `${weak[0].name} is below 4.5 — worth a look` : `${weak.length} pieces are below 4.5 — worth a look`} <span aria-hidden>&rarr;</span>
                      </Link>
                    )}
                  </>
                )}
              </Dropdown>
              <Dropdown label="Sort" value={SORTS.find((item) => item.id === sort)!.label}>
                {(close) => (
                  <ul role="listbox" aria-label="Sort">
                    {SORTS.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          role="option"
                          aria-selected={item.id === sort}
                          onClick={() => {
                            go({ sort: item.id === "newest" ? null : item.id });
                            close();
                          }}
                          className={`flex w-full justify-between rounded-xl px-3 py-2 text-left text-sm text-forest-deep ${item.id === sort ? "bg-forest/[0.06] font-semibold" : "hover:bg-forest/[0.04]"}`}
                        >
                          {item.label} {item.id === sort && <span className="text-clay">✓</span>}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </Dropdown>
            </div>
          )}
        </div>

        {loading ? (
          <Skeleton />
        ) : empty ? (
          <section className="mt-5 flex flex-col gap-6 rounded-2xl border border-forest/10 bg-white p-6 sm:flex-row sm:items-center sm:p-9">
            <span aria-hidden className="flex h-36 w-36 shrink-0 items-center justify-center rounded-full bg-sand text-6xl text-clay-soft">
              ★
            </span>
            <div>
              <h2 className="font-display text-2xl text-forest-deep sm:text-3xl">Your first review comes after your first delivery</h2>
              <p className="mt-2 text-forest/70">Buyers are asked to review 3 days after their order arrives. Shops whose buyers saw a progress photo get reviewed twice as often.</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link href="/studio/orders" className={btn.primary}>
                  See my orders
                </Link>
                <Link href="/studio/reviews/rating" className={btn.ghost}>
                  How reviews work
                </Link>
              </div>
            </div>
          </section>
        ) : (
          <>
            {showCards && (
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Link href="/studio/reviews/rating" className="rounded-2xl bg-forest-deep p-5 text-cream hover:bg-forest">
                  <p className={`${label} !text-clay-soft`}>Your rating</p>
                  <p className="mt-1 font-display text-4xl">{one(summary.average)}</p>
                  <StarRow stars={Math.round(summary.average)} size="text-lg" label={`${one(summary.average)} out of 5`} />
                  <p className="mt-2 text-sm text-cream/75">
                    {summary.count} reviews · {summary.buyAgain}% would buy again
                  </p>
                </Link>
                {[
                  ["As described", summary.described],
                  ["On time", summary.onTime],
                  ["Communication", summary.communication],
                ].map(([name, value]) => (
                  <div key={name} className="rounded-2xl border border-forest/10 bg-white p-5">
                    <p className={label}>{name}</p>
                    <p className="mt-1 font-display text-3xl text-forest-deep">{one(value as number)}</p>
                    <span className="mt-3 block h-1.5 overflow-hidden rounded-full bg-forest/[0.08]">
                      <span className="block h-full rounded-full bg-forest" style={{ width: `${((value as number) / 5) * 100}%` }} />
                    </span>
                  </div>
                ))}
              </div>
            )}

            {!term && (
              <div role="tablist" aria-label="Reviews" className="mt-5 flex gap-6 overflow-x-auto border-b border-forest/15">
                {(
                  [
                    ["needs", "Needs a reply"],
                    ["all", "All"],
                    ["photos", "With photos"],
                    ["low", "1–3 stars"],
                  ] as [Tab, string][]
                ).map(([id, name]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={tab === id}
                    onClick={() => go({ tab: id })}
                    className={`-mb-px flex shrink-0 items-center gap-2 border-b-[3px] pb-3 font-semibold ${tab === id ? "border-clay text-forest-deep" : "border-transparent text-forest/55 hover:text-forest"}`}
                  >
                    {name}
                    <span className={`rounded-full px-2 py-0.5 text-xs ${id === "needs" && counts.needs ? "bg-clay text-cream" : "bg-forest/[0.08] text-forest/70"}`}>{counts[id]}</span>
                  </button>
                ))}
              </div>
            )}

            <div className={`mt-4 grid grid-cols-1 gap-5 ${piece && !term ? "xl:grid-cols-[1fr_18rem]" : ""}`}>
              <div className="min-w-0">
                {shown.length === 0 ? (
                  <EmptyTab tab={term ? "search" : tab} piece={piece} total={counts.all} query={q} onAll={() => go({ tab: "all", q: null })} onAllPieces={() => go({ piece: null, tab: null })} />
                ) : tab === "photos" && !term ? (
                  <>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                      {shown.map((review) => {
                        const featured = review.featuredWhere.length > 0;
                        return (
                          <div key={review.id} className="overflow-hidden rounded-2xl border border-forest/10 bg-white">
                            <span className="relative block aspect-[5/4]">
                              <Image src={review.photos![0]} alt={`${review.first}'s photo of ${review.pieceInfo?.name ?? "the piece"}`} fill sizes="(min-width: 1280px) 20vw, 50vw" className="object-cover" />
                              {featured && <span className="absolute left-2.5 top-2.5 rounded-full bg-clay-soft px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-forest-deep">Featured</span>}
                            </span>
                            <div className="p-4">
                              <StarRow stars={review.stars} size="text-sm" />
                              <p className="font-semibold text-forest-deep">{review.name}</p>
                              {featured ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const where = review.featuredWhere;
                                    data.feature(review.id, []);
                                    toastNow(`${review.first}'s photo removed from your shop`, () => data.feature(review.id, where));
                                  }}
                                  className="mt-1 text-sm font-medium text-forest/60 hover:text-clay"
                                >
                                  Remove from shop
                                </button>
                              ) : (
                                <Link href={`/studio/reviews/${review.id}/feature`} className="mt-1 inline-block text-sm font-semibold text-forest-deep hover:text-clay">
                                  Feature on my shop
                                </Link>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <p className="mt-4 rounded-2xl border border-clay/30 bg-clay-wash/50 px-5 py-3 text-sm text-forest/80">
                      Featured photos show at the top of your shop. Buyers agree to this when they add photos to a review.
                    </p>
                  </>
                ) : (
                  <div className="space-y-3">
                    {shown.map((review) => (
                      <ReviewCard key={review.id} review={review} data={data} query={term ? q.trim() : undefined} editing={editing === review.id} onEdit={setEditing} onToast={toastNow} />
                    ))}
                    {tab === "all" && !term && !piece && summary && summary.count > shown.length && (
                      <p className="px-1 pt-1 text-sm text-forest/60">
                        These are your reviews since {shown[shown.length - 1]?.date.replace(/^\w+ /, "")}. The {summary.count - shown.length} older ones are on{" "}
                        <Link href="/creator/fatima-bello-beads" className="font-semibold text-forest-deep hover:text-clay">
                          your shop
                        </Link>
                        . Replies can be changed for 24 hours; after that they&rsquo;re fixed, so buyers can trust what they read.
                      </p>
                    )}
                  </div>
                )}
              </div>
              {piece && !term && (
                <aside className="h-fit rounded-2xl border border-forest/10 bg-white p-5">
                  <div className="flex items-center gap-3">
                    <Thumb src={piece.photos[0]} />
                    <div className="min-w-0">
                      <p className="font-semibold text-forest-deep">{piece.name}</p>
                      <p className="text-xs text-forest/60">
                        ₦{piece.price.toLocaleString("en-NG")} · {piece.sold} sold
                      </p>
                    </div>
                  </div>
                  <div className="mt-4">
                    <Bars bars={pieceBars(piece, reviews)} />
                  </div>
                  <div className="mt-4 grid gap-2">
                    {(piece.rating ?? 5) < 4.5 && (
                      <Link href={`/studio/reviews/piece/${piece.id}`} className={`${btn.primary} !py-2.5 text-sm`}>
                        What would help
                      </Link>
                    )}
                    <Link href={`/studio/products/${piece.id}`} className={`${btn.ghost} !py-2.5 text-sm`}>
                      Back to the piece
                    </Link>
                    <Link href={`/studio/products/${piece.id}/preview`} className={`${btn.ghost} !py-2.5 text-sm`}>
                      See it as a buyer
                    </Link>
                  </div>
                </aside>
              )}
            </div>
          </>
        )}
      </div>
      <Toast message={toast?.message ?? null} action={toast?.undo ? { label: "Undo", onClick: toast.undo } : undefined} onDone={() => setToast(null)} />
    </StudioShell>
  );
}

function EmptyTab({
  tab,
  piece,
  total,
  query,
  onAll,
  onAllPieces,
}: {
  tab: Tab | "search";
  piece?: Piece;
  total: number;
  query: string;
  onAll: () => void;
  onAllPieces: () => void;
}) {
  const short = piece?.name.split(",")[0].toLowerCase();
  const copy =
    tab === "search"
      ? { title: `No reviews mention “${query.trim()}”`, line: "Try a shorter word — searching looks through reviews, buyer names, pieces and your replies." }
      : tab === "low"
        ? { title: `No 1–3 star reviews${piece ? " for this piece" : ""}`, line: piece ? `All ${total} buyers gave the ${short} 4 or 5 stars.` : "Every buyer gave you 4 or 5 stars." }
        : tab === "needs"
          ? { title: "Nothing needs a reply", line: "Every recent and low review has an answer. Replies show on your shop under each review." }
          : tab === "photos"
            ? { title: "No photos yet", line: "Buyers can add photos when they review. The first ones usually come from progress photos you shared." }
            : { title: "No reviews here yet", line: "Reviews show up 3 days after an order is delivered." };
  return (
    <section className="flex flex-col gap-6 rounded-2xl border border-forest/10 bg-white p-6 sm:flex-row sm:items-center">
      <span aria-hidden className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-sage text-4xl text-forest-deep">
        ★
      </span>
      <div>
        <h2 className="font-display text-2xl text-forest-deep">{copy.title}</h2>
        <p className="mt-1 text-forest/70">{copy.line}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={onAll} className={`${btn.ghost} !px-4 !py-2 text-sm`}>
            {tab === "search" ? "Clear search" : `See all ${total} reviews`}
          </button>
          {piece && (
            <button type="button" onClick={onAllPieces} className={`${btn.ghost} !px-4 !py-2 text-sm`}>
              All pieces
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

function Skeleton() {
  return (
    <div aria-hidden className="mt-5">
      <p className="sr-only" role="status">
        Loading reviews
      </p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((key) => (
          <div key={key} className="h-28 animate-pulse space-y-3 rounded-2xl border border-forest/10 bg-white p-5">
            <div className="h-3 w-2/5 rounded bg-sand/80" />
            <div className="h-6 w-1/3 rounded bg-sand/80" />
          </div>
        ))}
      </div>
      <div className="mt-6 flex gap-6 border-b border-forest/15 pb-3">
        {["Needs a reply", "All", "With photos", "1–3 stars"].map((name) => (
          <span key={name} className="text-sm font-semibold text-forest/40">
            {name} –
          </span>
        ))}
      </div>
      {[0, 1].map((key) => (
        <div key={key} className="mt-4 flex animate-pulse gap-4 rounded-2xl border border-forest/10 bg-white p-5">
          <div className="h-16 w-16 rounded-xl bg-sand/80" />
          <div className="flex-1 space-y-2.5">
            <div className="h-3 w-1/3 rounded bg-sand/80" />
            <div className="h-3 w-1/2 rounded bg-sand/80" />
            <div className="h-3 w-11/12 rounded bg-sand/80" />
            <div className="h-3 w-3/4 rounded bg-sand/80" />
          </div>
        </div>
      ))}
    </div>
  );
}
