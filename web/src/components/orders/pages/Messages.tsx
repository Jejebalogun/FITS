"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { AccountFrame, PAGE, PageSkeleton, PageTitle, ParcelGate, parcelCrumbs } from "@/components/orders/ParcelPage";
import { parcelHref, shortStatus, type ParcelView } from "@/components/orders/status";
import { useOrders } from "@/components/orders/useOrders";
import { Eyebrow } from "@/components/orders/ui";
import { pieceName } from "@/lib/cases";
import { QUICK_REPLIES, maskContact, threadOf, type ThreadMessage } from "@/lib/messages";
import { formatDay } from "@/lib/orders";

type PageProps = { orderId: string; slug: string };

// --- One parcel's conversation, on its own page ------------------------------------------------

export function ParcelMessagesPage(props: PageProps) {
  return (
    <ParcelGate {...props}>
      {(view) => {
        const short = view.parcel.creator.shortName;
        const hours = view.parcel.creator.replyHours;
        return (
          <main className={PAGE}>
            <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)]">
              <PageTitle
                crumbs={parcelCrumbs(view.order, "Messages")}
                title={`Messages with ${short}`}
                subtitle={`About your ${view.parcel.lines[0].product.name.toLowerCase()}${
                  hours ? ` · ${short} usually replies within ${hours} ${hours === 1 ? "hour" : "hours"}` : ""
                }`}
              />
              <Thread view={view} />
            </div>
          </main>
        );
      }}
    </ParcelGate>
  );
}

// --- Every conversation, under My purchases --------------------------------------------------

export function MessagesInbox({ thread }: { thread?: string }) {
  const { ready, orders, now, stageOf, updateOf } = useOrders();

  if (!ready) return <PageSkeleton framed />;

  // One conversation per parcel that has one, or that's still under way.
  const views: (ParcelView & { messages: ThreadMessage[] })[] = orders
    .flatMap((order) =>
      order.summary.parcels.map((parcel) => {
        const slug = parcel.creator.slug;
        const update = updateOf(order, slug);
        return { order, parcel, stage: stageOf(order, slug), update, now, messages: threadOf(order, slug, update) };
      }),
    )
    .filter(
      (view) =>
        view.messages.length > 0 ||
        !["confirmed", "declined", "cancelled"].includes(view.stage.kind),
    )
    // Conversations first, newest message first; then pieces you could ask about.
    .sort((a, b) => Number(b.messages.length > 0) - Number(a.messages.length > 0) || lastAt(b) - lastAt(a));

  const selected =
    views.find((view) => `${view.order.id}/${view.parcel.creator.slug}` === thread) ?? views[0];

  return (
    <AccountFrame>
      <PageTitle crumbs={[{ label: "My purchases", href: "/account/orders" }, { label: "Messages" }]} />
      {views.length === 0 ? (
        <p className="mt-6 rounded-3xl bg-white px-8 py-10 text-lg text-forest/70">
          No conversations yet. Once you order, you can message each creator about your piece.
        </p>
      ) : (
        <div className="mt-4 grid items-start gap-6 xl:grid-cols-[22rem_minmax(0,1fr)]">
          <div>
            <Eyebrow>Your orders</Eyebrow>
            <ul className="mt-3 space-y-2">
              {views.map((view) => {
                const key = `${view.order.id}/${view.parcel.creator.slug}`;
                const active = selected === view;
                const last = view.messages[view.messages.length - 1];
                const unread = last?.from === "creator" && now.getTime() - last.at.getTime() < 2 * 86_400_000;
                return (
                  <li key={key}>
                    <Link
                      href={`/account/messages?thread=${key}`}
                      scroll={false}
                      aria-current={active ? "true" : undefined}
                      className={`flex gap-3.5 rounded-2xl p-4 transition-colors ${
                        active ? "border border-forest/10 bg-white shadow-sm" : "hover:bg-white/60"
                      }`}
                    >
                      <span aria-hidden className={`h-12 w-12 shrink-0 rounded-full ${view.parcel.creator.tone}`} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate text-lg font-semibold text-forest">{view.parcel.creator.name}</span>
                          {unread && (
                            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-clay">
                              <span className="sr-only">New</span>
                            </span>
                          )}
                        </span>
                        <span className="block font-mono text-sm text-forest/55">{view.order.id}</span>
                        <span className="mt-0.5 block truncate text-forest/70">
                          {last ? last.text || "Photo" : `About your ${pieceName(view.parcel)}`}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
          {selected && (
            <Thread key={`${selected.order.id}/${selected.parcel.creator.slug}`} view={selected} />
          )}
        </div>
      )}
    </AccountFrame>
  );
}

function lastAt(view: { messages: ThreadMessage[]; order: { placedAt: Date } }) {
  return view.messages[view.messages.length - 1]?.at.getTime() ?? view.order.placedAt.getTime();
}

// --- The conversation itself ------------------------------------------------------------------

function Thread({ view }: { view: ParcelView }) {
  const { order, parcel, now } = view;
  const { update: save, updateOf } = useOrders();
  const update = updateOf(order, parcel.creator.slug);
  const messages = threadOf(order, parcel.creator.slug, update);
  const [draft, setDraft] = useState("");
  const [masked, setMasked] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const creator = parcel.creator;
  const first = parcel.lines[0].product;
  const status = shortStatus(view.stage);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages.length]);

  function send(text: string, photo = false) {
    const clean = maskContact(text.trim());
    if (!clean && !photo) return;
    setMasked(clean !== text.trim());
    save(order, creator.slug, {
      messages: [...(update.messages ?? []), { text: clean, at: new Date().toISOString(), photo: photo || undefined }],
    });
    setDraft("");
  }

  return (
    <section aria-label={`Conversation with ${creator.name}`} className="overflow-hidden rounded-3xl border border-forest/[0.06] bg-white">
      <header className="flex items-center gap-4 border-b border-forest/10 px-6 py-5">
        <span aria-hidden className={`h-16 w-14 shrink-0 rounded-xl ${first.tone}`} />
        <div className="min-w-0 flex-1">
          <p className="text-lg font-semibold text-forest">
            {creator.name}
            {creator.verified && " ✓"}
          </p>
          <p className="truncate text-forest/65">
            {first.name} · <span className="font-mono">{order.id}</span> · {status}
          </p>
        </div>
        <Link href={parcelHref(order, parcel)} className="shrink-0 font-medium text-clay hover:text-clay-deep">
          View order
        </Link>
      </header>

      <ol aria-live="polite" className="max-h-[34rem] space-y-4 overflow-y-auto bg-cream/50 px-6 py-6">
        {messages.length === 0 && (
          <li className="py-10 text-center text-forest/60">
            Ask {creator.shortName} anything about your {pieceName(parcel)}.
          </li>
        )}
        {messages.map((message, index) => {
          const mine = message.from === "buyer";
          return (
            <li key={`${message.at.getTime()}-${index}`} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-5 py-4 ${
                  mine ? "bg-forest-deep text-cream" : "border border-forest/10 bg-white text-forest"
                }`}
              >
                {message.tones && (
                  <div aria-hidden className="mb-3 flex gap-2">
                    {message.tones.slice(0, 2).map((tone) => (
                      <span key={tone} className={`h-32 w-40 rounded-xl ${tone}`} />
                    ))}
                  </div>
                )}
                {message.photo && (
                  <span aria-hidden className={`mb-2 block h-32 w-40 rounded-xl ${mine ? "bg-forest-card" : "bg-sand"}`} />
                )}
                {message.text && <p className="text-lg leading-relaxed">{message.text}</p>}
                <p className={`mt-1.5 text-sm ${mine ? "text-cream/60" : "text-forest/50"}`}>
                  {mine ? "You" : creator.shortName} · {when(message.at, now)}
                  {message.photo && " · photo"}
                </p>
              </div>
            </li>
          );
        })}
        <div ref={end} />
      </ol>

      <div className="border-t border-forest/10 px-6 py-5">
        <ul className="flex flex-wrap gap-2.5">
          {QUICK_REPLIES.map((reply) => (
            <li key={reply}>
              <button
                type="button"
                onClick={() => send(reply)}
                className="rounded-full border border-forest/20 px-4 py-2 font-medium text-forest transition-colors hover:border-forest/50"
              >
                {reply}
              </button>
            </li>
          ))}
        </ul>
        <form
          className="mt-4 flex items-center gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            send(draft);
          }}
        >
          <label className="flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full border border-forest/20 text-2xl text-forest hover:border-forest/50 focus-within:border-forest">
            <span aria-hidden>+</span>
            <span className="sr-only">Send a photo</span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(event) => {
                if (event.target.files?.length) send(draft, true);
                event.target.value = "";
              }}
            />
          </label>
          <label className="min-w-0 flex-1">
            <span className="sr-only">Message to {creator.shortName}</span>
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={`Message ${creator.shortName}`}
              className="h-14 w-full rounded-full border-2 border-forest/20 px-6 text-lg text-forest outline-none focus:border-forest"
            />
          </label>
          <button
            type="submit"
            disabled={!draft.trim()}
            className="h-12 shrink-0 rounded-full bg-clay px-6 font-semibold text-cream transition-colors hover:bg-clay-deep disabled:bg-clay/45"
          >
            Send
          </button>
        </form>
        <p className={`mt-3 text-sm ${masked ? "font-medium text-clay-deep" : "text-forest/55"}`} role={masked ? "status" : undefined}>
          {masked
            ? "We hid a phone number or account detail in that message. Keep payments on FITS so they stay protected."
            : "Keep payments on FITS — phone numbers and bank details are hidden in messages to protect you both."}
        </p>
      </div>
    </section>
  );
}

function when(date: Date, now: Date) {
  const sameDay = date.toDateString() === now.toDateString();
  return sameDay ? date.toTimeString().slice(0, 5) : formatDay(date);
}
