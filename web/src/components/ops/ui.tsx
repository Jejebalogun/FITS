"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

// Pieces every ops queue shares.

export const monoLabel = "font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-forest/55";
export const opsCard = "rounded-2xl border border-forest/10 bg-white";
export const btn = {
  dark: "inline-flex items-center justify-center gap-2 rounded-xl bg-forest-deep px-4 py-2.5 font-semibold text-cream hover:bg-forest disabled:cursor-not-allowed disabled:bg-clay-soft/60",
  clay: "inline-flex items-center justify-center gap-2 rounded-xl bg-clay px-4 py-2.5 font-semibold text-cream hover:bg-clay-deep disabled:cursor-not-allowed disabled:opacity-50",
  ghost: "inline-flex items-center justify-center gap-2 rounded-xl border border-forest/20 bg-white px-4 py-2.5 font-semibold text-forest-deep hover:border-forest/50 disabled:cursor-not-allowed disabled:opacity-50",
  danger: "inline-flex items-center justify-center gap-2 rounded-xl border border-clay/50 bg-clay-wash/40 px-4 py-2.5 font-semibold text-clay-deep hover:border-clay disabled:cursor-not-allowed disabled:opacity-50",
};

export function Avatar({ src, size = 38 }: { src: string; size?: number }) {
  return <Image src={src} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />;
}

export function Initial({ name, size = 36, tone = "bg-moss" }: { name: string; size?: number; tone?: string }) {
  return (
    <span aria-hidden className={`flex shrink-0 items-center justify-center rounded-full font-semibold text-forest-deep ${tone}`} style={{ width: size, height: size }}>
      {name.charAt(0)}
    </span>
  );
}

export function Badge({ children, tone = "green" }: { children: ReactNode; tone?: "green" | "clay" | "plain" }) {
  const look = tone === "clay" ? "bg-clay-wash text-clay-deep" : tone === "plain" ? "bg-forest/[0.06] text-forest-deep" : "bg-sage text-forest-deep";
  return <span className={`whitespace-nowrap rounded-md px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em] ${look}`}>{children}</span>;
}

export function Kbd({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return <kbd className={`inline-flex h-5 min-w-5 items-center justify-center rounded border px-1 font-mono text-[10px] ${light ? "border-cream/40 text-cream" : "border-forest/25 text-forest/70"}`}>{children}</kbd>;
}

export type Row = { label: string; value: string; tone?: "ok" | "flag" };

/** Label on the left, fact on the right; flagged ones in clay. */
export function Rows({ rows }: { rows: Row[] }) {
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

/** A ticked list someone works through; flags show "!" until ticked. */
export function TickList({ title, items, ticks, flags = [], onToggle, disabled = false }: { title: string; items: { key: string; label: string }[]; ticks: string[]; flags?: string[]; onToggle: (key: string) => void; disabled?: boolean }) {
  return (
    <section className={`${opsCard} p-5`}>
      <h2 className={monoLabel}>{title}</h2>
      <ul className="mt-3 space-y-2">
        {items.map((item) => {
          const on = ticks.includes(item.key);
          const flag = !on && flags.includes(item.key);
          return (
            <li key={item.key}>
              <label className={`flex cursor-pointer items-center gap-3 ${flag ? "text-clay-deep" : "text-forest-deep"}`}>
                <input type="checkbox" checked={on} disabled={disabled} onChange={() => onToggle(item.key)} className="peer sr-only" />
                <span aria-hidden className={`flex h-5 w-5 shrink-0 items-center justify-center rounded text-xs font-bold peer-focus-visible:ring-2 peer-focus-visible:ring-forest ${on ? "bg-forest-deep text-cream" : flag ? "bg-clay text-cream" : "border border-forest/25 bg-white"}`}>
                  {on ? "✓" : flag ? "!" : ""}
                </span>
                {item.label}
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function Happens({ title = "What happens", items }: { title?: string; items: string[] }) {
  return (
    <section className={`${opsCard} p-5`}>
      <h2 className={monoLabel}>{title}</h2>
      <ul className="mt-3 space-y-2 text-forest-deep">
        {items.map((item) => (
          <li key={item} className="flex gap-2">
            <span aria-hidden className="text-forest/50">
              ·
            </span>
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Callout({ children, tone = "clay" }: { children: ReactNode; tone?: "clay" | "green" }) {
  return <div className={`rounded-2xl border px-4 py-3 text-sm text-forest/80 ${tone === "clay" ? "border-clay/40 bg-clay-wash/60" : "border-moss/60 bg-sage/60"}`}>{children}</div>;
}

/** Ticked boxes laid out as cards: send-back reasons, ask-for-info items. */
export function PickCards({ options, picked, onToggle, columns = 2 }: { options: { key: string; label: string }[]; picked: string[]; onToggle: (key: string) => void; columns?: 1 | 2 }) {
  return (
    <div className={`grid gap-2.5 ${columns === 2 ? "sm:grid-cols-2" : ""}`}>
      {options.map((option) => {
        const on = picked.includes(option.key);
        return (
          <label key={option.key} className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 bg-white px-4 py-3 font-semibold text-forest-deep ${on ? "border-clay" : "border-forest/10 hover:border-forest/30"}`}>
            <input type="checkbox" checked={on} onChange={() => onToggle(option.key)} className="peer sr-only" />
            <span aria-hidden className={`flex h-5 w-5 shrink-0 items-center justify-center rounded text-xs peer-focus-visible:ring-2 peer-focus-visible:ring-forest ${on ? "bg-forest-deep text-cream" : "border border-forest/25"}`}>
              {on && "✓"}
            </span>
            {option.label}
          </label>
        );
      })}
    </div>
  );
}

/** One-of choice laid out as cards, with an optional tag on the right. */
export function RadioCards({ name, options, value, onChange }: { name: string; options: { key: string; label: string; line?: string; tag?: { text: string; tone: "green" | "clay" } }[]; value: string | null; onChange: (key: string) => void }) {
  return (
    <div className="space-y-2.5">
      {options.map((item) => {
        const on = value === item.key;
        return (
          <label key={item.key} className={`flex cursor-pointer items-center gap-4 rounded-xl border-2 bg-white px-4 py-3 ${on ? "border-clay" : "border-forest/10 hover:border-forest/30"}`}>
            <input type="radio" name={name} checked={on} onChange={() => onChange(item.key)} className="peer sr-only" />
            <span aria-hidden className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 peer-focus-visible:ring-2 peer-focus-visible:ring-forest ${on ? "border-clay" : "border-forest/30"}`}>
              {on && <span className="h-2.5 w-2.5 rounded-full bg-clay" />}
            </span>
            <span className="flex-1">
              <span className="block font-semibold text-forest-deep">{item.label}</span>
              {item.line && <span className="block text-sm text-forest/65">{item.line}</span>}
            </span>
            {item.tag && <span className={`font-mono text-[11px] font-bold uppercase tracking-[0.1em] ${item.tag.tone === "clay" ? "text-clay" : "text-forest-deep"}`}>{item.tag.text}</span>}
          </label>
        );
      })}
    </div>
  );
}

/** Filter tabs over a queue, as links so the filter survives a reload. */
/** Link tabs over `?show=`. The first tab is the plain page unless `firstIsAll` is false. */
export function FilterTabs<T extends string>({ base, tabs, active, firstIsAll = true }: { base: string; tabs: { id: T; label: string; count?: number }[]; active: T; firstIsAll?: boolean }) {
  return (
    <div role="tablist" aria-label="Show" className="flex flex-wrap gap-2">
      {tabs.map((tab, index) => (
        <Link
          key={tab.id}
          role="tab"
          aria-selected={active === tab.id}
          href={index === 0 && firstIsAll ? base : `${base}?show=${tab.id}`}
          replace
          className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${active === tab.id ? "bg-forest-deep text-cream" : "border border-forest/15 bg-white text-forest-deep hover:border-forest/40"}`}
        >
          {tab.label}
          {tab.count !== undefined && ` ${tab.count}`}
        </Link>
      ))}
    </div>
  );
}

/** The big tick and two ways on, when a queue is empty. */
export function AllClear({ title, line, actions }: { title: string; line: string; actions: { label: string; href: string; dark?: boolean }[] }) {
  return (
    <section className={`${opsCard} mt-4 flex flex-col gap-6 p-8 sm:flex-row sm:items-center`}>
      <span aria-hidden className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full bg-sage text-5xl text-forest-deep">
        ✓
      </span>
      <div>
        <h2 className="font-display text-2xl text-forest-deep">{title}</h2>
        <p className="mt-1 text-forest/70">{line}</p>
        <p className="mt-4 flex flex-wrap gap-2">
          {actions.map((action) => (
            <Link key={action.label} href={action.href} className={action.dark ? btn.dark : btn.ghost}>
              {action.label}
            </Link>
          ))}
        </p>
      </div>
    </section>
  );
}

/** Half a second of placeholder rows, like a real fetch; `?demo=loading` keeps it. */
export function useLoading(demo: string | null) {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (demo === "loading") return;
    const timer = window.setTimeout(() => setLoading(false), 450);
    return () => window.clearTimeout(timer);
  }, [demo]);
  return loading || demo === "loading";
}

export function SkeletonRows({ columns, rows = 7 }: { columns: number; rows?: number }) {
  return (
    <>
      {Array.from({ length: rows }, (_, index) => (
        <tr key={index} className="border-t border-forest/10" aria-hidden>
          {Array.from({ length: columns }, (_, cell) => (
            <td key={cell} className="px-4 py-4">
              {cell === 0 ? (
                <span className="flex items-center gap-3">
                  <span className="h-9 w-9 animate-pulse rounded-lg bg-sand" />
                  <span className="h-3 w-32 animate-pulse rounded-full bg-sand" />
                </span>
              ) : (
                <span className="block h-3 w-20 animate-pulse rounded-full bg-sand" />
              )}
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

/** Ten minutes from first opening, counted down. */
export function useCountdown(from: number | null, length = 10 * 60_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const left = from ? Math.max(0, length - (now - from)) : length;
  return { left, clock: `${Math.floor(left / 60_000)}:${String(Math.floor((left % 60_000) / 1000)).padStart(2, "0")}` };
}

/** Keys that drive a queue; ignored while typing. */
export function useKeys(handler: (key: string, event: KeyboardEvent) => void, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    function key(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      const typing = /TEXTAREA|SELECT/.test(target.tagName) || (target.tagName === "INPUT" && !/checkbox|radio/.test((target as HTMLInputElement).type));
      if (typing || target.isContentEditable || event.metaKey || event.ctrlKey || event.altKey) return;
      handler(event.key, event);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
}

/** A small local store: one key, listeners, read and update. */
export function makeStore<T extends object>(key: string, empty: T) {
  const listeners = new Set<() => void>();
  const read = (): T => {
    try {
      const stored = window.localStorage.getItem(key);
      return stored ? { ...empty, ...(JSON.parse(stored) as T) } : empty;
    } catch {
      return empty;
    }
  };
  const update = (change: (state: T) => T) => {
    const next = change(read());
    try {
      window.localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Kept for this visit only.
    }
    listeners.forEach((listener) => listener());
  };
  function useStore() {
    const [state, setState] = useState<T>(empty);
    const [ready, setReady] = useState(false);
    useEffect(() => {
      const sync = () => setState(read());
      sync();
      setReady(true);
      listeners.add(sync);
      window.addEventListener("storage", sync);
      return () => {
        listeners.delete(sync);
        window.removeEventListener("storage", sync);
      };
    }, []);
    return { state, ready };
  }
  return { read, update, useStore };
}

export const naira = (amount: number) => `₦${amount.toLocaleString("en-NG")}`;

export function minutesLabel(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours ? `${hours}h ${String(rest).padStart(2, "0")}m`.replace(" 00m", "") : `${rest}m`;
}

/** An on/off switch. With no label, pass `name` so screen readers know what it turns on. */
export function Switch({ on, onChange, label, name, disabled = false }: { on: boolean; onChange: (on: boolean) => void; label?: ReactNode; name?: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label ? undefined : name} disabled={disabled} onClick={() => onChange(!on)} className="inline-flex items-center gap-3 text-left text-forest-deep disabled:cursor-not-allowed disabled:opacity-50">
      <span aria-hidden className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${on ? "bg-forest-deep" : "bg-forest/15"}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "left-[1.125rem]" : "left-0.5"}`} />
      </span>
      {label}
    </button>
  );
}
