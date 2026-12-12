"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import OpsShell, { opsFlash, opsToast } from "@/components/ops/OpsShell";
import { useMe } from "@/components/ops/disputes/DisputeCase";
import { KindBadge } from "@/components/ops/delivery/DeliveryList";
import { NUDGE_REPLY_MS, useDelivery, type OrderState } from "@/components/ops/delivery/useDelivery";
import { Badge, btn, Callout, Initial, monoLabel, naira, opsCard } from "@/components/ops/ui";
import { CALL_OUTCOMES, clockTime, CREATOR_STATS, dayDate, dayTime, findOrder, ORDER_STAGES, promisedLabel, STAGE_OF, type DeliveryOrder, type TimelineStep } from "@/data/delivery";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** Delivery windows / [photo] FT-… Piece [status] · creator → buyer · promised. */
export function OrderHeader({ order, badge, line, lineTone = "clay" }: { order: DeliveryOrder; badge: ReactNode; line: string; lineTone?: "clay" | "plain" }) {
  const current = STAGE_OF[order.kind];
  return (
    <div className="-mx-5 -mt-7 border-b border-forest/10 bg-white px-5 pb-4 pt-4 sm:-mx-7 sm:px-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/admin/delivery" className="hidden text-forest/70 hover:text-forest-deep sm:inline">
            Delivery windows /
          </Link>
          <span className="relative block h-11 w-9 shrink-0 overflow-hidden rounded-md bg-sand">
            <Image src={order.image} alt="" fill sizes="36px" className="object-cover" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-mono text-sm font-bold text-forest-deep">{order.id}</span>
              <h1 className="font-display text-2xl text-forest-deep">{order.piece}</h1>
              {badge}
            </div>
            <p className="text-sm text-forest/70">
              {order.creator} → {order.buyer.short} · {order.buyer.city}
            </p>
          </div>
        </div>
        <p className="text-right text-sm">
          <span className="block text-forest/75">Promised: {promisedLabel(order)}</span>
          <span className={`block font-semibold ${lineTone === "clay" ? "text-clay-deep" : "text-forest-deep"}`}>{line}</span>
        </p>
      </div>
      <ol className="mt-4 grid grid-cols-3 gap-x-1.5 gap-y-3 sm:grid-cols-6" aria-label="Where this order is">
        {ORDER_STAGES.map((stage, index) => (
          <li key={stage} aria-current={index === current ? "step" : undefined}>
            <span className={`block h-1 rounded-full ${index < current ? "bg-forest-deep" : index === current ? "bg-clay" : "bg-forest/10"}`} />
            <span className={`mt-2 block text-xs sm:text-sm ${index < current ? "text-forest-deep" : index === current ? "font-semibold text-clay-deep" : "text-forest/50"}`}>{stage}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function Timeline({ steps }: { steps: TimelineStep[] }) {
  return (
    <ul className="space-y-3.5">
      {steps.map((step, index) => (
        <li key={`${step.label}-${index}`} className="flex items-center gap-3">
          <span aria-hidden className={`h-3 w-3 shrink-0 rounded-full ${step.state === "done" ? "bg-forest-deep" : step.state === "now" ? "bg-[#E0A374]" : step.state === "flag" ? "bg-clay" : "border border-forest/30 bg-white"}`} />
          <span className={`flex-1 ${step.state === "flag" ? "text-clay-deep" : step.state === "todo" ? "text-forest/70" : "font-semibold text-forest-deep"}`}>{step.label}</span>
          <span className="text-right text-sm text-forest/60">{step.when}</span>
        </li>
      ))}
    </ul>
  );
}

export function CreatorStatsCard({ order }: { order: DeliveryOrder }) {
  const stats = CREATOR_STATS[order.creatorId] ?? { onTime: 95, late90: 1, replies: "within a day" };
  return (
    <section className={`${opsCard} p-5`}>
      <h2 className={monoLabel}>This creator</h2>
      <dl className="mt-3 space-y-1.5">
        {[
          { label: "On-time rate", value: `${stats.onTime}%` },
          { label: "Late in 90 days", value: String(stats.late90) },
          { label: "Usually replies", value: stats.replies },
        ].map((row) => (
          <div key={row.label} className="flex justify-between gap-4">
            <dt className="text-forest-deep">{row.label}</dt>
            <dd className="font-semibold text-forest-deep">{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Actions({ children }: { children: ReactNode }) {
  return (
    <section className={`${opsCard} p-4`}>
      <h2 className={monoLabel}>What you can do</h2>
      <div className="mt-3 space-y-2.5">{children}</div>
    </section>
  );
}

/** /admin/delivery/[id] — `?demo=unreachable` on late orders. */
export default function DeliveryOrderPage({ slug }: { slug: string }) {
  const order = findOrder(slug)!;
  const delivery = useDelivery();
  const state = delivery.of(order);
  if (!delivery.ready) return <OpsShell>{null}</OpsShell>;
  if (state.cancelled || state.lost) return <ResolvedView order={order} state={state} />;
  if (order.kind === "courier") return state.trace ? <TraceView order={order} trace={state.trace} /> : <StuckView order={order} />;
  if (order.kind === "customs") return <CustomsView order={order} />;
  return <LateView order={order} />;
}

function LateView({ order }: { order: DeliveryOrder }) {
  const router = useRouter();
  const params = useSearchParams();
  const delivery = useDelivery();
  const state = delivery.of(order);
  const unreachable = params.get("demo") === "unreachable";
  const [calling, setCalling] = useState(unreachable);
  const [cancelling, setCancelling] = useState(false);
  const [, setTick] = useState(0);
  const lastNudge = state.nudges?.filter((nudge) => nudge.to === "creator").at(-1);
  const replied = Boolean(lastNudge && Date.now() - lastNudge.at >= NUDGE_REPLY_MS && !unreachable);
  const waiting = Boolean(lastNudge && !replied && !unreachable);
  const newDate = lastNudge ? lastNudge.at + 2 * DAY : 0;
  const risk = order.kind === "risk";

  // The demo's creator answers a few seconds after a nudge.
  useEffect(() => {
    if (!waiting || !lastNudge) return;
    const timer = window.setTimeout(
      () => {
        setTick((value) => value + 1);
        opsToast(`${order.creatorFirst} replied to the nudge`);
      },
      Math.max(0, lastNudge.at + NUDGE_REPLY_MS - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [waiting, lastNudge, order.creatorFirst]);

  const steps: TimelineStep[] = unreachable
    ? [
        { label: "Nudge sent", when: dayTime(Date.now() - 26 * HOUR), state: "done" },
        { label: "SMS delivered", when: dayTime(Date.now() - 26 * HOUR + 60_000), state: "done" },
        { label: "No reply after 24h", when: dayTime(Date.now() - 2 * HOUR), state: "flag" },
      ]
    : [
        ...order.steps,
        ...(state.nudges ?? []).map((nudge): TimelineStep => ({ label: nudge.to === "creator" ? "Nudge from ops" : `Message to ${order.buyer.first}`, when: dayTime(nudge.at), state: "done" })),
        ...(state.calls ?? []).map((call): TimelineStep => ({ label: `Call — ${call.outcome.toLowerCase()}`, when: dayTime(call.at), state: call.outcome === "Answered" ? "done" : "flag" })),
      ];

  const headerLine = replied ? `new date asked · ${dayDate(newDate)}` : unreachable ? `${order.lateDays + 1} days late · no reply 24h` : order.lateLine;

  return (
    <OpsShell>
      <OrderHeader order={order} badge={replied ? <Badge tone="clay">New date asked</Badge> : <KindBadge order={order} />} line={headerLine} />
      <div className="mx-auto mt-5 grid max-w-[73rem] gap-5 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-4">
          <section className={`${opsCard} p-5`}>
            <Timeline steps={steps} />
          </section>
          {replied && order.reply ? (
            <section className={`${opsCard} flex gap-3 p-4`}>
              <Initial name={order.creatorFirst} size={36} tone="bg-sand" />
              <div>
                <p className="font-semibold text-forest-deep">
                  {order.creatorFirst} · today {clockTime(lastNudge!.at + NUDGE_REPLY_MS)}
                </p>
                <p className="mt-1 text-forest-deep">“{order.reply}”</p>
                <p className="mt-2 flex flex-wrap gap-2">
                  <Badge>New date {dayDate(newDate)}</Badge>
                  <Badge tone="clay">{order.buyer.first} deciding · 23h left</Badge>
                </p>
              </div>
            </section>
          ) : waiting ? (
            <Callout tone="green">
              Nudge sent at {clockTime(lastNudge!.at)} by SMS and in the app. {order.creatorFirst}&apos;s reply comes back here.
            </Callout>
          ) : (
            !calling &&
            order.note && (
              <Callout>
                {order.note.strong && <strong className="font-semibold text-forest-deep">{order.note.strong}</strong>} {order.note.rest}
              </Callout>
            )
          )}
          {calling && <CallLog order={order} onDone={() => setCalling(unreachable)} />}
        </div>

        <aside className="space-y-4">
          {unreachable && (
            <Callout>
              <strong className="font-semibold text-clay-deep">48 hours without a word and you can cancel for {order.creatorFirst}.</strong> That&apos;s 22 hours from now. {order.buyer.first} is told each step.
            </Callout>
          )}
          <CreatorStatsCard order={order} />
          {replied && (
            <Callout tone="green">
              {order.buyer.first} can wait for {dayDate(newDate)} or cancel for a full refund. If {order.buyer.first} doesn&apos;t answer in 24 hours, the new date stands.
            </Callout>
          )}
          <Actions>
            {replied ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    opsFlash(`Watching ${order.id} — it comes back if ${order.buyer.first} cancels or the new date passes`);
                    router.push("/admin/delivery");
                  }}
                  className={`${btn.dark} w-full py-3`}
                >
                  Watch — nothing to do
                </button>
                <Link href={`/admin/delivery/${order.slug}/nudge?to=buyer`} className={`${btn.ghost} w-full py-3`}>
                  Message {order.buyer.first}
                </Link>
              </>
            ) : unreachable ? (
              <>
                <button type="button" onClick={() => setCancelling(true)} className={`${btn.danger} w-full py-3`}>
                  Cancel and refund {order.buyer.first} now
                </button>
                <button
                  type="button"
                  onClick={() => {
                    opsFlash(`${order.id} comes back to the queue in 22 hours if there's still no reply`);
                    router.push("/admin/delivery");
                  }}
                  className={`${btn.ghost} w-full py-3`}
                >
                  Wait 22 hours
                </button>
              </>
            ) : (
              <>
                <button type="button" onClick={() => setCalling(true)} disabled={calling} className={`${btn.dark} w-full py-3`}>
                  Call {order.creatorFirst}
                </button>
                <Link href={`/admin/delivery/${order.slug}/nudge`} className={`${btn.ghost} w-full py-3`}>
                  {lastNudge || order.steps.some((step) => step.label === "Nudge from ops") ? "Send another nudge" : "Send a nudge"}
                </Link>
                {!risk && (
                  <Link href={`/admin/delivery/${order.slug}/nudge?to=buyer`} className={`${btn.ghost} w-full py-3`}>
                    Ask {order.buyer.first} about waiting
                  </Link>
                )}
                {!risk && (
                  <button type="button" onClick={() => setCancelling(true)} className={`${btn.danger} w-full py-3`}>
                    Cancel and refund {order.buyer.first}
                  </button>
                )}
              </>
            )}
          </Actions>
          {!unreachable && !replied && !risk && (
            <Link href={`/admin/delivery/${order.slug}?demo=unreachable`} className="block text-center text-sm text-forest/60 underline decoration-forest/30 underline-offset-2 hover:text-forest-deep">
              Demo: see it when the creator can&apos;t be reached
            </Link>
          )}
        </aside>
      </div>
      {cancelling && <CancelDialog order={order} unreachable={unreachable} onBack={() => setCancelling(false)} />}
    </OpsShell>
  );
}

function CallLog({ order, onDone }: { order: DeliveryOrder; onDone: () => void }) {
  const delivery = useDelivery();
  const [outcome, setOutcome] = useState<string | null>(null);
  const [note, setNote] = useState("");
  function save() {
    if (!outcome) return;
    delivery.change(order.id, (now) => ({ ...now, calls: [...(now.calls ?? []), { at: Date.now(), outcome, note: note.trim() }] }));
    opsToast(`Call logged — ${outcome.toLowerCase()}`);
    setOutcome(null);
    setNote("");
    onDone();
  }
  return (
    <section className={`${opsCard} p-4`}>
      <h2 className={monoLabel}>Log a call · {order.phone}</h2>
      <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4" role="radiogroup" aria-label="How the call went">
        {CALL_OUTCOMES.map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={outcome === option}
            onClick={() => setOutcome(option)}
            className={`rounded-lg border py-2.5 font-semibold ${outcome === option ? "border-forest-deep bg-forest-deep text-cream" : "border-forest/15 bg-white text-forest-deep hover:border-forest/40"}`}
          >
            {option}
          </button>
        ))}
      </div>
      <label className="mt-3 block">
        <span className="sr-only">Call notes</span>
        <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={3} placeholder={`Called ${order.phone} at ${clockTime(Date.now())}…`} className="w-full rounded-xl border border-forest/15 bg-white px-4 py-3 text-forest-deep outline-none focus:border-forest-deep" />
      </label>
      <div className="mt-3 flex flex-wrap gap-3">
        <button type="button" disabled={!outcome} onClick={save} className={btn.dark}>
          Save call
        </button>
        <button type="button" onClick={() => opsToast(`We'll remind you to call ${order.creatorFirst} at ${clockTime(Date.now() + 2 * HOUR)}`)} className={btn.ghost}>
          Try again in 2 hours
        </button>
      </div>
    </section>
  );
}

function CancelDialog({ order, unreachable, onBack }: { order: DeliveryOrder; unreachable: boolean; onBack: () => void }) {
  const router = useRouter();
  const delivery = useDelivery();
  const me = useMe();
  const box = useRef<HTMLDivElement>(null);
  const stats = CREATOR_STATS[order.creatorId] ?? { onTime: 95, late90: 1, replies: "" };
  const credit = order.buyer.abroad ? "£3" : naira(1000);
  useEffect(() => {
    box.current?.querySelector<HTMLButtonElement>("button")?.focus();
    const key = (event: KeyboardEvent) => event.key === "Escape" && onBack();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onBack]);
  function confirm() {
    delivery.change(order.id, (now) => ({ ...now, cancelled: { at: Date.now(), by: me } }));
    opsFlash(`${order.id} cancelled — ${order.buyer.first} refunded ${naira(order.price)} and given ${credit} credit`);
    router.push("/admin/delivery");
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#F2EDE7]/80 px-4" role="dialog" aria-modal="true" aria-labelledby="cancel-title">
      <div ref={box} className={`${opsCard} w-full max-w-[37rem] p-6 shadow-xl`}>
        <h2 id="cancel-title" className="font-display text-2xl text-forest-deep">
          Cancel {order.id} for {order.creatorFirst}?
        </h2>
        <p className="mt-1 text-forest/70">
          {unreachable ? "48 hours with no reply. " : ""}
          {order.buyer.first} is refunded in full and {order.creatorFirst} is told why.
        </p>
        <ul className="mt-4 space-y-1.5 text-forest-deep">
          <li>
            · {naira(order.price)} back to {order.buyer.first} · 3–5 days
          </li>
          {order.kind !== "ship" && <li>· Counts as a late cancellation on {order.creatorFirst}&apos;s record</li>}
          {order.kind !== "ship" && (
            <li>
              · {order.creatorFirst}&apos;s on-time rate goes from {stats.onTime}% to {stats.onTime - 2}%
            </li>
          )}
          <li>
            · {order.buyer.first} gets a {credit} credit for the wait
          </li>
        </ul>
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" onClick={confirm} className={btn.danger}>
            Cancel and refund
          </button>
          <button type="button" onClick={onBack} className={btn.ghost}>
            Go back
          </button>
        </div>
      </div>
    </div>
  );
}

function StuckView({ order }: { order: DeliveryOrder }) {
  const router = useRouter();
  const delivery = useDelivery();
  const me = useMe();
  const state = delivery.of(order);
  return (
    <OpsShell>
      <OrderHeader order={order} badge={<KindBadge order={order} />} line={order.lateLine} />
      <div className="mx-auto mt-5 grid max-w-[73rem] gap-5 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-4">
          <section className={`${opsCard} p-5`}>
            <Timeline steps={order.steps} />
          </section>
          {order.note && <Callout>{order.note.rest}</Callout>}
        </div>
        <aside className="space-y-4">
          {order.fault && (
            <section className={`${opsCard} p-5`}>
              <h2 className={monoLabel}>Who&apos;s at fault</h2>
              <p className="mt-1.5 text-lg font-semibold text-forest-deep">{order.fault.who}</p>
              <p className="mt-1 text-forest/80">{order.fault.line}</p>
            </section>
          )}
          <Actions>
            <button
              type="button"
              onClick={() => {
                delivery.change(order.id, (now) => ({ ...now, trace: { at: Date.now(), by: me }, told: now.told ?? Date.now() }));
                opsToast(`Trace opened with ${order.courier} — ${order.buyer.first} has been told`);
              }}
              className={`${btn.dark} w-full py-3`}
            >
              Open a trace with {order.courier}
            </button>
            <button
              type="button"
              disabled={Boolean(state.told)}
              onClick={() => {
                delivery.change(order.id, (now) => ({ ...now, told: Date.now() }));
                opsToast(`${order.buyer.first} told what's happening — nothing to do yet`);
              }}
              className={`${btn.ghost} w-full py-3`}
            >
              {state.told ? `${order.buyer.first} has been told ✓` : `Tell ${order.buyer.first} what's happening`}
            </button>
            <button
              type="button"
              onClick={() => {
                delivery.change(order.id, (now) => ({ ...now, lost: { at: Date.now(), by: me } }));
                opsFlash(`${order.id} sent to disputes as lost in transit — FITS refunds ${order.buyer.first}, ${order.creatorFirst} is still paid`);
                router.push("/admin/delivery");
              }}
              className={`${btn.danger} w-full py-3`}
            >
              Treat as lost — send to disputes
            </button>
          </Actions>
          <CreditLink order={order} />
        </aside>
      </div>
    </OpsShell>
  );
}

function CreditLink({ order }: { order: DeliveryOrder }) {
  const delivery = useDelivery();
  const credit = delivery.of(order).credit;
  return credit ? (
    <p className="text-center text-sm text-forest/70">
      {credit.label} credit given by {credit.by} · {clockTime(credit.at)}
    </p>
  ) : (
    <Link href={`/admin/delivery/${order.slug}/credit`} className="block text-center text-sm font-semibold text-forest-deep underline decoration-forest/30 underline-offset-2">
      Give {order.buyer.first} something for the wait
    </Link>
  );
}

function TraceView({ order, trace }: { order: DeliveryOrder; trace: NonNullable<OrderState["trace"]> }) {
  const router = useRouter();
  const delivery = useDelivery();
  const state = delivery.of(order);
  const due = trace.at + 2 * DAY;
  return (
    <OpsShell>
      <OrderHeader order={order} badge={<Badge tone="clay">Trace open</Badge>} line={`${order.courier} reply due ${dayDate(due)}`} />
      <div className="mx-auto mt-5 grid max-w-[73rem] gap-5 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-4">
          <section className={`${opsCard} p-5`}>
            <h2 className={`${monoLabel} mb-3`}>
              {order.courier} trace · {order.trace?.ref}
            </h2>
            <Timeline
              steps={[
                { label: `Trace opened by ${trace.by}`, when: dayTime(trace.at), state: "done" },
                { label: `${order.courier} acknowledged`, when: dayTime(trace.at + 35 * 60_000), state: "done" },
                ...(state.chased ? [{ label: `Chased ${order.courier}`, when: dayTime(state.chased), state: "done" as const }] : []),
                { label: `${order.courier} reply due`, when: dayTime(due), state: "now" },
                { label: "If not found — treated as lost", when: "", state: "todo" },
              ]}
            />
          </section>
          {order.trace && (
            <section className={`${opsCard} p-4`}>
              <h2 className={monoLabel}>What {order.buyer.first} was told</h2>
              <p className="mt-2 rounded-xl bg-[#F6EFE5] px-4 py-3 text-forest-deep">{order.trace.told}</p>
            </section>
          )}
        </div>
        <aside className="space-y-4">
          <Callout tone="green">
            If {order.courier} finds it, delivery resumes and nothing else happens. If not, it moves to disputes as “lost in transit” — FITS refunds the buyer and {order.creatorFirst} is still paid.
          </Callout>
          <Actions>
            <button
              type="button"
              onClick={() => {
                opsFlash(`Watching ${order.id} — it comes back when ${order.courier} replies`);
                router.push("/admin/delivery");
              }}
              className={`${btn.dark} w-full py-3`}
            >
              Watch — nothing to do
            </button>
            <button
              type="button"
              disabled={Boolean(state.chased)}
              onClick={() => {
                delivery.change(order.id, (now) => ({ ...now, chased: Date.now() }));
                opsToast(`Chased ${order.courier} — escalated to the Lagos hub manager`);
              }}
              className={`${btn.ghost} w-full py-3`}
            >
              {state.chased ? `${order.courier} chased ✓` : `Chase ${order.courier}`}
            </button>
          </Actions>
          <CreditLink order={order} />
        </aside>
      </div>
    </OpsShell>
  );
}

function CustomsView({ order }: { order: DeliveryOrder }) {
  const delivery = useDelivery();
  const state = delivery.of(order);
  return (
    <OpsShell>
      <OrderHeader order={order} badge={<Badge tone="clay">{state.invoiceSent ? "Invoice sent" : "Customs hold"}</Badge>} line={order.lateLine} />
      <div className="mx-auto mt-5 grid max-w-[73rem] gap-5 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-4">
          <section className={`${opsCard} p-5`}>
            <Timeline
              steps={
                state.invoiceSent
                  ? [...order.steps.slice(0, -1), { label: "Invoice sent to DHL customs", when: dayTime(state.invoiceSent), state: "done" }, { ...order.steps[order.steps.length - 1], state: "now" }]
                  : order.steps
              }
            />
          </section>
          {order.invoice && (
            <section className={`${opsCard} p-4`}>
              <h2 className={monoLabel}>Invoice FITS {state.invoiceSent ? "sent" : "will send"}</h2>
              <dl className="mt-2 space-y-1.5">
                {order.invoice.map((row) => (
                  <div key={row.label} className="flex flex-wrap justify-between gap-x-4">
                    <dt className="text-forest-deep">{row.label}</dt>
                    <dd className="text-right font-semibold text-forest-deep">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>
        <aside className="space-y-4">
          {order.customsNote && <Callout tone="green">{order.customsNote}</Callout>}
          <Actions>
            <button
              type="button"
              disabled={Boolean(state.invoiceSent)}
              onClick={() => {
                delivery.change(order.id, (now) => ({ ...now, invoiceSent: Date.now() }));
                opsToast("Invoice sent to DHL customs — release usually takes 1–2 days");
              }}
              className={`${btn.dark} w-full py-3`}
            >
              {state.invoiceSent ? "Invoice sent ✓" : "Send invoice to DHL customs"}
            </button>
            <button
              type="button"
              disabled={Boolean(state.told)}
              onClick={() => {
                delivery.change(order.id, (now) => ({ ...now, told: Date.now() }));
                opsToast(`${order.buyer.first} told: it's a paperwork check, nothing to pay`);
              }}
              className={`${btn.ghost} w-full py-3`}
            >
              {state.told ? `${order.buyer.first} has been told ✓` : `Tell ${order.buyer.first}`}
            </button>
          </Actions>
        </aside>
      </div>
    </OpsShell>
  );
}

function ResolvedView({ order, state }: { order: DeliveryOrder; state: OrderState }) {
  const lost = Boolean(state.lost);
  const when = (state.lost ?? state.cancelled)!;
  return (
    <OpsShell>
      <OrderHeader order={order} badge={<Badge>{lost ? "Sent to disputes" : "Cancelled"}</Badge>} line="resolved" lineTone="plain" />
      <div className="mx-auto mt-5 max-w-[46rem] space-y-4">
        <section className={`${opsCard} flex items-start gap-4 p-5`}>
          <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-sage text-2xl text-forest-deep">
            ✓
          </span>
          <div>
            <h2 className="font-display text-xl text-forest-deep">{lost ? "Sent to disputes as lost in transit" : "Cancelled and refunded"}</h2>
            <p className="text-sm text-forest/70">
              by {when.by} · {dayTime(when.at)}
            </p>
            <p className="mt-2 text-forest-deep">
              {lost
                ? `FITS refunds ${order.buyer.first} ${naira(order.price)} and recovers the cost from ${order.courier}. ${order.creatorFirst} is still paid.`
                : `${naira(order.price)} goes back to ${order.buyer.first} in 3–5 days. ${order.creatorFirst} has been told why.`}
            </p>
          </div>
        </section>
        <Link href="/admin/delivery" className={btn.ghost}>
          Back to delivery windows
        </Link>
      </div>
    </OpsShell>
  );
}
