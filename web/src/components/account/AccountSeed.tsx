"use client";

import { useAccountSeed } from "@/components/account/useAccount";

/** Fills in the demo account's history wherever the buyer lands first. */
export default function AccountSeed() {
  useAccountSeed();
  return null;
}
