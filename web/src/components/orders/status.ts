import type { ParcelUpdate } from "@/components/marketplace/ShopperProvider";
import { formatAmount } from "@/data/markets";
import type { Stage } from "@/data/orders";
import type { Parcel } from "@/lib/cart";
import { caseContext, caseOf, casePhase, pieceName, type CasePhase } from "@/lib/cases";
import {
  AUTO_CONFIRM_DAYS,
  LATE_ANSWER_DAYS,
  dateOf,
  daysAgo,
  dueWindow,
  formatDay,
  formatWindow,
  isCustom,
  parcelTotal,
  type TrackedOrder,
} from "@/lib/orders";

const DAY_MS = 86_400_000;

export type Tone = "forest" | "clay";
export type Status = { text: string; tone: Tone };

/** Everything the status lines need about one parcel. */
export type ParcelView = {
  order: TrackedOrder;
  parcel: Parcel;
  stage: Stage;
  update: ParcelUpdate;
  now: Date;
};

/** "Doesn't fit the size I ordered" → "doesn't fit the size I ordered", keeping proper nouns. */
export function lowerFirst(text: string) {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

/** A few words for where a parcel is, for headers that have little room. */
export function shortStatus(stage: Stage) {
  return {
    confirming: "waiting to be accepted",
    packing: "packing",
    making: "being made",
    late: "running late",
    shipped: "on its way",
    delivered: "delivered",
    problem: "case open",
    confirmed: "complete",
    declined: "refunded",
    cancelled: "refunded",
  }[stage.kind];
}

export function parcelHref(order: TrackedOrder, parcel: Parcel, page?: string) {
  return `/orders/${order.id}/${parcel.creator.slug}${page ? `/${page}` : ""}`;
}

/** What was paid for this one parcel: pieces, its delivery and its duty. */
export function paidFor(order: TrackedOrder, parcel: Parcel) {
  return formatAmount(Math.round(parcelTotal(order, parcel) * 100) / 100, order.market);
}

/** "to Visa ••4417", "to PayPal" — where a refund went, for a short line. */
export function refundShort(paidWith: string) {
  const card = paidWith.match(/^(?:Nigerian )?(\w+) ending (\d{4})/);
  if (card) return `to ${card[1]} ••${card[2]}`;
  if (paidWith.startsWith("PayPal")) return "to PayPal";
  if (paidWith.startsWith("Apple Pay")) return "to Apple Pay";
  return "to your account";
}

export function phaseOf(view: ParcelView): CasePhase | null {
  const c = caseOf(view.update);
  if (!c) return null;
  return casePhase(c, caseContext(view.order, view.parcel), view.now);
}

/** When a delivered parcel confirms itself. */
export function autoConfirmOn(order: TrackedOrder, stage: Stage) {
  const delivered = stage.milestones.delivered;
  return delivered ? new Date(dateOf(order, delivered).getTime() + AUTO_CONFIRM_DAYS * DAY_MS) : null;
}

/** When a buyer told a parcel is late has to answer by. */
export function lateAnswerBy(order: TrackedOrder, stage: Extract<Stage, { kind: "late" }>) {
  return new Date(dateOf(order, stage.noticeAt).getTime() + LATE_ANSWER_DAYS * DAY_MS);
}

export function extraDays(parcel: Parcel, stage: Extract<Stage, { kind: "late" }>) {
  const original = dueWindow(parcel, { ...stage, kind: "confirming" });
  return stage.newWindow.maxDays - original.maxDays;
}

function deliveredDay(order: TrackedOrder, stage: Stage, now: Date) {
  const delivered = stage.milestones.delivered;
  if (!delivered) return "";
  const at = dateOf(order, delivered);
  return daysAgo(at, now) === "today" ? "today" : formatDay(at);
}

/** The monospaced status over a card in the list: "BEING MADE · ON TIME". */
export function listStatus(view: ParcelView): Status {
  const { order, parcel, stage, now } = view;
  const short = parcel.creator.shortName;
  switch (stage.kind) {
    case "confirming":
      return {
        text: isCustom(parcel) ? `${short} is checking your measurements` : `Waiting for ${short} to accept`,
        tone: "forest",
      };
    case "packing":
      return { text: `Packing · pickup ${formatDay(dateOf(order, stage.pickup.at))}`, tone: "forest" };
    case "making":
      return { text: `Being made · ${stage.newWindow ? "new date agreed" : "on time"}`, tone: "forest" };
    case "late":
      return { text: `Running late · choose by ${formatDay(lateAnswerBy(order, stage))}`, tone: "clay" };
    case "shipped":
      return { text: "Shipped · DHL", tone: "forest" };
    case "delivered": {
      const auto = autoConfirmOn(order, stage);
      return {
        text: `Delivered ${deliveredDay(order, stage, now)}${auto ? ` · confirm by ${formatDay(auto)}` : ""}`,
        tone: "clay",
      };
    }
    case "confirmed":
      if (stage.partialRefund) {
        return { text: `Complete · ${formatAmount(stage.partialRefund, order.market)} back`, tone: "forest" };
      }
      return { text: stage.review ? "Complete · you rated it" : "Complete · not reviewed yet", tone: "forest" };
    case "problem":
      return { text: caseStatus(view), tone: "clay" };
    default: {
      const refunded = formatAmount(parcelTotal(order, parcel), order.market, { cents: true });
      return { text: `Refunded · ${refunded} ${refundShort(order.paidWith)}`, tone: "forest" };
    }
  }
}

function caseStatus(view: ParcelView) {
  const phase = phaseOf(view);
  const short = view.parcel.creator.shortName;
  if (!phase) return "Problem reported";
  switch (phase.kind) {
    case "waiting":
      return `Case open · waiting for ${short}`;
    case "offers": {
      const first = phase.offers[0];
      return first.remedy === "full"
        ? `Case open · refund ${formatAmount(first.refund, view.order.market)} proposed`
        : `Case open · ${short} offered a fix`;
    }
    case "deciding":
      return "Case open · FITS is deciding";
    case "agreed":
      return `Case open · send it back by ${formatDay(phase.sendBy)}`;
    case "returning":
      return phase.offer.remedy === "full" ? "Case open · on its way back" : `Case open · ${short} is fixing it`;
    case "back":
      return "Back from the creator · check it";
    case "missing":
      return "Missing · DHL is checking";
    default:
      return "Problem reported";
  }
}

/** The grey line under the piece's name in the list. */
export function listMeta(view: ParcelView, { withCreator = true } = {}) {
  const { order, parcel, stage, now } = view;
  const { creator } = parcel;
  const who = withCreator ? `${creator.name} · ${creator.city}, ${creator.country}` : `From ${creator.city}`;
  const paid = `${paidFor(order, parcel)} paid`;
  const window = formatWindow(order, dueWindow(parcel, stage));

  switch (stage.kind) {
    case "shipped":
      return `${who} · ${paid} · arrives ${formatDay(dateOf(order, stage.eta), true)}`;
    case "delivered":
      return `${who} · ${paid}`;
    case "confirmed":
      return `${who} · ${paid} · delivered ${deliveredDay(order, stage, now)}`;
    case "declined":
      return `${who} · cancelled ${formatDay(dateOf(order, stage.at))} — ${
        stage.message ? `${creator.shortName} declined` : "not accepted in time"
      }`;
    case "cancelled":
      return `${who} · cancelled ${formatDay(dateOf(order, stage.at))}${stage.caseId ? ` — case ${stage.caseId}` : ""}`;
    case "problem":
      return `${who} · reported ${formatDay(dateOf(order, stage.at))} — ${lowerFirst(stage.reason)}`;
    case "late":
      return `${who} · ${paid} · new date ${formatWindow(order, stage.newWindow)}`;
    default:
      return `${who} · ${paid} · arrives ${window}`;
  }
}

/** A sentence under the meta line, where the card needs one. */
export function listNote(view: ParcelView) {
  const { order, parcel, stage } = view;
  const short = parcel.creator.shortName;
  if (stage.kind === "delivered") {
    const auto = autoConfirmOn(order, stage);
    return `Confirm it arrived as described so ${short} is paid — or tell us if something's wrong.${
      auto ? ` It confirms itself on ${formatDay(auto)}.` : ""
    }`;
  }
  if (stage.kind === "declined" || stage.kind === "cancelled") {
    const landed = new Date(dateOf(order, stage.at).getTime() + 3 * DAY_MS);
    return view.now > landed
      ? `Refunds take 3–5 working days to show. This one landed on ${formatDay(landed)}.`
      : "Refunds take 3–5 working days to show.";
  }
  return null;
}

/** A coloured strip over a card asking the buyer to look at something. */
export function listAlert(view: ParcelView): { text: string; action: string; href: string } | null {
  const { order, parcel, stage, now } = view;
  const short = parcel.creator.shortName;
  const piece = pieceName(parcel);

  if (stage.kind === "late") {
    const extra = extraDays(parcel, stage);
    return {
      text: `${short} needs ${extra} more ${extra === 1 ? "day" : "days"}. Choose by ${formatDay(lateAnswerBy(order, stage))} whether to wait.`,
      action: "See options",
      href: parcelHref(order, parcel),
    };
  }
  if (stage.kind === "making") {
    const latest = stage.updates[stage.updates.length - 1];
    if (latest && now.getTime() - dateOf(order, latest.at).getTime() < 2 * DAY_MS) {
      return {
        text: `${short} sent new photos of your ${piece}.`,
        action: "See photos",
        href: parcelHref(order, parcel, "updates"),
      };
    }
  }
  if (stage.kind === "problem") {
    const phase = phaseOf(view);
    if (phase?.kind === "offers") {
      return {
        text: `${short} offered ${phase.offers[0].summary}. Reply by ${formatDay(phase.answerBy)}.`,
        action: "See offer",
        href: parcelHref(order, parcel, "case"),
      };
    }
    if (phase?.kind === "back") {
      return {
        text: `Your ${piece} is back from ${short}. Check it's right.`,
        action: "Check it",
        href: parcelHref(order, parcel, "case"),
      };
    }
    if (phase?.kind === "agreed") {
      return {
        text: `Send the ${piece} back by ${formatDay(phase.sendBy)} — the label is free.`,
        action: "Get the label",
        href: parcelHref(order, parcel, "case"),
      };
    }
  }
  return null;
}

/** The short coloured line on the piece card that sits beside every parcel page. */
export function asideStatus(view: ParcelView): Status {
  const { order, parcel, stage, now } = view;
  const window = formatWindow(order, dueWindow(parcel, stage));
  switch (stage.kind) {
    case "confirming":
      return { text: "Waiting to be accepted", tone: "clay" };
    case "packing":
      return { text: `Packing · arrives ${window}`, tone: "clay" };
    case "making":
      return { text: `Being made · arrives ${window}`, tone: "clay" };
    case "late":
      return { text: `Running late · new date ${formatWindow(order, stage.newWindow)}`, tone: "clay" };
    case "shipped":
      return { text: `On its way · arrives ${formatDay(dateOf(order, stage.eta))}`, tone: "clay" };
    case "delivered":
      return { text: `Delivered ${deliveredDay(order, stage, now)}`, tone: "forest" };
    case "confirmed":
      return { text: "Complete", tone: "forest" };
    case "problem": {
      const phase = phaseOf(view);
      if (phase?.kind === "returning" && phase.offer.remedy === "fix") return { text: "Being put right", tone: "clay" };
      if (phase?.kind === "back") return { text: `Back from ${parcel.creator.shortName} · ${daysAgo(phase.deliveredAt, now)}`, tone: "forest" };
      if (phase?.kind === "missing") return { text: "Missing · being checked", tone: "clay" };
      return { text: "Problem reported", tone: "clay" };
    }
    default:
      return { text: "Cancelled · refunded", tone: "clay" };
  }
}

/** The chip at the top right of the tracker: "BEING MADE · ON TIME". */
export function trackerChip(view: ParcelView) {
  const { stage } = view;
  if (stage.kind === "shipped") {
    const latest = stage.events[stage.events.length - 1]?.text ?? "";
    return /customs/i.test(latest) ? "Cleared customs · on time" : "On its way · on time";
  }
  return listStatus(view).text;
}
