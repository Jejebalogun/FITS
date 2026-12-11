"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import OpsShell, { opsFlash } from "@/components/ops/OpsShell";
import { useOps } from "@/components/ops/useOps";
import { RESERVE_MS, useVerify, type Decision } from "@/components/ops/verify/useVerify";
import { Avatar, Badge, Kbd, monoLabel, opsCard } from "@/components/ops/verify/VerifyQueue";
import { useDismiss } from "@/lib/use-dismiss";
import { dayLabel, FEE, findApplicant, hoursAgo, SLA_HOURS, timeLabel, waitLabel, type Applicant, type CheckKey, type CheckRow, type Photo } from "@/data/verification";

export type Tab = "identity" | "craft" | "payout" | "history";
const TABS: { id: Tab; label: string; keys: CheckKey[] }[] = [
  { id: "identity", label: "Identity", keys: ["id", "face", "name"] },
  { id: "craft", label: "Craft", keys: ["craft", "handmade"] },
  { id: "payout", label: "Payout", keys: ["payout"] },
  { id: "history", label: "History", keys: [] },
];
const NEEDED: CheckKey[] = ["id", "face", "name", "craft", "handmade"];

const checkLabel = (key: CheckKey, first: string) =>
  ({
    id: "ID is real and in date",
    face: "Face matches the record",
    name: "Name matches the application",
    craft: `Craft samples are ${first}'s`,
    handmade: "Work is handmade and indigenous",
    payout: `Payout account is in ${first}'s name`,
  })[key];

const naira = (amount: number) => `₦${amount.toLocaleString("en-NG")}`;

/** The case's top band: who, how long, the reservation and the tabs. */
export function CaseHeader({ applicant, tab, ticks, onTab, viewOnly = false }: { applicant: Applicant; tab?: Tab; ticks: CheckKey[]; onTab?: (tab: Tab) => void; viewOnly?: boolean }) {
  const verify = useVerify();
  const router = useRouter();
  const [now, setNow] = useState(() => Date.now());
  const [openedAt, setOpenedAt] = useState<number | null>(null);
  useEffect(() => {
    if (!viewOnly) setOpenedAt(verify.openCase(applicant.id));
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
    // Once per case.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applicant.id, viewOnly]);
  const left = openedAt ? Math.max(0, RESERVE_MS - (now - openedAt)) : RESERVE_MS;
  const clock = `${Math.floor(left / 60_000)}:${String(Math.floor((left % 60_000) / 1000)).padStart(2, "0")}`;
  const order = verify.open.filter((item) => !item.heldBy);
  const at = order.findIndex((item) => item.id === applicant.id);
  const prev = at > 0 ? order[at - 1] : undefined;
  const next = at >= 0 ? order[at + 1] : order[0];
  const over = applicant.waiting >= SLA_HOURS && !applicant.appeal;
  const appliedOn = dayLabel(hoursAgo(applicant.appeal ? 29 * 24 : applicant.history[applicant.history.length - 1].hoursAgo));

  // ← and → step through cases.
  useEffect(() => {
    function key(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      if (/INPUT|TEXTAREA|SELECT/.test(target.tagName) || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "ArrowLeft" && prev) router.push(`/admin/verification/${prev.id}`);
      if (event.key === "ArrowRight" && next) router.push(`/admin/verification/${next.id}`);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [prev, next, router]);

  return (
    <div className="-mx-5 -mt-7 border-b border-forest/10 bg-white px-5 pt-5 sm:-mx-7 sm:px-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <Link href="/admin/verification" className="mt-2.5 hidden text-forest/70 hover:text-forest-deep sm:block">
            Verification /
          </Link>
          <Avatar src={applicant.avatar} size={44} />
          <div className="min-w-0">
            <h1 className="flex flex-wrap items-center gap-3 font-display text-2xl text-forest-deep">
              {applicant.shop}
              {applicant.appeal ? (
                <Badge tone="clay">Appeal · reviewed by you</Badge>
              ) : applicant.resubmitted ? (
                <Badge>Resubmitted · {waitLabel(applicant.waiting)}</Badge>
              ) : (
                <Badge tone={over ? "clay" : "green"}>Waiting {waitLabel(applicant.waiting)}</Badge>
              )}
            </h1>
            <p className="mt-0.5 text-sm text-forest/70">
              {applicant.holder} · {applicant.city} · {applicant.craft} · applied {appliedOn} · fee {naira(FEE)} paid
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-sm text-forest/70">
          <span>{viewOnly ? `View only · ${applicant.heldBy?.name ?? "someone else"} has it` : left ? `Reserved for you · ${clock}` : "Reservation ended"}</span>
          <button type="button" disabled={!prev} onClick={() => prev && router.push(`/admin/verification/${prev.id}`)} aria-label="Previous case" className="rounded border border-forest/25 px-1.5 text-xs disabled:opacity-40">
            ←
          </button>
          <button type="button" disabled={!next} onClick={() => next && router.push(`/admin/verification/${next.id}`)} aria-label="Next case" className="rounded border border-forest/25 px-1.5 text-xs disabled:opacity-40">
            →
          </button>
          <span>cases</span>
        </div>
      </div>
      <nav aria-label="Checks" className="mt-4 flex gap-1 overflow-x-auto pb-3">
        {TABS.map((item, index) => {
          const done = item.keys.length > 0 && item.keys.every((key) => ticks.includes(key)) && item.id !== tab;
          const active = item.id === tab;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTab?.(item.id)}
              aria-current={active ? "page" : undefined}
              className={`whitespace-nowrap rounded-xl px-3.5 py-2 font-semibold ${active ? "bg-forest-deep text-cream" : done ? "text-forest-deep hover:bg-forest/[0.04]" : "font-normal text-forest/75 hover:bg-forest/[0.04]"}`}
            >
              {done ? "✓" : index + 1} {item.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}

function Rows({ rows }: { rows: CheckRow[] }) {
  return (
    <dl className="space-y-2">
      {rows.map((row) => (
        <div key={row.label} className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg px-3.5 py-2.5 ${row.tone === "flag" ? "border border-clay/50 bg-clay-wash/40" : "bg-sage/40"}`}>
          <dt className="text-forest-deep">{row.label}</dt>
          <dd className={`text-right font-semibold ${row.tone === "flag" ? "text-clay-deep" : row.tone === "ok" ? "uppercase text-forest-deep" : "text-forest-deep"}`}>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Photos({ photos, flagged }: { photos: Photo[]; flagged?: number }) {
  return (
    <div className="grid gap-3.5 sm:grid-cols-3">
      {photos.map((photo, index) => (
        <figure key={`${photo.caption}${photo.label}${index}`}>
          <div className="relative aspect-[63/50] overflow-hidden rounded-xl bg-sand">
            <Image src={photo.image} alt={photo.caption || photo.label || ""} fill sizes="(min-width: 1024px) 252px, 100vw" className="object-cover" />
            {(photo.label === "Video" || flagged === index) && (
              <span className="absolute left-2 top-2 rounded-md bg-clay px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-cream">{flagged === index ? "Online match" : "Video"}</span>
            )}
          </div>
          <figcaption className={`mt-2 ${photo.caption ? "text-sm text-forest/70" : monoLabel}`}>{photo.caption || photo.label}</figcaption>
        </figure>
      ))}
    </div>
  );
}

function Checklist({ applicant, ticks, keys, flags, onToggle, disabled }: { applicant: Applicant; ticks: CheckKey[]; keys: CheckKey[]; flags: CheckKey[]; onToggle: (key: CheckKey) => void; disabled: boolean }) {
  return (
    <section className={`${opsCard} p-5`}>
      <h2 className={monoLabel}>Your checklist</h2>
      <ul className="mt-3 space-y-2">
        {keys.map((key) => {
          const on = ticks.includes(key);
          const flag = !on && flags.includes(key);
          return (
            <li key={key}>
              <label className={`flex cursor-pointer items-center gap-3 ${flag ? "text-clay-deep" : "text-forest-deep"}`}>
                <input type="checkbox" checked={on} disabled={disabled} onChange={() => onToggle(key)} className="peer sr-only" />
                <span aria-hidden className={`flex h-5 w-5 shrink-0 items-center justify-center rounded text-xs font-bold peer-focus-visible:ring-2 peer-focus-visible:ring-forest ${on ? "bg-forest-deep text-cream" : flag ? "bg-clay text-cream" : "border border-forest/25 bg-white"}`}>
                  {on ? "✓" : flag ? "!" : ""}
                </span>
                {checkLabel(key, applicant.first)}
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** /admin/verification/[id] — `?tab=`, `?view=1` to look without acting, `?demo=flagged` on craft. */
export default function VerifyCase({ id }: { id: string }) {
  const applicant = findApplicant(id);
  return applicant ? <Case applicant={applicant} /> : null;
}

function Case({ applicant }: { applicant: Applicant }) {
  const router = useRouter();
  const params = useSearchParams();
  const ops = useOps();
  const verify = useVerify();
  const tabParam = params.get("tab") as Tab | null;
  const tab: Tab = tabParam && TABS.some((item) => item.id === tabParam) ? tabParam : applicant.appeal ? "craft" : "identity";
  const flaggedDemo = params.get("demo") === "flagged" && tab === "craft" && applicant.onlineMatch;
  const viewOnly = params.get("view") === "1" && Boolean(applicant.heldBy);
  const decision = verify.decided(applicant.id);
  const locked = viewOnly || Boolean(decision);
  const ticks = verify.ticksFor(applicant);
  const flags = [...(applicant.flags ?? []), ...(flaggedDemo ? (["craft"] as CheckKey[]) : [])];
  const ready = NEEDED.every((key) => ticks.includes(key)) && !flaggedDemo;
  const [confirm, setConfirm] = useState(false);
  const [openedAt] = useState(() => timeLabel(new Date()));

  const setTab = (next: Tab) => {
    const query = new URLSearchParams();
    if (next !== (applicant.appeal ? "craft" : "identity")) query.set("tab", next);
    if (viewOnly) query.set("view", "1");
    router.replace(`/admin/verification/${applicant.id}${query.size ? `?${query}` : ""}`);
  };

  // A approves, M asks for more info, R rejects.
  useEffect(() => {
    function key(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      if (/INPUT|TEXTAREA|SELECT/.test(target.tagName) || event.metaKey || event.ctrlKey || locked || confirm || applicant.appeal) return;
      if (event.key === "a" && ready) setConfirm(true);
      if (event.key === "m") router.push(`/admin/verification/${applicant.id}/ask`);
      if (event.key === "r") router.push(`/admin/verification/${applicant.id}/reject`);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  const keys: CheckKey[] = tab === "payout" ? [...NEEDED, "payout"] : NEEDED;
  const me = ops.account?.email ?? "";

  function approve(openNext: boolean) {
    verify.decide(applicant.id, { kind: "approved", at: Date.now(), by: me });
    opsFlash(`${applicant.shop} approved — badge issued, selling unlocked`);
    const next = verify.nextOldest(applicant.id);
    router.push(openNext && next ? `/admin/verification/${next.id}` : "/admin/verification");
  }

  if (applicant.appeal) return <AppealCase applicant={applicant} tab={tab} setTab={setTab} />;

  return (
    <OpsShell>
      <CaseHeader applicant={applicant} tab={tab} ticks={ticks} onTab={setTab} viewOnly={viewOnly} />
      <div className="relative mx-auto mt-5 grid max-w-[73rem] gap-5 lg:grid-cols-[1fr_22.5rem]">
        <div className="min-w-0 space-y-4">
          {decision && <DecisionNote applicant={applicant} decision={decision} />}
          {tab === "identity" && (
            <>
              {applicant.resubmission ? (
                <Resubmission applicant={applicant} />
              ) : (
                <>
                  <Photos photos={applicant.idPhotos} />
                  <section className={`${opsCard} p-4`}>
                    <Rows rows={applicant.identity} />
                  </section>
                </>
              )}
            </>
          )}
          {tab === "craft" && (
            <>
              <Photos photos={applicant.craftPhotos} flagged={flaggedDemo ? 1 : undefined} />
              <section className={`${opsCard} p-4`}>
                <Rows rows={flaggedDemo ? applicant.craftRows.map((row, index) => (index === 0 ? { ...row, value: "1 match — AliExpress", tone: "flag" as const } : row)) : applicant.craftRows} />
              </section>
              <section className={`${opsCard} p-4`}>
                <h2 className={monoLabel}>{applicant.first}&rsquo;s story · from the application</h2>
                <p className="mt-2 text-forest-deep">{applicant.story}</p>
              </section>
            </>
          )}
          {tab === "payout" && (
            <>
              <section className={`${opsCard} p-4`}>
                <Rows rows={[...applicant.payout, { label: "Verification fee", value: `${naira(FEE)} paid · Paystack · ${dayLabel(hoursAgo(applicant.history[applicant.history.length - 1].hoursAgo)).split(" ").slice(1).join(" ")}` }]} />
              </section>
              <p className="rounded-2xl border border-moss/60 bg-sage/60 px-4 py-3 text-sm text-forest/80">
                Payouts can only ever go to an account in the creator&rsquo;s own name. If {applicant.first} changes it later, payouts pause until the new name is checked.
              </p>
            </>
          )}
          {tab === "history" && <History applicant={applicant} />}
        </div>

        <aside className="space-y-4">
          {flaggedDemo && applicant.onlineMatch && (
            <section className={`${opsCard} p-5`}>
              <h2 className={monoLabel}>Online match</h2>
              <div className="mt-3 grid grid-cols-2 gap-3">
                {[
                  [applicant.onlineMatch.photo, `${applicant.first}'s upload`],
                  [applicant.onlineMatch.photo, applicant.onlineMatch.source],
                ].map(([src, caption]) => (
                  <figure key={caption}>
                    <div className="relative aspect-[3/2] overflow-hidden rounded-lg bg-sand">
                      <Image src={src} alt={caption} fill sizes="160px" className="object-cover" />
                    </div>
                    <figcaption className="mt-1.5 text-xs text-forest/65">{caption}</figcaption>
                  </figure>
                ))}
              </div>
              <p className="mt-3 text-sm text-forest/80">{applicant.onlineMatch.note}</p>
            </section>
          )}
          <Checklist applicant={applicant} ticks={ticks} keys={keys} flags={flags} onToggle={(key) => verify.toggle(applicant, key)} disabled={locked} />
          {applicant.identityNote && tab === "identity" && !NEEDED.slice(0, 3).every((key) => ticks.includes(key)) && (
            <p className="rounded-2xl border border-clay/40 bg-clay-wash/60 px-4 py-3 text-sm text-forest/80">
              <strong className="font-semibold text-clay-deep">Two things to check.</strong> {applicant.identityNote}
            </p>
          )}
          <section className={`${opsCard} p-5`}>
            <h2 className={monoLabel}>Decide</h2>
            <div className="mt-3 space-y-2.5">
              <button
                type="button"
                disabled={!ready || locked}
                onClick={() => setConfirm(true)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-forest-deep px-4 py-3 font-semibold text-cream hover:bg-forest disabled:cursor-not-allowed disabled:bg-clay-soft/60"
              >
                Approve — issue badge <Kbd light>A</Kbd>
              </button>
              <DecideLink href={`/admin/verification/${applicant.id}/ask`} disabled={locked} label="Ask for more info" hint="M" />
              <DecideLink href={`/admin/verification/${applicant.id}/reject`} disabled={locked} label="Reject" hint="R" tone="clay" />
            </div>
            <p className="mt-3 text-sm text-forest/65">
              {viewOnly
                ? `View only — ${applicant.heldBy?.first} has this case. You can look, not decide.`
                : flaggedDemo
                  ? "One copied sample isn't proof of resale — ask for a photo of that piece being made."
                  : applicant.flags?.length && !ready
                    ? "Most low matches pass on a second selfie."
                    : "Approve unlocks once identity and craft are both ticked."}
            </p>
          </section>
          {tab === "identity" && !applicant.resubmission && !locked && (
            <p className="rounded-2xl border border-clay/40 bg-clay-wash/60 px-4 py-3 text-sm text-forest/80">Opening this ID was logged at {openedAt} against your name.</p>
          )}
          {tab === "craft" && !flaggedDemo && (
            <p className="rounded-2xl border border-clay/40 bg-clay-wash/60 px-4 py-3 text-sm text-forest/80">The line we never relax: handmade and indigenous. Machine-made or resold work is rejected whatever the photos look like.</p>
          )}
        </aside>

        {confirm && <ApproveConfirm applicant={applicant} onCancel={() => setConfirm(false)} onApprove={approve} />}
      </div>
    </OpsShell>
  );
}

function DecideLink({ href, label, hint, disabled, tone }: { href: string; label: string; hint: string; disabled: boolean; tone?: "clay" }) {
  const style = `flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-3 font-semibold ${tone === "clay" ? "border-clay/50 bg-clay-wash/40 text-clay-deep" : "border-forest/20 bg-white text-forest-deep"}`;
  if (disabled)
    return (
      <span aria-disabled className={`${style} cursor-not-allowed opacity-50`}>
        {label} <Kbd>{hint}</Kbd>
      </span>
    );
  return (
    <Link href={href} className={`${style} ${tone === "clay" ? "hover:border-clay" : "hover:border-forest/50"}`}>
      {label} <Kbd>{hint}</Kbd>
    </Link>
  );
}

function DecisionNote({ applicant, decision }: { applicant: Applicant; decision: Decision }) {
  const when = timeLabel(new Date(decision.at));
  const text =
    decision.kind === "approved"
      ? `Approved${decision.appeal ? " on appeal" : ""} at ${when} — badge issued.`
      : decision.kind === "rejected"
        ? `Rejected at ${when}.`
        : decision.kind === "asked"
          ? `Asked for more info at ${when} — waiting on ${applicant.first}.`
          : `Appeal upheld at ${when} — stays rejected.`;
  return <p className="rounded-2xl border border-moss/60 bg-sage/60 px-4 py-3 text-sm font-semibold text-forest-deep">{text}</p>;
}

function Resubmission({ applicant }: { applicant: Applicant }) {
  const sent = applicant.resubmission!;
  const when = hoursAgo(sent.hoursAgo);
  const asked = applicant.history.find((item) => item.title.startsWith("You asked"));
  return (
    <>
      <section className={`${opsCard} p-5`}>
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-forest/10 pb-3">
          <div>
            <h2 className="text-lg font-semibold text-forest-deep">{applicant.first} sent 1 thing you asked for</h2>
            <p className="text-sm text-forest/70">You asked: &ldquo;{sent.asked}&rdquo;</p>
          </div>
          <p className="text-sm text-forest/70">Today, {timeLabel(when)}</p>
        </div>
        <div className="mt-4 grid items-center gap-4 sm:grid-cols-[9rem_1fr_auto_1fr]">
          <p className="font-semibold text-forest-deep">{sent.what}</p>
          {[
            [sent.before, "Before"],
            [sent.after, "New"],
          ].map(([src, label], index) => (
            <div key={label} className={`relative aspect-[9/4] overflow-hidden rounded-xl bg-sand ${index === 1 ? "sm:col-start-4" : ""}`}>
              <Image src={src} alt={`${sent.what} — ${label.toLowerCase()}`} fill sizes="270px" className={`object-cover ${index === 0 ? "opacity-60" : ""}`} />
              <span className={`absolute left-2 top-2 rounded-md px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em] ${index === 0 ? "bg-white/70 text-forest/60" : "bg-forest-deep text-cream"}`}>{label}</span>
            </div>
          ))}
          <span aria-hidden className="hidden text-forest/50 sm:col-start-3 sm:row-start-1 sm:block">
            →
          </span>
        </div>
      </section>
      <section className={`${opsCard} p-4`}>
        <Rows rows={[...sent.rows, { label: "Craft and payout", value: `✓ Checked by you on ${asked ? dayLabel(hoursAgo(asked.hoursAgo)).split(" ")[0] : "an earlier visit"}` }]} />
      </section>
    </>
  );
}

function History({ applicant }: { applicant: Applicant }) {
  const verify = useVerify();
  const decision = verify.decided(applicant.id);
  const stamp = (date: Date) => `${dayLabel(date)} ${timeLabel(date)}`;
  const entries = [
    ...(decision ? [{ when: new Date(decision.at), title: decision.kind === "approved" ? "You approved" : decision.kind === "rejected" ? "You rejected" : decision.kind === "asked" ? "You asked for more info" : "You upheld the rejection", detail: "kind" in decision && "message" in decision ? `“${decision.message}”` : "" }] : []),
    ...applicant.history.map((item) => ({ when: hoursAgo(item.hoursAgo), title: item.title, detail: item.detail })),
  ];
  return (
    <>
      <section className={`${opsCard} p-5`}>
        <h2 className={monoLabel}>This application</h2>
        <ol className="mt-2">
          {entries.map((entry) => (
            <li key={entry.title + entry.when.getTime()} className="grid gap-1 border-t border-forest/10 py-3 sm:grid-cols-[9.5rem_1fr]">
              <span className="font-mono text-sm text-forest/60">{stamp(entry.when)}</span>
              <span className="text-forest-deep">
                <strong className="font-semibold">{entry.title}</strong> {entry.detail}
              </span>
            </li>
          ))}
        </ol>
      </section>
      <section className={`${opsCard} p-5`}>
        <h2 className={monoLabel}>Linked by device or phone</h2>
        {applicant.linked ? (
          <div className="mt-3 flex items-center gap-3">
            <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-moss font-semibold text-forest-deep">
              {applicant.linked.first.charAt(0)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-forest-deep">{applicant.linked.name} · buyer account</span>
              <span className="block text-sm text-forest/65">{applicant.linked.line}</span>
            </span>
            <Link href={applicant.linked.href} className="font-semibold text-forest-deep hover:text-clay">
              Open
            </Link>
          </div>
        ) : (
          <p className="mt-2 text-forest/70">No other FITS accounts share this phone or device.</p>
        )}
      </section>
    </>
  );
}

function ApproveConfirm({ applicant, onCancel, onApprove }: { applicant: Applicant; onCancel: () => void; onApprove: (openNext: boolean) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [openNext, setOpenNext] = useState(true);
  useDismiss(ref, true, onCancel);
  useEffect(() => {
    ref.current?.querySelector<HTMLButtonElement>("[data-approve]")?.focus();
  }, []);
  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="approve-title" className={`${opsCard} fixed inset-x-4 top-24 z-30 p-6 shadow-xl lg:absolute lg:inset-x-auto lg:-top-[5.5rem] lg:right-0 lg:w-[29rem]`}>
      <h2 id="approve-title" className="font-display text-xl text-forest-deep">
        Approve {applicant.shop}?
      </h2>
      <ul className="mt-3 space-y-1.5 text-forest-deep">
        <li>✓ Verified badge on {applicant.first}&rsquo;s shop and pieces</li>
        <li>
          ✓ {applicant.first}&rsquo;s {applicant.drafts} draft pieces go to moderation
        </li>
        <li>
          ✓ Selling unlocked — {applicant.craft}, {applicant.commission}%
        </li>
        <li>✓ {applicant.first} gets a text, an email and a notification</li>
      </ul>
      <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-xl bg-[#F6EFE5] px-3 py-3 font-semibold text-forest-deep">
        <input type="checkbox" role="switch" checked={openNext} onChange={(event) => setOpenNext(event.target.checked)} className="peer sr-only" />
        <span aria-hidden className={`relative h-6 w-10 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-forest ${openNext ? "bg-forest-deep" : "bg-forest/25"}`}>
          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${openNext ? "left-[1.125rem]" : "left-0.5"}`} />
        </span>
        Open the next oldest after this
      </label>
      <div className="mt-4 flex gap-2">
        <button type="button" data-approve onClick={() => onApprove(openNext)} className="inline-flex items-center gap-2 rounded-xl bg-forest-deep px-4 py-2.5 font-semibold text-cream hover:bg-forest">
          Approve <Kbd light>↵</Kbd>
        </button>
        <button type="button" onClick={onCancel} className="rounded-xl border border-forest/20 bg-white px-4 py-2.5 font-semibold text-forest-deep hover:border-forest/50">
          Cancel
        </button>
      </div>
    </div>
  );
}

function AppealCase({ applicant, tab, setTab }: { applicant: Applicant; tab: Tab; setTab: (tab: Tab) => void }) {
  const verify = useVerify();
  const router = useRouter();
  const ops = useOps();
  const appeal = applicant.appeal!;
  const decision = verify.decided(applicant.id);
  const [checks, setChecks] = useState<string[]>([]);
  const items = ["Beading is done by hand", `The work is ${applicant.first}'s`, "Fits a FITS category"];
  const ticks = verify.ticksFor(applicant);
  const all = items.every((item) => checks.includes(item));
  const me = ops.account?.email ?? "";

  function overturn() {
    verify.decide(applicant.id, { kind: "approved", at: Date.now(), by: me, appeal: true });
    opsFlash(`${applicant.shop} approved on appeal — badge issued, ${applicant.first} has been told`);
    router.push("/admin/verification");
  }
  function uphold() {
    verify.decide(applicant.id, { kind: "upheld", at: Date.now(), by: me });
    opsFlash(`Appeal upheld — ${applicant.first} has been told the decision is final`);
    router.push("/admin/verification");
  }

  const body: ReactNode =
    tab === "craft" ? (
      <>
        <section className={`${opsCard} grid gap-5 p-5 sm:grid-cols-2`}>
          <div>
            <p className={monoLabel}>
              Original · {appeal.by} · {appeal.on}
            </p>
            <p className="mt-2 font-semibold text-clay-deep">{appeal.reason}</p>
            <p className="mt-1 text-forest/80">{appeal.said}</p>
          </div>
          <div className="border-forest/10 sm:border-l sm:pl-5">
            <p className={monoLabel}>{applicant.first}&rsquo;s appeal · today</p>
            <p className="mt-2 text-forest/80">{appeal.quote}</p>
          </div>
        </section>
        <Photos photos={appeal.photos} />
      </>
    ) : tab === "history" ? (
      <History applicant={applicant} />
    ) : tab === "payout" ? (
      <section className={`${opsCard} p-4`}>
        <Rows rows={applicant.payout} />
      </section>
    ) : (
      <>
        <Photos photos={applicant.idPhotos} />
        <section className={`${opsCard} p-4`}>
          <Rows rows={applicant.identity} />
        </section>
      </>
    );

  return (
    <OpsShell>
      <CaseHeader applicant={applicant} tab={tab} ticks={ticks} onTab={setTab} />
      <div className="mx-auto mt-5 grid max-w-[73rem] gap-5 lg:grid-cols-[1fr_22.5rem]">
        <div className="min-w-0 space-y-4">
          {decision && <DecisionNote applicant={applicant} decision={decision} />}
          {body}
        </div>
        <aside className="space-y-4">
          <p className="rounded-2xl border border-clay/40 bg-clay-wash/60 px-4 py-3 text-sm text-forest/80">You weren&rsquo;t part of the first decision, so this is yours. Appeals can only be made once.</p>
          <section className={`${opsCard} p-5`}>
            <h2 className={monoLabel}>Your checklist</h2>
            <ul className="mt-3 space-y-2">
              {items.map((item) => {
                const on = checks.includes(item);
                return (
                  <li key={item}>
                    <label className="flex cursor-pointer items-center gap-3 text-forest-deep">
                      <input type="checkbox" checked={on} disabled={Boolean(decision)} onChange={() => setChecks((now) => (on ? now.filter((value) => value !== item) : [...now, item]))} className="peer sr-only" />
                      <span aria-hidden className={`flex h-5 w-5 items-center justify-center rounded text-xs font-bold peer-focus-visible:ring-2 peer-focus-visible:ring-forest ${on ? "bg-forest-deep text-cream" : "border border-forest/25 bg-white"}`}>
                        {on && "✓"}
                      </span>
                      {item}
                    </label>
                  </li>
                );
              })}
            </ul>
          </section>
          <section className={`${opsCard} p-5`}>
            <h2 className={monoLabel}>Decide the appeal</h2>
            <div className="mt-3 space-y-2.5">
              <button type="button" disabled={!all || Boolean(decision)} onClick={overturn} className="w-full rounded-xl bg-forest-deep px-4 py-3 font-semibold text-cream hover:bg-forest disabled:cursor-not-allowed disabled:bg-clay-soft/60">
                Overturn — approve
              </button>
              <button type="button" disabled={Boolean(decision)} onClick={uphold} className="w-full rounded-xl border border-clay/50 bg-clay-wash/40 px-4 py-3 font-semibold text-clay-deep hover:border-clay disabled:cursor-not-allowed disabled:opacity-50">
                Uphold — stays rejected
              </button>
            </div>
            {!all && !decision && <p className="mt-3 text-sm text-forest/65">Overturning unlocks once all three are ticked.</p>}
          </section>
        </aside>
      </div>
    </OpsShell>
  );
}
