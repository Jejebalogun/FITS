"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Fragment, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";

import { Toast } from "@/components/orders/ui";
import StudioShell from "@/components/studio/StudioShell";
import { useInbox, type Thread } from "@/components/studio/messages/useInbox";
import { OUTSIDE_REPLY, type InboxMessage } from "@/data/studio-inbox";
import { maskContact } from "@/lib/messages";
import { useOnline } from "@/lib/use-online";

type Filter = "all" | "unread" | "needs" | "archived";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "needs", label: "Needs reply" },
  { id: "archived", label: "Archived" },
];

const PHONE = /(\+?\d[\d\s().-]{6,}\d)/;
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.]+/;
const hasContact = (text: string) =>
  EMAIL.test(text) || (PHONE.test(text) && (text.match(PHONE)?.[0].replace(/\D/g, "").length ?? 0) >= 7);

/** Wraps each match of `term` in a highlight. */
function Marked({ text, term }: { text: string; term: string }) {
  if (!term) return <>{text}</>;
  const parts = text.split(new RegExp(`(${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "ig"));
  return (
    <>
      {parts.map((part, index) =>
        part.toLowerCase() === term.toLowerCase() ? (
          <mark key={index} className="rounded bg-clay-wash px-0.5 text-inherit">
            {part}
          </mark>
        ) : (
          <Fragment key={index}>{part}</Fragment>
        ),
      )}
    </>
  );
}

function Avatar({ name }: { name: string }) {
  return (
    <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sage font-display text-lg text-forest-deep">
      {name.charAt(0)}
    </span>
  );
}

/** /studio/messages */
export default function Inbox() {
  const router = useRouter();
  const params = useSearchParams();
  const inbox = useInbox();
  const { ready, user, threads } = inbox;
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);

  useEffect(() => {
    if (ready && !user) router.replace("/studio/login?next=/studio/messages");
  }, [ready, user, router]);

  useEffect(() => {
    const timer = window.setTimeout(() => setLoaded(true), 600);
    return () => window.clearTimeout(timer);
  }, []);

  // Arriving from the report page.
  useEffect(() => {
    if (params.get("reported")) setToast({ text: "Report sent — thank you for keeping FITS safe" });
  }, [params]);

  const counts = {
    all: threads.filter((thread) => !thread.isArchived).length,
    unread: threads.filter((thread) => !thread.isArchived && thread.unreadCount > 0).length,
    needs: threads.filter((thread) => !thread.isArchived && thread.needsReply).length,
    archived: threads.filter((thread) => thread.isArchived).length,
  };
  const listed = threads.filter((thread) =>
    filter === "archived" ? thread.isArchived : !thread.isArchived && (filter === "all" || (filter === "unread" ? thread.unreadCount > 0 : thread.needsReply)),
  );

  const term = query.trim();
  const hits = useMemo(() => {
    if (!term) return [];
    const lower = term.toLowerCase();
    return threads.flatMap((thread) => {
      const about = [thread.name, thread.listLine, ...thread.orders.flatMap((order) => [order.id, order.label])].join(" ").toLowerCase();
      const messageHits = thread.messages.filter((message) => message.from !== "system" && message.text.toLowerCase().includes(lower));
      if (messageHits.length) return messageHits.map((message) => ({ thread, message }));
      return about.includes(lower) ? [{ thread, message: thread.last }] : [];
    });
  }, [threads, term]);

  const asked = params.get("c");
  const current = threads.find((thread) => thread.id === asked);
  // On a wide screen a conversation is always open; on a phone the list comes first.
  const shown = current ?? (term ? hits[0]?.thread : listed[0]);
  const loading = !ready || !loaded || params.get("demo") === "loading";

  useEffect(() => {
    if (!shown || shown.unreadCount === 0 || loading) return;
    if (current || window.matchMedia("(min-width: 1024px)").matches) inbox.markRead(shown.id);
  }, [shown, current, loading, inbox]);

  function archive(thread: Thread) {
    inbox.setArchived(thread.id, true);
    const next = listed.find((item) => item.id !== thread.id);
    router.replace(next ? `/studio/messages?c=${next.id}` : "/studio/messages", { scroll: false });
    setToast({ text: `Conversation with ${thread.name} archived`, undo: () => inbox.setArchived(thread.id, false) });
  }

  const empty = !loading && threads.length === 0;

  return (
    <StudioShell>
      <div className="-mx-5 -my-8 grid min-h-[calc(100vh-5rem)] grid-cols-1 sm:-mx-8 lg:-mx-10 lg:grid-cols-[27rem_1fr]">
        <section aria-label="Conversations" className={`border-r border-forest/10 bg-[#FBF7F1] ${current ? "hidden lg:block" : ""}`}>
          <div className="px-5 pt-7">
            <div className="flex items-baseline justify-between gap-4">
              <h1 className="font-display text-3xl text-forest-deep">Messages</h1>
              <Link href="/studio/messages/replies" className="text-sm font-semibold text-clay hover:text-clay-deep">
                Saved replies
              </Link>
            </div>
            <label className={`mt-4 flex items-center gap-3 rounded-full border-2 bg-white px-4 py-2.5 ${term ? "border-forest-deep" : "border-forest/10"}`}>
              <span aria-hidden className="h-3.5 w-3.5 shrink-0 rounded-full border-2 border-forest/50" />
              <span className="sr-only">Search buyers, orders or words</span>
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search buyers, orders or words"
                className="w-full bg-transparent text-sm text-forest-deep outline-none placeholder:text-forest/45"
              />
              {term && (
                <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className="text-forest/50 hover:text-forest">
                  ×
                </button>
              )}
            </label>
            {!term && (
              <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Show">
                {FILTERS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    role="tab"
                    aria-selected={filter === option.id}
                    onClick={() => setFilter(option.id)}
                    className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium ${
                      filter === option.id ? "bg-forest-deep text-cream" : "border border-forest/20 bg-white text-forest hover:border-forest/50"
                    }`}
                  >
                    {option.label}
                    <span className={`text-xs ${filter === option.id ? "text-cream/75" : "text-forest/50"}`}>{loading ? "–" : counts[option.id]}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="mt-3">
            {loading ? (
              <ul aria-hidden>
                {[0, 1, 2, 3, 4, 5].map((row) => (
                  <li key={row} className="flex animate-pulse gap-3 border-b border-forest/10 px-5 py-4">
                    <span className="h-11 w-11 rounded-full bg-sand/80" />
                    <span className="flex-1 space-y-2">
                      <span className="block h-3 w-1/2 rounded bg-sand/80" />
                      <span className="block h-2.5 w-1/3 rounded bg-sand/80" />
                      <span className="block h-3 w-3/4 rounded bg-sand/80" />
                    </span>
                  </li>
                ))}
              </ul>
            ) : term ? (
              hits.length ? (
                <>
                  <p className="px-5 pb-2 text-sm text-forest/65" aria-live="polite">
                    {hits.length} {hits.length === 1 ? "message" : "messages"} in {new Set(hits.map((hit) => hit.thread.id)).size}{" "}
                    {new Set(hits.map((hit) => hit.thread.id)).size === 1 ? "conversation" : "conversations"}
                  </p>
                  <ul>
                    {hits.map(({ thread, message }, index) => (
                      <li key={`${thread.id}-${message?.id ?? index}`}>
                        <Link
                          href={`/studio/messages?c=${thread.id}`}
                          scroll={false}
                          className={`flex gap-3 border-b border-forest/10 px-5 py-4 hover:bg-white ${shown?.id === thread.id ? "bg-forest/[0.05]" : ""}`}
                        >
                          <Avatar name={thread.name} />
                          <span className="min-w-0 flex-1">
                            <span className="flex justify-between gap-2">
                              <span className="font-semibold text-forest-deep">{thread.name}</span>
                              <span className="shrink-0 text-xs text-forest/55">{message?.day === "Today" ? "Today" : message?.day.replace(/^\w{3} /, "")}</span>
                            </span>
                            <span className="block text-xs text-forest/60">
                              {thread.orders[0].label}
                              {thread.isArchived ? " · archived" : ""}
                            </span>
                            <span className="mt-1 block truncate text-sm text-forest/80">
                              <Marked text={message?.text ?? ""} term={term} />
                            </span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <div className="px-6 py-8 text-center" aria-live="polite">
                  <h2 className="text-lg font-semibold text-forest-deep">Nothing for &ldquo;{term}&rdquo;</h2>
                  <p className="mt-2 text-sm text-forest/65">
                    We searched every conversation, including archived ones. Looking for a payout receipt? Those are in Earnings.
                  </p>
                  <Link href="/studio/earnings" className="mt-4 inline-block rounded-full border border-forest/20 bg-white px-5 py-2 text-sm font-semibold text-forest-deep hover:border-forest/50">
                    Go to Earnings
                  </Link>
                </div>
              )
            ) : (
              <>
                {filter === "needs" && counts.needs > 0 && (
                  <p className="mx-5 mb-3 rounded-xl border border-clay/40 bg-clay-wash/60 px-4 py-3 text-sm text-forest/80">
                    <strong className="font-semibold text-clay-deep">
                      {counts.needs} {counts.needs === 1 ? "buyer has" : "buyers have"} waited over{" "}
                      {Math.min(...threads.filter((thread) => thread.needsReply).map((thread) => thread.waiting ?? 0))} hours.
                    </strong>{" "}
                    Reply within 24 to keep your &ldquo;usually replies within an hour&rdquo; badge.
                  </p>
                )}
                {filter === "archived" && (
                  <p className="px-5 pb-2 text-sm text-forest/65">Archived conversations come back to your inbox if the buyer writes again.</p>
                )}
                {listed.length === 0 && !empty && (
                  <p className="px-5 py-8 text-center text-sm text-forest/60">
                    {filter === "unread" ? "Nothing unread." : filter === "needs" ? "Nobody is waiting for a reply." : "Nothing archived."}
                  </p>
                )}
                <ul>
                  {listed.map((thread) => (
                    <ThreadRow key={thread.id} thread={thread} active={shown?.id === thread.id} />
                  ))}
                </ul>
              </>
            )}
          </div>
        </section>

        <section aria-label="Conversation" className={`min-w-0 ${current ? "" : "hidden lg:block"}`}>
          {loading ? (
            <div aria-hidden className="flex h-full min-h-[36rem] animate-pulse flex-col justify-end gap-4 p-6">
              <span className="h-14 w-2/5 rounded-2xl bg-sand/70" />
              <span className="h-14 w-1/2 self-end rounded-2xl bg-sand/70" />
              <span className="h-14 w-1/3 rounded-2xl bg-sand/70" />
              <span className="mt-4 h-14 rounded-full bg-sand/70" />
              <p className="sr-only" role="status">
                Loading your messages
              </p>
            </div>
          ) : empty ? (
            <div className="flex h-full min-h-[30rem] flex-col items-center justify-center px-6 py-16 text-center">
              <span aria-hidden className="flex h-28 w-28 items-center justify-center rounded-full bg-sand/70">
                <span className="h-9 w-12 rounded-xl border-4 border-forest/30" />
              </span>
              <h2 className="mt-6 font-display text-3xl text-forest-deep">No messages yet</h2>
              <p className="mt-2 max-w-md text-forest/70">
                A conversation opens when someone orders from you. Buyers can&rsquo;t message before ordering, so everything here is about a real
                order.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link href="/studio/messages/replies" className="rounded-full border border-forest/20 bg-white px-5 py-3 font-semibold text-forest-deep hover:border-forest/50">
                  Set up saved replies
                </Link>
                <Link href="/studio/orders" className="rounded-full bg-clay px-5 py-3 font-semibold text-cream hover:bg-clay-deep">
                  Go to Orders
                </Link>
              </div>
            </div>
          ) : shown ? (
            <Conversation
              key={shown.id}
              thread={shown}
              term={term}
              onArchive={() => archive(shown)}
              onToast={(text) => setToast({ text })}
            />
          ) : null}
        </section>
      </div>
      <Toast
        message={toast?.text ?? null}
        onDone={() => setToast(null)}
        action={toast?.undo ? { label: "Undo", onClick: () => { toast.undo?.(); setToast(null); } } : undefined}
      />
    </StudioShell>
  );
}

function ThreadRow({ thread, active }: { thread: Thread; active: boolean }) {
  const last = thread.last;
  const preview = thread.reported
    ? "Reported · under review"
    : last
      ? `${last.from === "creator" ? "You: " : ""}${last.photos && !last.text ? "📷 Photo" : last.text}`
      : "";
  const urgent = thread.unreadCount > 0;
  return (
    <li>
      <Link
        href={`/studio/messages?c=${thread.id}`}
        scroll={false}
        aria-current={active ? "true" : undefined}
        className={`flex gap-3 border-b border-forest/10 px-5 py-4 transition-colors ${active ? "bg-forest/[0.06]" : "hover:bg-white"}`}
      >
        <Avatar name={thread.name} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className={`truncate ${urgent ? "font-bold" : "font-semibold"} text-forest-deep`}>{thread.name}</span>
            <span className={`shrink-0 text-xs ${urgent ? "font-semibold text-clay" : "text-forest/55"}`}>{thread.lastAt}</span>
          </span>
          <span className="block truncate text-xs text-forest/60">{thread.listLine}</span>
          <span className="mt-1 flex items-center justify-between gap-2">
            <span className={`truncate text-sm ${urgent ? "font-medium text-forest-deep" : "text-forest/75"}`}>{preview}</span>
            {urgent ? (
              <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-clay px-1.5 text-[11px] font-bold text-cream">
                {thread.unreadCount}
                <span className="sr-only"> unread</span>
              </span>
            ) : thread.needsReply ? (
              <span className="shrink-0 font-mono text-[10px] font-bold uppercase tracking-wide text-clay">Reply · {thread.waiting}h</span>
            ) : null}
          </span>
        </span>
      </Link>
    </li>
  );
}

function Conversation({
  thread,
  term,
  onArchive,
  onToast,
}: {
  thread: Thread;
  term: string;
  onArchive: () => void;
  onToast: (text: string) => void;
}) {
  const inbox = useInbox();
  const online = useOnline();
  const params = useSearchParams();
  const [orderFilter, setOrderFilter] = useState<string | null>(null);
  const [replyAbout, setReplyAbout] = useState(thread.orders[0].id);
  const [draft, setDraft] = useState("");
  const [warn, setWarn] = useState(false);
  const [menu, setMenu] = useState(false);
  const [uploads, setUploads] = useState<{ url: string; progress: number }[]>([]);
  const [failNext, setFailNext] = useState(params.get("demo") === "drop");
  const [viewer, setViewer] = useState<string | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const files = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const multi = thread.orders.length > 1;

  const flagged = [...thread.messages].reverse().find((message) => message.from !== "system");
  const outside = flagged?.flag === "outside" && !thread.reported;

  // The suggested reply sits ready in the box when a buyer asks to pay outside FITS.
  useEffect(() => {
    if (outside) setDraft(OUTSIDE_REPLY);
  }, [outside]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [thread.messages.length]);

  // Anything waiting for a connection goes when it's back.
  useEffect(() => {
    if (online && thread.messages.some((message) => message.status === "waiting")) {
      const timer = window.setTimeout(() => inbox.flush(), 800);
      return () => window.clearTimeout(timer);
    }
  }, [online, thread.messages, inbox]);

  useEffect(() => {
    if (!menu) return;
    const away = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenu(false);
    };
    const escape = (event: KeyboardEvent) => event.key === "Escape" && setMenu(false);
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", escape);
    };
  }, [menu]);

  // Stand-in upload for photos added to a message.
  useEffect(() => {
    if (uploads.every((file) => file.progress >= 100)) return;
    const timer = window.setInterval(() => {
      setUploads((current) => {
        const index = current.findIndex((file) => file.progress < 100);
        return current.map((file, position) => (position === index ? { ...file, progress: Math.min(100, file.progress + 14) } : file));
      });
    }, 280);
    return () => window.clearInterval(timer);
  }, [uploads]);

  const uploading = uploads.findIndex((file) => file.progress < 100);
  const order = thread.orders.find((item) => item.id === (orderFilter ?? thread.orders[0].id)) ?? thread.orders[0];
  const shownMessages = orderFilter ? thread.messages.filter((message) => (message.order ?? thread.orders[0].id) === orderFilter) : thread.messages;

  function deliver(text: string) {
    const photos = uploads.map((file) => file.url);
    const status = !online ? ("waiting" as const) : failNext ? ("failed" as const) : undefined;
    inbox.send(thread.id, { from: "creator", text, photos: photos.length ? photos : undefined, order: multi ? replyAbout : undefined, status });
    if (failNext) setFailNext(false);
    if (photos.length) inbox.send(thread.id, { from: "system", text: "You posted a progress photo" });
    setDraft("");
    setUploads([]);
    setWarn(false);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if ((!text && !uploads.length) || uploading >= 0) return;
    if (hasContact(text)) {
      setWarn(true);
      return;
    }
    deliver(text);
  }

  const days: { day: string; messages: InboxMessage[] }[] = [];
  shownMessages.forEach((message) => {
    const group = days[days.length - 1];
    if (group && group.day === message.day) group.messages.push(message);
    else days.push({ day: message.day, messages: [message] });
  });
  let lastOrder: string | undefined;

  return (
    <div className="flex h-full min-h-[40rem] flex-col lg:h-[calc(100vh-5rem)]">
      <header className="flex flex-wrap items-center gap-3 border-b border-forest/10 bg-white px-5 py-3.5">
        <Link href="/studio/messages" className="w-full text-sm font-medium text-forest/70 lg:hidden">
          <span aria-hidden>&larr;</span> All messages
        </Link>
        <Avatar name={thread.name} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-semibold text-forest-deep">{thread.name}</p>
          <p className="truncate text-sm text-forest/60">
            {thread.place}
            {thread.history ? ` · ${thread.history}` : ""}
            {thread.muted ? " · muted" : ""}
          </p>
        </div>
        {thread.reported && <span className="rounded-full bg-clay-wash px-3 py-1 font-mono text-[11px] font-bold uppercase text-clay-deep">Under review</span>}
        {thread.isArchived && (
          <button
            type="button"
            onClick={() => {
              inbox.setArchived(thread.id, false);
              onToast(`${thread.first} is back in your inbox`);
            }}
            className="rounded-full border border-forest/20 px-4 py-2 text-sm font-semibold text-forest-deep hover:border-forest/50"
          >
            Move to inbox
          </button>
        )}
        <Link href={`/studio/orders/${order.id}`} className="text-sm font-semibold text-forest-deep hover:text-clay">
          View order
        </Link>
        <div ref={menuRef} className="relative">
          <button
            type="button"
            aria-label="More"
            aria-expanded={menu}
            onClick={() => setMenu((open) => !open)}
            className="flex h-9 w-9 items-center justify-center rounded-full text-xl leading-none text-forest/70 hover:bg-forest/[0.06]"
          >
            ···
          </button>
          {menu && (
            <div role="menu" className="absolute right-0 top-11 z-20 w-56 overflow-hidden rounded-2xl border border-forest/10 bg-white py-1.5 shadow-xl">
              {!thread.isArchived && (
                <MenuItem
                  onClick={() => {
                    setMenu(false);
                    onArchive();
                  }}
                >
                  Archive conversation
                </MenuItem>
              )}
              <MenuItem
                onClick={() => {
                  setMenu(false);
                  inbox.markUnread(thread.id);
                  onToast("Marked as unread");
                }}
              >
                Mark as unread
              </MenuItem>
              <MenuItem
                onClick={() => {
                  setMenu(false);
                  inbox.setMuted(thread.id, !thread.muted);
                  onToast(thread.muted ? `${thread.first} unmuted` : `${thread.first} muted — messages about an open order still come through`);
                }}
              >
                {thread.muted ? `Unmute ${thread.first}` : `Mute ${thread.first}`}
              </MenuItem>
              <Link role="menuitem" href={`/studio/messages/report?c=${thread.id}`} className="block px-4 py-2.5 text-sm text-clay hover:bg-forest/[0.04]">
                Report conversation
              </Link>
            </div>
          )}
        </div>
      </header>

      <div className="bg-[#F6EFE5] px-4 pt-4 sm:px-6">
        {multi ? (
          <div className="flex flex-wrap gap-2">
            <Chip active={!orderFilter} onClick={() => setOrderFilter(null)}>
              {thread.orders.length === 2 ? "Both orders" : "All orders"}
            </Chip>
            {thread.orders.map((item) => (
              <Chip key={item.id} active={orderFilter === item.id} onClick={() => setOrderFilter(item.id)}>
                {item.chip ?? item.label} · {item.id}
              </Chip>
            ))}
          </div>
        ) : null}
        {(!multi || orderFilter) && (
          <div className={`flex items-center gap-3 rounded-2xl border border-forest/10 bg-[#FBF7F1] px-4 py-3 ${multi ? "mt-3" : ""}`}>
            <span className="relative block h-12 w-12 shrink-0 overflow-hidden rounded-lg">
              <Image src={order.image ?? "/studio/beads.jpg"} alt="" fill sizes="48px" className="object-cover" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-forest-deep">{order.label}</p>
              <p className="truncate text-sm text-forest/60">
                {order.id} · {order.status}
              </p>
            </div>
            {order.toAccept ? (
              <Link href={`/studio/orders/${order.id}`} className="shrink-0 text-sm font-semibold text-clay hover:text-clay-deep">
                Review order
              </Link>
            ) : (
              <Link href={`/studio/orders/${order.id}/job-sheet`} className="shrink-0 text-sm font-semibold text-forest-deep hover:text-clay">
                Job sheet
              </Link>
            )}
          </div>
        )}
      </div>
      <div className="flex-1 overflow-y-auto bg-[#F6EFE5] px-4 pb-4 sm:px-6">
        <div className="mt-2 flex min-h-[18rem] flex-col justify-end gap-3">
          {days.map((group) => (
            <Fragment key={group.day}>
              <p className="py-2 text-center font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-forest/50">{group.day}</p>
              {group.messages.map((message) => {
                const about = message.order && multi && message.order !== lastOrder && !orderFilter;
                if (message.order) lastOrder = message.order;
                return (
                  <Fragment key={message.id}>
                    {about && (
                      <p className={`font-mono text-[11px] font-bold uppercase tracking-wide ${message.from === "creator" ? "self-end text-clay" : "text-forest/55"}`}>
                        {message.order} · {thread.orders.find((item) => item.id === message.order)?.chip ?? ""}
                      </p>
                    )}
                    <Bubble
                      message={message}
                      first={thread.first}
                      term={term}
                      onView={setViewer}
                      onSave={() => onToast(`Saved to the job sheet for ${message.order ?? thread.orders[0].id}`)}
                      onRetry={() => inbox.setStatus(thread.id, message.id, null)}
                      onDelete={() => inbox.remove(thread.id, message.id)}
                    />
                    {message.flag === "outside" && !thread.reported && (
                      <p className="max-w-xl rounded-2xl border border-clay/40 bg-clay-wash/60 px-4 py-3 text-sm text-forest/80">
                        <strong className="font-semibold text-clay-deep">This looks like a request to pay outside FITS.</strong> If you agree,{" "}
                        {thread.first} loses refund protection and you lose your payout guarantee — and it breaks the seller terms. A friendly reply is
                        ready below.
                      </p>
                    )}
                  </Fragment>
                );
              })}
            </Fragment>
          ))}
          {thread.reported && (
            <p className="self-center rounded-full bg-forest/[0.07] px-4 py-1.5 text-center text-xs text-forest/70">
              You reported this conversation · {thread.reported.at} · we&rsquo;ll reply within 24 hours
            </p>
          )}
          {thread.closed && (
            <p className="self-center rounded-full bg-forest/[0.07] px-4 py-1.5 text-xs text-forest/70">Order complete · conversation closed</p>
          )}
          <div ref={end} />
        </div>
      </div>

      {thread.closed ? (
        <div className="border-t border-forest/10 bg-[#F6EFE5] px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-forest/[0.07] px-5 py-4 text-sm text-forest/75">
            <p className="max-w-xl">
              This conversation is closed because the order finished over 30 days ago. If {thread.first} orders again, it reopens here.
            </p>
            <Link href={`/studio/messages/report?c=${thread.id}`} className="font-medium text-forest/70 hover:text-forest">
              Report a problem
            </Link>
          </div>
        </div>
      ) : (
        <div className="border-t border-forest/10 bg-[#F6EFE5] px-4 py-3 sm:px-6">
          {warn ? (
            <div role="alert" className="mb-3 rounded-2xl border border-clay/40 bg-clay-wash/60 px-4 py-3 text-sm text-forest/80">
              <strong className="font-semibold text-clay-deep">Phone numbers can&rsquo;t be shared in messages.</strong> It keeps you both protected —
              if something goes wrong, we can only help with what happened on FITS. {thread.first} can see the pickup time on the order page.
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => deliver(maskContact(draft.trim()))} className="rounded-full bg-clay px-4 py-2 text-sm font-semibold text-cream hover:bg-clay-deep">
                  Send without the number
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWarn(false);
                    input.current?.focus();
                  }}
                  className="rounded-full border border-forest/20 bg-white px-4 py-2 text-sm font-semibold text-forest-deep"
                >
                  Edit message
                </button>
              </div>
            </div>
          ) : outside ? (
            <div className="mb-2 flex items-center justify-between gap-3 text-sm">
              <span className="text-forest/65">Suggested reply · you can change it</span>
              <Link href={`/studio/messages/report?c=${thread.id}`} className="font-medium text-forest/70 hover:text-clay">
                Report this
              </Link>
            </div>
          ) : (
            <div className="mb-2 flex flex-wrap items-center gap-2">
              {inbox.replies.slice(0, 4).map((reply) => (
                <button
                  key={reply.id}
                  type="button"
                  onClick={() => {
                    setDraft(reply.text.replaceAll("{name}", thread.first));
                    input.current?.focus();
                  }}
                  className="rounded-full border border-forest/20 bg-white px-3.5 py-1.5 text-sm font-medium text-forest-deep hover:border-forest/50"
                >
                  {reply.label}
                </button>
              ))}
              <Link href="/studio/messages/replies" className="px-1 text-sm font-semibold text-clay hover:text-clay-deep">
                Edit
              </Link>
            </div>
          )}
          {multi && (
            <label className="mb-2 flex items-center gap-1.5 text-sm text-forest/65">
              Replying about
              <select
                value={replyAbout}
                onChange={(event) => setReplyAbout(event.target.value)}
                className="bg-transparent font-semibold text-clay outline-none"
              >
                {thread.orders.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.id} · {item.chip ?? item.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          {uploads.length > 0 && (
            <div className="mb-2 flex flex-wrap items-end gap-3">
              {uploads.map((file, index) => (
                <span key={file.url} className="relative block h-20 w-20 overflow-hidden rounded-xl bg-sand">
                  <Image src={file.url} alt={`Photo ${index + 1}`} fill unoptimized sizes="80px" className="object-cover" />
                  {file.progress < 100 && <span className="absolute inset-x-0 bottom-0 h-1 bg-clay" style={{ width: `${file.progress}%` }} />}
                  <button
                    type="button"
                    aria-label={`Remove photo ${index + 1}`}
                    onClick={() => setUploads((current) => current.filter((item) => item !== file))}
                    className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-forest-deep/85 text-xs text-cream"
                  >
                    ×
                  </button>
                </span>
              ))}
              {uploading >= 0 && (
                <span className="text-sm text-clay" aria-live="polite">
                  Uploading {uploading + 1} of {uploads.length} · {uploads[uploading].progress}%
                </span>
              )}
            </div>
          )}
          <form onSubmit={submit} className="flex items-end gap-2.5">
            <button
              type="button"
              aria-label="Add photos"
              onClick={() => files.current?.click()}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-forest/15 bg-white text-xl text-forest hover:border-forest/40"
            >
              +
            </button>
            <input
              ref={files}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              tabIndex={-1}
              onChange={(event) => {
                const picked = Array.from(event.target.files ?? []).slice(0, 4 - uploads.length);
                setUploads((current) => [...current, ...picked.map((file) => ({ url: URL.createObjectURL(file), progress: online ? 0 : 100 }))]);
                event.target.value = "";
              }}
            />
            <textarea
              ref={input}
              value={draft}
              rows={Math.min(4, Math.max(1, Math.ceil(draft.length / 64)))}
              onChange={(event) => {
                setDraft(event.target.value);
                if (warn) setWarn(false);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder="Write a message"
              aria-label={`Message to ${thread.first}`}
              className={`min-h-12 min-w-0 flex-1 resize-none rounded-3xl border-2 bg-white px-5 py-2.5 leading-6 text-forest-deep caret-clay outline-none ${
                warn ? "border-clay" : "border-forest/10 focus:border-forest-deep"
              }`}
            />
            <button
              type="submit"
              disabled={(!draft.trim() && !uploads.length) || uploading >= 0}
              className="h-12 shrink-0 rounded-full bg-clay px-6 font-semibold text-cream hover:bg-clay-deep disabled:bg-clay-soft/60"
            >
              Send
            </button>
          </form>
        </div>
      )}

      {viewer && (
        <div role="dialog" aria-modal="true" aria-label="Photo" className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6" onClick={() => setViewer(null)}>
          <button type="button" aria-label="Close" className="absolute right-5 top-5 text-3xl text-white">
            ×
          </button>
          <span className="relative block h-full max-h-[80vh] w-full max-w-3xl">
            <Image src={viewer} alt="" fill sizes="80vw" className="object-contain" />
          </span>
        </div>
      )}
    </div>
  );
}

function MenuItem({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" role="menuitem" onClick={onClick} className="block w-full px-4 py-2.5 text-left text-sm text-forest-deep hover:bg-forest/[0.04]">
      {children}
    </button>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-full px-4 py-2 text-sm font-medium ${active ? "bg-forest-deep text-cream" : "border border-forest/15 bg-white text-forest-deep hover:border-forest/40"}`}
    >
      {children}
    </button>
  );
}

function Bubble({
  message,
  first,
  term,
  onView,
  onSave,
  onRetry,
  onDelete,
}: {
  message: InboxMessage;
  first: string;
  term: string;
  onView: (src: string) => void;
  onSave: () => void;
  onRetry: () => void;
  onDelete: () => void;
}) {
  if (message.from === "system") {
    return <p className="self-center rounded-full bg-forest/[0.07] px-4 py-1.5 text-xs text-forest/70">{message.text}</p>;
  }
  const mine = message.from === "creator";
  const faded = message.status === "waiting" || message.status === "failed";
  return (
    <div className={`flex max-w-[88%] flex-col sm:max-w-[70%] ${mine ? "items-end self-end" : "items-start self-start"}`}>
      <div
        className={`overflow-hidden rounded-2xl ${
          mine
            ? `${faded ? "bg-forest/60" : "bg-forest"} text-cream ${message.status === "failed" ? "outline-dashed outline-2 outline-offset-2 outline-clay/60" : ""}`
            : `border bg-white text-forest-deep ${message.flag === "outside" ? "border-clay/60" : "border-forest/10"}`
        }`}
      >
        {message.photos?.length ? (
          <div className={`grid gap-1 p-1.5 ${message.photos.length > 1 ? "grid-cols-2" : ""}`}>
            {message.photos.map((src, index) => (
              <span key={src + index} className="relative block h-48 min-w-[14rem] overflow-hidden rounded-xl sm:h-56">
                <Image src={src} alt={`Photo ${index + 1}${mine ? "" : ` from ${first}`}`} fill unoptimized={src.startsWith("blob:")} sizes="360px" className="object-cover" />
                {!mine && (
                  <button
                    type="button"
                    onClick={() => onView(src)}
                    className="absolute right-2 top-2 rounded-full bg-forest-deep/80 px-3 py-1 text-xs font-semibold text-cream"
                  >
                    ⤢ Full size
                  </button>
                )}
              </span>
            ))}
          </div>
        ) : null}
        <div className="px-4 pb-2.5 pt-2.5">
          {message.text && (
            <p className="whitespace-pre-line">
              <Marked text={message.text} term={term} />
            </p>
          )}
          <div className={`mt-1 flex items-center justify-end gap-4 text-xs ${mine ? "text-cream/65" : "text-forest/50"}`}>
            {!mine && message.photos?.length ? (
              <span className="mr-auto flex gap-4">
                <button type="button" onClick={onSave} className="font-semibold text-clay">
                  Save to job sheet
                </button>
                <a href={message.photos[0]} download className="font-semibold text-forest-deep">
                  Download
                </a>
              </span>
            ) : null}
            {message.at}
          </div>
        </div>
      </div>
      {message.status === "waiting" && <p className="mt-1 text-xs text-clay">● Waiting for connection — will send automatically</p>}
      {message.status === "failed" && (
        <p className="mt-1 flex gap-3 text-xs">
          <span className="text-clay-deep">! Not sent — connection dropped</span>
          <button type="button" onClick={onRetry} className="font-semibold text-clay">
            Retry
          </button>
          <button type="button" onClick={onDelete} className="text-forest/60">
            Delete
          </button>
        </p>
      )}
    </div>
  );
}
