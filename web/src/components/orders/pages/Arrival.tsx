"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useShopper, type ParcelReview, type ReviewAspects } from "@/components/marketplace/ShopperProvider";
import {
  AccountFrame,
  PageTitle,
  ParcelGate,
  ParcelLayout,
  type LoadedParcel,
} from "@/components/orders/ParcelPage";
import { autoConfirmOn, parcelHref } from "@/components/orders/status";
import { Action, Card, Eyebrow, Note, PhotoPicker, StarInput, StarRow } from "@/components/orders/ui";
import { formatAmount } from "@/data/markets";
import { products } from "@/data/marketplace";
import { pieceName } from "@/lib/cases";
import { priceCart } from "@/lib/cart";
import { arrivalWindow, formatDateWindow, useToday } from "@/lib/delivery";
import { dateOf, daysAgo, formatDay, isCustom, money, parcelTotal } from "@/lib/orders";

type PageProps = { orderId: string; slug: string };

// --- Did it arrive as described? -----------------------------------------------------------

export function ConfirmPage(props: PageProps) {
  return (
    <ParcelGate {...props} framed>
      {(view) => (
        <AccountFrame>
          <Confirm view={view} />
        </AccountFrame>
      )}
    </ParcelGate>
  );
}

function Confirm({ view }: { view: LoadedParcel }) {
  const { order, parcel, stage, patch, now } = view;
  const router = useRouter();
  const short = parcel.creator.shortName;
  const first = parcel.lines[0].product;
  const held = money(order, parcelTotal(order, parcel));
  const crumbs = [
    { label: "My purchases", href: "/account/orders" },
    { label: `Confirm ${order.id}` },
  ];

  if (stage.kind !== "delivered") {
    return (
      <>
        <PageTitle crumbs={crumbs} title="Nothing to confirm" />
        <Card className="mt-7 max-w-3xl">
          <p className="text-lg text-forest/80">
            {stage.kind === "confirmed"
              ? `You've already confirmed the ${pieceName(parcel)} arrived, and ${short} has been paid.`
              : stage.kind === "problem"
                ? "A problem is open on this piece, so it can't be confirmed until that's sorted."
                : `The ${pieceName(parcel)} hasn't been delivered yet.`}
          </p>
          <Action href={parcelHref(order, parcel)} className="mt-5">
            Back to my order
          </Action>
        </Card>
      </>
    );
  }

  const delivered = dateOf(order, stage.milestones.delivered!);
  const auto = autoConfirmOn(order, stage);
  return (
    <>
      <PageTitle crumbs={crumbs} />
      <Card className="mt-4 max-w-4xl">
        <div className="flex items-center gap-5 border-b border-forest/10 pb-6">
          <span aria-hidden className={`h-20 w-20 shrink-0 rounded-xl ${first.tone}`} />
          <div className="min-w-0">
            <p className="text-xl font-semibold text-forest">{first.name}</p>
            <p className="text-forest/65">
              {parcel.creator.name} · delivered {daysAgo(delivered, now) === "today" ? "today" : formatDay(delivered)} ·{" "}
              {held} held by FITS
            </p>
          </div>
        </div>
        <h1 className="mt-6 font-display text-4xl text-forest">Did it arrive as described?</h1>
        <ul className="mt-4 space-y-2.5 text-lg text-forest/85">
          <li className="flex gap-3">
            <span aria-hidden className="text-forest">✓</span>
            {held} is released to {parcel.creator.name} within 24 hours
          </li>
          <li className="flex gap-3">
            <span aria-hidden className="text-forest">✓</span>
            You can review the {pieceName(parcel)} and the creator
          </li>
          <li className="flex gap-3">
            <span aria-hidden className="font-bold text-clay-deep">!</span>
            The payment can&rsquo;t be held again after this — for a fault that shows up later, contact FITS
            support
          </li>
        </ul>
        <div className="mt-7 flex flex-wrap gap-3">
          <Action
            onClick={() => {
              patch({ confirmedAt: new Date().toISOString() });
              router.push(parcelHref(order, parcel, "review"));
            }}
          >
            Yes, it arrived as described
          </Action>
          <Action variant="secondary" href={parcelHref(order, parcel, "problem")}>
            Actually, there&rsquo;s a problem
          </Action>
        </div>
      </Card>
      {auto && <p className="mt-5 text-forest/60">If you do nothing, it confirms itself on {formatDay(auto)}.</p>}
    </>
  );
}

// --- Review ------------------------------------------------------------------------------

const WORDS = ["", "Poor", "Not great", "OK", "Really good", "Excellent"];

export function ReviewPage({ stars, ...props }: PageProps & { stars?: number }) {
  return <ParcelGate {...props}>{(view) => <Review view={view} stars={stars} />}</ParcelGate>;
}

function Review({ view, stars }: { view: LoadedParcel; stars?: number }) {
  const { order, parcel, stage, update } = view;
  const [editing, setEditing] = useState(false);
  const piece = pieceName(parcel);

  if (stage.kind === "delivered") {
    return (
      <ParcelLayout view={view} crumb="Review" title={`How did the ${piece} turn out?`} subtitle="Only buyers who received a piece can review it.">
        <Card>
          <p className="text-lg text-forest/80">
            Confirm it arrived as described first — that pays {parcel.creator.shortName}, and then you can review.
          </p>
          <Action href={parcelHref(order, parcel, "confirm")} className="mt-5">
            Confirm it arrived
          </Action>
        </Card>
      </ParcelLayout>
    );
  }
  if (stage.kind !== "confirmed") {
    return (
      <ParcelLayout view={view} crumb="Review" title="Not ready for a review yet" subtitle="Reviews open once a piece has arrived and you've confirmed it.">
        <Action href={parcelHref(order, parcel)}>Back to my order</Action>
      </ParcelLayout>
    );
  }

  if (update.review && !editing) return <Posted view={view} review={update.review} onEdit={() => setEditing(true)} />;
  if (stage.review && !update.review) return <Posted view={view} review={stage.review} />;
  return (
    <ReviewForm
      view={view}
      initial={update.review ?? (stars ? { stars, text: "" } : undefined)}
      onPosted={() => setEditing(false)}
    />
  );
}

function ReviewForm({
  view,
  initial,
  onPosted,
}: {
  view: LoadedParcel;
  initial?: ParcelReview;
  onPosted: () => void;
}) {
  const { order, parcel, stage, patch } = view;
  const custom = isCustom(parcel);
  const [stars, setStars] = useState(initial?.stars ?? 0);
  const [aspects, setAspects] = useState<ReviewAspects>(
    initial?.aspects ?? { fit: 0, quality: 0, communication: 0, onTime: 0 },
  );
  const [title, setTitle] = useState(initial?.title ?? "");
  const [text, setText] = useState(initial?.text ?? "");
  const [photos, setPhotos] = useState(initial?.photos ?? 0);
  const [tried, setTried] = useState(false);
  const piece = pieceName(parcel);
  const short = parcel.creator.shortName;
  const delivered = stage.milestones.delivered ? formatDay(dateOf(order, stage.milestones.delivered)) : null;
  const shownAs = `${order.name.split(" ")[0]}, ${order.address.split(",").slice(-1)[0].trim().split(" ")[0]}`;

  const rows: { key: keyof ReviewAspects; label: string }[] = [
    { key: "fit", label: custom ? "Fit to my measurements" : "Matches the listing" },
    { key: "quality", label: "Quality of the piece" },
    { key: "communication", label: "Communication" },
    { key: "onTime", label: "Arrived on time" },
  ];

  return (
    <ParcelLayout
      view={view}
      crumb="Review"
      title={`How did the ${piece} turn out?`}
      subtitle="Only buyers who received a piece can review it."
      aside={{
        status: { text: delivered ? `Delivered ${delivered}` : "Delivered", tone: "forest" },
        heldLabel: "You paid",
        money: { title: "Reviews matter here", body: "Buyers trust a creator they've never met because of reviews like yours." },
      }}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setTried(true);
          if (!stars) return;
          patch({
            review: {
              stars,
              aspects,
              title: title.trim(),
              text: text.trim(),
              photos,
              at: new Date().toISOString(),
            },
          });
          onPosted();
          window.scrollTo({ top: 0 });
        }}
        className="grid items-start gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]"
      >
        <Card>
          <Eyebrow>Overall</Eyebrow>
          <div className="mt-3">
            <StarInput value={stars} onChange={setStars} label="Overall rating" size="text-5xl" />
          </div>
          <p className={`mt-2 ${tried && !stars ? "font-medium text-clay-deep" : "text-forest/70"}`} aria-live="polite">
            {stars ? `${stars} out of 5 · “${WORDS[stars]}”` : tried ? "Pick a star rating to post" : "Tap a star"}
          </p>
          <ul className="mt-6 space-y-5 border-t border-forest/10 pt-6">
            {rows.map((row) => (
              <li key={row.key} className="flex items-center justify-between gap-4">
                <span className="text-forest">{row.label}</span>
                <StarInput
                  value={aspects[row.key]}
                  onChange={(value) => setAspects((current) => ({ ...current, [row.key]: value }))}
                  label={row.label}
                />
              </li>
            ))}
          </ul>
        </Card>
        <div className="space-y-5">
          <Card>
            <Eyebrow>Your review</Eyebrow>
            <label className="mt-4 block">
              <span className="sr-only">Headline</span>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={80}
                placeholder="Sum it up in a line"
                className="h-14 w-full rounded-xl border border-forest/15 px-5 font-semibold text-forest outline-none focus:border-2 focus:border-forest"
              />
            </label>
            <label className="mt-3 block">
              <span className="sr-only">Review</span>
              <textarea
                value={text}
                onChange={(event) => setText(event.target.value)}
                rows={5}
                maxLength={1000}
                placeholder={`What should the next buyer know about the ${piece}${custom ? " and the fit" : ""}?`}
                className="w-full rounded-xl border border-forest/15 px-5 py-4 text-forest outline-none focus:border-2 focus:border-forest"
              />
            </label>
          </Card>
          <Card>
            <Eyebrow>Photos · optional</Eyebrow>
            <div className="mt-4">
              <PhotoPicker max={4} count={photos} onCount={setPhotos} existing={[parcel.lines[0].product.tone]} label="" />
            </div>
          </Card>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <Action type="submit">{initial?.at ? "Update review" : "Post review"}</Action>
            <p className="text-forest/60">Shown as &ldquo;{shownAs} · verified buyer&rdquo; on {short}&rsquo;s shop</p>
          </div>
        </div>
      </form>
    </ParcelLayout>
  );
}

function Posted({ view, review, onEdit }: { view: LoadedParcel; review: ParcelReview; onEdit?: () => void }) {
  const { order, parcel, stage } = view;
  const shopper = useShopper();
  const creator = parcel.creator;
  const following = shopper.isFollowing(creator.slug);
  const piece = pieceName(parcel);
  const theirs = products.filter((item) => item.creator === creator.name).slice(0, 3);
  const delivered = stage.milestones.delivered ? formatDay(dateOf(order, stage.milestones.delivered)) : null;
  const a = review.aspects;
  const town = order.address.split(",").slice(-1)[0].trim().split(" ")[0];

  return (
    <ParcelLayout
      view={view}
      crumb="Review"
      title="Thanks — your review is live"
      subtitle={`It's on ${creator.shortName}'s shop and on the ${piece}'s page.`}
      aside={{
        status: { text: delivered ? `Delivered ${delivered}` : "Complete", tone: "forest" },
        heldLabel: "You paid",
        money: {
          title: `${creator.shortName} has been paid`,
          body: "The payout has gone out. Thanks for helping other buyers.",
        },
      }}
    >
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <div>
          <Eyebrow>How it looks on {creator.shortName}&rsquo;s shop</Eyebrow>
          <Card className="mt-3">
            <div className="flex items-center justify-between gap-3">
              <StarRow stars={review.stars} size="text-2xl" />
              <span className="text-forest/55">{review.at ? daysAgo(new Date(review.at), view.now).replace(/^./, (c) => c.toUpperCase()) : ""}</span>
            </div>
            {review.title && <h2 className="mt-3 text-xl font-semibold text-forest">{review.title}</h2>}
            {review.text && <p className="mt-2 text-lg text-forest/85">{review.text}</p>}
            {review.photos ? (
              <div aria-hidden className="mt-4 flex gap-2.5">
                {Array.from({ length: review.photos }, (_, index) => (
                  <span key={index} className={`h-28 w-28 rounded-xl ${parcel.lines[0].product.tone}`} />
                ))}
              </div>
            ) : null}
            <div className="mt-5 border-t border-forest/10 pt-4">
              <p className="flex flex-wrap items-center gap-2.5 text-forest">
                <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-full bg-moss font-semibold text-forest-deep">
                  {order.name.charAt(0)}
                </span>
                {order.name.split(" ")[0]} · {town}
                <span className="rounded-full bg-sage px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide">
                  Verified buyer
                </span>
              </p>
              {a && a.fit + a.quality + a.communication + a.onTime > 0 && (
                <p className="mt-2 text-sm text-forest/60">
                  {[
                    a.fit && `Fit ${a.fit}`,
                    a.quality && `Quality ${a.quality}`,
                    a.communication && `Communication ${a.communication}`,
                    a.onTime && `On time ${a.onTime}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}
            </div>
          </Card>
          <p className="mt-3 text-forest/60">
            {onEdit ? (
              <>
                You can{" "}
                <button type="button" onClick={onEdit} className="font-medium text-clay hover:text-clay-deep">
                  edit it
                </button>{" "}
                any time from My purchases.
              </>
            ) : (
              "Thanks for reviewing."
            )}
          </p>
        </div>
        <Card>
          <div className="flex items-center gap-4">
            <span aria-hidden className={`h-14 w-14 shrink-0 rounded-full ${creator.tone}`} />
            <div>
              <p className="text-lg font-semibold text-forest">
                {creator.name}
                {creator.verified && " ✓"}
              </p>
              <p className="text-forest/60">
                {creator.pieceCount} pieces · {creator.followers >= 1000 ? `${(creator.followers / 1000).toFixed(1)}k` : creator.followers} followers
              </p>
            </div>
          </div>
          <p className="mt-4 text-forest/80">Follow {creator.shortName} to see new pieces in your feed.</p>
          {theirs.length > 0 && (
            <div aria-hidden className="mt-4 grid grid-cols-3 gap-2.5">
              {theirs.map((item) => (
                <span key={item.id} className={`aspect-square rounded-xl ${item.tone}`} />
              ))}
            </div>
          )}
          <div className="mt-5 grid grid-cols-2 gap-3">
            <Action variant={following ? "secondary" : "primary"} onClick={() => shopper.toggleFollow(creator.slug)}>
              {following ? "Following ✓" : `Follow ${creator.shortName}`}
            </Action>
            <Action variant="secondary" href={`/creator/${creator.slug}`}>
              Visit shop
            </Action>
          </div>
        </Card>
      </div>
    </ParcelLayout>
  );
}

// --- Order again -------------------------------------------------------------------------

export function AgainPage(props: PageProps) {
  return (
    <ParcelGate {...props} framed>
      {(view) => (
        <AccountFrame>
          <Again view={view} />
        </AccountFrame>
      )}
    </ParcelGate>
  );
}

const FIELD_NAMES = { bust: "bust", waist: "waist", hips: "hips", length: "length" } as const;

function Again({ view }: { view: LoadedParcel }) {
  const { order, parcel, stage } = view;
  const router = useRouter();
  const shopper = useShopper();
  const today = useToday();
  const item = parcel.lines[0];
  const { product, line } = item;
  const creator = parcel.creator;
  const market = order.market;

  // Measurements go with the buyer: use the saved ones if they've changed.
  const saved = shopper.measurements;
  const changes =
    line.measurements && saved
      ? (Object.keys(FIELD_NAMES) as (keyof typeof FIELD_NAMES)[]).filter(
          (field) => saved[field] && saved[field] !== line.measurements![field],
        )
      : [];
  const measurements = line.measurements ? (saved ?? line.measurements) : null;

  const nextLine = { productId: product.id, size: line.size, measurements, colour: line.colour, note: line.note };
  const quote = priceCart([{ ...nextLine, key: "again", qty: 1 }], market);
  const quoted = quote.parcels[0];
  const price = quoted?.lines[0]?.amount ?? 0;
  const paidThen = item.amount / line.qty;
  const diff = price - paidThen;
  const blocked = quoted?.lines[0]?.blocker;
  const window = arrivalWindow(product, creator);
  const placed = order.placedAt.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const month = order.placedAt.toLocaleDateString("en-GB", { month: "long" });
  const rated = stage.kind === "confirmed" ? (stage.review ?? view.update.review) : undefined;

  const rows: { label: string; value: string }[] = [
    ...(line.size ? [{ label: "Size", value: line.size }] : []),
    ...(line.colour ? [{ label: "Colour", value: line.colour }] : []),
    ...(measurements
      ? [{ label: "Measurements", value: changes.length ? "Yours — updated since your last order" : "Yours, as last time" }]
      : []),
    ...(line.note ? [{ label: `Note to ${creator.shortName}`, value: `“${line.note}”` }] : []),
  ];

  return (
    <>
      <PageTitle crumbs={[{ label: "My purchases", href: "/account/orders" }, { label: "Order again" }]} />
      <div className="mt-4 grid gap-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <div>
          <span aria-hidden className={`block aspect-[4/5] w-full rounded-3xl ${product.tone}`} />
          <p className="mt-3 text-forest/65">
            You ordered this on {placed}
            {rated && (
              <>
                {" "}
                · rated <StarRow stars={rated.stars} size="text-base" />
              </>
            )}
          </p>
        </div>
        <div className="min-w-0">
          <Eyebrow tone="clay" as="p">
            {creator.name} · {creator.city}, {creator.country}
          </Eyebrow>
          <h1 className="mt-2 font-display text-4xl text-forest sm:text-5xl">{product.name}</h1>
          <p className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <span className="font-display text-4xl text-forest">{formatAmount(price, market)}</span>
            {Math.abs(diff) >= 1 && (
              <span className="text-lg text-clay-deep">
                {formatAmount(Math.abs(Math.round(diff)), market)} {diff > 0 ? "more" : "less"} than you paid in {month}
              </span>
            )}
          </p>

          {rows.length > 0 && (
            <Card className="mt-6">
              <Eyebrow>Same as last time</Eyebrow>
              <dl className="mt-4 space-y-3">
                {rows.map((row) => (
                  <div key={row.label} className="grid grid-cols-[9rem_1fr_auto] gap-4">
                    <dt className="text-forest/65">{row.label}</dt>
                    <dd className="font-medium text-forest">{row.value}</dd>
                    <dd>
                      <Link href={`/product/${product.id}`} className="text-forest/70 hover:text-forest">
                        Change<span className="sr-only"> {row.label.toLowerCase()}</span>
                      </Link>
                    </dd>
                  </div>
                ))}
              </dl>
            </Card>
          )}

          {changes.length > 0 && saved && (
            <Note className="mt-5 border border-clay/30 !bg-clay-wash/50">
              <strong className="font-semibold text-forest">
                Your {changes.map((field) => FIELD_NAMES[field]).join(" and ")} changed
                {changes.length === 1 &&
                  ` from ${line.measurements![changes[0]]} to ${saved[changes[0]]} ${saved.unit}`}
                .
              </strong>{" "}
              {creator.shortName} will use the new {changes.length === 1 ? "one" : "ones"} unless you change it.
            </Note>
          )}

          {blocked ? (
            <Note className="mt-6">
              {blocked === "sold-out"
                ? "This piece is sold out right now."
                : blocked === "no-delivery"
                  ? `${creator.shortName} doesn't ship this piece to ${market.placeName}.`
                  : `${creator.shortName}'s shop isn't taking orders right now.`}{" "}
              <Link href={`/creator/${creator.slug}`} className="font-medium text-clay hover:text-clay-deep">
                See {creator.shortName}&rsquo;s other pieces
              </Link>
            </Note>
          ) : (
            <>
              <div className="mt-6 flex flex-wrap justify-between gap-3 text-lg text-forest/80">
                <p>
                  {product.delivery ? "Made to order" : "Ready to ship"}
                  {today && ` · arrives ${formatDateWindow(window, today)}`}
                </p>
                <p>
                  Delivery {formatAmount(quoted?.shipping ?? 0, market)}
                  {quoted && quoted.duty > 0 && ` · duty ${formatAmount(quoted.duty, market, { cents: true })}`}
                </p>
              </div>
              <div className="mt-5 flex flex-wrap gap-3">
                <Action
                  onClick={() => {
                    shopper.addToCart(nextLine);
                    router.push("/cart");
                  }}
                >
                  Add to cart — {formatAmount(quote.total, market, { cents: !Number.isInteger(quote.total) })}
                </Action>
                <Action variant="secondary" href={`/product/${product.id}`}>
                  See the piece page
                </Action>
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
