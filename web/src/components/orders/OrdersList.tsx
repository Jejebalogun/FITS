"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

import EmptyPanel, { PanelBody } from "@/components/marketplace/EmptyPanel";
import { useShopper } from "@/components/marketplace/ShopperProvider";
import { AccountFrame } from "@/components/orders/ParcelPage";
import {
  listAlert,
  listMeta,
  listNote,
  listStatus,
  parcelHref,
  type ParcelView,
} from "@/components/orders/status";
import { Action, StarRow, Toast, copyText } from "@/components/orders/ui";
import { useOrders } from "@/components/orders/useOrders";
import { products } from "@/data/marketplace";
import {
  isMadeToOrder,
  needsAction,
  bucketOf,
  type Bucket,
} from "@/lib/orders";

const TABS: { key: Bucket; label: string }[] = [
  { key: "progress", label: "In progress" },
  { key: "delivered", label: "Delivered" },
  { key: "refunded", label: "Cancelled and refunds" },
];

const HELD_TONE =
  products.find((product) => product.id === "aso-oke-wrap-dress")?.tone ??
  "bg-sand";

export default function OrdersList() {
  const { ready, orders, now, stageOf, updateOf, signedIn, email } =
    useOrders();
  const shopper = useShopper();
  const [tab, setTab] = useState<Bucket>("progress");
  const [query, setQuery] = useState("");
  const [finding, setFinding] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const clearToast = useCallback(() => setToast(null), []);

  const views: (ParcelView & { bucket: Bucket })[] = orders.flatMap((order) =>
    order.summary.parcels.map((parcel) => {
      const stage = stageOf(order, parcel.creator.slug);
      return {
        order,
        parcel,
        stage,
        update: updateOf(order, parcel.creator.slug),
        now,
        bucket: bucketOf(stage),
      };
    }),
  );

  const needle = query.trim().toLowerCase();
  const found = needle
    ? views.filter((view) =>
        [
          view.order.id,
          view.parcel.creator.name,
          ...view.parcel.lines.map((item) => item.product.name),
        ].some((text) => text.toLowerCase().includes(needle)),
      )
    : views;
  const counts = Object.fromEntries(
    TABS.map((item) => [
      item.key,
      found.filter((view) => view.bucket === item.key).length,
    ]),
  ) as Record<Bucket, number>;
  const shown = found
    .filter((view) => view.bucket === tab)
    // What's waiting on the buyer comes first, then the newest.
    .sort((a, b) => Number(waits(b)) - Number(waits(a)));

  if (ready && views.length === 0) {
    return (
      <AccountFrame>
        <h1 className="font-display text-4xl text-forest sm:text-5xl">
          My purchases
        </h1>
        <section className="mt-7 flex flex-col items-center gap-10 rounded-3xl bg-white px-8 py-12 sm:flex-row sm:px-14">
          <span
            aria-hidden
            className={`h-48 w-48 shrink-0 rounded-full sm:h-56 sm:w-56 ${HELD_TONE}`}
          />
          <div className="min-w-0 text-center sm:text-left">
            <h2 className="font-display text-3xl text-forest">No orders yet</h2>
            <p className="mt-3 max-w-2xl text-lg text-forest/70">
              When you order, every parcel appears here with photos from the
              creator as it&rsquo;s made, and tracking once it ships.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3 sm:justify-start">
              <Action href="/shop">Start shopping</Action>
              {shopper.saved.length > 0 && (
                <Action variant="secondary" href="/account/wishlist">
                  See your {shopper.saved.length} saved{" "}
                  {shopper.saved.length === 1 ? "piece" : "pieces"}
                </Action>
              )}
            </div>
            {!signedIn ? (
              <p className="mt-5 text-forest/70">
                Ordered on another device?{" "}
                <Link href="/login?next=/account/orders" className={linkClass}>
                  Log in to see it →
                </Link>
              </p>
            ) : (
              <button
                type="button"
                onClick={() => setFinding((value) => !value)}
                className={`mt-5 ${linkClass}`}
              >
                Ordered as a guest? Find that order →
              </button>
            )}
            {finding && <FindOrder onClose={() => setFinding(false)} />}
          </div>
        </section>
      </AccountFrame>
    );
  }

  return (
    <AccountFrame>
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <h1 className="font-display text-4xl text-forest sm:text-5xl">
          My purchases
        </h1>
        <SearchOrders value={query} onChange={setQuery} />
      </div>
      <p className="mt-2 text-lg text-forest/70">
        Every order, one card per parcel.{" "}
        {signedIn ? (
          "Guests' orders appear here once they make an account."
        ) : (
          <>
            Showing orders placed on this device —{" "}
            <Link href="/login?next=/account/orders" className={linkClass}>
              log in
            </Link>{" "}
            to see the rest.
          </>
        )}
      </p>

      <div
        role="tablist"
        aria-label="Purchases"
        className="mt-7 flex gap-9 overflow-x-auto border-b border-forest/15"
      >
        {TABS.map((item) => {
          const active = item.key === tab;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              id={`tab-${item.key}`}
              aria-selected={active}
              aria-controls="purchases-panel"
              onClick={() => setTab(item.key)}
              className={`-mb-px flex items-center gap-2.5 whitespace-nowrap border-b-[3px] pb-3.5 text-lg font-semibold transition-colors ${
                active
                  ? "border-clay text-forest"
                  : "border-transparent text-forest/50 hover:text-forest/75"
              }`}
            >
              {item.label}
              <span className="rounded-full bg-sand px-2.5 py-0.5 text-sm font-medium text-forest/70">
                {ready ? counts[item.key] : "–"}
              </span>
            </button>
          );
        })}
      </div>

      <div
        id="purchases-panel"
        role="tabpanel"
        aria-labelledby={`tab-${tab}`}
        className="mt-6"
      >
        {!ready ? (
          <ListSkeleton />
        ) : needle && found.length === 0 ? (
          <EmptyPanel
            icon="search"
            title={`No orders for "${query.trim()}"`}
            className=""
          >
            <PanelBody>
              We searched all your orders — in progress, delivered and refunded.
              If you ordered it as a guest with another email, add that order
              here.
            </PanelBody>
            <div className="mt-7 flex flex-wrap justify-center gap-3 sm:justify-start">
              <Action variant="secondary" onClick={() => setQuery("")}>
                Clear search
              </Action>
              <Action variant="secondary" onClick={() => setFinding(true)}>
                Find a guest order
              </Action>
              <Action href={`/search?q=${encodeURIComponent(query.trim())}`}>
                Shop {query.trim()}
              </Action>
            </div>
            {finding && <FindOrder onClose={() => setFinding(false)} />}
          </EmptyPanel>
        ) : shown.length === 0 ? (
          <p className="rounded-3xl bg-white px-8 py-10 text-lg text-forest/70">
            {needle
              ? `Nothing ${tab === "progress" ? "in progress" : tab === "delivered" ? "delivered" : "cancelled or refunded"} matches "${query.trim()}".`
              : tab === "progress"
                ? "Nothing on its way right now."
                : tab === "delivered"
                  ? "Nothing delivered yet."
                  : "Nothing cancelled, refunded or in dispute."}
          </p>
        ) : (
          <ul className="space-y-4">
            {shown.map((view) => (
              <li key={`${view.order.id}/${view.parcel.creator.slug}`}>
                <ParcelRow view={view} onCopied={setToast} />
              </li>
            ))}
          </ul>
        )}

        {ready && signedIn && email && (
          <div className="mt-4 rounded-3xl border border-forest/[0.06] bg-white/60 px-6 py-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-forest/75">
                Looking for something you ordered as a guest? Orders placed with{" "}
                <strong className="font-semibold text-forest">{email}</strong>{" "}
                are added automatically.
              </p>
              <button
                type="button"
                onClick={() => setFinding((value) => !value)}
                className={linkClass}
              >
                Find an order
              </button>
            </div>
            {finding && !(needle && found.length === 0) && (
              <FindOrder onClose={() => setFinding(false)} />
            )}
          </div>
        )}
      </div>

      <Toast message={toast} onDone={clearToast} />
    </AccountFrame>
  );
}

const linkClass =
  "font-medium text-clay transition-colors hover:text-clay-deep";

function waits(view: ParcelView) {
  return needsAction(view.stage) || listAlert(view) !== null;
}

function SearchOrders({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative w-full sm:w-96">
      <span
        aria-hidden
        className="pointer-events-none absolute left-5 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full border-2 border-forest/50"
      />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label="Search your orders"
        placeholder="Search your orders"
        className="h-14 w-full rounded-full border border-forest/15 bg-white pl-12 pr-12 text-lg text-forest outline-none placeholder:text-forest/45 focus:border-2 focus:border-forest [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-4 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-xl text-forest/60 hover:bg-sand/60 hover:text-forest"
        >
          ×
        </button>
      )}
    </div>
  );
}

function ListSkeleton() {
  return (
    <div aria-hidden className="space-y-4 motion-safe:animate-pulse">
      {[0, 1, 2].map((key) => (
        <div key={key} className="flex gap-6 rounded-3xl bg-white p-6">
          <div className="h-32 w-28 shrink-0 rounded-xl bg-sand/70" />
          <div className="flex-1 space-y-4 pt-1">
            <div className="h-3.5 w-1/5 rounded-full bg-sand/70" />
            <div className="h-5 w-2/5 rounded-full bg-sand/70" />
            <div className="h-4 w-3/5 rounded-full bg-sand/70" />
            <div className="h-1.5 w-full rounded-full bg-sand/70" />
          </div>
          <div className="hidden w-56 shrink-0 space-y-3 sm:block">
            <div className="h-12 rounded-full bg-sand/70" />
            <div className="h-12 rounded-full bg-sand/70" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Orders live on the device for now, so finding one means matching its number here. */
function FindOrder({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { orders } = useOrders();
  const [value, setValue] = useState("");
  const [missing, setMissing] = useState<string | null>(null);

  return (
    <form
      className="mt-5 flex flex-wrap items-start gap-3 text-left"
      onSubmit={(event) => {
        event.preventDefault();
        const id = value.trim().toUpperCase().replace(/^FT-?/, "FT-");
        if (!id) return;
        if (orders.some((order) => order.id === id))
          router.push(`/orders/${id}`);
        else setMissing(id);
      }}
    >
      <label className="min-w-0 flex-1">
        <span className="sr-only">Order number</span>
        <input
          autoFocus
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setMissing(null);
          }}
          placeholder="Order number, like FT-20418"
          className="h-12 w-full rounded-full border border-forest/20 bg-white px-5 font-mono text-forest outline-none focus:border-forest"
        />
      </label>
      <button
        type="submit"
        className="h-12 rounded-full bg-forest px-6 font-semibold text-cream hover:bg-forest-deep"
      >
        Find it
      </button>
      <button
        type="button"
        onClick={onClose}
        className="h-12 px-2 font-medium text-forest/60 hover:text-forest"
      >
        Cancel
      </button>
      {missing && (
        <p role="alert" className="basis-full text-clay-deep">
          {missing} isn&rsquo;t on this device. The link in its receipt email
          opens it anywhere — log in with the email you used and it joins this
          list.
        </p>
      )}
    </form>
  );
}

function ParcelRow({
  view,
  onCopied,
}: {
  view: ParcelView;
  onCopied: (message: string) => void;
}) {
  const { order, parcel, stage } = view;
  const [copied, setCopied] = useState(false);
  const status = listStatus(view);
  const alert = listAlert(view);
  const note = listNote(view);
  const first = parcel.lines[0];
  const more = parcel.lines.length - 1;
  const short = parcel.creator.shortName;
  const message = `/account/messages?thread=${order.id}/${parcel.creator.slug}`;
  const inProgress = bucketOf(stage) === "progress";
  const refunded = stage.kind === "declined" || stage.kind === "cancelled";

  const actions = (() => {
    switch (stage.kind) {
      case "shipped":
        return (
          <>
            <Action href={parcelHref(order, parcel)}>Track parcel</Action>
            {copied ? (
              <span className="inline-flex h-12 items-center justify-center rounded-full bg-sage font-semibold text-forest">
                ✓ Copied
              </span>
            ) : (
              <Action
                variant="secondary"
                onClick={async () => {
                  if (await copyText(stage.tracking.replace(/\s/g, ""))) {
                    setCopied(true);
                    onCopied(`Tracking number copied — ${stage.tracking}`);
                    window.setTimeout(() => setCopied(false), 3200);
                  }
                }}
              >
                Copy tracking no.
              </Action>
            )}
          </>
        );
      case "delivered":
        return (
          <>
            <Action href={parcelHref(order, parcel, "confirm")}>
              It&rsquo;s all good
            </Action>
            <Action
              variant="secondary"
              href={parcelHref(order, parcel, "problem")}
            >
              There&rsquo;s a problem
            </Action>
          </>
        );
      case "confirmed":
        return stage.review ? (
          <>
            <Action href={parcelHref(order, parcel, "again")}>
              Order again
            </Action>
            <Action variant="secondary" href={`/orders/${order.id}/receipt`}>
              Receipt
            </Action>
          </>
        ) : (
          <>
            <Action href={parcelHref(order, parcel, "review")}>
              Write a review
            </Action>
            <Action
              variant="secondary"
              href={parcelHref(order, parcel, "again")}
            >
              Order again
            </Action>
          </>
        );
      case "declined":
      case "cancelled":
        return (
          <>
            <Action variant="secondary" href={`/orders/${order.id}/receipt`}>
              Receipt
            </Action>
            <Action
              variant="secondary"
              href={parcelHref(order, parcel, "cancelled")}
            >
              Similar pieces
            </Action>
          </>
        );
      case "problem":
        return (
          <>
            <Action href={parcelHref(order, parcel, "case")}>
              Open the case
            </Action>
            <Action variant="secondary" href={message}>
              Message
            </Action>
          </>
        );
      case "late":
        return (
          <>
            <Action href={parcelHref(order, parcel)}>See options</Action>
            <Action variant="secondary" href={message}>
              Message {short}
            </Action>
          </>
        );
      default:
        return (
          <>
            <Action href={parcelHref(order, parcel)}>Track order</Action>
            <Action variant="secondary" href={message}>
              Message {short}
            </Action>
          </>
        );
    }
  })();

  return (
    <article
      className={`rounded-3xl bg-white p-5 sm:p-6 ${alert ? "border-2 border-clay/40" : "border border-forest/[0.06]"}`}
    >
      {alert && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl border border-clay/30 bg-clay-wash/40 px-5 py-3">
          <p className="text-forest">
            <span aria-hidden className="mr-2 font-bold text-clay-deep">
              !
            </span>
            {alert.text}
          </p>
          <Link href={alert.href} className={linkClass}>
            {alert.action}
          </Link>
        </div>
      )}
      <div className="flex flex-col gap-5 md:flex-row">
        <div className="flex min-w-0 flex-1 gap-4 sm:gap-5">
          <Link
            href={parcelHref(order, parcel)}
            aria-label={`${first.product.name}, order ${order.id}`}
            className={`h-24 w-20 shrink-0 rounded-xl sm:h-32 sm:w-28 ${first.product.tone} ${refunded ? "opacity-70" : ""}`}
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-4">
              <p
                className={`font-mono text-xs font-bold uppercase tracking-[0.22em] ${
                  status.tone === "clay" ? "text-clay-deep" : "text-forest"
                }`}
              >
                {status.text}
                {stage.kind === "confirmed" && stage.review && (
                  <>
                    {" "}
                    <StarRow
                      stars={stage.review.stars}
                      size="text-sm"
                      label={`${stage.review.stars} stars`}
                    />
                  </>
                )}
              </p>
              <p className="shrink-0 font-mono text-sm text-forest/55">
                {order.id}
              </p>
            </div>
            <h2 className="mt-1.5 font-display text-2xl text-forest">
              <Link
                href={parcelHref(order, parcel)}
                className="hover:text-clay-deep"
              >
                {first.product.name}
                {more > 0 && (
                  <span className="font-sans text-lg font-normal text-forest/60">
                    {" "}
                    + {more} more
                  </span>
                )}
              </Link>
            </h2>
            <p className="mt-1 text-forest/65">{listMeta(view)}</p>
            {note && <p className="mt-3 text-forest/85">{note}</p>}
            {inProgress && <Progress view={view} />}
          </div>
        </div>
        <div className="grid shrink-0 gap-3 sm:grid-cols-2 md:w-56 md:grid-cols-1 md:content-start">
          {actions}
        </div>
      </div>
    </article>
  );
}

/** Four bars under a parcel still on its way: accepted, made or packed, shipped, delivered. */
function Progress({ view }: { view: ParcelView }) {
  const { stage, parcel } = view;
  const reached =
    { confirming: 0, packing: 2, making: 2, late: 2, shipped: 3 }[
      stage.kind as string
    ] ?? 0;
  const labels = [
    "Accepted",
    isMadeToOrder(parcel) ? "Being made" : "Packed",
    "Shipped",
    "Delivered",
  ];
  return (
    <ol aria-label="Progress" className="mt-5 grid grid-cols-4 gap-2">
      {labels.map((label, index) => {
        const done = index < reached;
        const late = stage.kind === "late" && index === reached - 1;
        return (
          <li key={label}>
            <span
              aria-hidden
              className={`block h-1.5 rounded-full ${late ? "bg-clay" : done ? "bg-forest" : "bg-forest/10"}`}
            />
            <span
              className={`mt-2 block text-sm ${done ? "font-medium text-forest" : "text-forest/50"}`}
            >
              {label}
              <span className="sr-only">{done ? ", done" : ", not yet"}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
