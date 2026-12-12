"use client";

import { useCallback, useEffect, useState } from "react";

import { useStudioOrders } from "@/components/studio/orders/useStudioOrders";
import { passwordChangedAt } from "@/data/accounts";
import {
  ALERTS,
  DAY,
  DEFAULT_QUIET_HOURS,
  ID_CHECK_AFTER,
  settingsFor,
  type AlertChannels,
  type PickupAddress,
  type Policies,
  type Quiet,
} from "@/data/studio-settings";

const KEY = "fits.studio.settings";

type Local = {
  crafts?: string[];
  /** Crafts waiting for review: they change the commission rate. */
  craftsPending?: string[];
  banner?: string;
  photo?: string | null;
  /** The link before the last change, and until when it redirects. */
  oldLink?: { slug: string; until: number };
  address?: PickupAddress;
  /** When the address changed, so pickups booked before keep the old one. */
  addressAt?: number;
  packing?: 0 | 1 | 2;
  shipsTo?: string[];
  added?: Record<string, number>;
  policies?: Policies;
  /** Policy changes made offline, saved when the connection is back. */
  policyOutbox?: Policies;
  id?: { type: string; at: number };
  alerts?: Record<string, AlertChannels>;
  quiet?: Quiet;
  twoStep?: { on: boolean; method: "sms" | "whatsapp" | "app" };
  phone?: string;
  signedOut?: string[];
  strange?: "me" | "not";
};

function readAll(): Record<string, Local> {
  try {
    const stored = window.localStorage.getItem(KEY);
    return stored ? (JSON.parse(stored) as Record<string, Local>) : {};
  } catch {
    return {};
  }
}

const listeners = new Set<() => void>();

export function useSettings() {
  const studio = useStudioOrders();
  const email = studio.user?.email ?? "";
  const [local, setLocal] = useState<Local>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!email) return;
    const sync = () => setLocal(readAll()[email] ?? {});
    sync();
    setLoaded(true);
    listeners.add(sync);
    return () => {
      listeners.delete(sync);
    };
  }, [email]);

  const update = useCallback(
    (change: (current: Local) => Partial<Local>) => {
      if (!email) return;
      const all = readAll();
      const current = all[email] ?? {};
      all[email] = { ...current, ...change(current) };
      try {
        window.localStorage.setItem(KEY, JSON.stringify(all));
      } catch {
        // Changes still apply for this visit.
      }
      listeners.forEach((listener) => listener());
      setLocal(all[email]);
    },
    [email],
  );

  const seed = settingsFor(email);
  const now = studio.now || Date.now();
  const today = new Date(new Date().toDateString()).getTime();
  const idExpires = new Date(today + seed.idExpiresIn * DAY);
  const idChecked = local.id ? now - local.id.at > ID_CHECK_AFTER : false;
  const alerts = Object.fromEntries(ALERTS.map((row) => [row.id, local.alerts?.[row.id] ?? row.defaults])) as Record<string, AlertChannels>;
  const verified = Boolean(studio.studio?.done.includes("identity"));
  const open = studio.orders.filter((order) => ["accept", "making", "ready", "shipped"].includes(order.tab));
  const held = studio.orders.filter((order) => ["making", "ready", "shipped", "delivered"].includes(order.now));

  return {
    ...studio,
    ready: studio.ready && (!studio.user || loaded),
    seed,
    crafts: local.crafts ?? (email === "tunde.adeyemi@gmail.com" ? ["Adire", "Textiles"] : ["Beadwork", "Jewellery", "Bridal"]),
    craftsPending: local.craftsPending,
    banner: local.banner ?? "/studio/hands.jpg",
    photo: local.photo === null ? undefined : (local.photo ?? studio.studio?.avatar),
    oldLink: local.oldLink && local.oldLink.until > Date.now() ? local.oldLink : undefined,
    address: local.address ?? seed.address,
    addressChangedAt: local.addressAt,
    packing: local.packing ?? seed.packing,
    shipsTo: local.shipsTo ?? seed.shipsTo,
    addedCountries: local.added ?? {},
    policies: local.policies ?? seed.policies,
    policyOutbox: local.policyOutbox,
    verified,
    idExpires,
    idDaysLeft: Math.round((idExpires.getTime() - today) / DAY),
    idUpload: local.id ? { ...local.id, checked: idChecked } : undefined,
    alerts,
    quiet: local.quiet ?? DEFAULT_QUIET_HOURS,
    twoStep: local.twoStep ?? { on: true, method: "sms" as const },
    phone: local.phone ?? studio.studio?.phone ?? "",
    signedOut: local.signedOut ?? [],
    strange: local.strange,
    passwordChangedAt: email ? passwordChangedAt(email) : undefined,
    openOrders: open,
    heldOrders: held,
    heldTotal: held.reduce((sum, order) => sum + order.toYou, 0),

    setCrafts: (crafts: string[], pending: boolean) => update(() => (pending ? { craftsPending: crafts } : { crafts, craftsPending: undefined })),
    setBanner: (banner: string) => update(() => ({ banner })),
    setPhoto: (photo: string | null) => update(() => ({ photo })),
    setOldLink: (slug: string) => update(() => ({ oldLink: { slug, until: Date.now() + 90 * DAY } })),
    setAddress: (address: PickupAddress) => update(() => ({ address, addressAt: Date.now() })),
    setPacking: (packing: 0 | 1 | 2) => update(() => ({ packing })),
    setShipsTo: (codes: string[], added: string[] = []) =>
      update((current) => ({ shipsTo: codes, added: { ...current.added, ...Object.fromEntries(added.map((code) => [code, Date.now()])) } })),
    setPolicies: (policies: Policies) => update(() => ({ policies, policyOutbox: undefined })),
    queuePolicies: (policies: Policies) => update(() => ({ policyOutbox: policies })),
    uploadId: (type: string) => update(() => ({ id: { type, at: Date.now() } })),
    setAlert: (id: string, channels: AlertChannels) => update((current) => ({ alerts: { ...current.alerts, [id]: channels } })),
    setQuiet: (quiet: Quiet) => update(() => ({ quiet })),
    setTwoStep: (twoStep: { on: boolean; method: "sms" | "whatsapp" | "app" }) => update(() => ({ twoStep })),
    setPhone: (phone: string) => update(() => ({ phone })),
    signOutDevice: (id: string) => update((current) => ({ signedOut: Array.from(new Set([...(current.signedOut ?? []), id])) })),
    setStrange: (answer: "me" | "not") => update(() => ({ strange: answer })),
  };
}

export type SettingsData = ReturnType<typeof useSettings>;
