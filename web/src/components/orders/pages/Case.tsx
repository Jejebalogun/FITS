"use client";

import { useState } from "react";

import type { BuyerCase } from "@/components/marketplace/ShopperProvider";
import { ParcelGate, ParcelLayout, type LoadedParcel } from "@/components/orders/ParcelPage";
import { parcelHref } from "@/components/orders/status";
import {
  Action,
  Card,
  Chip,
  Done,
  Eyebrow,
  Facts,
  Note,
  PhotoPicker,
  StarInput,
  Timeline,
  type TimelineStep,
} from "@/components/orders/ui";
import { Refund } from "@/components/orders/pages/Waiting";
import {
  CASE_REPLY_HOURS,
  FITS_REDECIDE_DAYS,
  caseContext,
  caseOf,
  casePhase,
  fixSummary,
  judge,
  whatsOff,
  preferredIndex,
  reasonShort,
  type CaseContext,
  type CasePhase,
  type Offer,
} from "@/lib/cases";
import { threadOf } from "@/lib/messages";
import { daysAgo, formatDay, formatWhen, money } from "@/lib/orders";

type PageProps = { orderId: string; slug: string };

export function CasePage(props: PageProps) {
  return <ParcelGate {...props}>{(view) => <CaseView view={view} />}</ParcelGate>;
}

function CaseView({ view }: { view: LoadedParcel }) {
  const { order, parcel, stage, update, now } = view;
  const c = caseOf(update);

  if (!c) {
    return (
      <ParcelLayout view={view} crumb="Case" title="No case is open" subtitle={`Nothing has been reported about this parcel.`}>
        <div className="flex flex-wrap gap-3">
          {stage.kind === "delivered" && <Action href={parcelHref(order, parcel, "problem")}>Report a problem</Action>}
          <Action variant="secondary" href={parcelHref(order, parcel)}>
            Back to my order
          </Action>
        </div>
      </ParcelLayout>
    );
  }

  const ctx = caseContext(order, parcel);
  const phase = casePhase(c, ctx, now);
  const props = { view, c, ctx };

  switch (phase.kind) {
    case "waiting":
      return <Waiting {...props} phase={phase} />;
    case "offers":
      return <Offers {...props} phase={phase} />;
    case "deciding":
      return <Deciding {...props} phase={phase} />;
    case "agreed":
    case "returning":
      return <SendBack {...props} phase={phase} />;
    case "back":
      return <Back {...props} phase={phase} />;
    case "missing":
      return <Missing {...props} phase={phase} />;
    case "closed":
      return phase.outcome === "refunded" ? (
        <Refund view={view} amount={phase.refund} />
      ) : (
        <Closed {...props} phase={phase} />
      );
  }
}

type PhaseProps<K extends CasePhase["kind"]> = {
  view: LoadedParcel;
  c: BuyerCase;
  ctx: CaseContext;
  phase: Extract<CasePhase, { kind: K }>;
};

const STAYS = (short: string) => ({
  title: "Your money stays held",
  body: `${short} isn't paid while a problem is open. Reporting one can't cost you anything.`,
});

/** "Sunday 11:20", or "Sun 3 Nov, 11:20" once it's more than a week away. */
function deadline(date: Date, now: Date) {
  const time = date.toTimeString().slice(0, 5);
  const days = (date.getTime() - now.getTime()) / 86_400_000;
  return days < 6
    ? `${date.toLocaleDateString("en-GB", { weekday: "long" })} ${time}`
    : `${formatDay(date, true)}, ${time}`;
}

function preferLabel(c: BuyerCase, ctx: CaseContext) {
  if (c.prefer === "partial") return "Partial refund";
  if (c.prefer === "full") return "Full refund";
  if (c.reason === "fit" && ctx.custom) return "Alter it";
  return c.reason === "missing-part" ? "Send what's missing" : "Replace it";
}

/** What the buyer put on the case, with a way to add to it. */
function WhatYouSent({ view, c, ctx }: { view: LoadedParcel; c: BuyerCase; ctx: CaseContext }) {
  const { order, parcel, patch } = view;
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState("");
  const off = whatsOff(c.checks);

  return (
    <Card>
      <Eyebrow>What you sent</Eyebrow>
      <div className="mt-4">
        <Facts
          rows={[
            { label: "Problem", value: reasonShort(c.reason, ctx.custom) },
            ...(off ? [{ label: "What's off", value: off, tone: "clay" as const }] : []),
            ...(c.prefer ? [{ label: "You'd prefer", value: preferLabel(c, ctx) }] : []),
          ]}
        />
      </div>
      {c.note && <p className="mt-4 text-forest/75">&ldquo;{c.note}&rdquo;</p>}
      {c.photos > 0 && (
        <div aria-label={`${c.photos} photos`} role="img" className="mt-4 flex flex-wrap gap-2.5">
          {Array.from({ length: c.photos }, (_, index) => (
            <span key={index} className={`h-20 w-20 rounded-xl ${parcel.lines[0].product.tone}`} />
          ))}
        </div>
      )}
      {(c.added ?? []).map((item) => (
        <p key={item.at} className="mt-3 rounded-xl bg-cream px-4 py-3 text-forest/80">
          <span className="block text-xs text-forest/50">Added {formatWhen(new Date(item.at), view.now)}</span>
          {item.text}
        </p>
      ))}
      {adding ? (
        <form
          className="mt-4 space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (!text.trim()) return;
            patch({ case: { ...c, added: [...(c.added ?? []), { text: text.trim(), at: new Date().toISOString() }] } });
            setText("");
            setAdding(false);
          }}
        >
          <label className="block">
            <span className="sr-only">More detail</span>
            <textarea
              autoFocus
              value={text}
              onChange={(event) => setText(event.target.value)}
              rows={3}
              placeholder="Anything else that helps"
              className="w-full rounded-xl border border-forest/20 px-4 py-3 text-forest outline-none focus:border-forest"
            />
          </label>
          <div className="flex gap-3">
            <Action type="submit" variant="dark" disabled={!text.trim()}>
              Add to the case
            </Action>
            <Action variant="secondary" onClick={() => setAdding(false)}>
              Cancel
            </Action>
          </div>
        </form>
      ) : (
        <div className="mt-5 grid gap-3">
          <Action variant="secondary" href={parcelHref(order, parcel, "messages")}>
            Message {ctx.short}
          </Action>
          <Action variant="secondary" onClick={() => setAdding(true)}>
            Add more detail
          </Action>
        </div>
      )}
    </Card>
  );
}

// --- Waiting for the creator -------------------------------------------------------------

function Waiting({ view, c, ctx, phase }: PhaseProps<"waiting">) {
  const { now } = view;
  const { short } = ctx;
  const when = deadline(phase.replyBy, now);
  return (
    <ParcelLayout
      view={view}
      crumb={`Case ${c.id}`}
      title={`Case ${c.id} is open`}
      subtitle={`${short} has been told and has until ${when} to reply.`}
      aside={{ money: STAYS(short) }}
    >
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <div className="space-y-5">
          <Card>
            <Eyebrow>What happens now</Eyebrow>
            <Timeline
              className="mt-5"
              steps={[
                {
                  title: "Case opened",
                  sub: `${formatWhen(phase.openedAt, now)}${c.photos ? ` · ${c.photos} photos${c.checks ? " and measurements" : ""} sent` : ""}`,
                  state: "done",
                },
                {
                  title: `${short} replies`,
                  sub: `By ${formatDay(phase.replyBy, true)}, ${phase.replyBy.toTimeString().slice(0, 5)} — or FITS steps in`,
                  state: "current",
                },
                { title: "You choose what happens", sub: "Accept an offer, or ask FITS to decide", state: "upcoming" },
                { title: "Put right", sub: "Fixed, replaced or refunded", state: "upcoming" },
              ]}
            />
          </Card>
          <Note>
            If {short} doesn&rsquo;t reply within {CASE_REPLY_HOURS} hours, FITS steps in and you&rsquo;re refunded in
            full. You don&rsquo;t need to chase.
          </Note>
        </div>
        <WhatYouSent view={view} c={c} ctx={ctx} />
      </div>
    </ParcelLayout>
  );
}

// --- The creator's offers ------------------------------------------------------------------

function Offers({ view, c, ctx, phase }: PhaseProps<"offers">) {
  const { patch } = view;
  const asked = preferredIndex(c, phase.offers);
  const [pick, setPick] = useState<0 | 1>(asked ?? 0);
  const { short } = ctx;
  const { parcel } = view;
  const hours = Math.round((phase.repliedAt.getTime() - phase.openedAt.getTime()) / 3_600_000);

  return (
    <ParcelLayout
      view={view}
      crumb={`Case ${c.id}`}
      title={`${short} has replied`}
      subtitle={`${short} has offered two ways to put it right.`}
      aside={{ money: STAYS(short) }}
    >
      <Card className="flex gap-4">
        <span aria-hidden className={`h-14 w-14 shrink-0 rounded-full ${parcel.creator.tone}`} />
        <div>
          <p className="text-forest">
            <strong className="text-lg font-semibold">{parcel.creator.name}</strong>
            <span className="text-forest/60">
              {" "}
              · replied {hours < 1 ? "within the hour" : `${hours} ${hours === 1 ? "hour" : "hours"}`} after you reported it
            </span>
          </p>
          <p className="mt-1 text-lg text-forest/85">&ldquo;{phase.reply}&rdquo;</p>
        </div>
      </Card>
      <fieldset className="mt-5">
        <legend className="sr-only">Choose an offer</legend>
        <div className="grid gap-5 md:grid-cols-2">
          {phase.offers.map((offer, index) => (
            <OfferCard
              key={offer.title}
              offer={offer}
              index={index as 0 | 1}
              selected={pick === index}
              asked={asked === index}
              onSelect={() => setPick(index as 0 | 1)}
            />
          ))}
        </div>
      </fieldset>
      <div className="mt-6 flex flex-wrap gap-3">
        <Action onClick={() => patch({ case: { ...c, accepted: { option: pick, at: new Date().toISOString() } } })}>
          Accept option {pick + 1}
        </Action>
        <Action variant="secondary" onClick={() => patch({ case: { ...c, askedFitsAt: new Date().toISOString() } })}>
          Ask FITS to decide
        </Action>
      </div>
      <p className="mt-4 text-forest/60">
        Choose by {formatDay(phase.answerBy, true)}. We&rsquo;ll remind you once before FITS steps in.
      </p>
    </ParcelLayout>
  );
}

function OfferCard({
  offer,
  index,
  selected,
  asked,
  onSelect,
}: {
  offer: Offer;
  index: 0 | 1;
  selected: boolean;
  asked: boolean;
  onSelect: () => void;
}) {
  return (
    <label
      className={`block cursor-pointer rounded-3xl bg-white p-6 transition-colors ${
        selected ? "border-2 border-clay" : "border border-forest/10 hover:border-forest/30"
      }`}
    >
      <input type="radio" name="offer" checked={selected} onChange={onSelect} className="peer sr-only" />
      <div className="flex items-center justify-between gap-3 peer-focus-visible:underline">
        <Eyebrow as="p" tone={selected ? "clay" : "muted"}>
          Option {index + 1}
        </Eyebrow>
        {asked && (
          <span className="rounded-full bg-sage px-3 py-1 text-xs font-bold uppercase tracking-wide text-forest">
            What you asked for
          </span>
        )}
      </div>
      <h2 className="mt-3 text-2xl font-semibold text-forest">{offer.title}</h2>
      <p className="mt-2 text-forest/80">{offer.body}</p>
      <div className="mt-5 flex justify-between gap-3 border-t border-forest/10 pt-4">
        <span className="text-forest/70">{offer.backLabel}</span>
        <span className="font-semibold text-forest">{offer.backValue}</span>
      </div>
    </label>
  );
}

// --- FITS deciding --------------------------------------------------------------------------

function Deciding({ view, c, ctx, phase }: PhaseProps<"deciding">) {
  const { order, parcel, update, now } = view;
  const { short } = ctx;
  const messages = threadOf(order, parcel.creator.slug, update).filter((message) => !message.tones).length;
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState("");

  const steps: TimelineStep[] = [
    { title: "Case opened", sub: formatWhen(phase.openedAt, now), state: "done" },
    ...(phase.repliedAt
      ? [{ title: `${short} replied`, sub: `${formatWhen(phase.repliedAt, now)} · offered two ways to put it right`, state: "done" as const }]
      : []),
    ...(phase.second
      ? [
          { title: "Sent back and put right", sub: "First fix", state: "done" as const },
          { title: "You said it still wasn't right", sub: formatWhen(phase.since, now), state: "done" as const },
        ]
      : [{ title: "You asked FITS to decide", sub: formatWhen(phase.since, now), state: "done" as const }]),
    { title: "Tolu decides", sub: `By ${formatDay(phase.decideBy, true)} — usually sooner`, state: "current" },
    { title: "Put right", sub: "Whatever Tolu decides is final for both of you", state: "upcoming" },
  ];

  return (
    <ParcelLayout
      view={view}
      crumb={`Case ${c.id}`}
      title="FITS is deciding"
      subtitle={
        phase.second
          ? `Because this is the second try, FITS decides straight away. You'll hear by ${formatDay(phase.decideBy, true)}.`
          : `A mediator is looking at both sides. You'll hear by ${formatDay(phase.decideBy, true)}.`
      }
      aside={{ money: STAYS(short) }}
    >
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Card>
          <Eyebrow>The case so far</Eyebrow>
          <Timeline className="mt-5" steps={steps} />
        </Card>
        <div className="space-y-5">
          <Card>
            <div className="flex items-center gap-4">
              <span aria-hidden className="flex h-14 w-14 items-center justify-center rounded-full bg-forest text-xl font-semibold text-cream">
                T
              </span>
              <div>
                <p className="text-lg font-semibold text-forest">Tolu, FITS Resolutions</p>
                <p className="text-forest/60">Picked up your case {formatWhen(phase.since, now).toLowerCase()}</p>
              </div>
            </div>
            <p className="mt-4 text-lg text-forest/85">
              &ldquo;I&rsquo;m looking at your photos, {ctx.custom ? "the measurements on your order " : ""}and{" "}
              {short}&rsquo;s reply. I&rsquo;ll message you if I need anything — otherwise you&rsquo;ll hear from me by{" "}
              {phase.decideBy.toLocaleDateString("en-GB", { weekday: "long" })}.&rdquo;
            </p>
          </Card>
          <Card>
            <Eyebrow>What Tolu can see</Eyebrow>
            <ul className="mt-4 space-y-2.5 text-lg text-forest">
              {[
                c.photos + (c.reopened?.photos ?? 0) > 0 && `Your ${c.photos + (c.reopened?.photos ?? 0)} photos`,
                ctx.custom && "The measurements on your order",
                phase.repliedAt && `${short}'s reply and both offers`,
                messages > 0 && `Your ${messages} ${messages === 1 ? "message" : "messages"} with ${short}`,
                c.reopened && `What's still wrong: ${c.reopened.reason.toLowerCase()}`,
                ...(c.added ?? []).map(() => "Detail you added"),
              ]
                .filter(Boolean)
                .map((item, index) => (
                  <li key={`${item}-${index}`} className="flex gap-3">
                    <span aria-hidden>✓</span>
                    {item}
                  </li>
                ))}
            </ul>
            {adding ? (
              <form
                className="mt-4 space-y-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!text.trim()) return;
                  view.patch({ case: { ...c, added: [...(c.added ?? []), { text: text.trim(), at: new Date().toISOString() }] } });
                  setText("");
                  setAdding(false);
                }}
              >
                <label className="block">
                  <span className="sr-only">More evidence</span>
                  <textarea
                    autoFocus
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    rows={3}
                    placeholder="Anything Tolu should know"
                    className="w-full rounded-xl border border-forest/20 px-4 py-3 text-forest outline-none focus:border-forest"
                  />
                </label>
                <Action type="submit" variant="dark" disabled={!text.trim()}>
                  Add to the case
                </Action>
              </form>
            ) : (
              <Action variant="secondary" onClick={() => setAdding(true)} className="mt-5">
                Add more evidence
              </Action>
            )}
          </Card>
        </div>
      </div>
    </ParcelLayout>
  );
}

// --- Sending it back -------------------------------------------------------------------------

/** A stable label number per case, so it reads the same on every visit. */
function labelCode(id: string) {
  const digits = Array.from(id + "fits")
    .map((char) => char.charCodeAt(0))
    .reduce((sum, code, index) => (sum * 31 + code * (index + 7)) % 1_000_000_000_000, 7);
  const raw = String(digits).padStart(12, "4");
  return `RT ${raw.slice(0, 4)} ${raw.slice(4, 8)} ${raw.slice(8, 10)}`;
}

function SendBack({ view, c, ctx, phase }: PhaseProps<"agreed" | "returning">) {
  const { patch, now, parcel } = view;
  const { short, piece } = ctx;
  const offer = phase.offer;
  const full = offer.remedy === "full";
  const sent = phase.kind === "returning";
  const code = labelCode(c.id);
  const fixVerb = c.reason === "fit" && ctx.custom ? "alter it" : c.reason === "missing-part" ? "send what's missing" : "send a new one";
  const fits = phase.by === "fits";

  const title = sent
    ? full
      ? `On its way back to ${short}`
      : offer.needsReturn
        ? `${short} is putting it right`
        : `${short} is posting what's missing`
    : full
      ? fits
        ? "FITS decided — send it back for a full refund"
        : "Agreed — send it back for a full refund"
      : `${fits ? "FITS decided" : "Agreed"} — ${short} will ${fixVerb}`;

  const steps = [
    {
      title: "Send it back",
      sub: sent ? `Sent ${daysAgo("sentAt" in phase ? phase.sentAt : now, now)}` : `By ${formatDay(phase.kind === "agreed" ? phase.sendBy : now, true)} · any DHL point, or book a collection`,
    },
    {
      title: full ? `${short} receives it` : c.reason === "fit" && ctx.custom ? `${short} alters it` : `${short} puts it right`,
      sub: `3–5 days once it reaches ${short} in ${parcel.creator.city}`,
    },
    full
      ? { title: "Refund sent", sub: `${money(view.order, offer.refund)} ${offer.backLabel.toLowerCase().replace(/^back /, "")}` }
      : { title: "Back to you", sub: `${offer.backValue.replace(/^around/, "Around")} · free and tracked` },
  ];
  const current = sent ? 1 : 0;

  return (
    <ParcelLayout
      view={view}
      crumb={`Case ${c.id}`}
      title={title}
      subtitle={offer.needsReturn ? offer.body : `Nothing to send back. ${short} posts it, tracked, at no cost to you.`}
      aside={{
        status: { text: sent && !full ? "Being put right" : "Problem reported", tone: "clay" },
        money: full
          ? STAYS(short)
          : { title: "Still held until you’re happy", body: `You'll confirm again when the ${piece} comes back. Only then is ${short} paid.` },
      }}
    >
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <Card>
            <Eyebrow>What happens next</Eyebrow>
            <ol className="mt-5 grid gap-3 sm:grid-cols-3">
              {(offer.needsReturn ? steps : steps.slice(1)).map((step, index) => {
                const number = offer.needsReturn ? index : index + 1;
                const here = number === current || (!offer.needsReturn && index === 0);
                const done = number < current;
                return (
                  <li
                    key={step.title}
                    className={`rounded-2xl p-5 ${here ? "border-2 border-clay bg-white" : "bg-cream"}`}
                  >
                    <span
                      aria-hidden
                      className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold ${
                        here ? "bg-clay text-cream" : done ? "bg-forest text-cream" : "bg-sand text-forest"
                      }`}
                    >
                      {done ? "✓" : index + 1}
                    </span>
                    <p className="mt-3 text-lg font-semibold text-forest">
                      {step.title}
                      <span className="sr-only">{done ? ", done" : here ? ", now" : ""}</span>
                    </p>
                    <p className="mt-1 text-forest/70">{step.sub}</p>
                  </li>
                );
              })}
            </ol>
          </Card>
          <Note>
            {full
              ? `Your money stays held until it reaches ${short}, then all ${money(view.order, offer.refund)} comes back to you.`
              : "When it comes back you'll confirm again. If it still isn't right, reopen this case — it stays open until you're happy."}
          </Note>
        </div>

        {offer.needsReturn && (
          <Card>
            <Eyebrow>{sent ? "Your return" : "Your free return label"}</Eyebrow>
            <h2 className="mt-3 text-xl font-semibold text-forest">DHL Express · prepaid by {short}</h2>
            <p className="mt-1 text-forest/70">
              {sent ? "Tracked all the way. We'll tell you when it arrives." : "No printer? Show this code at the counter."}
            </p>
            <div
              aria-hidden
              className="mt-5 h-20 rounded-md"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(90deg, #132922 0 3px, transparent 3px 5px, #132922 5px 6px, transparent 6px 9px, #132922 9px 13px, transparent 13px 15px)",
              }}
            />
            <p className="mt-3 text-center font-mono text-xl font-bold tracking-[0.2em] text-forest">{code}</p>
            {sent ? (
              <p role="status" className="mt-5 rounded-xl bg-sage/70 px-5 py-3.5 text-forest">
                ✓ Sent {"sentAt" in phase ? formatWhen(phase.sentAt, now).toLowerCase() : ""}
              </p>
            ) : (
              <div className="print-hide mt-5 grid gap-3">
                <Action onClick={() => window.print()}>Download label</Action>
                <Action
                  variant="secondary"
                  onClick={() => patch({ case: { ...c, sentBackAt: new Date().toISOString() } })}
                >
                  Book a collection from home
                </Action>
                <button
                  type="button"
                  onClick={() => patch({ case: { ...c, sentBackAt: new Date().toISOString() } })}
                  className="mt-1 font-medium text-clay hover:text-clay-deep"
                >
                  Dropped it at DHL? Tell us it&rsquo;s sent
                </button>
              </div>
            )}
          </Card>
        )}
      </div>
    </ParcelLayout>
  );
}

// --- Back from the creator ------------------------------------------------------------------

const STILL_WRONG = ["Still doesn't fit", "Fixed, but something else is off", "Damaged on the way back", "Other"];

function Back({ view, c, ctx, phase }: PhaseProps<"back">) {
  const { patch, now } = view;
  const { short, piece } = ctx;
  const [reopening, setReopening] = useState(false);
  const today = daysAgo(phase.deliveredAt, now) === "today";
  const fitted = c.reason === "fit";

  if (reopening) return <Reopen view={view} c={c} ctx={ctx} onCancel={() => setReopening(false)} />;

  return (
    <ParcelLayout
      view={view}
      crumb={`Case ${c.id}`}
      title={`Your ${piece} is back from ${short}`}
      subtitle="Check it over, then tell us if it’s right."
      aside={{
        status: { text: `Put right · delivered ${today ? "today" : formatDay(phase.deliveredAt)}`, tone: "forest" },
        money: { title: "Still held until you confirm", body: `${short} is paid only when you say the fix is right.` },
      }}
    >
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <Done title={`Delivered ${today ? `today at ${phase.deliveredAt.toTimeString().slice(0, 5)}` : formatDay(phase.deliveredAt)}`}>
            {short}&rsquo;s note: &ldquo;
            {c.reason === "fit" && ctx.custom
              ? `${fixSummary(c.checks).replace(/^./, (letter) => letter.toUpperCase())}, measured carefully this time.`
              : "Sorry again — this one is checked and right."}
            &rdquo;
          </Done>
          {c.checks && c.checks.length > 0 && (
            <Card>
              <Eyebrow>Check the fix</Eyebrow>
              <table className="mt-4 w-full text-left">
                <thead>
                  <tr className="border-b border-forest/10 text-sm text-forest/60">
                    <th className="pb-2.5 font-medium">Measurement</th>
                    <th className="pb-2.5 font-medium">You asked for</th>
                    <th className="pb-2.5 font-medium">Before</th>
                    <th className="pb-2.5 font-medium">Now</th>
                  </tr>
                </thead>
                <tbody>
                  {c.checks.map((check) => {
                    const before = judge(check.asked, check.measured, check.asked.endsWith("in") ? "in" : "cm");
                    return (
                      <tr key={check.field} className="border-b border-forest/10 last:border-0">
                        <th scope="row" className="py-3.5 font-normal text-forest">
                          {check.field}
                        </th>
                        <td className="py-3.5 text-forest">{check.asked}</td>
                        <td className={`py-3.5 ${before && !before.ok ? "text-clay-deep" : "text-forest"}`}>{check.measured}</td>
                        <td className="py-3.5 font-medium text-forest">{check.asked} ✓</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Card>
          )}
        </div>
        <Card>
          <h2 className="text-2xl font-semibold text-forest">{fitted ? "Does it fit now?" : "Is it right now?"}</h2>
          <p className="mt-2 text-forest/80">
            Confirming closes case {c.id} and pays {short}. If it still isn&rsquo;t right, the case reopens with
            everything you&rsquo;ve already sent.
          </p>
          <div className="mt-5 grid gap-3">
            <Action onClick={() => patch({ case: { ...c, fixConfirmedAt: new Date().toISOString() } })}>
              {fitted ? "Yes, it fits now" : "Yes, it's right now"}
            </Action>
            <Action variant="secondary" onClick={() => setReopening(true)}>
              Still not right — reopen the case
            </Action>
          </div>
          <p className="mt-3 text-sm text-forest/55">Confirms itself on {formatDay(phase.confirmBy)} if you don&rsquo;t choose.</p>
        </Card>
      </div>
    </ParcelLayout>
  );
}

function Reopen({ view, c, ctx, onCancel }: { view: LoadedParcel; c: BuyerCase; ctx: CaseContext; onCancel: () => void }) {
  const { patch, now } = view;
  const [reason, setReason] = useState(STILL_WRONG[0]);
  const [note, setNote] = useState("");
  const [photos, setPhotos] = useState(0);
  const decideBy = new Date(now.getTime() + FITS_REDECIDE_DAYS * 86_400_000);

  return (
    <ParcelLayout
      view={view}
      crumb={`Case ${c.id}`}
      title="Tell us what’s still wrong"
      subtitle="We’ll add it to the case you already opened."
      aside={{ money: STAYS(ctx.short) }}
    >
      <form
        className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]"
        onSubmit={(event) => {
          event.preventDefault();
          patch({ case: { ...c, reopened: { reason, note: note.trim(), photos, at: new Date().toISOString() } } });
        }}
      >
        <div className="space-y-5">
          <Card>
            <Eyebrow>What&rsquo;s still wrong?</Eyebrow>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {STILL_WRONG.map((item) => (
                <Chip key={item} selected={reason === item} onClick={() => setReason(item)}>
                  {c.reason === "fit" || item !== STILL_WRONG[0] ? item : "Still not right"}
                </Chip>
              ))}
            </div>
            <label className="mt-4 block">
              <span className="sr-only">Tell us more</span>
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                rows={4}
                placeholder="What's different from what you asked for?"
                className="w-full rounded-xl border border-forest/20 px-5 py-4 text-lg text-forest outline-none focus:border-2 focus:border-forest"
              />
            </label>
          </Card>
          <Card>
            <Eyebrow>New photos · optional</Eyebrow>
            <div className="mt-4">
              <PhotoPicker max={6} count={photos} onCount={setPhotos} label="" />
            </div>
            <p className="mt-4 text-forest/60">Your earlier photos and measurements are already on the case.</p>
          </Card>
        </div>
        <Card>
          <h2 className="text-2xl font-semibold text-forest">This time FITS decides</h2>
          <p className="mt-2 text-forest/80">
            Because this is the second try, Tolu from our team takes it straight away — {ctx.short} doesn&rsquo;t get
            another {CASE_REPLY_HOURS} hours first.
          </p>
          <div className="mt-5 border-t border-forest/10 pt-5">
            <Facts
              rows={[
                { label: "Decision by", value: formatDay(decideBy, true) },
                { label: "Likely outcome", value: "Refund or remake" },
              ]}
            />
          </div>
          <div className="mt-6 grid gap-3">
            <Action type="submit">Reopen case {c.id}</Action>
            <Action
              variant="secondary"
              onClick={() => {
                patch({ case: { ...c, fixConfirmedAt: new Date().toISOString() } });
                onCancel();
              }}
            >
              Actually, it&rsquo;s fine
            </Action>
          </div>
        </Card>
      </form>
    </ParcelLayout>
  );
}

// --- Missing --------------------------------------------------------------------------------

function Missing({ view, c, ctx, phase }: PhaseProps<"missing">) {
  const { order, parcel, patch, now } = view;
  const { short, piece, held } = ctx;
  return (
    <ParcelLayout
      view={view}
      crumb={`Case ${c.id}`}
      title={`We’re looking for your ${piece}`}
      subtitle="DHL has up to 2 working days to show where they left it."
      aside={{ status: { text: "Missing · being checked", tone: "clay" }, money: STAYS(short) }}
    >
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <div className="space-y-5">
          <Card>
            <Eyebrow>What happens now</Eyebrow>
            <Timeline
              className="mt-5"
              steps={[
                { title: "Reported missing", sub: formatWhen(phase.reportedAt, now), state: "done" },
                {
                  title: "DHL checks where it was left",
                  sub: `GPS location and photo · by ${formatDay(phase.checkBy, true)}`,
                  state: "current",
                },
                {
                  title: "Found, or you’re refunded",
                  sub: `If DHL can't show it reached your door, you get ${held} back`,
                  state: "upcoming",
                },
              ]}
            />
          </Card>
          <Note>If it turns up in the meantime, tell us and we&rsquo;ll close this. Nothing is charged either way.</Note>
        </div>
        <Card>
          <h2 className="text-2xl font-semibold text-forest">If you&rsquo;re refunded</h2>
          <p className="mt-2 text-forest/80">
            You can have the money back, or ask {short} to make the {piece} again.
            {ctx.custom && ` ${short} keeps your measurements on file.`}
          </p>
          <div className="mt-5 grid gap-3">
            <Action
              variant="secondary"
              onClick={() => patch({ case: { ...c, turnedUpAt: new Date().toISOString() } })}
            >
              It turned up — close this
            </Action>
            <Action variant="secondary" href={parcelHref(order, parcel, "messages")}>
              Message {short}
            </Action>
          </div>
          <p className="mt-4 text-sm text-forest/55">Case {c.id} · we&rsquo;ll email you when DHL replies.</p>
        </Card>
      </div>
    </ParcelLayout>
  );
}

// --- Closed ---------------------------------------------------------------------------------

function Closed({ view, c, ctx, phase }: PhaseProps<"closed">) {
  const { order, parcel, update, now } = view;
  const { short, piece } = ctx;
  const [stars, setStars] = useState(0);
  const reviewed = Boolean(update.review);
  const opened = new Date(c.openedAt);

  const title =
    phase.outcome === "found" ? "Glad it turned up" : phase.outcome === "partial" ? `Sorted — you kept the ${piece}` : "Glad it’s right now";
  const banner =
    phase.outcome === "partial"
      ? { title: `${money(order, phase.refund)} is on its way back`, body: `Case ${c.id} is closed. ${short} has been paid the rest.` }
      : phase.outcome === "found"
        ? { title: `Case ${c.id} is closed`, body: `Nothing was charged, and ${short} has been paid.` }
        : { title: `Case ${c.id} is closed`, body: `${short} has been paid and knows the fix was right.` };

  const sorted: TimelineStep[] =
    phase.outcome === "found"
      ? [
          { title: "You reported it missing", sub: formatDay(opened, true), state: "done" },
          { title: "It turned up", sub: formatWhen(phase.at, now), state: "done" },
        ]
      : [
          {
            title: `You reported: ${reasonShort(c.reason, ctx.custom).toLowerCase()}`,
            sub: formatDay(opened, true),
            state: "done",
          },
          {
            title: phase.by === "fits" ? "FITS decided" : `${short} offered to put it right`,
            sub: c.accepted ? formatDay(new Date(c.accepted.at), true) : undefined,
            state: "done",
          },
          ...(phase.outcome === "fixed" && c.sentBackAt
            ? [{ title: "Sent back on the free label, put right, returned", sub: `From ${formatDay(new Date(c.sentBackAt))}`, state: "done" as const }]
            : []),
          {
            title: phase.outcome === "partial" ? `You kept it and took ${money(order, phase.refund)} back` : "You confirmed it's right",
            sub: formatWhen(phase.at, now),
            state: "done",
          },
        ];

  return (
    <ParcelLayout
      view={view}
      crumb={`Case ${c.id}`}
      title={title}
      subtitle="The case is closed and your order is complete."
      aside={{
        status: { text: "Complete", tone: "forest" },
        heldLabel: `Paid to ${short}`,
        money: { title: "All done", body: "Your receipt and the case history stay in My purchases." },
      }}
    >
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <Done title={banner.title}>{banner.body}</Done>
          <Card>
            <Eyebrow>How it was sorted</Eyebrow>
            <Timeline className="mt-5" steps={sorted} />
          </Card>
        </div>
        <Card>
          {reviewed ? (
            <>
              <h2 className="text-2xl font-semibold text-forest">Thanks for your review</h2>
              <p className="mt-2 text-forest/80">It&rsquo;s on {short}&rsquo;s shop now.</p>
              <Action variant="secondary" href="/account/orders" className="mt-5 w-full">
                Back to my purchases
              </Action>
            </>
          ) : (
            <>
              <h2 className="text-2xl font-semibold text-forest">How did {short} handle it?</h2>
              <p className="mt-2 text-forest/80">
                Other buyers trust a creator who fixes mistakes well. Your review can say it was put right.
              </p>
              <div className="mt-4">
                <StarInput value={stars} onChange={setStars} label="Your rating" size="text-4xl" />
              </div>
              <div className="mt-5 grid gap-3">
                <Action href={`${parcelHref(order, parcel, "review")}${stars ? `?stars=${stars}` : ""}`}>Write a review</Action>
                <Action variant="secondary" href="/account/orders">
                  Back to my purchases
                </Action>
              </div>
            </>
          )}
        </Card>
      </div>
    </ParcelLayout>
  );
}
