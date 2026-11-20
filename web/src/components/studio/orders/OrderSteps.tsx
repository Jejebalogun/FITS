"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Switch } from "@/components/orders/ui";
import StudioShell from "@/components/studio/StudioShell";
import { NotFound, useOrder } from "@/components/studio/orders/OrderPage";
import { Crumbs, Notice, OrderHead, OrderLayout, Radio, btn, label } from "@/components/studio/orders/parts";
import { naira } from "@/components/studio/orders/useStudioOrders";
import { DECLINE_REASONS, LATE_REASONS } from "@/data/studio-orders";
import { useOnline } from "@/lib/use-online";

const YEAR = 2025;
/** "Fri 31 Oct" + days → "Mon 3 Nov", on the calendar the designs use. */
function addDays(day: string, days: number) {
  const date = new Date(`${day.replace(/^\w+ /, "")} ${YEAR} 12:00`);
  date.setDate(date.getDate() + days);
  return date;
}
const short = (date: Date) => date.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).replace(",", "");

function Frame({ id, step, children }: { id: string; step: string; children: (ctx: ReturnType<typeof useOrder> & { order: NonNullable<ReturnType<typeof useOrder>["order"]> }) => React.ReactNode }) {
  const ctx = useOrder(id);
  if (!ctx.ready) return <StudioShell>{null}</StudioShell>;
  if (!ctx.order)
    return (
      <StudioShell>
        <NotFound id={id} />
      </StudioShell>
    );
  return (
    <StudioShell>
      {children({ ...ctx, order: ctx.order })}
      <span className="sr-only">{step}</span>
    </StudioShell>
  );
}

const crumbs = (id: string, step: string) => (
  <Crumbs items={[{ label: "Orders", href: "/studio/orders" }, { label: id, href: `/studio/orders/${id}` }, { label: step }]} />
);

// --- Decline ---------------------------------------------------------------------

export function Decline({ id }: { id: string }) {
  const router = useRouter();
  const [reason, setReason] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [tried, setTried] = useState(false);
  return (
    <Frame id={id} step="decline">
      {({ order, setOrder }) => {
        const first = order.buyer.first;
        const chosen = DECLINE_REASONS.find((item) => item.id === reason);
        if (order.now !== "accept") {
          return (
            <div className="mx-auto max-w-2xl">
              {crumbs(order.id, "Decline")}
              <p className="mt-6 text-forest/75">This order can&rsquo;t be declined any more — it&rsquo;s past the point of accepting.</p>
              <Link href={`/studio/orders/${order.id}`} className={`${btn.ghost} mt-4`}>
                Back to the order
              </Link>
            </div>
          );
        }
        return (
          <OrderLayout order={order}>
            {crumbs(order.id, "Decline")}
            <h1 className="mt-3 font-display text-3xl text-forest-deep">Decline this order?</h1>
            <p className="mt-2 text-forest/70">{first} is refunded in full straight away. Declining doesn&rsquo;t count against your badge.</p>
            <p className={`${label} mt-6`}>Why? {first} sees a short version</p>
            <div role="radiogroup" className="mt-2 grid gap-2.5">
              {DECLINE_REASONS.map((item) => (
                <Radio key={item.id} name="reason" checked={reason === item.id} onChange={() => setReason(item.id)} title={item.title} sub={item.sub.replace("they", first).replace("them", first)} />
              ))}
            </div>
            {reason === "other" && (
              <label className="mt-3 block">
                <span className="sr-only">A short note to {first}</span>
                <textarea
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  rows={3}
                  maxLength={240}
                  placeholder={`A short note to ${first}`}
                  className="w-full rounded-xl border-2 border-forest/10 bg-white px-4 py-3 outline-none focus:border-forest"
                />
              </label>
            )}
            {tried && !reason && (
              <p role="alert" className="mt-2 text-sm text-clay-deep">
                Pick a reason — {first} sees a short version of it.
              </p>
            )}
            <div className="mt-4">
              <Notice>
                <strong className="font-semibold text-forest-deep">Tip:</strong> if it&rsquo;s only the date, you can accept and propose a later date instead —{" "}
                {first} may be happy to wait.
              </Notice>
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setTried(true);
                  if (!chosen || (chosen.id === "other" && !note.trim())) return;
                  setOrder(order.id, { declined: { reason: chosen.says, note: note.trim() || undefined } });
                  router.push(`/studio/orders/${order.id}`);
                }}
                className={btn.primary}
              >
                Decline and refund {first}
              </button>
              <Link href={`/studio/orders/${order.id}`} className={btn.ghost}>
                Go back
              </Link>
            </div>
          </OrderLayout>
        );
      }}
    </Frame>
  );
}

// --- Progress photo -------------------------------------------------------------------

export function ProgressPhoto({ id }: { id: string }) {
  const router = useRouter();
  const online = useOnline();
  const [files, setFiles] = useState<{ url: string; progress: number }[]>([]);
  const [line, setLine] = useState("");
  const [feed, setFeed] = useState(false);
  const [queued, setQueued] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  // Stand-in upload: each photo fills its bar over a couple of seconds.
  useEffect(() => {
    if (files.every((file) => file.progress >= 100)) return;
    const timer = window.setInterval(() => {
      setFiles((current) => current.map((file) => (file.progress >= 100 ? file : { ...file, progress: Math.min(100, file.progress + 16) })));
    }, 300);
    return () => window.clearInterval(timer);
  }, [files]);

  const uploading = files.find((file) => file.progress < 100);
  const uploadingIndex = uploading ? files.indexOf(uploading) + 1 : 0;

  return (
    <Frame id={id} step="photo">
      {({ order, setOrder, outbox, setOutbox }) => {
        const first = order.buyer.first;
        function send() {
          if (!online) {
            const at = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
            setOutbox([
              ...outbox,
              ...files.map((_, index) => ({ id: `${Date.now()}-${index}`, order: order.id, kind: "photo" as const, label: "", at: `${at} · ${(2 + index * 0.3).toFixed(1)} MB` })),
              ...(line.trim() ? [{ id: `${Date.now()}-m`, order: order.id, kind: "message" as const, label: line.trim(), at }] : []),
            ]);
            // Moving to another page needs the network, so confirm here.
            setQueued(files.length);
            setFiles([]);
            setLine("");
            return;
          }
          setOrder(order.id, { photos: [...(order.local.photos ?? []), { at: Date.now(), count: files.length, line: line.trim(), feed }] });
          router.push(`/studio/orders/${order.id}?said=${encodeURIComponent(`Photo sent to ${first}`)}`);
        }
        return (
          <OrderLayout order={order}>
            {crumbs(order.id, "Progress photo")}
            <h1 className="mt-3 font-display text-3xl text-forest-deep">Show {first} how it&rsquo;s going</h1>
            {queued > 0 && (
              <div role="status" className="mt-4">
                <Notice>
                  <strong className="font-semibold text-forest-deep">
                    Saved on this device — {queued} {queued === 1 ? "photo" : "photos"} waiting to send.
                  </strong>{" "}
                  They go to {first} as soon as you&rsquo;re back online{online ? " — sending now." : "."}{" "}
                  <Link href={`/studio/orders/${order.id}`} className="font-semibold text-clay">
                    Back to the order
                  </Link>
                </Notice>
              </div>
            )}
            <p className="mt-2 text-forest/70">{first} gets a notification with the photo. Daylight, and your hands in shot, work best.</p>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {files.map((file, index) => (
                <div key={file.url} className="relative h-36 overflow-hidden rounded-xl bg-sand">
                  <Image src={file.url} alt={`Photo ${index + 1}`} fill unoptimized sizes="240px" className="object-cover" />
                  {file.progress < 100 && <span className="absolute inset-x-0 bottom-0 h-1.5 bg-clay" style={{ width: `${file.progress}%` }} />}
                  <button
                    type="button"
                    aria-label={`Remove photo ${index + 1}`}
                    onClick={() => setFiles((current) => current.filter((item) => item !== file))}
                    className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-forest-deep/80 text-cream"
                  >
                    ×
                  </button>
                </div>
              ))}
              {files.length < 3 && (
                <button
                  type="button"
                  onClick={() => input.current?.click()}
                  className="flex h-36 flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-forest/20 text-sm font-medium text-forest hover:border-forest/40"
                >
                  <span aria-hidden className="text-2xl text-clay">
                    +
                  </span>
                  Add a photo or 15s video
                </button>
              )}
              <input
                ref={input}
                type="file"
                accept="image/*,video/*"
                multiple
                className="sr-only"
                aria-label="Add a photo or 15 second video"
                onChange={(event) => {
                  const picked = Array.from(event.target.files ?? []).slice(0, 3 - files.length);
                  setFiles((current) => [...current, ...picked.map((file) => ({ url: URL.createObjectURL(file), progress: online ? 0 : 100 }))]);
                  event.target.value = "";
                }}
              />
            </div>
            <p aria-live="polite" className="mt-2 min-h-[1.25rem] text-sm text-clay">
              {uploading ? `${["First", "Second", "Third"][uploadingIndex - 1]} photo uploading — ${uploading.progress}%. You can keep typing.` : ""}
            </p>
            <label className="mt-3 block">
              <span className={label}>A line for {first} — optional</span>
              <input
                value={line}
                onChange={(event) => setLine(event.target.value)}
                maxLength={200}
                placeholder="The front is strung. Clasp and extension chain go on tomorrow."
                className="mt-1.5 w-full rounded-xl border-2 border-forest/10 bg-white px-4 py-3 outline-none focus:border-forest"
              />
            </label>
            <div className="mt-4 flex items-center gap-4 rounded-2xl border border-forest/10 bg-white px-5 py-4">
              <Switch checked={feed} onChange={setFeed} label="Also post it to my shop feed" hideLabel />
              <div>
                <p className="font-medium text-forest-deep">Also post it to my shop feed</p>
                <p className="text-sm text-forest/60">Goes through moderation first. {first}&rsquo;s name is never shown.</p>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <button type="button" onClick={send} disabled={files.length === 0 || Boolean(uploading)} className={btn.primary}>
                {online ? `Send to ${first}` : "Save — send when online"}
              </button>
              <Link href={`/studio/orders/${order.id}`} className={btn.ghost}>
                Cancel
              </Link>
            </div>
          </OrderLayout>
        );
      }}
    </Frame>
  );
}

// --- New date -----------------------------------------------------------------------

export function NewDate({ id }: { id: string }) {
  const router = useRouter();
  const [days, setDays] = useState<number | null>(4);
  const [picked, setPicked] = useState("");
  const [reason, setReason] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [tried, setTried] = useState(false);
  return (
    <Frame id={id} step="new date">
      {({ order, setOrder }) => {
        const first = order.buyer.first;
        const date = days !== null ? addDays(order.dueShort, days) : picked ? new Date(`${picked}T12:00`) : null;
        const newDay = date ? short(date) : null;
        const arrive = date ? `${short(new Date(date.getTime() + 86400000)).split(" ").slice(1).join(" ")}–${short(new Date(date.getTime() + 3 * 86400000)).split(" ").slice(1).join(" ")}` : "";
        return (
          <div className="mx-auto max-w-3xl">
            {crumbs(order.id, "New date")}
            <h1 className="mt-3 font-display text-3xl text-forest-deep">Ask {first} for more time</h1>
            <p className="mt-2 text-forest/70">
              It&rsquo;s due <strong className="font-semibold text-forest-deep">{order.due}</strong>. {first} will choose to wait for your new date or cancel for a full
              refund. Asking early is always better than missing it.
            </p>
            <p className={`${label} mt-6`}>How many more days?</p>
            <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {[2, 4, 7].map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={days === value}
                  onClick={() => setDays(value)}
                  className={`rounded-xl px-4 py-3.5 font-semibold ${days === value ? "bg-forest text-cream" : "border border-forest/15 bg-white text-forest-deep hover:border-forest/40"}`}
                >
                  +{value} days
                </button>
              ))}
              <label className={`flex items-center justify-center rounded-xl px-3 font-semibold ${days === null ? "bg-forest text-cream" : "border border-forest/15 bg-white text-forest-deep"}`}>
                <span className={days === null && picked ? "sr-only" : ""}>Pick a date</span>
                <input
                  type="date"
                  value={picked}
                  onChange={(event) => {
                    setPicked(event.target.value);
                    setDays(null);
                  }}
                  aria-label="Pick a date"
                  className={days === null && picked ? "w-full bg-transparent text-center" : "sr-only"}
                />
              </label>
            </div>
            {newDay && (
              <p className="mt-3 rounded-xl border border-clay/30 bg-clay-wash/50 px-4 py-3 text-sm text-forest/80">
                New ready date <strong className="font-semibold text-forest-deep">{newDay}</strong> — {first} would receive it {arrive} in {order.buyer.city}.
              </p>
            )}
            <p className={`${label} mt-6`}>Why? {first} sees this</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {LATE_REASONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={reason === item}
                  onClick={() => setReason(item)}
                  className={`rounded-full px-4 py-2 text-sm font-medium ${reason === item ? "bg-forest text-cream" : "border border-forest/20 bg-white text-forest hover:border-forest/50"}`}
                >
                  {item}
                </button>
              ))}
            </div>
            <label className="mt-5 block">
              <span className={label}>A note — optional</span>
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                rows={3}
                maxLength={240}
                placeholder="One of the strands snapped when I tested it, so I'm restringing with a stronger cord."
                className="mt-1.5 w-full rounded-xl border-2 border-forest/10 bg-white px-4 py-3 outline-none focus:border-forest"
              />
            </label>
            {tried && (!reason || !newDay) && (
              <p role="alert" className="mt-2 text-sm text-clay-deep">
                {!newDay ? "Pick how much longer you need." : `Pick a reason — ${first} sees it.`}
              </p>
            )}
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => {
                  setTried(true);
                  if (!reason || !newDay) return;
                  setOrder(order.id, { newDate: { days: days ?? 0, date: newDay, reason, note: note.trim(), askedAt: Date.now() }, dateAnswer: undefined });
                  router.push(`/studio/orders/${order.id}?said=${encodeURIComponent(`Request sent — ${first} has 24 hours to answer`)}`);
                }}
                className={btn.primary}
              >
                Send request
              </button>
              <Link href={`/studio/orders/${order.id}`} className={btn.ghost}>
                Cancel
              </Link>
            </div>
          </div>
        );
      }}
    </Frame>
  );
}

// --- Change request -------------------------------------------------------------------

const GBP_RATE = 2049;

export function ChangeRequest({ id }: { id: string }) {
  const router = useRouter();
  const [answer, setAnswer] = useState<"same" | "extra" | "keep">("extra");
  const [extra, setExtra] = useState("8000");
  const [date, setDate] = useState("Sat 1 Nov");
  return (
    <Frame id={id} step="change">
      {({ order, setOrder }) => {
        const first = order.buyer.first;
        const request = order.changeRequest;
        if (!request) {
          return (
            <div className="mx-auto max-w-2xl">
              {crumbs(order.id, "Change request")}
              <p className="mt-6 text-forest/75">{first} hasn&rsquo;t asked for a change on this order.</p>
            </div>
          );
        }
        const amount = Number(extra.replace(/\D/g, "")) || 0;
        const pounds = Math.max(1, Math.round(amount / GBP_RATE));
        return (
          <div className="mx-auto max-w-3xl">
            {crumbs(order.id, "Change request")}
            <OrderHead order={order} eyebrow="Being made · change requested" tone="clay" line={`Order ${order.id} · ${order.buyer.name} · ${order.buyer.city} · due ${order.dueShort}`} />
            <section className="mt-5 rounded-2xl border border-forest/10 bg-white p-5">
              <h2 className="text-lg font-semibold text-forest-deep">{first} asked for a change</h2>
              <div className="mt-3 grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
                <div className="rounded-xl bg-sand/50 px-4 py-3">
                  <p className={label}>As ordered</p>
                  <p className="mt-1 font-semibold text-forest-deep">{request.from}</p>
                </div>
                <span aria-hidden className="text-center text-forest/50">
                  →
                </span>
                <div className="rounded-xl bg-clay-wash/60 px-4 py-3">
                  <p className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-clay">{first} would like</p>
                  <p className="mt-1 font-semibold text-forest-deep">{request.to}</p>
                </div>
              </div>
              <p className="mt-3 text-forest/80">&ldquo;{request.quote}&rdquo;</p>
            </section>
            <div role="radiogroup" className="mt-4 grid gap-2.5">
              <Radio name="answer" checked={answer === "same"} onChange={() => setAnswer("same")} title="Yes, at the same price" />
              <Radio name="answer" checked={answer === "extra"} onChange={() => setAnswer("extra")} title="Yes, for an extra amount" sub={`${first} pays the difference before you carry on`} />
              <Radio name="answer" checked={answer === "keep"} onChange={() => setAnswer("keep")} title="Keep it as ordered" sub={`${first} can still cancel within 48 hours of your answer`} />
            </div>
            {answer !== "keep" && (
              <div className="mt-4 flex flex-wrap items-end gap-3">
                {answer === "extra" && (
                  <label className="block w-40">
                    <span className={label}>Extra</span>
                    <input
                      inputMode="numeric"
                      value={amount ? naira(amount) : ""}
                      onChange={(event) => setExtra(event.target.value)}
                      className="mt-1.5 w-full rounded-xl border-2 border-forest/10 bg-white px-4 py-3 outline-none focus:border-forest"
                    />
                  </label>
                )}
                <label className="block w-44">
                  <span className={label}>New ready date</span>
                  <input value={date} onChange={(event) => setDate(event.target.value)} className="mt-1.5 w-full rounded-xl border-2 border-forest/10 bg-white px-4 py-3 outline-none focus:border-forest" />
                </label>
                <p className="pb-3 text-sm text-forest/65">
                  {first} sees {answer === "extra" && order.buyer.abroad ? `£${pounds} extra and ` : answer === "extra" ? `${naira(amount)} extra and ` : ""}the new date.
                </p>
              </div>
            )}
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={answer === "extra" && amount < 500}
                onClick={() => {
                  setOrder(order.id, { change: { answer, extra: answer === "extra" ? amount : undefined, date: answer === "keep" ? undefined : date } });
                  router.push(`/studio/orders/${order.id}?said=${encodeURIComponent(`Sent to ${first}`)}`);
                }}
                className={btn.primary}
              >
                Send to {first}
              </button>
              <Link href={`/studio/orders/${order.id}/messages`} className={btn.ghost}>
                Message {first} first
              </Link>
            </div>
          </div>
        );
      }}
    </Frame>
  );
}
