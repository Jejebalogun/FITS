"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import OpsShell, { opsFlash, opsToast } from "@/components/ops/OpsShell";
import { useOps } from "@/components/ops/useOps";
import { useMe } from "@/components/ops/disputes/DisputeCase";
import { KindBadge } from "@/components/ops/delivery/DeliveryList";
import { CreatorStatsCard, OrderHeader, Timeline } from "@/components/ops/delivery/DeliveryOrder";
import { useDelivery } from "@/components/ops/delivery/useDelivery";
import { Badge, btn, Callout, Happens, monoLabel, naira, opsCard, RadioCards } from "@/components/ops/ui";
import {
  BUYER_REPLIES,
  buyerText,
  CREATOR_REPLIES,
  creditOptions,
  dayDate,
  dayTime,
  findOrder,
  NUDGES,
  nudgeText,
  OUTAGE,
  PAUSE_BELOW,
  RELIABILITY,
  RULE_ROWS,
  RULES_CHANGED,
  WARN_BELOW,
  WARNINGS,
  type NudgeKey,
  type Rules,
  type TimelineStep,
} from "@/data/delivery";

const DAY = 86_400_000;

function useIsLead() {
  const ops = useOps();
  return Boolean(ops.account?.roles.some((role) => role === "Ops lead" || role === "Admin"));
}

/** /admin/delivery/[id]/nudge — `?to=buyer` writes to the buyer instead. */
export function NudgePage({ slug, to }: { slug: string; to: "creator" | "buyer" }) {
  const order = findOrder(slug)!;
  const router = useRouter();
  const delivery = useDelivery();
  const lastNudge = delivery.of(order).nudges?.filter((nudge) => nudge.to === "creator").at(-1);
  const [preset, setPreset] = useState<NudgeKey>(order.kind === "risk" ? "checkin" : "newdate");
  const [text, setText] = useState(to === "buyer" ? buyerText(order, lastNudge ? lastNudge.at + 2 * DAY : undefined) : nudgeText(order, order.kind === "risk" ? "checkin" : "newdate"));
  const name = to === "buyer" ? order.buyer.first : order.creatorFirst;

  function pick(key: NudgeKey) {
    setPreset(key);
    setText(nudgeText(order, key));
  }
  function send() {
    delivery.change(order.id, (now) => ({ ...now, nudges: [...(now.nudges ?? []), { at: Date.now(), key: to === "buyer" ? "buyer" : preset, text: text.trim(), to }] }));
    opsFlash(to === "buyer" ? `Message sent to ${name} — the answer comes back to this order` : `Nudge sent to ${name} by SMS and in the app`);
    router.push(`/admin/delivery/${order.slug}`);
  }

  return (
    <OpsShell>
      <OrderHeader order={order} badge={<KindBadge order={order} />} line={order.lateLine} />
      <div className="mx-auto mt-5 grid max-w-[73rem] gap-5 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-4">
          <div>
            <h2 className="font-display text-2xl text-forest-deep">{to === "buyer" ? `Ask ${name} about waiting` : `Nudge ${name} about ${order.id}`}</h2>
            <p className="mt-1 text-forest/70">
              {to === "buyer" ? `${name} gets an email and a notification. The answer comes back to this order.` : `${name} gets an SMS (works without data) and a notification. The reply comes back to this order.`}
            </p>
          </div>
          {to === "creator" && (
            <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label="Kind of nudge">
              {NUDGES.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  role="radio"
                  aria-checked={preset === option.key}
                  onClick={() => pick(option.key)}
                  className={`rounded-lg border px-3 py-2 font-semibold ${preset === option.key ? "border-forest-deep bg-forest-deep text-cream" : "border-forest/15 bg-white text-forest-deep hover:border-forest/40"}`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}
          <label className="block rounded-xl border-2 border-forest/80 bg-white px-4 py-3 focus-within:border-forest-deep">
            <span className={`${monoLabel} block !text-[10px]`}>
              To {name} · {to === "buyer" ? "email and app" : "SMS and app"}
            </span>
            <textarea value={text} onChange={(event) => setText(event.target.value)} rows={3} className="mt-1 w-full resize-none text-forest-deep outline-none" />
          </label>
          <div>
            <h3 className={`${monoLabel} mb-2`}>Quick replies {name} will see</h3>
            <p className="flex flex-wrap gap-2">
              {(to === "buyer" ? BUYER_REPLIES : CREATOR_REPLIES).map((reply) => (
                <span key={reply} className="rounded-full border border-forest/15 bg-white px-3 py-1.5 text-sm font-semibold text-forest-deep">
                  {reply}
                </span>
              ))}
            </p>
          </div>
        </div>
        <aside className="space-y-4">
          <CreatorStatsCard order={order} />
          <button type="button" disabled={!text.trim()} onClick={send} className={`${btn.clay} w-full py-3`}>
            {to === "buyer" ? "Send message" : "Send nudge"}
          </button>
          <Link href={`/admin/delivery/${order.slug}`} className={`${btn.ghost} w-full py-3`}>
            Cancel
          </Link>
        </aside>
      </div>
    </OpsShell>
  );
}

/** /admin/delivery/[id]/credit */
export function CreditPage({ slug }: { slug: string }) {
  const order = findOrder(slug)!;
  const router = useRouter();
  const delivery = useDelivery();
  const me = useMe();
  const credit = creditOptions(order);
  const money = (value: number) => (credit.currency === "£" ? `£${value}` : naira(value));
  const [pick, setPick] = useState<number | "free">(credit.options[1]);
  const label = pick === "free" ? "Free delivery" : money(pick);
  const draft = (value: number | "free") =>
    `Sorry your ${order.piece.toLowerCase()} is taking longer — ${order.kind === "courier" ? `${order.courier} had a delay in Lagos` : "it's running late"}. We've added ${value === "free" ? "free delivery on your next order" : `${money(value)} to your FITS account`} as a thank-you for waiting.`;
  const [text, setText] = useState(draft(credit.options[1]));
  const [edited, setEdited] = useState(false);
  const priceAbroad = credit.currency === "£" ? ` · £${Math.round(order.price / credit.rate)}` : "";

  function choose(value: number | "free") {
    setPick(value);
    if (!edited) setText(draft(value));
  }
  function add() {
    delivery.change(order.id, (now) => ({ ...now, credit: { label, at: Date.now(), by: me } }));
    opsFlash(`${label} ${pick === "free" ? "added" : "credit added"} to ${order.buyer.first}'s account — message sent`);
    router.push(`/admin/delivery/${order.slug}`);
  }

  return (
    <OpsShell>
      <OrderHeader order={order} badge={<KindBadge order={order} />} line={order.lateLine} />
      <div className="mx-auto mt-5 grid max-w-[73rem] gap-5 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-4">
          <div>
            <h2 className="font-display text-2xl text-forest-deep">Give {order.buyer.first} something for the wait</h2>
            <p className="mt-1 text-forest/70">FITS pays this, not the creator. It&apos;s added to {order.buyer.first}&apos;s account and used at the next checkout.</p>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4" role="radiogroup" aria-label="Credit">
            {[...credit.options, "free" as const].map((value) => (
              <button
                key={String(value)}
                type="button"
                role="radio"
                aria-checked={pick === value}
                onClick={() => choose(value)}
                className={`rounded-xl border py-3 font-semibold ${pick === value ? "border-forest-deep bg-forest-deep text-cream" : "border-forest/15 bg-white text-forest-deep hover:border-forest/40"}`}
              >
                {value === "free" ? credit.free : money(value)}
              </button>
            ))}
          </div>
          <label className="block">
            <span className={`${monoLabel} mb-2 block`}>Message to {order.buyer.first}</span>
            <textarea
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                setEdited(true);
              }}
              rows={3}
              className="w-full rounded-xl border-2 border-forest/80 bg-white px-4 py-3 text-forest-deep outline-none focus:border-forest-deep"
            />
          </label>
        </div>
        <aside className="space-y-4">
          <section className={`${opsCard} p-5`}>
            <h2 className={monoLabel}>Money</h2>
            <dl className="mt-3 space-y-1.5">
              <div className="flex justify-between gap-4">
                <dt>Order</dt>
                <dd className="font-semibold text-forest-deep">
                  {naira(order.price)}
                  {priceAbroad}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Credit</dt>
                <dd className="font-semibold text-clay-deep">{label} from FITS</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Credits this month</dt>
                <dd className="font-semibold text-forest-deep">
                  {money(credit.used)} of {money(credit.budget)} budget
                </dd>
              </div>
            </dl>
          </section>
          <Callout>Above {money(credit.max)} needs an ops lead to approve.</Callout>
          <button type="button" disabled={!text.trim()} onClick={add} className={`${btn.clay} w-full py-3`}>
            {pick === "free" ? "Add free delivery" : `Add ${label} credit`}
          </button>
          <Link href={`/admin/delivery/${order.slug}`} className={`${btn.ghost} w-full py-3`}>
            Cancel
          </Link>
        </aside>
      </div>
    </OpsShell>
  );
}

/** /admin/delivery/outages/gig-lagos */
export function OutagePage() {
  const delivery = useDelivery();
  const me = useMe();
  const [choice, setChoice] = useState<"switch" | "wait">("switch");
  const outage = delivery.outage;
  const paused = delivery.paused;
  const since = Date.now() - 20 * 3_600_000;

  function notify() {
    delivery.setOutage({ choice, at: Date.now(), by: me });
    opsToast(`Notice sent to ${OUTAGE.affected} buyers and ${OUTAGE.creators} creators`);
  }
  function togglePause() {
    delivery.setPaused(paused ? undefined : { at: Date.now(), by: me });
    opsToast(paused ? "GIG is taking new bookings in Lagos again" : "GIG paused for new bookings in Lagos — checkout offers Sendbox instead");
  }

  if (outage) {
    const switched = outage.choice === "switch";
    const steps: TimelineStep[] = [
      ...(paused ? [{ label: "GIG paused for new bookings in Lagos", when: dayTime(paused.at), state: "done" as const }] : []),
      ...(switched ? [{ label: `${OUTAGE.waiting} pickups rebooked with Sendbox`, when: dayTime(outage.at + 60_000), state: "done" as const }] : []),
      { label: "GIG fix expected", when: dayDate(Date.now() + DAY), state: "now" },
      ...(paused ? [{ label: "Un-pause GIG", when: "when they confirm", state: "todo" as const }] : []),
    ];
    return (
      <OpsShell>
        <div className="mx-auto max-w-[73rem]">
          <OutageTitle line={switched ? `Handled · ${OUTAGE.waiting} switched to Sendbox · ${OUTAGE.inHubs} waiting in GIG hubs` : `Handled · waiting for GIG · ${OUTAGE.affected} parcels on hold`} />
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <section className={`${opsCard} p-5`}>
              <h2 className={monoLabel}>Buyers were told · {OUTAGE.affected}</h2>
              <p className="mt-3 rounded-xl bg-[#F6EFE5] px-4 py-3 text-forest-deep">
                “Our courier in Lagos is having problems, so your order may arrive 1–2 days later than shown.{switched ? " We've moved it to Sendbox where we can." : ""} You don&apos;t need to do anything.”
              </p>
              <p className="mt-3 text-sm font-semibold text-forest-deep">✓ {OUTAGE.affected} sent · 31 opened</p>
            </section>
            <section className={`${opsCard} p-5`}>
              <h2 className={monoLabel}>Creators were told · {OUTAGE.creators}</h2>
              <p className="mt-3 rounded-xl bg-[#F6EFE5] px-4 py-3 text-forest-deep">
                {switched
                  ? "“GIG can't collect today. If your parcel is ready, Sendbox will collect it tomorrow instead — your new waybill is in Orders. Your due dates are paused, so this won't count as late.”"
                  : "“GIG can't collect today. Keep your parcel ready — GIG will collect as soon as they're back. Your due dates are paused, so this won't count as late.”"}
              </p>
              <p className="mt-3 text-sm font-semibold text-forest-deep">
                ✓ {OUTAGE.creators} sent{switched ? ` · ${OUTAGE.waiting} new Sendbox waybills issued` : ""}
              </p>
            </section>
          </div>
          <section className={`${opsCard} mt-4 p-5`}>
            <Timeline steps={steps} />
          </section>
          <div className="mt-4">
            <button type="button" onClick={togglePause} className={paused ? btn.ghost : btn.danger}>
              {paused ? "Un-pause GIG now" : "Pause GIG for new bookings"}
            </button>
          </div>
        </div>
      </OpsShell>
    );
  }

  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <OutageTitle line={`${OUTAGE.affected} parcels affected · no collections since ${dayTime(since)}`} />
        <div className="mt-4">
          <Callout>
            <strong className="font-semibold text-clay-deep">GIG&apos;s booking system is down in Lagos.</strong> {OUTAGE.waiting} parcels are waiting for collection and {OUTAGE.inHubs} are in GIG hubs. Creators&apos; due dates are paused automatically so none of this counts against them.
          </Callout>
        </div>
        <div className="mt-4 grid gap-5 lg:grid-cols-[1fr_22rem]">
          <div className={`${opsCard} relative self-start overflow-x-auto`}>
            <table className="w-full min-w-[34rem] text-left text-[15px]">
              <thead className="bg-sand/50">
                <tr>
                  {["Order", "Piece", "Buyer", "Where"].map((head, index) => (
                    <th key={head} scope="col" className={`${monoLabel} py-3 pr-4 ${index === 0 ? "pl-4" : ""}`}>
                      {head}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {OUTAGE.rows.map((row) => (
                  <tr key={row.id} className="border-t border-forest/10 text-forest-deep">
                    <td className="py-3 pl-4 font-mono text-sm font-bold">{row.id}</td>
                    <td className="py-3 pr-4">{row.piece}</td>
                    <td className="py-3 pr-4">{row.buyer}</td>
                    <td className="py-3 pr-4 text-sm text-clay-deep">{row.where}</td>
                  </tr>
                ))}
                <tr className="border-t border-forest/10">
                  <td colSpan={4} className="px-4 py-3 text-sm text-forest/70">
                    + {OUTAGE.affected - OUTAGE.rows.length} more
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <aside className="space-y-4">
            <section className={`${opsCard} p-4`}>
              <h2 className={`${monoLabel} mb-3`}>What to do</h2>
              <RadioCards
                name="outage"
                value={choice}
                onChange={(key) => setChoice(key as "switch" | "wait")}
                options={[
                  { key: "switch", label: "Switch waiting pickups to Sendbox", line: `${OUTAGE.waiting} parcels · same price to buyers` },
                  { key: "wait", label: "Leave with GIG and wait", line: "GIG expects a fix within 24h" },
                ]}
              />
            </section>
            <button type="button" onClick={notify} className={`${btn.clay} w-full py-3`}>
              Notify {OUTAGE.affected} buyers and {OUTAGE.creators} creators
            </button>
            <button type="button" onClick={togglePause} className={`${paused ? btn.ghost : btn.danger} w-full py-3`}>
              {paused ? `GIG paused by ${paused.by} · un-pause` : "Pause GIG for new bookings"}
            </button>
          </aside>
        </div>
      </div>
    </OpsShell>
  );
}

function OutageTitle({ line }: { line: string }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl text-forest-deep">{OUTAGE.title}</h1>
        <p className="mt-1 text-forest/70" role="status">
          {line}
        </p>
      </div>
      <Link href="/admin/delivery" className={btn.ghost}>
        Back to delivery windows
      </Link>
    </div>
  );
}

/** /admin/delivery/creators */
export function ReliabilityPage() {
  const delivery = useDelivery();
  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl text-forest-deep">On-time by creator</h1>
            <p className="mt-1 text-forest/70">Last 90 days · creators with 5+ orders · lowest first</p>
          </div>
          <Link href="/admin/delivery" className={btn.ghost}>
            Back to delivery windows
          </Link>
        </div>
        <div className={`${opsCard} relative mt-5 overflow-x-auto`}>
          <table className="w-full min-w-[46rem] text-left text-[15px]">
            <thead className="bg-sand/50">
              <tr>
                {["Creator", "On time", "Late", "Asked in time", "Status"].map((head, index) => (
                  <th key={head} scope="col" className={`${monoLabel} py-3 pr-4 ${index === 0 ? "pl-4" : ""}`}>
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {RELIABILITY.map((row) => {
                const warned = delivery.warned(row.id);
                const low = row.onTime < WARN_BELOW;
                return (
                  <tr key={row.id} className="border-t border-forest/10 text-forest-deep">
                    <td className="py-3 pl-4">
                      <span className="flex items-center gap-3">
                        <Image src={row.avatar} alt="" width={34} height={34} className="h-[34px] w-[34px] rounded-full object-cover" />
                        <span className="font-semibold">{row.shop}</span>
                      </span>
                    </td>
                    <td className={`py-3 pr-4 font-semibold ${row.onTime < 95 ? "text-clay-deep" : "text-forest-deep"}`}>{row.onTime}%</td>
                    <td className="py-3 pr-4">
                      {row.late} of {row.orders}
                    </td>
                    <td className="py-3 pr-4">{row.late ? `${row.asked} of ${row.late}` : "—"}</td>
                    <td className="py-3 pr-4">
                      <span className="flex flex-wrap items-center gap-3">
                        <Badge tone={low ? "clay" : "green"}>{warned ? "Warned" : low ? "Warning due" : "Good"}</Badge>
                        {low &&
                          (warned ? (
                            <span className="text-sm text-forest/65">
                              by {warned.by} · {dayDate(warned.at)}
                            </span>
                          ) : (
                            <Link href={`/admin/delivery/creators/${row.id}/warn`} className="text-sm font-semibold text-forest-deep underline decoration-forest/30 underline-offset-2">
                              Send warning
                            </Link>
                          ))}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-4">
          <Callout>
            Below {WARN_BELOW}% the creator gets a warning and tips. Below {PAUSE_BELOW}% for two months the verified badge is paused until it recovers. Late orders where the creator asked for a new date in time, or the courier was at fault, don&apos;t count.
          </Callout>
        </div>
      </div>
    </OpsShell>
  );
}

/** /admin/delivery/creators/[creator]/warn */
export function WarnPage({ creator }: { creator: string }) {
  const row = RELIABILITY.find((entry) => entry.id === creator)!;
  const warning = WARNINGS[creator];
  const router = useRouter();
  const delivery = useDelivery();
  const me = useMe();
  const [text, setText] = useState(warning.message);
  const warned = delivery.warned(creator);

  function send() {
    delivery.warn(creator, me);
    opsFlash(`Warning sent to ${row.first} — it's on the shop's record`);
    router.push("/admin/delivery/creators");
  }

  return (
    <OpsShell>
      <div className="mx-auto grid max-w-[73rem] gap-5 lg:grid-cols-[1fr_21rem]">
        <div className="min-w-0">
          <p className="text-sm text-forest/70">
            <Link href="/admin/delivery/creators" className="hover:text-forest-deep">
              On-time by creator
            </Link>{" "}
            / <span className="font-semibold text-forest-deep">{row.shop}</span>
          </p>
          <h1 className="mt-2 font-display text-3xl text-forest-deep">Send {row.first} a reliability warning</h1>
          <p className="mt-1 text-forest/70">{warning.line}</p>
          {warned ? (
            <div className="mt-5">
              <Callout tone="green">
                Warned by {warned.by} on {dayDate(warned.at)}. The next check is at the end of the month.
              </Callout>
            </div>
          ) : (
            <>
              <label className="mt-5 block">
                <span className={`${monoLabel} mb-2 block`}>Message · you can edit it</span>
                <textarea value={text} onChange={(event) => setText(event.target.value)} rows={4} className="w-full rounded-xl border-2 border-forest/80 bg-white px-4 py-3 text-forest-deep outline-none focus:border-forest-deep" />
              </label>
              <div className="mt-4 flex flex-wrap gap-3">
                <button type="button" disabled={!text.trim()} onClick={send} className={btn.clay}>
                  Send warning
                </button>
                <Link href="/admin/delivery/creators" className={btn.ghost}>
                  Cancel
                </Link>
              </div>
            </>
          )}
        </div>
        <aside className="space-y-4">
          <section className={`${opsCard} p-5`}>
            <h2 className={monoLabel}>Suggested fix</h2>
            <p className="mt-2 text-forest-deep">{warning.fix}</p>
          </section>
          <Happens title="If it continues" items={[`Below ${PAUSE_BELOW}% two months running — badge paused`, "Shown lower in search while paused", `Restored automatically at ${WARN_BELOW}%`]} />
        </aside>
      </div>
    </OpsShell>
  );
}

/** /admin/delivery/rules — only leads can save. */
export function RulesPage() {
  const router = useRouter();
  const delivery = useDelivery();
  const isLead = useIsLead();
  const me = useMe();
  const [draft, setDraft] = useState<Rules | null>(null);
  const rules = draft ?? delivery.current;
  const dirty = draft !== null && JSON.stringify(draft) !== JSON.stringify(delivery.current);
  const changed = delivery.rules ? { by: delivery.rules.by, at: delivery.rules.at } : { by: RULES_CHANGED.by, at: Date.now() - RULES_CHANGED.daysAgo * DAY };
  const edit = (update: (now: Rules) => Rules) => setDraft(update(rules));

  function save() {
    delivery.saveRules(rules, me);
    setDraft(null);
    opsFlash("Delivery rules saved — they apply to new orders");
    router.push("/admin/delivery");
  }

  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl text-forest-deep">Delivery rules</h1>
            <p className="mt-1 text-forest/70">
              Changes apply to new orders. Last changed by {changed.by}, {new Date(changed.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}.
            </p>
          </div>
          <div className="flex gap-3">
            <Link href="/admin/delivery" className={btn.ghost}>
              Cancel
            </Link>
            <button type="button" disabled={!isLead || !dirty} onClick={save} className={btn.clay}>
              Save rules
            </button>
          </div>
        </div>
        <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_21rem]">
          <section className={`${opsCard} divide-y divide-forest/10`}>
            {["Making", "Shipping"].map((group) => (
              <div key={group}>
                <h2 className={`${monoLabel} !text-clay-deep px-5 pb-1 pt-4`}>{group}</h2>
                {RULE_ROWS.filter((row) => row.group === group).map((row) => {
                  const on = rules.on[row.key] !== false;
                  return (
                    <div key={row.key} className="flex flex-wrap items-center justify-between gap-3 border-t border-forest/10 px-5 py-3.5 first-of-type:border-t-0">
                      <div className="min-w-0">
                        <p className={`font-semibold ${on ? "text-forest-deep" : "text-forest/50"}`}>{row.label}</p>
                        <p className="text-sm text-forest/65">{row.line}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <label className="relative">
                          <span className="sr-only">{row.label}</span>
                          <select
                            value={rules[row.key]}
                            disabled={!isLead || !on}
                            onChange={(event) => edit((now) => ({ ...now, [row.key]: event.target.value }))}
                            className="w-32 appearance-none rounded-xl border border-forest/15 bg-white py-2.5 pl-3 pr-8 font-semibold text-forest-deep disabled:opacity-60"
                          >
                            {row.options.map((option) => (
                              <option key={option}>{option}</option>
                            ))}
                          </select>
                          <span aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-forest/60">
                            ▾
                          </span>
                        </label>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={on}
                          aria-label={`${row.label} on`}
                          disabled={!isLead}
                          onClick={() => edit((now) => ({ ...now, on: { ...now.on, [row.key]: !on } }))}
                          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-60 ${on ? "bg-forest-deep" : "bg-forest/20"}`}
                        >
                          <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${on ? "left-6" : "left-1"}`} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </section>
          <aside className="space-y-4">
            <section className={`${opsCard} p-5`}>
              <h2 className={monoLabel}>Goodwill credits</h2>
              <dl className="mt-3 space-y-1.5">
                <div className="flex justify-between gap-4">
                  <dt>Most per order</dt>
                  <dd className="font-semibold text-forest-deep">£10 / ₦8,000</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt>Monthly budget</dt>
                  <dd className="font-semibold text-forest-deep">£500</dd>
                </div>
              </dl>
            </section>
            <section className={`${opsCard} p-5`}>
              <h2 className={monoLabel}>Badge</h2>
              <dl className="mt-3 space-y-1.5">
                <div className="flex justify-between gap-4">
                  <dt>Warning below</dt>
                  <dd className="font-semibold text-forest-deep">{WARN_BELOW}%</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt>Pause below (2 months)</dt>
                  <dd className="font-semibold text-forest-deep">{PAUSE_BELOW}%</dd>
                </div>
              </dl>
            </section>
            <Callout>{isLead ? "Only ops leads can change these. Every change is in the audit log." : "Only ops leads can change these. You can read them; every change is in the audit log."}</Callout>
          </aside>
        </div>
      </div>
    </OpsShell>
  );
}
