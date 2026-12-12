"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { useAccount } from "@/components/account/useAccount";
import { useSession } from "@/components/auth/SessionProvider";
import MarketplaceProductCard from "@/components/marketplace/MarketplaceProductCard";
import { useShopper, type Channel, type NotificationTopic } from "@/components/marketplace/ShopperProvider";
import { AccountFrame } from "@/components/orders/ParcelPage";
import { parcelHref } from "@/components/orders/status";
import { Action, Card, Eyebrow, Switch, Toast } from "@/components/orders/ui";
import { useOrders } from "@/components/orders/useOrders";
import { findAccount } from "@/data/accounts";
import { products } from "@/data/marketplace";
import { bucketOf, formatWindow, dueWindow } from "@/lib/orders";

type Tab = "notifications" | "account" | "privacy";
const TABS: { key: Tab; label: string }[] = [
  { key: "notifications", label: "Notifications" },
  { key: "account", label: "Account and security" },
  { key: "privacy", label: "Privacy and data" },
];

export default function Settings({ tab: initial }: { tab?: string }) {
  const router = useRouter();
  const { ready } = useAccount();
  const tab: Tab = TABS.some((item) => item.key === initial) ? (initial as Tab) : "notifications";
  const [toast, setToast] = useState<string | null>(null);
  const clearToast = useCallback(() => setToast(null), []);

  return (
    <AccountFrame>
      <h1 className="font-display text-4xl text-forest sm:text-5xl">Settings</h1>
      <div role="tablist" aria-label="Settings" className="mt-6 flex gap-8 overflow-x-auto border-b border-forest/15">
        {TABS.map((item) => {
          const active = item.key === tab;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              id={`settings-${item.key}`}
              aria-selected={active}
              aria-controls="settings-panel"
              onClick={() => router.replace(`/account/settings?tab=${item.key}`, { scroll: false })}
              className={`-mb-px whitespace-nowrap border-b-[3px] pb-3 text-lg font-semibold transition-colors ${
                active ? "border-clay text-forest" : "border-transparent text-forest/50 hover:text-forest/75"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      <div id="settings-panel" role="tabpanel" aria-labelledby={`settings-${tab}`} className="mt-7">
        {!ready ? (
          <div aria-hidden className="h-80 rounded-3xl bg-white/70 motion-safe:animate-pulse" />
        ) : tab === "notifications" ? (
          <Notifications onSaved={() => setToast("Saved")} />
        ) : tab === "account" ? (
          <Security onToast={setToast} />
        ) : (
          <Privacy onToast={setToast} />
        )}
      </div>
      <Toast message={toast} onDone={clearToast} />
    </AccountFrame>
  );
}

// --- Notifications ------------------------------------------------------------------------

const ROWS: { key: NotificationTopic; title: string; sub: string; sms: boolean; locked?: boolean }[] = [
  { key: "orders", title: "Order updates", sub: "Accepted, shipped, delivered, running late", sms: true, locked: true },
  { key: "messages", title: "Messages from creators", sub: "Replies about your orders", sms: true },
  { key: "follows", title: "New from creators you follow", sub: "New pieces and restocks", sms: false },
  { key: "priceDrops", title: "Price drops on saved pieces", sub: "When something you saved gets cheaper", sms: false },
  { key: "editorial", title: "FITS Editorial", sub: "One email a week — stories and new makers", sms: false },
];
const CHANNELS: { key: Channel; label: string }[] = [
  { key: "email", label: "Email" },
  { key: "push", label: "Push" },
  { key: "sms", label: "SMS" },
];

function Notifications({ onSaved }: { onSaved: () => void }) {
  const { prefs, update } = useAccount();
  return (
    <>
      <div className="overflow-x-auto rounded-3xl border border-forest/[0.06] bg-white">
        <table className="w-full min-w-[40rem] text-left">
          <thead className="bg-sand/60">
            <tr>
              <th scope="col" className="px-6 py-4 font-mono text-xs font-bold uppercase tracking-[0.22em] text-forest/60">
                What
              </th>
              {CHANNELS.map((channel) => (
                <th key={channel.key} scope="col" className="w-28 px-4 py-4 text-center font-mono text-xs font-bold uppercase tracking-[0.22em] text-forest/60">
                  {channel.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-forest/10">
            {ROWS.map((row) => (
              <tr key={row.key}>
                <th scope="row" className="px-6 py-4 font-normal">
                  <span className="text-lg text-forest">
                    {row.title}
                    {row.locked && <span className="ml-2 font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest/50">Always on</span>}
                  </span>
                  <span className="block text-forest/60">{row.sub}</span>
                </th>
                {CHANNELS.map((channel) => (
                  <td key={channel.key} className="px-4 py-4 text-center">
                    {channel.key === "sms" && !row.sms ? (
                      <span aria-label="Not sent by SMS" className="text-forest/30">—</span>
                    ) : (
                      <span className="inline-flex justify-center">
                        <Switch
                          checked={row.locked ? true : Boolean(prefs[row.key][channel.key])}
                          disabled={row.locked}
                          label={`${row.title} by ${channel.label.toLowerCase()}`}
                          hideLabel
                          onChange={(on) => {
                            update((current) => ({
                              ...current,
                              prefs: { ...prefs, [row.key]: { ...prefs[row.key], [channel.key]: on } },
                            }));
                            onSaved();
                          }}
                        />
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-forest/60">
        Order updates can&rsquo;t be turned off — they&rsquo;re how you hear your money is safe. SMS is only sent to UK and
        Nigerian numbers. Changes save straight away.
      </p>
    </>
  );
}

// --- Account and security --------------------------------------------------------------------

function device() {
  if (typeof navigator === "undefined") return "This device";
  const ua = navigator.userAgent;
  const os = /iPhone/.test(ua) ? "iPhone" : /Android/.test(ua) ? "Android phone" : /Mac/.test(ua) ? "Mac" : /Windows/.test(ua) ? "Windows PC" : "This device";
  const browser = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser";
  return `This ${os} · ${browser}`;
}

function Security({ onToast }: { onToast: (text: string) => void }) {
  const router = useRouter();
  const shopper = useShopper();
  const { user, signOut } = useSession();
  const { account, update } = useAccount();
  const email = user?.email ?? "";
  const phone = account.phone ?? shopper.addresses.find((address) => address.isDefault)?.phone ?? "";
  const [editing, setEditing] = useState<"email" | "phone" | null>(null);
  const [draft, setDraft] = useState("");
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [here, setHere] = useState("This device");
  useEffect(() => setHere(device()), []);

  const label = "font-mono text-xs font-bold uppercase tracking-[0.22em] text-forest/55";

  return (
    <div className="space-y-5">
      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <p className={label}>Email</p>
          {editing === "email" ? (
            <form
              className="mt-3 space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(draft.trim())) return;
                setPendingEmail(draft.trim());
                setEditing(null);
              }}
            >
              <label className="block">
                <span className="sr-only">New email</span>
                <input autoFocus type="email" value={draft} onChange={(event) => setDraft(event.target.value)} className="h-12 w-full rounded-xl border border-forest/20 px-4 text-forest outline-none focus:border-forest" />
              </label>
              <div className="flex gap-3">
                <Action type="submit" variant="dark">Send a link</Action>
                <Action variant="secondary" onClick={() => setEditing(null)}>Cancel</Action>
              </div>
            </form>
          ) : (
            <>
              <p className="mt-2 text-lg text-forest">{email}</p>
              <p className="text-forest/70">✓ Confirmed</p>
              {pendingEmail && (
                <p role="status" className="mt-2 rounded-xl bg-sand/60 px-4 py-2.5 text-sm text-forest">
                  We sent a link to {pendingEmail}. Your email changes once you tap it.
                </p>
              )}
              <button type="button" onClick={() => { setDraft(""); setEditing("email"); }} className="mt-3 font-medium text-clay hover:text-clay-deep">
                Change email
              </button>
            </>
          )}
        </Card>
        <Card>
          <p className={label}>Phone</p>
          {editing === "phone" ? (
            <form
              className="mt-3 space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                if (draft.replace(/\D/g, "").length < 7) return;
                update((current) => ({ ...current, phone: draft.trim() }));
                setEditing(null);
                onToast("Phone number saved");
              }}
            >
              <label className="block">
                <span className="sr-only">Phone number</span>
                <input autoFocus inputMode="tel" value={draft} onChange={(event) => setDraft(event.target.value)} className="h-12 w-full rounded-xl border border-forest/20 px-4 text-forest outline-none focus:border-forest" />
              </label>
              <div className="flex gap-3">
                <Action type="submit" variant="dark">Save</Action>
                <Action variant="secondary" onClick={() => setEditing(null)}>Cancel</Action>
              </div>
            </form>
          ) : (
            <>
              <p className="mt-2 text-lg text-forest">{phone || "No phone number yet"}</p>
              <p className="text-forest/70">For delivery texts only</p>
              <button type="button" onClick={() => { setDraft(phone); setEditing("phone"); }} className="mt-3 font-medium text-clay hover:text-clay-deep">
                {phone ? "Change phone" : "Add a phone number"}
              </button>
            </>
          )}
        </Card>
      </div>

      <PasswordCard email={email} onDone={() => { update((current) => ({ ...current, passwordChangedAt: new Date().toISOString() })); onToast("Password updated"); }} />

      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <p className={label}>Log in with</p>
          <div className="mt-3 flex items-center justify-between gap-4">
            <p className="text-lg text-forest">{account.googleLinked ? `Google · ${email}` : "Email and password only"}</p>
            <button
              type="button"
              onClick={() => {
                update((current) => ({ ...current, googleLinked: !account.googleLinked }));
                onToast(account.googleLinked ? "Google disconnected — log in with your password" : "Google connected");
              }}
              className="font-medium text-forest/60 hover:text-forest"
            >
              {account.googleLinked ? "Disconnect" : "Connect Google"}
            </button>
          </div>
        </Card>
        <Card>
          <p className={label}>Signed in on</p>
          <ul className="mt-3 space-y-1 text-forest">
            <li>{here} — now</li>
            {!account.signedOutElsewhere && account.seeded && <li>iPhone · Safari · London — 2 days ago</li>}
          </ul>
          <div className="mt-3 flex gap-6 font-medium">
            <button
              type="button"
              onClick={() => {
                signOut();
                router.push("/logged-out");
              }}
              className="text-clay hover:text-clay-deep"
            >
              Log out
            </button>
            <button
              type="button"
              onClick={() => {
                update((current) => ({ ...current, signedOutElsewhere: true }));
                onToast("Logged out on every other device");
              }}
              className="text-forest/60 hover:text-forest"
            >
              Log out everywhere else
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}

function PasswordCard({ email, onDone }: { email: string; onDone: () => void }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState<string | null>(null);
  const long = next.length >= 8;
  const notEmail = next.length > 0 && next.toLowerCase() !== email.toLowerCase() && !email.toLowerCase().startsWith(next.toLowerCase());
  const matches = next.length > 0 && next === again;
  const label = "font-mono text-xs font-bold uppercase tracking-[0.22em] text-forest/55";
  const input = "mt-2 h-14 w-full rounded-xl border border-forest/15 bg-white px-5 text-lg text-forest outline-none focus:border-2 focus:border-forest";
  const check = (ok: boolean, text: string) => (
    <li className={ok ? "text-forest" : "text-forest/45"}>
      {ok ? "✓" : "○"} {text}
    </li>
  );

  return (
    <Card>
      <h2 className="text-xl font-semibold text-forest">Change password</h2>
      <form
        className="mt-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const known = findAccount(email);
          if (known && current !== known.password) {
            setError("That isn't your current password.");
            return;
          }
          if (!current) {
            setError("Add your current password first.");
            return;
          }
          if (!long || !notEmail || !matches) return;
          setCurrent("");
          setNext("");
          setAgain("");
          setError(null);
          onDone();
        }}
      >
        <div className="grid gap-5 md:grid-cols-3">
          <label className="block">
            <span className={label}>Current password</span>
            <input type="password" autoComplete="current-password" value={current} onChange={(event) => { setCurrent(event.target.value); setError(null); }} aria-invalid={Boolean(error)} className={input} />
          </label>
          <label className="block">
            <span className={label}>New password</span>
            <input type="password" autoComplete="new-password" value={next} onChange={(event) => setNext(event.target.value)} className={input} />
          </label>
          <label className="block">
            <span className={label}>Type it again</span>
            <input type="password" autoComplete="new-password" value={again} onChange={(event) => setAgain(event.target.value)} className={input} />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm" aria-live="polite">
              {check(long, "At least 8 characters")}
              {check(notEmail, "Not your email")}
              {check(matches, "Both match")}
            </ul>
            {error && <p role="alert" className="mt-2 text-sm text-clay-deep">{error}</p>}
          </div>
          <Action type="submit" disabled={!long || !notEmail || !matches}>
            Update password
          </Action>
        </div>
      </form>
    </Card>
  );
}

// --- Privacy and data -------------------------------------------------------------------------

function Privacy({ onToast }: { onToast: (text: string) => void }) {
  const router = useRouter();
  const { user, signOut } = useSession();
  const { account, update, giftBalance } = useAccount();
  const { ready, orders, stageOf } = useOrders();
  const [confirming, setConfirming] = useState(false);

  // An order still under way keeps the account: a refund needs somewhere to go.
  const open = ready
    ? orders.flatMap((order) =>
        order.summary.parcels
          .map((parcel) => ({ order, parcel, stage: stageOf(order, parcel.creator.slug) }))
          .filter(({ stage }) => bucketOf(stage) === "progress" || stage.kind === "delivered" || stage.kind === "problem"),
      )
    : [];
  const first = open[0];
  const orderCount = new Set(open.map((item) => item.order.id)).size;

  return (
    <div className="space-y-5">
      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <h2 className="text-xl font-semibold text-forest">Download your data</h2>
          <p className="mt-1 text-forest/70">Your orders, reviews, measurements and messages as one file, emailed within a day.</p>
          {account.dataRequestedAt ? (
            <p role="status" className="mt-5 rounded-xl bg-sage/70 px-5 py-3.5 text-forest">
              ✓ Requested — it&rsquo;s on its way to {user?.email}.
            </p>
          ) : (
            <Action
              variant="secondary"
              className="mt-5 w-full"
              onClick={() => {
                update((current) => ({ ...current, dataRequestedAt: new Date().toISOString() }));
                onToast("We'll email your data within a day");
              }}
            >
              Request my data
            </Action>
          )}
        </Card>
        <Card>
          <h2 className="text-xl font-semibold text-forest">Personalised picks</h2>
          <div className="mt-3">
            <Switch
              checked={account.personalised ?? true}
              onChange={(on) => {
                update((current) => ({ ...current, personalised: on }));
                onToast(on ? "Picks will use what you view and save" : "Picks won't use what you view and save");
              }}
              label="Use what I view and save to suggest pieces"
            />
          </div>
        </Card>
      </div>

      <section className="rounded-3xl border-2 border-clay/30 bg-white p-6 sm:p-7">
        <h2 className="text-2xl font-semibold text-clay-deep">Delete my account</h2>
        {first && (
          <p className="mt-4 rounded-2xl border border-clay/30 bg-clay-wash/40 px-5 py-4 text-forest">
            <strong className="font-semibold">
              You have {orderCount} {orderCount === 1 ? "order" : "orders"} still in progress
            </strong>{" "}
            — the {first.parcel.lines[0].product.name.toLowerCase()} from {first.parcel.creator.name}
            {["confirming", "packing", "making", "late"].includes(first.stage.kind) &&
              `, arriving ${formatWindow(first.order, dueWindow(first.parcel, first.stage))}`}
            {open.length > 1 && ` and ${open.length - 1} more ${open.length === 2 ? "piece" : "pieces"}`}. You can delete your account once{" "}
            {open.length === 1 ? "it's" : "they're"} delivered and the 7-day window has closed, so a refund can still reach
            you if something goes wrong.
          </p>
        )}
        <h3 className="mt-5 font-semibold text-forest">When you do delete it</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-forest/75">
          <li>Your profile, saved pieces, measurements and addresses are erased within 30 days</li>
          <li>Reviews stay up, shown as &ldquo;A FITS buyer&rdquo;</li>
          <li>Order records are kept for 6 years, as Nigerian and UK tax law requires</li>
          {giftBalance > 0 && <li>Your gift card balance (£{giftBalance.toFixed(2)}) is lost</li>}
        </ul>
        {confirming && !first ? (
          <div className="mt-6 rounded-2xl bg-clay-wash/40 p-5">
            <p className="font-semibold text-forest">Delete your account for good?</p>
            <p className="text-forest/70">You&rsquo;ll be logged out straight away. This can&rsquo;t be undone after 30 days.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Action
                onClick={() => {
                  signOut();
                  router.push("/logged-out?deleted=1");
                }}
              >
                Yes, delete my account
              </Action>
              <Action variant="secondary" onClick={() => setConfirming(false)}>
                Keep my account
              </Action>
            </div>
          </div>
        ) : (
          <div className="mt-6 flex flex-wrap items-center gap-5">
            <Action disabled={Boolean(first)} onClick={() => setConfirming(true)}>
              Delete my account
            </Action>
            {first && (
              <Link href={parcelHref(first.order, first.parcel)} className="font-medium text-forest hover:text-clay-deep">
                See my order →
              </Link>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

// --- Logged out ----------------------------------------------------------------------------

export function LoggedOut({ deleted = false }: { deleted?: boolean }) {
  const picks = products.filter((product) => !product.soldOut).slice(0, 5);
  return (
    <main className="mx-auto w-full max-w-[90rem] px-6 pb-24 pt-20">
      <div className="mx-auto max-w-xl text-center">
        <span aria-hidden className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-sage text-3xl text-forest">
          ✓
        </span>
        <h1 className="mt-6 font-display text-4xl text-forest sm:text-5xl">
          {deleted ? "Your account is being deleted" : "You’ve logged out"}
        </h1>
        <p className="mt-4 text-lg text-forest/70">
          {deleted
            ? "It's erased within 30 days. Log in before then and it's as you left it."
            : "Your cart and saved pieces will be waiting when you log back in on this device or any other."}
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Action href="/login">Log in again</Action>
          <Action variant="secondary" href="/shop">
            Keep browsing
          </Action>
        </div>
      </div>
      <Eyebrow className="mt-20 text-center">While you&rsquo;re here</Eyebrow>
      <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {picks.map((product) => (
          <li key={product.id}>
            <MarketplaceProductCard product={product} />
          </li>
        ))}
      </ul>
    </main>
  );
}
