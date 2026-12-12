"use client";

import Link from "next/link";
import { useState } from "react";

import {
  AccountFrame,
  MoneyCard,
  PageTitle,
  ParcelGate,
  type LoadedParcel,
} from "@/components/orders/ParcelPage";
import {
  autoConfirmOn,
  extraDays,
  lateAnswerBy,
  listStatus,
  paidFor,
  parcelHref,
  phaseOf,
  refundShort,
  trackerChip,
} from "@/components/orders/status";
import { Action, Card, Eyebrow, Timeline, copyText, type TimelineStep } from "@/components/orders/ui";
import type { Stage } from "@/data/orders";
import { pieceName } from "@/lib/cases";
import {
  ACCEPT_HOURS,
  dateOf,
  daysAgo,
  dueWindow,
  formatDay,
  formatWhen,
  formatWindow,
  isCustom,
  isMadeToOrder,
  money,
  parcelTotal,
} from "@/lib/orders";

const DAY_MS = 86_400_000;

export default function ParcelTracker({ orderId, slug }: { orderId: string; slug: string }) {
  return (
    <ParcelGate orderId={orderId} slug={slug} framed>
      {(view) => (
        <AccountFrame>
          <Tracker view={view} />
        </AccountFrame>
      )}
    </ParcelGate>
  );
}

function Tracker({ view }: { view: LoadedParcel }) {
  const { order, parcel, stage } = view;
  const first = parcel.lines[0];
  const more = parcel.lines.length - 1;
  const multi = order.summary.parcels.length > 1;
  const crumbs = [
    { label: "My purchases", href: "/account/orders" },
    multi
      ? { label: `Order ${order.id}`, href: `/orders/${order.id}` }
      : { label: stage.kind === "shipped" ? `Parcel ${order.id}` : `Order ${order.id}` },
    ...(multi ? [{ label: `From ${parcel.creator.shortName}` }] : []),
  ];
  const window = formatWindow(order, dueWindow(parcel, stage));
  const subtitle =
    stage.kind === "shipped"
      ? `${parcel.creator.name} · shipped with DHL Express`
      : stage.kind === "declined" || stage.kind === "cancelled"
        ? `From ${parcel.creator.name} · refunded`
        : stage.kind === "delivered" || stage.kind === "confirmed" || stage.kind === "problem"
          ? `From ${parcel.creator.name} · delivered ${stage.milestones.delivered ? formatDay(dateOf(order, stage.milestones.delivered)) : ""}`
          : `From ${parcel.creator.name} · arrives ${window}`;

  return (
    <>
      <PageTitle
        crumbs={crumbs}
        title={
          <>
            {first.product.name}
            {more > 0 && <span className="font-sans text-2xl font-normal text-forest/60"> + {more} more</span>}
          </>
        }
        subtitle={subtitle}
        chip={trackerChip(view)}
        chipTone={listStatus(view).tone}
      />
      {stage.kind === "shipped" ? <Shipped view={view} stage={stage} /> : <Journey view={view} />}
    </>
  );
}

// --- Before it ships, and after it lands: one line of steps ---------------------------

function Journey({ view }: { view: LoadedParcel }) {
  const { order, parcel, stage, now } = view;
  const short = parcel.creator.shortName;
  const made = isMadeToOrder(parcel);
  const m = stage.milestones;
  const due = dueWindow(parcel, stage);
  const held = money(order, parcelTotal(order, parcel));
  const day = (stamp?: { day: number; time?: string }) => (stamp ? formatDay(dateOf(order, stamp)) : undefined);
  const latest = "updates" in stage ? stage.updates[stage.updates.length - 1] : undefined;
  const shipBy = new Date(order.placedOn.getTime() + Math.max(1, due.minDays - parcel.creator.transitDays.minDays) * DAY_MS);

  const reached = {
    confirming: 1,
    packing: 2,
    making: 2,
    late: 2,
    shipped: 3,
    delivered: 4,
    problem: 4,
    confirmed: 5,
    declined: 1,
    cancelled: m.accepted ? 2 : 1,
  }[stage.kind];
  const state = (index: number): TimelineStep["state"] =>
    index < reached ? "done" : index === reached ? "current" : "upcoming";

  const line = parcel.lines[0].line;
  const steps: TimelineStep[] = [
    {
      title: "Ordered and paid",
      when: formatDay(order.placedAt),
      sub:
        stage.kind === "declined" || stage.kind === "cancelled"
          ? `${held} was refunded ${refundShort(order.paidWith)}.`
          : `${held} is held by FITS. ${short} is paid only after you confirm it arrived.`,
      state: "done",
    },
    stage.kind === "confirming"
      ? {
          title: `Waiting for ${short} to accept`,
          when: `${Math.max(1, Math.ceil(ACCEPT_HOURS - (now.getTime() - order.placedAt.getTime()) / 3_600_000))} hours left`,
          sub: (
            <>
              {isCustom(parcel)
                ? `${short} checks your measurements first. Nothing is made until it's accepted.`
                : `${short} confirms it's in stock, then FITS books the courier.`}{" "}
              If it isn&rsquo;t accepted in {ACCEPT_HOURS} hours, you&rsquo;re refunded automatically.{" "}
              <Link href={parcelHref(order, parcel, "cancel")} className="font-medium text-clay hover:text-clay-deep">
                Cancel — it&rsquo;s free until then
              </Link>
            </>
          ),
          state: "current",
        }
      : {
          title: stage.kind === "declined" ? `${short} couldn't take it` : `${short} accepted`,
          when: day(m.accepted) ?? (stage.kind === "declined" ? day(stage.at) : undefined),
          sub:
            stage.kind === "declined"
              ? stage.message
                ? `“${stage.message}”`
                : `${short} didn't reply within ${ACCEPT_HOURS} hours.`
              : line.measurements
                ? "Made to your saved measurements."
                : [line.size && `Size ${line.size}`, line.colour].filter(Boolean).join(" · ") || undefined,
          state: stage.kind === "declined" ? "current" : "done",
        },
    {
      title: made ? "Being made" : "Packed",
      when:
        stage.kind === "making" || stage.kind === "late"
          ? m.accepted
            ? `since ${day(m.accepted)}`
            : undefined
          : stage.kind === "packing"
            ? `pickup ${day(stage.pickup.at)}`
            : day(m.done),
      state: state(2),
      sub:
        stage.kind === "packing"
          ? `FITS has booked DHL to collect from ${short} in ${parcel.creator.city}, ${stage.pickup.window}.`
          : undefined,
      children:
        stage.kind === "late" ? (
          <LateChoice view={view} stage={stage} />
        ) : latest && (stage.kind === "making" || reached === 2) ? (
          <div className="mt-3">
            <div aria-hidden className="flex gap-2.5">
              {latest.tones.slice(0, 2).map((tone, index) => (
                <span key={index} className={`h-32 w-36 rounded-xl ${tone}`} />
              ))}
            </div>
            <p className="mt-3 text-forest/85">
              &ldquo;{latest.text}&rdquo; — {short}, {formatDay(dateOf(order, latest.at))}
            </p>
            {"updates" in stage && stage.updates.length > 1 && (
              <Link
                href={parcelHref(order, parcel, "updates")}
                className="mt-2 inline-block font-medium text-clay hover:text-clay-deep"
              >
                All {stage.updates.length} updates →
              </Link>
            )}
          </div>
        ) : undefined,
    },
    {
      title: "Shipped",
      when: m.shipped ? day(m.shipped) : reached < 3 ? `expected ${formatDay(shipBy)}` : undefined,
      state: state(3),
    },
    {
      title: "Delivered",
      when: m.delivered ? day(m.delivered) : formatWindow(order, due),
      state: stage.kind === "delivered" || stage.kind === "problem" ? "current" : state(4),
    },
  ];

  const refunded = stage.kind === "declined" || stage.kind === "cancelled";
  const visible = refunded ? steps.slice(0, 2) : steps;

  return (
    <div className="mt-7 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_25rem]">
      <div className="space-y-5">
        <Card>
          <Timeline steps={visible} />
        </Card>
        <NextStep view={view} />
      </div>
      <Sidebar view={view} />
    </div>
  );
}

function LateChoice({ view, stage }: { view: LoadedParcel; stage: Extract<Stage, { kind: "late" }> }) {
  const { order, parcel, patch } = view;
  const short = parcel.creator.shortName;
  const extra = extraDays(parcel, stage);
  const original = dueWindow(parcel, { ...stage, kind: "confirming" });
  return (
    <section className="mt-3 rounded-2xl border border-clay/40 bg-clay-wash/30 p-5">
      <h3 className="text-lg font-semibold text-forest">
        {short} needs {extra} more {extra === 1 ? "day" : "days"}
      </h3>
      <p className="mt-1 text-forest/80">
        &ldquo;{stage.reason}&rdquo; New arrival:{" "}
        <strong className="font-semibold">{formatWindow(order, stage.newWindow)}</strong>, instead of{" "}
        {formatWindow(order, original)}. It&rsquo;s your call.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Action href={parcelHref(order, parcel, "new-date")} onClick={() => patch({ waited: true })}>
          That&rsquo;s fine, I&rsquo;ll wait
        </Action>
        <Action variant="secondary" href={parcelHref(order, parcel, "cancel")}>
          Cancel and refund {paidFor(order, parcel)}
        </Action>
      </div>
      <p className="mt-3 text-sm text-forest/60">
        If you don&rsquo;t choose by {formatDay(lateAnswerBy(order, stage))}, we&rsquo;ll take it you&rsquo;re happy to wait.
      </p>
    </section>
  );
}

/** What's next for a parcel that has landed, or been refunded. */
function NextStep({ view }: { view: LoadedParcel }) {
  const { order, parcel, stage } = view;
  const short = parcel.creator.shortName;
  const piece = pieceName(parcel);

  switch (stage.kind) {
    case "delivered": {
      const auto = autoConfirmOn(order, stage);
      return (
        <Card className="border-2 border-clay/50">
          <h2 className="text-xl font-semibold text-forest">Did it arrive as described?</h2>
          <p className="mt-1 text-forest/75">
            Confirming pays {short}. If something&rsquo;s wrong, tell us first — your money stays held.
            {auto && ` It confirms itself on ${formatDay(auto)}.`}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Action href={parcelHref(order, parcel, "confirm")}>It&rsquo;s all good</Action>
            <Action variant="secondary" href={parcelHref(order, parcel, "problem")}>
              There&rsquo;s a problem
            </Action>
          </div>
        </Card>
      );
    }
    case "problem": {
      const phase = phaseOf(view);
      return (
        <Card className="border-2 border-clay/50">
          <h2 className="text-xl font-semibold text-forest">A case is open about the {piece}</h2>
          <p className="mt-1 text-forest/75">
            {phase?.kind === "offers"
              ? `${short} has replied with two ways to put it right.`
              : phase?.kind === "back"
                ? `It's back from ${short}. Check it's right.`
                : `${short} isn't paid while it's open.`}
          </p>
          <Action href={parcelHref(order, parcel, "case")} className="mt-4">
            Open the case
          </Action>
        </Card>
      );
    }
    case "confirmed":
      return (
        <Card>
          <h2 className="text-xl font-semibold text-forest">
            {stage.review ? "Thanks for your review" : `How did the ${piece} turn out?`}
          </h2>
          <p className="mt-1 text-forest/75">
            {stage.partialRefund
              ? `You kept it and ${money(order, stage.partialRefund)} came back to you. ${short} has been paid the rest.`
              : `${short} has been paid.`}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            {!stage.review && <Action href={parcelHref(order, parcel, "review")}>Write a review</Action>}
            <Action variant={stage.review ? "primary" : "secondary"} href={parcelHref(order, parcel, "again")}>
              Order again
            </Action>
          </div>
        </Card>
      );
    case "declined":
    case "cancelled":
      return (
        <Card>
          <h2 className="text-xl font-semibold text-forest">
            {paidFor(order, parcel)} {refundShort(order.paidWith).replace(/^to/, "went back to")}
          </h2>
          <p className="mt-1 text-forest/75">Refunds take 3–5 working days to show.</p>
          <Action variant="secondary" href={parcelHref(order, parcel, "cancelled")} className="mt-4">
            See the refund and similar pieces
          </Action>
        </Card>
      );
    default:
      return null;
  }
}

function Sidebar({ view }: { view: LoadedParcel }) {
  const { order, parcel, stage } = view;
  const short = parcel.creator.shortName;
  const line = parcel.lines[0].line;
  const first = parcel.lines[0].product;
  const held = money(order, parcelTotal(order, parcel));
  const choice = [line.size ? `Size ${line.size}` : line.measurements ? "Made to measure" : null, line.colour]
    .filter(Boolean)
    .join(" · ");
  const closed = stage.kind === "declined" || stage.kind === "cancelled" || stage.kind === "confirmed";

  return (
    <div className="space-y-5">
      <Card className="flex gap-4 !p-6">
        <span aria-hidden className={`h-24 w-20 shrink-0 rounded-xl ${first.tone}`} />
        <div className="min-w-0">
          <p className="text-lg font-semibold text-forest">{choice || first.name}</p>
          {line.measurements && (
            <p className="mt-1 text-forest/70">
              Measurements: bust {line.measurements.bust}, waist {line.measurements.waist}, length{" "}
              {line.measurements.length} {line.measurements.unit}
            </p>
          )}
          <p className="mt-1 text-forest/70">Deliver to: {order.address}</p>
        </div>
      </Card>
      {!closed && (
        <MoneyCard
          eyebrow="Your money"
          title={`${held} is held safely.`}
          body={`If anything goes wrong, it comes back to you. ${short} is paid once you confirm it arrived.`}
        />
      )}
      <Action
        variant="secondary"
        href={parcelHref(order, parcel, "messages")}
        className="w-full !h-14 text-lg"
      >
        Message {short}
      </Action>
      <div className="flex justify-between px-2">
        <Link href={`/orders/${order.id}/help`} className="font-medium text-clay hover:text-clay-deep">
          {stage.kind === "delivered" ? "There's a problem" : "Help with this order"}
        </Link>
        <Link href={`/orders/${order.id}/receipt`} className="font-medium text-forest/70 hover:text-forest">
          Receipt
        </Link>
      </div>
    </div>
  );
}

// --- On its way: the courier's view ----------------------------------------------------

function Shipped({ view, stage }: { view: LoadedParcel; stage: Extract<Stage, { kind: "shipped" }> }) {
  const { order, parcel, now } = view;
  const [copied, setCopied] = useState(false);
  const tracking = stage.tracking.replace(/\s/g, "");
  const dhl = `https://www.dhl.com/gb-en/home/tracking/tracking-express.html?tracking-id=${tracking}`;
  const latest = stage.events[stage.events.length - 1]?.text ?? "";
  const customs = /customs/i.test(latest);
  const arriving = dateOf(order, stage.eta);
  const destination = order.market.code === "GB" ? "the UK" : order.market.placeName;

  const route = [
    parcel.creator.city,
    `Left ${parcel.creator.country}`,
    `Arrived in ${destination}`,
    "Customs — duty prepaid",
    "Out for delivery",
    "Delivered",
  ];
  const current = customs ? 3 : Math.min(stage.events.length - 1, 2);

  return (
    <div className="mt-7 space-y-5">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Eyebrow>Tracking number</Eyebrow>
            <p className="mt-2 font-mono text-2xl font-bold tracking-wider text-forest">{stage.tracking}</p>
          </div>
          <div className="flex gap-3">
            <Action
              variant="secondary"
              onClick={async () => {
                if (await copyText(tracking)) {
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 2500);
                }
              }}
            >
              {copied ? "✓ Copied" : "Copy"}
            </Action>
            <a href={dhl} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center rounded-full border border-forest/20 px-6 font-semibold text-forest hover:border-forest/50">
              Open on DHL
            </a>
          </div>
        </div>
        <ol className="mt-7 grid grid-cols-3 gap-y-6 sm:grid-cols-6">
          {route.map((stop, index) => {
            const done = index < current;
            const here = index === current;
            return (
              <li key={stop} className="relative">
                {index < route.length - 1 && (
                  <span
                    aria-hidden
                    className={`absolute left-3 right-0 top-[11px] h-0.5 ${done ? "bg-forest" : "bg-forest/15"}`}
                  />
                )}
                <span
                  aria-hidden
                  className={`relative block h-6 w-6 rounded-full ${
                    done ? "bg-forest" : here ? "bg-clay" : "border-2 border-forest/25 bg-white"
                  }`}
                />
                <p className={`mt-2.5 pr-2 text-sm ${here ? "font-semibold text-forest" : done ? "text-forest" : "text-forest/50"}`}>
                  {stop}
                  <span className="sr-only">{done ? ", passed" : here ? ", now" : ", not yet"}</span>
                </p>
              </li>
            );
          })}
        </ol>
      </Card>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_25rem]">
        <Card>
          <Eyebrow>Updates from DHL</Eyebrow>
          <ul className="mt-3 divide-y divide-forest/10">
            {[...stage.events].reverse().map((event) => (
              <li key={event.text} className="grid gap-1 py-4 sm:grid-cols-[12rem_1fr]">
                <p className="text-forest/55">{formatWhen(dateOf(order, event.at), now)}</p>
                <p className="text-lg text-forest">{event.text}</p>
              </li>
            ))}
          </ul>
        </Card>
        <div className="space-y-5">
          <MoneyCard
            large
            eyebrow="Arriving"
            title={`${formatDay(arriving, true)}, 9am–1pm`}
            body={`To ${order.address}. Someone needs to sign.`}
          />
          <Card>
            <h2 className="text-lg font-semibold text-forest">Not going to be in?</h2>
            <p className="mt-1 text-sm text-forest/60">DHL makes these changes on its own site.</p>
            <ul className="mt-3 space-y-2">
              {["Leave with a neighbour", "Change the delivery day", "Collect from a DHL point"].map((option) => (
                <li key={option}>
                  <a href={dhl} target="_blank" rel="noreferrer" className="font-medium text-clay hover:text-clay-deep">
                    {option}
                  </a>
                </li>
              ))}
            </ul>
          </Card>
          <Action variant="secondary" href={parcelHref(order, parcel, "messages")} className="w-full">
            Message {parcel.creator.shortName}
          </Action>
          <p className="px-2 text-sm text-forest/55">
            Shipped {daysAgo(dateOf(order, stage.milestones.shipped ?? stage.eta), now)} ·{" "}
            <Link href={`/orders/${order.id}/receipt`} className="font-medium text-forest/70 hover:text-forest">
              Receipt
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
