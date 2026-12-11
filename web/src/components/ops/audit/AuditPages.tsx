"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import OpsShell, { opsFlash, opsToast } from "@/components/ops/OpsShell";
import { entryHref, todayShare, TypeBadge, useEntries, Who } from "@/components/ops/audit/AuditLog";
import { auditStore, useAudit, useAuditMe } from "@/components/ops/audit/useAudit";
import { useDelivery } from "@/components/ops/delivery/useDelivery";
import { btn, Callout, monoLabel, opsCard } from "@/components/ops/ui";
import {
  AMAKA_REASON,
  archiveCutoff,
  AUDIT_DEFAULT,
  AUDIT_SECTIONS,
  dayHeading,
  dayOf,
  daysBetween,
  fullDate,
  isoDay,
  LAUNCH,
  parseDay,
  PEOPLE,
  PERSONAL_TODAY,
  shortDate,
  spanText,
  UNUSUAL,
  WHAT_THEY_GET,
  type PersonId,
} from "@/data/audit";

function LeadsOnly() {
  return (
    <section className={`${opsCard} mt-5 p-8`}>
      <h2 className="font-display text-2xl text-forest-deep">This is for ops leads</h2>
      <p className="mt-1 text-forest/70">You can see your own actions in the audit log.</p>
      <Link href="/admin/audit?person=me" className={`${btn.dark} mt-4`}>
        See my actions
      </Link>
    </section>
  );
}

function Header({ crumb, title, sub, badge, actions }: { crumb: string; title: ReactNode; sub: ReactNode; badge?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <nav aria-label="Breadcrumb" className="text-sm text-forest/70">
          <Link href="/admin/audit" className="hover:text-forest-deep hover:underline">
            Audit log
          </Link>{" "}
          / {crumb}
        </nav>
        <h1 className="flex flex-wrap items-center gap-3 font-display text-3xl text-forest-deep">
          {title}
          {badge}
        </h1>
        <p className="mt-1 text-forest/70">{sub}</p>
      </div>
      {actions && <div className="flex flex-wrap gap-2.5">{actions}</div>}
    </div>
  );
}

function Rows({ rows }: { rows: { label: string; value: ReactNode; tone?: "clay" }[] }) {
  return (
    <dl className="mt-3 space-y-2">
      {rows.map((row) => (
        <div key={row.label} className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 rounded-lg bg-[#F6EFE5] px-3 py-2.5 text-[15px]">
          <dt className="text-forest/75">{row.label}</dt>
          <dd className={`text-right font-semibold ${row.tone === "clay" ? "text-clay-deep" : "text-forest-deep"}`}>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** /admin/audit/[entry] — one entry, in full. */
export function EntryPage({ id }: { id: string }) {
  const entries = useEntries();
  const audit = useAudit();
  const delivery = useDelivery();
  const { ready, me, lead } = useAuditMe();
  const [confirming, setConfirming] = useState(false);
  const entry = entries.find((item) => item.id.toLowerCase() === id.toLowerCase());
  if (!ready || !audit.ready) return <OpsShell>{null}</OpsShell>;
  if (!entry) {
    return (
      <OpsShell>
        <div className="mx-auto max-w-[73rem]">
          <Header crumb="entry" title="No such entry" sub={`Nothing is logged as ${id.toUpperCase()}.`} />
          <Link href="/admin/audit" className={`${btn.ghost} mt-5`}>
            Back to the log
          </Link>
        </div>
      </OpsShell>
    );
  }
  const person = PEOPLE[entry.who];
  const day = dayOf(entry.day);
  const caseLike = /^(D|FT)-\d+/.exec(entry.subject)?.[0];
  const title = entry.change ? "Changed delivery rules" : caseLike ? `${entry.action} on ${caseLike}` : entry.action;
  const mine = entry.who === me;
  const rows = entry.rows ?? [
    { label: "What", value: entry.action },
    { label: entry.type === "personal" ? "Whose data" : "About", value: entry.subject },
    { label: "Detail", value: entry.detail.replace(/^— /, "") },
    ...(entry.because ? [{ label: "Because of", value: entry.because.replace(/^— /, ""), tone: entry.inCase ? undefined : ("clay" as const) }] : []),
    ...(entry.undone ? [{ label: "Undone", value: "8 seconds later, before anyone was told", tone: "clay" as const }] : []),
  ];
  const changedBack = audit.changedBack;
  function changeBack() {
    if (!me) return;
    delivery.saveRules({ ...delivery.current, stuck: "96 hours", lost: "7 days" }, PEOPLE[me].short);
    audit.set((now) => ({ ...now, changedBack: { at: Date.now(), by: me } }));
    audit.log(me, "Changed delivery rule back", "Courier stuck threshold", "72h → 96h · lost 5 → 7 days", "settings");
    setConfirming(false);
    opsToast("Changed back — that's a new entry; this one stays as it was");
  }
  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <Header
          crumb="entry"
          title={title}
          badge={<TypeBadge type={entry.type} />}
          sub={`${fullDate(day)}, ${entry.time} WAT${entry.change ? ` · by ${person.short}` : ""} · entry ${entry.id}`}
          actions={
            <>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(window.location.href).catch(() => undefined);
                  opsToast("Link copied");
                }}
                className={`${btn.ghost} py-2 text-sm`}
              >
                Copy link
              </button>
              <Link href="/admin/audit" className={`${btn.ghost} py-2 text-sm`}>
                Back to the log
              </Link>
            </>
          }
        />
        {!lead && !mine ? (
          <LeadsOnly />
        ) : (
          <div className="mt-5 grid items-start gap-4 lg:grid-cols-[1fr_21rem]">
            <div className="min-w-0 space-y-4">
              <section className={`${opsCard} p-4 sm:p-5`}>
                <h2 className={monoLabel}>{entry.change ? "What changed" : "What happened"}</h2>
                {entry.change ? (
                  <>
                    <ul className="mt-2 divide-y divide-forest/10">
                      {entry.change.map((change) => (
                        <li key={change.label} className="grid items-center gap-2 py-3 sm:grid-cols-[12rem_1fr_auto_1fr] sm:gap-4">
                          <span className="font-semibold text-forest-deep">{change.label}</span>
                          <span className="rounded-lg bg-clay-wash/60 px-3 py-2 font-mono text-sm font-bold text-clay-deep">
                            <span className="sr-only">Before: </span>
                            {change.before}
                          </span>
                          <span aria-hidden className="hidden text-forest/50 sm:block">
                            →
                          </span>
                          <span className="rounded-lg bg-sage/70 px-3 py-2 font-mono text-sm font-bold text-forest-deep">
                            <span className="sr-only">After: </span>
                            {change.after}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2 text-sm text-forest/70">Applied to orders shipped from {entry.time.slice(0, 5)} that day. 41 parcels already in transit kept the old rule.</p>
                  </>
                ) : (
                  <Rows rows={rows} />
                )}
              </section>
              {entry.reason && (
                <section className={`${opsCard} p-4 sm:p-5`}>
                  <h2 className={monoLabel}>{entry.reason.title}</h2>
                  <p className="mt-2 text-forest-deep">“{entry.reason.text}”</p>
                </section>
              )}
            </div>
            <aside className="space-y-4">
              <section className={`${opsCard} p-4 sm:p-5`}>
                <h2 className={monoLabel}>Who</h2>
                <div className="mt-3 flex items-center gap-3">
                  <span aria-hidden className={`flex h-9 w-9 items-center justify-center rounded-full font-mono text-xs font-bold text-forest-deep ${person.tone}`}>
                    {entry.who === "system" ? "SYS" : person.short.charAt(0)}
                  </span>
                  <span>
                    <span className="block font-semibold text-forest-deep">{person.full}</span>
                    <span className="block text-sm text-forest/70">
                      {person.role}
                      {entry.type === "money" && entry.who === "tunde" && entry.action.startsWith("Ruled") ? " · mediator" : entry.change ? " · can change rules" : ""}
                    </span>
                  </span>
                </div>
                {entry.who !== "system" && <Rows rows={[{ label: "Device", value: entry.device?.device ?? (entry.day === 1 && entry.who === "amaka" ? "Chrome · Windows" : "Chrome · macOS") }, { label: "Location", value: entry.device?.location ?? (entry.day === 1 && entry.who === "amaka" ? "Abuja, NG" : "Lagos, NG") }, { label: "Signed in with", value: entry.device?.signin ?? "password + 2-step" }]} />}
              </section>
              {entry.changeNote && (
                <section className={`${opsCard} p-4 sm:p-5`}>
                  <h2 className={monoLabel}>Note from {person.short.split(" ")[0]}</h2>
                  <p className="mt-2 text-forest-deep">“{entry.changeNote}”</p>
                </section>
              )}
              {entry.related && (
                <section className={`${opsCard} p-4 sm:p-5`}>
                  <h2 className={monoLabel}>Related</h2>
                  <ul className="mt-2 space-y-1.5">
                    {entry.related.map((link) => (
                      <li key={link.href}>
                        <Link href={link.href} className="font-semibold text-clay-deep hover:underline">
                          {link.label} →
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {entry.change &&
                lead &&
                (changedBack ? (
                  <p className="rounded-2xl bg-sage/60 p-4 text-sm text-forest-deep">
                    ✓ Changed back by {PEOPLE[changedBack.by].short} — logged as a new entry.{" "}
                    <Link href="/admin/delivery/rules" className="font-semibold underline">
                      See the rules
                    </Link>
                  </p>
                ) : confirming ? (
                  <div className={`${opsCard} p-4`} role="group" aria-label="Change it back">
                    <p className="text-forest-deep">Set Courier stuck back to 96 hours and Treat as lost back to 7 days? New shipments only.</p>
                    <div className="mt-3 flex gap-2">
                      <button type="button" onClick={changeBack} className={`${btn.clay} py-2 text-sm`}>
                        Change back
                      </button>
                      <button type="button" onClick={() => setConfirming(false)} className={`${btn.ghost} py-2 text-sm`}>
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button type="button" onClick={() => setConfirming(true)} className={`${btn.ghost} w-full py-3`}>
                    Change it back
                  </button>
                ))}
              <Callout tone="green">This entry can&apos;t be edited or deleted. {entry.type === "money" ? "An appeal creates a new entry; it doesn't change this one." : "A correction creates a new entry; it doesn't change this one."}</Callout>
            </aside>
          </div>
        )}
      </div>
    </OpsShell>
  );
}

/** /admin/audit/personal-data — today's views of personal data, and any without a case. */
export function PersonalDataPage() {
  const entries = useEntries();
  const audit = useAudit();
  const { ready, me, lead } = useAuditMe();
  const views = entries.filter((entry) => entry.day === 0 && entry.type === "personal");
  const loose = views.filter((entry) => !entry.inCase);
  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <Header
          crumb=""
          title="Who opened personal data"
          sub={`Today · ${Math.round(PERSONAL_TODAY * todayShare(entries))} views · each should belong to an open case or queue item`}
          actions={
            <Link href="/admin/audit" className={`${btn.ghost} py-2 text-sm`}>
              Back to the log
            </Link>
          }
        />
        {ready && !lead ? (
          <LeadsOnly />
        ) : (
          <>
            {lead && me !== UNUSUAL.who && !audit.paused && !audit.explained && (
              <div className="mt-5">
                <Callout>
                  <strong className="font-semibold text-clay-deep">Flagged last night:</strong> {UNUSUAL.title}.{" "}
                  <Link href={`/admin/audit/flags/${UNUSUAL.slug}`} className="font-semibold text-forest-deep underline underline-offset-2">
                    Review
                  </Link>
                </Callout>
              </div>
            )}
            {!views.length && <p className={`${opsCard} mt-5 p-6 text-forest/70`}>Nobody has opened personal data yet today.</p>}
            <div className={`${opsCard} relative mt-5 overflow-x-auto ${views.length ? "" : "hidden"}`}>
              <table className="w-full min-w-[56rem] text-left text-[15px]">
                <thead className="bg-sand/50">
                  <tr>
                    {["Time", "Who", "Opened", "Because of"].map((head) => (
                      <th key={head} scope="col" className={`${monoLabel} px-4 py-3`}>
                        {head}
                      </th>
                    ))}
                    <th className="pr-4">
                      <span className="sr-only">In a case</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {views.map((entry) => (
                    <tr key={entry.id} className={`border-t border-forest/10 ${entry.inCase ? "" : "bg-clay-wash/25"}`}>
                      <td className="px-4 py-3 font-mono text-[13px] text-forest/70">{entry.time}</td>
                      <td className="px-4 py-3">
                        <Who id={entry.who} />
                      </td>
                      <td className="px-4 py-3">
                        <Link href={entryHref(entry)} className="text-forest-deep hover:underline">
                          {entry.opened ?? entry.subject}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-sm text-forest/75">{entry.because}</td>
                      <td className="py-3 pr-4">
                        <span className={`whitespace-nowrap rounded-md px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em] ${entry.inCase ? "bg-sage text-forest-deep" : "bg-clay-wash text-clay-deep"}`}>{entry.inCase ? "In a case" : "No open case"}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {loose.map((entry) => {
              const first = PEOPLE[entry.who].short.split(" ")[0];
              const own = entry.who === me;
              return (
                <div key={entry.id} className="mt-4">
                  <Callout>
                    <strong className="font-semibold text-clay-deep">
                      {own ? "You" : first} opened {entry.opened?.split(" · ")[1] ? `a ${entry.opened.split(" · ")[1]}` : "personal data"} with no open case.
                    </strong>{" "}
                    That&apos;s allowed, but a reason is asked for and leads see it here. It may well be a support call.
                  </Callout>
                  {audit.reasonSeen && (
                    <p className={`${opsCard} mt-3 p-4 text-forest-deep`}>
                      <span className={`${monoLabel} block`}>{own ? "Your" : `${first}'s`} reason</span>“{AMAKA_REASON}”
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {!audit.reasonSeen && (
                      <button type="button" onClick={() => audit.set((now) => ({ ...now, reasonSeen: true }))} className={`${btn.ghost} py-2 text-sm`}>
                        See {own ? "your" : `${first}'s`} reason
                      </button>
                    )}
                    {!own &&
                      (audit.askedAbout ? (
                        <span className="rounded-xl bg-sage/60 px-3 py-2 text-sm text-forest-deep">✓ Asked {first} about it</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            if (!me) return;
                            audit.set((now) => ({ ...now, askedAbout: { at: Date.now(), by: me } }));
                            opsToast(`Asked ${first} about it — the reply will show here`);
                          }}
                          className={`${btn.ghost} py-2 text-sm`}
                        >
                          Ask {first} about it
                        </button>
                      ))}
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>
    </OpsShell>
  );
}

/** /admin/audit/flags/[flag] — unusual activity, and what a lead does about it. */
export function FlagPage() {
  const audit = useAudit();
  const { ready, me, lead } = useAuditMe();
  const [explaining, setExplaining] = useState(false);
  const [why, setWhy] = useState("");
  const person = PEOPLE[UNUSUAL.who];
  const first = person.short.split(" ")[0];
  const self = me === UNUSUAL.who;
  const { paused, explained, called } = audit;
  const clock = (at: number) => new Date(at).toTimeString().slice(0, 5);
  function pause() {
    if (!me) return;
    auditStore.update((now) => ({ ...now, paused: { at: Date.now(), by: me } }));
    audit.log(me, "Paused access", person.short, "Unusual activity · signed out of every device", "settings");
    opsToast(`${first}'s access is paused — signed out everywhere until a lead turns it back on`);
  }
  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <nav aria-label="Breadcrumb" className="text-sm text-forest/70">
          <Link href="/admin/audit" className="hover:text-forest-deep hover:underline">
            Audit log
          </Link>{" "}
          / flag
        </nav>
        {ready && !lead ? (
          <LeadsOnly />
        ) : (
          <>
            <section className={`${opsCard} mt-3 flex gap-4 border-clay/40 p-4 sm:p-5`}>
              <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-clay-wash font-bold text-clay-deep">
                !
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h1 className="font-display text-xl text-forest-deep">{UNUSUAL.title}</h1>
                  <p className="text-sm text-forest/60">Flagged {dayHeading(1).replace("Yesterday · ", "yesterday, ")} {UNUSUAL.flagged}</p>
                </div>
                <p className="mt-1 text-forest-deep">{UNUSUAL.line}</p>
                {self ? (
                  <p className="mt-3 text-sm text-forest/75">Another lead is reviewing this. If it was you, nothing to do — they&apos;ll ask.</p>
                ) : (
                  audit.ready && (
                    <div className="mt-3 space-y-3">
                      {paused && (
                        <p className="rounded-xl bg-clay-wash/50 px-3 py-2 text-sm text-clay-deep">
                          Access paused by {PEOPLE[paused.by].short} at {clock(paused.at)}. {first} is signed out and can&apos;t open personal data.{" "}
                          <button
                            type="button"
                            onClick={() => {
                              auditStore.update((now) => ({ ...now, paused: null }));
                              if (me) audit.log(me, "Turned access back on", person.short, "After unusual activity", "settings");
                              opsToast(`${first}'s access is back on`);
                            }}
                            className="font-semibold underline"
                          >
                            Turn it back on
                          </button>
                        </p>
                      )}
                      {explained && (
                        <p className="rounded-xl bg-sage/60 px-3 py-2 text-sm text-forest-deep">
                          ✓ Explained by {PEOPLE[explained.by].short}: “{explained.why}”
                        </p>
                      )}
                      {called && <p className="text-sm text-forest/70">Called by {PEOPLE[called.by].short} at {clock(called.at)}.</p>}
                      {!explained && (
                        <div className="flex flex-wrap gap-2">
                          {!paused && (
                            <button type="button" onClick={pause} className={`${btn.danger} py-2 text-sm`}>
                              Pause {first}&apos;s access now
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              if (!me) return;
                              auditStore.update((now) => ({ ...now, called: { at: Date.now(), by: me } }));
                              opsToast(`Calling ${first} on 0803 ••• 2214`);
                            }}
                            className={`${btn.ghost} py-2 text-sm`}
                          >
                            Call {first}
                          </button>
                          {!explaining && (
                            <button type="button" onClick={() => setExplaining(true)} className={`${btn.ghost} py-2 text-sm`}>
                              It&apos;s expected — explain
                            </button>
                          )}
                        </div>
                      )}
                      {explaining && !explained && (
                        <form
                          onSubmit={(event) => {
                            event.preventDefault();
                            if (!me || why.trim().length < 10) return;
                            auditStore.update((now) => ({ ...now, explained: { at: Date.now(), by: me, why: why.trim() } }));
                            audit.log(me, "Explained a flag", person.short, why.trim(), "settings");
                            setExplaining(false);
                            opsToast("Explained — the flag is closed and the note is logged");
                          }}
                          className="space-y-2"
                        >
                          <label htmlFor="why" className={monoLabel}>
                            Why it&apos;s expected · logged against your name
                          </label>
                          <textarea id="why" value={why} onChange={(event) => setWhy(event.target.value)} rows={3} placeholder="e.g. Re-checking every creator's ID after the NIN portal outage — agreed with me on Monday." className="w-full rounded-xl border border-forest/20 p-3 text-[15px]" />
                          <div className="flex gap-2">
                            <button type="submit" disabled={why.trim().length < 10} className={`${btn.dark} py-2 text-sm`}>
                              Save and close the flag
                            </button>
                            <button type="button" onClick={() => setExplaining(false)} className={`${btn.ghost} py-2 text-sm`}>
                              Cancel
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  )
                )}
              </div>
            </section>
            <section className={`${opsCard} relative mt-4 overflow-x-auto`}>
              <table className="w-full min-w-[40rem] text-left text-[15px]">
                <caption className={`${monoLabel} bg-sand/50 px-4 py-3 text-left`}>
                  What {first} did · {UNUSUAL.window}
                </caption>
                <tbody>
                  {UNUSUAL.steps.map((step) => (
                    <tr key={step.time} className="border-t border-forest/10">
                      <td className="w-28 px-4 py-2.5 font-mono text-[13px] text-forest/70">{step.time}</td>
                      <td className="w-56 py-2.5 pr-4 font-semibold text-forest-deep">{step.action}</td>
                      <td className="py-2.5 pr-4 text-forest-deep">{step.detail}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </>
        )}
      </div>
    </OpsShell>
  );
}

/** /admin/audit/export — ask a second lead to approve an export for an auditor. */
export function ExportPage() {
  const router = useRouter();
  const audit = useAudit();
  const { ready, me, lead } = useAuditMe();
  const lastMonthEnd = new Date(dayOf(0).getFullYear(), dayOf(0).getMonth(), 0);
  const [from, setFrom] = useState(isoDay(new Date(2026, 7, 1)));
  const [to, setTo] = useState(isoDay(lastMonthEnd));
  const [sections, setSections] = useState<string[]>(AUDIT_DEFAULT);
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState(false);
  const approver: PersonId = me === "tunde" ? "amaka" : "tunde";
  const start = parseDay(from);
  const end = parseDay(to);
  const fullSpan = daysBetween(LAUNCH, lastMonthEnd);
  const span = start && end && end >= start ? daysBetween(start < LAUNCH ? LAUNCH : start, end) : 0;
  const entries = Math.round(AUDIT_SECTIONS.filter((section) => sections.includes(section.key)).reduce((sum, section) => sum + section.entries, 0) * Math.min(1.2, span / fullSpan));
  const problem = !start || !end || end < start ? "Pick a start date before the end date." : !sections.length ? "Pick at least one kind of entry." : reason.trim().length < 15 ? "Say who it's for and why — the approver sees this." : null;
  const pending = audit.request && !audit.request.approvedAt;
  function submit() {
    setTried(true);
    if (problem || !me) return;
    auditStore.update((now) => ({ ...now, request: { at: Date.now(), by: me, approver, from, to, sections: AUDIT_SECTIONS.filter((section) => sections.includes(section.key)).map((section) => section.key), reason: reason.trim(), entries } }));
    audit.log(me, "Asked to export the log", `${spanText(start!, end!)} ${end!.getFullYear()}`, `${entries.toLocaleString("en-NG")} entries · for ${PEOPLE[approver].short} to approve`, "settings");
    opsFlash(`Sent to ${PEOPLE[approver].short} to approve`);
    router.push("/admin/audit");
  }
  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        {ready && !lead ? (
          <LeadsOnly />
        ) : (
          <div className="grid items-start gap-4 lg:grid-cols-[1fr_21rem]">
            <section className={`${opsCard} min-w-0 p-5 sm:p-6`}>
              <nav aria-label="Breadcrumb" className="text-sm text-forest/70">
                <Link href="/admin/audit" className="hover:text-forest-deep hover:underline">
                  Audit log
                </Link>{" "}
                / export
              </nav>
              <h1 className="font-display text-2xl text-forest-deep">Export the audit log</h1>
              <p className="text-forest/70">For an external auditor, a regulator, or a legal request. Needs a second ops lead to approve.</p>
              {pending && (
                <p className="mt-3 rounded-xl bg-clay-wash/50 px-3 py-2 text-sm text-clay-deep">
                  An export is already waiting for {PEOPLE[audit.request!.approver].short}. Sending this one replaces it.
                </p>
              )}
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className={monoLabel}>From</span>
                  <input type="date" value={from} min={isoDay(LAUNCH)} max={to} onChange={(event) => setFrom(event.target.value)} className="mt-1.5 w-full rounded-xl border border-forest/20 px-3.5 py-3 text-forest-deep" />
                </label>
                <label className="block">
                  <span className={monoLabel}>To</span>
                  <input type="date" value={to} min={from} max={isoDay(dayOf(0))} onChange={(event) => setTo(event.target.value)} className="mt-1.5 w-full rounded-xl border border-forest/20 px-3.5 py-3 text-forest-deep" />
                </label>
              </div>
              <fieldset className="mt-5">
                <legend className={monoLabel}>Include</legend>
                <div className="mt-2 space-y-1.5">
                  {AUDIT_SECTIONS.map((section) => (
                    <label key={section.key} className="flex cursor-pointer items-center gap-3 text-[15px] text-forest-deep">
                      <input type="checkbox" checked={sections.includes(section.key)} onChange={() => setSections((now) => (now.includes(section.key) ? now.filter((key) => key !== section.key) : [...now, section.key]))} className="h-5 w-5 accent-forest-deep" />
                      {section.label}
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="mt-5 block">
                <span className={monoLabel}>Why · the approver sees this</span>
                <textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={3} placeholder="e.g. Annual financial audit by our accountants — they need every money movement since launch." className="mt-1.5 w-full rounded-xl border-2 border-forest/20 p-3.5 text-[15px] focus:border-forest-deep" />
              </label>
              <p className="mt-2 text-sm text-forest/70" role="status">
                {start && end && end >= start ? `${spanText(start, end)} ${end.getFullYear()} · about ${entries.toLocaleString("en-NG")} entries · goes to ${PEOPLE[approver].short}` : ""}
              </p>
              {tried && problem && (
                <p role="alert" className="mt-2 text-sm text-clay-deep">
                  {problem}
                </p>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" onClick={submit} className={`${btn.clay} py-2 text-sm`}>
                  Ask for approval
                </button>
                <Link href="/admin/audit" className={`${btn.ghost} py-2 text-sm`}>
                  Cancel
                </Link>
              </div>
            </section>
            <aside className="space-y-4">
              <section className={`${opsCard} p-5`}>
                <h2 className={monoLabel}>What they get</h2>
                <ul className="mt-2 space-y-1.5 text-[15px] text-forest-deep">
                  {WHAT_THEY_GET.map((line) => (
                    <li key={line}>· {line}</li>
                  ))}
                </ul>
              </section>
              <Callout>{sections.includes("personal") ? <strong className="font-semibold text-clay-deep">Personal data access is ticked, so the Data Protection Officer approves as well.</strong> : "Including personal data access needs the Data Protection Officer as well."}</Callout>
            </aside>
          </div>
        )}
      </div>
    </OpsShell>
  );
}

/** /admin/audit/archive — `?from=&to=&q=`; entries older than a year. */
export function ArchivePage() {
  const params = useSearchParams();
  const router = useRouter();
  const audit = useAudit();
  const { ready, me, lead } = useAuditMe();
  const cutoff = archiveCutoff();
  const lastDay = new Date(cutoff.getFullYear(), cutoff.getMonth(), cutoff.getDate() - 1);
  const defaultFrom = new Date(lastDay.getFullYear(), lastDay.getMonth() - 5, 1);
  const from = parseDay(params.get("from")) ?? defaultFrom;
  const toParam = parseDay(params.get("to"));
  const to = toParam && toParam < cutoff ? toParam : lastDay;
  const q = params.get("q") ?? "";
  const [changing, setChanging] = useState(false);
  const [draftFrom, setDraftFrom] = useState(isoDay(from));
  const [draftTo, setDraftTo] = useState(isoDay(to));
  const [now, setNow] = useState(() => Date.now());
  const fetch = audit.archive;
  const matches = fetch && fetch.from === isoDay(from) && fetch.to === isoDay(to) && fetch.q === q;
  const done = matches && now - fetch.at > 3000;
  useEffect(() => {
    if (!matches || done) return;
    const timer = window.setTimeout(() => setNow(Date.now()), 3100 - (Date.now() - fetch!.at));
    return () => window.clearTimeout(timer);
  }, [matches, done, fetch]);
  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl text-forest-deep">Audit log</h1>
            <p className="mt-1 text-forest/70">Searching before {shortDate(cutoff)} {cutoff.getFullYear()} · these come from the archive</p>
          </div>
          <Link href="/admin/audit" className={`${btn.ghost} py-2 text-sm`}>
            Back to the log
          </Link>
        </div>
        {ready && !lead ? (
          <LeadsOnly />
        ) : (
          <section className={`${opsCard} mt-5 flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:p-8`}>
            <span aria-hidden className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-sand">
              <svg viewBox="0 0 24 24" className="h-10 w-10 text-forest/40" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="4" width="18" height="16" rx="2" />
                <path d="M3 8h18" />
              </svg>
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-2xl text-forest-deep">{done ? "Nothing in the archive for these dates" : "Fetch from the archive"}</h2>
              <p className="mt-1 text-forest/70">
                {done
                  ? "FITS opened on 4 August 2026, so no entries are older than a year yet. Everything is in the main log."
                  : matches
                    ? "Fetching… this usually takes under 10 minutes; we'll email you when it's ready."
                    : "Entries older than a year are stored separately. Fetching usually takes under 10 minutes; we'll email you when it's ready."}
              </p>
              {changing ? (
                <div className="mt-4 grid max-w-md gap-3 sm:grid-cols-2">
                  <label className="text-sm text-forest-deep">
                    From
                    <input type="date" value={draftFrom} max={draftTo} onChange={(event) => setDraftFrom(event.target.value)} className="mt-1 w-full rounded-lg border border-forest/20 px-3 py-2" />
                  </label>
                  <label className="text-sm text-forest-deep">
                    To
                    <input type="date" value={draftTo} min={draftFrom} max={isoDay(lastDay)} onChange={(event) => setDraftTo(event.target.value)} className="mt-1 w-full rounded-lg border border-forest/20 px-3 py-2" />
                  </label>
                </div>
              ) : (
                <dl className="mt-4 max-w-md space-y-2">
                  {[
                    { label: "Range", value: `${spanText(from, to)} ${to.getFullYear()}` },
                    ...(q ? [{ label: "Search", value: `“${q}”` }] : []),
                  ].map((row) => (
                    <div key={row.label} className="flex justify-between gap-4 rounded-lg bg-[#F6EFE5] px-3 py-2.5 text-[15px]">
                      <dt className="text-forest/75">{row.label}</dt>
                      <dd className="font-semibold text-forest-deep">{row.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              <div className="mt-4 flex flex-wrap gap-2">
                {done ? (
                  <Link href="/admin/audit" className={btn.dark}>
                    Back to the log
                  </Link>
                ) : changing ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setChanging(false);
                        router.replace(`/admin/audit/archive?from=${draftFrom}&to=${draftTo}${q ? `&q=${encodeURIComponent(q)}` : ""}`);
                      }}
                      className={btn.dark}
                    >
                      Use these dates
                    </button>
                    <button type="button" onClick={() => setChanging(false)} className={btn.ghost}>
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={Boolean(matches)}
                      onClick={() => {
                        if (!me) return;
                        const at = Date.now();
                        auditStore.update((state) => ({ ...state, archive: { at, from: isoDay(from), to: isoDay(to), q } }));
                        audit.log(me, "Fetched from the archive", `${spanText(from, to)} ${to.getFullYear()}`, q ? `Search “${q}”` : "Everything", "settings");
                        setNow(at);
                        opsToast("Fetching — we'll email you when it's ready");
                      }}
                      className={btn.clay}
                    >
                      {matches ? "Fetching…" : "Fetch these entries"}
                    </button>
                    <button type="button" onClick={() => setChanging(true)} className={btn.ghost}>
                      Change range
                    </button>
                  </>
                )}
              </div>
            </div>
          </section>
        )}
      </div>
    </OpsShell>
  );
}
