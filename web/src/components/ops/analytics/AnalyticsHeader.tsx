"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useRef, useState, type ReactNode } from "react";

import { opsToast } from "@/components/ops/OpsShell";
import { useMe } from "@/components/ops/disputes/DisputeCase";
import { useAnalytics } from "@/components/ops/analytics/useAnalytics";
import { btn, monoLabel } from "@/components/ops/ui";
import { DEFAULT_RANGE, EXPORT_DEFAULT, EXPORT_SECTIONS, FORMAT_LABEL, isoDay, parseDay, RANGE_MENU, rangeFor, rangeText, type ExportFormat, type Range, type RangeKey } from "@/data/analytics";
import { useDismiss } from "@/lib/use-dismiss";

/** The range in the address: `?range=`, or `?from=&to=` for chosen dates. */
export function useRange() {
  const params = useSearchParams();
  const pathname = usePathname();
  const raw = params.get("range") as RangeKey | null;
  const from = parseDay(params.get("from"));
  const to = parseDay(params.get("to"));
  const key: RangeKey = from || to ? "custom" : raw && (RANGE_MENU.includes(raw) || raw === "custom") ? raw : DEFAULT_RANGE;
  const range = rangeFor(key, new Date(), from, to);
  /** This page (or another) with some parameters changed; null removes one. */
  const hrefWith = useCallback(
    (changes: Record<string, string | null>, path = pathname) => {
      const next = new URLSearchParams(params.toString());
      Object.entries(changes).forEach(([name, value]) => (value === null ? next.delete(name) : next.set(name, value)));
      const query = next.toString();
      return `${path}${query ? `?${query}` : ""}`;
    },
    [params, pathname],
  );
  return { range, params, hrefWith };
}

/** Range, compare, export and schedule, along the top of every analytics page. */
export function AnalyticsHeader({ title, sub, crumbs, lead, compare, showRange = true, staticRange, active, exportScope }: { title: ReactNode; sub: ReactNode; crumbs?: { label: string; href: string }[]; lead?: ReactNode; compare?: boolean; showRange?: boolean; staticRange?: string; active?: "schedule"; exportScope?: string }) {
  const router = useRouter();
  const { range, params, hrefWith } = useRange();
  const compareOn = params.get("compare") === "1";
  const exporting = params.get("export") === "open";
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex min-w-0 items-center gap-4">
        {lead}
        <div className="min-w-0">
          {crumbs && (
            <nav aria-label="Breadcrumb" className="text-sm text-forest/70">
              {crumbs.map((crumb) => (
                <span key={crumb.href}>
                  <Link href={crumb.href} className="hover:text-forest-deep hover:underline">
                    {crumb.label}
                  </Link>{" "}
                  /{" "}
                </span>
              ))}
            </nav>
          )}
          <h1 className="font-display text-3xl text-forest-deep">{title}</h1>
          <div className="mt-1 text-forest/70">{sub}</div>
        </div>
      </div>
      <div className="relative flex flex-wrap items-center gap-2.5">
        {staticRange ? (
          <span className="rounded-xl border border-forest/15 bg-white px-3.5 py-2.5 text-sm text-forest-deep">{staticRange}</span>
        ) : (
          showRange && <RangeMenu range={range} hrefWith={hrefWith} />
        )}
        {compare && (
          <button
            type="button"
            role="switch"
            aria-checked={compareOn}
            onClick={() => router.replace(hrefWith({ compare: compareOn ? null : "1" }), { scroll: false })}
            className="flex items-center gap-2.5 rounded-xl border border-forest/15 bg-white px-3 py-2.5 text-sm font-semibold text-forest-deep hover:border-forest/40"
          >
            <span aria-hidden className={`relative h-5 w-8 rounded-full transition-colors ${compareOn ? "bg-forest-deep" : "bg-forest/20"}`}>
              <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${compareOn ? "left-3.5" : "left-0.5"}`} />
            </span>
            Compare
          </button>
        )}
        <Link href={hrefWith({ export: exporting ? null : "open" })} replace scroll={false} className={`${btn.ghost} py-2 text-sm`} aria-expanded={exporting}>
          Export
        </Link>
        <Link href={hrefWith({ export: null, edit: null }, "/admin/analytics/schedule")} className={`${active === "schedule" ? btn.dark : btn.ghost} py-2 text-sm`} aria-current={active === "schedule" ? "page" : undefined}>
          Schedule
        </Link>
        {exporting && <ExportDialog range={range} scope={exportScope} close={() => router.replace(hrefWith({ export: null }), { scroll: false })} done={() => router.replace(hrefWith({ export: "ready" }), { scroll: false })} />}
      </div>
    </div>
  );
}

function RangeMenu({ range, hrefWith }: { range: Range; hrefWith: (changes: Record<string, string | null>) => string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [from, setFrom] = useState(isoDay(range.start));
  const [to, setTo] = useState(isoDay(range.end));
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => {
    setOpen(false);
    setChoosing(false);
  }, []);
  useDismiss(ref, open, close);
  const now = new Date();
  function pick(key: RangeKey) {
    close();
    router.replace(hrefWith({ range: key === DEFAULT_RANGE ? null : key, from: null, to: null, export: null }), { scroll: false });
  }
  function apply() {
    if (!from || !to) return;
    close();
    router.replace(hrefWith({ range: null, from, to, export: null }), { scroll: false });
  }
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((value) => !value)} className="flex items-center gap-3 rounded-xl border border-forest/15 bg-white px-3.5 py-2.5 text-sm text-forest-deep hover:border-forest/40">
        <span className="sr-only">Dates: </span>
        {rangeText(range)}
        <span aria-hidden className="text-[10px] text-forest/60">
          ▾
        </span>
      </button>
      {open && (
        <div role="menu" aria-label="Dates" className="absolute left-0 top-full z-30 mt-2 w-[19rem] max-w-[calc(100vw-2.5rem)] rounded-2xl border border-forest/10 bg-white p-2 shadow-xl sm:left-auto sm:right-0">
          {RANGE_MENU.map((key) => {
            const option = rangeFor(key, now);
            const on = range.key === key;
            return (
              <button key={key} type="button" role="menuitemradio" aria-checked={on} onClick={() => pick(key)} className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-[15px] text-forest-deep hover:bg-forest/[0.05] ${on ? "bg-forest/[0.06] font-semibold" : ""}`}>
                {option.label}
                <span className="flex items-center gap-2 text-sm font-normal text-forest/60">
                  {option.hint}
                  {on && (
                    <span aria-hidden className="text-clay">
                      ✓
                    </span>
                  )}
                </span>
              </button>
            );
          })}
          <div className="mt-1 border-t border-forest/10 px-3 pb-1 pt-3">
            {choosing ? (
              <div className="space-y-2">
                <label className="flex items-center justify-between gap-3 text-sm text-forest-deep">
                  From
                  <input type="date" value={from} max={to} onChange={(event) => setFrom(event.target.value)} className="rounded-lg border border-forest/20 px-2 py-1.5" />
                </label>
                <label className="flex items-center justify-between gap-3 text-sm text-forest-deep">
                  To
                  <input type="date" value={to} min={from} onChange={(event) => setTo(event.target.value)} className="rounded-lg border border-forest/20 px-2 py-1.5" />
                </label>
                <button type="button" onClick={apply} disabled={!from || !to} className={`${btn.dark} w-full py-2 text-sm`}>
                  Show these dates
                </button>
              </div>
            ) : (
              <button type="button" role="menuitem" onClick={() => setChoosing(true)} className="font-semibold text-clay-deep hover:underline">
                Choose dates…
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ExportDialog({ range, scope, close, done }: { range: Range; scope?: string; close: () => void; done: () => void }) {
  const me = useMe();
  const analytics = useAnalytics();
  const [sections, setSections] = useState<string[]>(scope ? ["overview"] : EXPORT_DEFAULT);
  const [format, setFormat] = useState<ExportFormat>("pdf");
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(ref, true, close);
  const options = scope ? [{ key: "overview", label: `${scope} — figures and chart` }, ...EXPORT_SECTIONS.filter((section) => section.key === "sales" || section.key === "creators")] : EXPORT_SECTIONS;
  function submit() {
    analytics.addExport({ at: Date.now(), by: me, sections, format, range: rangeText(range), start: range.start.getTime(), end: range.end.getTime() });
    opsToast("Report downloaded");
    done();
  }
  return (
    <div ref={ref} role="dialog" aria-modal="false" aria-labelledby="export-title" className="absolute right-0 top-full z-30 mt-2 w-[29rem] max-w-[calc(100vw-2.5rem)] rounded-2xl border border-forest/10 bg-white p-5 shadow-xl sm:p-6">
      <h2 id="export-title" className="font-display text-xl text-forest-deep">
        Export a report
      </h2>
      <p className="text-sm text-forest/70">{rangeText(range)}</p>
      <fieldset className="mt-4">
        <legend className={monoLabel}>What to include</legend>
        <div className="mt-2 space-y-1">
          {options.map((option) => (
            <label key={option.key} className="flex cursor-pointer items-center gap-3 py-1 text-[15px] text-forest-deep">
              <input type="checkbox" checked={sections.includes(option.key)} onChange={() => setSections((now) => (now.includes(option.key) ? now.filter((key) => key !== option.key) : [...now, option.key]))} className="h-5 w-5 accent-forest-deep" />
              {option.label}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="mt-4">
        <legend className={monoLabel}>Format</legend>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {(Object.keys(FORMAT_LABEL) as ExportFormat[]).map((key) => (
            <label key={key} className={`flex cursor-pointer items-center justify-center rounded-xl border px-2 py-2.5 text-sm font-semibold ${format === key ? "border-forest-deep bg-forest-deep text-cream" : "border-forest/20 text-forest-deep hover:border-forest/50"}`}>
              <input type="radio" name="format" value={key} checked={format === key} onChange={() => setFormat(key)} className="sr-only" />
              {FORMAT_LABEL[key]}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="mt-4 text-sm text-forest/70">Buyer names and contact details are never included — counts only.</p>
      {!sections.length && (
        <p className="mt-2 text-sm text-clay-deep" role="alert">
          Pick at least one section.
        </p>
      )}
      <div className="mt-4 flex gap-2">
        <button type="button" onClick={submit} disabled={!sections.length} className={`${btn.clay} py-2 text-sm`}>
          Export
        </button>
        <button type="button" onClick={close} className={`${btn.ghost} py-2 text-sm`}>
          Cancel
        </button>
      </div>
    </div>
  );
}
