"use client";

import { useEffect, useMemo, useState } from "react";

import { useSession } from "@/components/auth/SessionProvider";
import { useShopper, type ParcelUpdate } from "@/components/marketplace/ShopperProvider";
import { DEMO_ORDER_EMAIL } from "@/data/orders";
import { stageWithCase } from "@/lib/cases";
import { useToday } from "@/lib/delivery";
import { allOrders, type TrackedOrder } from "@/lib/orders";

/** Orders placed on this device, plus the demo account's history when signed in as it. */
export function useOrders() {
  const shopper = useShopper();
  const { user, ready: sessionReady } = useSession();
  const now = useNow();

  const demo = user?.email === DEMO_ORDER_EMAIL;
  // Orders are dated from the day they're read, so a ticking clock mustn't rebuild them.
  const today = useToday();
  const orders = useMemo(
    () => (today ? allOrders(shopper.orders, demo, today) : []),
    [shopper.orders, demo, today],
  );

  /** What has happened to a parcel: the demo history, then the buyer's own steps. */
  function updateOf(order: TrackedOrder, slug: string): ParcelUpdate {
    return { ...order.seed[slug], ...shopper.parcelUpdates[`${order.id}/${slug}`] };
  }

  function stageOf(order: TrackedOrder, slug: string) {
    return stageWithCase(order, slug, updateOf(order, slug), now ?? new Date());
  }

  function update(order: TrackedOrder, slug: string, patch: ParcelUpdate) {
    shopper.updateParcel(order.id, slug, patch);
  }

  return {
    ready: shopper.ready && sessionReady && now !== null && today !== null,
    now: now ?? new Date(),
    orders,
    stageOf,
    updateOf,
    update,
    signedIn: Boolean(user),
    email: user?.email ?? null,
  };
}

/**
 * The time, kept fresh. The other side of a case (the creator replying, FITS
 * deciding) is worked out from the clock, so pages move on by themselves.
 */
export function useNow(intervalMs = 5_000) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
}
