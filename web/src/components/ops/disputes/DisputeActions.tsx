"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import OpsShell, { opsFlash, opsToast } from "@/components/ops/OpsShell";
import { useOps } from "@/components/ops/useOps";
import { CaseHeader, CaseTabs, EscrowCard, PhotoGrid, useCanRule, useMe } from "@/components/ops/disputes/DisputeCase";
import { RULE_WORD, StatusBadge } from "@/components/ops/disputes/DisputeList";
import { useDisputes } from "@/components/ops/disputes/useDisputes";
import { Badge, btn, Callout, Happens, Initial, monoLabel, naira, opsCard, PickCards, RadioCards } from "@/components/ops/ui";
import { afterFee, APPEAL, BUYER_PATTERN, dayDate, findDispute, hoursLabel, MEDIATOR_SLA_H, money, RETURN_POSTAGE, shortDate, whenLabel, type Dispute, type Postage, type RuleKind } from "@/data/disputes";

const HOUR = 3_600_000;

function slaClock(item: Dispute) {
  if (item.status === "creator") return { text: `${item.creator.first} didn't reply in time`, late: true };
  if (item.escalation) return { text: "no reply in 48h", late: true };
  const left = (item.escalatedAt ?? Date.now()) + MEDIATOR_SLA_H * HOUR - Date.now();
  return {
    text: `${hoursLabel(left).replace(/ \d+m$/, "")} left on mediator SLA`,
    late: true,
  };
}

/** /admin/disputes/[id]/ask */
export function AskPage({ slug }: { slug: string }) {
  const item = findDispute(slug)!;
  const ask = item.ask!;
  const router = useRouter();
  const cases = useDisputes();
  const me = useMe();
  const [picked, setPicked] = useState<string[]>(ask.picked);
  const [note, setNote] = useState(ask.note);
  const clock = slaClock(item);
  const toggle = (key: string) => setPicked((now) => (now.includes(key) ? now.filter((value) => value !== key) : [...now, key]));

  function send() {
    cases.ask(item.id, { at: Date.now(), picked, note: note.trim(), by: me });
    opsFlash("Requests sent to both sides — your SLA is paused until they reply");
    router.push(`/admin/disputes/${item.slug}?tab=evidence`);
  }

  return (
    <OpsShell>
      <CaseHeader item={item} badge={<StatusBadge status="mediator" />} clock={clock.text} late stage={4} strong />
      <div className="mx-auto mt-5 grid max-w-[73rem] gap-5 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-4">
          <CaseTabs slug={item.slug} active="evidence" link={false} />
          <div>
            <h2 className="font-display text-2xl text-forest-deep">What do you need before you rule?</h2>
            <p className="mt-1 text-forest/70">Each side only sees what you ask them. Their answer comes back to this case.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <fieldset>
              <legend className={`${monoLabel} mb-2`}>From {item.buyer.first}</legend>
              <PickCards columns={1} options={ask.buyer} picked={picked} onToggle={toggle} />
            </fieldset>
            <fieldset>
              <legend className={`${monoLabel} mb-2`}>From {item.creator.name}</legend>
              <PickCards columns={1} options={ask.creator} picked={picked} onToggle={toggle} />
            </fieldset>
          </div>
          <label className="block">
            <span className={`${monoLabel} mb-2 block`}>Note to both · optional</span>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={3}
              className="w-full rounded-xl border-2 border-forest/80 bg-white px-4 py-3 text-forest-deep outline-none focus:border-forest-deep"
            />
          </label>
        </div>
        <aside className="space-y-4">
          <Happens items={["Each side has 24 hours to send it", `Your ${MEDIATOR_SLA_H}-hour SLA pauses meanwhile`, "No answer — you rule on what you have"]} />
          <button type="button" disabled={!picked.length} onClick={send} className={`${btn.clay} w-full py-3`}>
            Send requests
          </button>
          <Link href={`/admin/disputes/${item.slug}`} className={`${btn.ghost} w-full py-3`}>
            Cancel
          </Link>
          {!picked.length && <p className="text-sm text-forest/65">Tick at least one thing to ask for.</p>}
        </aside>
      </div>
    </OpsShell>
  );
}

const PRESETS = [10, 25, 50];

/** /admin/disputes/[id]/rule/[kind] */
export function RulePage({ slug, kind }: { slug: string; kind: RuleKind }) {
  const item = findDispute(slug)!;
  const router = useRouter();
  const cases = useDisputes();
  const canRule = useCanRule();
  const me = useMe();
  const existing = cases.ruling(item.id);
  const [pct, setPct] = useState(item.partial?.pct ?? 25);
  const [custom, setCustom] = useState(false);
  const [postage, setPostage] = useState<Postage>("creator");
  const [remakeType, setRemakeType] = useState<"remake" | "repair">("repair");
  const [days, setDays] = useState(10);
  const defaultReason =
    kind === "partial"
      ? (item.partial?.reason ?? "")
      : kind === "full"
        ? (item.fullReason ?? "")
        : kind === "courier"
          ? `${item.courier?.name} marked the parcel delivered with no photo or signature. ${item.creator.first} shipped on time, so FITS refunds ${item.buyer.first} and recovers the cost from ${item.courier?.name}.`
          : "";
  const [reason, setReason] = useState(defaultReason);
  const [confirming, setConfirming] = useState(false);
  const { toBuyer, toCreator } = money(item, kind, { pct });
  const net = afterFee(toCreator, item.rate);
  const fee = `${Math.round(item.rate * 100)}%`;
  const clock = slaClock(item);
  const remakeReason = `The ${item.item.toLowerCase()} should be put right. ${item.creator.name} ${remakeType === "repair" ? "repairs it" : "makes a new one"} and posts it back within ${days} days.`;
  const finalReason = kind === "remake" && !reason.trim() ? remakeReason : reason.trim();

  function confirm() {
    cases.rule(item.id, {
      kind,
      toBuyer: kind === "remake" ? 0 : toBuyer,
      toCreator: kind === "remake" || (kind === "full" && postage === "creator") ? 0 : toCreator,
      postage: kind === "full" || kind === "remake" ? postage : undefined,
      remake: kind === "remake" ? { type: remakeType, days } : undefined,
      reason: finalReason,
      by: me,
      at: Date.now(),
    });
    opsFlash(kind === "remake" ? `Ruling sent — ${item.creator.name} has ${days} days; escrow stays frozen` : "Ruling sent — escrow moved and both sides notified");
    router.push(`/admin/disputes/${item.slug}`);
  }

  if (cases.ready && existing) {
    return (
      <OpsShell>
        <CaseHeader item={item} badge={<StatusBadge status="ruled" />} clock="closed" stage={6} />
        <div className="mx-auto mt-6 max-w-xl">
          <Callout tone="green">
            {item.id} was ruled {whenLabel(existing.at)} by {existing.by} ({RULE_WORD[existing.kind].toLowerCase()}). Only an appeal can change it.{" "}
            <Link href={`/admin/disputes/${item.slug}`} className="font-semibold text-forest-deep underline underline-offset-2">
              See the ruling
            </Link>
          </Callout>
        </div>
      </OpsShell>
    );
  }

  const titles: Record<RuleKind, { title: string; line: string }> = {
    partial: {
      title: "Partial refund",
      line: `${item.partial?.keeps ?? `${item.buyer.first} keeps the item`}. Use this when both sides share some of the fault.`,
    },
    full: {
      title: "Full refund",
      line:
        postage === "none"
          ? `${item.buyer.first} keeps the ${item.item.toLowerCase()} and is refunded now.`
          : `${item.buyer.first} sends the ${item.item.toLowerCase()} back; the money is released to ${item.buyer.first} when the courier scans it.`,
    },
    remake: {
      title: "Remake or repair",
      line: `Escrow stays frozen until ${item.buyer.first} confirms it's right. If it's late, the case reopens.`,
    },
    reject: {
      title: "Reject the claim",
      line: `The claim isn't upheld. Escrow is released to ${item.creator.name}, and ${item.buyer.first} can appeal within 7 days.`,
    },
    courier: {
      title: "Rule: lost by the courier",
      line: `Neither side did anything wrong. FITS refunds ${item.buyer.first}, pays ${item.creator.first} as normal, and recovers the cost from ${item.courier?.name}.`,
    },
  };

  const escrow: { label: string; value: string; tone?: "flag" }[] =
    kind === "partial"
      ? [
          { label: "Order total", value: naira(item.held) },
          {
            label: `To ${item.buyer.first}`,
            value: naira(toBuyer),
            tone: "flag",
          },
          {
            label: `To ${item.creator.name}`,
            value: `${naira(toCreator)} less ${fee}`,
          },
          {
            label: "Return postage",
            value: `none — ${item.buyer.first} keeps it`,
          },
        ]
      : kind === "full"
        ? [
            { label: "Order total", value: naira(item.held) },
            {
              label: `To ${item.buyer.first}`,
              value: `${naira(item.held)} ${postage === "none" ? "now" : "on return scan"}`,
              tone: "flag",
            },
            ...(postage === "none"
              ? []
              : [
                  {
                    label: postage === "creator" ? `From ${item.creator.first}` : "From FITS",
                    value: `postage ${naira(RETURN_POSTAGE)}`,
                    tone: "flag" as const,
                  },
                ]),
          ]
        : kind === "remake"
          ? [
              { label: "Order total", value: naira(item.held) },
              {
                label: "Escrow",
                value: `frozen until ${item.buyer.first} confirms`,
              },
              {
                label: "Postage",
                value: postage === "creator" ? `from ${item.creator.first}` : "from FITS",
              },
            ]
          : kind === "reject"
            ? [
                { label: "Order total", value: naira(item.held) },
                {
                  label: `To ${item.creator.name}`,
                  value: `${naira(item.held)} less ${fee}`,
                },
                { label: `To ${item.buyer.first}`, value: "nothing" },
              ]
            : [
                {
                  label: `To ${item.buyer.first}`,
                  value: `${naira(item.held)} from FITS`,
                  tone: "flag",
                },
                {
                  label: `To ${item.creator.first}`,
                  value: `${naira(net)} as normal`,
                },
                {
                  label: `From ${item.courier?.name}`,
                  value: `${naira(item.held)} pending`,
                },
              ];

  return (
    <OpsShell>
      <CaseHeader item={item} badge={<StatusBadge status="ruling" />} clock={clock.text} late={clock.late} stage={5} strong={kind === "courier" || item.status === "creator"} />
      <div className="mx-auto mt-5 grid max-w-[73rem] gap-5 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-4">
          <div>
            <h2 className="font-display text-2xl text-forest-deep">{titles[kind].title}</h2>
            <p className="mt-1 text-forest/70">{titles[kind].line}</p>
          </div>

          {kind === "partial" && (
            <section className={`${opsCard} p-5`}>
              <div className="flex items-baseline justify-between gap-4">
                <label htmlFor="share" className="font-semibold text-forest-deep">
                  To {item.buyer.first}
                </label>
                <p className="font-display text-3xl text-clay-deep" aria-live="polite">
                  {naira(toBuyer)}
                </p>
              </div>
              <input
                id="share"
                type="range"
                min={0}
                max={100}
                value={pct}
                onChange={(event) => {
                  setPct(Number(event.target.value));
                  setCustom(!PRESETS.includes(Number(event.target.value)));
                }}
                aria-valuetext={`${pct}% — ${naira(toBuyer)}`}
                className="mt-4 w-full accent-[#C2622D]"
              />
              <div className="mt-1 flex justify-between text-sm text-forest/60">
                <span>₦0</span>
                <span>
                  {pct}% of {naira(item.held)}
                </span>
                <span>{naira(item.held)}</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {PRESETS.map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={!custom && pct === value}
                    onClick={() => {
                      setPct(value);
                      setCustom(false);
                    }}
                    className={`rounded-lg border py-2 font-semibold ${!custom && pct === value ? "border-forest-deep bg-forest-deep text-cream" : "border-forest/15 bg-white text-forest-deep hover:border-forest/40"}`}
                  >
                    {value}%
                  </button>
                ))}
                {custom ? (
                  <label className="flex items-center gap-1 rounded-lg border border-forest-deep bg-white px-3">
                    <span className="sr-only">Custom percentage</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={pct}
                      onChange={(event) => setPct(Math.max(0, Math.min(100, Number(event.target.value) || 0)))}
                      className="w-full py-2 text-center font-semibold text-forest-deep outline-none"
                      autoFocus
                    />
                    <span className="text-forest/60">%</span>
                  </label>
                ) : (
                  <button type="button" onClick={() => setCustom(true)} className="rounded-lg border border-forest/15 bg-white py-2 font-semibold text-forest-deep hover:border-forest/40">
                    Custom
                  </button>
                )}
              </div>
            </section>
          )}

          {(kind === "full" || kind === "remake") && (
            <fieldset>
              <legend className={`${monoLabel} mb-2`}>Who pays return postage?</legend>
              <RadioCards
                name="postage"
                value={postage}
                onChange={(key) => setPostage(key as Postage)}
                options={[
                  {
                    key: "creator",
                    label: "The creator — at fault",
                    line: `${kind === "full" ? `${item.claim}` : "The making was at fault"} · ${naira(RETURN_POSTAGE)} taken from ${item.creator.first}'s balance`,
                  },
                  {
                    key: "fits",
                    label: "FITS — nobody's fault",
                    line: "e.g. lost or damaged by the courier",
                  },
                  ...(kind === "full"
                    ? [
                        {
                          key: "none",
                          label: "No return needed",
                          line: "Low value, or unsafe to post",
                        },
                      ]
                    : []),
                ]}
              />
            </fieldset>
          )}

          {kind === "remake" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <fieldset>
                <legend className={`${monoLabel} mb-2`}>Which</legend>
                <RadioCards
                  name="remake"
                  value={remakeType}
                  onChange={(key) => setRemakeType(key as "remake" | "repair")}
                  options={[
                    {
                      key: "repair",
                      label: "Repair",
                      line: "Posted back, fixed",
                    },
                    {
                      key: "remake",
                      label: "Remake",
                      line: "A new one, made again",
                    },
                  ]}
                />
              </fieldset>
              <label className="block">
                <span className={`${monoLabel} mb-2 block`}>Due within</span>
                <select value={days} onChange={(event) => setDays(Number(event.target.value))} className="w-full rounded-xl border-2 border-forest/10 bg-white px-4 py-3 font-semibold text-forest-deep">
                  {[7, 10, 14, 21].map((value) => (
                    <option key={value} value={value}>
                      {value} days · by {dayDate(Date.now() + value * 24 * HOUR)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          {kind === "courier" && (
            <>
              <section className={`${opsCard} space-y-2 p-4`}>
                {[
                  {
                    label: `${item.creator.first} shipped on time with a parcel photo`,
                    ok: true,
                  },
                  {
                    label: `${item.courier?.name} marked delivered with no proof`,
                    ok: false,
                  },
                  {
                    label: `${item.buyer.first} has ${item.buyer.line.split(" · ")[1]} and no past claims`,
                    ok: true,
                  },
                ].map((row) => (
                  <p key={row.label} className={`flex items-center justify-between gap-4 rounded-lg px-3 py-2.5 ${row.ok ? "bg-sage/40 text-forest-deep" : "bg-clay-wash/40 text-forest-deep"}`}>
                    {row.label}
                    <span aria-label={row.ok ? "yes" : "no"} className={row.ok ? "text-forest-deep" : "text-clay-deep"}>
                      {row.ok ? "✓" : "✕"}
                    </span>
                  </p>
                ))}
              </section>
              <section className={`${opsCard} flex flex-wrap items-center justify-between gap-3 p-4`}>
                <div>
                  <h3 className={`${monoLabel} !text-[10px]`}>Courier claim</h3>
                  <p className="mt-1 text-lg font-semibold text-forest-deep">
                    {item.courier?.name} claim {item.courier?.claim} · {naira(item.held)}
                  </p>
                  <p className="text-sm text-forest/70">Filed automatically with the waybill and timeline</p>
                </div>
                <Badge>Filed</Badge>
              </section>
            </>
          )}

          {kind !== "courier" && (
            <label className="block">
              <span className={`${monoLabel} mb-2 block`}>Reason · both sides see this</span>
              <textarea
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                rows={3}
                placeholder={kind === "remake" ? remakeReason : `Why you ruled this way, in a line or two ${item.buyer.first} and ${item.creator.first} will both read`}
                className="w-full rounded-xl border-2 border-forest/80 bg-white px-4 py-3 text-forest-deep outline-none focus:border-forest-deep"
              />
            </label>
          )}
        </div>

        <aside className="space-y-4">
          <EscrowCard rows={escrow} />
          {kind === "courier" && <Callout tone="green">Lost parcels don&apos;t count against either side&apos;s record.</Callout>}
          {!canRule && <Callout>Only mediators and leads can rule. You can read the case.</Callout>}
          <button type="button" disabled={!canRule || !finalReason || (kind === "partial" && toBuyer === 0)} onClick={() => setConfirming(true)} className={`${kind === "courier" ? btn.dark : btn.clay} w-full py-3`}>
            {kind === "courier" ? "Confirm ruling" : "Review and confirm"}
          </button>
          <Link href={`/admin/disputes/${item.slug}`} className={`${btn.ghost} w-full py-3`}>
            Change the ruling
          </Link>
          {!finalReason && canRule && <p className="text-sm text-forest/65">Add a reason — both sides see it.</p>}
        </aside>
      </div>
      {confirming && <ConfirmRuling item={item} kind={kind} toBuyer={toBuyer} toCreator={toCreator} postage={postage} days={days} remakeType={remakeType} onConfirm={confirm} onBack={() => setConfirming(false)} />}
    </OpsShell>
  );
}

function ConfirmRuling({
  item,
  kind,
  toBuyer,
  toCreator,
  postage,
  days,
  remakeType,
  onConfirm,
  onBack,
}: {
  item: Dispute;
  kind: RuleKind;
  toBuyer: number;
  toCreator: number;
  postage: Postage;
  days: number;
  remakeType: "remake" | "repair";
  onConfirm: () => void;
  onBack: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const fee = `${Math.round(item.rate * 100)}%`;
  useEffect(() => {
    box.current?.querySelector<HTMLButtonElement>("button")?.focus();
    const key = (event: KeyboardEvent) => event.key === "Escape" && onBack();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onBack]);

  const buyerBox =
    kind === "remake"
      ? {
          big: remakeType === "repair" ? "A repair" : "A remake",
          small: `back within ${days} days`,
        }
      : kind === "reject"
        ? { big: "₦0", small: "can appeal within 7 days" }
        : {
            big: naira(toBuyer),
            small: `to ${item.card} · ${kind === "full" && postage !== "none" ? "on the return scan" : "3–5 days"}`,
          };
  const creatorBox =
    kind === "remake"
      ? {
          big: naira(afterFee(item.held, item.rate)),
          small: `when ${item.buyer.first} confirms`,
        }
      : kind === "full"
        ? {
            big: postage === "creator" ? `−${naira(RETURN_POSTAGE)}` : "₦0",
            small: postage === "creator" ? "return postage" : "nothing from this order",
          }
        : {
            big: naira(afterFee(toCreator, item.rate)),
            small: `${naira(toCreator)} less ${fee} · within 24h`,
          };
  const footer: Record<RuleKind, string> = {
    partial: "Both get a message with your reason. Neither rating is affected by a partial refund.",
    full: `Both get a message with your reason.${postage === "creator" ? ` ${item.creator.first}'s record notes a full refund.` : " Neither record is affected."}`,
    remake: `Both get a message with your reason. If it's late, the case reopens and comes back to a mediator.`,
    reject: `Both get a message with your reason. ${item.buyer.first} can appeal within 7 days.`,
    courier: "Both get a message. Lost parcels don't count against either side's record.",
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#F2EDE7]/80 px-4" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
      <div ref={box} className={`${opsCard} w-full max-w-[38rem] p-6 shadow-xl`}>
        <h2 id="confirm-title" className="font-display text-2xl text-forest-deep">
          Confirm the ruling on {item.id}?
        </h2>
        <p className="mt-1 text-forest/70">This moves money and can only be changed by an appeal to another lead.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-[#F6EFE5] p-4">
            <p className={`${monoLabel} !text-[10px]`}>{item.buyer.first} gets</p>
            <p className="mt-1 font-display text-3xl text-clay-deep">{buyerBox.big}</p>
            <p className="text-sm text-forest/70">{buyerBox.small}</p>
          </div>
          <div className="rounded-xl bg-[#F6EFE5] p-4">
            <p className={`${monoLabel} !text-[10px]`}>{item.creator.name} gets</p>
            <p className="mt-1 font-display text-3xl text-forest-deep">{creatorBox.big}</p>
            <p className="text-sm text-forest/70">{creatorBox.small}</p>
          </div>
        </div>
        <p className="mt-4 text-forest-deep">{footer[kind]}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" onClick={onConfirm} className={btn.dark}>
            Confirm ruling
          </button>
          <button type="button" onClick={onBack} className={btn.ghost}>
            Go back
          </button>
        </div>
      </div>
    </div>
  );
}

/** /admin/disputes/d-1182/appeal — decided by a lead who wasn't part of the first ruling. */
export function AppealPage({ slug }: { slug: string }) {
  const item = findDispute(slug)!;
  const router = useRouter();
  const ops = useOps();
  const me = useMe();
  const cases = useDisputes();
  const ruling = cases.ruling(item.id);
  const [pick, setPick] = useState<"uphold" | "full" | "remake" | null>(null);
  const original = ruling ?? {
    kind: "partial" as const,
    toBuyer: Math.round(item.held * 0.25),
    by: "Tunde B.",
    at: Date.now() - 2 * 24 * HOUR,
    reason: item.partial?.reason ?? "",
  };
  const filed = original.at + 2 * 24 * HOUR > Date.now() ? Date.now() - 2 * HOUR : original.at + 2 * 24 * HOUR;
  const isLead = Boolean(ops.account?.roles.some((role) => role === "Ops lead" || role === "Admin"));
  const ruledIt = me === original.by;
  const decider = ruledIt || !isLead ? (original.by === "Amaka E." ? "Tunde B." : "Amaka E.") : me;
  const mine = isLead && !ruledIt;
  const decided = cases.appeal;

  function decide() {
    if (!pick) return;
    cases.decideAppeal({ kind: pick, by: me, at: Date.now() });
    opsFlash(pick === "uphold" ? "Appeal decided — the partial refund stands. Both sides told." : `Appeal decided — ${pick === "full" ? "changed to a full refund" : "changed to a remake"}. Both sides told.`);
    router.push(`/admin/disputes/${item.slug}${ruling ? "" : "/appeal"}`);
  }

  return (
    <OpsShell>
      <CaseHeader item={item} badge={<Badge tone="clay">Appeal · {decider}</Badge>} clock={decided ? "appeal decided" : `appeal · ${APPEAL.hoursLeft}h left`} stage={6} />
      <div className="mx-auto mt-5 grid max-w-[73rem] gap-5 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <section className={`${opsCard} p-4`}>
              <h2 className={`${monoLabel} !text-[10px]`}>
                Original · {original.by} · {shortDate(original.at)}
              </h2>
              <p className="mt-1.5 text-lg font-semibold text-forest-deep">
                {RULE_WORD[original.kind]}
                {original.toBuyer ? ` · ${naira(original.toBuyer)}` : ""}
              </p>
              <p className="mt-1 line-clamp-3 text-forest/80">“{original.reason}”</p>
            </section>
            <section className={`${opsCard} p-4`}>
              <h2 className={`${monoLabel} !text-[10px]`}>
                {item.buyer.first}&apos;s appeal · {shortDate(filed)}
              </h2>
              <p className="mt-1.5 text-forest-deep">{APPEAL.quote}</p>
            </section>
          </div>
          <PhotoGrid photos={APPEAL.photos} columns={2} />
        </div>
        <aside className="space-y-4">
          {decided ? (
            <Callout tone="green">
              Decided by {decided.by} {whenLabel(decided.at)}:{" "}
              <strong className="font-semibold text-forest-deep">{decided.kind === "uphold" ? "the partial refund stands" : decided.kind === "full" ? "changed to a full refund" : "changed to a remake"}</strong>. Appeals
              are final.
            </Callout>
          ) : (
            <Callout>
              {mine
                ? "You weren't part of the first ruling, so this is yours. Appeals are final."
                : ruledIt
                  ? `You made the first ruling, so ${decider} decides this appeal.`
                  : `Only a lead who wasn't part of the first ruling can decide this. ${decider} has it.`}
            </Callout>
          )}
          <section className={`${opsCard} p-4`}>
            <h2 className={monoLabel}>Decide the appeal</h2>
            <div className="mt-3 space-y-2.5" role="radiogroup" aria-label="Decide the appeal">
              {APPEAL.options.map((option) => {
                const on = (decided?.kind ?? pick) === option.key;
                return (
                  <button
                    key={option.key}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    disabled={!mine || Boolean(decided)}
                    onClick={() => setPick(option.key as typeof pick)}
                    className={`${on ? btn.dark : btn.ghost} w-full py-3 disabled:cursor-not-allowed`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            {mine && !decided && (
              <button type="button" disabled={!pick} onClick={decide} className={`${btn.clay} mt-4 w-full py-3`}>
                Send the decision
              </button>
            )}
          </section>
        </aside>
      </div>
    </OpsShell>
  );
}

/** /admin/disputes/buyers/bola-k */
export function BuyerPage() {
  const buyer = BUYER_PATTERN;
  const cases = useDisputes();
  const me = useMe();
  const flagged = cases.flagged(buyer.slug);
  const notes = cases.notes(buyer.slug);
  const [writing, setWriting] = useState(false);
  const [note, setNote] = useState("");
  const open = findDispute(buyer.back)!;
  const ruling = cases.ruling(open.id);

  function flag() {
    cases.flag(buyer.slug, me);
    opsToast(`Flagged for trust and safety — ${buyer.first}'s next case goes straight to a lead`);
  }
  function save() {
    if (!note.trim()) return;
    cases.addNote(buyer.slug, note.trim(), me);
    setNote("");
    setWriting(false);
    opsToast(`Note added to ${buyer.first}'s account`);
  }

  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <Initial name={buyer.name} size={48} tone="bg-clay-soft" />
            <div>
              <h1 className="font-display text-3xl text-forest-deep">{buyer.name} · buyer · dispute history</h1>
              <p className="text-forest/70">{buyer.line}</p>
            </div>
          </div>
          <Link href={`/admin/disputes/${buyer.back}`} className={btn.ghost}>
            Back to {open.id}
          </Link>
        </div>
        <div className="mt-5">
          <Callout>
            <strong className="font-semibold text-clay-deep">{buyer.strong}</strong> {buyer.rest}
          </Callout>
        </div>
        <div className={`${opsCard} relative mt-4 overflow-x-auto`}>
          <table className="w-full min-w-[46rem] text-left text-[15px]">
            <thead className="bg-sand/50">
              <tr>
                {["Case", "Order", "Claim", "Outcome"].map((head, index) => (
                  <th key={head} scope="col" className={`${monoLabel} py-3 pr-4 ${index === 0 ? "pl-4" : ""}`}>
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {buyer.cases.map((row) => (
                <tr key={row.id} className="border-t border-forest/10 text-forest-deep">
                  <td className="py-3 pl-4 font-mono text-sm font-bold">
                    {row.slug ? (
                      <Link href={`/admin/disputes/${row.slug}`} className="hover:underline">
                        {row.id}
                      </Link>
                    ) : (
                      row.id
                    )}
                  </td>
                  <td className="py-3 pr-4">{row.item}</td>
                  <td className="py-3 pr-4">{row.claim}</td>
                  <td className={`py-3 pr-4 ${row.flag ? "text-clay-deep" : ""}`}>{row.slug && ruling ? `${RULE_WORD[ruling.kind]} · ${whenLabel(ruling.at)}` : row.outcome}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          {flagged ? (
            <span className="rounded-xl border border-clay/40 bg-clay-wash/50 px-4 py-2.5 text-sm font-semibold text-clay-deep">
              Flagged for trust and safety by {flagged.by} · {whenLabel(flagged.at)}
            </span>
          ) : (
            <button type="button" onClick={flag} className={btn.danger}>
              Flag for trust and safety
            </button>
          )}
          {!writing && (
            <button type="button" onClick={() => setWriting(true)} className={btn.ghost}>
              Add a note to {buyer.first}&apos;s account
            </button>
          )}
        </div>
        {writing && (
          <div className={`${opsCard} mt-4 max-w-2xl p-4`}>
            <label className="block">
              <span className={`${monoLabel} mb-2 block`}>Note · seen by the ops team only</span>
              <textarea
                value={note}
                onChange={(event) => setNote(event.target.value)}
                rows={3}
                autoFocus
                className="w-full rounded-xl border-2 border-forest/80 bg-white px-4 py-3 text-forest-deep outline-none focus:border-forest-deep"
              />
            </label>
            <div className="mt-3 flex gap-3">
              <button type="button" disabled={!note.trim()} onClick={save} className={btn.dark}>
                Save note
              </button>
              <button
                type="button"
                onClick={() => {
                  setWriting(false);
                  setNote("");
                }}
                className={btn.ghost}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
        {notes.length > 0 && (
          <section className="mt-5 max-w-2xl">
            <h2 className={monoLabel}>Notes on this account</h2>
            <ul className="mt-2 space-y-2">
              {notes.map((entry) => (
                <li key={entry.at} className={`${opsCard} p-3`}>
                  <p className="text-forest-deep">{entry.text}</p>
                  <p className="mt-1 text-xs text-forest/60">
                    {entry.by} · {whenLabel(entry.at)}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </OpsShell>
  );
}
