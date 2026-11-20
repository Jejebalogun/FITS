"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useSession } from "@/components/auth/SessionProvider";
import { useShopper } from "@/components/marketplace/ShopperProvider";
import {
  MoneyCard,
  OrderMissing,
  PAGE,
  PageSkeleton,
  PageTitle,
  PieceCard,
} from "@/components/orders/ParcelPage";
import {
  asideStatus,
  listMeta,
  listStatus,
  lowerFirst,
  parcelHref,
  type ParcelView,
} from "@/components/orders/status";
import { Action, Card, Done, Eyebrow, Facts } from "@/components/orders/ui";
import { useOrders } from "@/components/orders/useOrders";
import { formatAmount } from "@/data/markets";
import { dateOf, daysAgo, money, parcelTotal, type TrackedOrder } from "@/lib/orders";

/** Every parcel of one order, for the order as a whole. */
function useOrder(orderId: string) {
  const { ready, orders, now, stageOf, updateOf, signedIn, email } = useOrders();
  const order = orders.find((item) => item.id === orderId);
  const views: ParcelView[] = order
    ? order.summary.parcels.map((parcel) => ({
        order,
        parcel,
        stage: stageOf(order, parcel.creator.slug),
        update: updateOf(order, parcel.creator.slug),
        now,
      }))
    : [];
  return { ready, order, views, signedIn, email, now };
}

function orderLine(order: TrackedOrder) {
  const pieces = order.summary.pieceCount;
  const parcels = order.summary.parcels.length;
  return `${pieces} ${pieces === 1 ? "piece" : "pieces"} from ${
    parcels === 1 ? order.summary.parcels[0].creator.name : `${parcels} creators · arriving separately`
  }`;
}

/** The first parcel's card, standing for the order on order-wide pages. */
function OrderAside({ views, label, value, note }: { views: ParcelView[]; label: string; value: string; note: { title: string; body: React.ReactNode } }) {
  return (
    <div className="space-y-5 lg:sticky lg:top-6">
      <PieceCard view={views[0]} status={asideStatus(views[0])} footer={[label, value]} />
      <MoneyCard {...note} />
    </div>
  );
}

// --- The order, as a whole -------------------------------------------------------------------

export function OrderOverview({ orderId }: { orderId: string }) {
  const router = useRouter();
  const { ready, order, views, signedIn, email } = useOrder(orderId);
  const single = ready && order && views.length === 1 && signedIn;

  // A one-parcel order is its parcel; the tracker says everything.
  useEffect(() => {
    if (single && order) router.replace(parcelHref(order, order.summary.parcels[0]));
  }, [single, order, router]);

  if (!ready || single) return <PageSkeleton />;
  if (!order) {
    return (
      <main className={PAGE}>
        <OrderMissing orderId={orderId} signedIn={signedIn} />
      </main>
    );
  }

  const contact = order.email ?? email;
  return (
    <main className={PAGE}>
      <PageTitle
        crumbs={signedIn ? [{ label: "My purchases", href: "/account/orders" }, { label: `Order ${order.id}` }] : [{ label: `Order ${order.id}` }]}
        title={`Your order ${order.id}`}
        subtitle={orderLine(order)}
      />
      <div className="mt-7 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div>
            <ul className="space-y-4">
              {views.map((view) => (
                <li key={view.parcel.creator.slug}>
                  <ParcelSummary view={view} />
                </li>
              ))}
            </ul>
            {!signedIn && (
              <p className="mt-4 text-forest/60">
                This page is private to you. Anyone with the link can see it, so please don&rsquo;t forward it.
              </p>
            )}
          </div>
          {signedIn ? (
            <Card>
              <Eyebrow>This order</Eyebrow>
              <ul className="mt-4 space-y-3 text-lg">
                <li>
                  <Link href={`/orders/${order.id}/receipt`} className="font-medium text-clay hover:text-clay-deep">
                    Receipt →
                  </Link>
                </li>
                <li>
                  <Link href={`/orders/${order.id}/help`} className="font-medium text-clay hover:text-clay-deep">
                    Help with this order →
                  </Link>
                </li>
                <li>
                  <Link href="/account/messages" className="font-medium text-clay hover:text-clay-deep">
                    Messages with creators →
                  </Link>
                </li>
              </ul>
            </Card>
          ) : (
            <MakeAccount order={order} email={contact} />
          )}
        </div>
        <OrderAside
          views={views}
          label="Order total"
          value={order.paid}
          note={
            signedIn
              ? { title: "Your money is held by FITS", body: "Each creator is paid only once you confirm their piece arrived." }
              : {
                  title: "No account needed",
                  body: contact ? `Every update also goes to ${contact}.` : "Every update also goes to your email.",
                }
          }
        />
      </div>
    </main>
  );
}

function ParcelSummary({ view }: { view: ParcelView }) {
  const { order, parcel, stage, now } = view;
  const first = parcel.lines[0];
  const status = listStatus(view);
  const base = order.stages[parcel.creator.slug];
  const latest = base && "updates" in base ? base.updates[base.updates.length - 1] : undefined;
  const made = parcel.lines.some((item) => item.product.delivery);
  const detail = first.line.size ? `size ${first.line.size}` : made ? "made to order" : "ready to ship";
  const shipped = stage.kind === "shipped";

  return (
    <Card className="flex gap-5 !p-5">
      <span aria-hidden className={`h-28 w-24 shrink-0 rounded-xl ${first.product.tone}`} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-x-4">
          <div className="min-w-0">
            <p className="text-xl font-semibold text-forest">{first.product.name}</p>
            <p className="text-forest/65">
              {parcel.creator.name} · {detail}
            </p>
          </div>
          <Link
            href={parcelHref(order, parcel, stage.kind === "making" && latest ? "updates" : undefined)}
            className="font-medium text-clay hover:text-clay-deep"
          >
            {shipped ? "Track on DHL" : stage.kind === "making" && latest ? "See photos" : "Details"}
          </Link>
        </div>
        <span
          className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${
            shipped ? "bg-forest text-cream" : status.tone === "clay" ? "bg-clay-wash text-clay-deep" : "bg-sage text-forest"
          }`}
        >
          {status.text}
        </span>
        <p className="mt-2 text-forest/75">
          {shipped
            ? `DHL ${stage.tracking} · ${lowerFirst(stage.events[stage.events.length - 1]?.text ?? "On its way")}`
            : stage.kind === "making" && latest
              ? `Latest: “${latest.text.split(/[.—]/)[0].trim()}” · ${daysAgo(dateOf(order, latest.at), now)}`
              : listMeta(view, { withCreator: false })}
        </p>
      </div>
    </Card>
  );
}

function MakeAccount({ order, email }: { order: TrackedOrder; email: string | null }) {
  const router = useRouter();
  const { signIn } = useSession();
  return (
    <Card>
      <Eyebrow>Keep your orders in one place</Eyebrow>
      <h2 className="mt-3 text-2xl font-semibold text-forest">Make an account in one step</h2>
      <p className="mt-2 text-forest/80">
        Your order, address and measurements are saved, so next time checkout takes seconds.
      </p>
      {email ? (
        <>
          <p className="mt-5 rounded-xl border border-forest/10 bg-cream px-5 py-4 text-lg text-forest">{email}</p>
          <Action
            className="mt-4 w-full"
            onClick={() => {
              signIn(email);
              router.push(`/orders/${order.id}/welcome`);
            }}
          >
            Create my account
          </Action>
        </>
      ) : (
        <Action href={`/signup?next=/orders/${order.id}`} className="mt-5 w-full">
          Create my account
        </Action>
      )}
      <p className="mt-4 text-forest/60">Or carry on without one — every update still comes by email.</p>
    </Card>
  );
}

// --- Account created ----------------------------------------------------------------------

export function Welcome({ orderId }: { orderId: string }) {
  const { ready, order, views, email } = useOrder(orderId);
  const { measurements } = useShopper();
  const [resent, setResent] = useState(false);

  if (!ready) return <PageSkeleton />;
  if (!order) {
    return (
      <main className={PAGE}>
        <OrderMissing orderId={orderId} signedIn={Boolean(email)} />
      </main>
    );
  }

  const first = order.name.split(" ")[0];
  const measured = order.lines.find((line) => line.measurements)?.measurements ?? measurements;
  return (
    <main className={PAGE}>
      <PageTitle
        crumbs={[{ label: "Account created" }]}
        title="Your account is ready"
        subtitle="Everything from this order is saved for next time."
      />
      <div className="mt-7 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="grid items-start gap-5 xl:grid-cols-2">
          <div className="space-y-5">
            <Done title={`You’re signed in as ${first}`}>Order {order.id} is now saved under My purchases.</Done>
            <Card>
              <Eyebrow>Saved from your order</Eyebrow>
              <div className="mt-4">
                <Facts
                  rows={[
                    { label: "Delivery address", value: order.address },
                    {
                      label: "Measurements",
                      value: measured ? "Bust, waist, hips, length" : "None yet — add them on any piece",
                    },
                    { label: "Ship to", value: `${order.market.country} · ${order.market.symbol}` },
                    { label: "Card", value: <span className="font-normal text-forest/70">Not saved — you&rsquo;ll be asked next time</span> },
                  ]}
                />
              </div>
            </Card>
          </div>
          <Card>
            <h2 className="text-2xl font-semibold text-forest">Check your email</h2>
            <p className="mt-2 text-forest/80">
              We&rsquo;ve sent a link to {email ?? "your email"}. Tap it once to confirm it&rsquo;s you — until then you
              can still use everything.
            </p>
            <div className="mt-5 grid gap-3">
              <Action href="/account/orders">Go to My purchases</Action>
              <Action variant="secondary" href="/shop">
                Keep shopping
              </Action>
            </div>
            <p className="mt-4 text-forest/60" role={resent ? "status" : undefined}>
              {resent ? (
                "Sent again. It can take a minute to arrive."
              ) : (
                <>
                  Didn&rsquo;t get it?{" "}
                  <button type="button" onClick={() => setResent(true)} className="font-medium text-clay underline hover:text-clay-deep">
                    Send again
                  </button>
                </>
              )}
            </p>
          </Card>
        </div>
        <OrderAside
          views={views}
          label="Order total"
          value={order.paid}
          note={{
            title: "Nothing changes for this order",
            body: "Updates still come by email, and now on My purchases too.",
          }}
        />
      </div>
    </main>
  );
}

// --- Receipt -------------------------------------------------------------------------------

export function Receipt({ orderId }: { orderId: string }) {
  const { ready, order, views, signedIn, email } = useOrder(orderId);
  const [emailed, setEmailed] = useState(false);

  if (!ready) return <PageSkeleton />;
  if (!order) {
    return (
      <main className={PAGE}>
        <OrderMissing orderId={orderId} signedIn={signedIn} />
      </main>
    );
  }

  const amount = (value: number) => formatAmount(value, order.market, { cents: true });
  const paidOn = order.placedAt.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const refunds = views.filter((view) => view.stage.kind === "cancelled" || view.stage.kind === "declined");
  const partial = views.reduce((sum, view) => sum + (view.stage.kind === "confirmed" ? (view.stage.partialRefund ?? 0) : 0), 0);
  const refunded = refunds.reduce((sum, view) => sum + parcelTotal(order, view.parcel), 0) + partial;
  const parcels = order.summary.parcels.length;
  const contact = order.email ?? email;

  return (
    <main className={PAGE}>
      <PageTitle
        crumbs={[
          { label: "My purchases", href: "/account/orders" },
          { label: order.id, href: `/orders/${order.id}` },
          { label: "Receipt" },
        ]}
        title="Receipt"
        subtitle={`Order ${order.id} · paid ${paidOn}`}
      />
      <div className="mt-7 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_23rem]">
        <Card className="!p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="font-display text-3xl text-forest">FITS</p>
            <div className="print-hide flex flex-wrap gap-3">
              <Action variant="secondary" onClick={() => setEmailed(true)} disabled={!contact}>
                {emailed ? "✓ Sent" : "Email it to me"}
              </Action>
              <Action onClick={() => window.print()}>Download PDF</Action>
            </div>
          </div>
          {emailed && contact && (
            <p role="status" className="print-hide mt-3 text-right text-forest/65">
              Sent to {contact}.
            </p>
          )}
          <dl className="mt-7 grid gap-6 border-b border-forest/10 pb-7 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ["Order", <span key="id" className="font-mono font-bold">{order.id}</span>],
              ["Paid", `${paidOn}, ${order.placedAt.toTimeString().slice(0, 5)}`],
              ["Billed to", `${order.name}, ${order.address}`],
              ["Paid with", order.paidWith],
            ].map(([label, value]) => (
              <div key={label as string}>
                <dt className="font-mono text-xs font-bold uppercase tracking-[0.22em] text-forest/55">{label}</dt>
                <dd className="mt-2 text-lg text-forest">{value}</dd>
              </div>
            ))}
          </dl>
          <table className="mt-6 w-full text-left">
            <thead>
              <tr className="border-b border-forest/10 text-sm text-forest/60">
                <th className="pb-3 font-medium">Piece</th>
                <th className="hidden pb-3 font-medium sm:table-cell">Creator</th>
                <th className="pb-3 text-right font-medium">Qty</th>
                <th className="pb-3 text-right font-medium">Price</th>
              </tr>
            </thead>
            <tbody>
              {order.summary.parcels.flatMap((parcel) =>
                parcel.lines.map((item) => (
                  <tr key={item.line.key} className="border-b border-forest/10 text-lg text-forest">
                    <td className="py-3.5 pr-4">
                      {item.product.name}
                      {item.line.measurements
                        ? " · custom measurements"
                        : item.line.size
                          ? ` · ${item.line.size}`
                          : ""}
                    </td>
                    <td className="hidden py-3.5 pr-4 sm:table-cell">
                      {parcel.creator.name}, {parcel.creator.country}
                    </td>
                    <td className="py-3.5 text-right">{item.line.qty}</td>
                    <td className="py-3.5 text-right">{amount(item.amount)}</td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
          <dl className="ml-auto mt-6 max-w-sm space-y-2.5 text-lg text-forest">
            <div className="flex justify-between gap-4">
              <dt>Pieces</dt>
              <dd>{amount(order.summary.pieces)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt>
                Delivery · {parcels} {parcels === 1 ? "parcel" : "parcels"}
              </dt>
              <dd>{amount(order.summary.shipping)}</dd>
            </div>
            {order.summary.hasDuty && (
              <div className="flex justify-between gap-4">
                <dt>Import duty and VAT</dt>
                <dd>{amount(order.summary.duty)}</dd>
              </div>
            )}
            <div className="flex items-baseline justify-between gap-4 border-t border-forest/10 pt-4">
              <dt className="text-xl font-semibold">Total paid</dt>
              <dd className="font-display text-3xl">{order.paid}</dd>
            </div>
            {refunded > 0 && (
              <div className="flex justify-between gap-4 text-clay-deep">
                <dt>Refunded</dt>
                <dd>−{money(order, refunded)}</dd>
              </div>
            )}
          </dl>
        </Card>
        <div className="print-hide">
          <OrderAside
            views={views}
            label="Paid"
            value={order.paid}
            note={
              order.summary.hasDuty
                ? { title: "Nothing to pay on delivery", body: "Import duty and VAT were collected at checkout." }
                : { title: "No duty on this order", body: "Every parcel ships within the country." }
            }
          />
        </div>
      </div>
    </main>
  );
}

// --- Help -----------------------------------------------------------------------------------

type Topic = { key: string; title: string; sub: string; answer: React.ReactNode };

export function Help({ orderId }: { orderId: string }) {
  const { ready, order, views, signedIn } = useOrder(orderId);
  const [open, setOpen] = useState<string | null>(null);

  if (!ready) return <PageSkeleton />;
  if (!order) {
    return (
      <main className={PAGE}>
        <OrderMissing orderId={orderId} signedIn={signedIn} />
      </main>
    );
  }

  const link = "font-medium text-clay hover:text-clay-deep";
  const name = (view: ParcelView) => `${view.parcel.creator.shortName}'s ${view.parcel.lines[0].product.name.toLowerCase()}`;
  const notShipped = views.filter((view) => ["confirming", "packing", "making", "late"].includes(view.stage.kind));
  const delivered = views.filter((view) => view.stage.kind === "delivered");
  const cancellable = views.filter((view) => view.stage.kind === "confirming" || view.stage.kind === "late");
  const placed = order.placedAt.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const town = order.address.split(",").slice(-1)[0].trim().split(" ")[0];
  const subject = encodeURIComponent(`Order ${order.id}`);

  const topics: Topic[] = [
    {
      key: "where",
      title: "Where’s my parcel?",
      sub: "Each parcel has its own tracking on your order page",
      answer: (
        <ul className="space-y-1.5">
          {views.map((view) => (
            <li key={view.parcel.creator.slug}>
              <Link href={parcelHref(order, view.parcel)} className={link}>
                Track {name(view)} →
              </Link>{" "}
              <span className="text-forest/60">· {listStatus(view).text.toLowerCase()}</span>
            </li>
          ))}
        </ul>
      ),
    },
    {
      key: "address",
      title: "Change the delivery address",
      sub: "Possible until that parcel ships",
      answer:
        notShipped.length > 0 ? (
          <>
            <p>Message the creator with the new address before it ships, and FITS updates the courier booking.</p>
            <ul className="mt-2 space-y-1.5">
              {notShipped.map((view) => (
                <li key={view.parcel.creator.slug}>
                  <Link href={parcelHref(order, view.parcel, "messages")} className={link}>
                    Message {view.parcel.creator.shortName} →
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>Every parcel has shipped, so DHL handles changes now — use &ldquo;Open on DHL&rdquo; on the tracking page.</p>
        ),
    },
    {
      key: "problem",
      title: "Report a problem with a piece",
      sub: "Wrong size, damaged, or not as described",
      answer:
        delivered.length > 0 ? (
          <ul className="space-y-1.5">
            {delivered.map((view) => (
              <li key={view.parcel.creator.slug}>
                <Link href={parcelHref(order, view.parcel, "problem")} className={link}>
                  Report a problem with {name(view)} →
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p>
            You can report a problem once a piece is delivered — your money stays held until it&rsquo;s sorted. If a
            piece is running late, the creator tells you first and you choose whether to wait.
          </p>
        ),
    },
    {
      key: "cancel",
      title: "Cancel a piece",
      sub: "Free until the creator accepts; after that, it depends",
      answer:
        cancellable.length > 0 ? (
          <ul className="space-y-1.5">
            {cancellable.map((view) => (
              <li key={view.parcel.creator.slug}>
                <Link href={parcelHref(order, view.parcel, "cancel")} className={link}>
                  Cancel {name(view)} →
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p>
            Nothing on this order can be cancelled right now. Made-to-order pieces can be cancelled before
            they&rsquo;re accepted, or for a full refund if the creator runs late.
          </p>
        ),
    },
    {
      key: "refunds",
      title: "Refunds",
      sub: "When your money comes back, and where it goes",
      answer: (
        <p>
          Refunds go back to {order.paidWith} and take 3–5 working days to show. A refunded piece always includes its
          delivery and duty.
        </p>
      ),
    },
    {
      key: "duty",
      title: "Import duty and VAT",
      sub: order.summary.hasDuty ? "Already paid at checkout — nothing due on delivery" : "None on this order",
      answer: order.summary.hasDuty ? (
        <p>
          You paid {formatAmount(order.summary.duty, order.market, { cents: true })} at checkout. If a courier asks for
          more on delivery, don&rsquo;t pay it — message us and we&rsquo;ll sort it with DHL.
        </p>
      ) : (
        <p>Every parcel ships within the country, so there&rsquo;s no duty to pay.</p>
      ),
    },
  ];

  return (
    <main className={PAGE}>
      <PageTitle
        crumbs={[
          { label: "My purchases", href: "/account/orders" },
          { label: order.id, href: `/orders/${order.id}` },
          { label: "Help" },
        ]}
        title="Help with this order"
        subtitle="Pick a topic — we already know which order it’s about."
      />
      <div className="mt-7 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_23rem]">
        <div>
          <ul className="grid items-start gap-4 md:grid-cols-2">
            {topics.map((topic) => {
              const expanded = open === topic.key;
              return (
                <li key={topic.key} className="rounded-3xl border border-forest/[0.06] bg-white">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={`help-${topic.key}`}
                    onClick={() => setOpen(expanded ? null : topic.key)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
                  >
                    <span>
                      <span className="block text-lg font-semibold text-forest">{topic.title}</span>
                      <span className="block text-forest/65">{topic.sub}</span>
                    </span>
                    <span aria-hidden className={`text-2xl text-clay transition-transform ${expanded ? "rotate-90" : ""}`}>
                      →
                    </span>
                  </button>
                  {expanded && (
                    <div id={`help-${topic.key}`} className="border-t border-forest/10 px-6 py-4 text-forest/80">
                      {topic.answer}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <Eyebrow className="mt-8">Still stuck?</Eyebrow>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            <Card className="flex items-center justify-between gap-4 !py-5">
              <div>
                <p className="text-lg font-semibold text-forest">Chat with us</p>
                <p className="text-forest/65">Usually replies within an hour, 8am–10pm UK time</p>
              </div>
              <Action href={`mailto:help@fits.ng?subject=${subject}`} className="shrink-0">
                Start a chat
              </Action>
            </Card>
            <Card className="flex items-center justify-between gap-4 !py-5">
              <div>
                <p className="text-lg font-semibold text-forest">Email us</p>
                <p className="text-forest/65">help@fits.ng · we reply within a day</p>
              </div>
              <Action variant="secondary" href={`mailto:help@fits.ng?subject=${subject}`} className="shrink-0">
                Email
              </Action>
            </Card>
          </div>
        </div>
        <OrderAside
          views={views}
          label="Order total"
          value={order.paid}
          note={{
            title: `Order ${order.id}`,
            body: `${order.summary.pieceCount} ${order.summary.pieceCount === 1 ? "piece" : "pieces"} from ${
              order.summary.parcels.length
            } ${order.summary.parcels.length === 1 ? "creator" : "creators"} · placed ${placed} · shipping to ${town}.`,
          }}
        />
      </div>
    </main>
  );
}
