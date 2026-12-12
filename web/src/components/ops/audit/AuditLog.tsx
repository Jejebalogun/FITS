"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import OpsShell, { opsToast } from "@/components/ops/OpsShell";
import { auditStore, useAudit, useAuditMe, type ExportRequest } from "@/components/ops/audit/useAudit";
import { btn, Callout, monoLabel, opsCard, SkeletonRows, useLoading } from "@/components/ops/ui";
import {
  APPROVAL_DEMO_MS,
  archiveCutoff,
  boundsFor,
  clayTypes,
  dayHeading,
  dayOf,
  daysBetween,
  ENTRIES,
  exportSize,
  isoDay,
  LAUNCH,
  MONEY_NOTE,
  MONEY_TODAY,
  ORDER_HISTORY,
  parseDay,
  PEOPLE,
  PER_DAY,
  personByEmail,
  RANGE_PRESETS,
  spanText,
  TODAY_BY_PERSON,
  TODAY_BY_TYPE,
  TODAY_TOTAL,
  TYPE_FILTERS,
  TYPE_LABEL,
  UNUSUAL,
  type AuditEntry,
  type AuditType,
  type PersonId,
  type RangeId,
} from "@/data/audit";
import { useDismiss } from "@/lib/use-dismiss";

export type ShownEntry = AuditEntry & { added?: boolean };

/** Sample entries plus what was done on this device, newest first. */
export function useEntries(): ShownEntry[] {
  const audit = useAudit();
  return useMemo(() => {
    const today = dayOf(0).getTime();
    const added: ShownEntry[] = audit.added.map((entry) => {
      const at = new Date(entry.at);
      return { ...entry, day: Math.max(0, Math.round((today - dayOf(0, at).getTime()) / 86_400_000)), time: at.toTimeString().slice(0, 8), added: true };
    });
    // Sample entries later than now happened on the previous day.
    const clock = new Date().toTimeString().slice(0, 8);
    const sample = ENTRIES.map((entry) => (entry.day === 0 && entry.time > clock ? { ...entry, day: 1 } : entry));
    return [...added, ...sample].sort((a, b) => a.day - b.day || b.time.localeCompare(a.time));
  }, [audit.added]);
}

const SAMPLE_TODAY = ENTRIES.filter((entry) => entry.day === 0).length;
/** How much of today's sample has happened yet, 0–1, so today's counts grow through the day. */
export const todayShare = (entries: ShownEntry[]) => entries.filter((entry) => entry.day === 0 && !entry.added).length / SAMPLE_TODAY;

export const entryHref = (entry: AuditEntry) => `/admin/audit/${entry.id.toLowerCase()}`;

export function Who({ id }: { id: PersonId }) {
  const person = PEOPLE[id];
  return (
    <span className="flex items-center gap-2.5 whitespace-nowrap text-forest-deep">
      <span aria-hidden className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold text-forest-deep ${person.tone}`}>
        {id === "system" ? "SYS" : person.short.charAt(0)}
      </span>
      {person.short}
    </span>
  );
}

export function TypeBadge({ type }: { type: AuditType }) {
  const tone = clayTypes.includes(type) ? "bg-clay-wash text-clay-deep" : type === "verification" || type === "moderation" ? "bg-sage text-forest-deep" : "bg-forest/[0.06] text-forest-deep";
  return <span className={`whitespace-nowrap rounded-md px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em] ${tone}`}>{TYPE_LABEL[type]}</span>;
}

/** The menu buttons above the log. */
function Menu({ label, value, active, children }: { label: string; value: string; active: boolean; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((now) => !now)} className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-sm font-semibold ${active ? "border-forest-deep bg-forest-deep text-cream" : "border-forest/15 bg-white text-forest-deep hover:border-forest/40"}`}>
        <span className="sr-only">{label}: </span>
        {value}
        <span aria-hidden className="text-[9px]">
          ▾
        </span>
      </button>
      {open && children(close)}
    </div>
  );
}

function MenuItem({ on, label, count, onPick }: { on: boolean; label: string; count?: string; onPick: () => void }) {
  return (
    <button type="button" role="menuitemradio" aria-checked={on} onClick={onPick} className={`flex w-full items-center justify-between gap-6 rounded-lg px-3 py-2.5 text-left text-[15px] text-forest-deep hover:bg-forest/[0.05] ${on ? "bg-forest/[0.06]" : ""}`}>
      {label}
      <span className="flex items-center gap-2 font-mono text-xs text-forest/60">
        {count}
        {on && (
          <span aria-hidden className="text-clay">
            ✓
          </span>
        )}
      </span>
    </button>
  );
}

const menuBox = "absolute left-0 top-full z-30 mt-2 w-64 max-w-[calc(100vw-2.5rem)] rounded-2xl border border-forest/10 bg-white p-2 shadow-xl";

/** /admin/audit — `?q=`, `?person=`, `?type=`, `?range=` or `?from=&to=`, `?demo=loading`. Also `?order=` from search. */
export default function AuditLog() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const loading = useLoading(params.get("demo"));
  const { ready, me, lead } = useAuditMe();
  const audit = useAudit();
  const all = useEntries();
  const q = (params.get("q") ?? params.get("order") ?? "").trim();
  const personParam = params.get("person");
  const person = personParam === "me" ? me : personByEmail(personParam);
  const typeParam = params.get("type") as AuditType | null;
  const type = typeParam && TYPE_LABEL[typeParam] ? typeParam : null;
  const from = parseDay(params.get("from"));
  const to = parseDay(params.get("to"));
  const rangeParam = params.get("range") as RangeId | null;
  const range: RangeId = from || to ? "custom" : rangeParam && RANGE_PRESETS.some((preset) => preset.id === rangeParam) ? rangeParam : q ? "all" : "today";
  const bounds = boundsFor(range, new Date(), from, to);
  const [typed, setTyped] = useState(q);
  useEffect(() => setTyped(q), [q]);

  const hrefWith = useCallback(
    (changes: Record<string, string | null>) => {
      const next = new URLSearchParams(params.toString());
      next.delete("order");
      Object.entries(changes).forEach(([key, value]) => (value === null ? next.delete(key) : next.set(key, value)));
      const query = next.toString();
      return `${pathname}${query ? `?${query}` : ""}`;
    },
    [params, pathname],
  );
  const go = (changes: Record<string, string | null>) => router.replace(hrefWith(changes), { scroll: false });

  // Not a lead: only your own actions.
  const ownOnly = ready && !lead;
  const locked = ownOnly && person !== me;
  const who = ownOnly ? me : person;

  const words = q.toLowerCase();
  const history = ORDER_HISTORY[q.toUpperCase()];
  const rows = all.filter(
    (entry) =>
      entry.day >= bounds.newest &&
      entry.day <= bounds.oldest &&
      (!who || entry.who === who) &&
      (!type || entry.type === type) &&
      (!words || `${entry.id} ${entry.action} ${entry.subject} ${entry.detail} ${entry.words ?? ""} ${PEOPLE[entry.who].full}`.toLowerCase().includes(words)),
  );
  const added = audit.added.filter((entry) => dayOf(0).getTime() <= entry.at).length;
  const share0 = todayShare(all);
  const total = (() => {
    if (q) return history ? history.entries.length : rows.length;
    const days = bounds.oldest - bounds.newest + 1;
    const today = Math.round(TODAY_TOTAL * share0);
    const base = range === "today" ? today + added : Math.round(days * PER_DAY) + (bounds.newest === 0 ? today - PER_DAY + added : 0);
    const share = (who ? TODAY_BY_PERSON[who] / TODAY_TOTAL : 1) * (type ? TODAY_BY_TYPE[type] / TODAY_TOTAL : 1);
    return Math.max(rows.length, Math.round(base * share));
  })();
  const archiveNeeded = bounds.oldest > 0 && dayOf(bounds.oldest) < archiveCutoff();
  const moneyLine = type === "money" && !q ? ` · ₦${Math.round(MONEY_TODAY * (range === "today" ? share0 : (bounds.oldest - bounds.newest + 1) * 0.96)).toLocaleString("en-NG")} moved` : "";
  const countLine = `${total.toLocaleString("en-NG")} ${total === 1 ? "entry" : "entries"}${range === "today" && !q ? " today" : ""}${moneyLine}`;

  const archiveHref = `/admin/audit/archive?from=${isoDay(dayOf(bounds.oldest))}&to=${isoDay(dayOf(bounds.newest))}${q ? `&q=${encodeURIComponent(q)}` : ""}`;
  useEffect(() => {
    if (archiveNeeded) router.replace(archiveHref);
  }, [archiveNeeded, archiveHref, router]);

  const sub = history ? history.title : ownOnly ? "Showing your own actions" : "Every action by ops, creators' payout changes and the system · nobody can edit or delete an entry";
  const days = Array.from(new Set(rows.map((entry) => entry.day)));

  return (
    <OpsShell>
      <div className="mx-auto max-w-[73rem]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl text-forest-deep">Audit log</h1>
            <p className="mt-1 text-forest/70">{loading ? "Loading…" : sub}</p>
          </div>
          {ready && lead && (
            <div className="flex flex-wrap gap-2.5">
              <Link href="/admin/audit/personal-data" className={`${btn.ghost} py-2 text-sm`}>
                Who opened personal data
              </Link>
              <Link href="/admin/audit/export" className={`${audit.request && !audit.request.downloadedAt ? btn.dark : btn.ghost} py-2 text-sm`}>
                Export for an audit
              </Link>
            </div>
          )}
        </div>

        {locked ? (
          <Locked asked={audit.accessAsked} ask={() => audit.set((now) => ({ ...now, accessAsked: Date.now() }))} />
        ) : (
          <>
            {lead && audit.ready && audit.request && !audit.request.downloadedAt && <RequestCard request={audit.request} />}
            {lead && audit.ready && me !== UNUSUAL.who && !audit.paused && !audit.explained && !q && (range === "today" || range === "yesterday") && (
              <div className="mt-5">
                <Callout>
                  <strong className="font-semibold text-clay-deep">Flagged last night:</strong> {UNUSUAL.title}.{" "}
                  <Link href={`/admin/audit/flags/${UNUSUAL.slug}`} className="font-semibold text-forest-deep underline underline-offset-2">
                    Review
                  </Link>
                </Callout>
              </div>
            )}

            <div className="relative mt-5 flex flex-wrap items-center gap-2.5">
              <form
                role="search"
                onSubmit={(event) => {
                  event.preventDefault();
                  go({ q: typed.trim() || null, range: null, from: null, to: null });
                }}
                className="relative w-full sm:w-[19rem]"
              >
                <label htmlFor="audit-search" className="sr-only">
                  Search the log
                </label>
                <span aria-hidden className="absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full border-2 border-forest/40" />
                <input id="audit-search" value={typed} onChange={(event) => setTyped(event.target.value)} placeholder="Order, case, creator, buyer or setting" className={`w-full rounded-xl border bg-white py-2.5 pl-10 pr-9 text-sm text-forest-deep placeholder:text-forest/45 ${q ? "border-forest-deep" : "border-forest/15"}`} />
                {typed && (
                  <button
                    type="button"
                    onClick={() => {
                      setTyped("");
                      go({ q: null, range: null });
                    }}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-forest/50 hover:text-forest-deep"
                  >
                    ✕
                  </button>
                )}
              </form>
              {!history && (
                <>
                  {!ownOnly && (
                    <Menu label="Person" value={person ? PEOPLE[person].short : "Anyone"} active={Boolean(person)}>
                      {(close) => (
                        <div role="menu" aria-label="Person" className={menuBox}>
                          <MenuItem on={!person} label="Anyone" count={String(Math.round(TODAY_TOTAL * share0))} onPick={() => {
                close();
                go({ person: null });
              }} />
                          {(["chidinma", "tunde", "amaka", "system"] as PersonId[]).map((id) => (
                            <MenuItem key={id} on={person === id} label={PEOPLE[id].short} count={String(Math.round(TODAY_BY_PERSON[id] * share0))} onPick={() => {
                close();
                go({ person: PEOPLE[id].email });
              }} />
                          ))}
                        </div>
                      )}
                    </Menu>
                  )}
                  <Menu label="Type" value={type ? (TYPE_FILTERS.find((item) => item.id === type)?.label ?? "") : "All types"} active={Boolean(type)}>
                    {(close) => (
                      <div role="menu" aria-label="Type" className={menuBox}>
                        <MenuItem on={!type} label="All types" count={String(Math.round(TODAY_TOTAL * share0))} onPick={() => {
                close();
                go({ type: null });
              }} />
                        {TYPE_FILTERS.map((item) => (
                          <MenuItem key={item.id} on={type === item.id} label={item.label} count={String(Math.round(TODAY_BY_TYPE[item.id] * share0))} onPick={() => {
                close();
                go({ type: item.id });
              }} />
                        ))}
                      </div>
                    )}
                  </Menu>
                  <RangeMenu range={range} label={bounds.label} from={from} to={to} go={go} />
                </>
              )}
              <p className="ml-auto text-sm text-forest/70" role="status">
                {loading ? "" : countLine}
              </p>
            </div>

            {loading ? (
              <div className={`${opsCard} relative mt-4 overflow-x-auto`}>
                <table className="w-full min-w-[60rem]">
                  <tbody>
                    <SkeletonRows columns={6} rows={8} />
                  </tbody>
                </table>
              </div>
            ) : history ? (
              <OrderHistory entries={history.entries} />
            ) : rows.length === 0 && range === "today" && !q && !type && (!who || who === me) ? (
              <section className={`${opsCard} mt-4 p-8`}>
                <h2 className="font-display text-2xl text-forest-deep">Nothing logged yet today</h2>
                <p className="mt-1 text-forest/70">The first shift starts at 07:30. Overnight, only the system acts — and it hasn&apos;t needed to.</p>
                <button type="button" onClick={() => go({ range: "yesterday" })} className={`${btn.dark} mt-4`}>
                  See yesterday
                </button>
              </section>
            ) : rows.length === 0 ? (
              <NoResults q={q} clear={() => {
                  setTyped("");
                  go({ q: null, range: null, person: null, type: null, from: null, to: null });
                }} />
            ) : (
              <div className={`${opsCard} relative mt-4 overflow-x-auto`}>
                <table className="w-full min-w-[62rem] text-left text-[15px]">
                  <caption className="sr-only">Audit entries</caption>
                  {days.map((day) => (
                    <tbody key={day}>
                      <tr className="bg-sand/50">
                        <th colSpan={6} scope="colgroup" className={`${monoLabel} px-4 py-3 text-forest-deep`}>
                          {dayHeading(day)}
                        </th>
                      </tr>
                      {rows
                        .filter((entry) => entry.day === day)
                        .map((entry) => (
                          <tr key={entry.id} className={`border-t border-forest/10 hover:bg-forest/[0.02] ${entry.undone ? "text-forest/50" : ""}`}>
                            <td className="w-28 py-3 pl-4 font-mono text-[13px] text-forest/70">{entry.time}</td>
                            <td className="w-44 py-3 pr-4">
                              <Who id={entry.who} />
                            </td>
                            <td className="py-3 pr-4">
                              <Link href={entryHref(entry)} className={`font-semibold hover:underline ${entry.undone ? "text-forest/50 line-through" : "text-forest-deep"}`}>
                                {entry.action}
                                {entry.undone && <span className="sr-only"> (undone)</span>}
                              </Link>
                            </td>
                            <td className="py-3 pr-4 text-forest-deep">{entry.subject}</td>
                            <td className="py-3 pr-4 text-sm text-forest/75">{entry.detail}</td>
                            <td className="w-40 py-3 pr-4">
                              <TypeBadge type={entry.type} />
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  ))}
                </table>
              </div>
            )}
            {!loading && type === "money" && rows.length > 0 && (
              <div className="mt-4">
                <Callout>{MONEY_NOTE}</Callout>
              </div>
            )}
            {!loading && rows.some((entry) => entry.type === "undo") && (
              <div className="mt-4">
                <Callout tone="green">Undo is only offered for 10 seconds, and only before anyone was told. The crossed-out entry shows what was undone — it&apos;s still there.</Callout>
              </div>
            )}
            {!loading && !history && rows.length > 0 && (
              <p className="mt-3 flex flex-wrap justify-between gap-2 text-sm text-forest/70">
                <span>{rows.length < total ? `Showing the latest ${rows.length} of ${total.toLocaleString("en-NG")} · click any entry for the full record` : "Click any entry for the full record"}</span>
                <span>Kept for 6 years · times in WAT</span>
              </p>
            )}
          </>
        )}
      </div>
    </OpsShell>
  );
}

function Locked({ asked, ask }: { asked: number | null; ask: () => void }) {
  return (
    <section className={`${opsCard} mt-5 flex flex-col gap-6 p-8 sm:flex-row sm:items-center`}>
      <span aria-hidden className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-sand">
        <svg viewBox="0 0 24 24" className="h-10 w-10 text-forest/40" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="5" y="11" width="14" height="10" rx="2" />
          <path d="M8 11V8a4 4 0 0 1 8 0v3" />
        </svg>
      </span>
      <div>
        <h2 className="font-display text-2xl text-forest-deep">The full log is for ops leads</h2>
        <p className="mt-1 text-forest/70">You can see everything you&apos;ve done yourself. To see someone else&apos;s actions — for a handover or a complaint — ask a lead.</p>
        <p className="mt-4 flex flex-wrap gap-2">
          <Link href="/admin/audit?person=me" className={btn.dark}>
            See my actions
          </Link>
          {asked ? (
            <span className="rounded-xl bg-sage/60 px-4 py-2.5 text-sm text-forest-deep">✓ Asked Tunde B. and Amaka E.</span>
          ) : (
            <button
              type="button"
              onClick={() => {
                ask();
                opsToast("Asked Tunde B. and Amaka E. for access — you'll get a notification");
              }}
              className={btn.ghost}
            >
              Ask a lead for access
            </button>
          )}
        </p>
      </div>
    </section>
  );
}

function NoResults({ q, clear }: { q: string; clear: () => void }) {
  const orderLike = /^ft-?\d+$/i.test(q);
  return (
    <section className={`${opsCard} mt-4 flex flex-col gap-6 p-8 sm:flex-row sm:items-center`}>
      <span aria-hidden className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-sand">
        <span className="h-10 w-10 rounded-full border-4 border-forest/30" />
      </span>
      <div>
        <h2 className="font-display text-2xl text-forest-deep">{q ? `No entries for “${q}”` : "No entries match"}</h2>
        <p className="mt-1 text-forest/70">
          {orderLike && !/^FT-\d{5}$/i.test(q) ? "Order numbers are FT- and five digits. " : ""}
          {q ? "Searched all time, everyone, every type." : "Try another person, type or date."} Entries older than a year are in the archive.
        </p>
        <p className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={clear} className={btn.ghost}>
            Clear search
          </button>
          <Link href={`/admin/audit/archive${q ? `?q=${encodeURIComponent(q)}` : ""}`} className={btn.ghost}>
            Search the archive
          </Link>
        </p>
      </div>
    </section>
  );
}

function OrderHistory({ entries }: { entries: (typeof ORDER_HISTORY)[string]["entries"] }) {
  const tone = { buyer: "bg-clay-wash text-clay-deep", creator: "bg-sage text-forest-deep", system: "bg-forest/[0.06] text-forest-deep", ops: "bg-clay-wash text-clay-deep" } as const;
  return (
    <ol className={`${opsCard} mt-4 divide-y divide-forest/10 px-4`}>
      {entries.map((entry) => (
        <li key={`${entry.when}-${entry.text}`} className="grid grid-cols-[6.5rem_6rem_1fr] items-center gap-3 py-3 text-[15px] sm:grid-cols-[9rem_9rem_1fr]">
          <span className="font-mono text-[13px] text-forest/70">{entry.when}</span>
          <span>
            <span className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em] ${tone[entry.by]}`}>{entry.by}</span>
          </span>
          <span className="text-forest-deep">
            <strong className="font-semibold">{entry.who}</strong> {entry.text}
          </span>
        </li>
      ))}
    </ol>
  );
}

function RequestCard({ request }: { request: ExportRequest }) {
  const audit = useAudit();
  const { me } = useAuditMe();
  const approver = PEOPLE[request.approver].short;
  const span = spanText(parseDay(request.from)!, parseDay(request.to)!);
  const year = parseDay(request.to)!.getFullYear();
  const what = request.sections.join(", ");

  // Demo: the other lead approves a few seconds after asking.
  useEffect(() => {
    if (request.approvedAt) return;
    const wait = Math.max(0, request.at + APPROVAL_DEMO_MS - Date.now());
    const timer = window.setTimeout(() => {
      auditStore.update((now) => (now.request && !now.request.approvedAt ? { ...now, request: { ...now.request, approvedAt: Date.now() } } : now));
      opsToast("Export approved — ready to download");
    }, wait);
    return () => window.clearTimeout(timer);
  }, [request.at, request.approvedAt]);

  const clock = (at: number) => new Date(at).toTimeString().slice(0, 5);
  if (!request.approvedAt) {
    return (
      <section className={`${opsCard} mt-5 p-5`} aria-label="Export request">
        <div className="flex flex-wrap items-start gap-4">
          <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-clay-wash text-xl">
            ⏳
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-lg text-forest-deep">Export waiting for {approver} to approve</h2>
            <p className="text-sm text-forest/70">
              Requested by {request.by === me ? "you" : PEOPLE[request.by].short} at {clock(request.at)} · {span} · {what} · {request.entries.toLocaleString("en-NG")} entries
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              audit.set((now) => ({ ...now, request: null }));
              opsToast("Export request cancelled");
            }}
            className={`${btn.ghost} py-2 text-sm`}
          >
            Cancel request
          </button>
        </div>
        <p className="mt-4 border-t border-forest/10 pt-3 text-forest-deep">
          <strong className="font-semibold">Your reason:</strong> {request.reason}
        </p>
      </section>
    );
  }
  return (
    <section className={`${opsCard} mt-5 p-5`} aria-label="Export ready">
      <div className="flex flex-wrap items-center gap-4">
        <span aria-hidden className="flex h-16 w-14 shrink-0 items-center justify-center rounded-lg border border-forest/10 bg-sand/60 font-semibold text-forest-deep">
          CSV
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-lg text-forest-deep">
            FITS audit log · {span} {year}
          </h2>
          <p className="text-sm text-forest/70">
            Approved by {approver} at {clock(request.approvedAt)} · {request.entries.toLocaleString("en-NG")} entries · {exportSize(request.entries)} · checksum 9f2c…a71e
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              audit.set((now) => ({ ...now, request: now.request ? { ...now.request, downloadedAt: Date.now() } : null }));
              if (me) audit.log(me, "Downloaded audit export", `${span} ${year}`, `${request.entries.toLocaleString("en-NG")} entries · approved by ${approver}`, "settings");
              opsToast("Downloaded — that's now an entry in this log");
            }}
            className={`${btn.dark} py-2 text-sm`}
          >
            Download
          </button>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(`${window.location.origin}/admin/audit/export/once-${request.at.toString(36)}`).catch(() => undefined);
              opsToast("One-time link copied — it works once, for 48 hours");
            }}
            className={`${btn.ghost} py-2 text-sm`}
          >
            Copy one-time link
          </button>
        </div>
      </div>
      <p className="mt-4 border-t border-forest/10 pt-3 text-sm text-forest/70">The link works once and expires in 48 hours. Downloading it adds an entry to this log.</p>
    </section>
  );
}

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Presets on the left, two months on the right; pick a start, then an end. */
function RangeMenu({ range, label, from, to, go }: { range: RangeId; label: string; from: Date | null; to: Date | null; go: (changes: Record<string, string | null>) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const today = dayOf(0);
  const [start, setStart] = useState<Date | null>(from);
  const [end, setEnd] = useState<Date | null>(to);
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth() - 1, 1));
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  function pick(day: Date) {
    if (!start || end) {
      setStart(day);
      setEnd(null);
    } else if (day < start) {
      setEnd(start);
      setStart(day);
    } else setEnd(day);
  }
  const months = [month, new Date(month.getFullYear(), month.getMonth() + 1, 1)];
  const inRange = (day: Date) => start && end && day >= start && day <= end;
  return (
    <div ref={ref} className="sm:relative">
      <button type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((now) => !now)} className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-sm font-semibold ${range !== "today" ? "border-forest-deep bg-forest-deep text-cream" : "border-forest/15 bg-white text-forest-deep hover:border-forest/40"}`}>
        <span className="sr-only">Dates: </span>
        {label}
        <span aria-hidden className="text-[9px]">
          ▾
        </span>
      </button>
      {open && (
        <div role="dialog" aria-label="Dates" className="absolute left-0 top-full z-30 mt-2 flex w-[41rem] max-w-[calc(100vw-2.5rem)] flex-col gap-4 rounded-2xl border border-forest/10 bg-white p-4 shadow-xl sm:-left-40 sm:flex-row">
          <ul className="flex shrink-0 flex-wrap gap-1 sm:w-36 sm:flex-col">
            {RANGE_PRESETS.map((preset) => (
              <li key={preset.id}>
                <button
                  type="button"
                  onClick={() => {
                    close();
                    go({ range: preset.id === "today" ? null : preset.id, from: null, to: null });
                  }}
                  aria-pressed={range === preset.id}
                  className={`w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-forest-deep hover:bg-forest/[0.05] ${range === preset.id ? "bg-forest/[0.06]" : ""}`}
                >
                  {preset.label}
                </button>
              </li>
            ))}
            <li className={`rounded-lg px-3 py-2 text-sm font-semibold text-forest-deep ${range === "custom" ? "bg-forest/[0.06]" : ""}`}>Choose dates</li>
          </ul>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between">
              <button type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} aria-label="Earlier months" className="rounded-lg px-2 py-1 text-forest-deep hover:bg-forest/[0.05]">
                ‹
              </button>
              <button type="button" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} disabled={months[1] >= new Date(today.getFullYear(), today.getMonth(), 1)} aria-label="Later months" className="rounded-lg px-2 py-1 text-forest-deep hover:bg-forest/[0.05] disabled:opacity-30">
                ›
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {months.map((first, index) => {
                const lead = (first.getDay() + 6) % 7;
                const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
                return (
                  <div key={first.toISOString()} className={index ? "hidden sm:block" : ""}>
                    <p className="text-center font-display text-forest-deep">
                      {MONTH_NAMES[first.getMonth()]} {first.getFullYear()}
                    </p>
                    <div className="mt-2 grid grid-cols-7 text-center text-sm">
                      {["M", "T", "W", "T", "F", "S", "S"].map((letter, at) => (
                        <span key={at} aria-hidden className="pb-1 font-mono text-[10px] text-forest/50">
                          {letter}
                        </span>
                      ))}
                      {Array.from({ length: lead }, (_, at) => (
                        <span key={`gap-${at}`} />
                      ))}
                      {Array.from({ length: count }, (_, at) => {
                        const day = new Date(first.getFullYear(), first.getMonth(), at + 1);
                        const ends = (start && day.getTime() === start.getTime()) || (end && day.getTime() === end.getTime());
                        const future = day > today;
                        return (
                          <button
                            key={at}
                            type="button"
                            disabled={future}
                            onClick={() => pick(day)}
                            aria-label={`${day.getDate()} ${MONTH_NAMES[day.getMonth()]}${day < LAUNCH ? ", before launch" : ""}`}
                            aria-pressed={Boolean(ends || inRange(day))}
                            className={`my-0.5 h-8 text-sm disabled:opacity-25 ${ends ? "rounded-full bg-forest-deep font-semibold text-cream" : inRange(day) ? "bg-sage font-semibold text-forest-deep" : "rounded-full text-forest-deep hover:bg-forest/[0.06]"}`}
                          >
                            {day.getDate()}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-forest/10 pt-3">
              <p className="text-sm text-forest/70">{start && end ? `${spanText(start, end)} · ${daysBetween(start, end)} days` : start ? "Now pick the last day" : "Pick the first day"}</p>
              <div className="flex gap-2">
                <button type="button" onClick={close} className={`${btn.ghost} py-2 text-sm`}>
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!start}
                  onClick={() => {
                    close();
                    go({ range: null, from: isoDay(start!), to: isoDay(end ?? start!) });
                  }}
                  className={`${btn.clay} py-2 text-sm`}
                >
                  Apply
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
