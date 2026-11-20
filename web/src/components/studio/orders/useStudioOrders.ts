"use client";

import { useNow } from "@/components/orders/useOrders";
import { useStudio } from "@/components/studio/useStudio";
import {
  ordersFor,
  toYouOf,
  type OrderLocal,
  type OrderStage,
  type SeedOrder,
} from "@/data/studio-orders";

/** Stand-in clocks, short so the demo moves: courier to doorstep, doorstep to payout, buyer's answer. */
export const DELIVERED_AFTER = 45_000;
export const PAID_AFTER = 90_000;
export const ANSWER_AFTER = 30_000;

export type Tab = "accept" | "making" | "ready" | "shipped" | "done";

export type StudioOrder = SeedOrder & {
  local: OrderLocal;
  /** Where the order is now, after what the creator did and the clock. */
  now: OrderStage;
  tab: Tab;
  toYou: number;
  declinedByYou: boolean;
  /** Late order: asked, answered, or nothing yet. */
  dateState: "none" | "asked" | "wait" | "cancel" | "noanswer";
  newDate?: string;
};

function stageOf(seed: SeedOrder, local: OrderLocal, now: number): OrderStage {
  if (local.declined) return "cancelled";
  if (local.dateAnswer === "cancel") return "cancelled";
  const handed = local.shipping?.handedAt;
  if (handed) {
    if (now - handed > PAID_AFTER) return "paid";
    if (now - handed > DELIVERED_AFTER) return "delivered";
    return "shipped";
  }
  return local.stage ?? seed.stage;
}

function tabOf(stage: OrderStage): Tab {
  if (stage === "accept") return "accept";
  if (stage === "making") return "making";
  if (stage === "ready") return "ready";
  if (stage === "shipped" || stage === "delivered") return "shipped";
  return "done";
}

export function viewOrder(seed: SeedOrder, local: OrderLocal, now: number): StudioOrder {
  const stage = stageOf(seed, local, now);
  const asked = local.newDate ?? (seed.newDateAsked ? { date: seed.newDateAsked.date, askedAt: 0 } : undefined);
  let dateState: StudioOrder["dateState"] = "none";
  if (asked) {
    if (local.dateAnswer === "wait") dateState = "wait";
    else if (local.dateAnswer === "cancel") dateState = "cancel";
    else if (local.dateAnswer === "none") dateState = "noanswer";
    // A date asked on this device gets its answer after a short wait.
    else if (local.newDate && now - local.newDate.askedAt > ANSWER_AFTER) dateState = "wait";
    else dateState = "asked";
  }
  const pieces = local.keptPiece !== undefined ? [seed.pieces[local.keptPiece]] : seed.pieces;
  return {
    ...seed,
    pieces,
    local,
    now: stage,
    tab: tabOf(stage),
    toYou: toYouOf({ pieces }),
    declinedByYou: Boolean(local.declined),
    dateState,
    newDate: asked?.date,
  };
}

/** The signed-in creator's orders, each with its live state. */
export function useStudioOrders() {
  const studio = useStudio();
  const clock = useNow(3_000);
  const now = clock ? clock.getTime() : 0;
  const seeds = studio.user ? ordersFor(studio.user.email) : [];
  const orders = seeds.map((seed) => viewOrder(seed, studio.orderLocal[seed.id] ?? {}, now));
  return { ...studio, orders, now };
}

export const naira = (amount: number) => `₦${amount.toLocaleString("en-NG")}`;
