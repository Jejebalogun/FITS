"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { ParcelGate, ParcelLayout, type LoadedParcel } from "@/components/orders/ParcelPage";
import { extraDays, parcelHref, paidFor } from "@/components/orders/status";
import { Action, Card, Chip, Done, Eyebrow, Facts, Timeline } from "@/components/orders/ui";
import { formatAmount, formatMoney } from "@/data/markets";
import { creatorOf, products, type Product } from "@/data/marketplace";
import { addWorkingDays, pieceName } from "@/lib/cases";
import { blockerFor } from "@/lib/cart";
import { arrivalWindow } from "@/lib/delivery";
import {
  dateOf,
  daysAgo,
  dueWindow,
  formatDay,
  formatWhen,
  formatWindow,
  money,
  parcelTotal,
  refundTo,
  type TrackedOrder,
} from "@/lib/orders";

type PageProps = { orderId: string; slug: string };

// --- Updates from the creator -----------------------------------------------------------

export function UpdatesPage(props: PageProps) {
  return <ParcelGate {...props}>{(view) => <Updates view={view} />}</ParcelGate>;
}

function Updates({ view }: { view: LoadedParcel }) {
  const { order, parcel, now } = view;
  const short = parcel.creator.shortName;
  const base = order.stages[parcel.creator.slug];
  const updates = base && "updates" in base ? [...base.updates].reverse() : [];
  const piece = pieceName(parcel);

  return (
    <ParcelLayout
      view={view}
      crumb="Updates"
      title={`Updates from ${short}`}
      subtitle={
        updates.length
          ? `${updates.length} ${updates.length === 1 ? "update" : "updates"} while your ${piece} is being made`
          : `${short} posts photos here as your ${piece} is made`
      }
    >
      {updates.length === 0 ? (
        <Card>
          <p className="text-lg text-forest/75">
            Nothing yet. Most creators post their first photo within a few days of accepting.
          </p>
        </Card>
      ) : (
        <ul className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
          {updates.map((item, index) => {
            const at = dateOf(order, item.at);
            const ago = daysAgo(at, now);
            return (
              <li key={item.text} className="overflow-hidden rounded-3xl border border-forest/[0.06] bg-white">
                <div aria-hidden className="grid h-64 grid-cols-[2fr_1fr]">
                  {item.tones.slice(0, 2).map((tone) => (
                    <span key={tone} className={tone} />
                  ))}
                </div>
                <div className="p-6">
                  <Eyebrow as="p">
                    {formatDay(at)}
                    {index === 0 && ago !== formatDay(at) && ` · ${ago}`}
                  </Eyebrow>
                  {item.title && <h2 className="mt-2 text-xl font-semibold text-forest">{item.title}</h2>}
                  <p className="mt-1.5 text-forest/80">&ldquo;{item.text}&rdquo;</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <div className="mt-6 flex flex-wrap gap-3">
        <Action href={parcelHref(order, parcel, "messages")}>Message {short}</Action>
        <Action variant="secondary" href={parcelHref(order, parcel)}>
          Back to my order
        </Action>
      </div>
    </ParcelLayout>
  );
}

// --- Agreed to wait ---------------------------------------------------------------------

export function NewDatePage(props: PageProps) {
  return <ParcelGate {...props}>{(view) => <NewDate view={view} />}</ParcelGate>;
}

function NewDate({ view }: { view: LoadedParcel }) {
  const { order, parcel, stage, patch } = view;
  const router = useRouter();
  const short = parcel.creator.shortName;
  const held = money(order, parcelTotal(order, parcel));

  if (stage.kind === "late") {
    return (
      <ParcelLayout view={view} crumb="New date" title={`${short} needs more time`} subtitle="It's your call.">
        <Card>
          <p className="text-lg text-forest/80">
            &ldquo;{stage.reason}&rdquo; The new arrival is{" "}
            <strong className="font-semibold">{formatWindow(order, stage.newWindow)}</strong>, {extraDays(parcel, stage)}{" "}
            days later than promised.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Action onClick={() => patch({ waited: true })}>That&rsquo;s fine, I&rsquo;ll wait</Action>
            <Action variant="secondary" href={parcelHref(order, parcel, "cancel")}>
              Cancel and refund {paidFor(order, parcel)}
            </Action>
          </div>
        </Card>
      </ParcelLayout>
    );
  }

  if (stage.kind !== "making" || !stage.newWindow) {
    return (
      <ParcelLayout view={view} crumb="New date" title="No new date to agree" subtitle={`Your ${pieceName(parcel)} is on schedule.`}>
        <Action href={parcelHref(order, parcel)}>Back to my order</Action>
      </ParcelLayout>
    );
  }

  const base = order.stages[parcel.creator.slug];
  const original = dueWindow(parcel, { ...stage, newWindow: undefined });
  const fresh = formatWindow(order, stage.newWindow);
  return (
    <ParcelLayout
      view={view}
      crumb="New date"
      title="You’ve agreed to the new date"
      subtitle={`We've told ${short} you're happy to wait.`}
      aside={{ status: { text: `New date agreed · ${fresh}`, tone: "clay" } }}
    >
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <div className="space-y-5">
          <Done title={`New arrival: ${fresh}`}>
            {short} knows you&rsquo;re happy to wait, and will keep posting photos as the work goes on.
          </Done>
          <Card>
            <Eyebrow>What changes</Eyebrow>
            <div className="mt-4">
              <Facts
                rows={[
                  {
                    label: "Arrival date",
                    value: (
                      <>
                        <s className="mr-2 font-normal text-forest/45">{formatWindow(order, original)}</s>
                        {fresh}
                      </>
                    ),
                  },
                  { label: `Your ${held}`, value: "Still held by FITS" },
                  { label: "Cancelling", value: "Still free until it ships" },
                ]}
              />
            </div>
          </Card>
        </div>
        <Card>
          <Eyebrow>If it slips again</Eyebrow>
          <p className="mt-3 text-lg text-forest/80">
            We&rsquo;ll tell you straight away, and you can cancel for the full {held} — no questions asked.
          </p>
          <div className="mt-5 grid gap-3">
            <Action href={parcelHref(order, parcel)}>Back to my order</Action>
            <Action variant="secondary" href={parcelHref(order, parcel, "messages")}>
              Message {short}
            </Action>
          </div>
          {base?.kind === "late" && (
            <button
              type="button"
              onClick={() => router.push(parcelHref(order, parcel, "cancel"))}
              className="mt-4 text-sm font-medium text-forest/60 hover:text-forest"
            >
              Changed your mind? Cancel instead
            </button>
          )}
        </Card>
      </div>
    </ParcelLayout>
  );
}

// --- Cancelling ------------------------------------------------------------------------

const CANCEL_REASONS = ["The new date is too late", "I needed it for an event", "I found something else", "Other"];

export function CancelPage(props: PageProps) {
  return <ParcelGate {...props}>{(view) => <Cancel view={view} />}</ParcelGate>;
}

function Cancel({ view }: { view: LoadedParcel }) {
  const { order, parcel, stage, patch } = view;
  const router = useRouter();
  const [reason, setReason] = useState<string | null>(stage.kind === "late" ? CANCEL_REASONS[0] : null);
  const short = parcel.creator.shortName;
  const piece = pieceName(parcel);
  const held = money(order, parcelTotal(order, parcel));
  const others = order.summary.parcels.filter((other) => other.creator.slug !== parcel.creator.slug);

  if (stage.kind === "cancelled" || stage.kind === "declined") {
    return <Refund view={view} />;
  }
  if (stage.kind !== "confirming" && stage.kind !== "late" && stage.kind !== "making") {
    return (
      <ParcelLayout view={view} crumb="Cancel this piece" title={`The ${piece} can't be cancelled now`}>
        <Card>
          <p className="text-lg text-forest/80">
            {stage.kind === "shipped"
              ? "It's already on its way. Once it arrives you can report a problem if it isn't right."
              : "It has already arrived. If something's wrong, report a problem and your money stays held."}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Action href={parcelHref(order, parcel)}>Back to my order</Action>
            <Action variant="secondary" href={`/orders/${order.id}/help`}>
              Help with this order
            </Action>
          </div>
        </Card>
      </ParcelLayout>
    );
  }

  const started = stage.kind !== "confirming";
  if (stage.kind === "making" && !stage.newWindow) {
    return (
      <ParcelLayout view={view} crumb="Cancel this piece" title={`${short} is already making it`}>
        <Card>
          <p className="text-lg text-forest/80">
            Made-to-order pieces can&rsquo;t be cancelled once they&rsquo;re under way and on time — they&rsquo;re
            made for you. If {short} runs late, you&rsquo;ll be asked whether to wait, and can cancel then for
            the full {held}.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Action href={parcelHref(order, parcel, "messages")}>Message {short}</Action>
            <Action variant="secondary" href={parcelHref(order, parcel)}>
              Back to my order
            </Action>
          </div>
        </Card>
      </ParcelLayout>
    );
  }

  return (
    <ParcelLayout view={view} crumb="Cancel this piece" title={`Cancel the ${piece}?`} subtitle="You’ll get back everything you paid for it.">
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <div className="space-y-5">
          <RefundBreakdown order={order} view={view} />
          <Card>
            <Eyebrow>Why are you cancelling? · optional</Eyebrow>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {(started ? CANCEL_REASONS : CANCEL_REASONS.slice(1)).map((item) => (
                <Chip key={item} selected={reason === item} onClick={() => setReason(reason === item ? null : item)}>
                  {item}
                </Chip>
              ))}
            </div>
          </Card>
        </div>
        <Card>
          <h2 className="text-xl font-semibold text-forest">Before you cancel</h2>
          <p className="mt-2 text-forest/80">
            {started
              ? `${short} has already started on it. Cancelling is fine — ${short} offered the new date knowing you could — but will see the reason you choose.`
              : `${short} hasn't accepted yet, so nothing has been made. Cancelling now is free.`}
          </p>
          {others.length > 0 && (
            <p className="mt-4 border-t border-forest/10 pt-4 text-forest/70">
              {others.map((other) => `${other.creator.shortName}'s ${pieceName(other)}`).join(" and ")}{" "}
              {others.length === 1 ? "isn't" : "aren't"} affected.
            </p>
          )}
          <div className="mt-5 grid gap-3">
            <Action
              onClick={() => {
                patch({ cancelledAt: new Date().toISOString(), cancelReason: reason ?? undefined });
                router.push(parcelHref(order, parcel, "cancelled"));
              }}
            >
              Yes, cancel and refund {held}
            </Action>
            <Action
              variant="secondary"
              onClick={() => {
                if (stage.kind === "late") {
                  patch({ waited: true });
                  router.push(parcelHref(order, parcel, "new-date"));
                } else {
                  router.push(parcelHref(order, parcel));
                }
              }}
            >
              Keep waiting
            </Action>
          </div>
        </Card>
      </div>
    </ParcelLayout>
  );
}

function RefundBreakdown({ order, view }: { order: TrackedOrder; view: LoadedParcel }) {
  const { parcel } = view;
  const amount = (value: number) => formatAmount(value, order.market, { cents: true });
  return (
    <Card>
      <Eyebrow>Your refund</Eyebrow>
      <dl className="mt-4 space-y-2.5 text-forest">
        {parcel.lines.map((item) => (
          <div key={item.line.key} className="flex justify-between gap-4">
            <dt>
              {item.product.name}
              {item.line.qty > 1 && ` × ${item.line.qty}`}
            </dt>
            <dd>{amount(item.amount)}</dd>
          </div>
        ))}
        <div className="flex justify-between gap-4">
          <dt>Delivery for this parcel</dt>
          <dd>{amount(parcel.shipping)}</dd>
        </div>
        {parcel.duty > 0 && (
          <div className="flex justify-between gap-4">
            <dt>Import duty and VAT</dt>
            <dd>{amount(parcel.duty)}</dd>
          </div>
        )}
      </dl>
      <div className="mt-5 flex items-baseline justify-between border-t border-forest/10 pt-5">
        <span className="text-xl font-semibold text-forest">Total refund</span>
        <span className="font-display text-3xl text-forest">{money(order, parcelTotal(order, parcel))}</span>
      </div>
      <p className="mt-4 rounded-xl bg-cream px-5 py-3.5 text-forest/80">
        Back to your {order.paidWith} within 3–5 working days.
      </p>
    </Card>
  );
}

// --- Refunded --------------------------------------------------------------------------

export function CancelledPage(props: PageProps) {
  return <ParcelGate {...props}>{(view) => <Refund view={view} />}</ParcelGate>;
}

export function Refund({ view, amount: given }: { view: LoadedParcel; amount?: number }) {
  const { order, parcel, stage, update, now } = view;
  const short = parcel.creator.shortName;

  if (stage.kind !== "cancelled" && stage.kind !== "declined") {
    return (
      <ParcelLayout view={view} crumb="Refund" title="Nothing has been refunded" subtitle={`This ${pieceName(parcel)} is still part of your order.`}>
        <Action href={parcelHref(order, parcel)}>Back to my order</Action>
      </ParcelLayout>
    );
  }

  const amount = given ?? parcelTotal(order, parcel);
  const sent = dateOf(order, stage.at);
  const lands = addWorkingDays(sent, 5);
  const landed = now > lands;
  const where = refundTo(order.paidWith);
  const why =
    stage.kind === "declined"
      ? stage.message
        ? `${short} couldn't make it: “${stage.message}”`
        : `${short} didn't accept it within 48 hours, so it was refunded automatically.`
      : stage.caseId
        ? `Case ${stage.caseId} was settled with a full refund.`
        : update.cancelReason
          ? `You cancelled it: ${update.cancelReason.toLowerCase()}.`
          : "You cancelled it.";

  return (
    <ParcelLayout
      view={view}
      crumb={stage.kind === "declined" ? "Refunded" : "Cancelled"}
      title={`${money(order, amount)} ${landed ? "has come back" : "is on its way back"}`}
      subtitle={`Refunds take 3–5 working days to reach your ${order.paidWith}.`}
      aside={{
        status: { text: "Cancelled · refunded", tone: "clay" },
        heldLabel: "Refunded",
        heldValue: money(order, amount),
        money: {
          title: "Nothing else to do",
          body: `We'll email you when the refund lands. ${short} has been told why.`,
        },
      }}
    >
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <Card>
          <Eyebrow>Your refund</Eyebrow>
          <p className="mt-3 text-forest/70">{why}</p>
          <Timeline
            className="mt-5"
            steps={[
              { title: "Refund sent", sub: formatWhen(sent, now), state: "done" },
              {
                title: "Your bank processes it",
                sub: "Usually 1–4 working days",
                state: landed ? "done" : "current",
              },
              {
                title: where.replace(/^./, (letter) => letter.toUpperCase()),
                sub: `${landed ? "Landed" : "By"} ${formatDay(lands, true)}`,
                state: landed ? "done" : "upcoming",
              },
            ]}
          />
        </Card>
        <Card>
          <Similar order={order} product={parcel.lines[0].product} />
          <Action variant="secondary" href="/account/orders" className="mt-6">
            Back to my purchases
          </Action>
        </Card>
      </div>
    </ParcelLayout>
  );
}

/** Three ready-to-ship pieces from the same craft, to replace what was refunded. */
function Similar({ product, order }: { product: Product; order: TrackedOrder }) {
  const ready = (item: Product) => item.id !== product.id && !item.delivery && !blockerFor(item, order.market);
  const same = products.filter((item) => ready(item) && item.category === product.category);
  const picks = [...same, ...products.filter((item) => ready(item) && !same.includes(item))].slice(0, 3);
  if (picks.length === 0) return null;

  return (
    <>
      <Eyebrow>Ready to ship instead</Eyebrow>
      <ul className="mt-4 grid gap-3 sm:grid-cols-3">
        {picks.map((item) => {
          const window = arrivalWindow(item, creatorOf(item));
          return (
            <li key={item.id}>
              <Link href={`/product/${item.id}`} className="group block">
                <span
                  aria-hidden
                  className={`block aspect-square rounded-xl ${item.tone} transition-opacity group-hover:opacity-90`}
                />
                <span className="mt-2 block font-semibold text-forest group-hover:text-clay-deep">{item.name}</span>
                <span className="block text-sm text-forest/60">
                  {formatMoney(item.priceGBP, order.market)} · arrives in {window.minDays}–{window.maxDays} days
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
