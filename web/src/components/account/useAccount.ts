"use client";

import { useEffect } from "react";

import { useSession } from "@/components/auth/SessionProvider";
import { useShopper, type MeasureProfile } from "@/components/marketplace/ShopperProvider";
import { demoAccount, demoAddresses, demoFollowing, demoLists, demoSaved } from "@/data/account";
import { DEMO_ORDER_EMAIL } from "@/data/orders";
import { DEFAULT_PREFS, fromOrderMeasurements } from "@/lib/account";

/** Fills in the demo account's saved pieces, lists, follows and cards, once per device. */
export function useAccountSeed() {
  const { user, ready } = useSession();
  const shopper = useShopper();
  const demo = user?.email === DEMO_ORDER_EMAIL;
  const seeded = shopper.account.seeded;

  useEffect(() => {
    if (!ready || !shopper.ready || !demo || seeded) return;
    shopper.seedIfEmpty({
      saved: demoSaved,
      lists: demoLists,
      following: demoFollowing,
      addresses: demoAddresses,
      account: demoAccount,
    });
  }, [ready, shopper, demo, seeded]);
}

/** The account's settings, with sensible defaults where nothing is set yet. */
export function useAccount() {
  const shopper = useShopper();
  const { user, ready } = useSession();
  const account = shopper.account;

  // Measurements saved from a product page before profiles existed become "Me".
  const profiles: MeasureProfile[] =
    account.profiles ?? (shopper.measurements ? [fromOrderMeasurements(shopper.measurements)] : []);

  return {
    ready: ready && shopper.ready,
    user,
    account,
    update: shopper.updateAccount,
    profiles,
    unit: account.unit ?? "cm",
    cards: account.cards ?? [],
    giftBalance: account.giftBalanceGBP ?? 0,
    prefs: { ...DEFAULT_PREFS, ...account.prefs },
  };
}
