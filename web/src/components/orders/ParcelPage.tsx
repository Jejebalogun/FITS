"use client";

import Link from "next/link";

import type { ParcelUpdate } from "@/components/marketplace/ShopperProvider";
import Breadcrumb, { type Crumb } from "@/components/marketplace/Breadcrumb";
import EmptyPanel, { PanelAction, PanelBody } from "@/components/marketplace/EmptyPanel";
import AccountNav from "@/components/orders/AccountNav";
import { asideStatus, type ParcelView, type Status } from "@/components/orders/status";
import { useOrders } from "@/components/orders/useOrders";
import { pieceName } from "@/lib/cases";
import { money, parcelOf, parcelTotal, type TrackedOrder } from "@/lib/orders";

export type LoadedParcel = ParcelView & {
  patch: (patch: ParcelUpdate) => void;
  signedIn: boolean;
};

/** Loads one parcel of one order, or says why it can't. */
export function ParcelGate({
  orderId,
  slug,
  framed = false,
  children,
}: {
  orderId: string;
  slug: string;
  /** Inside the account sidebar, as the tracker and confirm pages are. */
  framed?: boolean;
  children: (parcel: LoadedParcel) => React.ReactNode;
}) {
  const { ready, orders, now, stageOf, updateOf, update, signedIn } = useOrders();

  if (!ready) return <PageSkeleton framed={framed} />;

  const order = orders.find((item) => item.id === orderId);
  const parcel = order && parcelOf(order, slug);
  if (!order || !parcel) {
    const missing = <OrderMissing orderId={orderId} signedIn={signedIn} />;
    return framed ? <AccountFrame>{missing}</AccountFrame> : <main className={PAGE}>{missing}</main>;
  }

  return (
    <>
      {children({
        order,
        parcel,
        stage: stageOf(order, slug),
        update: updateOf(order, slug),
        now,
        patch: (patch) => update(order, slug, patch),
        signedIn,
      })}
    </>
  );
}

export const PAGE = "mx-auto w-full max-w-[90rem] px-6 pb-24 pt-7";

export function PageSkeleton({ framed = false }: { framed?: boolean }) {
  const body = (
    <div aria-hidden className="motion-safe:animate-pulse">
      <div className="h-4 w-56 rounded-full bg-sand/70" />
      <div className="mt-4 h-10 w-96 max-w-full rounded-full bg-sand/70" />
      <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="h-[26rem] rounded-3xl bg-white/70" />
        <div className="h-56 rounded-3xl bg-white/70" />
      </div>
    </div>
  );
  return framed ? <AccountFrame>{body}</AccountFrame> : <main className={PAGE}>{body}</main>;
}

export function OrderMissing({ orderId, signedIn }: { orderId: string; signedIn: boolean }) {
  return (
    <EmptyPanel icon="cart" title={`We can't find order ${orderId} here`} className="">
      <PanelBody>
        {signedIn
          ? "It isn't one of your orders. Check the number in your receipt email."
          : "Orders placed on another device show up once you log in. Your receipt email has the order number."}
      </PanelBody>
      <div className="mt-7 flex flex-wrap gap-3">
        <PanelAction href="/account/orders">My purchases</PanelAction>
        {!signedIn && (
          <PanelAction variant="secondary" href={`/login?next=/orders/${orderId}`}>
            Log in
          </PanelAction>
        )}
      </div>
    </EmptyPanel>
  );
}

/** The account sidebar beside the page, as the purchases list has it. */
export function AccountFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-[90rem] flex-col gap-8 px-6 pb-24 pt-8 lg:flex-row lg:gap-14">
      <AccountNav />
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}

export function PageTitle({
  crumbs,
  title,
  subtitle,
  chip,
  chipTone = "forest",
}: {
  crumbs: Crumb[];
  /** Left out when the page's heading sits inside its first card. */
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  chip?: string;
  /** Clay when the parcel is waiting on the buyer. */
  chipTone?: "forest" | "clay";
}) {
  if (!title) return <Breadcrumb items={crumbs} />;
  return (
    <>
      <Breadcrumb items={crumbs} />
      <div className="mt-2 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h1 className="font-display text-4xl leading-tight text-forest sm:text-[2.6rem]">{title}</h1>
          {subtitle && <p className="mt-1 text-lg text-forest/70">{subtitle}</p>}
        </div>
        {chip && (
          <span
            className={`mt-2 rounded-full px-4 py-1.5 font-mono text-xs font-bold uppercase tracking-[0.2em] ${
              chipTone === "clay" ? "bg-clay-wash text-clay-deep" : "bg-sage text-forest"
            }`}
          >
            {chip}
          </span>
        )}
      </div>
    </>
  );
}

/** Breadcrumbs for a page about one parcel: My purchases / FT-20418 / … */
export function parcelCrumbs(order: TrackedOrder, page: string): Crumb[] {
  return [
    { label: "My purchases", href: "/account/orders" },
    { label: order.id, href: `/orders/${order.id}` },
    { label: page },
  ];
}

type Aside = {
  status?: Status;
  /** "Held for this piece", "You paid", "Refunded". */
  heldLabel?: string;
  heldValue?: string;
  money?: { title: string; body: React.ReactNode };
};

/**
 * The full-width layout most parcel pages use: title and step chip across the
 * top, the page's own cards on the left, the piece and the money on the right.
 */
export function ParcelLayout({
  view,
  crumb,
  title,
  subtitle,
  chip,
  aside = {},
  children,
}: {
  view: ParcelView;
  crumb: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  chip?: string;
  aside?: Aside;
  children: React.ReactNode;
}) {
  return (
    <main className={PAGE}>
      <PageTitle crumbs={parcelCrumbs(view.order, crumb)} title={title} subtitle={subtitle} chip={chip} />
      <div className="mt-7 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="min-w-0">{children}</div>
        <ParcelAside view={view} {...aside} />
      </div>
    </main>
  );
}

export function ParcelAside({ view, status, heldLabel, heldValue, money: moneyNote }: { view: ParcelView } & Aside) {
  const { order, parcel, stage } = view;
  const refunded = stage.kind === "cancelled" || stage.kind === "declined";
  const label =
    heldLabel ??
    (refunded ? "Refunded" : stage.kind === "confirmed" ? "You paid" : "Held for this piece");
  const value = heldValue ?? money(order, parcelTotal(order, parcel));
  return (
    <div className="space-y-5 lg:sticky lg:top-6">
      <PieceCard view={view} status={status ?? asideStatus(view)} footer={[label, value]} />
      <MoneyCard {...(moneyNote ?? defaultMoney(view))} />
    </div>
  );
}

export function PieceCard({
  view,
  status,
  footer,
}: {
  view: ParcelView;
  status: Status;
  footer?: [string, string];
}) {
  const { parcel } = view;
  const first = parcel.lines[0];
  const more = parcel.lines.length - 1;
  return (
    <section className="rounded-3xl border border-forest/[0.06] bg-white p-6">
      <div className="flex gap-4">
        <Link
          href={`/product/${first.product.id}`}
          aria-label={first.product.name}
          className={`h-24 w-20 shrink-0 rounded-xl ${first.product.tone}`}
        />
        <div className="min-w-0">
          <p className="text-lg font-semibold leading-snug text-forest">
            {first.product.name}
            {more > 0 && <span className="font-normal text-forest/60"> + {more} more</span>}
          </p>
          <p className="mt-1 flex items-center gap-2 text-forest/70">
            <span aria-hidden className={`h-5 w-5 shrink-0 rounded-full ${parcel.creator.tone}`} />
            <span className="truncate">
              {parcel.creator.name}
              {parcel.creator.verified && <span className="text-forest"> ✓</span>}
            </span>
          </p>
          <p className={`mt-1.5 font-semibold ${status.tone === "clay" ? "text-clay-deep" : "text-forest"}`}>
            {status.text}
          </p>
        </div>
      </div>
      {footer && (
        <div className="mt-5 flex justify-between gap-3 border-t border-forest/10 pt-4">
          <span className="text-forest/70">{footer[0]}</span>
          <span className="font-semibold text-forest">{footer[1]}</span>
        </div>
      )}
    </section>
  );
}

export function MoneyCard({
  title,
  body,
  eyebrow,
  large = false,
}: {
  title: string;
  body: React.ReactNode;
  eyebrow?: string;
  /** A date or amount that is the point of the card. */
  large?: boolean;
}) {
  return (
    <section className="rounded-3xl bg-forest-deep p-6 text-cream">
      {eyebrow && (
        <p className="mb-3 font-mono text-xs font-bold uppercase tracking-[0.22em] text-clay-soft">{eyebrow}</p>
      )}
      {title && <h2 className={large ? "font-display text-3xl" : eyebrow ? "text-lg" : "font-semibold"}>{title}</h2>}
      <div className={`${title ? "mt-1.5 text-sm" : ""} leading-relaxed text-cream/75`}>{body}</div>
    </section>
  );
}

function defaultMoney(view: ParcelView) {
  const { parcel, stage } = view;
  const short = parcel.creator.shortName;
  switch (stage.kind) {
    case "problem":
      return {
        title: "Your money stays held",
        body: `${short} isn't paid while a problem is open. Reporting one can't cost you anything.`,
      };
    case "confirmed":
      return { title: `${short} has been paid`, body: "Your receipt stays in My purchases." };
    case "cancelled":
    case "declined":
      return { title: "Nothing else to do", body: `We'll email you when the refund lands. ${short} has been told.` };
    default:
      return {
        title: "Your money is held by FITS",
        body: `${short} is paid only once you confirm the ${pieceName(parcel)} arrived.`,
      };
  }
}

