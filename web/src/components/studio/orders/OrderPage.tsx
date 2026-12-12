"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { StarRow, Toast, copyText } from "@/components/orders/ui";
import StudioShell from "@/components/studio/StudioShell";
import {
  Crumbs,
  Eyebrow,
  Notice,
  OrderHead,
  OrderLayout,
  Steps,
  Thumb,
  btn,
  label,
} from "@/components/studio/orders/parts";
import { DELIVERED_AFTER, naira, useStudioOrders, type StudioOrder } from "@/components/studio/orders/useStudioOrders";
import { totalOf } from "@/data/studio-orders";
import { useOnline } from "@/lib/use-online";

/** Shared gate: signed in, and the order exists for this creator. */
export function useOrder(id: string) {
  const router = useRouter();
  const data = useStudioOrders();
  const order = data.orders.find((item) => item.id === id);
  useEffect(() => {
    if (data.ready && !data.user) router.replace(`/studio/login?next=/studio/orders/${id}`);
  }, [data.ready, data.user, router, id]);
  return { ...data, order };
}

export function NotFound({ id }: { id: string }) {
  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-forest/10 bg-white p-8">
      <h1 className="font-display text-2xl text-forest-deep">No order {id} in your shop</h1>
      <p className="mt-2 text-forest/70">It may belong to another shop, or the number has a typo.</p>
      <Link href="/studio/orders" className={`${btn.ghost} mt-5`}>
        Back to orders
      </Link>
    </div>
  );
}

/** The photos sent so far and what the buyer said back. */
function PhotosSent({ order }: { order: StudioOrder }) {
  const photos = order.local.photos ?? [];
  if (photos.length === 0) return null;
  const last = photos[photos.length - 1];
  const images = ["/studio/beads.jpg", "/studio/waist-beads.jpg", "/studio/hands.jpg"];
  return (
    <section className="rounded-2xl border border-forest/10 bg-white p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="text-lg font-semibold text-forest-deep">
          Progress — sent today, {new Date(last.at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
        </h2>
        <p className="text-sm text-forest/70">Seen by {order.buyer.first} ✓</p>
      </div>
      <div className="mt-3 flex flex-wrap gap-3">
        {Array.from({ length: last.count }, (_, index) => (
          <span key={index} className="relative block h-28 w-36 overflow-hidden rounded-xl">
            <Image src={images[index % images.length]} alt={`Progress photo ${index + 1}`} fill sizes="144px" className="object-cover" />
          </span>
        ))}
      </div>
      {last.line && <p className="mt-3 text-forest/85">&ldquo;{last.line}&rdquo;</p>}
      {order.photoReply && (
        <p className="mt-3 rounded-xl bg-sand/60 px-4 py-2.5 text-sm text-forest/85">
          <strong className="font-semibold text-forest-deep">{order.buyer.first}:</strong> {order.photoReply}
        </p>
      )}
    </section>
  );
}

function Ordered({ order }: { order: StudioOrder }) {
  if (order.spec.length === 0 && !order.note) return null;
  return (
    <section className="rounded-2xl border border-forest/10 bg-white p-5">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-semibold text-forest-deep">What {order.buyer.first} ordered</h2>
        <Link href={`/studio/orders/${order.id}/job-sheet`} className="text-sm font-semibold text-forest-deep hover:text-clay">
          Print job sheet
        </Link>
      </div>
      {order.spec.length > 0 && (
        <dl className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {order.spec.map((row) => (
            <div key={row.label} className="rounded-xl bg-sand/50 px-4 py-3">
              <dt className={label}>{row.label}</dt>
              <dd className="mt-1 font-semibold text-forest-deep">{row.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {order.note && (
        <div className="mt-3 rounded-xl bg-clay-wash/50 px-4 py-3">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-clay">{order.buyer.first}&rsquo;s note</p>
          <p className="mt-1 text-forest/85">&ldquo;{order.note}&rdquo;</p>
        </div>
      )}
    </section>
  );
}

/** /studio/orders/[id] */
export default function OrderPage({ id }: { id: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const { ready, order, setOrder, now, outbox, setOutbox, account } = useOrder(id);
  const online = useOnline();
  const [toast, setToast] = useState<string | null>(null);
  const [keepOne, setKeepOne] = useState<number | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [editing, setEditing] = useState(false);

  // Toasts handed over from the step that brought us here.
  useEffect(() => {
    const said = params.get("said");
    if (said) setToast(said);
  }, [params]);

  // Demo answers for a late order: ?demo=wait|cancel|noanswer
  useEffect(() => {
    const demo = params.get("demo");
    if (!order || order.dateState !== "asked") return;
    if (demo === "wait" || demo === "cancel") setOrder(order.id, { dateAnswer: demo });
    if (demo === "noanswer") setOrder(order.id, { dateAnswer: "none" });
  }, [params, order, setOrder]);

  // Whatever was saved offline goes out once the connection is back.
  const waiting = outbox.filter((item) => item.order === id);
  useEffect(() => {
    if (!online || waiting.length === 0 || !order) return;
    const timer = window.setTimeout(() => {
      const photos = waiting.filter((item) => item.kind === "photo").length;
      const messages = waiting.filter((item) => item.kind === "message");
      setOrder(order.id, {
        photos: photos ? [...(order.local.photos ?? []), { at: Date.now(), count: photos, line: messages[0]?.label ?? "", feed: false }] : order.local.photos,
        messages: [...(order.local.messages ?? []), ...messages.map((item) => ({ from: "creator" as const, text: item.label, at: item.at }))],
      });
      setOutbox(outbox.filter((item) => item.order !== id));
      setToast(`Back online — sent to ${order.buyer.first}`);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [online, waiting, order, outbox, setOutbox, setOrder, id]);

  if (!ready) return <StudioShell>{null}</StudioShell>;
  if (!order)
    return (
      <StudioShell>
        <NotFound id={id} />
      </StudioShell>
    );

  const first = order.buyer.first;
  const base = `/studio/orders/${order.id}`;
  const crumbs = <Crumbs items={[{ label: "Orders", href: "/studio/orders" }, { label: order.id }]} />;

  function accept(piece?: number) {
    setOrder(order!.id, { stage: "making", acceptedAt: Date.now(), ...(piece !== undefined ? { keptPiece: piece } : {}) });
    setToast(`Order accepted — ${first} has been told`);
  }

  function markReady() {
    setOrder(order!.id, { stage: "ready" });
    router.push(`${base}/ship`);
  }

  let body: ReactNode;

  // --- Cancelled ---------------------------------------------------------------
  if (order.now === "cancelled") {
    if (order.declinedByYou) {
      const reason = order.local.declined?.reason;
      body = (
        <div className="mx-auto max-w-[78rem]">
          {crumbs}
          <Done title="Order declined">
            {first} has been refunded{order.paidGBP ? ` £${order.paidGBP}` : ` ${naira(totalOf(order))}`} and told you {reason ?? "can't take this one on"}.
            {reason === "has run out of the materials" && ` We've suggested ${first} follow your shop to hear when you restock.`}
          </Done>
          {reason === "has run out of the materials" && (
            <div className="mt-5 flex max-w-2xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-forest/10 bg-white px-5 py-4">
              <p className="text-forest/80">Out of materials? Pause the listing so nobody else orders it.</p>
              <Link href="/studio/products/coral-collar/pause?reason=materials" className={btn.ghost}>
                Pause this piece
              </Link>
            </div>
          )}
          <Link href="/studio/orders" className={`${btn.primary} mt-5`}>
            Back to orders
          </Link>
        </div>
      );
    } else if (order.dateState === "cancel") {
      body = (
        <div className="mx-auto max-w-[78rem]">
          {crumbs}
          <Done title={`${first} cancelled the order`} icon="!">
            {first} needed it by the original date, so has been refunded {naira(totalOf(order))}. Because you asked before the due date, it
            doesn&rsquo;t count against your on-time rate.
          </Done>
          <section className="mt-5 max-w-2xl rounded-2xl border border-forest/10 bg-white p-5">
            <h2 className="font-semibold text-forest-deep">Already made most of it?</h2>
            <p className="mt-1 text-sm text-forest/70">List it as ready to ship in {first}&rsquo;s length — someone else may want it now.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href="/studio/products?new=1" className={btn.ghost}>
                List it as ready to ship
              </Link>
              <Link href="/studio/orders" className={btn.ghost}>
                Back to orders
              </Link>
            </div>
          </section>
        </div>
      );
    } else {
      body = (
        <div className="mx-auto max-w-[78rem]">
          {crumbs}
          <OrderHead order={order} eyebrow="Cancelled by the buyer · before acceptance" tone="muted" line={`Order ${order.id} · ${order.buyer.name} · ${order.buyer.city}`} />
          <div className="mt-5 max-w-3xl">
            <Notice>
              {first} cancelled 2 hours after ordering, before you accepted. {first} has been refunded and{" "}
              <strong className="font-semibold text-forest-deep">this doesn&rsquo;t affect your shop in any way.</strong>
            </Notice>
            <p className="mt-3 text-sm text-forest/65">Buyers can cancel for free until you accept. After that, they can only cancel if you&rsquo;re late or you agree.</p>
            <Link href="/studio/orders" className={`${btn.dark} mt-5`}>
              Back to orders
            </Link>
          </div>
        </div>
      );
    }
  }
  // --- To accept ---------------------------------------------------------------
  else if (order.now === "accept") {
    const multi = order.pieces.length > 1;
    body = (
      <OrderLayout order={order}>
        {crumbs}
        {multi ? (
          <div className="mt-4">
            <Eyebrow tone="clay">New order · {order.pieces.length} pieces · {order.clock}</Eyebrow>
            <h1 className="mt-1 font-display text-3xl text-forest-deep">{first}&rsquo;s order</h1>
            <p className="mt-1 text-sm text-forest/70">
              Order {order.id} · placed {order.placed} · ready by the later date, {order.dueShort}
            </p>
          </div>
        ) : (
          <OrderHead order={order} eyebrow={`New order · ${order.clock}`} tone="clay" />
        )}
        <div className="mt-5 grid gap-4">
          {multi ? (
            <section className="rounded-2xl border border-forest/10 bg-white p-5">
              <ul className="divide-y divide-forest/10">
                {order.pieces.map((piece, index) => (
                  <li key={piece.name} className="flex items-center gap-4 py-3">
                    {keepOne !== null && (
                      <input
                        type="radio"
                        name="keep"
                        aria-label={`Keep ${piece.name}`}
                        checked={keepOne === index}
                        onChange={() => setKeepOne(index)}
                        className="h-5 w-5 accent-[#C05B28]"
                      />
                    )}
                    <Thumb src={piece.image} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-forest-deep">{piece.name}</p>
                      <p className="text-sm text-forest/65">{piece.line}</p>
                    </div>
                    <p className="font-semibold text-forest-deep">{naira(piece.price)}</p>
                  </li>
                ))}
              </ul>
              <p className="mt-2 border-t border-forest/10 pt-3 text-sm text-forest/70">
                Both ship in one parcel. Can only make one? Accept that piece and decline the other — {first} is refunded for the second.
              </p>
            </section>
          ) : (
            <>
              <Ordered order={order} />
              <div className="grid gap-4 sm:grid-cols-2">
                <section className="rounded-2xl border border-forest/10 bg-white p-5">
                  <p className={label}>Your date</p>
                  <p className="mt-1 text-lg font-semibold text-forest-deep">Ready by {order.dueShort}</p>
                  <p className="text-sm text-forest/65">{order.dueFrom}</p>
                </section>
                {order.receives && (
                  <section className="rounded-2xl border border-forest/10 bg-white p-5">
                    <p className={label}>{first} receives it</p>
                    <p className="mt-1 text-lg font-semibold text-forest-deep">{order.receives.when}</p>
                    <p className="text-sm text-forest/65">{order.receives.why}</p>
                  </section>
                )}
              </div>
            </>
          )}
          <div className="flex flex-wrap items-center gap-3">
            {multi ? (
              keepOne === null ? (
                <>
                  <button type="button" onClick={() => accept()} className={btn.primary}>
                    Accept both
                  </button>
                  <button type="button" onClick={() => setKeepOne(0)} className={btn.ghost}>
                    Accept only one…
                  </button>
                </>
              ) : (
                <>
                  <button type="button" onClick={() => accept(keepOne)} className={btn.primary}>
                    Accept {order.pieces[keepOne].name.split(",")[0].toLowerCase()} only
                  </button>
                  <button type="button" onClick={() => setKeepOne(null)} className={btn.ghost}>
                    Back
                  </button>
                </>
              )
            ) : (
              <>
                <button type="button" onClick={() => accept()} className={btn.primary}>
                  Accept — start making
                </button>
                <Link href={`${base}/question`} className={btn.ghost}>
                  Ask {first} a question
                </Link>
              </>
            )}
            <Link href={`${base}/decline`} className={btn.quiet}>
              Decline
            </Link>
          </div>
        </div>
      </OrderLayout>
    );
  }
  // --- Making --------------------------------------------------------------------
  else if (order.now === "making") {
    const late = order.dateState !== "none";
    const justAccepted = order.local.acceptedAt && now - order.local.acceptedAt < 60_000 && !(order.local.photos ?? []).length;
    const change = order.changeRequest && !order.local.change && order.local.acceptedAt;
    const eyebrow =
      order.dateState === "asked"
        ? "Running late · new date asked"
        : order.dateState === "wait" || order.dateState === "noanswer"
          ? `Being made · new date ${order.newDate}`
          : justAccepted
            ? `Accepted · due ${order.dueShort}`
            : `Being made · ${order.urgent ? order.clock : "3 days left"}`;
    body = (
      <OrderLayout order={order}>
        {crumbs}
        {order.dateState === "wait" && (
          <div className="mt-4">
            <Notice tone="green">
              <strong className="font-semibold text-forest-deep">{first} is happy to wait.</strong> &ldquo;No rush — I&rsquo;d rather it&rsquo;s strong.
              Thank you for telling me!&rdquo;
            </Notice>
          </div>
        )}
        {order.dateState === "noanswer" && (
          <div className="mt-4">
            <Notice tone="green">
              <strong className="font-semibold text-forest-deep">{first} didn&rsquo;t answer within 24 hours, so your new date stands.</strong> We&rsquo;ve
              told {first} the order is now due {order.newDate}. {first} can still message you.
            </Notice>
          </div>
        )}
        <OrderHead
          order={order}
          eyebrow={eyebrow}
          tone={order.dateState === "asked" ? "clay" : "plain"}
          line={late ? `Order ${order.id} · ${order.buyer.name} · ${order.buyer.city}` : undefined}
        />
        <div className="mt-5 grid gap-4">
          <Steps reached={1} late={order.dateState === "asked"} />
          {!online && (
            <Notice>
              <strong className="font-semibold text-forest-deep">You&rsquo;re offline.</strong> You can keep working — we&rsquo;ll send these as soon as
              you&rsquo;re back online. {first} won&rsquo;t see them until then.
            </Notice>
          )}
          {waiting.length > 0 && (
            <section className="rounded-2xl border border-forest/10 bg-white p-5">
              <h2 className="text-lg font-semibold text-forest-deep">Waiting to send</h2>
              <ul className="mt-3 space-y-3">
                {waiting.map((item) => (
                  <li key={item.id} className="flex items-center gap-4">
                    {item.kind === "photo" ? (
                      <Thumb src={order.pieces[0].image} size="sm" />
                    ) : (
                      <span aria-hidden className="flex h-12 w-12 items-center justify-center rounded-xl bg-sand/70">
                        ✎
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-forest-deep">{item.kind === "photo" ? "Progress photo" : `Message to ${first}`}</p>
                      <p className="truncate text-sm text-forest/60">{item.kind === "photo" ? `Taken ${item.at}` : `“${item.label}”`}</p>
                    </div>
                    <span className="text-sm text-clay">● Waiting</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {justAccepted && (
            <Notice tone="green">
              <strong className="font-semibold text-forest-deep">{first} has been told you&rsquo;ve started.</strong> A photo while you make it is the single
              best thing for a good review — buyers abroad love seeing the work.
            </Notice>
          )}
          {change && (
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-clay/50 bg-white p-5">
              <div>
                <Eyebrow tone="clay">Change requested</Eyebrow>
                <p className="mt-1 text-forest-deep">
                  {first} asked for <strong className="font-semibold">{order.changeRequest!.to.toLowerCase()}</strong>.
                </p>
              </div>
              <Link href={`${base}/change`} className={btn.primary}>
                Answer
              </Link>
            </section>
          )}
          {order.local.change && (
            <p className="text-sm text-forest/70">
              {order.local.change.answer === "keep"
                ? `You kept it as ordered — ${first} can still cancel within 48 hours.`
                : order.local.change.answer === "same"
                  ? `You said yes to the change at the same price.`
                  : `You offered the change for ${naira(order.local.change.extra ?? 0)} more — waiting for ${first} to pay the difference.`}
            </p>
          )}
          {order.dateState === "asked" && (
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-forest/10 bg-white p-5">
              <div className="max-w-xl">
                <h2 className="text-lg font-semibold text-forest-deep">You asked for {order.newDate}</h2>
                <p className="mt-1 text-sm text-forest/70">
                  Sent {order.local.newDate ? "just now" : order.newDateAsked?.asked}. {first} has 24 hours to answer — if {first} doesn&rsquo;t, the new date
                  stands.
                </p>
              </div>
              <div className="rounded-xl bg-sand/60 px-5 py-3 text-center">
                <p className="font-display text-2xl text-forest-deep">{order.local.newDate ? "24h" : "23h"}</p>
                <p className="text-xs text-forest/60">left to answer</p>
              </div>
            </section>
          )}
          {(order.dateState === "wait" || order.dateState === "noanswer") && (
            <p className="text-sm text-forest/65">Asked in time, so this doesn&rsquo;t count as late on your on-time rate.</p>
          )}
          <PhotosSent order={order} />
          {!justAccepted && !late && !(order.local.photos ?? []).length && <Ordered order={order} />}
          <div className="flex flex-wrap items-center gap-3">
            {order.dateState === "asked" ? (
              <>
                <button type="button" onClick={() => router.push("/studio/orders?tab=making")} className={btn.dark}>
                  Keep making it
                </button>
                <Link href={`${base}/messages`} className={btn.ghost}>
                  Message {first}
                </Link>
              </>
            ) : justAccepted ? (
              <>
                <Link href={`${base}/photo`} className={btn.primary}>
                  Post a progress photo
                </Link>
                <Link href={`${base}/job-sheet`} className={btn.ghost}>
                  Print job sheet
                </Link>
                <Link href={`${base}/messages`} className={btn.ghost}>
                  Message {first}
                </Link>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={markReady}
                  disabled={!online}
                  className={online ? btn.dark : "inline-flex items-center rounded-full bg-clay-soft/50 px-5 py-3 font-semibold text-cream"}
                >
                  Mark ready to ship
                </button>
                {!online ? (
                  <span className="text-sm text-forest/60">Marking ready needs a connection, so the buyer is told at the same moment.</span>
                ) : (
                  <>
                    <Link href={`${base}/photo`} className={btn.ghost}>
                      {(order.local.photos ?? []).length ? "Post another" : "Post a progress photo"}
                    </Link>
                    <Link href={`${base}/messages`} className={btn.ghost}>
                      Message {first}
                    </Link>
                    {!late && (
                      <Link href={`${base}/new-date`} className={btn.link}>
                        Running late?
                      </Link>
                    )}
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </OrderLayout>
    );
  }
  // --- Ready --------------------------------------------------------------------
  else if (order.now === "ready") {
    const shipping = order.local.shipping;
    body = (
      <OrderLayout order={order}>
        {crumbs}
        <OrderHead order={order} eyebrow={shipping?.bookedAt ? "Ready · courier booked" : "Ready to ship · courier not booked"} tone={shipping?.bookedAt ? "plain" : "clay"} />
        <div className="mt-5 grid gap-4">
          <Steps reached={3} />
          <Notice>
            {shipping?.bookedAt
              ? `${shipping.courier} ${shipping.method === "pickup" ? `collects ${shipping.slot}` : "is expecting you at the counter"}. Show the waybill when it's handed over.`
              : `${first} sees "ready to ship" and is expecting a tracking number. Book within a day.`}
          </Notice>
          <div>
            <Link href={`${base}/ship`} className={shipping?.bookedAt ? btn.dark : btn.primary}>
              {shipping?.bookedAt ? "Show waybill" : "Book the courier"}
            </Link>
          </div>
        </div>
      </OrderLayout>
    );
  }
  // --- Shipped ------------------------------------------------------------------
  else if (order.now === "shipped") {
    const handed = order.local.shipping?.handedAt ?? now;
    const stamp = (offset: number) =>
      new Date(handed + offset).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
    const progress = Math.min(1, (now - handed) / DELIVERED_AFTER);
    const events = [
      { label: "Collected from you", at: stamp(0), done: true },
      { label: `At ${order.courier === "DHL" ? "DHL" : "GIG"} Kano hub`, at: stamp(8_000), done: progress > 0.2 },
      { label: order.buyer.abroad ? "Departed Lagos" : `Out for delivery in ${order.buyer.city}`, at: stamp(20_000), done: progress > 0.5 },
      { label: `Arrives in ${order.buyer.city}`, at: "Expected in a few days", done: false },
    ];
    body = (
      <OrderLayout order={order}>
        {crumbs}
        <OrderHead order={order} eyebrow="Shipped · on time" />
        <div className="mt-5 grid gap-4">
          <Steps reached={4} />
          <section className="rounded-2xl border border-forest/10 bg-white p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="text-lg font-semibold text-forest-deep">On its way to {order.buyer.city}</h2>
              <p className="font-mono text-sm text-forest/70">{order.local.shipping?.courier === "GIG Logistics" ? order.waybill ?? "GIG-55 3019" : order.waybill}</p>
            </div>
            <ol className="mt-3 space-y-2.5">
              {events.map((event) => (
                <li key={event.label} className="flex items-center gap-3">
                  <span aria-hidden className={`h-3 w-3 rounded-full ${event.done ? "bg-forest" : "border-2 border-forest/30"}`} />
                  <span className={`flex-1 ${event.done ? "text-forest-deep" : "text-forest/60"}`}>{event.label}</span>
                  <span className="text-sm text-forest/55">{event.done ? event.at : event.label.startsWith("Arrives") ? event.at : "—"}</span>
                </li>
              ))}
            </ol>
          </section>
          <p className="text-sm text-forest/65">
            {first} has the same tracking.{order.buyer.abroad && " Import duty was prepaid at checkout, so it won't be held at customs."}
          </p>
        </div>
      </OrderLayout>
    );
  }
  // --- Delivered ------------------------------------------------------------------
  else if (order.now === "delivered") {
    body = (
      <OrderLayout order={order}>
        {crumbs}
        <OrderHead order={order} eyebrow="Delivered" />
        <div className="mt-5 grid gap-4">
          <Steps reached={5} />
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-forest/10 bg-white p-5">
            <div className="max-w-xl">
              <h2 className="text-lg font-semibold text-forest-deep">{naira(order.toYou)} is on its way to you</h2>
              <p className="mt-1 text-sm text-forest/70">
                As soon as {first} confirms it arrived as described — or automatically {order.confirmsOn ? `on ${order.confirmsOn}` : "after 7 days"} if {first}{" "}
                doesn&rsquo;t. Then it&rsquo;s in your {account?.bank ?? "bank"} account within 24 hours.
              </p>
            </div>
            <div className="rounded-xl bg-sand/60 px-5 py-3 text-center">
              <p className="font-display text-2xl text-forest-deep">7</p>
              <p className="text-xs text-forest/60">days at most</p>
            </div>
          </section>
          <Notice>
            If {first} reports a problem, the money stays held and you&rsquo;ll have 48 hours to reply. You&rsquo;ll see it in Orders and get a text.
          </Notice>
        </div>
      </OrderLayout>
    );
  }
  // --- Paid -------------------------------------------------------------------------
  else {
    const paidTo = `Paid to ${account ? `${account.bank} ••${account.number.slice(-2)}` : "your bank"} on ${order.paidOn ?? "today"}`;
    const reply = order.local.reply;
    body = (
      <OrderLayout
        order={order}
        paidTo={paidTo}
        aside={
          <section className="grid gap-2.5 rounded-2xl border border-forest/10 bg-white p-4">
            <Link href={`${base}/receipt`} className={btn.ghost}>
              Download receipt
            </Link>
            {order.review && (
              <button
                type="button"
                onClick={async () => {
                  const done = await copyText(`“${order.review!.text}” — ${order.buyer.first}, ${order.buyer.city}, on FITS`);
                  setToast(done ? "Review copied — paste it anywhere" : "Couldn't copy the review");
                }}
                className={btn.ghost}
              >
                Share this review
              </button>
            )}
          </section>
        }
      >
        {crumbs}
        <OrderHead order={order} eyebrow={`Complete · paid ${order.paidOn ?? "today"}`} />
        <div className="mt-5 grid gap-4">
          <Steps reached={6} />
          {order.review ? (
            <section className="rounded-2xl border border-forest/10 bg-white p-5">
              <div className="flex items-center justify-between gap-4">
                <h2 className="text-lg font-semibold text-forest-deep">{first}&rsquo;s review</h2>
                <StarRow stars={order.review.stars} />
              </div>
              <p className="mt-2 text-forest/85">&ldquo;{order.review.text}&rdquo;</p>
              {order.review.aspects && <p className="mt-2 text-sm text-forest/65">{order.review.aspects.join("   ")}</p>}
              {reply && !editing ? (
                <div className="mt-4 rounded-xl border-l-4 border-forest bg-sand/50 px-4 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-forest-deep">Your reply · {now - reply.at < 60_000 ? "just now" : "today"}</p>
                    <div className="flex gap-3 text-sm">
                      <button
                        type="button"
                        onClick={() => {
                          setReplyDraft(reply.text);
                          setEditing(true);
                        }}
                        className="font-medium text-forest-deep"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOrder(order.id, { reply: undefined });
                          setToast("Reply deleted");
                        }}
                        className="text-forest/60"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  <p className="mt-1 text-forest/85">{reply.text}</p>
                </div>
              ) : (
                <form
                  className="mt-4 flex gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (!replyDraft.trim()) return;
                    setOrder(order.id, { reply: { text: replyDraft.trim(), at: Date.now() } });
                    setEditing(false);
                    setToast("Reply posted on your shop");
                  }}
                >
                  <input
                    value={replyDraft}
                    onChange={(event) => setReplyDraft(event.target.value)}
                    placeholder="Reply publicly — say thank you"
                    aria-label={`Reply to ${first}'s review`}
                    className="min-w-0 flex-1 rounded-full border-2 border-forest/10 px-5 py-2.5 outline-none focus:border-forest"
                  />
                  <button type="submit" disabled={!replyDraft.trim()} className={btn.ghost}>
                    Reply
                  </button>
                </form>
              )}
              {reply && <p className="mt-2 text-xs text-forest/55">Replies show on your shop under {first}&rsquo;s review. You can edit for 24 hours.</p>}
            </section>
          ) : (
            <p className="rounded-2xl border border-forest/10 bg-white p-5 text-forest/70">
              No review yet. {first} gets a reminder a few days after delivery.
            </p>
          )}
        </div>
      </OrderLayout>
    );
  }

  return (
    <StudioShell>
      {body}
      <Toast message={toast} onDone={() => setToast(null)} />
    </StudioShell>
  );
}

export function Done({ title, icon = "✓", children }: { title: string; icon?: string; children: ReactNode }) {
  return (
    <div className="mt-6 max-w-2xl">
      <span
        aria-hidden
        className={`flex h-14 w-14 items-center justify-center rounded-full text-2xl ${icon === "!" ? "bg-clay-wash text-clay" : "bg-sage text-forest-deep"}`}
      >
        {icon}
      </span>
      <h1 className="mt-5 font-display text-3xl text-forest-deep">{title}</h1>
      <p className="mt-2 text-forest/75">{children}</p>
    </div>
  );
}
