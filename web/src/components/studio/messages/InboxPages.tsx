"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { Switch, Toast } from "@/components/orders/ui";
import StudioShell from "@/components/studio/StudioShell";
import { useInbox } from "@/components/studio/messages/useInbox";
import { Crumbs, Radio, btn, label } from "@/components/studio/orders/parts";
import { useStudio } from "@/components/studio/useStudio";
import { REPORT_REASONS, defaultAway, type SavedReply } from "@/data/studio-inbox";

const field = "mt-1.5 w-full rounded-xl border-2 border-forest/10 bg-white px-4 py-3 text-forest-deep outline-none focus:border-forest";

function useGate(next: string) {
  const router = useRouter();
  const { ready, user } = useInbox();
  useEffect(() => {
    if (ready && !user) router.replace(`/studio/login?next=${next}`);
  }, [ready, user, router, next]);
}

/** /studio/messages/replies */
export function SavedReplies() {
  useGate("/studio/messages/replies");
  const { ready, replies, setReplies } = useInbox();
  const [editing, setEditing] = useState<SavedReply | null>(null);
  const [labelText, setLabelText] = useState("");
  const [text, setText] = useState("");
  const [tried, setTried] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);

  function open(reply: SavedReply | null) {
    setEditing(reply ?? { id: `r${Date.now()}`, label: "", text: "" });
    setLabelText(reply?.label ?? "");
    setText(reply?.text ?? "");
    setTried(false);
  }

  function move(from: number, to: number) {
    if (to < 0 || to >= replies.length || from === to) return;
    const next = [...replies];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    setReplies(next);
  }

  function save() {
    setTried(true);
    if (!editing || !labelText.trim() || !text.trim()) return;
    const exists = replies.some((reply) => reply.id === editing.id);
    const saved = { ...editing, label: labelText.trim(), text: text.trim() };
    setReplies(exists ? replies.map((reply) => (reply.id === editing.id ? saved : reply)) : [...replies, saved]);
    setToast(exists ? `Saved “${saved.label}”` : `Added “${saved.label}”`);
    setEditing(null);
  }

  return (
    <StudioShell>
      <div className="mx-auto grid max-w-[78rem] grid-cols-1 gap-6 xl:grid-cols-[1fr_24rem]">
        <div className="min-w-0">
          <Crumbs items={[{ label: "Messages", href: "/studio/messages" }, { label: "Saved replies" }]} />
          <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl text-forest-deep sm:text-4xl">Saved replies</h1>
              <p className="mt-1 text-forest/70">They show as buttons above the message box. Drag to reorder; the first four show.</p>
            </div>
            <button type="button" onClick={() => open(null)} className={btn.primary}>
              + New reply
            </button>
          </div>
          {ready && (
            <ol className="mt-5 divide-y divide-forest/10 overflow-hidden rounded-2xl border border-forest/10 bg-white">
              {replies.map((reply, index) => (
                <li
                  key={reply.id}
                  draggable
                  onDragStart={() => setDragging(index)}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={() => {
                    if (dragging !== null) move(dragging, index);
                    setDragging(null);
                  }}
                  className={`flex items-start gap-3 px-4 py-4 ${editing?.id === reply.id ? "bg-forest/[0.04]" : ""} ${index === 3 ? "border-b-2 border-b-forest/20" : ""}`}
                >
                  <span className="flex shrink-0 flex-col items-center text-forest/40">
                    <button type="button" aria-label={`Move ${reply.label} up`} onClick={() => move(index, index - 1)} disabled={index === 0} className="px-1 text-xs hover:text-forest disabled:opacity-30">
                      ▲
                    </button>
                    <span aria-hidden className="cursor-grab select-none text-lg leading-none">
                      ⋮⋮
                    </span>
                    <button type="button" aria-label={`Move ${reply.label} down`} onClick={() => move(index, index + 1)} disabled={index === replies.length - 1} className="px-1 text-xs hover:text-forest disabled:opacity-30">
                      ▼
                    </button>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-forest-deep">
                      {reply.label}
                      {index >= 4 && <span className="ml-2 text-xs font-normal text-forest/50">not shown</span>}
                    </p>
                    <p className="mt-0.5 text-sm text-forest/70">{reply.text}</p>
                  </div>
                  <button type="button" onClick={() => open(reply)} className="text-sm font-semibold text-forest-deep hover:text-clay">
                    Edit
                  </button>
                </li>
              ))}
            </ol>
          )}
          <p className="mt-3 text-sm text-forest/55">
            Also see{" "}
            <Link href="/studio/messages/away" className="font-semibold text-clay">
              Away reply
            </Link>{" "}
            for messages that come in while you&rsquo;re away.
          </p>
        </div>

        {editing && (
          <section className="h-fit rounded-2xl border border-forest/10 bg-white p-5">
            <h2 className="text-lg font-semibold text-forest-deep">
              {replies.some((reply) => reply.id === editing.id) ? `Edit “${editing.label}”` : "New saved reply"}
            </h2>
            <label className="mt-4 block">
              <span className={label}>Button label</span>
              <input value={labelText} maxLength={28} onChange={(event) => setLabelText(event.target.value)} className={field} />
            </label>
            <label className="mt-4 block">
              <span className={label}>Message</span>
              <textarea value={text} rows={5} maxLength={500} onChange={(event) => setText(event.target.value)} className={`${field} resize-y`} />
            </label>
            <p className="mt-1.5 text-xs text-forest/55">Tip: write {"{name}"} and it becomes the buyer&rsquo;s first name.</p>
            {tried && (!labelText.trim() || !text.trim()) && (
              <p role="alert" className="mt-2 text-sm text-clay-deep">
                Give it a label and a message.
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={save} className={btn.dark}>
                Save
              </button>
              {replies.some((reply) => reply.id === editing.id) ? (
                <button
                  type="button"
                  onClick={() => {
                    setReplies(replies.filter((reply) => reply.id !== editing.id));
                    setToast(`Deleted “${editing.label}”`);
                    setEditing(null);
                  }}
                  className={btn.ghost}
                >
                  Delete
                </button>
              ) : (
                <button type="button" onClick={() => setEditing(null)} className={btn.ghost}>
                  Cancel
                </button>
              )}
            </div>
          </section>
        )}
      </div>
      <Toast message={toast} onDone={() => setToast(null)} />
    </StudioShell>
  );
}

const nice = (value: string) => new Date(`${value}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

/** /studio/messages/away */
export function AwayReplyPage() {
  useGate("/studio/messages/away");
  const router = useRouter();
  const { ready, away, setAway } = useInbox();
  const { holiday, name } = useStudio();
  const first = name.split(" ")[0] || "me";
  const start = away ?? { ...defaultAway(first, holiday ? nice(holiday.until) : undefined), on: Boolean(holiday) };
  const [on, setOn] = useState(start.on);
  const [text, setText] = useState(start.text);
  const [afterHours, setAfterHours] = useState(start.afterHours);
  const [toast, setToast] = useState<string | null>(null);

  // Settle on stored values once they're read.
  useEffect(() => {
    if (!ready) return;
    const value = away ?? { ...defaultAway(first, holiday ? nice(holiday.until) : undefined), on: Boolean(holiday) };
    setOn(value.on);
    setText(value.text);
    setAfterHours(value.afterHours);
  }, [ready, away, holiday, first]);

  const dates = holiday ? `${nice(holiday.from)} – ${nice(holiday.until)} · set by holiday mode` : on ? "Until you turn it off" : "Off";

  return (
    <StudioShell>
      <div className="mx-auto grid max-w-[78rem] grid-cols-1 gap-6 xl:grid-cols-[1fr_24rem]">
        <div className="min-w-0">
          <Crumbs items={[{ label: "Messages", href: "/studio/messages" }, { label: "Away reply" }]} />
          <h1 className="mt-2 font-display text-3xl text-forest-deep sm:text-4xl">Away reply</h1>
          <p className="mt-1 text-forest/70">Sent once to anyone who messages while you&rsquo;re away, so nobody waits wondering.</p>
          <div className="mt-5 flex items-center gap-4 rounded-2xl border border-forest/10 bg-white px-5 py-4">
            <Switch checked={on} onChange={setOn} hideLabel label="Away reply" />
            <div className="min-w-0 flex-1">
              <p className="font-medium text-forest-deep">Away reply is {on ? "on" : "off"}</p>
              <p className="text-sm text-forest/60">{dates}</p>
            </div>
            <Link href="/studio/settings?tab=holiday" className="text-sm font-semibold text-forest-deep hover:text-clay">
              {holiday ? "Change dates" : "Set dates"}
            </Link>
          </div>
          <label className="mt-5 block">
            <span className={label}>Message</span>
            <textarea value={text} rows={4} maxLength={400} onChange={(event) => setText(event.target.value)} className={`${field} resize-y`} />
          </label>
          <div className="mt-4 flex items-center gap-4 rounded-2xl border border-forest/10 bg-white px-5 py-4">
            <Switch checked={afterHours} onChange={setAfterHours} hideLabel label="Also send it outside working hours" />
            <div>
              <p className="font-medium text-forest-deep">Also send it outside working hours</p>
              <p className="text-sm text-forest/60">After 7pm and on Sundays, Kano time</p>
            </div>
          </div>
          <div className="mt-5 flex gap-3">
            <button
              type="button"
              disabled={!text.trim()}
              onClick={() => {
                setAway({ on, text: text.trim(), afterHours });
                setToast(on ? "Saved — away reply is on" : "Saved — away reply is off");
              }}
              className={btn.dark}
            >
              Save
            </button>
            <button type="button" onClick={() => router.push("/studio/messages")} className={btn.ghost}>
              Cancel
            </button>
          </div>
        </div>
        <div>
          <p className={label}>What a buyer sees</p>
          <div className="mt-2 space-y-3 rounded-2xl border border-forest/10 bg-[#FBF7F1] p-4">
            <p className="w-fit rounded-2xl border border-forest/10 bg-white px-4 py-2.5 text-forest-deep">Hi! Is my cuff on track?</p>
            {on ? (
              <div className="rounded-2xl bg-forest px-4 py-3 text-cream">
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-clay-soft">Automatic reply</p>
                <p className="mt-1 line-clamp-3 text-sm">{text || "…"}</p>
              </div>
            ) : (
              <p className="text-sm text-forest/55">No automatic reply — the buyer waits for you.</p>
            )}
          </div>
          <p className="mt-3 text-sm text-forest/55">Away replies don&rsquo;t count against your response time.</p>
        </div>
      </div>
      <Toast message={toast} onDone={() => setToast(null)} />
    </StudioShell>
  );
}

/** /studio/messages/report?c= */
export function ReportConversation() {
  useGate("/studio/messages");
  const router = useRouter();
  const params = useSearchParams();
  const { ready, threads, report, setMuted } = useInbox();
  const thread = threads.find((item) => item.id === params.get("c"));
  const [reason, setReason] = useState(0);
  const [note, setNote] = useState("");
  const [mute, setMute] = useState(false);

  if (!ready) return <StudioShell>{null}</StudioShell>;
  if (!thread)
    return (
      <StudioShell>
        <div className="mx-auto max-w-2xl">
          <p className="text-forest/75">That conversation isn&rsquo;t in your inbox.</p>
          <Link href="/studio/messages" className={`${btn.ghost} mt-4`}>
            Back to messages
          </Link>
        </div>
      </StudioShell>
    );

  const openOrder = thread.orders.some((order) => !/complete|delivered/.test(order.status));
  return (
    <StudioShell>
      <div className="mx-auto grid max-w-[78rem] grid-cols-1 gap-6 xl:grid-cols-[1fr_22rem]">
        <div className="min-w-0">
          <Crumbs items={[{ label: "Messages", href: "/studio/messages" }, { label: thread.name, href: `/studio/messages?c=${thread.id}` }, { label: "Report" }]} />
          <h1 className="mt-2 font-display text-3xl text-forest-deep sm:text-4xl">Report this conversation</h1>
          <p className="mt-1 text-forest/70">Our team reads the whole conversation and the order. {thread.first} isn&rsquo;t told who reported it.</p>
          <p className={`${label} mt-6`}>What happened?</p>
          <div role="radiogroup" className="mt-2 grid gap-2.5">
            {REPORT_REASONS.map((item, index) => (
              <Radio key={item} name="reason" checked={reason === index} onChange={() => setReason(index)} title={item} />
            ))}
          </div>
          <label className="mt-5 block">
            <span className={label}>Anything to add — optional</span>
            <textarea value={note} rows={3} maxLength={500} onChange={(event) => setNote(event.target.value)} className={`${field} resize-y`} />
          </label>
          <div className="mt-5 flex gap-3">
            <button
              type="button"
              onClick={() => {
                report(thread.id, REPORT_REASONS[reason]);
                if (mute) setMuted(thread.id, true);
                router.push(`/studio/messages?c=${thread.id}&reported=1`);
              }}
              className={btn.primary}
            >
              Send report
            </button>
            <Link href={`/studio/messages?c=${thread.id}`} className={btn.ghost}>
              Cancel
            </Link>
          </div>
        </div>
        <section className="h-fit rounded-2xl border border-forest/10 bg-white p-5">
          <h2 className="text-lg font-semibold text-forest-deep">Want to stop messages too?</h2>
          <p className="mt-1 text-sm text-forest/70">
            You can mute this conversation.{" "}
            {openOrder
              ? `Messages about an open order still come through — those can't be blocked while ${thread.first} is waiting for a piece.`
              : "You won't be notified when it gets new messages."}
          </p>
          <div className="mt-4 flex items-center gap-3">
            <Switch checked={mute} onChange={setMute} hideLabel label={`Mute ${thread.first}`} />
            <span className="font-medium text-forest-deep">Mute {thread.first}</span>
          </div>
        </section>
      </div>
    </StudioShell>
  );
}
