"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Switch, Toast } from "@/components/orders/ui";
import StudioShell from "@/components/studio/StudioShell";
import { useStudio, type Channel, type StudioTopic } from "@/components/studio/useStudio";
import { maskPhoneShort } from "@/data/studio";

const CHANNELS: { id: Channel; label: string; noun: string }[] = [
  { id: "push", label: "Push", noun: "push notifications" },
  { id: "sms", label: "SMS", noun: "texts" },
  { id: "whatsapp", label: "WhatsApp", noun: "WhatsApp messages" },
  { id: "email", label: "Email", noun: "emails" },
];

const TOPICS: { id: StudioTopic; title: string; sub: string; noun: string; locked?: boolean; only?: Channel[] }[] = [
  { id: "orders", title: "New orders", sub: "48-hour clock starts here", noun: "new orders", locked: true },
  { id: "problems", title: "Problems and cases", sub: "Buyer reports something wrong", noun: "problems", locked: true },
  { id: "messages", title: "Messages from buyers", sub: "Questions about an order", noun: "messages from buyers" },
  { id: "payouts", title: "Payouts", sub: "When money is sent to your bank", noun: "payouts" },
  { id: "reviews", title: "Reviews", sub: "New star ratings and comments", noun: "reviews" },
  { id: "updates", title: "Post and product updates", sub: "Approved, sent back, gone live", noun: "post and product updates" },
  { id: "tips", title: "Tips from FITS", sub: "Selling advice, once a month", noun: "tips from FITS", only: ["push", "email"] },
];

/** "22:00" → "10:00 pm" */
function clock(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  const suffix = hours >= 12 ? "pm" : "am";
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

/** /studio/notifications/settings: how each kind of notice reaches the creator. */
export default function NotificationSettings() {
  const router = useRouter();
  const { ready, user, studio, prefs, setPrefs, quiet, setQuiet } = useStudio();
  const [toast, setToast] = useState<string | null>(null);
  const [from, setFrom] = useState(quiet.from);
  const [until, setUntil] = useState(quiet.until);
  const [timeError, setTimeError] = useState<string | null>(null);

  useEffect(() => {
    if (ready && !user) router.replace("/studio/login?next=/studio/notifications/settings");
  }, [ready, user, router]);

  // Pick up stored hours once they've been read.
  useEffect(() => {
    setFrom(quiet.from);
    setUntil(quiet.until);
  }, [quiet.from, quiet.until]);

  function toggle(topic: (typeof TOPICS)[number], channel: (typeof CHANNELS)[number], on: boolean) {
    setPrefs({ ...prefs, [topic.id]: { ...prefs[topic.id], [channel.id]: on } });
    setToast(`Saved — you ${on ? "will" : "won't"} get ${channel.noun} for ${topic.noun}`);
  }

  function saveHours(nextFrom: string, nextUntil: string) {
    if (!nextFrom || !nextUntil) return;
    if (nextFrom === nextUntil) {
      setTimeError("Pick two different times.");
      return;
    }
    setTimeError(null);
    if (nextFrom === quiet.from && nextUntil === quiet.until) return;
    setQuiet({ ...quiet, from: nextFrom, until: nextUntil });
    setToast(`Saved — quiet from ${clock(nextFrom)} to ${clock(nextUntil)}`);
  }

  return (
    <StudioShell>
      <div className="mx-auto max-w-[78rem]">
        <nav aria-label="Breadcrumb" className="text-sm text-forest/70">
          <Link href="/studio/notifications" className="hover:text-forest">
            Notifications
          </Link>{" "}
          / <span className="font-semibold text-forest-deep">Settings</span>
        </nav>
        <h1 className="mt-2 font-display text-3xl text-forest-deep sm:text-4xl">Notification settings</h1>
        <p className="mt-2 max-w-3xl text-forest/70">
          Choose how you hear about each thing. New orders and problems always reach your phone, because they have a
          deadline.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-5 xl:grid-cols-[1fr_23rem]">
          <section aria-label="Notification channels" className="min-w-0 overflow-hidden rounded-2xl border border-forest/10 bg-white">
            <div className="hidden grid-cols-[1fr_repeat(4,5.5rem)] items-center bg-sand/60 px-5 py-3 font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest/60 md:grid">
              <span>What</span>
              {CHANNELS.map((channel) => (
                <span key={channel.id} className="text-center">
                  {channel.label}
                </span>
              ))}
            </div>
            <ul className="divide-y divide-forest/10">
              {TOPICS.map((topic) => (
                <li key={topic.id} className="grid grid-cols-1 gap-3 px-5 py-4 md:grid-cols-[1fr_repeat(4,5.5rem)] md:items-center md:gap-0">
                  <div>
                    <p className="font-semibold text-forest-deep">
                      {topic.title}
                      {topic.locked && (
                        <span className="ml-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-forest/55">
                          Always on
                        </span>
                      )}
                    </p>
                    <p className="text-sm text-forest/65">{topic.sub}</p>
                  </div>
                  <div className="grid grid-cols-4 gap-2 md:contents">
                    {CHANNELS.map((channel) => {
                      const offered = !topic.only || topic.only.includes(channel.id);
                      return (
                        <div key={channel.id} className="flex flex-col items-center gap-1.5">
                          <span className="text-xs text-forest/55 md:hidden">{channel.label}</span>
                          {offered ? (
                            <Switch
                              checked={topic.locked ? true : Boolean(prefs[topic.id][channel.id])}
                              disabled={topic.locked}
                              hideLabel
                              label={`${topic.title} by ${channel.label}`}
                              onChange={(on) => toggle(topic, channel, on)}
                            />
                          ) : (
                            <span className="flex h-7 items-center text-forest/35">
                              <span aria-hidden>—</span>
                              <span className="sr-only">Not sent by {channel.label}</span>
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <div className="grid content-start gap-5 md:grid-cols-2 xl:grid-cols-1">
            <section className="rounded-2xl border border-forest/10 bg-white p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-forest-deep">Quiet hours</h2>
              <p className="mt-1 text-sm text-forest/70">No push or WhatsApp at night. New orders still come by SMS.</p>
              <div className="mt-4 flex items-center justify-between">
                <span className="font-medium text-forest-deep">{quiet.on ? "On" : "Off"}</span>
                <Switch
                  checked={quiet.on}
                  hideLabel
                  label="Quiet hours"
                  onChange={(on) => {
                    setQuiet({ ...quiet, on });
                    setToast(on ? `Saved — quiet from ${clock(quiet.from)} to ${clock(quiet.until)}` : "Saved — quiet hours off");
                  }}
                />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest/55">From</span>
                  <input
                    type="time"
                    value={from}
                    disabled={!quiet.on}
                    onChange={(event) => setFrom(event.target.value)}
                    onBlur={() => saveHours(from, until)}
                    className="mt-1.5 w-full rounded-xl border-2 border-forest/10 px-3 py-3 text-forest-deep outline-none focus:border-forest disabled:opacity-50"
                  />
                </label>
                <label className="block">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest/55">Until</span>
                  <input
                    type="time"
                    value={until}
                    disabled={!quiet.on}
                    onChange={(event) => setUntil(event.target.value)}
                    onBlur={() => saveHours(from, until)}
                    className="mt-1.5 w-full rounded-xl border-2 border-forest/10 px-3 py-3 text-forest-deep outline-none focus:border-forest disabled:opacity-50"
                  />
                </label>
              </div>
              {timeError && (
                <p role="alert" className="mt-2 text-sm text-clay-deep">
                  {timeError}
                </p>
              )}
            </section>

            <section className="rounded-2xl border border-forest/10 bg-white p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-forest-deep">Where we reach you</h2>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-forest/70">Phone</dt>
                  <dd className="font-medium text-forest-deep">{studio ? maskPhoneShort(studio.phone) : "—"}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-forest/70">WhatsApp</dt>
                  <dd className="font-medium text-forest-deep">Same number</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-forest/70">Email</dt>
                  <dd className="truncate font-medium text-forest-deep">{user?.email}</dd>
                </div>
              </dl>
              <Link href="/account/settings?tab=security" className="mt-4 inline-block font-semibold text-clay hover:text-clay-deep">
                Change
              </Link>
            </section>
          </div>
        </div>
      </div>
      <Toast message={toast} onDone={() => setToast(null)} />
    </StudioShell>
  );
}
