"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import OpsShell, { opsToast } from "@/components/ops/OpsShell";
import { useOps } from "@/components/ops/useOps";
import { RULE_WORD, StatusBadge } from "@/components/ops/disputes/DisputeList";
import { REPLY_DEMO_MS, useDisputes } from "@/components/ops/disputes/useDisputes";
import { Avatar, btn, Callout, Initial, monoLabel, naira, opsCard } from "@/components/ops/ui";
import { shortName } from "@/data/ops";
import {
  afterFee,
  APPEAL_DAYS,
  clockTime,
  dayDate,
  findDispute,
  hoursLabel,
  longDate,
  MEDIATOR_SLA_H,
  STAGES,
  whenLabel,
  type Dispute,
  type Message,
  type Photo,
  type RuleKind,
  type Ruling,
  type Step,
} from "@/data/disputes";

const HOUR = 3_600_000;

/** Who may rule on a case. */
export function useCanRule() {
  const ops = useOps();
  return Boolean(ops.account?.roles.some((role) => role === "Disputes" || role === "Ops lead" || role === "Admin"));
}

export function useMe() {
  const ops = useOps();
  return ops.account ? shortName(ops.account) : "";
}

/** Disputes / D-1182 Title [status] · held · clock, and the six stages. */
export function CaseHeader({ item, badge, clock, late, stage, strong = false }: { item: Dispute; badge: ReactNode; clock: string; late?: boolean; stage: number; strong?: boolean }) {
  return (
    <div className="-mx-5 -mt-7 border-b border-forest/10 bg-white px-5 pb-4 pt-4 sm:-mx-7 sm:px-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <Link href="/admin/disputes" className="text-forest/70 hover:text-forest-deep">
            Disputes /
          </Link>
          <span className="font-mono text-sm font-bold text-forest-deep">{item.id}</span>
          <h1 className="font-display text-2xl text-forest-deep">{item.claim}</h1>
          {badge}
        </div>
        <p className="flex flex-wrap items-center gap-4 text-sm text-forest/70">
          <span>
            Held <strong className="text-base font-semibold text-forest-deep">{naira(item.held)}</strong>
          </span>
          {clock && <span className={late ? "text-clay-deep" : ""}>{clock}</span>}
        </p>
      </div>
      <StageBar current={stage} strong={strong} />
    </div>
  );
}

function StageBar({ current, strong }: { current: number; strong: boolean }) {
  return (
    <ol className="mt-4 grid grid-cols-3 gap-x-1.5 gap-y-3 sm:grid-cols-6" aria-label="Where this case is">
      {STAGES.map((stage, index) => {
        const done = index < current;
        const now = index === current;
        return (
          <li key={stage} aria-current={now ? "step" : undefined}>
            <span className={`block h-1 rounded-full ${done ? "bg-forest-deep" : now ? (strong ? "bg-clay" : "bg-[#E0A374]") : "bg-forest/10"}`} />
            <span className={`mt-2 block text-xs sm:text-sm ${done ? "text-forest-deep" : now ? "font-semibold text-clay-deep" : "text-forest/50"}`}>{stage}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function EscrowCard({ rows, note, title = "Escrow" }: { rows: { label: string; value: string; tone?: "flag" | "strong" }[]; note?: string; title?: string }) {
  return (
    <section className={`${opsCard} p-5`}>
      <h2 className={monoLabel}>{title}</h2>
      <dl className="mt-3 space-y-2">
        {rows.map((row) => (
          <div key={row.label} className="flex items-start justify-between gap-4">
            <dt className="text-forest-deep">{row.label}</dt>
            <dd className={`whitespace-pre-line text-right font-semibold ${row.tone === "flag" ? "text-clay-deep" : "text-forest-deep"}`}>{row.value}</dd>
          </div>
        ))}
      </dl>
      {note && <p className="mt-3 text-sm text-forest/65">{note}</p>}
    </section>
  );
}

function PeopleCard({ item }: { item: Dispute }) {
  return (
    <section className={`${opsCard} space-y-4 p-4`}>
      <div className="flex items-center gap-3">
        <Initial name={item.buyer.first} size={34} tone={item.buyer.tone} />
        <div className="min-w-0">
          <p className={`${monoLabel} !text-[10px]`}>Buyer</p>
          {item.buyer.href ? (
            <Link href={item.buyer.href} className="font-semibold text-forest-deep underline decoration-forest/30 underline-offset-2 hover:text-clay">
              {item.buyer.name}
            </Link>
          ) : (
            <p className="font-semibold text-forest-deep">{item.buyer.name}</p>
          )}
          <p className="text-xs text-forest/65">{item.buyer.line}</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        {item.creator.avatar ? <Avatar src={item.creator.avatar} size={34} /> : <Initial name={item.creator.name} size={34} />}
        <div className="min-w-0">
          <p className={`${monoLabel} !text-[10px]`}>Creator</p>
          <p className="font-semibold text-forest-deep">{item.creator.name}</p>
          <p className="text-xs text-forest/65">{item.creator.line}</p>
        </div>
      </div>
    </section>
  );
}

export function PhotoGrid({ photos, columns = 3 }: { photos: Photo[]; columns?: 2 | 3 }) {
  return (
    <div className={`grid gap-3.5 ${columns === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
      {photos.map((photo, index) => (
        <figure key={`${photo.label}-${index}`}>
          {photo.label && <figcaption className={`${monoLabel} mb-2 !text-[10px]`}>{photo.label}</figcaption>}
          <span className="relative block aspect-[257/180] overflow-hidden rounded-xl bg-sand">
            <Image src={photo.image} alt={photo.caption} fill sizes="(min-width: 1024px) 260px, 100vw" className="object-cover" />
          </span>
          <p className="mt-2 text-sm text-forest/75">{photo.caption}</p>
        </figure>
      ))}
    </div>
  );
}

export function Steps({ steps }: { steps: Step[] }) {
  return (
    <ul className="space-y-3.5">
      {steps.map((step) => (
        <li key={step.label} className="flex items-center gap-3">
          <span
            aria-hidden
            className={`h-3 w-3 shrink-0 rounded-full ${step.state === "done" ? "bg-forest-deep" : step.state === "now" ? "bg-[#E0A374]" : step.state === "flag" ? "bg-clay" : "border border-forest/30 bg-white"}`}
          />
          <span className={`flex-1 ${step.state === "flag" ? "text-clay-deep" : step.state === "todo" ? "text-forest/70" : "font-semibold text-forest-deep"}`}>{step.label}</span>
          <span className={`text-right text-sm ${step.state === "flag" ? "text-clay-deep" : "text-forest/60"}`}>
            {typeof step.at === "number"
              ? step.state === "now"
                ? `due ${dayDate(step.at)}`
                : step.label.startsWith("Paid") || step.label.includes("·")
                  ? `${dayDate(step.at)} ${clockTime(step.at)}`
                  : dayDate(step.at)
              : step.at === "demo"
                ? ""
                : step.at}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Quote({ by, children }: { by: string; children: ReactNode }) {
  return (
    <section className={`${opsCard} p-4`}>
      <h2 className={`${monoLabel} !text-[10px]`}>The claim · {by}</h2>
      <div className="mt-2 text-forest-deep">{children}</div>
    </section>
  );
}

/** /admin/disputes/[id] — `?tab=evidence|messages|timeline|history`, `?demo=received|expired`. */
export default function DisputeCase({ slug }: { slug: string }) {
  const item = findDispute(slug)!;
  const params = useSearchParams();
  const demo = params.get("demo");
  const cases = useDisputes();
  const ruling = cases.ruling(item.id);
  const status = cases.status(item);

  if (!cases.ready) return <OpsShell>{null}</OpsShell>;
  if (ruling) return ruling.kind === "remake" && item.fix ? <FixView item={item} /> : <RuledView item={item} ruling={ruling} />;
  if (status === "creator" && demo !== "expired") return <WaitingCreator item={item} />;
  if (status === "buyer") return <WaitingBuyer item={item} />;
  if (status === "fix") return <FixView item={item} />;
  if (item.escalation && !cases.opened(item.id)) return <AutoEscalated item={item} />;
  return <Mediation item={item} expired={status === "creator"} />;
}

function WaitingCreator({ item }: { item: Dispute }) {
  const left = hoursLabel((item.replyBy ?? 0) - Date.now()).replace(/ \d+m$/, "");
  return (
    <OpsShell>
      <CaseHeader item={item} badge={<StatusBadge status="creator" />} clock={`${left} left to reply`} stage={2} />
      <div className="mx-auto mt-5 grid max-w-[73rem] gap-5 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-4">
          <section className={`${opsCard} p-4`}>
            <h2 className={`${monoLabel} !text-[10px]`}>
              The claim · {item.buyer.short}, {item.buyer.city}
            </h2>
            <p className="mt-2 text-forest-deep">{item.quote}</p>
            {item.claimPhotos && (
              <div className="mt-3 flex flex-wrap gap-2.5">
                {item.claimPhotos.map((photo) => (
                  <span key={photo.image} className="relative block h-[7.5rem] w-40 overflow-hidden rounded-lg bg-sand">
                    <Image src={photo.image} alt={photo.caption} fill sizes="160px" className="object-cover" />
                  </span>
                ))}
              </div>
            )}
          </section>
          {item.askedFor && (
            <section className={`${opsCard} p-4`}>
              <h2 className={`${monoLabel} !text-[10px]`}>What {item.buyer.first} asked for</h2>
              <p className="mt-1.5 text-lg font-semibold text-forest-deep">{item.askedFor}</p>
            </section>
          )}
        </div>
        <aside className="space-y-4">
          <section className={`${opsCard} p-5 text-center`}>
            <p className="font-display text-5xl text-forest-deep">{left}</p>
            <p className="mt-1 text-forest/75">left for {item.creator.first} to reply</p>
          </section>
          <EscrowCard
            rows={[
              { label: "Order total", value: naira(item.held) },
              { label: "Frozen since", value: longDate(item.openedAt) },
            ]}
            note="Paid out to nobody until the case closes."
          />
          <Callout tone="green">Nothing for ops to do yet. If {item.creator.first} doesn&apos;t reply in time, it comes to the mediator queue automatically.</Callout>
          <Link href={`/admin/disputes/${item.slug}?demo=expired`} className="block text-center text-sm text-forest/60 underline decoration-forest/30 underline-offset-2 hover:text-forest-deep">
            Demo: see it after the 48 hours run out
          </Link>
        </aside>
      </div>
    </OpsShell>
  );
}

function WaitingBuyer({ item }: { item: Dispute }) {
  const offer = item.offer!;
  const left = hoursLabel((item.replyBy ?? 0) - Date.now()).replace(/ \d+m$/, "");
  return (
    <OpsShell>
      <CaseHeader item={item} badge={<StatusBadge status="buyer" />} clock={`offer: partial ${naira(offer.toBuyer)}`} stage={3} />
      <div className="mx-auto mt-5 grid max-w-[73rem] gap-5 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-4">
          <section className={`${opsCard} p-4`}>
            <h2 className={`${monoLabel} !text-[10px]`}>
              The claim · {item.buyer.short}, {item.buyer.city}
            </h2>
            <p className="mt-2 text-forest-deep">{item.quote}</p>
          </section>
          <section className={`${opsCard} p-4`}>
            <h2 className={`${monoLabel} !text-[10px]`}>
              {item.creator.first}&apos;s offer · {whenLabel(offer.at)}
            </h2>
            <p className="mt-2 flex flex-wrap items-center gap-3">
              <span className="font-display text-3xl text-forest-deep">{offer.title}</span>
              <StatusTag>{offer.tag}</StatusTag>
            </p>
            <p className="mt-3 text-forest-deep">{offer.quote}</p>
          </section>
        </div>
        <aside className="space-y-4">
          <section className={`${opsCard} p-5 text-center`}>
            <p className="font-display text-5xl text-forest-deep">{left}</p>
            <p className="mt-1 text-forest/75">left for {item.buyer.first} to decide</p>
          </section>
          <EscrowCard
            rows={[
              { label: "Order total", value: naira(item.held) },
              {
                label: `If ${item.buyer.first} accepts`,
                value: `${naira(offer.toBuyer)} to ${item.buyer.first}\n${naira(item.held - offer.toBuyer)} to ${item.creator.first}`,
              },
            ]}
          />
          <Callout tone="green">If {item.buyer.first} turns it down, it comes to a mediator with both sides&apos; words attached.</Callout>
        </aside>
      </div>
    </OpsShell>
  );
}

function StatusTag({ children }: { children: ReactNode }) {
  return <span className="rounded-md bg-sage px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-forest-deep">{children}</span>;
}

function FixView({ item }: { item: Dispute }) {
  const fix = item.fix;
  return (
    <OpsShell>
      <CaseHeader item={item} badge={<StatusBadge status="fix" />} clock={`${fix!.dueWord} ${dayDate(fix!.due)}`} stage={4} />
      <div className="mx-auto mt-5 grid max-w-[73rem] gap-5 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-4">
          <section className={`${opsCard} p-4`}>
            <h2 className={`${monoLabel} !text-[10px]`}>Agreed · {dayDate(fix!.agreedAt)}</h2>
            <p className="mt-1.5 text-lg font-semibold text-forest-deep">{fix!.title}</p>
            <p className="mt-1 text-forest/80">{fix!.line}</p>
          </section>
          <section className={`${opsCard} p-5`}>
            <Steps steps={fix!.steps} />
          </section>
        </div>
        <aside className="space-y-4">
          <EscrowCard rows={fix!.escrow} note={fix!.escrowNote} />
          <Callout>{fix!.note}</Callout>
        </aside>
      </div>
    </OpsShell>
  );
}

function AutoEscalated({ item }: { item: Dispute }) {
  const cases = useDisputes();
  return (
    <OpsShell>
      <CaseHeader item={item} badge={<StatusBadge status="mediator" />} clock="no reply in 48h" late stage={4} strong />
      <div className="mx-auto mt-5 grid max-w-[73rem] gap-5 lg:grid-cols-[1fr_22rem]">
        <section className={`${opsCard} self-start p-4`}>
          <h2 className={`${monoLabel} !text-[10px]`}>
            The claim · {item.buyer.short}, {item.buyer.city}
          </h2>
          <p className="mt-2 text-forest-deep">{item.quote}</p>
          <dl className="mt-3 space-y-2">
            {item.escalation!.map((row) => (
              <div key={row.label} className={`flex flex-wrap justify-between gap-x-4 gap-y-1 rounded-lg px-3 py-2.5 text-sm ${row.flag ? "bg-clay-wash/50 text-clay-deep" : "bg-[#F6EFE5] text-forest-deep"}`}>
                <dt>{row.label}</dt>
                <dd>{row.value}</dd>
              </div>
            ))}
          </dl>
        </section>
        <aside className="space-y-4">
          <EscrowCard
            rows={[
              { label: "Order total", value: naira(item.held) },
              { label: "Frozen since", value: dayDate(item.openedAt) },
            ]}
          />
          <Callout>{item.escalationNote}</Callout>
          <button type="button" onClick={() => cases.openCase(item.id)} className={`${btn.clay} w-full py-3`}>
            Open mediation
          </button>
        </aside>
      </div>
    </OpsShell>
  );
}

type Tab = "evidence" | "messages" | "timeline" | "history";
const TABS: { id: Tab; label: string }[] = [
  { id: "evidence", label: "Evidence" },
  { id: "messages", label: "Messages" },
  { id: "timeline", label: "Order timeline" },
  { id: "history", label: "Both sides' history" },
];

export function CaseTabs({ slug, active, link = true }: { slug: string; active: Tab; link?: boolean }) {
  return (
    <nav aria-label="Case" className="flex gap-6 overflow-x-auto border-b border-forest/10">
      {TABS.map((tab) =>
        link ? (
          <Link
            key={tab.id}
            href={`/admin/disputes/${slug}?tab=${tab.id}`}
            replace
            aria-current={active === tab.id ? "page" : undefined}
            className={`-mb-px whitespace-nowrap border-b-2 pb-2.5 font-semibold ${active === tab.id ? "border-clay text-forest-deep" : "border-transparent text-forest/55 hover:text-forest-deep"}`}
          >
            {tab.label}
          </Link>
        ) : (
          <span key={tab.id} className={`-mb-px whitespace-nowrap border-b-2 pb-2.5 font-semibold ${active === tab.id ? "border-clay text-forest-deep" : "border-transparent text-forest/55"}`}>
            {tab.label}
          </span>
        ),
      )}
    </nav>
  );
}

/** The mediator's view of an escalated case. */
function Mediation({ item, expired }: { item: Dispute; expired: boolean }) {
  const params = useSearchParams();
  const cases = useDisputes();
  const asked = cases.asked(item.id);
  const demoReceived = params.get("demo") === "received";
  const [tick, setTick] = useState(0);
  const waiting = Boolean(asked && Date.now() - asked.at < REPLY_DEMO_MS && !demoReceived);
  const received = Boolean(item.received && (demoReceived || (asked && !waiting)));
  const fallback: Tab = item.courier ? "timeline" : "evidence";
  const wanted = params.get("tab") as Tab | null;
  const tab: Tab = wanted && TABS.some((entry) => entry.id === wanted) ? wanted : fallback;

  // The demo's replies land a few seconds after asking.
  useEffect(() => {
    if (!waiting || !asked) return;
    const timer = window.setTimeout(
      () => {
        setTick((value) => value + 1);
        opsToast(`${item.buyer.first} and ${item.creator.name} replied — your SLA has resumed`);
      },
      Math.max(0, asked.at + REPLY_DEMO_MS - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [waiting, asked, item.buyer.first, item.creator.name]);
  void tick;

  const escalated = expired ? Date.now() : (item.escalatedAt ?? Date.now());
  const pause = asked ? Math.min(Date.now(), asked.at + REPLY_DEMO_MS) - asked.at : 0;
  const leftMs = escalated + MEDIATOR_SLA_H * HOUR + (received ? pause : 0) - Date.now();
  const left = hoursLabel(leftMs).replace(/ \d+m$/, "");
  const clock = expired
    ? `${item.creator.first} didn't reply in time`
    : waiting
      ? `SLA paused · replies due ${clockTime((asked?.at ?? 0) + 24 * HOUR)}`
      : received
        ? `SLA resumed · ${left} left`
        : item.escalation
          ? "no reply in 48h"
          : `${left} left on mediator SLA`;

  return (
    <OpsShell>
      <CaseHeader item={item} badge={<StatusBadge status="mediator" />} clock={clock} late={!received && !waiting} stage={4} strong={!received} />
      <div className="mx-auto mt-5 grid max-w-[73rem] gap-5 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-4">
          <CaseTabs slug={item.slug} active={tab} />
          {tab === "evidence" && <EvidenceTab item={item} received={received} />}
          {tab === "messages" && <MessagesTab item={item} />}
          {tab === "timeline" && (
            <section className={`${opsCard} p-5`}>
              <Steps steps={(item.timeline ?? []).filter((step) => step.at !== "demo" || expired)} />
            </section>
          )}
          {tab === "history" && <HistoryTab item={item} />}

          {waiting ? (
            <Callout tone="green">Asked both sides at {clockTime(asked!.at)}. Each has 24 hours to reply; your SLA is paused meanwhile.</Callout>
          ) : (
            item.ask &&
            !received && (
              <div className="flex flex-wrap items-center gap-3 text-sm text-forest/70">
                <span>Need more before you rule?</span>
                <Link href={`/admin/disputes/${item.slug}/ask`} className={btn.ghost}>
                  Ask for evidence
                </Link>
              </div>
            )
          )}
        </div>

        <aside className="space-y-4">
          <PeopleCard item={item} />
          {received && item.received ? (
            <Callout tone="green">
              <strong className="font-semibold text-forest-deep">{item.received.strong}</strong> {item.received.rest}
            </Callout>
          ) : tab === "evidence" ? (
            <>
              <EscrowCard
                rows={[
                  { label: "Order total", value: naira(item.held) },
                  {
                    label: "Creator would keep",
                    value: naira(afterFee(item.held, item.rate)),
                  },
                  { label: "Frozen since", value: dayDate(item.openedAt) },
                ]}
              />
              {item.evidenceNote && <Callout>{item.evidenceNote}</Callout>}
            </>
          ) : tab === "messages" && item.messagesNote ? (
            <Callout tone="green">{item.messagesNote}</Callout>
          ) : tab === "timeline" && item.timelineNote ? (
            <>
              <Callout>
                <strong className="font-semibold text-clay-deep">{item.timelineNote.strong}</strong> {item.timelineNote.rest}
              </Callout>
              {item.courier && (
                <Link href={`/admin/disputes/${item.slug}/rule/courier`} className={`${btn.dark} w-full py-3`}>
                  Open a claim with {item.courier.name}
                </Link>
              )}
            </>
          ) : null}
          {item.pattern && (
            <Callout>
              <strong className="font-semibold text-clay-deep">{item.pattern.strong}</strong> {item.pattern.rest}{" "}
              <Link href={item.pattern.href} className="font-semibold text-forest-deep underline underline-offset-2">
                See {item.buyer.first}&apos;s history
              </Link>
            </Callout>
          )}
          <RulePanel item={item} suggest={received ? item.received?.suggest : undefined} />
        </aside>
      </div>
    </OpsShell>
  );
}

function EvidenceTab({ item, received }: { item: Dispute; received: boolean }) {
  const photos = received && item.received ? item.received.photos : (item.evidence ?? item.claimPhotos ?? []);
  return (
    <>
      {item.ordered ? (
        <section className={`${opsCard} p-4`}>
          <h2 className={`${monoLabel} !text-[10px]`}>What was ordered · {item.order}</h2>
          <dl className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {item.ordered.map((spec) => (
              <div key={spec.label} className="rounded-lg bg-[#F6EFE5] px-3 py-2.5">
                <dt className={`${monoLabel} !text-[10px]`}>{spec.label}</dt>
                <dd className="mt-0.5 text-lg font-semibold text-forest-deep">{spec.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : (
        <Quote by={`${item.buyer.short}, ${item.buyer.city}`}>{item.quote}</Quote>
      )}
      {photos.length > 0 && <PhotoGrid photos={photos} columns={photos.length >= 3 ? 3 : 2} />}
    </>
  );
}

function MessagesTab({ item }: { item: Dispute }) {
  const who = (message: Message) => (message.from === "buyer" ? item.buyer.first : message.from === "creator" ? item.creator.name : "FITS");
  return (
    <ol className="space-y-3">
      {(item.messages ?? []).map((message) => (
        <li key={`${message.at}-${message.from}`} className={`flex ${message.from === "buyer" ? "justify-start" : message.from === "creator" ? "justify-end" : "justify-center sm:justify-end sm:pr-[12%]"}`}>
          <div
            className={`max-w-[85%] rounded-xl px-3.5 py-2.5 ${
              message.from === "buyer" ? "border border-forest/10 bg-white text-forest-deep" : message.from === "creator" ? "bg-forest-deep text-cream" : "bg-clay-wash/70 text-forest-deep"
            }`}
          >
            <p className={`font-mono text-[10px] font-bold uppercase tracking-[0.12em] ${message.from === "buyer" ? "text-forest/55" : "text-clay-soft"} ${message.from === "fits" ? "!text-clay-deep" : ""}`}>
              {who(message)} · {dayDate(message.at)} {clockTime(message.at)}
            </p>
            <p className="mt-1">{message.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function HistoryTab({ item }: { item: Dispute }) {
  const block = (title: string, rows: { id: string; item: string; claim: string; outcome: string }[], empty: string, href?: string) => (
    <section className={`${opsCard} p-4`}>
      <h2 className={`${monoLabel} !text-[10px]`}>{title}</h2>
      {rows.length ? (
        <ul className="mt-2 divide-y divide-forest/10">
          {rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5">
              <span className="font-mono text-sm font-bold text-forest-deep">{row.id}</span>
              <span className="flex-1 text-forest-deep">
                {row.item} · <span className="text-forest/65">{row.claim}</span>
              </span>
              <span className={`text-sm ${row.outcome.startsWith("Rejected") ? "text-clay-deep" : "text-forest/70"}`}>{row.outcome}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-forest/70">{empty}</p>
      )}
      {href && (
        <Link href={href} className="mt-2 inline-block text-sm font-semibold text-forest-deep underline decoration-forest/30 underline-offset-2">
          Open the full history
        </Link>
      )}
    </section>
  );
  return (
    <div className="space-y-4">
      {block(`${item.buyer.name} · buyer`, item.history?.buyer ?? [], "No past cases.", item.buyer.href)}
      {block(`${item.creator.name} · creator`, item.history?.creator ?? [], "No past cases.")}
    </div>
  );
}

const RULES: { kind: RuleKind; label: string }[] = [
  { kind: "full", label: "Full refund" },
  { kind: "partial", label: "Partial refund" },
  { kind: "remake", label: "Remake or repair" },
  { kind: "reject", label: "Reject the claim — release to creator" },
];

function RulePanel({ item, suggest }: { item: Dispute; suggest?: RuleKind }) {
  const canRule = useCanRule();
  return (
    <section className={`${opsCard} p-4`}>
      <h2 className={monoLabel}>Rule</h2>
      <div className="mt-3 space-y-2.5">
        {RULES.map((rule) =>
          canRule ? (
            <Link key={rule.kind} href={`/admin/disputes/${item.slug}/rule/${rule.kind}`} className={`${suggest === rule.kind ? btn.dark : btn.ghost} w-full py-3`}>
              {rule.label}
            </Link>
          ) : (
            <button key={rule.kind} type="button" disabled className={`${btn.ghost} w-full py-3`}>
              {rule.label}
            </button>
          ),
        )}
      </div>
      {!canRule && <p className="mt-3 text-sm text-forest/65">Only mediators and leads can rule. You can read the case.</p>}
    </section>
  );
}

/** After a ruling: what moved, where, and the appeal window. */
function RuledView({ item, ruling }: { item: Dispute; ruling: Ruling }) {
  const router = useRouter();
  const cases = useDisputes();
  const next = cases.next(item.id);
  const remake = ruling.kind === "remake";
  const escalated = item.escalatedAt ?? ruling.at;
  const inside = escalated + MEDIATOR_SLA_H * HOUR - ruling.at;
  const net = afterFee(ruling.toCreator, item.rate);
  const appealUntil = ruling.at + APPEAL_DAYS * 24 * HOUR;

  const rows: { label: string; note: string; now?: boolean }[] = [];
  if (ruling.kind === "courier") {
    rows.push({
      label: `${naira(ruling.toBuyer)} refunded to ${item.buyer.first} by FITS`,
      note: "Stripe · 3–5 days",
    });
    rows.push({
      label: `${naira(net)} released to ${item.creator.name}`,
      note: "Moniepoint · within 24h",
    });
    rows.push({
      label: `${item.courier?.name} claim ${item.courier?.claim} filed for ${naira(item.held)}`,
      note: "pending",
      now: true,
    });
  } else if (remake) {
    rows.push({
      label: `${item.creator.name} ${ruling.remake?.type === "repair" ? "repairs" : "remakes"} the ${item.item.toLowerCase()}`,
      note: `due ${dayDate(ruling.at + (ruling.remake?.days ?? 10) * 24 * HOUR)}`,
      now: true,
    });
    rows.push({
      label: `Escrow stays frozen until ${item.buyer.first} confirms`,
      note: naira(item.held),
    });
  } else {
    if (ruling.toBuyer)
      rows.push({
        label: `${naira(ruling.toBuyer)} refunded to ${item.buyer.first}`,
        note: ruling.kind === "full" && ruling.postage !== "none" ? "on the return scan · 3–5 days" : "Stripe · 3–5 days",
      });
    if (ruling.toCreator)
      rows.push({
        label: `${naira(net)} released to ${item.creator.name}`,
        note: "Moniepoint · within 24h",
      });
    if (ruling.kind === "full" && ruling.postage && ruling.postage !== "none")
      rows.push({
        label: `Return postage ${naira(3800)} paid by ${ruling.postage === "creator" ? item.creator.first : "FITS"}`,
        note: "label sent to " + item.buyer.first,
      });
  }
  rows.push({
    label: "Both sides told, with the reason",
    note: "Push and email",
  });
  rows.push({
    label: "Appeal window open",
    note: `until ${dayDate(appealUntil)}`,
    now: true,
  });

  const appeal = item.slug === "d-1182" ? cases.appeal : undefined;

  return (
    <OpsShell>
      <CaseHeader item={item} badge={<StatusBadge status={remake ? "fix" : "ruled"} />} clock={remake ? "remake ruled" : "closed"} stage={remake ? 4 : 6} />
      <div className="mx-auto mt-5 grid max-w-[73rem] gap-5 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-4">
          <section className={`${opsCard} p-5`}>
            <div className="flex items-start gap-4">
              <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-sage text-2xl text-forest-deep">
                ✓
              </span>
              <div>
                <h2 className="font-display text-xl text-forest-deep">
                  {RULE_WORD[ruling.kind]} · ruled by {ruling.by}
                </h2>
                <p className="text-sm text-forest/70">
                  {longDate(ruling.at)} · {inside >= 0 ? `${hoursLabel(inside)} inside the SLA` : `${hoursLabel(-inside)} over the SLA`}
                </p>
              </div>
            </div>
            <ul className="mt-4 space-y-3">
              {rows.map((row) => (
                <li key={row.label} className="flex items-center gap-3">
                  <span aria-hidden className={`h-3 w-3 shrink-0 rounded-full ${row.now ? "bg-[#E0A374]" : "bg-forest-deep"}`} />
                  <span className="flex-1 font-semibold text-forest-deep">{row.label}</span>
                  <span className="text-right text-sm text-forest/60">{row.note}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className={`${opsCard} p-4`}>
            <h2 className={`${monoLabel} !text-[10px]`}>Reason · both sides saw this</h2>
            <p className="mt-2 text-forest-deep">{ruling.reason}</p>
          </section>
          {item.slug === "d-1182" && (
            <Callout tone={appeal ? "green" : "clay"}>
              {appeal ? (
                <>
                  Appeal decided by {appeal.by}:{" "}
                  <strong className="font-semibold text-forest-deep">{appeal.kind === "uphold" ? "the partial refund stands" : appeal.kind === "full" ? "changed to a full refund" : "changed to a remake"}</strong>.
                  Appeals are final.
                </>
              ) : (
                <>
                  {item.buyer.first} has appealed.{" "}
                  <Link href={`/admin/disputes/${item.slug}/appeal`} className="font-semibold text-forest-deep underline underline-offset-2">
                    Open the appeal
                  </Link>{" "}
                  — another lead decides it.
                </>
              )}
            </Callout>
          )}
        </div>
        <aside className="space-y-3">
          <button type="button" onClick={() => router.push(next ? `/admin/disputes/${next.slug}` : "/admin/disputes")} className={`${btn.clay} w-full py-3`}>
            {next ? "Next case" : "Back to the queue"}
          </button>
          <Link href="/admin/disputes" className={`${btn.ghost} w-full py-3`}>
            Back to disputes
          </Link>
        </aside>
      </div>
    </OpsShell>
  );
}
