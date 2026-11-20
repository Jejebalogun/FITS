"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { Toast } from "@/components/orders/ui";
import StudioShell from "@/components/studio/StudioShell";
import { NotFound, useOrder } from "@/components/studio/orders/OrderPage";
import { BuyerCard, Crumbs, KeepCard, Notice, Thumb, btn, label } from "@/components/studio/orders/parts";
import { naira, useStudioOrders, type StudioOrder } from "@/components/studio/orders/useStudioOrders";
import { commissionOf, totalOf } from "@/data/studio-orders";
import { useInbox } from "@/components/studio/messages/useInbox";
import { maskContact } from "@/lib/messages";
import { useOnline } from "@/lib/use-online";

const QUICK = ["Started it today", "It's ready to ship", "I need a few more days", "Send a photo"];

function stamp() {
  return new Date().toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).replace(",", "");
}

/** /studio/orders/[id]/messages and /question: one conversation per order. */
export function OrderThread({ id, mode }: { id: string; mode: "messages" | "question" }) {
  const router = useRouter();
  const online = useOnline();
  const ctx = useOrder(id);
  const [draft, setDraft] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);
  // The order's conversation lives in the inbox, so both show the same messages.
  const inbox = useInbox();
  const thread = inbox.threads.find((item) => item.orders.some((entry) => entry.id === id));
  const threadMessages = thread
    ? thread.messages.filter((message) => message.from !== "system" && (message.order ?? thread.orders[0].id) === id)
    : null;
  const count = threadMessages ? threadMessages.length : ctx.order ? (ctx.order.messages?.length ?? 0) + (ctx.order.local.messages?.length ?? 0) : 0;
  useEffect(() => end.current?.scrollIntoView({ block: "end" }), [count]);

  if (!ctx.ready) return <StudioShell>{null}</StudioShell>;
  const { order, setOrder, outbox, setOutbox } = ctx;
  if (!order)
    return (
      <StudioShell>
        <NotFound id={id} />
      </StudioShell>
    );
  const first = order.buyer.first;
  const messages = threadMessages
    ? threadMessages.map((message) => ({
        from: message.from as "buyer" | "creator",
        text: message.text || "📷 Photo",
        at: `${message.day}, ${message.at}`,
        waiting: message.status === "waiting",
      }))
    : [...(order.messages ?? []), ...(order.local.messages ?? [])].map((message) => ({ ...message, waiting: false }));
  // Before accepting, the conversation is a question with the clock still running.
  const asking = order.now === "accept" || mode === "question";

  function send(event?: FormEvent, text = draft) {
    event?.preventDefault();
    const clean = maskContact(text.trim());
    if (!clean) return;
    if (clean === "Send a photo") {
      router.push(`/studio/orders/${order!.id}/photo`);
      return;
    }
    if (thread) {
      inbox.send(thread.id, {
        from: "creator",
        text: clean,
        order: thread.orders.length > 1 ? order!.id : undefined,
        status: online ? undefined : "waiting",
      });
      if (!online) setToast("Saved — it sends when you're back online");
      else if (clean !== text.trim()) setToast("Sent — we hid a phone number or email to keep payment on FITS");
    } else if (!online) {
      setOutbox([...outbox, { id: `${Date.now()}`, order: order!.id, kind: "message", label: clean, at: stamp() }]);
      setToast("Saved — it sends when you're back online");
    } else {
      setOrder(order!.id, { messages: [...(order!.local.messages ?? []), { from: "creator", text: clean, at: stamp() }] });
      if (clean !== text.trim()) setToast("Sent — we hid a phone number or email to keep payment on FITS");
    }
    setDraft("");
  }

  return (
    <StudioShell>
      <div className="mx-auto grid max-w-[78rem] grid-cols-1 gap-6 xl:grid-cols-[1fr_20rem]">
        <div className="flex min-h-[70vh] min-w-0 flex-col">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <Crumbs items={[{ label: "Orders", href: "/studio/orders" }, { label: order.id, href: `/studio/orders/${order.id}` }, { label: asking ? "Question" : "Messages" }]} />
            {thread && (
              <Link href={`/studio/messages?c=${thread.id}`} className="text-sm font-semibold text-clay hover:text-clay-deep">
                Open in Messages
              </Link>
            )}
          </div>
          {asking ? (
            <div className="mt-4">
              <Notice>
                <strong className="font-semibold text-clay-deep">Not accepted yet — {order.clock.replace(" to accept", " left")}.</strong> Asking doesn&rsquo;t pause the clock.
                Accept or decline once you have your answer.
              </Notice>
            </div>
          ) : (
            <section className="mt-4 flex items-center gap-4 rounded-2xl border border-forest/10 bg-white p-4">
              <Thumb src={order.pieces[0].image} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-forest-deep">{order.pieces[0].name}</p>
                <p className="truncate text-sm text-forest/65">
                  {order.spec.slice(1, 3).map((row) => `${row.label.toLowerCase()} ${row.value}`).join(" · ")}
                  {order.spec.length > 1 ? " · " : ""}due {order.dueShort}
                </p>
              </div>
              <Link href={`/studio/orders/${order.id}/job-sheet`} className="text-sm font-semibold text-forest-deep hover:text-clay">
                Job sheet
              </Link>
            </section>
          )}

          <div className="mt-4 flex flex-1 flex-col justify-end gap-3">
            {messages.length === 0 && <p className="text-center text-sm text-forest/55">No messages yet. {first} sees your message straight away.</p>}
            {messages.map((message, index) => {
              const mine = message.from === "creator";
              return (
                <div key={index} className={`max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[75%] ${mine ? "self-end bg-forest text-cream" : "self-start border border-forest/10 bg-white text-forest-deep"}`}>
                  <p>{message.text}</p>
                  <p className={`mt-1 text-right text-xs ${mine ? "text-cream/65" : "text-forest/50"}`}>{message.waiting ? "Waiting to send" : message.at}</p>
                </div>
              );
            })}
            {outbox
              .filter((item) => item.order === order.id && item.kind === "message")
              .map((item) => (
                <div key={item.id} className="max-w-[75%] self-end rounded-2xl bg-forest/70 px-4 py-3 text-cream">
                  <p>{item.label}</p>
                  <p className="mt-1 text-right text-xs text-cream/70">Waiting to send</p>
                </div>
              ))}
            <div ref={end} />
          </div>

          <div className="mt-4">
            {asking ? (
              <form onSubmit={send} className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setOrder(order.id, { stage: "making", acceptedAt: Date.now() });
                    router.push(`/studio/orders/${order.id}?said=${encodeURIComponent(`Order accepted — ${first} has been told`)}`);
                  }}
                  className={btn.primary}
                >
                  Accept — start making
                </button>
                <Link href={`/studio/orders/${order.id}/decline`} className={btn.ghost}>
                  Decline
                </Link>
                <input
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder="Write a message"
                  aria-label={`Message to ${first}`}
                  className="h-12 min-w-[12rem] flex-1 rounded-full border-2 border-forest/10 bg-white px-5 outline-none focus:border-forest"
                />
              </form>
            ) : (
              <>
                <div className="mb-3 flex flex-wrap gap-2">
                  {QUICK.map((reply) => (
                    <button
                      key={reply}
                      type="button"
                      onClick={() => (reply === "Send a photo" ? send(undefined, reply) : setDraft(reply))}
                      className="rounded-full border border-forest/20 bg-white px-3.5 py-1.5 text-sm font-medium text-forest-deep hover:border-forest/50"
                    >
                      {reply}
                    </button>
                  ))}
                </div>
                <form onSubmit={send} className="flex items-center gap-2.5">
                  <Link href={`/studio/orders/${order.id}/photo`} aria-label="Send a photo" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-forest/15 bg-white text-xl text-forest hover:border-forest/40">
                    +
                  </Link>
                  <input
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    placeholder="Write a message"
                    aria-label={`Message to ${first}`}
                    className="h-12 min-w-0 flex-1 rounded-full border-2 border-forest/10 bg-white px-5 outline-none focus:border-forest"
                  />
                  <button type="submit" disabled={!draft.trim()} className={btn.primary}>
                    Send
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
        <div className="grid content-start gap-5">
          <BuyerCard order={order} />
          <KeepCard order={order} />
          <p className="rounded-2xl border border-clay/40 bg-clay-wash/50 px-4 py-3 text-sm text-forest/80">
            Phone numbers and payment details are hidden in messages. Paying outside FITS removes {first}&rsquo;s refund protection and your payout guarantee.
          </p>
        </div>
      </div>
      <Toast message={toast} onDone={() => setToast(null)} />
    </StudioShell>
  );
}

/** /studio/orders/[id]/receipt */
export function Receipt({ id }: { id: string }) {
  const ctx = useOrder(id);
  const [toast, setToast] = useState<string | null>(null);
  if (!ctx.ready) return <StudioShell>{null}</StudioShell>;
  const { order, account, user } = ctx;
  if (!order)
    return (
      <StudioShell>
        <NotFound id={id} />
      </StudioShell>
    );
  if (order.now !== "paid")
    return (
      <StudioShell>
        <div className="mx-auto max-w-2xl">
          <Crumbs items={[{ label: "Orders", href: "/studio/orders" }, { label: order.id, href: `/studio/orders/${order.id}` }, { label: "Receipt" }]} />
          <p className="mt-6 text-forest/75">The payout receipt appears once this order is paid out to you.</p>
        </div>
      </StudioShell>
    );
  const ref = `PO-${order.id.slice(-5).split("").reverse().join("")}`;
  const bank = account ? `${account.bank} ••${account.number.slice(-2)}` : "your bank";
  const rows: [string, string][] = [
    ["Order", `${order.id} · ${order.pieces[0].name}`],
    ["Buyer", `${order.buyer.name}, ${order.buyer.city}`],
    ["Paid out", order.paidOn ?? "today"],
  ];
  return (
    <StudioShell>
      <div className="mx-auto grid max-w-[78rem] grid-cols-1 gap-6 lg:grid-cols-[34rem_1fr]">
        <div>
          <div className="print-hide">
            <Crumbs items={[{ label: "Orders", href: "/studio/orders" }, { label: order.id, href: `/studio/orders/${order.id}` }, { label: "Receipt" }]} />
          </div>
          <section className="mt-4 rounded-2xl border border-forest/10 bg-white p-6">
            <div className="flex items-start justify-between gap-4">
              <span className="inline-flex rounded-lg bg-forest-deep px-2.5 py-1.5">
                <Image src="/logo.png" alt="FITS" width={68} height={32} className="h-6 w-auto" />
              </span>
              <div className="text-right">
                <p className={label}>Payout receipt</p>
                <p className="font-display text-xl text-forest-deep">{ref}</p>
              </div>
            </div>
            <dl className="mt-5 space-y-1.5 text-sm">
              {rows.map(([term, value]) => (
                <div key={term} className="flex justify-between gap-4">
                  <dt className="text-forest/65">{term}</dt>
                  <dd className="text-right text-forest-deep">{value}</dd>
                </div>
              ))}
            </dl>
            <dl className="mt-4 space-y-1.5 border-t border-dashed border-forest/20 pt-4 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-forest/65">Buyer paid{order.paidGBP ? ` (£${order.paidGBP} at ₦2,049)` : ""}</dt>
                <dd>{naira(totalOf(order))}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-forest/65">FITS commission · jewellery 8%</dt>
                <dd>−{naira(commissionOf(order))}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-forest/65">Courier ({order.courier})</dt>
                <dd>paid by buyer</dd>
              </div>
            </dl>
            <div className="mt-4 flex items-baseline justify-between border-t-2 border-forest pt-4">
              <span className="font-semibold text-forest-deep">Paid to you</span>
              <span className="font-display text-3xl text-forest-deep">{naira(order.toYou)}</span>
            </div>
            <p className="mt-2 text-xs text-forest/60">
              ✓ {bank} · {order.paidOn ?? "today"} · ref {ref.replace("PO", "MNP")}
            </p>
          </section>
          <div className="print-hide mt-4 flex flex-wrap gap-3">
            <button type="button" onClick={() => window.print()} className={btn.dark}>
              Download PDF
            </button>
            <button type="button" onClick={() => setToast(`Sent to ${user?.email ?? "your email"}`)} className={btn.ghost}>
              Email it to me
            </button>
          </div>
        </div>
        <div className="print-hide lg:pt-9">
          <p className="rounded-2xl border border-clay/40 bg-clay-wash/50 px-4 py-3 text-sm text-forest/80">
            Receipts for every payout are also in <strong className="font-semibold text-forest-deep">Earnings → Statements</strong>, with a monthly summary you can give your
            accountant.
          </p>
        </div>
      </div>
      <Toast message={toast} onDone={() => setToast(null)} />
    </StudioShell>
  );
}

function Sheet({ order }: { order: StudioOrder }) {
  const rows = [...(order.sheet ?? []), ...order.spec.filter((row) => row.label !== "Size")];
  return (
    <article className="mx-auto w-full max-w-[42rem] break-after-page bg-white p-8 text-forest-deep shadow-sm print:shadow-none sm:p-10">
      <div className="flex items-start justify-between">
        <span className="inline-flex rounded-lg bg-forest-deep px-2.5 py-1.5">
          <Image src="/logo.png" alt="FITS" width={68} height={32} className="h-6 w-auto" />
        </span>
        <div className="text-right">
          <p className="font-display text-2xl">{order.id}</p>
          <p className="text-sm text-forest/65">Accepted {order.placed === "today" ? "today" : order.placed}</p>
        </div>
      </div>
      <div className="mt-6 flex gap-5">
        <span className="relative block h-32 w-28 shrink-0 overflow-hidden">
          <Image src={order.pieces[0].image} alt="" fill sizes="112px" className="object-cover" />
        </span>
        <div>
          <h2 className="font-display text-2xl">{order.pieces.map((piece) => piece.name).join(" + ")}</h2>
          <p className="mt-1 text-sm text-forest/70">
            For: {order.buyer.first} {order.buyer.name.split(" ")[1]?.charAt(0)}. · {order.buyer.abroad ? "ships abroad (UK)" : `ships to ${order.buyer.city}`}
          </p>
          <p className="mt-3 inline-block border-2 border-forest-deep px-3 py-1.5 font-bold uppercase tracking-wide">Ready by {order.dueShort}</p>
        </div>
      </div>
      {rows.length > 0 && (
        <dl className="mt-6 grid grid-cols-2 border border-forest-deep">
          {rows.map((row) => (
            <div key={row.label} className="border border-forest-deep/60 px-3 py-2.5">
              <dt className={label}>{row.label}</dt>
              <dd className="mt-0.5 font-semibold">{row.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {order.note && (
        <div className="mt-5">
          <p className={label}>{order.buyer.first}&rsquo;s note</p>
          <p className="mt-1 text-sm">&ldquo;{order.note}&rdquo;</p>
        </div>
      )}
      <div className="mt-5 flex flex-wrap gap-4 text-sm">
        {["Cut", "Strung", "Clasp on", "Checked", "Packed"].map((step) => (
          <label key={step} className="flex items-center gap-1.5">
            <input type="checkbox" className="h-4 w-4 accent-forest" /> {step}
          </label>
        ))}
      </div>
    </article>
  );
}

/** /studio/orders/[id]/job-sheet and /studio/orders/job-sheets: printable, without the studio around it. */
export function JobSheets({ id }: { id?: string }) {
  const router = useRouter();
  const { ready, orders } = useStudioOrders();
  const list = id ? orders.filter((order) => order.id === id) : orders.filter((order) => order.now === "making");
  return (
    <div className="min-h-screen bg-[#D4CABB] print:bg-white">
      <div className="print-hide sticky top-0 z-10 flex items-center justify-between bg-forest-deep px-5 py-3 text-cream">
        <p className="text-sm font-semibold">{id ? `Job sheet · ${id}` : `Job sheets · ${list.length} being made`}</p>
        <div className="flex gap-2">
          <button type="button" onClick={() => window.print()} disabled={list.length === 0} className="rounded-full bg-clay px-4 py-1.5 text-sm font-semibold hover:bg-clay-deep">
            Print
          </button>
          <button type="button" onClick={() => router.back()} className="rounded-full border border-cream/40 px-4 py-1.5 text-sm font-semibold">
            Close
          </button>
        </div>
      </div>
      <div className="space-y-6 px-4 py-8 print:space-y-0 print:p-0">
        {ready && list.length === 0 && <p className="mx-auto max-w-xl rounded-2xl bg-white p-6 text-center text-forest/70">Nothing is being made right now, so there are no job sheets to print.</p>}
        {list.map((order) => (
          <Sheet key={order.id} order={order} />
        ))}
      </div>
    </div>
  );
}
