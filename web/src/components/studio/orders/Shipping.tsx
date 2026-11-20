"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { Toast } from "@/components/orders/ui";
import StudioShell from "@/components/studio/StudioShell";
import { NotFound, useOrder } from "@/components/studio/orders/OrderPage";
import { Barcode, Crumbs, Notice, OrderHead, OrderLayout, Radio, btn, label } from "@/components/studio/orders/parts";
import { pause } from "@/data/accounts";
import { PICKUP_SLOTS } from "@/data/studio-orders";

const SIZES = ["Envelope", "Small box", "Large box"];
const crumbs = (id: string, step: string) => (
  <Crumbs items={[{ label: "Orders", href: "/studio/orders" }, { label: id, href: `/studio/orders/${id}` }, { label: step }]} />
);

/**
 * /studio/orders/[id]/ship. `?demo=courier-down` makes the first booking fail;
 * `?demo=missed` shows a rider who never came.
 */
export function Ship({ id }: { id: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const ctx = useOrder(id);
  const [weight, setWeight] = useState("0.3");
  const [size, setSize] = useState("Small box");
  const [method, setMethod] = useState<"pickup" | "dropoff">("pickup");
  const [booking, setBooking] = useState(false);
  const [failed, setFailed] = useState(false);
  const [triedOnce, setTriedOnce] = useState(false);
  const [fallback, setFallback] = useState<"retry" | "dropoff" | "other">("retry");
  const [missedChoice, setMissedChoice] = useState<"rebook" | "dropoff" | "switch">("rebook");
  const [toast, setToast] = useState<string | null>(null);

  if (!ctx.ready) return <StudioShell>{null}</StudioShell>;
  const { order, setOrder } = ctx;
  if (!order)
    return (
      <StudioShell>
        <NotFound id={id} />
      </StudioShell>
    );

  const first = order.buyer.first;
  const courier = order.courier;
  const other = courier === "DHL" ? "GIG Logistics" : "DHL";
  const shipping = order.local.shipping;
  const waybill = courier === "DHL" || shipping?.courier === "DHL" ? order.waybill?.startsWith("DHL") ? order.waybill : "DHL 48 2210 7731" : order.waybill ?? "GIG-55 3019";
  const point = courier === "DHL" ? "DHL Service Point, Zoo Road" : "GIG Kano office, Bompai Road";

  async function book(how: "pickup" | "dropoff", using = courier) {
    setBooking(true);
    await pause(900);
    setBooking(false);
    if (params.get("demo") === "courier-down" && !triedOnce && how === "pickup") {
      setTriedOnce(true);
      setFailed(true);
      return;
    }
    setFailed(false);
    setOrder(order!.id, {
      stage: "ready",
      shipping: { weight, size, method: how, courier: using, slot: "tomorrow, 10am–2pm", bookedAt: Date.now() },
    });
  }

  function handOver() {
    setOrder(order!.id, { shipping: { ...shipping!, handedAt: Date.now() } });
    router.push(`/studio/orders/${order!.id}?said=${encodeURIComponent(`Marked as shipped — ${first} has the tracking`)}`);
  }

  if (order.now !== "making" && order.now !== "ready") {
    return (
      <StudioShell>
        <div className="mx-auto max-w-2xl">
          {crumbs(order.id, "Ship")}
          <p className="mt-6 text-forest/75">{order.now === "accept" ? "Accept the order first — then you can ship it when it's made." : "This order has already left you."}</p>
          <Link href={`/studio/orders/${order.id}`} className={`${btn.ghost} mt-4`}>
            Back to the order
          </Link>
        </div>
      </StudioShell>
    );
  }

  let body: React.ReactNode;

  if (params.get("demo") === "missed" && shipping?.bookedAt) {
    body = (
      <div className="mx-auto max-w-3xl">
        {crumbs(order.id, "Ship")}
        <OrderHead order={order} eyebrow="Ready · pickup missed" tone="clay" line={`Order ${order.id} · ${order.buyer.name} · ${order.buyer.city} · ${shipping.courier}`} />
        <div className="mt-5">
          <Notice>
            <strong className="font-semibold text-clay-deep">The {shipping.courier === "DHL" ? "DHL" : "GIG"} rider didn&rsquo;t arrive between 10am and 2pm.</strong> Sorry —
            that&rsquo;s on the courier, not you. Your due date has moved with it, and {first} has been told there&rsquo;s a short delay.
          </Notice>
        </div>
        <h2 className="mt-6 text-lg font-semibold text-forest-deep">What would you like to do?</h2>
        <div role="radiogroup" className="mt-3 grid gap-2.5">
          <Radio name="missed" checked={missedChoice === "rebook"} onChange={() => setMissedChoice("rebook")} title="Rebook first thing tomorrow" sub="Priority slot, 9am–12pm — the courier has confirmed it" />
          <Radio name="missed" checked={missedChoice === "dropoff"} onChange={() => setMissedChoice("dropoff")} title="Drop it off myself today" sub={`${point} — open until 6pm`} />
          <Radio name="missed" checked={missedChoice === "switch"} onChange={() => setMissedChoice("switch")} title={`Switch to ${other}`} sub={`Same cost to you; ${other} collects tomorrow afternoon`} />
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              if (missedChoice === "rebook") setOrder(order.id, { shipping: { ...shipping, slot: "tomorrow, 9am–12pm", bookedAt: Date.now() } });
              if (missedChoice === "dropoff") setOrder(order.id, { shipping: { ...shipping, method: "dropoff", bookedAt: Date.now() } });
              if (missedChoice === "switch") setOrder(order.id, { shipping: { ...shipping, courier: other, slot: "tomorrow, 2pm–6pm", bookedAt: Date.now() } });
              router.replace(`/studio/orders/${order.id}/ship`);
              setToast(missedChoice === "rebook" ? "Rebooked for tomorrow 9am" : missedChoice === "dropoff" ? "Drop-off waybill ready" : `Booked with ${other}`);
            }}
            className={btn.primary}
          >
            {missedChoice === "rebook" ? "Rebook for tomorrow 9am" : missedChoice === "dropoff" ? "Get the drop-off waybill" : `Book ${other}`}
          </button>
          <Link href="/studio/help" className={btn.ghost}>
            Report it to FITS
          </Link>
        </div>
      </div>
    );
  } else if (shipping?.bookedAt && shipping.method === "dropoff") {
    body = (
      <OrderLayout order={order}>
        {crumbs(order.id, "Ship")}
        <h1 className="mt-3 font-display text-3xl text-forest-deep">Take it to {point.replace("DHL Service Point, ", "DHL ").replace(" office, Bompai Road", "")}</h1>
        <p className="mt-2 text-forest/70">
          Show this code at the counter. Drop it off by <strong className="font-semibold text-forest-deep">tomorrow</strong> to stay on time.
        </p>
        <div className="mt-5 grid gap-4 md:grid-cols-[1.1fr_1fr]">
          <Waybill code={waybill} onSave={() => setToast("Waybill saved to your phone")} />
          <section className="rounded-2xl border border-forest/10 bg-white p-5">
            <h2 className="font-semibold text-forest-deep">{point}</h2>
            <p className="mt-1 text-sm text-forest/65">{courier === "DHL" ? "12 Zoo Road, Gidan Dan Asabe" : "14 Bompai Road"} · 2.1 km from you</p>
            <dl className="mt-3 space-y-1 text-sm">
              <div className="flex justify-between"><dt className="text-forest/75">Mon–Fri</dt><dd>8am–6pm</dd></div>
              <div className="flex justify-between"><dt className="text-forest/75">Saturday</dt><dd>9am–2pm</dd></div>
              <div className="flex justify-between text-forest/50"><dt>Sunday</dt><dd>closed</dd></div>
            </dl>
            <div className="mt-4 flex flex-wrap gap-2">
              <a href={`https://www.google.com/maps/search/${encodeURIComponent(point + " Kano")}`} target="_blank" rel="noreferrer" className={btn.ghost}>
                Directions
              </a>
              <a href={`https://www.google.com/maps/search/${encodeURIComponent(courier + " Kano")}`} target="_blank" rel="noreferrer" className={btn.ghost}>
                Other points
              </a>
            </div>
          </section>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <button type="button" onClick={handOver} className={btn.dark}>
            I&rsquo;ve dropped it off
          </button>
          <button type="button" onClick={() => setOrder(order.id, { shipping: { ...shipping, method: "pickup", slot: "tomorrow, 10am–2pm" } })} className={btn.link}>
            Book a pickup instead
          </button>
        </div>
        <p className="mt-3 text-sm text-forest/60">Tracking starts when the courier scans it at the counter — usually within the hour.</p>
      </OrderLayout>
    );
  } else if (shipping?.bookedAt) {
    body = (
      <OrderLayout order={order}>
        {crumbs(order.id, "Ship")}
        <h1 className="mt-3 font-display text-3xl text-forest-deep">Pickup booked for {shipping.slot.split(",")[0]}</h1>
        <p className="mt-2 text-forest/70">The rider scans this code. Show it on your phone, or print the label and stick it on.</p>
        <div className="mt-5 grid gap-4 md:grid-cols-[1.1fr_1fr]">
          <Waybill code={waybill} onSave={() => setToast("Waybill saved to your phone")} />
          <section className="rounded-2xl border border-forest/10 bg-white p-5">
            <h2 className="font-semibold text-forest-deep">Photo of the sealed parcel</h2>
            <p className="mt-1 text-sm text-forest/65">If it&rsquo;s lost or damaged on the way, this settles it in your favour.</p>
            {shipping.sealed ? (
              <div className="relative mt-3 h-36 overflow-hidden rounded-xl">
                <Image src={order.pieces[0].image} alt="Sealed parcel" fill sizes="320px" className="object-cover" />
                <span className="absolute right-2 top-2 rounded-full bg-forest-deep px-2.5 py-1 font-mono text-[11px] font-bold uppercase text-cream">✓ Added</span>
              </div>
            ) : (
              <label className="mt-3 flex h-36 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-forest/20 text-sm font-medium text-forest hover:border-forest/40">
                <span aria-hidden className="text-2xl text-clay">+</span>
                Add the photo
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(event) => {
                    if (event.target.files?.[0]) setOrder(order.id, { shipping: { ...shipping, sealed: true } });
                  }}
                />
              </label>
            )}
          </section>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <button type="button" onClick={handOver} className={btn.dark}>
            Mark as handed over
          </button>
          <Link href={`/studio/orders/${order.id}/pickup`} className="font-medium text-forest-deep hover:text-clay">
            Change pickup time
          </Link>
        </div>
      </OrderLayout>
    );
  } else if (failed) {
    body = (
      <OrderLayout order={order}>
        {crumbs(order.id, "Ship")}
        <OrderHead order={order} eyebrow="Ready to ship" />
        <div className="mt-5">
          <Notice>
            <strong className="font-semibold text-clay-deep">{courier} didn&rsquo;t confirm the pickup.</strong> Their booking system isn&rsquo;t responding right now.
            Your parcel details are saved — nothing to re-enter.
          </Notice>
        </div>
        <div role="radiogroup" className="mt-4 grid gap-2.5">
          <Radio name="fallback" checked={fallback === "retry"} onChange={() => setFallback("retry")} title={`Try ${courier} again`} sub="Usually works within a few minutes" />
          <Radio name="fallback" checked={fallback === "dropoff"} onChange={() => setFallback("dropoff")} title={`Drop it at the ${courier === "DHL" ? "DHL" : "GIG"} point instead`} sub={`${point.split(", ")[1] ?? point}, 2.1 km — the waybill is issued straight away`} />
          <Radio name="fallback" checked={fallback === "other"} onChange={() => setFallback("other")} title={`Use ${other}`} sub="Same price to you; arrives 1–2 days later" />
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={booking}
            onClick={() => book(fallback === "dropoff" ? "dropoff" : "pickup", fallback === "other" ? other : courier)}
            className={btn.primary}
          >
            {booking ? "Booking…" : fallback === "retry" ? "Try again" : fallback === "dropoff" ? "Get the drop-off waybill" : `Book ${other}`}
          </button>
          <Link href="/studio/help" className={btn.ghost}>
            Get help
          </Link>
        </div>
        <p className="mt-3 text-sm text-forest/60">Your due date is paused while we sort this out — it won&rsquo;t count as late.</p>
      </OrderLayout>
    );
  } else {
    body = (
      <OrderLayout order={order}>
        {crumbs(order.id, "Ship")}
        <OrderHead order={order} eyebrow="Ready to ship" />
        <section className="mt-5 rounded-2xl border border-forest/10 bg-white p-5">
          <h2 className="text-lg font-semibold text-forest-deep">The parcel</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-[10rem_1fr]">
            <label className="block">
              <span className={label}>Weight</span>
              <span className="mt-1.5 flex items-center rounded-xl border-2 border-forest/10 bg-white px-4 focus-within:border-forest">
                <input inputMode="decimal" value={weight} onChange={(event) => setWeight(event.target.value)} className="w-full bg-transparent py-3 outline-none" />
                <span className="text-forest/55">kg</span>
              </span>
            </label>
            <div>
              <span className={label}>Size</span>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {SIZES.map((item) => (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={size === item}
                    onClick={() => setSize(item)}
                    className={`rounded-xl px-3 py-3 text-sm font-semibold ${size === item ? "bg-forest text-cream" : "border border-forest/15 text-forest-deep hover:border-forest/40"}`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <p className="mt-2 text-sm text-forest/60">Rough is fine — the courier reweighs it and FITS settles any difference.</p>
        </section>
        <section className="mt-4 rounded-2xl border border-forest/10 bg-white p-5">
          <h2 className="text-lg font-semibold text-forest-deep">How it leaves you</h2>
          <div role="radiogroup" className="mt-3 grid gap-2.5">
            <Radio name="method" checked={method === "pickup"} onChange={() => setMethod("pickup")} title="A rider collects it" sub={`${courier} · tomorrow, 10am–2pm · your Kofar Mata address`} />
            <Radio name="method" checked={method === "dropoff"} onChange={() => setMethod("dropoff")} title="I'll drop it off" sub={`${point} — 2.1 km, open until 6pm`} />
          </div>
        </section>
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" disabled={booking || !Number(weight)} onClick={() => book(method)} className={btn.primary}>
            {booking ? "Booking…" : method === "pickup" ? "Book the pickup" : "Get the drop-off waybill"}
          </button>
          <Link href={`/studio/orders/${order.id}`} className={btn.ghost}>
            Back
          </Link>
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

function Waybill({ code, onSave }: { code: string; onSave: () => void }) {
  return (
    <section className="rounded-2xl bg-forest p-5 text-cream">
      <p className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-clay-soft">Your waybill</p>
      <p className="mt-2 font-display text-2xl">{code}</p>
      <div className="mt-3">
        <Barcode code={code} />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => window.print()} className="rounded-full border border-cream/40 px-4 py-2 text-sm font-semibold hover:border-cream">
          Print label
        </button>
        <button type="button" onClick={onSave} className="rounded-full border border-cream/40 px-4 py-2 text-sm font-semibold hover:border-cream">
          Save to phone
        </button>
      </div>
    </section>
  );
}

/** /studio/orders/[id]/pickup */
export function Pickup({ id }: { id: string }) {
  const router = useRouter();
  const ctx = useOrder(id);
  const [slot, setSlot] = useState("mon-am");
  if (!ctx.ready) return <StudioShell>{null}</StudioShell>;
  const { order, setOrder } = ctx;
  if (!order)
    return (
      <StudioShell>
        <NotFound id={id} />
      </StudioShell>
    );
  const shipping = order.local.shipping;
  const chosen = PICKUP_SLOTS.find((item) => item.id === slot)!;
  const current = shipping?.slot ?? "tomorrow, 10am–2pm";
  const isCurrent = (item: (typeof PICKUP_SLOTS)[number]) => `${item.day.toLowerCase()}, ${item.time}` === current.toLowerCase();

  return (
    <StudioShell>
      <div className="mx-auto max-w-3xl">
        {crumbs(order.id, "Pickup")}
        <OrderHead order={order} eyebrow="Ready · pickup booked" line={`Order ${order.id} · ${order.buyer.name} · ${order.buyer.city} · ${shipping?.courier ?? order.courier}`} />
        {!shipping?.bookedAt ? (
          <p className="mt-6 text-forest/75">
            No pickup booked yet.{" "}
            <Link href={`/studio/orders/${order.id}/ship`} className={btn.link}>
              Book one
            </Link>
          </p>
        ) : (
          <>
            <h2 className="mt-6 text-lg font-semibold text-forest-deep">Pick a new time</h2>
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {PICKUP_SLOTS.map((item) => {
                const now = isCurrent(item);
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={now}
                    aria-pressed={slot === item.id}
                    onClick={() => setSlot(item.id)}
                    className={`rounded-xl px-4 py-3.5 text-center ${
                      now ? "bg-sand/70 text-forest/50" : slot === item.id ? "bg-forest text-cream" : "border border-forest/15 bg-white text-forest-deep hover:border-forest/40"
                    }`}
                  >
                    <span className="block font-semibold">{item.day}</span>
                    <span className="block text-sm opacity-80">{now ? "current slot" : item.time}</span>
                  </button>
                );
              })}
            </div>
            {!chosen.day.startsWith("Tomorrow") && (
              <div className="mt-4">
                <Notice>
                  Moving it to {chosen.day.split(" ")[0] === "Mon" ? "Monday" : chosen.day} makes delivery about a day later — {order.buyer.first} will see the new date. Your due date
                  isn&rsquo;t affected; the piece is already ready.
                </Notice>
              </div>
            )}
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setOrder(order.id, { shipping: { ...shipping, slot: `${chosen.day}, ${chosen.time}` } });
                  router.push(`/studio/orders/${order.id}/ship`);
                }}
                className={btn.primary}
              >
                Move pickup to {chosen.day}
              </button>
              <Link href={`/studio/orders/${order.id}/ship`} className={btn.ghost}>
                Keep {current.split(",")[0]}
              </Link>
            </div>
          </>
        )}
      </div>
    </StudioShell>
  );
}
