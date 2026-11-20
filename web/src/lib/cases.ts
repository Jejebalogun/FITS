import type {
  BuyerCase,
  CaseReason,
  CaseRemedy,
  MeasurementCheck,
  ParcelUpdate,
} from "@/components/marketplace/ShopperProvider";
import { formatAmount } from "@/data/markets";
import type { Stage } from "@/data/orders";
import type { Parcel } from "@/lib/cart";
import {
  effectiveStage,
  isCustom,
  isMadeToOrder,
  money,
  parcelTotal,
  refundTo,
  stampOf,
  type TrackedOrder,
} from "@/lib/orders";

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

/**
 * Stand-ins for what happens on the other side of a case: the creator replying,
 * FITS deciding, a parcel going back and forth, DHL checking a doorstep. Real
 * times are hours or days; these keep a demo moving. The dates the buyer is
 * promised are worked out from the real rules below, not from these.
 */
export const STAND_IN_MS = {
  creatorReply: 20_000,
  fitsDecides: 30_000,
  returnTrip: 30_000,
  dhlCheck: 30_000,
};

/** The creator has this long to answer a case before FITS steps in. */
export const CASE_REPLY_HOURS = 48;
/** The buyer has this long to pick one of the creator's offers. */
export const OFFER_ANSWER_DAYS = 4;
/** A mediator answers within this many days; a reopened case within seven. */
export const FITS_DECIDE_DAYS = 5;
export const FITS_REDECIDE_DAYS = 7;
/** A return has to be posted within a week of agreeing to it. */
export const SEND_BACK_DAYS = 7;
/** A fixed piece confirms itself after a week, like a first delivery. */
export const FIX_CONFIRM_DAYS = 7;
/** DHL has two working days to show where it left a parcel. */
export const DHL_CHECK_WORKING_DAYS = 2;
/** Roughly how long a piece takes to go back, be fixed, and come home again. */
const FIX_ROUND_TRIP_DAYS = 15;
/** What a creator offers back on a piece kept as it is. */
const PARTIAL_SHARE = 0.3;

export const REASONS: Record<CaseReason, { title: string; sub: string }> = {
  fit: { title: "Doesn’t fit the measurements I gave", sub: "A size or length is different from your order" },
  described: { title: "Not as described or pictured", sub: "Colour, fabric or finish isn’t what the listing showed" },
  damaged: { title: "Arrived damaged", sub: "Torn, stained or broken on the way" },
  wrong: { title: "Wrong piece or colour", sub: "You received something you didn’t order" },
  "missing-part": { title: "Something’s missing", sub: "Part of a set, a belt or an accessory" },
  "never-came": { title: "It never came", sub: "Marked as delivered, but you don’t have it" },
};

/** The fit reason reads differently for a piece bought in a standard size. */
export function reasonTitle(reason: CaseReason, custom: boolean) {
  if (reason === "fit" && !custom) return "Doesn’t fit the size I ordered";
  return REASONS[reason].title;
}

export function reasonShort(reason: CaseReason, custom: boolean) {
  switch (reason) {
    case "fit":
      return custom ? "Doesn't fit my measurements" : "Doesn't fit the size I ordered";
    case "described":
      return "Not as described";
    case "damaged":
      return "Arrived damaged";
    case "wrong":
      return "Wrong piece or colour";
    case "missing-part":
      return "Something's missing";
    default:
      return "It never came";
  }
}

export const REMEDIES: Record<CaseRemedy, { title: string; sub: (ctx: CaseContext) => string }> = {
  fix: {
    title: "Put it right",
    sub: (ctx) =>
      ctx.custom
        ? `Send it back free; ${ctx.short} alters it and posts it back at no cost`
        : `Send it back free; ${ctx.short} sends the right one at no cost`,
  },
  partial: { title: "Partial refund", sub: () => "Keep it as it is and get some money back" },
  full: { title: "Full refund", sub: (ctx) => `Send it back free and get all ${ctx.held} back` },
};

/** What a case needs to know about the parcel it is about. */
export type CaseContext = {
  order: TrackedOrder;
  parcel: Parcel;
  short: string;
  buyer: string;
  piece: string;
  custom: boolean;
  made: boolean;
  /** The pieces alone, in the market's currency. */
  pieceAmount: number;
  /** Piece, delivery and duty: what is held, and what a full refund returns. */
  total: number;
  held: string;
};

export function caseContext(order: TrackedOrder, parcel: Parcel): CaseContext {
  const total = parcelTotal(order, parcel);
  return {
    order,
    parcel,
    short: parcel.creator.shortName,
    buyer: order.name.split(" ")[0],
    piece: pieceName(parcel),
    custom: isCustom(parcel),
    made: isMadeToOrder(parcel),
    pieceAmount: parcel.lines.reduce((sum, item) => sum + item.amount, 0),
    total,
    held: money(order, total),
  };
}

/** "kaftan", "sandals": the last word of the first piece's name, for headings. */
export function pieceName(parcel: Parcel) {
  if (parcel.lines.length > 1) return "order";
  const name = parcel.lines[0].product.name.split(",")[0].toLowerCase();
  return name.split(" ").slice(-1)[0];
}

// --- Offers ------------------------------------------------------------------------

export type Offer = {
  remedy: CaseRemedy;
  title: string;
  body: string;
  backLabel: string;
  backValue: string;
  needsReturn: boolean;
  /** Money back, in the market's currency. */
  refund: number;
  /** "a full refund if you post it back", for one-line summaries. */
  summary: string;
};

function addDays(date: Date, days: number) {
  return new Date(date.getTime() + days * DAY_MS);
}

export function addWorkingDays(date: Date, days: number) {
  const next = new Date(date);
  let left = days;
  while (left > 0) {
    next.setDate(next.getDate() + 1);
    const day = next.getDay();
    if (day !== 0 && day !== 6) left -= 1;
  }
  return next;
}

function shortDate(date: Date) {
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/** How far a handmade measurement can drift and still count as right. */
function tolerance(unit: string) {
  return unit === "in" ? 0.5 : 1;
}

/** Whether one measured value matches what was asked for, and if not, by how much. */
export function judge(asked: string, measured: string, unit: string) {
  const diff = parseFloat(measured) - parseFloat(asked);
  if (!Number.isFinite(diff)) return null;
  const size = Math.round(Math.abs(diff) * 10) / 10;
  if (size === 0) return { ok: true, text: "matches" };
  if (size <= tolerance(unit)) return { ok: true, text: `within ${tolerance(unit)} ${unit}` };
  return { ok: false, text: `${size} ${unit} ${diff < 0 ? "short" : "over"}` };
}

/** "Length 4 cm short", for one-line summaries of a case. */
export function whatsOff(checks: MeasurementCheck[] | undefined) {
  const off = (checks ?? [])
    .map((check) => ({ check, result: judge(check.asked, check.measured, unitOf(check)) }))
    .filter((item) => item.result && !item.result.ok);
  if (off.length === 0) return null;
  return off.map((item) => `${item.check.field} ${item.result!.text}`).join(", ");
}

/** "adds 4 cm to the length", from the measurements the buyer checked. */
export function fixSummary(checks: MeasurementCheck[] | undefined) {
  const off = (checks ?? [])
    .map((check) => ({ ...check, diff: parseFloat(check.asked) - parseFloat(check.measured) }))
    .filter((check) => Number.isFinite(check.diff) && Math.abs(check.diff) > tolerance(unitOf(check)));
  if (off.length === 0) return "makes it to the measurements you gave";
  const parts = off.map((check) => {
    const amount = `${Math.abs(check.diff)} ${unitOf(check)}`;
    const field = check.field.toLowerCase();
    return check.diff > 0 ? `adds ${amount} to the ${field}` : `takes ${amount} off the ${field}`;
  });
  return parts.join(" and ");
}

function unitOf(check: MeasurementCheck) {
  return check.asked.endsWith("in") || check.measured.endsWith("in") ? "in" : "cm";
}

export function offersFor(c: BuyerCase, ctx: CaseContext, repliedAt: Date): [Offer, Offer] {
  const { order, short, piece, custom, made } = ctx;
  const back = refundTo(order.paidWith);
  const backLabel = back.charAt(0).toUpperCase() + back.slice(1);
  const partialAmount = Math.max(1, Math.round(ctx.pieceAmount * PARTIAL_SHARE));
  const partialMoney = formatAmount(partialAmount, order.market);

  const fixed = shortDate(addDays(repliedAt, FIX_ROUND_TRIP_DAYS));
  const fix: Offer =
    c.reason === "missing-part"
      ? {
          remedy: "fix",
          title: `${short} posts the missing part`,
          body: `Nothing to send back. ${short} posts what was missing, tracked, at no cost to you.`,
          backLabel: "With you",
          backValue: `around ${shortDate(addDays(repliedAt, 8))}`,
          needsReturn: false,
          refund: 0,
          summary: "to post the missing part",
        }
      : c.reason === "fit" && custom
        ? {
            remedy: "fix",
            title: `Send it back, ${short} alters it`,
            body: `Free DHL return label. ${short} ${fixSummary(c.checks)} and posts it back at no cost to you.`,
            backLabel: "Back with you",
            backValue: `around ${fixed}`,
            needsReturn: true,
            refund: 0,
            summary: "to alter it at no cost",
          }
        : {
            remedy: "fix",
            title:
              c.reason === "damaged"
                ? "Send it back for a new one"
                : c.reason === "fit"
                  ? "Send it back for another size"
                  : "Send it back for the right one",
            body: `Free DHL return label. ${short} ${made ? "makes" : "sends"} ${
              c.reason === "fit" ? "the size you need" : "a new one"
            } and posts it at no cost to you.`,
            backLabel: "Back with you",
            backValue: `around ${fixed}`,
            needsReturn: true,
            refund: 0,
            summary: c.reason === "fit" ? "another size at no cost" : "a replacement at no cost",
          };

  const partial: Offer = {
    remedy: "partial",
    title: `Keep it, get ${partialMoney} back`,
    body:
      c.reason === "fit" && custom
        ? `Keep the ${piece} as it is — useful if a local tailor can adjust it for less.`
        : `Keep the ${piece} as it is, and ${partialMoney} comes back to you.`,
    backLabel,
    backValue: "in 3–5 working days",
    needsReturn: false,
    refund: partialAmount,
    summary: `${partialMoney} back if you keep it`,
  };

  const full: Offer = {
    remedy: "full",
    title: `Send it back, get ${ctx.held} back`,
    body: `Free DHL return label. All ${ctx.held} comes back once ${short} receives it.`,
    backLabel,
    backValue: "once it arrives",
    needsReturn: true,
    refund: ctx.total,
    summary: "a full refund if you post it back",
  };

  return c.prefer === "full" ? [full, partial] : [fix, partial];
}

/** The offer that matches what the buyer asked for, if either does. */
export function preferredIndex(c: BuyerCase, offers: [Offer, Offer]): 0 | 1 | null {
  if (!c.prefer) return null;
  const index = offers.findIndex((offer) => offer.remedy === c.prefer);
  return index === -1 ? null : (index as 0 | 1);
}

export function creatorReply(c: BuyerCase, ctx: CaseContext) {
  const { buyer } = ctx;
  switch (c.reason) {
    case "fit":
      return ctx.custom
        ? `I'm so sorry, ${buyer} — I've checked my notes and the measurement is off. That's my mistake, and I'd like to put it right.`
        : `I'm sorry they don't fit, ${buyer}. I'd like to put it right.`;
    case "damaged":
      return `I'm so sorry it arrived like that, ${buyer}. I'd like to put it right.`;
    case "missing-part":
      return `I'm so sorry, ${buyer} — it must have been left out when I packed. I'll put it right.`;
    default:
      return `I'm sorry, ${buyer} — that isn't what you should have received. I'd like to put it right.`;
  }
}

// --- Where a case has got to ----------------------------------------------------------

export type CasePhase =
  | { kind: "waiting"; openedAt: Date; replyBy: Date }
  | {
      kind: "offers";
      openedAt: Date;
      repliedAt: Date;
      reply: string;
      offers: [Offer, Offer];
      answerBy: Date;
    }
  | {
      kind: "deciding";
      openedAt: Date;
      since: Date;
      decideBy: Date;
      /** Reopened after a fix that didn't work; FITS decides straight away. */
      second: boolean;
      repliedAt?: Date;
    }
  | { kind: "agreed"; offer: Offer; by: "creator" | "fits"; agreedAt: Date; sendBy: Date }
  | { kind: "returning"; offer: Offer; by: "creator" | "fits"; sentAt: Date; backAround: Date }
  | { kind: "back"; offer: Offer; deliveredAt: Date; confirmBy: Date }
  | { kind: "missing"; reportedAt: Date; checkBy: Date }
  | {
      kind: "closed";
      outcome: "fixed" | "partial" | "refunded" | "found";
      at: Date;
      refund: number;
      by: "creator" | "fits" | "dhl" | "buyer";
    };

export function casePhase(c: BuyerCase, ctx: CaseContext, now: Date): CasePhase {
  const openedAt = new Date(c.openedAt);

  if (c.reason === "never-came") {
    if (c.turnedUpAt) return { kind: "closed", outcome: "found", at: new Date(c.turnedUpAt), refund: 0, by: "buyer" };
    const checked = new Date(openedAt.getTime() + STAND_IN_MS.dhlCheck);
    if (now < checked) {
      return { kind: "missing", reportedAt: openedAt, checkBy: addWorkingDays(openedAt, DHL_CHECK_WORKING_DAYS) };
    }
    return { kind: "closed", outcome: "refunded", at: checked, refund: ctx.total, by: "dhl" };
  }

  if (c.reopened) {
    const since = new Date(c.reopened.at);
    const decided = new Date(since.getTime() + STAND_IN_MS.fitsDecides);
    if (now < decided) {
      return { kind: "deciding", openedAt, since, decideBy: addDays(since, FITS_REDECIDE_DAYS), second: true };
    }
    // A second miss is the creator's, so FITS refunds in full and the piece stays.
    return { kind: "closed", outcome: "refunded", at: decided, refund: ctx.total, by: "fits" };
  }

  if (c.fixConfirmedAt) {
    return { kind: "closed", outcome: "fixed", at: new Date(c.fixConfirmedAt), refund: 0, by: "buyer" };
  }

  const repliedAt = new Date(openedAt.getTime() + STAND_IN_MS.creatorReply);
  if (now < repliedAt) {
    return { kind: "waiting", openedAt, replyBy: new Date(openedAt.getTime() + CASE_REPLY_HOURS * HOUR_MS) };
  }
  const offers = offersFor(c, ctx, repliedAt);

  let chosen: Offer;
  let by: "creator" | "fits";
  let agreedAt: Date;
  if (c.accepted) {
    chosen = offers[c.accepted.option];
    by = "creator";
    agreedAt = new Date(c.accepted.at);
  } else if (c.askedFitsAt) {
    const since = new Date(c.askedFitsAt);
    const decided = new Date(since.getTime() + STAND_IN_MS.fitsDecides);
    if (now < decided) {
      return { kind: "deciding", openedAt, since, decideBy: addDays(since, FITS_DECIDE_DAYS), second: false, repliedAt };
    }
    chosen = fitsChoice(c, offers, ctx);
    by = "fits";
    agreedAt = decided;
  } else {
    return {
      kind: "offers",
      openedAt,
      repliedAt,
      reply: creatorReply(c, ctx),
      offers,
      answerBy: addDays(repliedAt, OFFER_ANSWER_DAYS),
    };
  }

  if (chosen.remedy === "partial") {
    return { kind: "closed", outcome: "partial", at: agreedAt, refund: chosen.refund, by };
  }

  let sentAt = agreedAt;
  if (chosen.needsReturn) {
    if (!c.sentBackAt) return { kind: "agreed", offer: chosen, by, agreedAt, sendBy: addDays(agreedAt, SEND_BACK_DAYS) };
    sentAt = new Date(c.sentBackAt);
  }
  const arrived = new Date(sentAt.getTime() + STAND_IN_MS.returnTrip);
  if (now < arrived) {
    return { kind: "returning", offer: chosen, by, sentAt, backAround: addDays(sentAt, FIX_ROUND_TRIP_DAYS - 2) };
  }
  if (chosen.remedy === "full") {
    return { kind: "closed", outcome: "refunded", at: arrived, refund: chosen.refund, by };
  }
  const confirmBy = addDays(arrived, FIX_CONFIRM_DAYS);
  if (now > confirmBy) return { kind: "closed", outcome: "fixed", at: confirmBy, refund: 0, by: "buyer" };
  return { kind: "back", offer: chosen, deliveredAt: arrived, confirmBy };
}

/** FITS sides with what the buyer asked for; with no preference, the fix. */
function fitsChoice(c: BuyerCase, offers: [Offer, Offer], ctx: CaseContext): Offer {
  const preferred = preferredIndex(c, offers);
  if (preferred !== null) return offers[preferred];
  if (c.prefer === "full") {
    return { ...offers[0], remedy: "full", refund: ctx.total, needsReturn: true };
  }
  return offers[0];
}

/** Cases opened by the first build's inline report read as "not as described". */
export function caseOf(update: ParcelUpdate | undefined): BuyerCase | undefined {
  if (update?.case) return update.case;
  if (update?.problem) {
    return {
      id: "PR-" + update.problem.at.replace(/\D/g, "").slice(-4),
      reason: "described",
      openedAt: update.problem.at,
      note: update.problem.note || update.problem.reason,
      photos: 0,
    };
  }
  return undefined;
}

export function newCaseId() {
  return `PR-${Math.floor(3100 + Math.random() * 6899)}`;
}

/**
 * The stage once a case is taken into account: a fix that was confirmed reads
 * as complete, a refund as cancelled, anything still open as a problem.
 */
export function stageWithCase(
  order: TrackedOrder,
  slug: string,
  update: ParcelUpdate | undefined,
  now: Date,
): Stage {
  const stage = effectiveStage(order, slug, update, now);
  const c = caseOf(update);
  const parcel = order.summary.parcels.find((item) => item.creator.slug === slug);
  if (!c || !parcel || stage.kind !== "problem") return stage;

  const phase = casePhase(c, caseContext(order, parcel), now);
  if (phase.kind !== "closed") return { ...stage, reason: reasonShort(c.reason, isCustom(parcel)) };

  const at = stampOf(order, phase.at);
  if (phase.outcome === "refunded") {
    return { kind: "cancelled", milestones: stage.milestones, at, caseId: c.id };
  }
  return {
    kind: "confirmed",
    milestones: stage.milestones,
    confirmedAt: at,
    review: update?.review,
    caseId: c.id,
    ...(phase.outcome === "partial" ? { partialRefund: phase.refund } : {}),
  };
}
